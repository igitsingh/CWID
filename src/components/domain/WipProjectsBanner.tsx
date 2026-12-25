import Link from "next/link";
import { WipWordmark } from "@/components/ui/WipWordmark";

/**
 * Crisp architectural benchmark rate specimen card for the WIP Projects banner.
 */
function WipProjectsRateSpecimen() {
  const sampleRates = [
    { role: "Brand Film · Offline Edit", rate: "₹85k – ₹1.6L" },
    { role: "Documentary · DI & Finishing", rate: "₹60k – ₹1.2L" },
  ] as const;

  return (
    <div
      aria-hidden="true"
      className="w-64 shrink-0 space-y-2 rounded-[14px] border border-[#BFD0A6] bg-[#FAF7EF]/92 p-3 shadow-[0_8px_20px_rgba(38,27,19,0.06)]"
    >
      <div className="flex items-center justify-between border-b border-rule pb-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#2E4822]">
          Rate Benchmarks
        </span>
        <span className="rounded-full bg-[#E5EED4] px-2 py-0.5 text-[10px] font-semibold text-[#2E4822]">
          Disclosed
        </span>
      </div>
      {sampleRates.map((item) => (
        <div
          key={item.role}
          className="flex items-center justify-between gap-2 rounded-[9px] border border-rule bg-surface px-2.5 py-2"
        >
          <span className="truncate text-[11px] font-medium text-ink">
            {item.role}
          </span>
          <span className="shrink-0 font-mono text-[11px] font-semibold text-[#2E4822]">
            {item.rate}
          </span>
        </div>
      ))}
    </div>
  );
}

export function WipProjectsBanner({
  showDirectoryCta = true,
}: {
  readonly showDirectoryCta?: boolean;
}) {
  return (
    <section
      aria-label="WIP Projects rate benchmarking"
      className="overflow-hidden rounded-[20px] border border-[#BFD0A6] bg-[linear-gradient(105deg,#FBFDF7_0%,#E8F0D8_56%,#B4CA92_100%)] px-6 py-5 sm:px-8 sm:py-6 shadow-[0_6px_22px_rgba(59,89,45,0.06)]"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl space-y-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#BBD09D] bg-[#E5EED4] px-2.5 py-1 text-[11px] font-semibold text-[#2E4822]">
            <WipWordmark
              size="xs"
              className="inline-flex [&_svg]:h-2.5 [&_svg]:text-current"
            />
            <span>projects</span>
          </span>

          {showDirectoryCta ? (
            <h2 className="text-2xl sm:text-[1.7rem] font-semibold leading-[1.16] tracking-tight text-[#1A2415]">
              Not sure what to quote?
              <br />
              See real project rates on{" "}
              <span className="inline-flex items-baseline gap-1.5">
                <WipWordmark
                  size="sm"
                  className="inline-flex translate-y-[1px] [&_svg]:h-[1.05rem] [&_svg]:text-current"
                />
                <span className="font-display italic font-normal">Projects.</span>
              </span>
            </h2>
          ) : (
            <h1
              id="main-heading"
              tabIndex={-1}
              className="text-2xl sm:text-[1.7rem] font-semibold leading-[1.16] tracking-tight text-[#1A2415] focus:outline-none"
            >
              Not sure what to quote?
              <br />
              See real project rates on{" "}
              <span className="inline-flex items-baseline gap-1.5">
                <WipWordmark
                  size="sm"
                  className="inline-flex translate-y-[1px] [&_svg]:h-[1.05rem] [&_svg]:text-current"
                />
                <span className="font-display italic font-normal">Projects.</span>
              </span>
            </h1>
          )}

          <p className="text-xs sm:text-sm text-[#43553A]">
            Check real shoots, crew roles, and disclosed payouts before you send your next estimate.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {showDirectoryCta ? (
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 rounded-[10px] bg-[#26160C] px-4 py-2.5 text-xs font-semibold text-[#FAF7EF] transition-colors hover:bg-[#3A2315]"
              >
                Explore WIP Projects
              </Link>
            ) : (
              <Link
                href="/profile"
                className="inline-flex items-center gap-2 rounded-[10px] bg-[#26160C] px-4 py-2.5 text-xs font-semibold text-[#FAF7EF] transition-colors hover:bg-[#3A2315]"
              >
                Add a project &amp; rate
              </Link>
            )}
            <span className="text-xs font-medium text-[#34462B]">
              Real work. Real roles. Transparent payouts.
            </span>
          </div>
        </div>

        <div className="hidden sm:flex items-center justify-end pr-2 md:pr-4">
          <WipProjectsRateSpecimen />
        </div>
      </div>
    </section>
  );
}
