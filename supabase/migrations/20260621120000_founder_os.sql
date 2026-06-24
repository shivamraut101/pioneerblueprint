-- ============================================================================
-- Founder OS — the "You" model
-- ----------------------------------------------------------------------------
-- pioneerblueprint is a Founder OS, not a content tool: a system that models the
-- founder (who they are, what they're capable of, what they're building) and
-- grows with them. This migration adds the persistent, evolving model of the
-- user that the app surface and the Claude Code "brain" both read and write.
--
-- Design notes:
--  * Structured columns for the relational shape (goal ladder, content -> goal).
--  * A `jsonb` column on every table ("context"/"metadata") so the model can
--    grow with new kinds of information WITHOUT future migrations — document-DB
--    flexibility, on Postgres, with auth + Row-Level Security kept intact.
--  * RLS everywhere: a user (and the brain acting as that user) can only ever
--    read/write their own rows. Safe to expose over the Supabase MCP.
--
-- Apply: Supabase Dashboard → SQL Editor → paste & run, or `supabase db push`.
-- ============================================================================

-- gen_random_uuid() is available in Supabase by default (pgcrypto).

-- Keep updated_at fresh ------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. FOUNDER CORE — the stable identity (1 row per user) ---------------------
create table if not exists public.founder_model (
  id                 uuid primary key references auth.users(id) on delete cascade,
  core_capability    text,           -- "the thing under the funnel"
  vision             text,           -- the long-term picture
  positioning        text,           -- the "only" statement
  mission            text,
  core_values        text[],
  current_focus      text,           -- what I'm up to right now
  north_star_metric  text,
  context            jsonb not null default '{}'::jsonb,  -- evolving freeform context
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- 2. GOALS — the ladder (quarter -> year -> 3-year -> decade) ----------------
create table if not exists public.goals (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  title           text not null,
  description     text,
  horizon         text not null default 'quarter'
                    check (horizon in ('quarter','year','3_year','decade')),
  parent_goal_id  uuid references public.goals(id) on delete set null,
  status          text not null default 'active'
                    check (status in ('active','done','paused','dropped')),
  why             text,
  target_date     date,
  metadata        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- 3. PROJECTS — initiatives beyond content ----------------------------------
create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  name         text not null,
  description  text,
  status       text not null default 'idea'
                 check (status in ('idea','active','launched','paused','archived')),
  kind         text not null default 'other'
                 check (kind in ('brand','product','offer','ecosystem','content','other')),
  goal_id      uuid references public.goals(id) on delete set null,
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- 4. REFLECTIONS — the freeform journal the brain reads ----------------------
create table if not exists public.reflections (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  content     text not null,
  tags        text[],
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

-- 5. DECISIONS — the decision log (remember WHY) -----------------------------
create table if not exists public.decisions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  decision    text not null,
  rationale   text,
  context     text,
  status      text not null default 'active'
                check (status in ('active','revisited','reversed')),
  metadata    jsonb not null default '{}'::jsonb,
  decided_at  timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

-- 6. CONTENT PIECES — content tied to its funnel objective + results ---------
create table if not exists public.content_pieces (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  title             text not null,
  platform          text check (platform in ('x','linkedin','youtube','instagram','newsletter','other')),
  pillar            text,
  bar               text check (bar in ('top','bottom')),     -- barbell layer
  funnel_objective  text,                                     -- what bigger goal it funnels toward
  goal_id           uuid references public.goals(id) on delete set null,
  status            text not null default 'idea'
                      check (status in ('idea','drafted','published')),
  url               text,
  published_at      timestamptz,
  qualified_reach   integer,   -- founders pulled into the newsletter (the north star)
  raw_reach         integer,
  results           jsonb not null default '{}'::jsonb,
  metadata          jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- 7. STRATEGIST MOVES — the brain's output (the chief-of-staff loop) ---------
create table if not exists public.strategist_moves (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  title            text not null,
  rationale        text,
  priority         text not null default 'medium'
                     check (priority in ('high','medium','low')),
  status           text not null default 'proposed'
                     check (status in ('proposed','accepted','in_progress','done','dismissed')),
  source           text,   -- e.g. 'claude_code_weekly', 'seed'
  related_goal_id  uuid references public.goals(id) on delete set null,
  metadata         jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Indexes for the common "everything for this user" reads --------------------
create index if not exists idx_goals_user            on public.goals(user_id);
create index if not exists idx_projects_user         on public.projects(user_id);
create index if not exists idx_reflections_user      on public.reflections(user_id);
create index if not exists idx_decisions_user        on public.decisions(user_id);
create index if not exists idx_content_pieces_user   on public.content_pieces(user_id);
create index if not exists idx_strategist_moves_user on public.strategist_moves(user_id);

-- updated_at triggers --------------------------------------------------------
drop trigger if exists trg_founder_model_updated   on public.founder_model;
drop trigger if exists trg_goals_updated           on public.goals;
drop trigger if exists trg_projects_updated         on public.projects;
drop trigger if exists trg_content_pieces_updated   on public.content_pieces;
drop trigger if exists trg_strategist_moves_updated on public.strategist_moves;

create trigger trg_founder_model_updated   before update on public.founder_model   for each row execute function public.set_updated_at();
create trigger trg_goals_updated           before update on public.goals           for each row execute function public.set_updated_at();
create trigger trg_projects_updated         before update on public.projects         for each row execute function public.set_updated_at();
create trigger trg_content_pieces_updated   before update on public.content_pieces   for each row execute function public.set_updated_at();
create trigger trg_strategist_moves_updated before update on public.strategist_moves for each row execute function public.set_updated_at();

-- ============================================================================
-- Row-Level Security — each user (and the brain acting as them) sees only
-- their own rows. This is what makes it safe to point the MCP at the DB.
-- ============================================================================
alter table public.founder_model    enable row level security;
alter table public.goals            enable row level security;
alter table public.projects         enable row level security;
alter table public.reflections      enable row level security;
alter table public.decisions        enable row level security;
alter table public.content_pieces   enable row level security;
alter table public.strategist_moves enable row level security;

-- founder_model is keyed by id = the user's id
drop policy if exists "own founder_model" on public.founder_model;
create policy "own founder_model" on public.founder_model
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- the rest are keyed by user_id
drop policy if exists "own goals" on public.goals;
create policy "own goals" on public.goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own projects" on public.projects;
create policy "own projects" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own reflections" on public.reflections;
create policy "own reflections" on public.reflections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own decisions" on public.decisions;
create policy "own decisions" on public.decisions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own content_pieces" on public.content_pieces;
create policy "own content_pieces" on public.content_pieces
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own strategist_moves" on public.strategist_moves;
create policy "own strategist_moves" on public.strategist_moves
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
