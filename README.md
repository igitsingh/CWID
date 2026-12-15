# CWID — Creative Work & Identity Database

**Your work. Your identity.**  
A professional network and work-credit infrastructure built around actual projects, contributions, collaborations, and verifiable craft—not popularity.

## Milestone 1 Status

This repository currently contains the **Milestone 1 foundation**:
- Next.js App Router + React + strict TypeScript + Tailwind CSS v4
- Modular monolith folder structure (`src/app`, `src/modules`, `src/components`, `src/lib`, `docs`)
- CWID editorial design system and accessible responsive application shell
- Placeholder routes for all eight core sections:
  1. Home (`/`)
  2. People (`/people`)
  3. Projects (`/projects`)
  4. Organisations (`/organisations`)
  5. Opportunities (`/opportunities`)
  6. Messages (`/messages`)
  7. Notifications (`/notifications`)
  8. My Profile (`/profile`)

Authentication, Supabase database migrations, messaging, and marketplace workflows are intentionally deferred to subsequent milestones. See [`docs/architecture.md`](./docs/architecture.md) for architectural decisions and domain contracts.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification Commands

```bash
npm exec tsc -- --noEmit
npm run lint
npm run build
```
