import type { CreditAcceptanceState, CreditRecord } from "./types";

export type CanonicalCreditStatus =
  | "proposed"
  | "claimed"
  | "accepted"
  | "confirmed"
  | "disputed"
  | "withdrawn";

export type NormalizedCreditPresentationState =
  | "confirmed"
  | "accepted"
  | "self_attested"
  | "pending"
  | "disputed"
  | "withdrawn";

export interface CreditStatusInput {
  /** Authoritative current status from CreditRecord or PostgreSQL (`project_credits.status` / `public_project_credits`). */
  readonly status?: CanonicalCreditStatus | CreditAcceptanceState | string | null;
  readonly acceptanceState?: CreditAcceptanceState | string | null;
  readonly confirmationState?: CreditRecord["confirmationState"];
  /** Optional guard from `public_project_credits.is_displayable_as_confirmed`. */
  readonly isDisplayableAsConfirmed?: boolean;
  /** Historical confirmation rows never override a current non-confirmed status (e.g. post role amendment). */
  readonly hasHistoricalConfirmation?: boolean;
  /** Optional external source tag such as "IMDb" for self-attested imports. */
  readonly sourceLabel?: string;
  readonly isDemo?: boolean;
}

export interface CreditStatusOptions {
  readonly isDemo?: boolean;
  readonly sourceLabel?: string;
  readonly isDisplayableAsConfirmed?: boolean;
  readonly hasHistoricalConfirmation?: boolean;
}

export interface CreditStatusDisplay {
  readonly normalizedState: NormalizedCreditPresentationState;
  readonly label: string;
  readonly shortLabel: string;
  readonly badgeTone: "neutral" | "accent" | "editorial" | "outline";
  readonly isIndependentlyConfirmed: boolean;
  readonly showVerificationMark: boolean;
}

function appendContextSuffix(base: string, options: { isDemo?: boolean; sourceLabel?: string }): string {
  const parts = [base];
  if (options.sourceLabel) {
    parts.push(options.sourceLabel);
  }
  const label = parts.join(" · ");
  return options.isDemo ? `${label} (Demo)` : label;
}

/**
 * Pure presentation mapper for WIP Credit verification states.
 *
 * Enforces M3.1C / M3.1C.1 invariants:
 * - Only current `confirmed` credits (not disputed or reset to `accepted`) may render
 *   as `Independently Confirmed` (`badgeTone: "accent"` / positive tint + checkmark).
 * - Accepted credits render as `Accepted Credit` (`badgeTone: "editorial"`, no checkmark).
 * - Self-reported and IMDb credits render as `Self-attested` (`badgeTone: "neutral"`, no checkmark).
 * - Historical `credit_confirmations` rows never override non-confirmed statuses.
 * - Missing or unexpected/unrecognised status strings fail closed to a neutral non-verified
 *   state (`Pending` or `Unrecognised status`), never defaulting to `Accepted Credit` or confirmed.
 */
export function resolveCreditStatusDisplay(
  input: CreditStatusInput,
  options?: CreditStatusOptions,
): CreditStatusDisplay {
  const rawStatus = input.status ?? input.acceptanceState;
  const isDemo = Boolean(options?.isDemo ?? input.isDemo);
  const sourceLabel = (options?.sourceLabel ?? input.sourceLabel)?.trim() || undefined;
  const isDisplayableAsConfirmed =
    options?.isDisplayableAsConfirmed ?? input.isDisplayableAsConfirmed;
  const hasHistoricalConfirmation =
    options?.hasHistoricalConfirmation ?? input.hasHistoricalConfirmation;

  if (rawStatus === undefined || rawStatus === null) {
    return {
      normalizedState: "pending",
      label: appendContextSuffix("Pending", { isDemo }),
      shortLabel: "Pending",
      badgeTone: "outline",
      isIndependentlyConfirmed: false,
      showVerificationMark: false,
    };
  }

  if (rawStatus === "disputed") {
    return {
      normalizedState: "disputed",
      label: "Disputed",
      shortLabel: "Disputed",
      badgeTone: "outline",
      isIndependentlyConfirmed: false,
      showVerificationMark: false,
    };
  }

  if (rawStatus === "withdrawn") {
    return {
      normalizedState: "withdrawn",
      label: "Withdrawn",
      shortLabel: "Withdrawn",
      badgeTone: "outline",
      isIndependentlyConfirmed: false,
      showVerificationMark: false,
    };
  }

  if (rawStatus === "proposed") {
    return {
      normalizedState: "pending",
      label: appendContextSuffix("Pending", { isDemo }),
      shortLabel: "Pending",
      badgeTone: "outline",
      isIndependentlyConfirmed: false,
      showVerificationMark: false,
    };
  }

  if (rawStatus === "claimed") {
    return {
      normalizedState: "self_attested",
      label: appendContextSuffix("Self-attested", { isDemo, sourceLabel }),
      shortLabel: "Self-attested",
      badgeTone: "neutral",
      isIndependentlyConfirmed: false,
      showVerificationMark: false,
    };
  }

  if (rawStatus === "confirmed") {
    if (isDisplayableAsConfirmed === false) {
      return {
        normalizedState: "disputed",
        label: "Disputed",
        shortLabel: "Disputed",
        badgeTone: "outline",
        isIndependentlyConfirmed: false,
        showVerificationMark: false,
      };
    }

    return {
      normalizedState: "confirmed",
      label: appendContextSuffix("Independently Confirmed", { isDemo }),
      shortLabel: "Confirmed",
      badgeTone: "accent",
      isIndependentlyConfirmed: true,
      showVerificationMark: true,
    };
  }

  if (rawStatus === "accepted") {
    if (input.confirmationState === "self_attested") {
      return {
        normalizedState: "self_attested",
        label: appendContextSuffix("Self-attested", { isDemo, sourceLabel }),
        shortLabel: "Self-attested",
        badgeTone: "neutral",
        isIndependentlyConfirmed: false,
        showVerificationMark: false,
      };
    }

    const demoFixtureConfirmed =
      input.status === undefined &&
      input.acceptanceState === "accepted" &&
      input.confirmationState === "confirmed" &&
      hasHistoricalConfirmation !== true &&
      isDisplayableAsConfirmed !== false;

    if (demoFixtureConfirmed) {
      return {
        normalizedState: "confirmed",
        label: appendContextSuffix("Independently Confirmed", { isDemo }),
        shortLabel: "Confirmed",
        badgeTone: "accent",
        isIndependentlyConfirmed: true,
        showVerificationMark: true,
      };
    }

    return {
      normalizedState: "accepted",
      label: appendContextSuffix("Accepted Credit", { isDemo }),
      shortLabel: "Accepted",
      badgeTone: "editorial",
      isIndependentlyConfirmed: false,
      showVerificationMark: false,
    };
  }

  // Fail closed on unexpected/unrecognised statuses (never treat as Accepted Credit or Confirmed).
  return {
    normalizedState: "pending",
    label: appendContextSuffix("Unrecognised status", { isDemo }),
    shortLabel: "Unrecognised",
    badgeTone: "outline",
    isIndependentlyConfirmed: false,
    showVerificationMark: false,
  };
}
