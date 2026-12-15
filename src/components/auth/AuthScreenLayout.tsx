import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { GlyphStamp, WipWordmark } from "@/components/ui";

export interface AuthScreenLayoutProps {
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly children: ReactNode;
}

/**
 * Focused, warm-editorial layout for authentication and profile onboarding screens.
 */
export function AuthScreenLayout({
  eyebrow,
  title,
  subtitle,
  children,
}: AuthScreenLayoutProps) {
  return (
    <div className="min-block-size-[100dvh] bg-canvas text-ink flex flex-col">
      <header className="w-full px-5 py-4 sm:px-8 flex items-center justify-between border-b border-rule/70">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          <WipWordmark size="sm" />
          <span className="hidden sm:inline text-xs text-ink-secondary">
            Work In Progress.
          </span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-rule-strong hover:text-ink"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          <span>explore directory</span>
        </Link>
      </header>

      <main className="flex-1 w-full px-5 py-8 sm:px-8 lg:px-12 lg:py-12 flex items-center justify-center">
        <div className="w-full max-w-[78rem] grid gap-6 lg:grid-cols-12 items-stretch">
          {/* Left Editorial Identity Column */}
          <aside className="relative overflow-hidden lg:col-span-5 rounded-[22px] bg-[#261B13] text-[#FAF7EF] p-8 sm:p-10 flex flex-col justify-between gap-10 shadow-[0_20px_50px_rgba(38,27,19,0.16)]">
            {/* Subtle Flegrei Geometric Watermark */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -bottom-8 opacity-[0.06] text-[#FAF7EF]"
            >
              <WipWordmark size="lg" className="h-28 w-auto text-[#FAF7EF]" />
            </div>

            <div className="relative z-10 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#FAF7EF]/15 bg-[#FAF7EF]/10 px-3.5 py-1 text-[11px] font-medium text-[#FAF7EF]/90">
                <GlyphStamp glyph="w" className="h-2.5 text-[#B64A35]" />
                <span>{eyebrow}</span>
              </div>

              <div className="space-y-3.5">
                <h1 className="font-serif text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-[#FAF7EF]">
                  {title}
                </h1>
                <p className="text-sm leading-relaxed text-[#FAF7EF]/80">
                  {subtitle}
                </p>
              </div>
            </div>

            <div className="relative z-10 space-y-3.5 border-t border-[#FAF7EF]/15 pt-6 text-xs text-[#FAF7EF]/80">
              <div className="flex items-start gap-3">
                <GlyphStamp glyph="w" className="mt-0.5 h-2.5 shrink-0 text-[#B64A35]" />
                <p>
                  <strong className="font-semibold text-[#FAF7EF]">Work over popularity.</strong>{" "}
                  No follower counters or vanity metrics.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <GlyphStamp glyph="i" className="mt-0.5 h-2.5 shrink-0 text-[#FAF7EF]/70" />
                <p>
                  <strong className="font-semibold text-[#FAF7EF]">You control your credits.</strong>{" "}
                  Project creators cannot silently alter accepted contributions.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <GlyphStamp glyph="p" className="mt-0.5 h-2.5 shrink-0 text-[#B64A35]" />
                <p>
                  <strong className="font-semibold text-[#FAF7EF]">Built for every craft.</strong>{" "}
                  Creators, crew, editors, studios, agencies, and brands.
                </p>
              </div>
            </div>
          </aside>

          {/* Right Form Surface */}
          <section className="lg:col-span-7 rounded-[22px] border border-rule bg-surface p-7 sm:p-10 flex flex-col justify-center shadow-[0_12px_36px_rgba(38,27,19,0.04)]">
            {children}
          </section>
        </div>
      </main>
    </div>
  );
}
