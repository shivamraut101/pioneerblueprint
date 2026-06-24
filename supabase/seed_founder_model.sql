-- ============================================================================
-- Seed the Founder OS "You" model from the strategy built on 2026-06-21.
-- This makes the app start out KNOWING the founder instead of a blank profile.
--
-- HOW TO RUN:
--   1. Run the migration first (supabase/migrations/20260621120000_founder_os.sql).
--   2. Find your auth user id: Supabase Dashboard → Authentication → Users → copy
--      the UUID of your account (or run: select id, email from auth.users;).
--   3. Paste it below where it says PASTE-YOUR-AUTH-USER-ID-HERE.
--   4. Run this whole file in the SQL Editor. Safe to re-run (idempotent-ish:
--      founder_model upserts; the rest will insert duplicates if run twice, so
--      only re-run the inserts intentionally).
-- ============================================================================

do $$
declare
  uid       uuid := 'PASTE-YOUR-AUTH-USER-ID-HERE';
  g_decade  uuid := gen_random_uuid();
  g_3yr     uuid := gen_random_uuid();
  g_year    uuid := gen_random_uuid();
  g_qtr     uuid := gen_random_uuid();
begin
  -- CORE IDENTITY -----------------------------------------------------------
  insert into public.founder_model
    (id, core_capability, vision, positioning, mission, core_values, current_focus, north_star_metric)
  values (
    uid,
    'Building the operating system that turns creators into founders — not being a creator. The personal brand/content is the funnel; pioneerblueprint and the creator-founder ecosystem are the real game (Tanmay-style: the public content is the funnel to a bigger capability).',
    'Be the bridge between the matured first-world creator economy and India''s emerging one — and the default operating system for turning creators into founders.',
    'The only one importing proven first-world creator-economy playbooks and molding them for India, to turn creators into founders — judged by what their content builds, not the views it gets.',
    'Turn creators into founders. Help people build durable businesses on their content, not vanity metrics.',
    array[
      'Contribution over clout',
      'Durability over virality',
      'Specificity over reach',
      'Build in public / honesty',
      'Impact over vanity metrics'
    ],
    'Building presence across X (primary), LinkedIn (monetize), YouTube (flagship Teardowns), Instagram (autopilot) as a funnel; shipping the Arbitrage Scorecard lead magnet; and building pioneerblueprint into a Founder OS.',
    'Qualified Reach — founders pulled into the newsletter (NOT raw impressions).'
  )
  on conflict (id) do update set
    core_capability   = excluded.core_capability,
    vision            = excluded.vision,
    positioning       = excluded.positioning,
    mission           = excluded.mission,
    core_values       = excluded.core_values,
    current_focus     = excluded.current_focus,
    north_star_metric = excluded.north_star_metric,
    updated_at        = now();

  -- GOAL LADDER -------------------------------------------------------------
  insert into public.goals (id, user_id, title, description, horizon, parent_goal_id, status, why) values
    (g_decade, uid, 'Build the ecosystem for India''s creator-founders',
       'pioneerblueprint + community + the arbitrage become the default path from creator to founder in India.',
       'decade', null, 'active', 'The real game beneath the funnel — leverage and impact, Tanmay-style.'),
    (g_3yr, uid, 'pioneerblueprint = the OS for creator-founders',
       'Productize the playbook; many creators building real businesses with it.',
       '3_year', g_decade, 'active', 'The product is the scalable expression of the mission.'),
    (g_year, uid, 'Establish authority in the SaaS-founder niche + first paying users',
       'Own the creator->founder arbitrage conversation; take pioneerblueprint to first real revenue.',
       'year', g_3yr, 'active', 'Authority + first revenue validates the thesis.'),
    (g_qtr, uid, 'Launch the funnel: presence + Arbitrage Scorecard + first cohort',
       'Build X/LinkedIn presence, ship the Scorecard lead magnet, run the first "Find Your Only" cohort.',
       'quarter', g_year, 'active', 'Get the funnel running and validate the first offer.');

  -- PROJECTS ----------------------------------------------------------------
  insert into public.projects (user_id, name, description, status, kind, goal_id) values
    (uid, 'Personal brand (the funnel)',
       'Multi-platform presence: X primary, LinkedIn monetize, YouTube flagship Teardowns, IG autopilot.',
       'active', 'brand', g_qtr),
    (uid, 'pioneerblueprint (Founder OS)',
       'The product: a system that understands the founder and helps them turn content into a business.',
       'active', 'product', g_3yr),
    (uid, 'The Arbitrage Scorecard (lead magnet)',
       'Interactive asset: score your micro-SaaS against the US plays 12-18 months from hitting India. Doubles as a product demo.',
       'idea', 'offer', g_qtr),
    (uid, '"Find Your Only" positioning cohort',
       'First paid offer (~$499): live positioning challenge for founders.',
       'idea', 'offer', g_qtr),
    (uid, '"Founder''s Arbitrage" intensive',
       'High-ticket (~$2-5K) positioning + GTM intensive for serious founders.',
       'idea', 'offer', g_year);

  -- KEY DECISIONS (remember WHY) -------------------------------------------
  insert into public.decisions (user_id, decision, rationale, context) values
    (uid, 'Brand in English, global-first, with an India edge',
       'Topic skews global; English maximizes TAM + RPM. India is the proof-lab, not the ceiling. Reserve Hindi/Tamil/Hinglish for the product.',
       'Brand positioning'),
    (uid, 'Target one high-paying niche: bootstrapped/indie-SaaS founders (India-built, global-selling)',
       'Rare niche that is both highest-LTV buyer AND highest-CPM. They live on X/LinkedIn.',
       'Niche selection'),
    (uid, 'Impact is the positioning; virality is the distribution (barbell)',
       'Resolves the impact-vs-views tension. Viral content must SELECT founders, not spray for applause. North star = Qualified Reach.',
       'Content strategy'),
    (uid, 'X primary, LinkedIn monetize, YouTube flagship, Instagram autopilot',
       'Reply game beats the cold start; LinkedIn is highest-LTV; YouTube is the long-game RPM/depth asset.',
       'Channel strategy'),
    (uid, 'pioneerblueprint is a Founder OS, not a content tool',
       'Generic content tools (vidIQ/TubeBuddy) cannot understand YOU. The moat is that it models the specific founder and grows with them.',
       'Product north star'),
    (uid, 'Database stays Supabase (Postgres + jsonb), not MongoDB',
       'Keeps existing auth + RLS + one system; jsonb gives document flexibility; both DBs have MCP but Supabase MCP is SQL-capable (more leverage for the brain).',
       'Architecture'),
    (uid, 'No paid Claude API in the app; Claude Code (current plan) is the brain',
       'Personal use; free-tier runtime + Claude Code offline as the research/strategy engine writing into Supabase.',
       'AI architecture');

  -- STARTER CONTENT IDEAS (from the strategy) ------------------------------
  insert into public.content_pieces (user_id, title, platform, pillar, bar, funnel_objective, goal_id, status) values
    (uid, 'Teardown: a 40K-sub channel out-earns a 4M one — it''s a pricing problem, not an audience problem',
       'x', 'Creator Teardowns', 'top', 'Acquire + select founders -> Arbitrage Scorecard', g_qtr, 'idea'),
    (uid, 'Arbitrage: paid communities did $1B+ in the US; almost no one runs the play right in India yet',
       'x', 'The Arbitrage', 'top', 'Select founders -> newsletter', g_qtr, 'idea'),
    (uid, 'Manifesto: views are a vanity tax — I''d rather 800 founders read this than 80,000 spectators',
       'x', 'Impact > Views', 'top', 'Selection bait -> newsletter', g_qtr, 'idea'),
    (uid, 'Build in public: 30 days building pioneerblueprint — real numbers + the positioning I got wrong',
       'x', 'Build in Public', 'bottom', 'Trust -> newsletter -> cohort', g_qtr, 'idea');

  -- FIRST STRATEGIST MOVES (the brain's opening recommendations) ------------
  insert into public.strategist_moves (user_id, title, rationale, priority, status, source, related_goal_id) values
    (uid, 'Ship the Arbitrage Scorecard + newsletter this week',
       'It is the funnel linchpin: an interactive asset only a founder can use (self-selects buyers) and the entry to the whole offer ladder.',
       'high', 'proposed', 'seed', g_qtr),
    (uid, 'Set up X (get Premium) + 25 reply targets and start the daily reply block',
       'The reply game is the cold-start engine for the SaaS-founder niche on X.',
       'high', 'proposed', 'seed', g_qtr);

  raise notice 'Founder OS seeded for user %', uid;
end $$;
