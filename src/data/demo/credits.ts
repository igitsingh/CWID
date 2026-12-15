import type { CreditRecord } from "@/modules/projects";

export const DEMO_CREDITS: readonly CreditRecord[] = [
  // 1. Kiln & Harbour
  {
    id: "credit-kh-1",
    projectId: "proj-kiln-and-harbour",
    contributorId: "person-ananya-deshmukh",
    contributorHandle: "ananya-deshmukh",
    contributorName: "Ananya Deshmukh",
    roleTitle: "Director & Field Producer",
    department: "Direction",
    contributionNote:
      "Directed principal documentary photography across three coastal workshops and led archival research.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "paid_commission",
    },
  },
  {
    id: "credit-kh-2",
    projectId: "proj-kiln-and-harbour",
    contributorId: "person-tomasz-kowalski",
    contributorHandle: "tomasz-kowalski",
    contributorName: "Tomasz Kowalski",
    roleTitle: "Director of Photography",
    department: "Camera & Lighting",
    contributionNote:
      "16mm & digital capture on location; designed natural-light interior setups inside active kilns.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-kh-3",
    projectId: "proj-kiln-and-harbour",
    contributorId: "person-meiling-tan",
    contributorHandle: "meiling-tan",
    contributorName: "Mei-Ling Tan",
    roleTitle: "Lead Picture Editor",
    department: "Editorial",
    contributionNote:
      "Assembled narrative structure from 48 hours of observational rushes; supervised online conform.",
    acceptanceState: "accepted",
    visibility: "network_only",
    compensation: {
      disclosed: true,
      arrangement: "paid_commission",
      note: "Day-rate buyout",
    },
  },
  {
    id: "credit-kh-4",
    projectId: "proj-kiln-and-harbour",
    contributorId: "person-devon-alverez",
    contributorHandle: "devon-alverez",
    contributorName: "Devon Alverez",
    roleTitle: "Location Sound & Re-Recording Mixer",
    department: "Sound",
    contributionNote:
      "Captured harbour ambiences and mixed final theatrical 5.1 stem deliverables.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },

  // 2. Meridian 09 — Field Notes
  {
    id: "credit-m09-1",
    projectId: "proj-meridian-09",
    contributorId: "person-claire-beaumont",
    contributorHandle: "claire-beaumont",
    contributorName: "Claire Beaumont",
    roleTitle: "Creative Director",
    department: "Direction",
    contributionNote:
      "Authored campaign visual language, alpine location brief, and optical monograph pacing.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "paid_commission",
    },
  },
  {
    id: "credit-m09-2",
    projectId: "proj-meridian-09",
    contributorId: "person-tomasz-kowalski",
    contributorHandle: "tomasz-kowalski",
    contributorName: "Tomasz Kowalski",
    roleTitle: "Director of Photography",
    department: "Camera & Lighting",
    contributionNote:
      "Executed dusk optical tests on prototype 35mm and 50mm primes under ambient alpine conditions.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-m09-3",
    projectId: "proj-meridian-09",
    contributorId: "person-kenji-takahashi",
    contributorHandle: "kenji-takahashi",
    contributorName: "Kenji Takahashi",
    roleTitle: "Motion & Technical Title Designer",
    department: "Design & Motion",
    contributionNote:
      "Created optical focal-plane overlays, lens calibration plates, and end-card typography.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "paid_commission",
    },
  },
  {
    id: "credit-m09-4",
    projectId: "proj-meridian-09",
    contributorId: "person-mateo-silva",
    contributorHandle: "mateo-silva",
    contributorName: "Mateo Silva",
    roleTitle: "Line Producer",
    department: "Production",
    contributionNote:
      "Managed cross-border Swiss/French equipment carnets, alpine permits, and crew scheduling.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "salaried_staff",
    },
  },

  // 3. Afterlight (Season 1)
  {
    id: "credit-af-1",
    projectId: "proj-afterlight",
    contributorId: "person-tomasz-kowalski",
    contributorHandle: "tomasz-kowalski",
    contributorName: "Tomasz Kowalski",
    roleTitle: "Director of Photography (Episodes 1–4)",
    department: "Camera & Lighting",
    contributionNote:
      "Established tungsten-and-sodium mixed night look across four transit station shoots.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-af-2",
    projectId: "proj-afterlight",
    contributorId: "person-meiling-tan",
    contributorHandle: "meiling-tan",
    contributorName: "Mei-Ling Tan",
    roleTitle: "Supervising Editor",
    department: "Editorial",
    contributionNote:
      "Cut episodes 1 & 3 and supervised cross-episode pacing and conform lock.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "salaried_staff",
    },
  },
  {
    id: "credit-af-3",
    projectId: "proj-afterlight",
    contributorId: "person-kenji-takahashi",
    contributorHandle: "kenji-takahashi",
    contributorName: "Kenji Takahashi",
    roleTitle: "Main Title Sequence Designer",
    department: "Design & Motion",
    contributionNote:
      "Designed and animated the 40-second opening title sequence and episodic chapter markers.",
    acceptanceState: "proposed",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },

  // 4. The Quiet Economy
  {
    id: "credit-qe-1",
    projectId: "proj-the-quiet-economy",
    contributorId: "person-nia-okafor",
    contributorHandle: "nia-okafor",
    contributorName: "Nia Okafor",
    roleTitle: "Writer, Presenter & Executive Producer",
    department: "Creator & Editorial",
    contributionNote:
      "Conducted primary financial interviews across seven workshops, wrote script, and hosted on-camera segments.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "revenue_share",
      note: "Creator-owned IP",
    },
  },
  {
    id: "credit-qe-2",
    projectId: "proj-the-quiet-economy",
    contributorId: "person-meiling-tan",
    contributorHandle: "meiling-tan",
    contributorName: "Mei-Ling Tan",
    roleTitle: "Lead Documentary Essay Editor",
    department: "Editorial",
    contributionNote:
      "Edited 38-minute YouTube feature essay integrating studio A-roll, factory B-roll, and archival documents.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "paid_commission",
    },
  },

  // 5. Signal & Salt
  {
    id: "credit-ss-1",
    projectId: "proj-signal-and-salt",
    contributorId: "person-nia-okafor",
    contributorHandle: "nia-okafor",
    contributorName: "Nia Okafor",
    roleTitle: "Series Creator, Writer & Host",
    department: "Creator & Editorial",
    contributionNote:
      "Researched maritime radio transcripts, structured six-episode narrative arc, and narrated series.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "revenue_share",
    },
  },
  {
    id: "credit-ss-2",
    projectId: "proj-signal-and-salt",
    contributorId: "person-devon-alverez",
    contributorHandle: "devon-alverez",
    contributorName: "Devon Alverez",
    roleTitle: "Sound Designer & Series Mix Engineer",
    department: "Sound",
    contributionNote:
      "Designed binaural sea-state transitions, restored archival shortwave recordings, and mastered all six episodes.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "paid_commission",
    },
  },

  // 6. Loom & Mineral AW26
  {
    id: "credit-lm-1",
    projectId: "proj-loom-and-mineral",
    contributorId: "person-claire-beaumont",
    contributorHandle: "claire-beaumont",
    contributorName: "Claire Beaumont",
    roleTitle: "Art Director & Still Photographer",
    department: "Direction",
    contributionNote:
      "Conceived tactile mineral-and-textile tabletop compositions and photographed 28 medium-format plates.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "paid_commission",
    },
  },
  {
    id: "credit-lm-2",
    projectId: "proj-loom-and-mineral",
    contributorId: "person-mateo-silva",
    contributorHandle: "mateo-silva",
    contributorName: "Mateo Silva",
    roleTitle: "Campaign Producer",
    department: "Production",
    contributionNote:
      "Coordinated studio logistics, dye-house sample transport, and print colour-proofing schedule.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },

  // 7. Monsoon Soundings
  {
    id: "credit-ms-1",
    projectId: "proj-monsoon-soundings",
    contributorId: "person-ananya-deshmukh",
    contributorHandle: "ananya-deshmukh",
    contributorName: "Ananya Deshmukh",
    roleTitle: "Writer & Director",
    department: "Direction",
    contributionNote:
      "Wrote screenplay and directed 12-day monsoon location shoot across western coastal cisterns.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-ms-2",
    projectId: "proj-monsoon-soundings",
    contributorId: "person-devon-alverez",
    contributorHandle: "devon-alverez",
    contributorName: "Devon Alverez",
    roleTitle: "Field Recordist & Sound Designer",
    department: "Sound",
    contributionNote:
      "Recorded submerged hydrophone cistern acoustics and built full-film soundscape.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "paid_commission",
    },
  },
  {
    id: "credit-ms-3",
    projectId: "proj-monsoon-soundings",
    contributorId: "person-mateo-silva",
    contributorHandle: "mateo-silva",
    contributorName: "Mateo Silva",
    roleTitle: "Executive Producer",
    department: "Production",
    contributionNote:
      "Structured festival grant co-financing and international post-production scheduling.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },

  // 8. Atlas of Craft — Issue 04
  {
    id: "credit-ac-1",
    projectId: "proj-atlas-of-craft",
    contributorId: "person-nia-okafor",
    contributorHandle: "nia-okafor",
    contributorName: "Nia Okafor",
    roleTitle: "Editor-in-Chief",
    department: "Creator & Editorial",
    contributionNote:
      "Commissioned essays from 14 independent production workshops and authored lead introduction.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "revenue_share",
    },
  },
  {
    id: "credit-ac-2",
    projectId: "proj-atlas-of-craft",
    contributorId: "person-kenji-takahashi",
    contributorHandle: "kenji-takahashi",
    contributorName: "Kenji Takahashi",
    roleTitle: "Editorial Book & Grid Designer",
    department: "Design & Motion",
    contributionNote:
      "Designed 140-page Swiss-grid print monograph, technical studio diagrams, and foil cover system.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: true,
      arrangement: "paid_commission",
    },
  },
];
