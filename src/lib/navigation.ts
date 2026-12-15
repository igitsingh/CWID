export type NavGroup = "directory" | "workspace";

export interface NavSectionItem {
  readonly id:
    | "home"
    | "people"
    | "projects"
    | "organisations"
    | "opportunities"
    | "messages"
    | "notifications"
    | "profile";
  readonly label: string;
  readonly href: string;
  readonly group: NavGroup;
  readonly summary: string;
}

/**
 * Single source of truth for CWID's eight primary sections.
 * Used identically across desktop inline navigation and the mobile drawer.
 */
export const CWID_SECTIONS: readonly NavSectionItem[] = [
  {
    id: "home",
    label: "Home",
    href: "/",
    group: "directory",
    summary: "Editorial overview, work-first orientation, and structural ledger preview.",
  },
  {
    id: "people",
    label: "People",
    href: "/people",
    group: "directory",
    summary: "Creators and behind-the-scenes professionals indexed by credited work.",
  },
  {
    id: "projects",
    label: "Projects",
    href: "/projects",
    group: "directory",
    summary: "Shared records of creative work connecting independent contributors.",
  },
  {
    id: "organisations",
    label: "Organisations",
    href: "/organisations",
    group: "directory",
    summary: "Studios, agencies, production houses, publishers, and brands.",
  },
  {
    id: "opportunities",
    label: "Opportunities",
    href: "/opportunities",
    group: "directory",
    summary: "Project commissions, crew calls, and collaborative engagements.",
  },
  {
    id: "messages",
    label: "Messages",
    href: "/messages",
    group: "workspace",
    summary: "Direct project inquiries, credit confirmations, and production threads.",
  },
  {
    id: "notifications",
    label: "Notifications",
    href: "/notifications",
    group: "workspace",
    summary: "Credit attribution requests, updates, and collaboration notices.",
  },
  {
    id: "profile",
    label: "My Profile",
    href: "/profile",
    group: "workspace",
    summary: "Your curated portfolio entries, accepted credits, and privacy controls.",
  },
] as const;

export const DIRECTORY_SECTIONS = CWID_SECTIONS.filter(
  (section) => section.group === "directory",
);

export const WORKSPACE_SECTIONS = CWID_SECTIONS.filter(
  (section) => section.group === "workspace",
);
