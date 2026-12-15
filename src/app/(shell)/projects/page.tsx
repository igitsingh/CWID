import type { Metadata } from "next";
import { ProjectCreditSpecimen, SectionBlueprint } from "@/components/domain";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Shared records of creative work connecting multiple independent contributors and verified credits.",
};

export default function ProjectsPage() {
  return (
    <SectionBlueprint
      indexCode="CWID · 03 / WORK LEDGER"
      title="Projects"
      lead="Shared records of creative work—films, digital series, campaigns, publications, and productions—linking multiple independent contributors through consented credits."
      entityFocus="ProjectRecord & CreditRecord"
      scopeNote="This route is a Milestone 1 structural placeholder. Below is the architectural contract and a clearly labelled static demonstration showing how Projects, Credits, and Portfolio Entries remain distinct."
      contractEntries={[
        {
          term: "Shared Project Record",
          detail: "Canonical title, medium, release status, logline, and commissioning organisation reference.",
        },
        {
          term: "Multi-Contributor Credits",
          detail: "One project connects to any number of independent `CreditRecord` entries across departments.",
        },
        {
          term: "Credit Immutability",
          detail: "Once accepted by a contributor, project creators cannot silently alter that contributor's credit.",
        },
        {
          term: "Privacy & Compensation",
          detail: "Each contributor independently controls credit visibility and optional compensation disclosure.",
        },
      ]}
      governanceRules={[
        "A Project is a shared record; a Credit belongs to one individual contributor.",
        "Credit amendments after acceptance require explicit contributor consent rather than silent overwrites.",
        "Compensation arrangements default to undisclosed unless shared by the contributor.",
      ]}
      nextMilestoneItems={[
        "Project creation & collaborative credit invitation workflow.",
        "Immutable credit audit history in PostgreSQL.",
        "Medium, release year, and department filtering.",
      ]}
    >
      <ProjectCreditSpecimen includePortfolioExample={false} />
    </SectionBlueprint>
  );
}
