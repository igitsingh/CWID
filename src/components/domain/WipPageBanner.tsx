import Link from "next/link";
import { WipWordmark } from "@/components/ui/WipWordmark";

export type WipPageBannerVariant =
  | "people"
  | "organisations"
  | "opportunities"
  | "experiences"
  | "messages"
  | "notifications";

interface BannerSpec {
  readonly badge: string;
  readonly leadQuestion: string;
  readonly headlinePrefix: string;
  readonly headlineAccent: string;
  readonly description: string;
  readonly ctaLabel: string;
  readonly ctaHref: string;
  readonly microNote: string;
  readonly specimenTitle: string;
  readonly specimenStatus: string;
  readonly specimenRows: readonly {
    readonly left: string;
    readonly right: string;
  }[];
  readonly containerClass: string;
  readonly badgeClass: string;
  readonly titleClass: string;
  readonly bodyClass: string;
  readonly microClass: string;
  readonly specimenBorderClass: string;
  readonly specimenStatusClass: string;
  readonly specimenValueClass: string;
}

const BANNER_SPECS: Readonly<Record<WipPageBannerVariant, BannerSpec>> = {
  people: {
    badge: "people",
    leadQuestion: "Hiring behind the camera or on the cut?",
    headlinePrefix: "Find crew by ",
    headlineAccent: "Credits.",
    description:
      "Browse editors, directors, colorists, and designers indexed by shipped work—never follower counts.",
    ctaLabel: "Build your WIP profile",
    ctaHref: "/profile",
    microNote: "Verified work. Real roles. Zero popularity metrics.",
    specimenTitle: "Crew Discovery",
    specimenStatus: "Verified",
    specimenRows: [
      { left: "Video Editor · Credits", right: "Open" },
      { left: "Director · Confirmed", right: "Active" },
    ],
    containerClass:
      "border-[#B8CBE8] bg-[linear-gradient(105deg,#F7FAFE_0%,#E2EBF8_56%,#9EB7E3_100%)] shadow-[0_6px_22px_rgba(32,57,102,0.07)]",
    badgeClass: "border-[#B8CBE8] bg-[#E6EFFC] text-[#1C3563]",
    titleClass: "text-[#141F35]",
    bodyClass: "text-[#354B73]",
    microClass: "text-[#253A5E]",
    specimenBorderClass: "border-[#B8CBE8]",
    specimenStatusClass: "bg-[#E6EFFC] text-[#1C3563]",
    specimenValueClass: "text-[#1C3563]",
  },
  organisations: {
    badge: "organisations",
    leadQuestion: "Want to see who commissioned the shoot?",
    headlinePrefix: "Explore studios on ",
    headlineAccent: "Organisations.",
    description:
      "Production houses, agencies, and creator brands linked directly to the shoots and crew they credit.",
    ctaLabel: "Browse projects & studios",
    ctaHref: "/projects",
    microNote: "Studios, brands, and agencies on record.",
    specimenTitle: "Studio Index",
    specimenStatus: "Linked",
    specimenRows: [
      { left: "Production House · Crew", right: "Active" },
      { left: "Creative Agency · Spots", right: "Public" },
    ],
    containerClass:
      "border-[#D5C7B2] bg-[linear-gradient(105deg,#FBF8F3_0%,#EAE0D1_56%,#C5B398_100%)] shadow-[0_6px_22px_rgba(38,27,19,0.06)]",
    badgeClass: "border-[#D5C7B2] bg-[#EFE7DA] text-[#4B3724]",
    titleClass: "text-[#221912]",
    bodyClass: "text-[#574536]",
    microClass: "text-[#423225]",
    specimenBorderClass: "border-[#D5C7B2]",
    specimenStatusClass: "bg-[#EFE7DA] text-[#4B3724]",
    specimenValueClass: "text-[#4B3724]",
  },
  opportunities: {
    badge: "opportunities",
    leadQuestion: "Tired of vague DMs and hidden budgets?",
    headlinePrefix: "Pitch with clarity on ",
    headlineAccent: "Opportunities.",
    description:
      "Paid commissions, retainers, and unpaid collaborations stay clearly separated before you apply.",
    ctaLabel: "Prepare a WIP Slate",
    ctaHref: "/profile",
    microNote: "Clear scopes. Disclosed compensation.",
    specimenTitle: "Open Briefs",
    specimenStatus: "Separated",
    specimenRows: [
      { left: "Paid Commission · Scope", right: "Paid" },
      { left: "Creator Collab · Credit", right: "Collab" },
    ],
    containerClass:
      "border-[#E2C97D] bg-[linear-gradient(105deg,#FEFBF1_0%,#F7E8B6_56%,#DFB44A_100%)] shadow-[0_6px_22px_rgba(116,86,18,0.08)]",
    badgeClass: "border-[#DFC26D] bg-[#FBF0C9] text-[#5B4209]",
    titleClass: "text-[#241B09]",
    bodyClass: "text-[#5D491B]",
    microClass: "text-[#483711]",
    specimenBorderClass: "border-[#E2C97D]",
    specimenStatusClass: "bg-[#FBF0C9] text-[#5B4209]",
    specimenValueClass: "text-[#5B4209]",
  },
  experiences: {
    badge: "experiences",
    leadQuestion: "Want to learn, host, or meet in person?",
    headlinePrefix: "Join sessions on ",
    headlineAccent: "Experiences.",
    description:
      "Curated workshops, coffee tastings, film discussions, and community gatherings—online and in-person.",
    ctaLabel: "Explore categories below",
    ctaHref: "#experiences-directory",
    microNote: "Small-group sessions. Real communities.",
    specimenTitle: "Upcoming Sessions",
    specimenStatus: "Curated",
    specimenRows: [
      { left: "Art & Craft · Workshop", right: "In-Person" },
      { left: "Culture & Learning · Talk", right: "Online" },
    ],
    containerClass:
      "border-[#CBB8E6] bg-[linear-gradient(105deg,#FAF7FD_0%,#EAE1F6_56%,#B69CD9_100%)] shadow-[0_6px_22px_rgba(74,45,115,0.08)]",
    badgeClass: "border-[#CBB8E6] bg-[#EFE8FA] text-[#43256E]",
    titleClass: "text-[#1E1133]",
    bodyClass: "text-[#4A326D]",
    microClass: "text-[#382159]",
    specimenBorderClass: "border-[#CBB8E6]",
    specimenStatusClass: "bg-[#EFE8FA] text-[#43256E]",
    specimenValueClass: "text-[#43256E]",
  },
  messages: {
    badge: "messages",
    leadQuestion: "Keep work threads out of random DMs.",
    headlinePrefix: "Coordinate cleanly in ",
    headlineAccent: "Messages.",
    description:
      "Direct conversations anchored to shared projects, credit reviews, and scoped opportunities.",
    ctaLabel: "Explore opportunities",
    ctaHref: "/opportunities",
    microNote: "Project-anchored. Zero cold spam.",
    specimenTitle: "Inbox Context",
    specimenStatus: "Anchored",
    specimenRows: [
      { left: "Credit Review · Role check", right: "Thread" },
      { left: "Brief Inquiry · Scoped", right: "Direct" },
    ],
    containerClass:
      "border-[#D9CEBC] bg-[linear-gradient(105deg,#FCF9F4_0%,#EFE7DA_56%,#D3C5B0_100%)] shadow-[0_6px_22px_rgba(38,27,19,0.05)]",
    badgeClass: "border-[#D9CEBC] bg-[#F2ECE1] text-[#4E3C2D]",
    titleClass: "text-[#231A13]",
    bodyClass: "text-[#59493B]",
    microClass: "text-[#45382C]",
    specimenBorderClass: "border-[#D9CEBC]",
    specimenStatusClass: "bg-[#F2ECE1] text-[#4E3C2D]",
    specimenValueClass: "text-[#4E3C2D]",
  },
  notifications: {
    badge: "notifications",
    leadQuestion: "Only the signals that actually matter.",
    headlinePrefix: "Track consent in ",
    headlineAccent: "Notifications.",
    description:
      "Credit attribution invitations, role amendment requests, and operational updates—never engagement bait.",
    ctaLabel: "Open my profile",
    ctaHref: "/profile",
    microNote: "Operational alerts. Contributor consent first.",
    specimenTitle: "Consent Signals",
    specimenStatus: "High-Signal",
    specimenRows: [
      { left: "Credit Invitation · Review", right: "Action" },
      { left: "Brief Deadline · Upcoming", right: "Notice" },
    ],
    containerClass:
      "border-[#DFBCB0] bg-[linear-gradient(105deg,#FDF8F5_0%,#F4E1D9_56%,#D9A28F_100%)] shadow-[0_6px_22px_rgba(145,62,43,0.06)]",
    badgeClass: "border-[#DFBCB0] bg-[#F8E7E1] text-[#78301F]",
    titleClass: "text-[#261410]",
    bodyClass: "text-[#5E352B]",
    microClass: "text-[#48261E]",
    specimenBorderClass: "border-[#DFBCB0]",
    specimenStatusClass: "bg-[#F8E7E1] text-[#78301F]",
    specimenValueClass: "text-[#78301F]",
  },
};

