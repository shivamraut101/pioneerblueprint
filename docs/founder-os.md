# Founder OS — the "You" model

pioneerblueprint is a **Founder OS, not a content tool**. The difference is this
layer: a persistent, evolving model of *you* — who you are, what you're capable
of, what you're building, and what's working — that the app and the Claude Code
"brain" both read and write. Content is the funnel; this is the machine.

> Generic content tools (vidIQ, TubeBuddy) can never understand *you*. A system
> that models the specific founder and drives content toward *their* goal is the
> moat. The moat isn't features — it's that it knows you and grows with you.

## The three layers

1. **The "You" model** — the data below, in Supabase (Postgres + `jsonb`).
2. **The brain** — Claude Code (your current plan, no API cost) reads the model +
   live data, reasons, and writes back next moves. It *grows with you* because it
   re-reads the latest model every run.
3. **The surface** — the web app: view your model, your funnel, your next actions;
   feed it reflections. (UI is the next build; the data + actions exist now.)

## Data model

| Table | What it holds |
|---|---|
| `founder_model` | The stable core: `core_capability`, `vision`, `positioning` (the "only"), `mission`, `core_values`, `current_focus`, `north_star_metric`. One row, keyed to your user id. |
| `goals` | The ladder: quarter → year → 3-year → decade, linked via `parent_goal_id`. |
| `projects` | Initiatives beyond content (brand, product, offers, ecosystem), linked to a goal. |
| `reflections` | The freeform journal you feed it — the brain's richest signal. |
| `decisions` | The decision log: what you decided and **why** (so the model never forgets the reasoning). |
| `content_pieces` | Content tied to its `funnel_objective`, `bar` (top/bottom of the barbell), and results (`qualified_reach`). |
| `strategist_moves` | The brain's output: proposed next moves you accept / dismiss / complete. |

Every table has a `jsonb` (`context`/`metadata`) column, so the model can grow
with new kinds of information **without migrations**. Row-Level Security scopes
every row to its owner — safe to point the MCP at.

## Apply it (one-time)

1. **Run the migration** — Supabase Dashboard → SQL Editor → paste & run
   [`supabase/migrations/20260621120000_founder_os.sql`](../supabase/migrations/20260621120000_founder_os.sql)
   (or `supabase db push` if you use the CLI).
2. **Seed it from your strategy** — open
   [`supabase/seed_founder_model.sql`](../supabase/seed_founder_model.sql),
   replace `PASTE-YOUR-AUTH-USER-ID-HERE` with your auth user id
   (Dashboard → Authentication → Users, or `select id, email from auth.users;`),
   then run it. The app now starts out *knowing you*.

## Use it in the app

Server actions live in [`lib/actions/founder/model.ts`](../lib/actions/founder/model.ts):

- `getFounderModel()` — assemble the entire You-model in one call.
- `upsertFounderCore(core)` — set/update the core identity.
- `addReflection(content, tags?)` — the primary "feed it" input.
- `addGoal(...)`, `addProject(...)`, `addDecision(...)`, `logContentPiece(...)`.
- `addStrategistMove(...)`, `setMoveStatus(id, status)` — the brain proposes,
  you dispose.

## Wire the brain (Claude Code, no API cost)

Connect Claude Code to your database with the **Supabase MCP server** (SQL-capable,
so the brain can read the whole model and write `strategist_moves` back). Then run
the weekly "chief of staff" pass — on demand, or on a schedule (`/schedule`).

**Weekly chief-of-staff prompt (paste into Claude Code):**

```
You are my chief of staff. Read my entire Founder OS model from Supabase:
founder_model, goals, projects, reflections (last 2 weeks), decisions,
content_pieces (last 4 weeks), and open strategist_moves.

Then:
1. Tell me the single most important thing to do this week to move my nearest
   goal forward — judged against my north_star_metric, not vanity.
2. Flag anything drifting from my core_capability / positioning (am I getting
   pulled off the funnel-to-founder path?).
3. Look at content_pieces: which pillar/bar is actually producing qualified_reach?
   What should I double down on or kill? Apply the "founders or applause?" test.
4. Insert 3-5 concrete strategist_moves (title, rationale, priority, source =
   'claude_code_weekly', related_goal_id) for me to accept or dismiss.
5. If a reflection reveals a new goal, project, or decision, write it in.

Re-read the latest model each run — advise the founder I am now, not who I was.
```

That loop **is** the "grows with me": continuous capture (reflections + content
results) + periodic synthesis (this pass) that updates the model and proposes the
next moves.

## Next build

The **surface**: a `/founder` (or dashboard) page that renders `getFounderModel()`
— your core, goal ladder, open strategist moves (accept/dismiss), and a box to
add reflections. That turns the model from data into a daily co-pilot.
