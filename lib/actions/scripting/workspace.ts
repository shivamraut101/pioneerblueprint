"use server";

import { safeParseJSON } from "@/lib/utils/jsonParser";
import { buildLanguageInstructions } from "@/lib/promptContext";
import { createClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { ThumbnailIdea } from "../types";

// --- WORKSPACE TOOL ACTIONS ---

export async function generateThumbnailIdeas(
  ideaTitle: string
): Promise<{ data?: ThumbnailIdea[]; error?: string }> {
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
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });

    // --- NEW, MORE ROBUST PROMPT ---
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a world-class YouTube visual strategist, expert in creating high-CTR thumbnails for a Gen Z audience. You think like creators such as Paddy Galloway.
      Your creator's channel profile is:
      - Niche: ${profile.inferred_niche}
      - Tone of Voice: ${profile.tone_of_voice}
      **LANGUAGE AND STYLE INSTRUCTIONS:**
  ${buildLanguageInstructions(profile)}

      **TASK:**
      The creator is making a video titled: "${ideaTitle}".
      Generate an array of 3 distinct, high-impact thumbnail concepts. The concepts should be bright, simple, and emotionally resonant.
      Your response MUST be a valid JSON array of objects. Each object must have ONLY the keys "concept" (string), "elements" (array of strings), and "emotion" (string).

      **EXAMPLE RESPONSE FORMAT:**
      [
        {
          "concept": "Creator looking shocked at a tiny phone",
          "elements": ["Shocked face", "Tiny smartphone", "Explosion graphic"],
          "emotion": "Surprise"
        }
      ]
    `;
    const result = await model.generateContent(prompt);
    const thumbnails: ThumbnailIdea[] = safeParseJSON(result.response.text()) as any;
    return { data: thumbnails };
  } catch (error) {
    console.error("Error generating thumbnails:", error);
    return { error: "Failed to generate thumbnail ideas." };
  }
}

export async function generateShortsScript(
  ideaTitle: string,
  mainScript: string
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
  try {
    const model = genAI.getGenerativeModel({ model: process.env.AI_MODEL || "gemini-2.5-flash" });
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a scriptwriter for viral short-form videos (Reels/Shorts).
      
      **LONG-FORM SCRIPT OUTLINE TO ADAPT:**
      ---
      Title: "${ideaTitle}"
      ${mainScript}
      **LANGUAGE AND STYLE INSTRUCTIONS:**
  ${buildLanguageInstructions(profile)}
      ---
      
      **TASK:**
      Create a script for a 45-60 second vertical video based on the long-form topic above.
      The script must be fast-paced and optimized for high retention. It should include:
      1. An extremely strong hook in the first 3 seconds.
      2. A quick, punchy breakdown of the main point.
      3. Suggestions for on-screen text callouts to emphasize key phrases.
      4. A clear call to action to watch the full video.
      
      Format this as a scene-by-scene script using Markdown.
    `;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("Error generating intelligent Shorts script:", error);
    return { error: "Failed to generate Shorts/Reels script." };
  }
}

export async function reiterateShortsScript(
  currentShortsScript: string,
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
  try {
    const model = genAI.getGenerativeModel({ model: process.env.AI_MODEL || "gemini-2.5-flash" });
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are an expert short-form video script editor...
      **EXISTING SHORTS/REELS SCRIPT:**
      ---
      ${currentShortsScript}
      ---
      **TASK:**
      Refine the script above based on the creator's following instruction: "${advisePrompt}".
      Rewrite the entire Shorts/Reels script...
    `; // Abridged
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("Error reiterating Shorts script:", error);
    return { error: "Failed to reiterate the Shorts script." };
  }
}

