import type {
  ExperienceCategory,
  ExperienceFormat,
  ExperiencePricingKind,
  ExperienceStatus,
} from "./types";

export const EXPERIENCE_CATEGORIES: readonly ExperienceCategory[] = [
  "art_craft",
  "food_beverage",
  "culture_learning",
  "personal_growth",
  "community_networking",
  "lifestyle",
] as const;

export const EXPERIENCE_FORMATS: readonly ExperienceFormat[] = [
  "offline",
  "online",
  "hybrid",
] as const;

export const EXPERIENCE_PRICING_KINDS: readonly ExperiencePricingKind[] = [
  "free",
  "host_managed",
] as const;

const CATEGORY_SET: ReadonlySet<string> = new Set(EXPERIENCE_CATEGORIES);
const FORMAT_SET: ReadonlySet<string> = new Set(EXPERIENCE_FORMATS);
const PRICING_SET: ReadonlySet<string> = new Set(EXPERIENCE_PRICING_KINDS);

export function isValidExperienceCategory(value: string): value is ExperienceCategory {
  return CATEGORY_SET.has(value);
}

export function isValidExperienceFormat(value: string): value is ExperienceFormat {
  return FORMAT_SET.has(value);
}

export function isValidExperiencePricingKind(
  value: string,
): value is ExperiencePricingKind {
  return PRICING_SET.has(value);
}

export function isValidExperienceStatusTransition(
  current: ExperienceStatus,
  next: ExperienceStatus,
): boolean {
  if (current === next) return true;
  if (current === "draft") {
    return next === "published" || next === "cancelled";
  }
  if (current === "published") {
    return next === "cancelled" || next === "completed";
  }
  return false;
}

export function computeRemainingSpots(
  capacity: number | null,
  confirmedCount: number,
): number {
  if (capacity === null || !Number.isFinite(capacity) || capacity <= 0) return 0;
  const safeConfirmed =
    Number.isFinite(confirmedCount) && confirmedCount > 0
      ? Math.floor(confirmedCount)
      : 0;
  return Math.max(0, Math.floor(capacity) - safeConfirmed);
}

export interface ExperienceDraftInput {
  readonly title: string;
  readonly description: string;
  readonly category: string;
  readonly format: string;
  readonly startsAtIso: string;
  readonly durationMinutes: number;
  readonly capacity: number;
  readonly cityLabel?: string;
  readonly publicLocationSummary?: string;
  readonly venueAddress?: string;
  readonly onlineJoiningUrl?: string;
  readonly pricingKind?: string;
  readonly priceDisplay?: string;
}

export function validateExperienceDraftInput(
  input: ExperienceDraftInput,
  nowMs: number = Date.now(),
): { readonly valid: true } | { readonly valid: false; readonly error: string } {
  const title = input.title.trim();
  if (title.length < 3 || title.length > 160) {
    return { valid: false, error: "Title must be between 3 and 160 characters." };
  }

  const description = input.description.trim();
  if (description.length < 20 || description.length > 4000) {
    return {
      valid: false,
      error: "Description must be between 20 and 4000 characters.",
    };
  }

  if (!isValidExperienceCategory(input.category)) {
    return { valid: false, error: "Please select a valid category." };
  }

  if (!isValidExperienceFormat(input.format)) {
    return { valid: false, error: "Please select In-Person, Online, or Hybrid." };
  }

  const parsedStart = Date.parse(input.startsAtIso);
  if (Number.isNaN(parsedStart) || parsedStart <= nowMs) {
    return { valid: false, error: "Start date and time must be in the future." };
  }

  if (
    !Number.isInteger(input.durationMinutes) ||
    input.durationMinutes < 15 ||
    input.durationMinutes > 720
  ) {
    return {
      valid: false,
      error: "Duration must be between 15 and 720 minutes.",
    };
  }

  if (!Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > 500) {
    return { valid: false, error: "Capacity must be between 1 and 500 spots." };
  }

  if (input.format === "offline" || input.format === "hybrid") {
    if (!input.cityLabel?.trim()) {
      return {
        valid: false,
        error: "City / neighborhood is required for in-person or hybrid experiences.",
      };
    }
  }

  if (input.format === "online" || input.format === "hybrid") {
    const url = input.onlineJoiningUrl?.trim();
    if (url && !/^https:\/\//i.test(url)) {
      return {
        valid: false,
        error: "Online joining link must start with https://.",
      };
    }
  }

  const pricing = input.pricingKind ?? "free";
  if (!isValidExperiencePricingKind(pricing)) {
    return { valid: false, error: "Invalid pricing option." };
  }
  if (pricing === "host_managed" && !input.priceDisplay?.trim()) {
    return {
      valid: false,
      error: "Please enter a clear fee description for host-managed pricing.",
    };
  }

  return { valid: true };
}

export interface ExperienceIncompleteDraftInput {
  readonly title: string;
  readonly description?: string;
  readonly category: string;
  readonly format: string;
  readonly startsAtIso?: string | null;
  readonly durationMinutes?: number | null;
  readonly capacity?: number | null;
  readonly onlineJoiningUrl?: string;
  readonly pricingKind?: string;
}

/**
 * Relaxed validation for saving an incomplete draft without forcing fabricated defaults.
 */
