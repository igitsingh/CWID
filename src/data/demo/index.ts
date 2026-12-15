import type { AvailabilityStatus, PersonProfile } from "@/modules/people";
import type {
  OrganisationRecord,
  OrganisationType,
} from "@/modules/organisations";
import type {
  CreditRecord,
  PortfolioEntry,
  ProjectMedium,
  ProjectRecord,
} from "@/modules/projects";
import type {
  EngagementFormat,
  OpportunityRecord,
} from "@/modules/opportunities";

import { DEMO_CREDITS } from "./credits";
import { DEMO_OPPORTUNITIES } from "./opportunities";
import { DEMO_ORGANISATIONS } from "./organisations";
import { DEMO_PEOPLE } from "./people";
import { DEMO_PORTFOLIO_ENTRIES } from "./portfolio";
import { DEMO_PROJECTS } from "./projects";

export {
  DEMO_CREDITS,
  DEMO_OPPORTUNITIES,
  DEMO_ORGANISATIONS,
  DEMO_PEOPLE,
  DEMO_PORTFOLIO_ENTRIES,
  DEMO_PROJECTS,
};

// --- Label Formatters ---

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  open_to_work: "Open to work",
  selective: "Selective availability",
  booked: "Currently booked",
  unspecified: "Availability unspecified",
};

export const PROJECT_MEDIUM_LABELS: Record<ProjectMedium, string> = {
  film: "Film",
  documentary: "Documentary",
  advertisement: "Advertisement",
  brand_film: "Brand Film",
  digital_series: "Digital Series",
  youtube_production: "YouTube Production",
  podcast: "Podcast",
  photography_campaign: "Photography Campaign",
  publication: "Publication",
  other: "Other Creative Work",
};

export const ORGANISATION_TYPE_LABELS: Record<OrganisationType, string> = {
  production_house: "Production House",
  studio: "Studio",
  agency: "Creative Agency",
  publisher: "Publisher",
  creator_business: "Creator-Led Business",
  brand: "Brand",
};

export const ENGAGEMENT_FORMAT_LABELS: Record<EngagementFormat, string> = {
  freelance_gig: "Freelance Gig",
  project_commission: "Project Commission",
  retainer: "Retainer",
  full_time_employment: "Full-Time Employment",
  production_crew_call: "Production Crew Call",
  creator_collaboration: "Creator Collaboration",
};

// --- Relational Lookups (Single Source of Truth) ---

export function getPersonById(id: string): PersonProfile | undefined {
  return DEMO_PEOPLE.find((person) => person.id === id);
}

export function getPersonByHandle(handle: string): PersonProfile | undefined {
  return DEMO_PEOPLE.find((person) => person.handle === handle);
}

export function getProjectById(id: string): ProjectRecord | undefined {
  return DEMO_PROJECTS.find((project) => project.id === id);
}

export function getProjectBySlug(slug: string): ProjectRecord | undefined {
  return DEMO_PROJECTS.find((project) => project.slug === slug);
}

export function getOrganisationById(id: string): OrganisationRecord | undefined {
  return DEMO_ORGANISATIONS.find((org) => org.id === id);
}

export function getOrganisationBySlug(slug: string): OrganisationRecord | undefined {
  return DEMO_ORGANISATIONS.find((org) => org.slug === slug);
}

export function getOpportunityBySlug(slug: string): OpportunityRecord | undefined {
  return DEMO_OPPORTUNITIES.find((opp) => opp.slug === slug);
}

export function getCreditsForProject(projectId: string): readonly CreditRecord[] {
  return DEMO_CREDITS.filter((credit) => credit.projectId === projectId);
}

export function getCreditsForPerson(personId: string): readonly CreditRecord[] {
  return DEMO_CREDITS.filter((credit) => credit.contributorId === personId);
}

export function getPortfolioForPerson(personId: string): readonly PortfolioEntry[] {
  return DEMO_PORTFOLIO_ENTRIES.filter(
    (entry) => entry.ownerPersonId === personId && entry.isVisibleOnProfile,
  ).sort((a, b) => a.displayOrder - b.displayOrder);
}

export function getPortfolioForProject(projectId: string): readonly PortfolioEntry[] {
  return DEMO_PORTFOLIO_ENTRIES.filter(
    (entry) => entry.projectId === projectId && entry.isVisibleOnProfile,
  );
}

