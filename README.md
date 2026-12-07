# CA Foundation revision planner

Two pages, one static site:

| Page | Who | What |
|---|---|---|
| `/` | Her | Her own study calendar from 10 Dec (tick tasks, edit the calendar in the app), chapter checklist (R1/R2 + confidence, skip), day-by-day forecast, mock scores |
| `/progress.html` | You | Read-only live view of her progress: % revised per paper, pace, today's plan vs done, last 14 days, weak chapters, mock scores |

Progress is saved in the browser instantly and synced to a free **Supabase** database when she's signed in. She chooses who can see it by adding their email in **Setup → Sync and sharing**. Without Supabase settings the planner still works, saving on the device only.

---

## 1. Create the database (5 minutes, free)

1. Sign up at [supabase.com](https://supabase.com) and create a new project (any region close to India, e.g. Mumbai).
2. Open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql) and run it.
   If the last line says the table is already in the publication, ignore it.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.
4. Optional, under **Authentication → Providers → Email**: turn off "Confirm email" so accounts work straight away without a confirmation email. Leave it on if you prefer; then each new account must click the link in its email once.

## 2. Run it locally

```bash
npm install
cp .env.example .env.local     # paste your URL and anon key
npm run dev                    # http://localhost:5173 and /progress.html
npm test                       # planner logic + sync tests
```

## 3. Deploy (any free static host)

Build command `npm run build`, output folder `dist`, and two environment variables:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

- **Vercel**: import the GitHub repo → Framework preset "Vite" → add the two env vars → Deploy.
- **Netlify**: "Add new site → Import from Git" → build `npm run build`, publish `dist` → add env vars under Site configuration → Deploy.
- **Cloudflare Pages**: connect the repo → build `npm run build`, output `dist` → add env vars → Deploy.

After the first deploy, open Supabase **Authentication → URL Configuration** and set **Site URL** to your deployed address, so confirmation emails link back to your site.

The anon key ends up in the browser bundle. That's expected for Supabase: the row level security policies in `schema.sql` are what protect the data.

## 4. Use it

1. She opens the site, goes to **Setup → Sync and sharing**, creates an account and signs in.
2. She types your email under **Share progress with** and taps **Share**.
3. You open `/progress.html`, create an account with **that same email**, and sign in. Her dashboard appears and updates live as she ticks chapters.
4. She can tap **Stop sharing** at any time; your access ends immediately.

## Who can see what (row level security)

- She reads and writes only her own planner row.
- People on her share list can **read** it, nothing else. They can't edit it, add themselves, or remove the share.
- Everyone else sees nothing.

These rules are tested in an in-memory Postgres; see the summary at the end of this file.

## Project layout

```
index.html, progress.html     the two pages
src/data/syllabus.js          exam dates, start day, revisions, chapters, skips  ← edit dates here
src/data/calendar.js          her starting calendar (from her spreadsheet); she edits it in the app
src/lib/calendar.js           her calendar: tasks per day, ticks, editing, left-over tasks
src/lib/planner.js            the planning brain (pure functions, no DOM)
src/lib/dates.js              local-date helpers
src/lib/store.js              localStorage + Supabase sync, sharing
src/lib/supabase.js           client (null when env vars are missing)
src/lib/auth-ui.js            sign-in form used by both pages
src/planner-main.js           her planner UI
src/progress-main.js          your progress dashboard
src/styles/                   base, planner and progress CSS
supabase/schema.sql           tables + row level security
tests/                        vitest: planner logic and sync
```

## Her calendar

The Today and Calendar tabs follow her own calendar (`src/data/calendar.js`, copied from her spreadsheet). She can change, remove or add tasks for any day under **Calendar → Edit calendar** (or **Edit today’s plan** on Today); her edits are saved in her planner (`plan` in the state) and sync like everything else. Tasks for skipped chapters stay hidden. Anything not ticked by the end of its day shows under **Left from earlier days**.

The automatic planner below is no longer shown in the app, but `src/lib/planner.js` still holds it.

## How the plan is built

Each day gets an hour budget (her setting, about half on ICAI mock test days, zero on exam days). Chapters compete for it by score:

`(weight + 8 if never revised) × confidence boost (weak 1.6, strong 0.6) × step priority × urgency (1 + 8 / (days to that paper + 2))`

Rules: nothing is planned before 10 Dec (`START_DAY`); each chapter gets two revisions (`REVISIONS`), the second at least 3 days after the first; skipped chapters are left out; no single paper takes more than about 55% of a normal day; the day before each paper is that paper only, as a quick skim of everything. The **Day by day** tab and the pace check run the same logic forward to 9 January.

## Extending it

- New feature that needs the plan? Import from `src/lib/planner.js`: every function takes `(state, day)`, so it works the same in both pages and in tests.
- New stored field? Add it to the state object (see the shape comment at the top of `planner.js`). It's saved as JSON, so no database migration is needed.
- Sync is last-writer-wins per whole planner: if she edits on two devices offline at once, the later save wins.
- Supabase free projects can pause after a long stretch without use; daily use keeps it awake, and a paused project can be resumed from the dashboard.

## Checks run before delivery

- `npm test`: 14 tests covering the planner logic (budgets, spacing, focus days, forecast, pass rule, streaks) and sync (push, pull on a new device, sharing).
- `supabase/schema.sql` run against Postgres with Supabase-style `auth.uid()` / `auth.jwt()`: 13 access checks passed (she can share and unshare; a viewer can read but not edit, add himself or unshare; strangers see nothing; access ends when unshared).
- Both pages loaded in headless Chrome at desktop and phone widths with sample data, with no script errors.