export function validateExperienceIncompleteDraftInput(
  input: ExperienceIncompleteDraftInput,
): { readonly valid: true } | { readonly valid: false; readonly error: string } {
  const title = input.title.trim();
  if (title.length < 3 || title.length > 160) {
    return { valid: false, error: "Title must be between 3 and 160 characters." };
  }

  if (input.description && input.description.trim().length > 4000) {
    return { valid: false, error: "Description cannot exceed 4000 characters." };
  }

  if (!isValidExperienceCategory(input.category)) {
    return { valid: false, error: "Please select a valid category." };
  }

  if (!isValidExperienceFormat(input.format)) {
    return { valid: false, error: "Please select In-Person, Online, or Hybrid." };
  }

  if (input.startsAtIso) {
    const parsedStart = Date.parse(input.startsAtIso);
    if (Number.isNaN(parsedStart)) {
      return { valid: false, error: "Start date and time is invalid." };
    }
  }

  if (
    input.durationMinutes !== null &&
    input.durationMinutes !== undefined &&
    (!Number.isInteger(input.durationMinutes) ||
      input.durationMinutes < 15 ||
      input.durationMinutes > 720)
  ) {
    return {
      valid: false,
      error: "Duration must be between 15 and 720 minutes.",
    };
  }

  if (
    input.capacity !== null &&
    input.capacity !== undefined &&
    (!Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > 500)
  ) {
    return { valid: false, error: "Capacity must be between 1 and 500 spots." };
  }

  const url = input.onlineJoiningUrl?.trim();
  if (url && !/^https:\/\//i.test(url)) {
    return { valid: false, error: "Online joining link must start with https://." };
  }

  if (input.pricingKind && !isValidExperiencePricingKind(input.pricingKind)) {
    return { valid: false, error: "Invalid pricing option." };
  }

  return { valid: true };
}

/**
 * Strict publication check enforcing required fields and private access readiness.
 */
export function validateExperiencePublishInput(
  input: ExperienceDraftInput,
  nowMs: number = Date.now(),
): { readonly valid: true } | { readonly valid: false; readonly error: string } {
  const base = validateExperienceDraftInput(input, nowMs);
  if (!base.valid) return base;

  if (input.format === "offline" || input.format === "hybrid") {
    if (!input.venueAddress?.trim()) {
      return {
        valid: false,
        error: "Private venue address is required before publishing an in-person or hybrid experience.",
      };
    }
  }

  if (input.format === "online" || input.format === "hybrid") {
    const url = input.onlineJoiningUrl?.trim();
    if (!url || !/^https:\/\//i.test(url)) {
      return {
        valid: false,
        error: "An https:// online joining link is required before publishing an online or hybrid experience.",
      };
    }
  }

  return { valid: true };
}

/**
 * Generates a deterministic base slug matching `^[a-z0-9][a-z0-9-]{2,78}[a-z0-9]$`.
 */
export function buildExperienceBaseSlug(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72)
    .replace(/-+$/g, "");

  if (cleaned.length >= 4) {
    return cleaned;
  }
  return `exp-${cleaned || "session"}`.replace(/-+$/g, "").padEnd(4, "0");
}

export function appendSlugSuffix(baseSlug: string, suffix: string): string {
  const cleanSuffix = suffix.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "x1";
  const maxBase = 80 - cleanSuffix.length - 1;
  const trimmedBase = baseSlug.slice(0, maxBase).replace(/-+$/g, "") || "exp";
  return `${trimmedBase}-${cleanSuffix}`;
}

export function isSafeExperienceCoverPath(
  storagePath: string,
  ownerUid: string,
): boolean {
  const trimmed = storagePath.trim();
  if (!trimmed) return true;
  if (trimmed.includes("..") || trimmed.startsWith("/") || /^[a-z]+:/i.test(trimmed)) {
    return false;
  }
  const expectedPrefix = `${ownerUid}/`;
  if (!trimmed.startsWith(expectedPrefix)) {
    return false;
  }
  return /\.(jpg|jpeg|png|webp)$/i.test(trimmed);
}

/**
 * Classifies a participant booking into Upcoming, Past, Cancelled, or a safe
 * Needs Attention fallback so inconsistent/unexpected states are never silently lost.
 */
export function classifyMyExperienceBooking(
  bookingStatus: string,
  experienceStatus: string,
  startsAtIso: string | null,
  nowMs: number = Date.now(),
): "upcoming" | "past" | "cancelled" | "needs_attention" {
  if (
    bookingStatus === "cancelled_by_participant" ||
    bookingStatus === "cancelled_by_host" ||
    experienceStatus === "cancelled"
  ) {
    return "cancelled";
  }

  if (bookingStatus === "confirmed") {
    if (experienceStatus === "completed") {
      return "past";
    }
    const startMs = startsAtIso ? Date.parse(startsAtIso) : Number.NaN;
    if (Number.isNaN(startMs)) {
      return "needs_attention";
    }
    if (experienceStatus === "published" && startMs > nowMs) {
      return "upcoming";
    }
    if (startMs <= nowMs) {
      return "past";
    }
  }

  return "needs_attention";
}

export const EXPERIENCE_REPORT_REASONS = [
  "Misleading or inaccurate details",
  "Unsafe or inappropriate gathering",
  "Spam or commercial solicitation",
  "Suspected impersonation",
  "Other concern",
] as const;

const REPORT_REASON_SET: ReadonlySet<string> = new Set(EXPERIENCE_REPORT_REASONS);

export function isValidExperienceReportReason(reason: string): boolean {
  return REPORT_REASON_SET.has(reason.trim());
}
