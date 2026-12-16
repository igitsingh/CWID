import type { OrganisationRecord } from "@/modules/organisations";

export const DEMO_ORGANISATIONS: readonly OrganisationRecord[] = [
  {
    id: "org-oaktree-sports",
    slug: "oaktree-sports",
    name: "Oaktree Sports",
    organisationType: "agency",
    headquartersLabel: "India",
    websiteLabel: "oaktreesports.example",
    logoUrl: "/media/orgs/tring-apps.svg",
    focusSummary:
      "Sports marketing & creative agency behind Mumbai Indians x Nutrizoe.",
    description:
      "Oaktree Sports partners with sports franchises and consumer brands on commercial campaigns and branded content.",
    team: [],
  },
  {
    id: "org-podar",
    slug: "podar-podcast",
    name: "Podar",
    organisationType: "brand",
    headquartersLabel: "India",
    websiteLabel: "podareducation.org",
    logoUrl: "/media/orgs/tring-apps.svg",
    focusSummary: "Education network behind The Parenting Prep Podcast.",
    description:
      "Podar Education Network partnered with eCultify Advertising on The Parenting Prep Podcast.",
    team: [],
  },
  {
    id: "org-track-3d",
    slug: "track-3d",
    name: "Track 3D",
    organisationType: "brand",
    headquartersLabel: "India",
    websiteLabel: "track3d.ai",
    logoUrl: "/media/orgs/tring-apps.svg",
    focusSummary: "3D construction intelligence platform.",
    description:
      "Track 3D commissioned digital product & brand video production edited by Sachin Singh.",
    team: [],
  },
  {
    id: "org-mi-nutrizoe",
    slug: "mumbai-indians-nutrizoe",
    name: "Mumbai Indians x Nutrizoe",
    organisationType: "brand",
    headquartersLabel: "Mumbai, India",
    websiteLabel: "nutrizoe.com",
    logoUrl: "/media/orgs/tring-apps.svg",
    focusSummary: "Co-branded sports & nutrition campaign produced with Oaktree Sports.",
    description:
      "Mumbai Indians x Nutrizoe commercial campaign produced by Oaktree Sports and edited by Sachin Singh.",
    team: [],
  },
  {
    id: "org-nehru-international",
    slug: "nehru-international-public-school",
    name: "Nehru International Public School",
    organisationType: "brand",
    headquartersLabel: "India",
    websiteLabel: "nips.example",
    logoUrl: "/media/orgs/tring-apps.svg",
    focusSummary: "Educational institution featured in eCultify Advertising campaign.",
    description:
      "Nehru International Public School partnered with eCultify Advertising for brand film & documentary production.",
    team: [],
  },
  {
    id: "org-house-of-floyds",
    slug: "house-of-floyds",
    name: "HOUSE OF FLOYDS",
    organisationType: "studio",
    headquartersLabel: "India",
    websiteLabel: "houseoffloyds.com",
    logoUrl: "/media/orgs/house-of-floyds.png",
    focusSummary:
      "Post-production house led by Sachin Singh, credited on An Alien's Guide to New India (IFFM 365).",
    description:
      "HOUSE OF FLOYDS is a post-production studio delivering editorial, narrative assembly, and finishing for documentary films, brand campaigns, and festival releases.",
    team: [
      {
        personId: "person-sachin-singh",
        roleTitle: "Editor",
        department: "Editorial",
      },
    ],
  },
  {
    id: "org-ecultify-advertising",
    slug: "ecultify-advertising",
    name: "eCultify Advertising",
    organisationType: "agency",
    headquartersLabel: "India",
    websiteLabel: "ecultify.example",
    logoUrl: "/media/orgs/tring-apps.svg",
    focusSummary:
      "Creative & advertising agency producing brand films and high-impact social campaigns.",
    description:
      "eCultify Advertising produces brand films and social-first ad campaigns, including the Valentine's Day campaign for THE JEWEL HOUSE.",
    team: [
      {
        personId: "person-mayur",
        roleTitle: "Co-Founder",
        department: "Leadership",
      },
      {
        personId: "person-vivek",
        roleTitle: "Co-Founder",
        department: "Leadership",
      },
    ],
  },
  {
    id: "org-villgro",
    slug: "villgro",
    name: "VILLGRO",
    organisationType: "brand",
    headquartersLabel: "India",
    websiteLabel: "villgro.org",
    logoUrl: "/media/orgs/tring-apps.svg",
    focusSummary:
      "Social enterprise incubator co-leading the TVARAN Program for environmental & nature-friendly women-led businesses.",
    description:
      "VILLGRO partnered with CISCO and eCultify Advertising on the introductory brand film for the TVARAN Program.",
    team: [],
  },
  {
    id: "org-cisco",
    slug: "cisco",
    name: "CISCO",
    organisationType: "brand",
    headquartersLabel: "Global / India",
    websiteLabel: "cisco.com",
    logoUrl: "/media/orgs/tring-apps.svg",
    focusSummary:
      "Technology leader supporting the TVARAN Program for environmental & nature-friendly businesses by women entrepreneurs.",
    description:
      "CISCO Corporate Social Responsibility partnered with VILLGRO on the TVARAN Program introductory brand film by eCultify Advertising.",
    team: [],
  },
  {
    id: "org-classplus",
    slug: "classplus",
    name: "CLASSPLUS",
    organisationType: "brand",
    headquartersLabel: "India",
    websiteLabel: "classplusapp.com",
    logoUrl: "/media/orgs/tring-apps.svg",
    focusSummary:
      "Education technology platform commissioning the Yours Sincerely brand film series.",
    description:
      "CLASSPLUS partnered with eCultify Advertising on the Yours Sincerely brand film series.",
    team: [],
  },
  {
    id: "org-the-jewel-house",
    slug: "the-jewel-house",
    name: "THE JEWEL HOUSE",
    organisationType: "brand",
    headquartersLabel: "India",
    websiteLabel: "thejewelhouse.example",
    logoUrl: "/media/orgs/tring-apps.svg",
    focusSummary:
      "Fine jewellery brand commissioning the Valentine's Day brand film and Instagram reel campaign.",
    description:
      "THE JEWEL HOUSE collaborated with eCultify Advertising on a Valentine's Day brand film and 10-reel social campaign.",
    team: [],
  },
  {
    id: "org-tring-apps",
    slug: "tring-apps",
    name: "TRING APPS",
    organisationType: "studio",
    headquartersLabel: "India",
    websiteLabel: "tringapps.example",
    logoUrl: "/media/orgs/tring-apps.svg",
    focusSummary:
      "Production and creative studio behind the Naukri.com (InfoEdge) employer branding film.",
    description:
      "TRING APPS partners with technology enterprises and consumer brands on employer branding films, commercial campaigns, and documentary-led storytelling.",
    team: [
      {
        personId: "person-sarthak-modi",
        roleTitle: "Director",
        department: "Direction",
      },
      {
        personId: "person-shiv",
        roleTitle: "Creative Director",
        department: "Creative Direction",
      },
      {
        personId: "person-sachin-singh",
        roleTitle: "Editor",
        department: "Editorial",
      },
    ],
  },
  {
    id: "org-naukri-infoedge",
    slug: "naukri-infoedge",
    name: "Naukri.com (InfoEdge)",
    organisationType: "brand",
    headquartersLabel: "Noida, India",
    websiteLabel: "naukri.com",
    logoUrl: "/media/orgs/naukri-infoedge.svg",
    focusSummary:
      "InfoEdge brand commissioning employer branding films and purpose-led engineering culture stories.",
    description:
      "Naukri.com (InfoEdge) employer branding video, produced for TRING APPS.",
    team: [],
  },
  {
    id: "org-north-pier-unit",
    slug: "north-pier-unit",
    name: "North Pier Documentary Unit",
    organisationType: "production_house",
    headquartersLabel: "Bristol, United Kingdom",
    websiteLabel: "northpier.demo.example",
    logoUrl: "/media/orgs/north-pier-unit.svg",
    focusSummary:
      "Independent non-fiction and narrative production house working with international crews on 16mm and digital cinema.",
    description:
      "North Pier Documentary Unit develops, produces, and services observational documentaries, narrative shorts, and craft-focused commissioned films. Every unit operates with transparent crew credit sheets and contributor-owned attribution.",
    team: [
      {
        personId: "person-mateo-silva",
        roleTitle: "Head of Production",
        department: "Production",
      },
      {
        personId: "person-tomasz-kowalski",
        roleTitle: "Principal Cinematographer",
        department: "Camera & Lighting",
      },
    ],
  },
  {
    id: "org-atelier-sable",
    slug: "atelier-sable",
    name: "Atelier Sable",
    organisationType: "agency",
    headquartersLabel: "Paris, France",
    websiteLabel: "ateliersable.demo.example",
    logoUrl: "/media/orgs/atelier-sable.svg",
    focusSummary:
      "Creative agency and art direction practice partnering with optical, textile, and architectural houses.",
    description:
      "Atelier Sable commissions photography campaigns, brand films, and tactile print identities, assembling bespoke freelance production teams across Europe.",
    team: [
      {
        personId: "person-claire-beaumont",
        roleTitle: "Partner & Creative Director",
        department: "Creative Direction",
      },
    ],
  },
  {
    id: "org-kestrel-post",
    slug: "kestrel-post",
    name: "Kestrel Post & Finishing",
    organisationType: "studio",
    headquartersLabel: "London, United Kingdom",
    websiteLabel: "kestrelpost.demo.example",
    logoUrl: "/media/orgs/kestrel-post.svg",
    focusSummary:
      "Boutique picture editorial, theatrical sound mixing, and main title design studio.",
    description:
      "Kestrel Post & Finishing supports independent films, digital series, and creator documentaries from offline assembly through color, title design, and 5.1 theatrical deliverables.",
    team: [
      {
        personId: "person-meiling-tan",
        roleTitle: "Senior Picture Editor",
        department: "Editorial",
      },
      {
        personId: "person-devon-alverez",
        roleTitle: "Supervising Sound Mixer",
        department: "Sound",
      },
      {
        personId: "person-kenji-takahashi",
        roleTitle: "Title & Motion Specialist",
        department: "Design & Motion",
      },
    ],
  },
  {
    id: "org-quiet-press",
    slug: "quiet-press",
    name: "Quiet Economy Press",
    organisationType: "creator_business",
    headquartersLabel: "Lagos & London",
    websiteLabel: "quieteconomy.demo.example",
    logoUrl: "/media/orgs/quiet-press.svg",
    focusSummary:
      "Creator-led publishing studio producing investigative YouTube documentaries, podcasts, and print monographs.",
    description:
      "Founded by Nia Okafor, Quiet Economy Press proves that independent creator-led productions operate with the same editorial rigour and full-crew crediting as traditional broadcast houses.",
    team: [
      {
        personId: "person-nia-okafor",
        roleTitle: "Founder & Executive Producer",
        department: "Creator & Editorial",
      },
      {
        personId: "person-meiling-tan",
        roleTitle: "Lead Essay Editor",
        department: "Editorial",
      },
    ],
  },
  {
    id: "org-meridian-optics",
    slug: "meridian-optics",
    name: "Meridian Optics",
    organisationType: "brand",
    headquartersLabel: "Zurich, Switzerland",
    websiteLabel: "meridianoptics.demo.example",
    logoUrl: "/media/orgs/meridian-optics.svg",
    focusSummary:
      "Precision optical lens manufacturer commissioning documentary field tests, brand films, and photographic studies.",
    description:
      "Meridian Optics partners with working cinematographers, photographers, and creative agencies to commission real-world craft films and material studies rather than traditional influencer sponsorships.",
    team: [],
  },
];
