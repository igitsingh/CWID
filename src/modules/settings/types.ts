import type { AvailabilityStatus, VisibilityLevel } from "@/lib/supabase/database.types";
import type { WipPlan } from "@/components/auth/AuthSessionProvider";

export interface BillingDetails {
  readonly billingName: string;
  readonly country: string;
  readonly state: string;
  readonly addressLine1: string;
  readonly addressLine2: string;
  readonly city: string;
  readonly postalCode: string;
  readonly taxId: string;
}

export interface WipInvoiceRecord {
  readonly id: string;
  readonly invoiceNumber: string;
  readonly planLabel: string;
  readonly cycle: "monthly" | "yearly";
  readonly amountInr: number;
  readonly issuedAt: string;
  readonly status: "paid";
}

export interface SettingsUsageCounts {
  readonly slatesCount: number;
  readonly portfolioEntriesCount: number;
  readonly activeCreditsCount: number;
  readonly storedAssetsCount: number;
  readonly storageBytesUsed: number;
}

export interface SettingsPlanLimits {
  readonly slatesLimit: number;
  readonly portfolioEntriesLimit: number;
  readonly vaultItemsLimit: number;
  readonly storageLimitBytes: number;
  readonly maxFileSizeLabel: string;
  readonly filesPerProjectLimit: number;
}

export interface UserSettingsSnapshot {
  readonly isConfigured: boolean;
  readonly isAuthenticated: boolean;
  readonly hasProfile: boolean;
  readonly userId: string | null;
  readonly handle: string | null;
  readonly displayName: string;
  readonly availability: AvailabilityStatus;
  readonly visibility: VisibilityLevel;
  readonly email: string | null;
  readonly contactEmail: string | null;
  readonly emailVerified: boolean;
  readonly phoneNumber: string | null;
  readonly phoneVerified: boolean;
  readonly locationLabel: string | null;
  readonly plan: WipPlan;
  readonly billingDetails: BillingDetails | null;
  readonly invoices: readonly WipInvoiceRecord[];
  readonly usage: SettingsUsageCounts;
}

export const FREE_PLAN_LIMITS: SettingsPlanLimits = {
  slatesLimit: 3,
  portfolioEntriesLimit: 10,
  vaultItemsLimit: 500,
  storageLimitBytes: 500 * 1024 * 1024, // 500 MB
  maxFileSizeLabel: "100 MB",
  filesPerProjectLimit: 20,
};

export const PRO_PLAN_LIMITS: SettingsPlanLimits = {
  slatesLimit: 50,
  portfolioEntriesLimit: 100,
  vaultItemsLimit: 5000,
  storageLimitBytes: 10 * 1024 * 1024 * 1024, // 10 GB
  maxFileSizeLabel: "1 GB",
  filesPerProjectLimit: 100,
};

export function getPlanLimits(plan: WipPlan): SettingsPlanLimits {
  return plan === "pro" ? PRO_PLAN_LIMITS : FREE_PLAN_LIMITS;
}

export function formatStorageMb(bytes: number): string {
  if (bytes <= 0) return "0";
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return mb.toFixed(1);
  return Math.round(mb).toLocaleString("en-US");
}
