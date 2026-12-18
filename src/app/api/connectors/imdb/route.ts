import dns from "node:dns/promises";
import net from "node:net";
import { NextResponse } from "next/server";
import { getPublicEnvConfig } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface ParsedImdbCredit {
  readonly id: string;
  readonly title: string;
  readonly year: string;
  readonly role: string;
  readonly imdbUrl: string;
}

const ALLOWED_IMDB_HOSTS = new Set(["www.imdb.com", "imdb.com", "m.imdb.com"]);
const IMDB_NAME_PATH_RE = /^\/name\/(nm\d{6,10})(\/|$)/;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const FETCH_TIMEOUT_MS = 5000;
const MAX_HTML_BYTES = 2 * 1024 * 1024; // 2 MB strict response cap

interface RateBucket {
  count: number;
  resetAt: number;
}

const userRateBuckets = new Map<string, RateBucket>();

function consumeRateLimit(userId: string, now = Date.now()): boolean {
  if (userRateBuckets.size > 500) {
    for (const [key, bucket] of userRateBuckets.entries()) {
      if (bucket.resetAt <= now) {
        userRateBuckets.delete(key);
      }
    }
  }

  const existing = userRateBuckets.get(userId);
  if (!existing || existing.resetAt <= now) {
    userRateBuckets.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }

  existing.count += 1;
  return true;
}

function isDisallowedIpv4(ip: string): boolean {
  const parts = ip.split(".").map((segment) => Number.parseInt(segment, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === undefined || b === undefined || c === undefined) return true;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 192 && b === 0 && c === 0) return true;
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isDisallowedIp(address: string): boolean {
  const lower = address.trim().toLowerCase();
  const kind = net.isIP(lower);
  if (kind === 4) {
    return isDisallowedIpv4(lower);
  }
  if (kind === 6) {
    if (lower === "::" || lower === "::1") return true;
    if (lower.startsWith("fe80:") || lower.startsWith("fec0:")) return true;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // ULA fc00::/7
    if (lower.startsWith("ff")) return true; // multicast
    if (lower.startsWith("::ffff:")) {
      const mapped = lower.slice("::ffff:".length);
      if (net.isIP(mapped) === 4) {
        return isDisallowedIpv4(mapped);
      }
    }
    return false;
  }
  return true;
}

/**
 * Validates public DNS resolution for `www.imdb.com` before executing `fetch`.
 * Residual SSRF risk documented per Safeguard 2B: Node's `fetch()` re-resolves
 * DNS internally at connect time, so TOCTOU DNS rebinding between this check
 * and socket connection cannot be eliminated without a custom socket-pinned
 * dispatcher or dedicated egress proxy.
 */
async function verifyPublicImdbDns(): Promise<boolean> {
  try {
    const records = await dns.lookup("www.imdb.com", { all: true });
    if (records.length === 0) return false;
    return records.every((record) => !isDisallowedIp(record.address));
  } catch {
    return false;
  }
}

async function readResponseTextWithCap(res: Response, maxBytes: number): Promise<string> {
  const declaredLength = Number.parseInt(res.headers.get("content-length") ?? "", 10);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new Error("Response exceeded maximum allowed size.");
  }

  if (!res.body) {
    return "";
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new Error("Response exceeded maximum allowed size.");
      }
      chunks.push(value);
    }
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(merged);
}

function normalizeUrl(rawInput: string): { ok: true; canonicalUrl: string } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 512) {
    return { ok: false, error: "Provide a valid IMDb profile URL (https://www.imdb.com/name/nm.../)." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "Malformed IMDb URL. Expected https://www.imdb.com/name/nm.../." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Only HTTPS IMDb profile URLs are allowed." };
  }

  if (parsed.username || parsed.password || parsed.port !== "") {
    return { ok: false, error: "IMDb URL must not specify credentials or custom ports." };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_IMDB_HOSTS.has(host)) {
    return { ok: false, error: "URL host must be imdb.com, www.imdb.com, or m.imdb.com." };
  }

  const match = parsed.pathname.match(IMDB_NAME_PATH_RE);
  if (!match) {
    return { ok: false, error: "URL must point to an IMDb name profile (/name/nmXXXXXXX/)." };
  }

  const imdbId = match[1];
  return {
    ok: true,
    canonicalUrl: `https://www.imdb.com/name/${imdbId}/`,
  };
}

