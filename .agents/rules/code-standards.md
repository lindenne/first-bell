---
trigger: always_on
description: Enforce School SI code standards for naming, inline comments, line wrapping, JSX layout spacing, separated types and fetchers, brand foundations, and EN/ID localization.
---

# School SI Code Standards

Follow these rules in every file created or edited in this project:

1. **No single-character variable names.** Never use 1-char identifiers (`i`, `x`, `e`, `a`, `b`, `v`, etc.) anywhere, including loops, array callbacks, event handlers, and `catch` blocks. Use descriptive names (`index`, `subject`, `event`, `error`, `assignment`).
2. **Inline comments explain *why*, never *what*, and must not contain dashes.** Avoid `-`, `--`, or `—` inside inline comments. Keep comments brief and plain.
3. **Wrap long lines cleanly.** Keep lines around 80–100 characters max by breaking long parameter lists, props, object literals, and chained calls across multiple lines.
4. **Separate sibling JSX layout blocks with a blank line.** Put an empty line between adjacent layout elements (`<div>`, `<header>`, `<section>`, etc.) so component structure is easy to scan.
5. **Separate types, data fetchers, mutations, and UI.**
   - Place domain interfaces and DTOs in dedicated `types.ts` files (`src/features/<domain>/types.ts`).
   - Place read queries in `queries.ts` and Server Actions/writes in `actions.ts`.
   - Keep `page.tsx` and UI components focused on rendering and interaction—never put raw Drizzle queries or large inline type definitions inside components.
6. **Use local Foundations primitives and semantic CSS tokens.** Never write ad-hoc typography or raw hex color classes on feature pages. Use `src/components/foundations/` and `src/styles/tokens.css` aligned with `.agents/skills/brand-guidelines/SKILL.md` (Poppins headings, Lora body, Light `#faf9f5` and Dark `#141413` themes, rotating Orange `#d97757` / Blue `#6a9bcc` / Green `#788c5d` accents).
7. **Localize all user-facing copy.** Keep English (`en.ts`) as default and Indonesian (`id.ts`) as switchable locale; avoid hardcoded UI text in components.
8. **Enforce authorization inside every fetcher and action.** Always verify both user role and class/subject ownership or enrollment on the server.
