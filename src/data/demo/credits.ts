import type { CreditRecord } from "@/modules/projects";

export const DEMO_CREDITS: readonly CreditRecord[] = [
  // 0. An Alien's Guide to New India (IFFM 365)
  {
    id: "credit-agni-sachin",
    projectId: "proj-aliens-guide-new-india",
    contributorId: "person-sachin-singh",
    contributorHandle: "isachinsingh",
    contributorName: "Sachin Singh",
    roleTitle: "Editor",
    department: "Editorial",
    contributionNote:
      "Editor for An Alien's Guide to New India (Australian Premiere at IFFM 365), with post-production credit to HOUSE OF FLOYDS.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  // 1. EMPLOYER BRANDING FOR TRING APPS
  {
    id: "credit-bwp-1",
    projectId: "proj-build-with-purpose",
    contributorId: "person-sachin-singh",
    contributorHandle: "isachinsingh",
    contributorName: "Sachin Singh",
    roleTitle: "Editor",
    department: "Editorial",
    contributionNote:
      "Edited the Naukri.com (InfoEdge) EMPLOYER BRANDING FOR TRING APPS film.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-bwp-2",
    projectId: "proj-build-with-purpose",
    contributorId: "person-sarthak-modi",
    contributorHandle: "sarthak-modi",
    contributorName: "Sarthak Modi",
    roleTitle: "Director",
    department: "Direction",
    contributionNote:
      "Directed EMPLOYER BRANDING FOR TRING APPS for Naukri.com (InfoEdge).",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-bwp-3",
    projectId: "proj-build-with-purpose",
    contributorId: "person-shiv",
    contributorHandle: "shiv",
    contributorName: "Shiv",
    roleTitle: "Creative Director",
    department: "Creative Direction",
    contributionNote:
      "Creative direction for the Naukri.com (InfoEdge) campaign film produced for TRING APPS.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },

  // 2. Yours Sincerely — CLASSPLUS
  {
    id: "credit-m09-1",
    projectId: "proj-meridian-09",
    contributorId: "person-sachin-singh",
    contributorHandle: "isachinsingh",
    contributorName: "Sachin Singh",
    roleTitle: "Editor (Episode 01 only)",
    department: "Editorial",
    contributionNote:
      "Edited Episode 01 only of the CLASSPLUS Brand Film Series (remaining episodes not edited by Sachin Singh).",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-m09-2",
    projectId: "proj-meridian-09",
    contributorId: "person-mayur",
    contributorHandle: "mayur-ecultify",
    contributorName: "Mayur",
    roleTitle: "Co-Founder @ eCultify Advertising",
    department: "Production",
    contributionNote:
      "Co-Founder @ eCultify Advertising overseeing production for the CLASSPLUS Brand Film Series.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-m09-3",
    projectId: "proj-meridian-09",
    contributorId: "person-vivek",
    contributorHandle: "vivek-ecultify",
    contributorName: "Vivek",
    roleTitle: "Co-Founder @ eCultify Advertising",
    department: "Production",
    contributionNote:
      "Co-Founder @ eCultify Advertising overseeing campaign delivery for the CLASSPLUS Brand Film Series.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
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

  // 4. TVARAN — VILLGRO & CISCO
  {
    id: "credit-qe-1",
    projectId: "proj-the-quiet-economy",
    contributorId: "person-sachin-singh",
    contributorHandle: "isachinsingh",
    contributorName: "Sachin Singh",
    roleTitle: "Editor",
    department: "Editorial",
    contributionNote:
      "Edited the introductory brand film for the TVARAN Program by VILLGRO & CISCO (Sep–Oct 2023).",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-qe-2",
    projectId: "proj-the-quiet-economy",
    contributorId: "person-vaibhav-ramchandani",
    contributorHandle: "vaibhav-ramchandani",
    contributorName: "Vaibhav Ramchandani",
    roleTitle: "Cinematographer",
    department: "Camera & Lighting",
    contributionNote:
      "Cinematographer for the TVARAN Program introductory brand film.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-qe-3",
    projectId: "proj-the-quiet-economy",
    contributorId: "person-mayur",
    contributorHandle: "mayur-ecultify",
    contributorName: "Mayur",
    roleTitle: "Co-Founder @ eCultify Advertising",
    department: "Production",
    contributionNote:
      "Co-Founder @ eCultify Advertising overseeing production for the TVARAN Program film.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-qe-4",
    projectId: "proj-the-quiet-economy",
    contributorId: "person-vivek",
    contributorHandle: "vivek-ecultify",
    contributorName: "Vivek",
    roleTitle: "Co-Founder @ eCultify Advertising",
    department: "Production",
    contributionNote:
      "Co-Founder @ eCultify Advertising overseeing campaign delivery for VILLGRO & CISCO.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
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
    contributorId: "person-sachin-singh",
    contributorHandle: "isachinsingh",
    contributorName: "Sachin Singh",
    roleTitle: "Editor",
    department: "Editorial",
    contributionNote:
      "Edited the flagship Valentine's Day brand film and 10 Instagram reels for THE JEWEL HOUSE campaign.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-lm-2",
    projectId: "proj-loom-and-mineral",
    contributorId: "person-mayur",
    contributorHandle: "mayur-ecultify",
    contributorName: "Mayur",
    roleTitle: "Co-Founder @ eCultify Advertising",
    department: "Production",
    contributionNote:
      "Co-Founder @ eCultify Advertising overseeing campaign production and creative delivery for THE JEWEL HOUSE.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-lm-3",
    projectId: "proj-loom-and-mineral",
    contributorId: "person-vivek",
    contributorHandle: "vivek-ecultify",
    contributorName: "Vivek",
    roleTitle: "Co-Founder @ eCultify Advertising",
    department: "Production",
    contributionNote:
      "Co-Founder @ eCultify Advertising overseeing client strategy and campaign execution for THE JEWEL HOUSE.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },

  // 7. Monsoon Soundings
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
  {
    id: "credit-af-sachin",
    projectId: "proj-afterlight",
    contributorId: "person-sachin-singh",
    contributorHandle: "isachinsingh",
    contributorName: "Sachin Singh",
    roleTitle: "Editor",
    department: "Editorial",
    contributionNote: "Picture editing and narrative assembly.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-ss-sachin",
    projectId: "proj-signal-and-salt",
    contributorId: "person-sachin-singh",
    contributorHandle: "isachinsingh",
    contributorName: "Sachin Singh",
    roleTitle: "Editor",
    department: "Editorial",
    contributionNote: "Picture editing and pacing.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-ms-sachin",
    projectId: "proj-monsoon-soundings",
    contributorId: "person-sachin-singh",
    contributorHandle: "isachinsingh",
    contributorName: "Sachin Singh",
    roleTitle: "Editor",
    department: "Editorial",
    contributionNote: "Narrative editing and sound-first assembly.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
  {
    id: "credit-ac-sachin",
    projectId: "proj-atlas-of-craft",
    contributorId: "person-sachin-singh",
    contributorHandle: "isachinsingh",
    contributorName: "Sachin Singh",
    roleTitle: "Editor",
    department: "Editorial",
    contributionNote: "Editorial contribution across the monograph release.",
    acceptanceState: "accepted",
    visibility: "public",
    compensation: {
      disclosed: false,
    },
  },
];
