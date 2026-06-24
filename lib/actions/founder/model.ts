"use server";

// Server actions for the Founder OS "You" model.
// The app surface and the Claude Code "brain" both read/write through these.
// Every action is scoped to the logged-in user; RLS enforces the same on the DB.

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type {
  FounderModel,
  FounderCore,
  FounderContext,
  ContentProfile,
  LanguagePrefs,
  Goal,
  Project,
  Reflection,
  Decision,
  ContentPiece,
  StrategistMove,
  MoveStatus,
  Json,
} from "./types";

type Result<T> = { data?: T; error?: string };

async function getUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

// READ: assemble the entire "You" model in one shot ---------------------------
export async function getFounderModel(): Promise<Result<FounderModel>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const [core, goals, projects, reflections, decisions, content, moves] =
    await Promise.all([
      supabase.from("founder_model").select("*").eq("id", userId).maybeSingle(),
      supabase.from("goals").select("*").eq("user_id", userId).order("horizon"),
      supabase.from("projects").select("*").eq("user_id", userId).order("created_at"),
      supabase.from("reflections").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("decisions").select("*").eq("user_id", userId).order("decided_at", { ascending: false }),
      supabase.from("content_pieces").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("strategist_moves").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
    ]);

  const firstError =
    core.error ||
    goals.error ||
    projects.error ||
    reflections.error ||
    decisions.error ||
    content.error ||
    moves.error;
  if (firstError) {
    console.error("[getFounderModel]", firstError);
    return { error: "Could not load your model." };
  }

  return {
    data: {
      core: (core.data as FounderCore) ?? null,
      goals: (goals.data as Goal[]) ?? [],
      projects: (projects.data as Project[]) ?? [],
      reflections: (reflections.data as Reflection[]) ?? [],
      decisions: (decisions.data as Decision[]) ?? [],
      content: (content.data as ContentPiece[]) ?? [],
      moves: (moves.data as StrategistMove[]) ?? [],
    },
  };
}

// WRITE: the core identity (create or update) --------------------------------
export async function upsertFounderCore(
  core: Partial<Omit<FounderCore, "id" | "created_at" | "updated_at">>
): Promise<Result<FounderCore>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data, error } = await supabase
    .from("founder_model")
    .upsert({ id: userId, ...core }, { onConflict: "id" })
    .select()
    .single();

  if (error) {
    console.error("[upsertFounderCore]", error);
    return { error: "Could not save your core identity." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/founder");
  return { data: data as FounderCore };
}

// READ: just the core row (lighter than getFounderModel). Used by the onboarding
// gate and the settings forms. Returns null if the user has no model row yet.
export async function getFounderCore(): Promise<Result<FounderCore | null>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data, error } = await supabase
    .from("founder_model")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("[getFounderCore]", error);
    return { error: "Could not load your model." };
  }
  return { data: (data as FounderCore) ?? null };
}

// WRITE: merge the onboarding/settings content profile into context.content_profile.
// Read-modify-write so we never clobber the rest of context or the core identity.
export async function saveContentProfile(
  patch: ContentProfile
): Promise<Result<FounderCore>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data: existing } = await supabase
    .from("founder_model")
    .select("context")
    .eq("id", userId)
    .maybeSingle();

  const context: FounderContext = { ...(existing?.context ?? {}) };
  context.content_profile = { ...(context.content_profile ?? {}), ...patch };

  const { data, error } = await supabase
    .from("founder_model")
    .upsert({ id: userId, context }, { onConflict: "id" })
    .select()
    .single();

  if (error) {
    console.error("[saveContentProfile]", error);
    return { error: "Could not save your profile." };
  }
  revalidatePath("/founder");
  revalidatePath("/settings");
  return { data: data as FounderCore };
}

// WRITE: merge language/region prefs into context.prefs (same read-modify-write).
export async function savePrefs(
  patch: LanguagePrefs
): Promise<Result<FounderCore>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data: existing } = await supabase
    .from("founder_model")
    .select("context")
    .eq("id", userId)
    .maybeSingle();

  const context: FounderContext = { ...(existing?.context ?? {}) };
  context.prefs = { ...(context.prefs ?? {}), ...patch };

  const { data, error } = await supabase
    .from("founder_model")
    .upsert({ id: userId, context }, { onConflict: "id" })
    .select()
    .single();

  if (error) {
    console.error("[savePrefs]", error);
    return { error: "Could not save your preferences." };
  }
  revalidatePath("/founder");
  revalidatePath("/settings");
  return { data: data as FounderCore };
}

