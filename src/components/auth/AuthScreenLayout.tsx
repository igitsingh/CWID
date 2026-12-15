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

      <main className="flex-1 w-full px-5 py-8 sm:px-8 lg:py-12 flex items-center justify-center">
        <div className="w-full max-w-6xl grid gap-6 lg:grid-cols-12 items-stretch">
          {/* Left Editorial Identity Column */}
          <aside className="lg:col-span-5 rounded-[20px] bg-rail-ink text-surface p-7 sm:p-9 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-surface/10 px-3 py-1 text-[11px] font-medium text-surface/85">
                <GlyphStamp glyph="w" className="h-2.5 text-accent" />
                <span>{eyebrow}</span>
              </div>

              <div className="space-y-3">
                <h1 className="font-serif text-3xl sm:text-4xl leading-[1.1] tracking-tight text-surface">
                  {title}
                </h1>
                <p className="text-sm leading-relaxed text-surface/75">
                  {subtitle}
                </p>
              </div>
            </div>

            <div className="space-y-3 border-t border-surface/15 pt-6 text-xs text-surface/75">
              <div className="flex items-start gap-2.5">
                <GlyphStamp glyph="w" className="mt-0.5 h-2.5 text-accent" />
                <p>
                  <strong className="font-semibold text-surface">Work over popularity.</strong>{" "}
                  No follower counters or vanity metrics.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <GlyphStamp glyph="i" className="mt-0.5 h-2.5 text-surface/65" />
                <p>
                  <strong className="font-semibold text-surface">You control your credits.</strong>{" "}
                  Project creators cannot silently alter accepted contributions.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <GlyphStamp glyph="p" className="mt-0.5 h-2.5 text-accent" />
                <p>
                  <strong className="font-semibold text-surface">Built for every craft.</strong>{" "}
                  Creators, crew, editors, studios, agencies, and brands.
                </p>
              </div>
            </div>
          </aside>

          {/* Right Form Surface */}
          <section className="lg:col-span-7 rounded-[20px] border border-rule bg-surface p-6 sm:p-9 flex flex-col justify-center">
            {children}
          </section>
        </div>
      </main>
    </div>
  );
}
