# pioneerblueprint — Architecture & the Moat-Driven Cut

> Companion to [`founder-os.md`](./founder-os.md). That doc describes the You-model.
> This one judges the **whole app** against the moat and decides what lives, what
> gets rebuilt, and what stays dead.

## 0. The single test

The moat is **not features**. It is that the system *models this specific founder
deeply and compounds over time*, steering content toward his real goal (turn
creators into founders). **Content is the funnel, not the product.**

So every file in this repo gets judged by one question:

> **Does it feed the You-model, feed off it, or is it a generic content toy that
> ignores the founder?**

Feed it / feed off it → keep (maybe refactor). Generic toy → flush. A "feature"
that any creator could get from vidIQ is, by definition, anti-moat: it makes us
copyable.

## 1. Ground truth (verified against the live DB, not the code)

The app's runtime Supabase project and the MCP target the **same** project
(`idsyamspekhhnqhgnslv`). That database contains **only 7 tables** — the entire
founder_os world — and **nothing else**:

```
founder_model  goals  projects  reflections  decisions  content_pieces  strategist_moves
```

`profiles`, `generated_content`, and `strategic_slates` — the tables the legacy
content surface reads and writes — **do not exist**. This was confirmed directly
(`to_regclass(...) → false` for all three).

### The consequence: the app is split-brain, and one brain is dead

| World | Tables | Status |
|---|---|---|
| **Legacy "content tool"** | `profiles`, `generated_content`, `strategic_slates` | **Dead** — tables don't exist; every read/write throws |
| **Founder OS (the moat)** | the 7 founder_os tables | **Live** — works, but only manually seeded |

What this means concretely, today:
- **Onboarding is broken** — it writes to `profiles`; the write fails, so a real
  user can never produce a profile row.
- **Dashboard infinite-loops** — it reads `profiles`, and redirects to onboarding
  when the row is missing; onboarding can't create it → loop.
- **Every content generator throws** — they persist to `generated_content`.
- **Settings throws** — it edits `profiles`.
- **Only `/founder` and the founder_os actions actually run.**

We are not *deciding* whether to leave the content-tool category. The database
already left it. The job now is to rebuild the right things on top of the
You-model and let the rest stay dead.

## 2. How "personalized" the legacy surface actually was

Worth being honest, because it justifies not mourning it. The content generators
were "personalized" only by a **thin 5-field profile**: `inferred_niche`,
`inferred_audience`, `tone_of_voice`, `content_pillars`, `username`. That is
exactly the shallow, copyable personalization vidIQ-class tools already do. It is
**not** the moat. The rich signals that *are* the moat — capability, vision,
positioning, the goal ladder, reflections, decisions, funnel objective, Qualified
Reach — were never wired into a single generation.

**The one genuinely differentiated piece** in the legacy surface is the
**language layer** (`buildLanguageInstructions` → Hindi / Hinglish / dialect /
region output). That is the India-arbitrage wedge from the strategy. It survives
the cut — folded into the You-model, not a dead `profiles` row.

## 3. Target architecture (three layers, content subordinated to the funnel)

```
┌──────────────────────────────────────────────────────────────────────┐
│ LAYER 3 — SURFACE (Next.js, free-tier Gemini runtime)                  │
│                                                                        │
│   /founder  ─ the cockpit: core, goal ladder, strategist moves,        │
│               reflections, content scoreboard            (BUILT)       │
│   onboarding / settings ─ the ONLY writers of identity → founder_model │
│   content studio ─ generation DRIVEN BY the You-model, every piece     │
│                    tied to a goal + funnel_objective + bar (barbell),   │
│                    written to content_pieces, scored by Qualified Reach │
└───────────────▲───────────────────────────────────┬────────────────────┘
                │ reads the rich model               │ writes results back
┌───────────────┴───────────────────────────────────▼────────────────────┐
│ LAYER 1 — THE YOU-MODEL (Supabase, single source of truth about HIM)    │
│   founder_model · goals · projects · reflections · decisions ·          │
│   content_pieces · strategist_moves        (+ language/region prefs)    │
└───────────────▲───────────────────────────────────┬────────────────────┘
                │ re-reads latest model each run     │ proposes moves / writes
┌───────────────┴───────────────────────────────────▼────────────────────┐
│ LAYER 2 — THE BRAIN (Claude Code via Supabase MCP — NO paid API in-app) │
│   weekly chief-of-staff pass · heavy offline analysis → strategist_moves │
└─────────────────────────────────────────────────────────────────────────┘
```

Two hard rules this architecture enforces (both already project decisions):
1. **In-app runtime AI = free-tier Gemini only.** Heavy reasoning = Claude Code
   offline writing into Supabase. No paid Claude/Anthropic API in the app.
2. **The thin profile is abolished.** There is one model of the founder
   (`founder_model` + the founder_os tables), and onboarding/settings write *it*.

