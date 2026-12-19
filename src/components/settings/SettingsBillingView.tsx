"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  MapPin,
  Pencil,
  Receipt,
  X,
  Zap,
} from "lucide-react";
import {
  updateBillingDetailsAction,
  type SettingsActionState,
} from "@/app/settings/actions";
import { useAuthSession } from "@/components/auth/AuthSessionProvider";
import { buttonClasses } from "@/components/ui";
import type { BillingDetails, UserSettingsSnapshot } from "@/modules/settings/types";

const INITIAL_ACTION_STATE: SettingsActionState = { error: null, saved: false };
const GUEST_BILLING_STORAGE_KEY = "wip_guest_billing_details";

const COUNTRIES = [
  "India",
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "Singapore",
  "United Arab Emirates",
  "Germany",
  "France",
  "Other",
] as const;

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export function SettingsBillingView({
  snapshot,
}: {
  readonly snapshot: UserSettingsSnapshot;
}) {
  const router = useRouter();
  const {
    user,
    isPro: sessionIsPro,
    setWorkspacePlan,
    openUpgradeModal,
    refreshSession,
  } = useAuthSession();

  const isAuthenticated = Boolean(user) || snapshot.isAuthenticated;
  const isPro = isAuthenticated ? sessionIsPro || snapshot.plan === "pro" : sessionIsPro;

  const billingDialogRef = useRef<HTMLDialogElement>(null);
  const billingHeadingId = useId();
  const [planUpdating, setPlanUpdating] = useState(false);

  const [guestBilling, setGuestBilling] = useState<BillingDetails | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(GUEST_BILLING_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as BillingDetails) : null;
    } catch {
      return null;
    }
  });
  const [guestError, setGuestError] = useState<string | null>(null);
  const [guestSaved, setGuestSaved] = useState(false);

  const activeBilling = isAuthenticated ? snapshot.billingDetails : guestBilling;
  const visibleInvoices = useMemo(() => {
    if (snapshot.invoices.length > 0) return snapshot.invoices;
    if (!isAuthenticated && isPro) {
      return [
        {
          id: "inv-preview-1",
          invoiceNumber: "WIP-0001",
          planLabel: "WIP Pro (Monthly)",
          cycle: "monthly" as const,
          amountInr: 799,
          issuedAt: "2026-12-19T00:00:00.000Z",
          status: "paid" as const,
        },
      ];
    }
    return [];
  }, [isAuthenticated, isPro, snapshot.invoices]);

  const [selectedCountry, setSelectedCountry] = useState(activeBilling?.country ?? "India");
  const [selectedState, setSelectedState] = useState(activeBilling?.state ?? "");

  const [billingState, billingAction, isBillingPending] = useActionState(
    updateBillingDetailsAction,
    INITIAL_ACTION_STATE,
  );

  useEffect(() => {
    if (billingState.saved) {
      void refreshSession();
      router.refresh();
      const timer = window.setTimeout(() => {
        billingDialogRef.current?.close();
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [billingState.saved, refreshSession, router]);

  function openBillingModal() {
    setSelectedCountry(activeBilling?.country ?? "India");
    setSelectedState(activeBilling?.state ?? "");
    setGuestError(null);
    setGuestSaved(false);
    billingDialogRef.current?.showModal();
  }

  function handleGuestBillingSubmit(formData: FormData) {
    const next: BillingDetails = {
      billingName: String(formData.get("billingName") ?? "").trim(),
      country: String(formData.get("country") ?? "India").trim(),
      state: String(formData.get("state") ?? "").trim(),
      addressLine1: String(formData.get("addressLine1") ?? "").trim(),
      addressLine2: String(formData.get("addressLine2") ?? "").trim(),
      city: String(formData.get("city") ?? "").trim(),
      postalCode: String(formData.get("postalCode") ?? "").trim(),
      taxId: String(formData.get("taxId") ?? "").trim().toUpperCase(),
    };
    if (next.billingName.length < 2 || next.addressLine1.length < 3 || next.city.length < 2) {
      setGuestError("Billing name, street address, and city are required.");
      return;
    }
    setGuestError(null);
    setGuestBilling(next);
    setGuestSaved(true);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(GUEST_BILLING_STORAGE_KEY, JSON.stringify(next));
    }
    window.setTimeout(() => {
      billingDialogRef.current?.close();
    }, 550);
  }

  async function handleSwitchFree() {
    setPlanUpdating(true);
    try {
      await setWorkspacePlan("free");
      router.refresh();
    } finally {
      setPlanUpdating(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1
          id="main-heading"
          tabIndex={-1}
          className="text-[1.65rem] font-bold tracking-tight text-ink focus:outline-none"
        >
          Billing &amp; Subscription
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Manage your subscription plan, view invoices, and update billing preferences.
        </p>
      </div>

      {/* Plan Card */}
      <section
        aria-label="Current plan"
        className="rounded-[16px] border border-dashed border-rule-strong bg-surface p-6 shadow-[0_1px_2px_rgba(38,27,19,0.03)]"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div
            className={
              isPro
                ? "flex size-12 shrink-0 items-center justify-center rounded-full bg-accent-tint text-accent"
                : "flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-secondary"
            }
          >
            {isPro ? (
              <Crown aria-hidden="true" className="size-5" strokeWidth={1.85} />
            ) : (
              <Zap aria-hidden="true" className="size-5" strokeWidth={1.85} />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-ink">
                  {isPro ? "WIP Pro Plan" : "Free Plan"}
                </h2>
                {isPro ? (
                  <span className="rounded-full bg-accent-tint px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                    Active
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-sm text-ink-secondary">
                {isPro
                  ? "You're on WIP Pro. Elevated limits across slates, project media, storage, and custom profile themes are active."
                  : "You're on the free plan. Upgrade to Pro for higher limits across slates, uploads and storage."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isPro ? (
                <>
                  <Link
                    href="/pro"
                    className={buttonClasses({ variant: "primary", size: "sm" })}
                  >
                    View Pro benefits
                  </Link>
                  <button
                    type="button"
                    disabled={planUpdating}
                    onClick={() => void handleSwitchFree()}
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                  >
                    {planUpdating ? "Updating..." : "Switch to Free Plan"}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={openUpgradeModal}
                    className="inline-flex items-center justify-center rounded-[10px] bg-[#E2A818] px-4 py-2 text-xs font-semibold text-[#1D150E] transition-colors hover:bg-[#CF9710]"
                  >
                    Upgrade to Pro
                  </button>
                  <Link
                    href="/pro"
                    className="text-xs font-medium text-ink-secondary transition-colors hover:text-ink"
                  >
                    Compare plans →
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Invoice History */}
      <section aria-label="Invoice History" className="space-y-3">
        <h2 className="text-base font-bold text-ink">Invoice History</h2>

        {visibleInvoices.length > 0 ? (
          <div className="overflow-hidden rounded-[16px] border border-rule bg-surface shadow-[0_1px_2px_rgba(38,27,19,0.03)]">
            <div className="divide-y divide-rule">
              {visibleInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-sm"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-surface-muted text-ink-secondary">
                      <Receipt aria-hidden="true" className="size-4" strokeWidth={1.75} />
                    </div>
                    <div>
                      <p className="font-semibold text-ink">{inv.planLabel}</p>
                      <p className="text-xs text-ink-secondary">
                        <span className="font-mono">{inv.invoiceNumber}</span> ·{" "}
                        {new Date(inv.issuedAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-semibold tabular-nums text-ink">
                      ₹{inv.amountInr.toLocaleString("en-IN")}
                    </span>
                    <span className="rounded-full bg-positive-tint px-2.5 py-0.5 text-[11px] font-semibold capitalize text-positive">
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-[16px] border border-rule bg-surface px-6 py-10 text-center shadow-[0_1px_2px_rgba(38,27,19,0.03)]">
            <div className="mx-auto flex size-11 items-center justify-center rounded-[12px] bg-surface-muted/80 text-ink-secondary">
              <Receipt aria-hidden="true" className="size-5" strokeWidth={1.7} />
            </div>
            <p className="mt-3 text-sm font-semibold text-ink">No invoices yet</p>
            <p className="mt-1 text-xs text-ink-secondary">
              Invoices will appear here once you subscribe to a plan.
            </p>
          </div>
        )}
      </section>

      {/* Billing Details */}
      <section
        aria-label="Billing Details"
        className="rounded-[16px] border border-rule bg-surface shadow-[0_1px_2px_rgba(38,27,19,0.03)]"
      >
        {activeBilling ? (
          <div className="divide-y divide-rule">
            <div className="flex items-center justify-between px-6 py-4">
              <h2 className="text-sm font-semibold text-ink">Billing Details</h2>
              <button
                type="button"
                onClick={openBillingModal}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-rule-strong hover:bg-surface-muted"
              >
                <Pencil aria-hidden="true" className="size-3.5 text-ink-secondary" />
                <span>Edit</span>
              </button>
            </div>

            <div className="grid gap-4 px-6 py-5 sm:grid-cols-2 text-sm">
              <div>
                <p className="text-xs font-medium text-ink-secondary">Billing Name</p>
                <p className="mt-0.5 font-medium text-ink">{activeBilling.billingName}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-ink-secondary">GSTIN</p>
                <p className="mt-0.5 font-mono text-xs text-ink">
                  {activeBilling.taxId || "Not provided"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-ink-secondary">Billing Address</p>
                <p className="mt-0.5 text-ink">
                  {[
                    activeBilling.addressLine1,
                    activeBilling.addressLine2,
                    activeBilling.city,
                    activeBilling.state,
                    activeBilling.postalCode,
                    activeBilling.country,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="px-6 py-10 text-center">
            <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-surface-muted/80 text-ink-secondary">
              <MapPin aria-hidden="true" className="size-5" strokeWidth={1.7} />
            </div>
            <p className="mt-3 text-sm font-semibold text-ink">No billing details yet</p>
            <p className="mt-1 text-xs text-ink-secondary">
              Add your billing address for proper invoices.
            </p>
            <div className="mt-4">
              <button
                type="button"
                onClick={openBillingModal}
                className="inline-flex items-center justify-center rounded-[10px] bg-[#14171F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#232836]"
              >
                Add Billing Details
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Edit Billing Details Modal (matches screenshot layout) */}
      <dialog
        ref={billingDialogRef}
        aria-labelledby={billingHeadingId}
        onClick={(event) => {
          const dialog = billingDialogRef.current;
          if (!dialog) return;
          const rect = dialog.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          ) {
            dialog.close();
          }
        }}
        className="m-auto w-[min(31rem,calc(100dvw-2rem))] rounded-[20px] border border-rule-strong bg-surface p-0 text-ink shadow-[0_24px_60px_rgba(38,27,19,0.22)]"
      >
        <div className="relative px-6 pt-6 pb-2">
          <button
            type="button"
            onClick={() => billingDialogRef.current?.close()}
            aria-label="Close modal"
            className="absolute right-5 top-5 rounded-full p-1.5 text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" />
          </button>

          <h2 id={billingHeadingId} className="text-lg font-bold tracking-tight text-ink">
            Edit Billing Details
          </h2>
          <p className="mt-1 text-xs text-ink-secondary">
            Update your billing name, address, and tax details for invoices.
          </p>
        </div>

        <form
          action={isAuthenticated ? billingAction : handleGuestBillingSubmit}
          className="space-y-4 px-6 pt-3 pb-6"
        >
          {(isAuthenticated ? billingState.error : guestError) ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-accent/40 bg-accent-tint/50 px-3.5 py-2.5 text-xs text-ink">
              <AlertCircle aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <span>{isAuthenticated ? billingState.error : guestError}</span>
            </div>
          ) : null}

          {(isAuthenticated ? billingState.saved : guestSaved) ? (
            <div className="flex items-center gap-2 rounded-[10px] border border-positive/40 bg-canvas px-3.5 py-2.5 text-xs text-ink">
              <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-positive" />
              <span>
                {isAuthenticated
                  ? (billingState.message ?? "Billing details saved.")
                  : "Saved in guest preview."}
              </span>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="bill-name" className="block text-xs font-semibold text-ink">
              Billing Name
            </label>
            <input
              id="bill-name"
              name="billingName"
              type="text"
              required
              minLength={2}
              defaultValue={activeBilling?.billingName ?? ""}
              placeholder="Name or company name"
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-[#D49A0B] focus:outline-none focus:ring-2 focus:ring-[#D49A0B]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bill-country" className="block text-xs font-semibold text-ink">
              Country
            </label>
            <select
              id="bill-country"
              name="country"
              value={selectedCountry}
              onChange={(event) => {
                setSelectedCountry(event.target.value);
                setSelectedState("");
              }}
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2 text-sm text-ink focus:border-[#D49A0B] focus:outline-none focus:ring-2 focus:ring-[#D49A0B]/20"
            >
              {COUNTRIES.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bill-state" className="block text-xs font-semibold text-ink">
              State
            </label>
            {selectedCountry === "India" ? (
              <select
                id="bill-state"
                name="state"
                value={selectedState}
                onChange={(event) => setSelectedState(event.target.value)}
                className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2 text-sm text-ink focus:border-[#D49A0B] focus:outline-none focus:ring-2 focus:ring-[#D49A0B]/20"
              >
                <option value="">Select state</option>
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="bill-state"
                name="state"
                type="text"
                value={selectedState}
                onChange={(event) => setSelectedState(event.target.value)}
                placeholder="State / Province / Region"
                className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-[#D49A0B] focus:outline-none focus:ring-2 focus:ring-[#D49A0B]/20"
              />
            )}
          </div>

          <div className="space-y-2">
            <label htmlFor="bill-address-1" className="block text-xs font-semibold text-ink">
              Address
            </label>
            <input
              id="bill-address-1"
              name="addressLine1"
              type="text"
              required
              minLength={3}
              defaultValue={activeBilling?.addressLine1 ?? ""}
              placeholder="Street address"
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-[#D49A0B] focus:outline-none focus:ring-2 focus:ring-[#D49A0B]/20"
            />
            <input
              id="bill-address-2"
              name="addressLine2"
              type="text"
              aria-label="Apartment, suite, etc."
              defaultValue={activeBilling?.addressLine2 ?? ""}
              placeholder="Apartment, suite, etc."
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-[#D49A0B] focus:outline-none focus:ring-2 focus:ring-[#D49A0B]/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="bill-city" className="block text-xs font-semibold text-ink">
                City
              </label>
              <input
                id="bill-city"
                name="city"
                type="text"
                required
                minLength={2}
                defaultValue={activeBilling?.city ?? ""}
                className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2 text-sm text-ink focus:border-[#D49A0B] focus:outline-none focus:ring-2 focus:ring-[#D49A0B]/20"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="bill-postal" className="block text-xs font-semibold text-ink">
                Postal Code
              </label>
              <input
                id="bill-postal"
                name="postalCode"
                type="text"
                defaultValue={activeBilling?.postalCode ?? ""}
                className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2 text-sm text-ink focus:border-[#D49A0B] focus:outline-none focus:ring-2 focus:ring-[#D49A0B]/20"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bill-tax" className="block text-xs font-semibold text-ink">
              GSTIN <span className="font-normal text-ink-secondary">(optional)</span>
            </label>
            <input
              id="bill-tax"
              name="taxId"
              type="text"
              defaultValue={activeBilling?.taxId ?? ""}
              placeholder="E.G., 27AABCU9603R1ZM"
              className="w-full rounded-[10px] border border-rule bg-surface px-3.5 py-2 font-mono text-xs uppercase text-ink placeholder:text-ink-muted/70 focus:border-[#D49A0B] focus:outline-none focus:ring-2 focus:ring-[#D49A0B]/20"
            />
          </div>

          <div className="space-y-3 pt-1">
            <p className="text-[11px] text-ink-secondary">
              Changes apply to future invoices only.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => billingDialogRef.current?.close()}
                className="rounded-[10px] border border-rule bg-surface px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBillingPending}
                className="rounded-[10px] bg-[#14171F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#232836] disabled:opacity-60"
              >
                {isBillingPending ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </div>
  );
}
