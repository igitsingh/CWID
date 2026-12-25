import Link from "next/link";
import { buttonClasses, Surface } from "@/components/ui";

export default function ExperienceNotFound() {
  return (
    <Surface className="p-8 sm:p-10 space-y-4">
      <div className="space-y-1.5">
        <p className="font-mono text-xs uppercase tracking-wider text-ink-secondary">
          WIP Experiences
        </p>
        <h1 className="font-display text-2xl font-medium text-ink">
          This experience is not available
        </h1>
        <p className="max-w-lg text-sm text-ink-secondary">
          The experience may have been removed, is not yet published, or the link may be incorrect.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/experiences"
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          Browse Experiences
        </Link>
        <Link
          href="/experiences/my"
          className={buttonClasses({ variant: "secondary", size: "md" })}
        >
          My Experiences
        </Link>
      </div>
    </Surface>
  );
}