function extractCreditsFromHtml(html: string, canonicalUrl: string): ParsedImdbCredit[] {
  const results: ParsedImdbCredit[] = [];
  const seen = new Set<string>();

  function pushItem(title: string, year: string, role: string) {
    const cleanTitle = title.replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").trim();
    const cleanRole = role.replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").trim();
    if (!cleanTitle || cleanTitle.length < 2) return;
    const key = `${cleanTitle.toLowerCase()}::${year}::${cleanRole.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    results.push({
      id: `imdb-${seen.size}`,
      title: cleanTitle,
      year: year || "IMDb",
      role: cleanRole || "Credited on IMDb",
      imdbUrl: canonicalUrl,
    });
  }

  const nextDataMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (nextDataMatch?.[1]) {
    try {
      const json = JSON.parse(nextDataMatch[1]) as Record<string, unknown>;
      const walk = (node: unknown) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) {
          for (const item of node) walk(item);
          return;
        }
        const record = node as Record<string, unknown>;
        if (record.title && typeof record.title === "object") {
          const t = record.title as Record<string, unknown>;
          const titleText =
            (t.titleText as { text?: string } | undefined)?.text ??
            (t.originalTitleText as { text?: string } | undefined)?.text;
          const releaseYear = String(
            (t.releaseYear as { year?: number | string } | undefined)?.year ?? ""
          );
          const category =
            (record.category as { text?: string } | undefined)?.text ??
            (Array.isArray(record.jobs) && typeof record.jobs[0] === "string"
              ? record.jobs[0]
              : "Credited on IMDb");
          if (titleText) {
            pushItem(titleText, releaseYear, String(category));
          }
        }
        for (const value of Object.values(record)) {
          walk(value);
        }
      };
      walk(json);
    } catch {
      // Ignore malformed __NEXT_DATA__ payloads
    }
  }

  const ldJsonMatches = html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
  for (const match of ldJsonMatches) {
    if (!match[1]) continue;
    try {
      const data = JSON.parse(match[1]) as Record<string, unknown>;
      const knownFor = Array.isArray(data.knownFor) ? data.knownFor : [];
      for (const entry of knownFor) {
        if (entry && typeof entry === "object") {
          const e = entry as Record<string, unknown>;
          const name = typeof e.name === "string" ? e.name : "";
          const year = typeof e.datePublished === "string" ? e.datePublished.slice(0, 4) : "";
          const role = typeof e.characterName === "string" ? e.characterName : "Credited on IMDb";
          if (name) pushItem(name, year, role);
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  return results;
}

export async function POST(request: Request) {
  // 1. Enforce Supabase server authentication before making outbound HTTP calls
  const { isSupabaseConfigured } = getPublicEnvConfig();
  if (!isSupabaseConfigured) {
    return NextResponse.json(
      { error: "Authentication service is not configured for live IMDb syncing." },
      { status: 401 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Authentication required to connect or sync an IMDb profile." },
      { status: 401 }
    );
  }

  // 2. Enforce per-user rate limit
  if (!consumeRateLimit(user.id)) {
    return NextResponse.json(
      { error: "Too many IMDb sync requests. Please wait before trying again." },
      { status: 429 }
    );
  }

  // 3. Validate JSON payload and strict canonical IMDb URL
  let rawUrl = "";
  try {
    const body = (await request.json()) as { url?: unknown };
    rawUrl = typeof body.url === "string" ? body.url : "";
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const normalized = normalizeUrl(rawUrl);
  if (!normalized.ok) {
    return NextResponse.json({ error: normalized.error }, { status: 400 });
  }

  // 4. Verify DNS does not resolve to loopback/private/link-local/reserved IPs
  const dnsSafe = await verifyPublicImdbDns();
  if (!dnsSafe) {
    return NextResponse.json(
      { error: "Resolved target address failed outbound network security validation." },
      { status: 403 }
    );
  }

  // 5. Fetch canonical IMDb URL with redirects disabled, strict timeout & size limit
  try {
    const res = await fetch(normalized.canonicalUrl, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json({
        canonicalUrl: normalized.canonicalUrl,
        credits: [],
        blocked: true,
        message:
          "IMDb blocked automated fetching (HTTP " +
          res.status +
          "). Paste your credits below to import them cleanly.",
      });
    }

    const contentType = res.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
      return NextResponse.json(
        { error: "Unexpected response content type from IMDb." },
        { status: 502 }
      );
    }

    const html = await readResponseTextWithCap(res, MAX_HTML_BYTES);
    const credits = extractCreditsFromHtml(html, normalized.canonicalUrl);

    if (credits.length === 0) {
      return NextResponse.json({
        canonicalUrl: normalized.canonicalUrl,
        credits: [],
        blocked: true,
        message:
          "Connected IMDb profile, but no public credits were exposed to automated fetch. Paste your credit lines below to import them.",
      });
    }

    return NextResponse.json({
      canonicalUrl: normalized.canonicalUrl,
      credits,
      blocked: false,
      message: `Synced ${credits.length} credits from IMDb.`,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Network fetch rejected.";
    const isRedirectOrCap =
      detail.toLowerCase().includes("redirect") || detail.toLowerCase().includes("exceeded");
    return NextResponse.json(
      {
        canonicalUrl: normalized.canonicalUrl,
        credits: [],
        blocked: true,
        message: isRedirectOrCap
          ? "Outbound fetch aborted by SSRF/size policy. Paste your credit lines below to import them."
          : "Automated IMDb fetch could not complete. Paste your credit lines below to import them.",
      },
      { status: isRedirectOrCap ? 502 : 200 }
    );
  }
}
