// Types for the Founder OS "You" model.
// Mirrors supabase/migrations/20260621120000_founder_os.sql.

export type Horizon = "quarter" | "year" | "3_year" | "decade";
export type GoalStatus = "active" | "done" | "paused" | "dropped";
export type ProjectStatus =
  | "idea"
  | "active"
  | "launched"
  | "paused"
  | "archived";
export type ProjectKind =
  | "brand"
  | "product"
  | "offer"
  | "ecosystem"
  | "content"
  | "other";
export type DecisionStatus = "active" | "revisited" | "reversed";
export type Platform =
  | "x"
  | "linkedin"
  | "youtube"
  | "instagram"
  | "newsletter"
  | "other";
export type Bar = "top" | "bottom";
export type ContentStatus = "idea" | "drafted" | "published";
export type MovePriority = "high" | "medium" | "low";
export type MoveStatus =
  | "proposed"
  | "accepted"
  | "in_progress"
  | "done"
  | "dismissed";

// A flexible bag for fields that don't (yet) deserve a column. This is the
// "grows with me without migrations" escape hatch backed by a jsonb column.
export type Json = Record<string, unknown>;

// The content profile + language prefs onboarding/settings collect. These are
// transitional (the brain will eventually derive content_profile from the core
// identity) and live in founder_model.context jsonb rather than dedicated
// columns — see docs/architecture.md.
export type ContentProfile = {
  username?: string | null;
  niche?: string | null;
  audience?: string | null;
  pillars?: string[] | null;
  tone?: string | null;
};

export type LanguagePrefs = {
  app_language?: string | null;
  content_languages?: string[] | null;
  dialect?: string | null;
  region?: string | null;
};

export type FounderContext = {
  content_profile?: ContentProfile;
  prefs?: LanguagePrefs;
  [key: string]: unknown;
};

export type FounderCore = {
  id: string;
  core_capability: string | null;
  vision: string | null;
  positioning: string | null;
  mission: string | null;
  core_values: string[] | null;
  current_focus: string | null;
  north_star_metric: string | null;
  context: FounderContext;
  created_at: string;
  updated_at: string;
};

export type Goal = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  horizon: Horizon;
  parent_goal_id: string | null;
  status: GoalStatus;
  why: string | null;
  target_date: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

export type Project = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  kind: ProjectKind;
  goal_id: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

export type Reflection = {
  id: string;
  user_id: string;
  content: string;
  tags: string[] | null;
  metadata: Json;
  created_at: string;
};

export type Decision = {
  id: string;
  user_id: string;
  decision: string;
  rationale: string | null;
  context: string | null;
  status: DecisionStatus;
  metadata: Json;
  decided_at: string;
  created_at: string;
};

export type ContentPiece = {
  id: string;
  user_id: string;
  title: string;
  platform: Platform | null;
  pillar: string | null;
  bar: Bar | null;
  funnel_objective: string | null;
  goal_id: string | null;
  status: ContentStatus;
  url: string | null;
  published_at: string | null;
  qualified_reach: number | null;
  raw_reach: number | null;
  results: Json;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

export type StrategistMove = {
  id: string;
  user_id: string;
  title: string;
  rationale: string | null;
  priority: MovePriority;
  status: MoveStatus;
  source: string | null;
  related_goal_id: string | null;
  metadata: Json;
  created_at: string;
  updated_at: string;
};

// The full assembled "You" model — what getFounderModel() returns and what the
// Claude Code "brain" reasons over.
export type FounderModel = {
  core: FounderCore | null;
  goals: Goal[];
  projects: Project[];
  reflections: Reflection[];
  decisions: Decision[];
  content: ContentPiece[];
  moves: StrategistMove[];
};
