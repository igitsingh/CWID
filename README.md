# wip. — Work In Progress.

**Your work. Your people. Your story.**  
A professional network built around work, not popularity—uniting **WIP Profile**, **WIP Projects**, **WIP Credits**, **WIP Network**, **WIP Opportunities**, and **WIP Studio**.

## Application Overview

This repository contains the **WIP (`wip.`) interactive frontend & Supabase backend architecture**:
- **Homepage (`/`)**: Editorial positioning (`Your work. Your people. Your story.`), global search, featured projects, featured professionals, relevant opportunities, and profile CTA.
- **Global Search (`/search`)**: Cross-entity search across People, Projects, Organisations, and Opportunities.
- **WIP Network (`/people`, `/organisations`)**: Discovery directories and detailed profiles for professionals and organisations, keeping contributor-owned credits distinct from organisation rosters.
- **WIP Projects (`/projects`, `/projects/[slug]`)**: Category, year, and keyword filtering; department-grouped **WIP Credits**; and explicit separation of `ProjectRecord`, `CreditRecord`, and `PortfolioEntry`.
- **WIP Opportunities (`/opportunities`)**: Distinct paid engagements vs. unpaid creative collaborations across all six engagement formats, with interactive brief detail modal.
- **WIP Profile & Workspace Previews (`/profile`, `/messages`, `/notifications`)**: Interactive demonstration previews with auth-gated notices, plus Supabase SSR client integration and row-level security migrations in `supabase/`.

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
