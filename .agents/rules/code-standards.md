---
trigger: always_on
description: Enforce First Bell code standards for naming, inline comments, line wrapping, JSX layout spacing, separated types and fetchers, brand foundations, grading averages, and EN/ID localization.
---

# Code Standards — First Bell

This document defines the coding conventions for the **First Bell** codebase. Every file, component, query, and pull request should follow these rules to keep the project clean, predictable, and easy to read.

---

## 1. Naming

* **No single-character variable names.** Always use clear, descriptive names—including inside loops, array callbacks, event handlers, and `catch` blocks.
  ```ts
  // Avoid
  items.map((x, i) => x.id);
  try { ... } catch (e) { ... }

  // Prefer
  subjects.map((subject, index) => subject.id);
  try { ... } catch (error) { ... }
  ```
* Use descriptive boolean prefixes (`isActive`, `hasSubmitted`, `canGrade`).
* Name files consistently:
  * React components: `PascalCase.tsx` (e.g., `SubjectCard.tsx`)
  * Utilities, fetchers, types, actions: `kebab-case.ts` or clear role names (`types.ts`, `queries.ts`, `actions.ts`)

---

## 2. Comments

* **Only write inline comments to explain *why*** a piece of code exists (a business rule, security invariant, or subtle workaround). Do not restate what the code already says.
* **Do not use dashes inside inline comments** (no `-`, `--`, or `—`). Write short, plain sentences so comments stay concise and never turn into clutter.
  ```ts
  // Avoid
  // Check enrollment - makes sure student cannot view other classes
  // Loop through subjects and render cards

  // Prefer
  // Verify class enrollment so students cannot open another class by guessing an ID.
  const hasAccess = await canStudentAccessClassSubject(studentId, classSubjectId);
  ```

---

## 3. Formatting, Line Wrapping & JSX Layout Spacing

* **Wrap long lines cleanly.** Keep lines around **80–100 characters max**. Break long function parameters, prop lists, object literals, and chained calls onto separate lines with proper indentation.
  ```tsx
  // Avoid
  export async function createAssignment({ classSubjectIds, authorId, title, description, dueAt, maxScore }: CreateAssignmentInput) { ... }

  // Prefer
  export async function createAssignment({
    classSubjectIds,
    authorId,
    title,
    description,
    dueAt,
    maxScore,
  }: CreateAssignmentInput) {
    ...
  }
  ```
* **Add a blank line between sibling JSX layout sections** so visual hierarchy is immediately obvious when scanning a component.
  ```tsx
  return (
    <PageContainer>
      <PageHeader title="Class 7A" />

      <section>
        <SectionTitle>Due Soon</SectionTitle>
        <DueSoonList assignments={upcomingAssignments} />
      </section>

      <section>
        <SectionTitle>Your Subjects</SectionTitle>
        <SubjectGrid subjects={subjects} />
      </section>
    </PageContainer>
  );
  ```

---

## 4. Separation of Concerns (Types, Fetchers, UI)

Keep UI components thin and readable by separating **types**, **data fetchers / mutations**, and **presentation**:

* **Types live in dedicated `types.ts` files** (e.g., `src/features/student/types.ts` or `src/types/`). Do not crowd page or component files with large inline type definitions.
* **Data fetchers & mutations live in dedicated modules** (`queries.ts` for reads, `actions.ts` for Server Actions/writes). Page components call a single clean fetcher instead of writing raw Drizzle queries inline.
  ```text
  src/features/
  ├── student/
  │   ├── types.ts       # Domain interfaces & DTOs
  │   ├── queries.ts     # Read-only DB fetchers
  │   └── actions.ts     # Server Actions (submit homework, etc.)
  ├── teacher/
  │   ├── types.ts
  │   ├── queries.ts
  │   └── actions.ts
  └── admin/
      ├── types.ts
      ├── queries.ts
      └── actions.ts
  ```
* **Pages compose UI; they do not hold business logic.** A `page.tsx` should:
  1. Authenticate & authorize the user (`requireRole(...)`),
  2. Fetch typed data from `queries.ts`,
  3. Render clean components built from `src/components/foundations/`.

---

## 5. Styling & Foundations Discipline

* **Never write ad-hoc typography or raw hex colors in feature pages.** Always use primitives from `src/components/foundations/`:
  * App screens: `PageHeader`, `SectionTitle`, `Copy`, `Caption`, `RowList` with `RowLink` or `RowButton`, `FilterRow`, `ChoiceGroup`, `Notice`, `Button`, `TextButton`
  * Landing page: `DisplayTitle`, `Headline`, `EditorialTitle`, `LeadText`, `Copy`, `Caption`
  * Landing motion: `Reveal`, with its styles in `src/styles/landing.css`
* **Ask before deleting.** Use `ConfirmButton` for anything that cannot be undone.
* **Close a dialog before moving to another page.** Next keeps the previous page in memory, so an open dialog comes back with the Back button.
* **Use semantic CSS tokens** (`var(--bg-canvas)`, `var(--ink-primary)`, `var(--brand-navy)`, etc.) so both **Light** and **Dark** modes work consistently everywhere.
* Follow `.agents/skills/brand-guidelines/SKILL.md`:
  * One typeface: **Schibsted Grotesk**, Regular and Medium
  * Navy and white, with red only for late, absent or below KKM
  * Hairlines and space instead of nested cards and badges
* **Do not add colored accents or a second typeface.** `src/styles/tokens.css` holds every color for both modes.
* **ESLint enforces this.** Raw links, text elements, buttons, tables and form fields fail the lint check outside `src/components/foundations/`.

---

## 6. Grades

* **Average scores only with `getAveragePercent`** from `src/features/grading/average.ts`. Every score counts as a share of its maximum, so teachers and students always see the same number, and KKM is compared on the same 0 to 100 scale.

---

## 7. Localization & Security Basics

* **No hardcoded user-facing strings in feature components.** Place UI copy in `src/lib/i18n/en.ts` (default) and `src/lib/i18n/id.ts`.
* **Always enforce authorization inside fetchers and actions**, not just in layouts or middleware. Verify both the user's role and ownership/enrollment before reading or mutating records.
