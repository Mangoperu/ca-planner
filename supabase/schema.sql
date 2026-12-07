-- CA Foundation planner: run this once in Supabase > SQL Editor.
--
-- planners          one row per student, holding the whole planner state as JSON
-- planner_viewers   emails a student has chosen to share her progress with
--
-- Row level security makes the browser's anon key safe:
--   * a student reads and writes only her own row
--   * a viewer can only READ the rows that list his email
--   * only the student decides who is on her viewer list

create table if not exists public.planners (
  owner       uuid primary key references auth.users (id) on delete cascade,
  owner_email text,
  state       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

create table if not exists public.planner_viewers (
  owner        uuid not null references public.planners (owner) on delete cascade,
  viewer_email text not null check (viewer_email = lower(viewer_email)),
  created_at   timestamptz not null default now(),
  primary key (owner, viewer_email)
);

alter table public.planners        enable row level security;
alter table public.planner_viewers enable row level security;

-- Student: full access to her own planner row.
drop policy if exists "own planner" on public.planners;
create policy "own planner" on public.planners
  for all using (auth.uid() = owner) with check (auth.uid() = owner);

-- Viewer: read-only access to planners shared with his email.
drop policy if exists "shared planners are readable" on public.planners;
create policy "shared planners are readable" on public.planners
  for select using (
    exists (
      select 1 from public.planner_viewers v
      where v.owner = planners.owner
        and v.viewer_email = lower(auth.jwt() ->> 'email')
    )
  );

-- Student: manages her own viewer list.
drop policy if exists "own viewer list" on public.planner_viewers;
create policy "own viewer list" on public.planner_viewers
  for all using (auth.uid() = owner) with check (auth.uid() = owner);

-- Viewer: can see the share rows that name him (to know whose planners he can open).
drop policy if exists "see shares naming me" on public.planner_viewers;
create policy "see shares naming me" on public.planner_viewers
  for select using (viewer_email = lower(auth.jwt() ->> 'email'));

-- Live updates on the progress page. Safe to run twice: errors if already added, which you can ignore.
alter publication supabase_realtime add table public.planners;
