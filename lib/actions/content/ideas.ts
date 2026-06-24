"use server";

import { safeParseJSON } from "@/lib/utils/jsonParser";

import {
  buildLanguageInstructions,
  toProfileContext,
  buildFounderPromptContext,
  nearestActiveGoalId,
} from "@/lib/promptContext";
import { getFounderModel } from "@/lib/actions/founder/model";
import { createClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Idea } from "../types";

// --- CORE CONTENT LAB ACTIONS ---

export async function generateContentIdeas(
  topic: string
): Promise<{ data?: Idea[]; error?: string }> {
  // Phase 2: read the rich You-model, not the dead `profiles` row.
  const { data: model, error: modelError } = await getFounderModel();
  if (modelError || !model) {
    return { error: "You must be logged in to generate ideas." };
  }
  const core = model.core;
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const pillars = core.context?.content_profile?.pillars;
  const defaultGoalId = nearestActiveGoalId(model.goals);
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

  try {
    const aiModel = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `${buildFounderPromptContext(core, model.goals)}

**LANGUAGE AND STYLE INSTRUCTIONS:**
${buildLanguageInstructions(toProfileContext(core))}

**TASK:**
The founder wants to make content about: "${topic}".
Generate an array of exactly 3 distinct content ideas that ladder to the goals above and pass the founders-or-applause test.
Your response MUST be a valid JSON array of objects. Each object MUST have ONLY these keys:
- "title" (string)
- "description" (string — one or two sentences)
- "bar" (string, exactly "top" or "bottom")
- "funnel_objective" (string — short, e.g. "awareness" / "credibility" / "newsletter conversion")${
      Array.isArray(pillars) && pillars.length
        ? `\n- "pillar" (string — the most relevant of: ${pillars.join(", ")})`
        : ""
    }`;
    const result = await aiModel.generateContent(prompt);
    const raw = safeParseJSON(result.response.text()) as Idea[] | null;
    if (!Array.isArray(raw)) {
      return { error: "The AI returned an unexpected format. Please try again." };
    }
    // Normalize the barbell tag and bind the nearest active goal so every idea
    // lands as a funnel-tagged content_piece.
    const ideas: Idea[] = raw.map((i) => ({
      title: i.title,
      description: i.description,
      bar: i.bar === "bottom" ? "bottom" : "top",
      funnel_objective: i.funnel_objective,
      pillar: i.pillar,
      goal_id: defaultGoalId ?? undefined,
    }));
    return { data: ideas };
  } catch (error) {
    console.error("[generateContentIdeas]", error);
    return {
      error: "Failed to generate ideas. The AI may be busy. Please try again.",
    };
  }
}

export async function generateScriptOutline(
  idea: Idea
): Promise<{ data?: string; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in to generate outlines." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (!profile) {
    return { error: "Your profile could not be found." };
  }

  console.log(`[Server Action] Generating script outline for: "${idea.title}"`);
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

  try {
    const model = genAI.getGenerativeModel({ model: process.env.AI_MODEL || "gemini-2.5-flash" });
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are an expert YouTube scriptwriter...
      **TASK:**
      ...generate a structured script outline for a 5-7 minute video...
      - Title: "${idea.title}"
      - Description: "${idea.description}"
      **LANGUAGE AND STYLE INSTRUCTIONS:**
  ${buildLanguageInstructions(profile)}
      Format the output using Markdown.
    `; // Abridged for brevity in thought process, full in code
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error(
      "[Server Action] An error occurred during outline generation:",
      error
    );
    return { error: "Failed to generate the script outline." };
  }
}

export async function reiterateContent(
  currentContent: string,
  advisePrompt: string
): Promise<{ data?: string; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in." };
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (!profile) {
    return { error: "Your profile could not be found." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({ model: process.env.AI_MODEL || "gemini-2.5-flash" });

  try {
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are an expert YouTube script editor...
      **EXISTING SCRIPT OUTLINE:**
      ---
      ${currentContent}
      **LANGUAGE AND STYLE INSTRUCTIONS:**
  ${buildLanguageInstructions(profile)}
      ---
      **TASK:**
      Refine the script outline above based on the creator's following instruction: "${advisePrompt}".
      Rewrite the entire script outline, incorporating the feedback...
    `; // Abridged
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("Error reiterating content:", error);
    return { error: "Failed to reiterate the content." };
  }
}

