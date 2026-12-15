# CWID — Creative Work & Identity Database

**Your work. Your identity.**  
A professional network and work-credit infrastructure built around actual projects, contributions, collaborations, and verifiable craft—not popularity.

## Milestone 2 Status

This repository contains the **Milestone 2 interactive frontend prototype** using a coherent relational demonstration dataset (`src/data/demo/`):
- **Homepage (`/`)**: Editorial positioning, global search, featured projects, featured professionals, relevant opportunities, and registration CTA.
- **Global Search (`/search`)**: Cross-entity search across People, Projects, Organisations, and Opportunities.
- **People Directory (`/people`) & Profiles (`/people/[handle]`)**: Search, profession/skill/location/availability filters, sorting, curated Portfolio Entries, exact Project Credits, collaborators, and organisation associations.
- **Projects Directory (`/projects`) & Detail (`/projects/[slug]`)**: Category, year, and keyword filtering; department-grouped credits; and explicit separation of `ProjectRecord`, `CreditRecord`, and `PortfolioEntry`.
- **Organisations Directory (`/organisations`) & Profiles (`/organisations/[slug]`)**: Discovery and individual organisation pages with team rosters, associated professionals, and selected projects.
- **Opportunities (`/opportunities`)**: Distinct paid engagements vs. unpaid creative collaborations across all six engagement formats, with interactive brief detail modal.
- **Workspace Previews (`/profile`, `/messages`, `/notifications`)**: Interactive demonstration previews with honest auth-required notices.

Authentication and Supabase/PostgreSQL persistence are intentionally deferred to Milestone 3. See [`docs/architecture.md`](./docs/architecture.md) for architecture details.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification Commands

```bash
./node_modules/.bin/tsc --noEmit
npm run lint
npm run build
```