The shift in one line: **content generation stops being the product and becomes a
consumer of the You-model that writes its results back as funnel artifacts.**

## 4. The ledger — keep / refactor / flush

Verdicts are decisive on purpose. "Refactor" means the capability is moat-aligned
but currently wired to the dead world or to the thin profile.

### Surfaces (pages)

| Artifact | Verdict | Why (moat lens) |
|---|---|---|
| `app/(app)/founder` | **KEEP** | The moat surface. Just built. |
| `app/onboarding/*` | **REFACTOR** | The critical bridge. Must write `founder_model` (+ language/region), not the dead `profiles`. Today it's the front door to nothing. |
| `app/(app)/settings/*` + `components/settings/*` | **REFACTOR** | Edit the You-model, not `profiles`. Keep the language-prefs UI (the wedge). |
| `app/(app)/dashboard` | **MERGE → /founder** | Reads dead `profiles`, infinite-redirects. Its job (the overview) is now `/founder`. Make it redirect, or delete. |
| `app/(app)/my-content` + `[contentId]` | **REFACTOR** | Read `content_pieces`, not `generated_content`. The library is fine; the table is wrong. |
| `app/(app)/content-lab` | **SHRINK** | Bundles 5 tools, 3 of them generic toys (below). Becomes the You-model-driven content studio or folds into `/founder`. |
| `app/(app)/ecg-strategy` | **REFACTOR** | The ECG/barbell slate is real strategy. Rewire to `content_pieces` + `founder_model`, tag pieces top/bottom-of-barbell. |

### Components

| Artifact | Verdict | Why |
|---|---|---|
| `components/founder/*` (StrategistMoves, ReflectionForm) | **KEEP** | Moat surface. Just built. |
| `IdeaGenerator`, `IdeaGeneratorLab` | **REFACTOR** | Keep generation; make it read `founder_model` (capability/positioning/goals), write `content_pieces` tied to a `funnel_objective`. |
| `SlateGenerator` | **REFACTOR** | Same; tag each idea top/bottom barbell; apply the "founders or applause?" selection test. |
| `Workspace` (1,272 LOC monolith, 8 nested JSON cols) | **REFACTOR + DECOMPOSE** | Real capability, but a god-component writing to a dead table. Break up; target `content_pieces`; subordinate to the funnel. Biggest single job. |
| `CompetitorAnalyzer` | **FLUSH** | Generic channel analysis = pure vidIQ. No founder coupling, no persistence. (Possible *future* moat reframe: "arbitrage intelligence — what works there to bring here." Not this.) |
| `TrendSpotter` | **FLUSH** | Generic trends. Anti-moat; chases applause, not founders. |
| `CalendarScheduler` | **FLUSH (now)** | Generic, no persistence. Reintroduce later only as a scheduler over `content_pieces` toward goals. |
| `PromptOptimizationEngine` | **FLUSH** | A prompt utility. Not the founder, not the funnel. |
| `ScriptOutliner` | **FLUSH** | Mock/placeholder with a hardcoded response. Dead code. |

### Backend (`lib/actions/`) & AI

| Artifact | Verdict | Why |
|---|---|---|
| `lib/actions/founder/*` | **KEEP** | The moat core. |
| `lib/actions/content`, `scripting`, `projects` | **REFACTOR** | Retarget from `profiles`/`generated_content` → `founder_model`/`content_pieces`. **Delete** the toy actions inside them: `spotTrend`, `analyzeCompetitor`, `scheduleContentCalendar`. |
| `lib/actions/tools/promptOptimizer` | **FLUSH** | Backs the flushed PromptOptimizationEngine. |
| `lib/actions/types` | **MERGE** | Fold content types in with `founder/types.ts` (one type home). |
| `lib/actions/{audience,pitching,seo,shared,social,thumbnails,trends}` | **DELETE** | Empty directories. Dead structure. |
| `app/(app)/dashboard/improvedPrompts.ts` | **FLUSH** | Duplicate `spotTrend`. |
| `lib/promptContext.ts` | **REFACTOR** | This is where the moat gets injected: build prompt context from the **rich** `founder_model`, not the thin profile. Keep the language layer. |
| Unused AI/ML deps: `langchain`, `@langchain/community`, `@langchain/google-genai`, `ai`, `@ai-sdk/google`, `@google-cloud/vertexai`, `chromadb` | **FLUSH** | Zero source imports (verified). The earlier audit's "Anthropic SDKs" do **not** exist — that was an optional peer of `langchain` in the lockfile. Removed in Phase 0 (167 packages). |
| Gemini runtime (`@google/generative-ai`, `gemini-2.5-flash`) | **KEEP** | Correct, policy-compliant runtime plane. |
| i18n / `next-intl` / `LanguageProvider` | **KEEP** | The India-arbitrage wedge. Move its prefs into the You-model. |

## 5. The one bridge that matters most

