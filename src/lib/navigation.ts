export type NavGroup = "directory" | "workspace";

export interface NavSectionItem {
  readonly id:
    | "home"
    | "people"
    | "projects"
    | "organisations"
    | "opportunities"
    | "experiences"
    | "messages"
    | "notifications"
    | "profile"
    | "settings";
  readonly label: string;
  readonly href: string;
  readonly group: NavGroup;
  readonly summary: string;
}

export const WIP_SECTIONS: readonly NavSectionItem[] = [
  {
    id: "home",
    label: "Home",
    href: "/",
    group: "directory",
    summary: "Featured work, creative professionals, organisations, and opportunities.",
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
    id: "experiences",
    label: "Experiences",
    href: "/experiences",
    group: "directory",
    summary: "Curated workshops, sessions, and community gatherings.",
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
    summary: "Curated portfolio entries, accepted credits, and privacy controls.",
  },
  {
    id: "settings",
    label: "Settings",
    href: "/settings/profile",
    group: "workspace",
    summary: "Personal info, billing & subscription, and workspace storage limits.",
  },
] as const;

export const PRIMARY_DISCOVERY_NAV = WIP_SECTIONS.filter(
  (section) =>
    section.id === "people" ||
    section.id === "projects" ||
    section.id === "organisations" ||
    section.id === "opportunities" ||
    section.id === "experiences",
);

export const DIRECTORY_SECTIONS = WIP_SECTIONS.filter(
  (section) => section.group === "directory",
);

export const WORKSPACE_SECTIONS = WIP_SECTIONS.filter(
  (section) => section.group === "workspace",
);