export function getCollaboratorsForPerson(personId: string): readonly PersonProfile[] {
  const projectIds = new Set(
    getCreditsForPerson(personId).map((credit) => credit.projectId),
  );
  const collaboratorIds = new Set<string>();

  for (const credit of DEMO_CREDITS) {
    if (projectIds.has(credit.projectId) && credit.contributorId !== personId) {
      collaboratorIds.add(credit.contributorId);
    }
  }

  return DEMO_PEOPLE.filter((person) => collaboratorIds.has(person.id));
}

export function getOrganisationsForPerson(personId: string): readonly OrganisationRecord[] {
  const person = getPersonById(personId);
  if (!person) return [];

  const orgIds = new Set<string>();

  for (const exp of person.experience) {
    if (exp.organisationSlug) {
      const org = getOrganisationBySlug(exp.organisationSlug);
      if (org) orgIds.add(org.id);
    }
  }

  for (const credit of getCreditsForPerson(personId)) {
    const project = getProjectById(credit.projectId);
    if (!project) continue;
    if (project.commissioningOrganisationId) orgIds.add(project.commissioningOrganisationId);
    if (project.productionOrganisationId) orgIds.add(project.productionOrganisationId);
    for (const assoc of project.associatedOrganisationIds) {
      orgIds.add(assoc);
    }
  }

  return DEMO_ORGANISATIONS.filter((org) => orgIds.has(org.id));
}

export function getProjectsForOrganisation(orgId: string): readonly ProjectRecord[] {
  return DEMO_PROJECTS.filter(
    (project) =>
      project.commissioningOrganisationId === orgId ||
      project.productionOrganisationId === orgId ||
      project.associatedOrganisationIds.includes(orgId),
  );
}

export function getProfessionalsForOrganisation(orgId: string): readonly PersonProfile[] {
  const orgProjects = new Set(getProjectsForOrganisation(orgId).map((p) => p.id));
  const personIds = new Set<string>();

  const org = getOrganisationById(orgId);
  if (org) {
    for (const member of org.team) {
      personIds.add(member.personId);
    }
  }

  for (const credit of DEMO_CREDITS) {
    if (orgProjects.has(credit.projectId)) {
      personIds.add(credit.contributorId);
    }
  }

  return DEMO_PEOPLE.filter((person) => personIds.has(person.id));
}

export interface GlobalSearchResults {
  readonly people: readonly PersonProfile[];
  readonly projects: readonly ProjectRecord[];
  readonly organisations: readonly OrganisationRecord[];
  readonly opportunities: readonly OpportunityRecord[];
}

export function searchDemoIndex(rawQuery: string): GlobalSearchResults {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return {
      people: DEMO_PEOPLE,
      projects: DEMO_PROJECTS,
      organisations: DEMO_ORGANISATIONS,
      opportunities: DEMO_OPPORTUNITIES,
    };
  }

  const people = DEMO_PEOPLE.filter((p) => {
    const haystack = [
      p.displayName,
      p.headline,
      p.primaryDiscipline,
      ...p.secondaryDisciplines,
      ...p.skills,
      p.locationLabel,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  const projects = DEMO_PROJECTS.filter((proj) => {
    const credits = getCreditsForProject(proj.id);
    const orgNames = [
      proj.commissioningOrganisationId
        ? getOrganisationById(proj.commissioningOrganisationId)?.name
        : null,
      proj.productionOrganisationId
        ? getOrganisationById(proj.productionOrganisationId)?.name
        : null,
    ].filter(Boolean);

    const haystack = [
      proj.title,
      PROJECT_MEDIUM_LABELS[proj.medium],
      proj.logline,
      String(proj.releaseYear),
      ...credits.map((c) => `${c.contributorName} ${c.roleTitle}`),
      ...orgNames,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  const organisations = DEMO_ORGANISATIONS.filter((org) => {
    const haystack = [
      org.name,
      ORGANISATION_TYPE_LABELS[org.organisationType],
      org.headquartersLabel,
      org.focusSummary,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  const opportunities = DEMO_OPPORTUNITIES.filter((opp) => {
    const haystack = [
      opp.title,
      opp.issuerName,
      ENGAGEMENT_FORMAT_LABELS[opp.engagementFormat],
      opp.locationLabel,
      opp.scopeSummary,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  return { people, projects, organisations, opportunities };
}
