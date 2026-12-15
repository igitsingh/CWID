import type { PortfolioEntry } from "@/modules/projects";

/**
 * Curated Portfolio Entries: how each professional chooses to frame and highlight
 * specific accepted credits on their personal CWID profile.
 * Framing a project here never modifies the shared ProjectRecord or another person's CreditRecord.
 */
export const DEMO_PORTFOLIO_ENTRIES: readonly PortfolioEntry[] = [
  {
    id: "port-tk-1",
    ownerPersonId: "person-tomasz-kowalski",
    projectId: "proj-kiln-and-harbour",
    creditId: "credit-kh-2",
    customHeading: "Kiln & Harbour — Natural-Light 16mm Case Study",
    curatorCommentary:
      "Selected to show mixed-daylight interior exposure inside working wood-fired kilns without supplemental HMI fixtures.",
    displayOrder: 1,
    isVisibleOnProfile: true,
  },
  {
    id: "port-tk-2",
    ownerPersonId: "person-tomasz-kowalski",
    projectId: "proj-meridian-09",
    creditId: "credit-m09-2",
    customHeading: "Meridian 09 — Alpine Dusk Prime Lens Study",
    curatorCommentary:
      "Demonstrates wide-open optical contrast retention at T1.5 during blue hour in alpine workshops.",
    displayOrder: 2,
    isVisibleOnProfile: true,
  },
  {
    id: "port-ad-1",
    ownerPersonId: "person-ananya-deshmukh",
    projectId: "proj-kiln-and-harbour",
    creditId: "credit-kh-1",
    customHeading: "Kiln & Harbour — Long-Term Observational Direction",
    curatorCommentary:
      "Two-winter field direction built on repeat trust with four coastal workshops.",
    displayOrder: 1,
    isVisibleOnProfile: true,
  },
  {
    id: "port-ad-2",
    ownerPersonId: "person-ananya-deshmukh",
    projectId: "proj-monsoon-soundings",
    creditId: "credit-ms-1",
    customHeading: "Monsoon Soundings — Acoustic Narrative Short",
    curatorCommentary:
      "Scripted around location acoustics first and visual blocking second.",
    displayOrder: 2,
    isVisibleOnProfile: true,
  },
  {
    id: "port-mt-1",
    ownerPersonId: "person-meiling-tan",
    projectId: "proj-the-quiet-economy",
    creditId: "credit-qe-2",
    customHeading: "The Quiet Economy — 38-Minute Documentary Essay Cut",
    curatorCommentary:
      "Balances investigative financial records with paced workshop portraiture for long-form YouTube viewing.",
    displayOrder: 1,
    isVisibleOnProfile: true,
  },
  {
    id: "port-mt-2",
    ownerPersonId: "person-meiling-tan",
    projectId: "proj-afterlight",
    creditId: "credit-af-2",
    customHeading: "Afterlight — Multi-Episode Structural Assembly",
    curatorCommentary:
      "Maintained unified nocturnal rhythm across four independent restoration units.",
    displayOrder: 2,
    isVisibleOnProfile: true,
  },
  {
    id: "port-no-1",
    ownerPersonId: "person-nia-okafor",
    projectId: "proj-the-quiet-economy",
    creditId: "credit-qe-1",
    customHeading: "The Quiet Economy — Flagship Independent Documentary",
    curatorCommentary:
      "Produced independently through Quiet Economy Press with full crew attribution and revenue-share transparency.",
    displayOrder: 1,
    isVisibleOnProfile: true,
  },
  {
    id: "port-no-2",
    ownerPersonId: "person-nia-okafor",
    projectId: "proj-signal-and-salt",
    creditId: "credit-ss-1",
    customHeading: "Signal & Salt — Narrative Audio Series",
    curatorCommentary:
      "Six-part documentary podcast built from original maritime oral-history tapes.",
    displayOrder: 2,
    isVisibleOnProfile: true,
  },
  {
    id: "port-cb-1",
    ownerPersonId: "person-claire-beaumont",
    projectId: "proj-loom-and-mineral",
    creditId: "credit-lm-1",
    customHeading: "Loom & Mineral — Tactile Material Monograph",
    curatorCommentary:
      "Directed and photographed 28 medium-format plates uniting raw dye workshops and optical glass.",
    displayOrder: 1,
    isVisibleOnProfile: true,
  },
  {
    id: "port-da-1",
    ownerPersonId: "person-devon-alverez",
    projectId: "proj-monsoon-soundings",
    creditId: "credit-ms-2",
    customHeading: "Monsoon Soundings — Hydrophone & 5.1 Soundscape",
    curatorCommentary:
      "Submerged cistern acoustics carried through final theatrical 5.1 mixing.",
    displayOrder: 1,
    isVisibleOnProfile: true,
  },
  {
    id: "port-kt-1",
    ownerPersonId: "person-kenji-takahashi",
    projectId: "proj-atlas-of-craft",
    creditId: "credit-ac-2",
    customHeading: "Atlas of Craft — Issue 04 Editorial System",
    curatorCommentary:
      "Swiss-grid 140-page print publication documenting independent labs and studios.",
    displayOrder: 1,
    isVisibleOnProfile: true,
  },
  {
    id: "port-ms-1",
    ownerPersonId: "person-mateo-silva",
    projectId: "proj-meridian-09",
    creditId: "credit-m09-4",
    customHeading: "Meridian 09 — Cross-Border Alpine Unit Production",
    curatorCommentary:
      "Managed dual-country logistics, carnets, and equitable crew contracts.",
    displayOrder: 1,
    isVisibleOnProfile: true,
  },
];
