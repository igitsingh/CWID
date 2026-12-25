import { getPublicEnvConfig } from "@/lib/env";

export type PublicMediaBucket =
  | "profile-avatars"
  | "organisation-logos"
  | "project-artwork"
  | "experience-covers";

/**
 * Resolves a stored media path to a browser-loadable URL.
 * Supports repository-relative `/media/...` paths, absolute `https://` URLs,
 * and Supabase public bucket object paths without forcing synthetic uploads.
 */
export function resolvePublicMediaUrl(
  storagePath: string | null | undefined,
  bucket: PublicMediaBucket,
  fallbackUrl: string,
): string {
  const trimmed = storagePath?.trim();
  if (!trimmed) return fallbackUrl;

  if (trimmed.startsWith("/") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  const { supabaseUrl } = getPublicEnvConfig();
  if (!supabaseUrl) {
    return fallbackUrl;
  }

  const normalizedKey = trimmed.replace(/^\/+/, "");
  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${normalizedKey}`;
}
