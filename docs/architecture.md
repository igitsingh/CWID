# CWID — System Architecture & Decisions (Milestone 1)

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
└── src/
    ├── app/
    │   ├── (shell)/                # Route group sharing the CWID AppShell
    │   │   ├── layout.tsx
    │   │   ├── page.tsx            # 1. Home (/)
    │   │   ├── people/page.tsx     # 2. People (/people)
    │   │   ├── projects/page.tsx   # 3. Projects (/projects)
    │   │   ├── organisations/page.tsx # 4. Organisations (/organisations)
    │   │   ├── opportunities/page.tsx # 5. Opportunities (/opportunities)
    │   │   ├── messages/page.tsx   # 6. Messages (/messages)
    │   │   ├── notifications/page.tsx # 7. Notifications (/notifications)
    │   │   └── profile/page.tsx    # 8. My Profile (/profile)
    │   ├── globals.css             # CWID design tokens, typography, forced-colors
    │   └── layout.tsx              # Root layout, fonts, document metadata
    ├── components/
    │   ├── domain/                 # Section blueprints & static structural specimen
    │   ├── shell/                  # AppShell, TopHeader, MobileNavDrawer, Footer, SkipLink
    │   └── ui/                     # Reusable design system primitives
    ├── lib/
    │   ├── cn.ts                   # Class merging helper
    │   ├── env.ts                  # Typed public environment accessor
    │   ├── navigation.ts           # Single source of truth for the 8 main sections
    │   └── supabase/
    │       └── config.ts           # Milestone 1 Supabase readiness boundary
    └── modules/                    # Domain module contracts (types & invariants)
        ├── messaging/
        ├── notifications/
        ├── opportunities/
        ├── organisations/
        ├── people/
        └── projects/
```

---

## 2. Core Data Architecture & Governance Invariants

CWID models five foundational entities (`People`, `Organisations`, `Projects`, `Credits`, `Opportunities`) plus the personal curation layer (`PortfolioEntry`).

### The Project ↔ Credit ↔ Portfolio Entry Triad

1. **`ProjectRecord` (`src/modules/projects/types.ts`):**
   - Represents a **shared canonical record of creative work** (title, medium, release year, release status, logline, commissioning organisation).
   - One project connects to **multiple independent contributors** across disciplines and departments.
2. **`CreditRecord` (`src/modules/projects/types.ts`):**
   - Represents **one individual's contribution** to a `ProjectRecord`.
   - **Contributor Control:** Each contributor owns their `contributionNote`, `visibility` (`public`, `network_only`, `private`), and optional `compensation` disclosure (`disclosed: false` by default).
   - **Immutability Guarantee:** Once a credit's `acceptanceState` is `accepted`, project creators cannot silently modify or overwrite that contributor's credit. Future backend mutations must enforce consent-based amendment proposals via PostgreSQL RLS and audit logs.
3. **`PortfolioEntry` (`src/modules/projects/types.ts`):**
   - Represents **how an individual chooses to showcase** a credited project on their personal profile (`customHeading`, `curatorCommentary`, `displayOrder`, `isVisibleOnProfile`).
   - Framing a project in one person's portfolio never alters the shared `ProjectRecord` or another contributor's `CreditRecord`.

---

## 3. Design System Decisions ("Editorial Archive & Production Ledger")

- **Restrained Institutional Palette:** Warm archival off-white canvas (`#F7F6F2`), pure paper sheets (`#FFFFFF`), carbon ink (`#141413`), deep archival slate-pine accent (`#1E3A34`), and terracotta (`#8C3B2B`) reserved for deliberate editorial flags. Full `prefers-color-scheme: dark` and `@media (forced-colors: active)` support is built into `src/app/globals.css`.
- **Typography:** `Newsreader` (serif display), `Plus Jakarta Sans` (UI & long-form readability), and `IBM Plex Mono` (ledger identifiers and metadata), using `clamp()` fluid sizing, `text-wrap: balance` / `pretty`, and `min-block-size` rather than fixed heights on text controls.
- **Navigation & Accessibility:** Single navigation registry (`src/lib/navigation.ts`) shared across the desktop header bar and a native `<dialog>` (`showModal()`) mobile drawer (`MobileNavDrawer.tsx`), paired with a `#main-heading` skip link, semantic `<search>` landmark, and `aria-current="page"` indicators.

---

## 4. Architectural Decision Records (ADRs)

- **ADR-001 — Modular Monolith over Microservices:** Domain logic lives in `src/modules/<domain>` inside one Next.js codebase to maximize type safety across App Router server/client boundaries and avoid premature distributed complexity.
- **ADR-002 — Route Group `(shell)` for Unified Chrome:** Grouping the eight main routes inside `src/app/(shell)/` lets future unauthenticated routes (e.g., `/login`, `/onboarding`) opt out cleanly without refactoring page routes.
- **ADR-003 — Strict Separation of `Project`, `Credit`, and `PortfolioEntry`:** Modeled explicitly in `src/modules/projects/types.ts` ahead of database schema authoring so UI, API, and RLS policies inherit the exact same ownership boundaries.
- **ADR-004 — No Auth, Migrations, or Mock Metrics in Milestone 1:** Supabase dependencies (`@supabase/supabase-js`, `@supabase/ssr`) and `src/lib/supabase/config.ts` establish the dependency boundary without inventing backend behavior or synthetic analytics.
