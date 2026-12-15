# CWID — System Architecture & Decisions

**Brand:** CWID (Creative Work & Identity Database)  
**Tagline:** Your work. Your identity.  
**Core Proposition:** A professional network built around work, not popularity.

---

## 1. Architectural Style: Modular Monolith

CWID is structured as a single **Next.js App Router modular monolith** using TypeScript (`strict: true`), Tailwind CSS v4, and Supabase/PostgreSQL readiness. Microservices are intentionally avoided so domain boundaries remain refactorable, strongly typed, and deployable as a single cohesive application.

### Folder Structure

```text
cwid/
├── .env.example                    # Safe public env contract (no secrets)
├── docs/
│   └── architecture.md             # System architecture & ADR log
├── public/
│   └── media/                      # Local SVG editorial artwork, portraits & emblems
└── src/
    ├── app/
    │   ├── (shell)/                # Route group sharing the CWID AppShell
    │   │   ├── layout.tsx
    │   │   ├── page.tsx            # Homepage (editorial showcase & discovery)
    │   │   ├── search/page.tsx     # Global cross-entity search (/search)
    │   │   ├── people/
    │   │   │   ├── page.tsx        # People directory (search & filters)
    │   │   │   └── [handle]/page.tsx # Professional profile
    │   │   ├── projects/
    │   │   │   ├── page.tsx        # Projects database (category, year, search)
    │   │   │   └── [slug]/page.tsx # Project detail ledger
    │   │   ├── organisations/
    │   │   │   ├── page.tsx        # Organisations directory
    │   │   │   └── [slug]/page.tsx # Organisation profile & team
    │   │   ├── opportunities/page.tsx # Opportunities hub & detail modal
    │   │   ├── messages/page.tsx   # Context-anchored messaging preview
    │   │   ├── notifications/page.tsx # Operational signals preview
    │   │   └── profile/page.tsx    # Contributor credit-governance preview
    │   ├── globals.css             # CWID design tokens, typography, forced-colors
    │   └── layout.tsx              # Root layout, fonts, document metadata
    ├── components/
    │   ├── domain/                 # Directory views, previews & structural specimen
    │   ├── shell/                  # AppShell, TopHeader, MobileNavDrawer, Footer, SkipLink
    │   └── ui/                     # Design system primitives & AuthActionButton
    ├── data/
    │   └── demo/                   # Single coherent relational demonstration graph
    ├── lib/
    │   ├── cn.ts                   # Class merging helper
    │   ├── env.ts                  # Typed public environment accessor
    │   ├── navigation.ts           # Single source of truth for primary navigation
    │   └── supabase/
    │       └── config.ts           # Supabase readiness boundary
    └── modules/                    # Domain module contracts (types & invariants)
```

---

## 2. Core Data Architecture & Governance Invariants

CWID models five foundational entities (`People`, `Organisations`, `Projects`, `Credits`, `Opportunities`) plus the personal curation layer (`PortfolioEntry`).

### The Project ↔ Credit ↔ Portfolio Entry Triad

1. **`ProjectRecord` (`src/modules/projects/types.ts`):**
   - Represents a **shared canonical record of creative work** (title, medium, release year, release status, logline, description, commissioning/production/associated organisations).
   - One project connects to **multiple independent contributors** across disciplines and departments.
2. **`CreditRecord` (`src/modules/projects/types.ts`):**
   - Represents **one individual's contribution** to a `ProjectRecord`.
   - **Contributor Control:** Each contributor owns their `contributionNote`, `visibility` (`public`, `network_only`, `private`), and optional `compensation` disclosure (`disclosed: false` by default).
   - **Immutability Guarantee:** Once accepted, project creators and organisations cannot silently modify or overwrite that contributor's credit.
3. **`PortfolioEntry` (`src/modules/projects/types.ts`):**
   - Represents **how an individual chooses to showcase** a credited project on their personal profile (`customHeading`, `curatorCommentary`, `displayOrder`, `isVisibleOnProfile`).
   - Framing a project in one person's portfolio never alters the shared `ProjectRecord` or another contributor's `CreditRecord`.

---

## 3. Milestone 2 Product Experience & Demonstration Graph

- **Single Relational Demo Graph (`src/data/demo/`):** 8 professionals, 5 organisations, 8 projects across all core media categories, canonical credits, personal portfolio entries, and 6 opportunities (strictly separating paid employment/commissions from unpaid creative collaborations).
- **Bidirectional Consistency:** Clicking any project on a person's profile resolves to the canonical `/projects/[slug]` record; clicking any contributor on a project resolves to `/people/[handle]`; clicking any organisation resolves to `/organisations/[slug]`.
- **Honest Auth Boundaries:** Actions requiring authentication or persistence (creating an identity, messaging, applying to opportunities, saving visibility edits, proposing credits) open a native `<dialog>` explaining that Supabase Auth & PostgreSQL arrive in Milestone 3—never simulating fake submissions.
