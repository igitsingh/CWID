import { NextResponse, type NextRequest } from "next/server";

export interface ParsedImdbCredit {
  readonly id: string;
  readonly title: string;
  readonly year: string;
  readonly role: string;
  readonly imdbUrl: string;
}

const IMDB_NAME_PATTERN = /imdb\.com\/name\/(nm\d+)/i;

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { url?: string };
    const rawUrl = (body.url ?? "").trim();
    const match = rawUrl.match(IMDB_NAME_PATTERN);

    if (!match || !match[1]) {
      return NextResponse.json(
        { error: "Please enter a valid IMDb name URL (e.g. https://www.imdb.com/name/nm10663511/)." },
        { status: 400 },
      );
    }

    const imdbId = match[1];
    const canonicalUrl = `https://www.imdb.com/name/${imdbId}/`;

    const res = await fetch(canonicalUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      cache: "no-store",
    });

    const html = await res.text();
    if (!res.ok || html.length < 500) {
      return NextResponse.json({
        blocked: true,
        imdbId,
        canonicalUrl,
        credits: [],
        message:
          "IMDb blocked automated server-side reading (anti-bot protection). Your IMDb link is saved—paste your credits below to import them into WIP.",
      });
    }

    const credits: ParsedImdbCredit[] = [];
    // 1. Parse __NEXT_DATA__ (modern IMDb Next.js pages)
    const nextDataMatch = html.match(
      /<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i,
    );
    if (nextDataMatch?.[1]) {
      try {
        const nextJson = JSON.parse(nextDataMatch[1]) as {
          props?: {
            pageProps?: {
              mainColumnData?: {
                categories?: Array<{
                  name?: string;
                  section?: {
                    items?: Array<{
                      id?: string;
                      rowTitle?: string;
                      subText?: string;
                      year?: number | string;
                    }>;
                  };
                }>;
              };
            };
          };
        };

        const categories = nextJson.props?.pageProps?.mainColumnData?.categories ?? [];
        for (const cat of categories) {
          const items = cat.section?.items ?? [];
          for (const item of items) {
            if (!item.rowTitle) continue;
            credits.push({
              id: `imdb-${imdbId}-${item.id ?? credits.length + 1}`,
              title: item.rowTitle,
              year: item.year ? String(item.year) : "IMDb",
              role: item.subText || cat.name || "Credited on IMDb",
              imdbUrl: item.id
                ? `https://www.imdb.com/title/${item.id}/`
                : canonicalUrl,
            });
          }
        }
      } catch {
        // Ignore malformed __NEXT_DATA__
      }
    }

    // 2. Fallback: parse JSON-LD knownFor
    if (credits.length === 0) {
      const jsonLdMatches = html.matchAll(
        /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
      );

      for (const block of jsonLdMatches) {
        try {
          const parsed = JSON.parse(block[1] ?? "{}") as {
            mainEntity?: { name?: string };
            knownFor?: Array<{ name?: string; url?: string; datePublished?: string }>;
          };
          if (Array.isArray(parsed.knownFor)) {
            for (const item of parsed.knownFor) {
              if (!item.name) continue;
              credits.push({
                id: `imdb-${imdbId}-${credits.length + 1}`,
                title: item.name,
                year: item.datePublished ? item.datePublished.slice(0, 4) : "IMDb",
                role: "Credited on IMDb",
                imdbUrl: item.url ? `https://www.imdb.com${item.url}` : canonicalUrl,
              });
            }
          }
        } catch {
          // Ignore malformed JSON-LD blocks
        }
      }
    }

    return NextResponse.json({
      blocked: credits.length === 0,
      imdbId,
      canonicalUrl,
      credits,
      message:
        credits.length > 0
          ? `Found ${credits.length} public credits from ${imdbId}.`
          : "Connected IMDb profile, but no public credits were exposed to automated fetch. Paste your credit lines below to import them.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process IMDb connector request." },
      { status: 500 },
    );
  }
}