Everything above is detail around a single structural fix:

> **Onboarding and settings must write the `founder_model`, and content
> generation must read it.**

Right now identity capture (onboarding) feeds a dead thin profile, and generation
reads that same dead thin profile. Reconnect both ends to `founder_model` and the
app stops being "a broken content tool" and becomes "a Founder OS whose funnel is
content." That is the whole game.

Resolved (Phase 1): both the content profile and language/region prefs live in
`founder_model.context` jsonb (`content_profile` + `prefs`), no migration. They're
transitional — the brain should eventually derive `content_profile` from the core
identity, and prefs are settings. Typed in `lib/actions/founder/types.ts`
(`FounderContext`, `ContentProfile`, `LanguagePrefs`).

## 6. Sequenced plan (stop the bleeding → close the loop)

**Phase 0 — Cut the dead weight (low risk, high clarity).**
Delete the flushed toys (`CompetitorAnalyzer`, `TrendSpotter`, `CalendarScheduler`,
`PromptOptimizationEngine`, `ScriptOutliner`), the empty `lib/actions` dirs, the
duplicate `improvedPrompts.ts`, the toy backend actions, and the unused AI/ML deps
(langchain/ai-sdk/vertexai/chromadb). Remove references to the three non-existent
tables so the app stops throwing.

**Phase 0 status: DONE** (toys, dead files, empty dirs, toy actions, 7 unused deps
→ 167 packages removed). `tsc` clean (0 errors). Still pending and deferred to
Phase 1: stripping the dead-table references in onboarding/dashboard/settings/Workspace
(handled as part of the bridge rewire, not blind deletion).

**Phase 1 — Unify the front door (the bridge). DONE.**
Onboarding (`confirmAndSaveProfile`, `saveLanguagePreferences`) + settings
(`updateProfile`, ProfileSection, LanguagePreferencesSection) now write/read
`founder_model.context` (`content_profile` + `prefs`) via new merge-safe actions
`saveContentProfile` / `savePrefs` / `getFounderCore`. The `(app)` layout gates on
"has a founder_model row" → `/onboarding` if not (kills the dashboard loop);
`/dashboard` redirects to `/founder`. No migration needed — prefs/profile live in
the `context` jsonb. `tsc` clean. Not yet exercised end-to-end in a running app
(needs a fresh signup through the YouTube scraper).

**Phase 2 — Subordinate content to the funnel.**
Rewire the surviving generators (Idea/Slate/Workspace) to read `founder_model` and
write `content_pieces` tied to `goal_id` + `funnel_objective` + `bar`. Point
`/my-content` at `content_pieces`. Bake in the "founders or applause?" test.

**Phase 2 status: DONE (2026-06-24).** Every surviving generator reads the You-model
and writes `content_pieces`; **no live code path touches the dead
`profiles`/`generated_content`/`strategic_slates` tables** (verified by a full sweep —
only comments/docs mention them). Shipped in four slices:
1. `/content-lab` idea generation → `content_pieces`: reads `getFounderModel()`, each
   idea tagged `bar` + `funnel_objective` and bound to the nearest active goal, the
   founders-or-applause test baked into the prompt; `createContentFromIdea` writes via
   `logContentPiece`.
2. `/my-content` list on `content_pieces`; the Idea/Workspace script actions on
   `founder_model`; the orphaned `IdeaGenerator` deleted.
3. The `Workspace` monolith + `/my-content/[contentId]` detail on `content_pieces`,
   with all 8 artifacts in the `results` jsonb (`ContentResults`) and the applause tabs
   (thumbnails/SEO/social/pitch) gated by `bar` (hidden for bottom-of-funnel pieces).
4. The ECG slate → a `BarbellSlate` (top/bottom); `saveContentSlate` fans ideas into
   the library; the dead `strategic_slates` "Saved Slates" grid removed; `/ecg-strategy`
   route kept with barbell framing.

Shared plumbing: `promptContext.toProfileContext` / `buildFounderPromptContext` /
`nearestActiveGoalId` (the i18n wedge `buildLanguageInstructions` untouched);
`model.ts` content_pieces helpers (`getContentPieces` / `getContentPiece` /
`updateContentPieceResults` / `updateContentPiece` / `deleteContentPiece`);
`logContentPiece` carries `results`/`metadata`. `tsc` + ESLint clean throughout.
**Not yet exercised end-to-end in a running app.** Deferred niceties: split the
~900-line `database.ts` by area; clear stale dev-script string refs
(`scripts/extract.ts`, `lib/actions/inventory.txt`).

**Phase 3 — Close the brain loop.**
Scheduled Claude Code weekly pass (MCP) reading the model, writing `strategist_moves`;
content results (`qualified_reach`) flow back into the model and the scoreboard.

Phase 0 is safe to start immediately and makes the codebase tell the truth about
what it is. Phases 1–2 are the real build.
