# First Bell

*From the first bell to the last grade.*

A calm, bilingual (English & Bahasa Indonesia) classroom portal built for middle schools (SMP, grades 7–9). First Bell brings daily timetables, quick attendance, assignments, gradebooks, timed online exams, and anonymous bullying reports into one focused app.

## Features

### Students
- **Today view & timetable** — See what lesson is on now, upcoming classes, open exams, and school announcements.
- **Assignments & materials** — Read lesson notes, view embedded YouTube videos and image previews, submit written answers or photo/file attachments, and ask questions directly under the lesson.
- **Timed online exams** — Multiple choice and short essay questions with a server-enforced timer, offline answer buffering if school Wi-Fi drops, and instant server-backed screen lock on tab/app switching.
- **Anonymous bullying reports** — Submit a report with photo evidence without storing the student's name, ID, or class; follow up with a counselor using a private tracking code.

### Teachers & Counselors
- **Quick attendance** — Everyone starts as *Present*; tap only who is *Sick*, *Excused*, or *Absent*, optionally note the lesson topic, and export monthly recaps to CSV.
- **Assignments & gradebook** — Post once to multiple classes, track submission timestamps, grade inline, filter students below KKM in one tap, and export Excel-safe CSV summaries.
- **Live exam monitor** — Build auto-graded multiple choice and manually graded essay exams, watch active attempts live, unlock flagged students, or force-submit.
- **Confidential report handling** — Review anonymous student reports, reply privately, and bring in collaborating teachers when needed.

### School Admin
- **Academic years, classes & enrollment** — Manage grade levels, homerooms, subject assignments, and bulk student imports, plus copy structure to a new academic year.
- **Weekly schedule & school announcements** — Publish timetables and broadcast notices to the whole school, a single grade, or teachers only.
- **School identity** — Configure school name, NPSN, address, and custom school logo so each school runs under its own branding.

### Built-In Details
- **Bilingual (EN / ID)** and **Light / Dark mode** with zero flash on reload.
- **Web Push notifications** for new assignments, comments, graded exams, lock alerts, and school broadcasts.
- **Defense-in-depth** — Scrypt password hashing, SHA-256 hashed session cookies, magic-byte file verification, EXIF metadata stripping, and atomic concurrency-safe exam/attendance writes.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, Cache Components) & React 19
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS v4 & Radix UI primitives
- **Database:** PostgreSQL 17 & Drizzle ORM
- **Validation & Testing:** Zod v4 & Vitest (unit, security, and PostgreSQL integration tests)

## Getting Started

### Prerequisites
- Node.js 26+
- `pnpm` (`corepack enable`)
- Docker (for local PostgreSQL 17) or a local PostgreSQL 17 instance

### Local Setup

```bash
# 1. Start PostgreSQL 17
docker compose up -d

# 2. Configure environment variables
cp .env.example .env
# Update DATABASE_URL in .env to match docker-compose.yml (or your local Postgres)

# 3. Install dependencies
pnpm install

# 4. Create the tables and seed demo data
pnpm db:migrate
pnpm db:seed

# 5. Start the dev server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo Accounts (Local Development Only)

> `pnpm db:seed` refuses to run on anything but a local database, because these passwords are public.

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Teacher (7A–7C Math) | `guru.hendra` | `teacher123` |
| Counselor (BK) | `guru.bk` | `teacher123` |
| Student (7A) | `260714` | `student123` |

## Setting Up a New School

Run these once against the empty production database, with `DATABASE_URL` set:

```bash
pnpm db:migrate
pnpm db:create-admin --username kepala.tu --name "Full Name"
```

The second command prints a random password once. Sign in, then change it from the account menu.

On every later deploy, run `pnpm db:migrate` before the new version starts.

### Backups

`pnpm backup` saves an encrypted copy of the database and every uploaded file outside the
server. It needs the PostgreSQL client tools, version 17 or newer.

1. Create a private bucket on any S3 compatible service, such as Cloudflare R2, with a key
   that can read and write only that bucket.
2. Run `pnpm backup:key` and set it as `BACKUP_KEY`. **Keep a second copy in a password
   manager.** Nobody can open the backups without it.
3. Set `BACKUP_BUCKET_URL`, `BACKUP_ACCESS_KEY_ID` and `BACKUP_SECRET_ACCESS_KEY`.
4. Schedule `pnpm backup` once a night, for example `0 18 * * *`, which is 01:00 in Jakarta
   on a server that uses UTC.
5. Add rules in the bucket to delete `daily/` after 30 days and `monthly/` after 12 months.
   Do not add one for `files/`, because each upload is stored there only once.

Set `BACKUP_PING_URL` to a monitor such as healthchecks.io to get an email when backups stop.

**To restore**, create a new empty database and run:

```bash
RESTORE_DATABASE_URL="postgresql://..." RESTORE_UPLOAD_DIR="./restored" pnpm backup:restore
```

It uses the newest backup. Choose another with `pnpm backup:list` and `--name daily/...`. It
refuses a database that already has tables, so it cannot overwrite a school in use. Point
`DATABASE_URL` and `UPLOAD_DIR` at the restored copies when you have checked them. Practise
this once before the school starts, and once a term after that.

### Changing the Database

1. Edit `src/db/schema.ts`.
2. Run `pnpm db:generate --name what_changed` and read the SQL it writes in `drizzle/`.
3. Run `pnpm db:migrate`, then commit the schema and the migration together.

A database made earlier with `drizzle-kit push` needs `pnpm db:migrate --adopt` once.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `UPLOAD_DIR` | No | Local directory for uploaded files and school logo (defaults to `./uploads`) |
| `SITE_URL` | Public site | Full address of the public landing page. Set it before `pnpm build` to allow search indexing. Leave it empty on school copies so they stay out of search results |
| `ALLOWED_ACTION_ORIGINS` | Prod | Comma-separated domain(s) allowed for Next.js Server Actions behind a proxy |
| `CRON_SECRET` | Optional | Bearer secret protecting `/api/cron/reminders` |
| `BACKUP_KEY` and other `BACKUP_` values | Prod | Where encrypted backups go. See [Backups](#backups) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Optional | Web Push VAPID public key |
| `VAPID_PRIVATE_KEY` | Optional | Web Push VAPID private key |
| `VAPID_SUBJECT` | Optional | Contact URI for Web Push (e.g. `mailto:admin@school.sch.id`) |

## Scripts

```bash
pnpm dev        # Run local development server
pnpm build      # Create production build
pnpm start      # Start production server
pnpm lint       # Run ESLint
pnpm test       # Run Vitest unit & Postgres integration tests
pnpm db:generate      # Write a migration after changing src/db/schema.ts
pnpm db:migrate       # Apply new migrations
pnpm db:create-admin  # Create the first admin of a new school
pnpm db:seed          # Seed local demo data
pnpm backup           # Save an encrypted backup off the server
pnpm backup:list      # Show the saved backups
pnpm backup:restore   # Restore into a new, empty database
pnpm backup:key       # Create a backup key
```
