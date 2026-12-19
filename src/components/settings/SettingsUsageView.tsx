"use client";

import {
  Archive,
  Database,
  Files,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
} from "lucide-react";
import { useAuthSession } from "@/components/auth/AuthSessionProvider";
import { cn } from "@/lib/cn";
import {
  formatStorageMb,
  getPlanLimits,
  type UserSettingsSnapshot,
} from "@/modules/settings/types";

interface MeterCardProps {
  readonly icon: typeof Layers;
  readonly iconContainerClass: string;
  readonly title: string;
  readonly subtitle: string;
  readonly valueLabel: string;
  readonly percent?: number;
}

function UsageMetricCard({
  icon: Icon,
  iconContainerClass,
  title,
  subtitle,
  valueLabel,
  percent,
}: MeterCardProps) {
  const showBar = typeof percent === "number";
  const clamped = showBar ? Math.max(0, Math.min(100, percent)) : 0;

  return (
    <div className="rounded-[16px] border border-rule bg-surface p-5 shadow-[0_1px_2px_rgba(38,27,19,0.03)]">
      <div className="flex items-center gap-3.5">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-[12px]",
            iconContainerClass,
          )}
        >
          <Icon aria-hidden="true" className="size-4.5" strokeWidth={1.85} />
        </div>
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4 text-xs">
        <span className="text-ink-secondary">{subtitle}</span>
        <span className="font-semibold tabular-nums text-ink">{valueLabel}</span>
      </div>

      {showBar ? (
        <div
          role="progressbar"
          aria-label={title}
          aria-valuenow={Math.round(clamped)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
        >
          <div
            className={cn(
              "h-full rounded-full transition-all duration-300",
              clamped >= 90 ? "bg-accent" : "bg-[#16A34A]",
            )}
            style={{ width: `${clamped > 0 ? Math.max(2.5, clamped) : 0}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

export function SettingsUsageView({
  snapshot,
}: {
  readonly snapshot: UserSettingsSnapshot;
}) {
  const { isPro: sessionIsPro, openUpgradeModal } = useAuthSession();
  const activePlan =
    snapshot.isAuthenticated
      ? sessionIsPro || snapshot.plan === "pro"
        ? "pro"
        : "free"
      : sessionIsPro
        ? "pro"
        : "free";
  const limits = getPlanLimits(activePlan);
  const { usage } = snapshot;

  const slatesPercent = (usage.slatesCount / limits.slatesLimit) * 100;
  const portfolioPercent =
    (usage.portfolioEntriesCount / limits.portfolioEntriesLimit) * 100;
  const vaultPercent = (usage.storedAssetsCount / limits.vaultItemsLimit) * 100;
  const storagePercent = (usage.storageBytesUsed / limits.storageLimitBytes) * 100;
  const storageLimitLabel = activePlan === "pro" ? "10 GB" : "500 MB";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1
          id="main-heading"
          tabIndex={-1}
          className="text-[1.65rem] font-bold tracking-tight text-ink focus:outline-none"
        >
          Usage
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Track your storage, slates, and plan limits.
        </p>
      </div>

      {/* Usage Cards */}
      <div className="space-y-4">
        <UsageMetricCard
          icon={Layers}
          iconContainerClass="bg-[#EAF2FF] text-[#2563EB]"
          title="WIP Slates"
          subtitle="Live slates"
          valueLabel={`${usage.slatesCount} / ${limits.slatesLimit}`}
          percent={slatesPercent}
        />

        <UsageMetricCard
          icon={LayoutGrid}
          iconContainerClass="bg-[#FCEEF5] text-[#DB2777]"
          title="Portfolio Showcases"
          subtitle="Curated entries"
          valueLabel={`${usage.portfolioEntriesCount} / ${limits.portfolioEntriesLimit}`}
          percent={portfolioPercent}
        />

        <UsageMetricCard
          icon={Archive}
          iconContainerClass="bg-[#EEF0FF] text-[#4F46E5]"
          title="Vault & Credits"
          subtitle="Items stored"
          valueLabel={`${usage.storedAssetsCount} / ${limits.vaultItemsLimit.toLocaleString("en-US")}`}
          percent={vaultPercent}
        />

        <UsageMetricCard
          icon={Database}
          iconContainerClass="bg-[#ECFDF3] text-[#16A34A]"
          title="Storage"
          subtitle="Storage used"
          valueLabel={`${formatStorageMb(usage.storageBytesUsed)} / ${storageLimitLabel}`}
          percent={storagePercent}
        />

        <UsageMetricCard
          icon={ImageIcon}
          iconContainerClass="bg-[#F4EEFF] text-[#7C3AED]"
          title="Max File Size"
          subtitle="Per-file ceiling"
          valueLabel={limits.maxFileSizeLabel}
        />

        <UsageMetricCard
          icon={Files}
          iconContainerClass="bg-[#EBFBF8] text-[#0D9488]"
          title="Files per Project"
          subtitle="Per-project ceiling"
          valueLabel={String(limits.filesPerProjectLimit)}
        />
      </div>

      {/* Bottom Pro Callout */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-rule bg-surface-muted/75 px-5 py-3.5 text-xs text-ink-secondary">
        {activePlan === "pro" ? (
          <span>WIP Pro is active — every elevated limit on this page is unlocked.</span>
        ) : (
          <>
            <span>pro raises every limit on this page.</span>
            <button
              type="button"
              onClick={openUpgradeModal}
              className="font-semibold text-accent hover:underline"
            >
              Upgrade to Pro →
            </button>
          </>
        )}
      </div>
    </div>
  );
}
