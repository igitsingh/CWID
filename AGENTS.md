<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:wip-product-philosophy -->

## WIP Product Philosophy (Simplicity First)

See [docs/product-philosophy.md](docs/product-philosophy.md). Every new feature or UI change must follow the five core principles:
1. **Don't show everything at once** — use progressive disclosure; keep advanced controls secondary.
2. **Make the important things obvious** — Profile, Projects, Credits, Opportunities, and Sharing must be effortless to find and act on.
3. **Every action should feel effortless** — minimize fields, clicks, and friction (claiming a profile, adding a credit, creating a project, sharing a WIP link/slate).
4. **Let the product grow with the user** — newcomer surfaces stay clean while deeper tools unlock cleanly for power users.
5. **Never sacrifice trust for simplicity** — keep privacy, credit verification, ownership, and permissions robust while hiding technical complexity.

Before building any feature, verify: Does it solve a real problem? Is it self-explanatory without instructions? Can it take fewer steps? Does it need immediate visibility? Will it complicate the existing experience?

<!-- END:wip-product-philosophy -->