export function WipPageBanner({
  variant,
}: {
  readonly variant: WipPageBannerVariant;
}) {
  const spec = BANNER_SPECS[variant];

  return (
    <section
      aria-label={spec.badge}
      className={`overflow-hidden rounded-[20px] border px-6 py-5 sm:px-8 sm:py-6 ${spec.containerClass}`}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl space-y-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-[11px] font-semibold ${spec.badgeClass}`}
          >
            <WipWordmark
              size="xs"
              className="inline-flex [&_svg]:h-2.5 [&_svg]:text-current"
            />
            <span>{spec.badge}</span>
          </span>

          <h1
            id="main-heading"
            tabIndex={-1}
            className={`text-2xl sm:text-[1.7rem] font-semibold leading-[1.16] tracking-tight focus:outline-none ${spec.titleClass}`}
          >
            {spec.leadQuestion}
            <br />
            {spec.headlinePrefix}
            <span className="inline-flex items-baseline gap-1.5">
              <WipWordmark
                size="sm"
                className="inline-flex translate-y-[1px] [&_svg]:h-[1.05rem] [&_svg]:text-current"
              />
              <span className="font-display italic font-normal">
                {spec.headlineAccent}
              </span>
            </span>
          </h1>

          <p className={`text-xs sm:text-sm ${spec.bodyClass}`}>
            {spec.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={spec.ctaHref}
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#26160C] px-4 py-2.5 text-xs font-semibold text-[#FAF7EF] transition-colors hover:bg-[#3A2315]"
            >
              {spec.ctaLabel}
            </Link>
            <span className={`text-xs font-medium ${spec.microClass}`}>
              {spec.microNote}
            </span>
          </div>
        </div>

        <div className="hidden sm:flex items-center justify-end pr-2 md:pr-4">
          <div
            aria-hidden="true"
            className={`w-64 shrink-0 space-y-2 rounded-[14px] border bg-[#FAF7EF]/92 p-3 shadow-[0_8px_20px_rgba(38,27,19,0.06)] ${spec.specimenBorderClass}`}
          >
            <div className="flex items-center justify-between border-b border-rule pb-2">
              <span
                className={`font-mono text-[10px] uppercase tracking-[0.12em] ${spec.specimenValueClass}`}
              >
                {spec.specimenTitle}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${spec.specimenStatusClass}`}
              >
                {spec.specimenStatus}
              </span>
            </div>
            {spec.specimenRows.map((row) => (
              <div
                key={row.left}
                className="flex items-center justify-between gap-2 rounded-[9px] border border-rule bg-surface px-2.5 py-2"
              >
                <span className="truncate text-[11px] font-medium text-ink">
                  {row.left}
                </span>
                <span
                  className={`shrink-0 font-mono text-[11px] font-semibold ${spec.specimenValueClass}`}
                >
                  {row.right}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
