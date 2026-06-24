"use server";

import { safeParseJSON } from "@/lib/utils/jsonParser";
import {
  buildLanguageInstructions,
  toProfileContext,
  buildFounderPromptContext,
} from "@/lib/promptContext";
import { getFounderModel } from "@/lib/actions/founder/model";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { ThumbnailIdea } from "../types";

// --- WORKSPACE TOOL ACTIONS (read the You-model, never the dead profiles) ---

export async function generateThumbnailIdeas(
  ideaTitle: string
): Promise<{ data?: ThumbnailIdea[]; error?: string }> {
  const { data: model } = await getFounderModel();
  const core = model?.core;
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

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
You are a world-class YouTube visual strategist (think Paddy Galloway).
The founder is making a video titled: "${ideaTitle}".
Generate an array of 3 distinct, high-impact thumbnail concepts — bright, simple, emotionally resonant, and aligned with the funnel goal above.
Your response MUST be a valid JSON array of objects. Each object must have ONLY the keys "concept" (string), "elements" (array of strings), and "emotion" (string).`;
    const result = await aiModel.generateContent(prompt);
    const thumbnails: ThumbnailIdea[] = safeParseJSON(result.response.text()) as any;
    return { data: thumbnails };
  } catch (error) {
    console.error("[generateThumbnailIdeas]", error);
    return { error: "Failed to generate thumbnail ideas." };
  }
}

export async function generateShortsScript(
  ideaTitle: string,
  mainScript: string
): Promise<{ data?: string; error?: string }> {
  const { data: model } = await getFounderModel();
  const core = model?.core;
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const aiModel = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
    });
    const prompt = `${buildFounderPromptContext(core, model.goals)}

**LANGUAGE AND STYLE INSTRUCTIONS:**
${buildLanguageInstructions(toProfileContext(core))}

**LONG-FORM SCRIPT TO ADAPT:**
---
Title: "${ideaTitle}"
${mainScript}
---

**TASK:**
You write viral short-form (Reels/Shorts) scripts. Create a 45-60 second vertical video script from the long-form topic above. It must include:
1. An extremely strong hook in the first 3 seconds.
2. A quick, punchy breakdown of the main point.
3. On-screen text callouts for key phrases.
4. A clear call to action to watch the full video.
Format as a scene-by-scene script using Markdown.`;
    const result = await aiModel.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("[generateShortsScript]", error);
    return { error: "Failed to generate Shorts/Reels script." };
  }
}

export async function reiterateShortsScript(
  currentShortsScript: string,
  advisePrompt: string
): Promise<{ data?: string; error?: string }> {
  const { data: model } = await getFounderModel();
  const core = model?.core;
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const aiModel = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
    });
    const prompt = `You are an expert short-form video script editor.

**LANGUAGE AND STYLE INSTRUCTIONS:**
${buildLanguageInstructions(toProfileContext(core))}

**EXISTING SHORTS/REELS SCRIPT:**
---
${currentShortsScript}
---

**TASK:**
Refine the script above based on the founder's instruction: "${advisePrompt}".
Rewrite the entire Shorts/Reels script, incorporating the feedback. Output the complete script in Markdown.`;
    const result = await aiModel.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("[reiterateShortsScript]", error);
    return { error: "Failed to reiterate the Shorts script." };
  }
}