// WRITE: a reflection — the primary "feed it" input the brain reads ----------
export async function addReflection(
  content: string,
  tags?: string[]
): Promise<Result<Reflection>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };
  if (!content.trim()) return { error: "Reflection is empty." };

  const { data, error } = await supabase
    .from("reflections")
    .insert({ user_id: userId, content, tags: tags ?? null })
    .select()
    .single();

  if (error) {
    console.error("[addReflection]", error);
    return { error: "Could not save your reflection." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/founder");
  return { data: data as Reflection };
}

// WRITE: a goal -------------------------------------------------------------
export async function addGoal(
  goal: Pick<Goal, "title"> &
    Partial<Pick<Goal, "description" | "horizon" | "parent_goal_id" | "why" | "target_date">>
): Promise<Result<Goal>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data, error } = await supabase
    .from("goals")
    .insert({ user_id: userId, horizon: "quarter", ...goal })
    .select()
    .single();

  if (error) {
    console.error("[addGoal]", error);
    return { error: "Could not save the goal." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/founder");
  return { data: data as Goal };
}

// WRITE: a project ----------------------------------------------------------
export async function addProject(
  project: Pick<Project, "name"> &
    Partial<Pick<Project, "description" | "status" | "kind" | "goal_id">>
): Promise<Result<Project>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data, error } = await supabase
    .from("projects")
    .insert({ user_id: userId, ...project })
    .select()
    .single();

  if (error) {
    console.error("[addProject]", error);
    return { error: "Could not save the project." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/founder");
  return { data: data as Project };
}

// WRITE: a decision (remember WHY) ------------------------------------------
export async function addDecision(
  decision: Pick<Decision, "decision"> &
    Partial<Pick<Decision, "rationale" | "context">>
): Promise<Result<Decision>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data, error } = await supabase
    .from("decisions")
    .insert({ user_id: userId, ...decision })
    .select()
    .single();

  if (error) {
    console.error("[addDecision]", error);
    return { error: "Could not save the decision." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/founder");
  return { data: data as Decision };
}

// WRITE: log a content piece tied to its funnel objective -------------------
export async function logContentPiece(
  piece: Pick<ContentPiece, "title"> &
    Partial<
      Pick<
        ContentPiece,
        | "platform"
        | "pillar"
        | "bar"
        | "funnel_objective"
        | "goal_id"
        | "status"
        | "url"
        | "qualified_reach"
        | "raw_reach"
        | "results"
        | "metadata"
      >
    >
): Promise<Result<ContentPiece>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data, error } = await supabase
    .from("content_pieces")
    .insert({ user_id: userId, ...piece })
    .select()
    .single();

  if (error) {
    console.error("[logContentPiece]", error);
    return { error: "Could not log the content piece." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/founder");
  return { data: data as ContentPiece };
}

// WRITE: a strategist move (the brain proposes; the founder disposes) --------
export async function addStrategistMove(
  move: Pick<StrategistMove, "title"> &
    Partial<Pick<StrategistMove, "rationale" | "priority" | "source" | "related_goal_id">>
): Promise<Result<StrategistMove>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data, error } = await supabase
    .from("strategist_moves")
    .insert({ user_id: userId, ...move })
    .select()
    .single();

  if (error) {
    console.error("[addStrategistMove]", error);
    return { error: "Could not save the move." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/founder");
  return { data: data as StrategistMove };
}

// WRITE: accept / dismiss / progress a move ---------------------------------
export async function setMoveStatus(
  id: string,
  status: MoveStatus
): Promise<Result<StrategistMove>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data, error } = await supabase
    .from("strategist_moves")
    .update({ status })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    console.error("[setMoveStatus]", error);
    return { error: "Could not update the move." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/founder");
  return { data: data as StrategistMove };
}

// ---------------------------------------------------------------------------
// content_pieces read/write helpers (Phase 2). The funnel ledger: each piece is
// tied to a goal + funnel_objective + bar; its generated artifacts (script,
// shorts, seo, social, pitch, thumbnails, persona) live in the `results` jsonb.
// ---------------------------------------------------------------------------

// READ: all content pieces for the library list.
export async function getContentPieces(): Promise<Result<ContentPiece[]>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data, error } = await supabase
    .from("content_pieces")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[getContentPieces]", error);
    return { error: "Could not load your content." };
  }
  return { data: (data as ContentPiece[]) ?? [] };
}

// READ: a single content piece (id + user scoped). Null if not found.
export async function getContentPiece(
  id: string
): Promise<Result<ContentPiece | null>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data, error } = await supabase
    .from("content_pieces")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("[getContentPiece]", error);
    return { error: "Could not load this content piece." };
  }
  return { data: (data as ContentPiece) ?? null };
}

// WRITE: merge a patch into content_pieces.results (read-modify-write) so each
// generator tab saves its artifact without clobbering the others.
export async function updateContentPieceResults(
  id: string,
  patch: Json
): Promise<Result<ContentPiece>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data: existing, error: readError } = await supabase
    .from("content_pieces")
    .select("results")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (readError) {
    console.error("[updateContentPieceResults:read]", readError);
    return { error: "Could not load this content piece." };
  }

  const results: Json = { ...((existing?.results as Json) ?? {}), ...patch };

  const { data, error } = await supabase
    .from("content_pieces")
    .update({ results })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    console.error("[updateContentPieceResults]", error);
    return { error: "Could not save your changes." };
  }
  revalidatePath("/founder");
  revalidatePath(`/my-content/${id}`);
  return { data: data as ContentPiece };
}

// WRITE: patch top-level funnel columns (status, bar, funnel_objective, goal,
// platform, url, reach) — the workspace header + scoreboard.
export async function updateContentPiece(
  id: string,
  patch: Partial<
    Pick<
      ContentPiece,
      | "title"
      | "platform"
      | "pillar"
      | "bar"
      | "funnel_objective"
      | "goal_id"
      | "status"
      | "url"
      | "qualified_reach"
      | "raw_reach"
    >
  >
): Promise<Result<ContentPiece>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { data, error } = await supabase
    .from("content_pieces")
    .update(patch)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) {
    console.error("[updateContentPiece]", error);
    return { error: "Could not update this content piece." };
  }
  revalidatePath("/founder");
  revalidatePath(`/my-content/${id}`);
  return { data: data as ContentPiece };
}

// WRITE: delete a content piece.
export async function deleteContentPiece(id: string): Promise<Result<true>> {
  const { supabase, userId } = await getUserId();
  if (!userId) return { error: "You must be logged in." };

  const { error } = await supabase
    .from("content_pieces")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) {
    console.error("[deleteContentPiece]", error);
    return { error: "Could not delete this content piece." };
  }
  revalidatePath("/founder");
  revalidatePath("/my-content");
  return { data: true };
}
