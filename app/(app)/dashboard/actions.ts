"use server";

import { createClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { redirect } from "next/navigation";

// Type definition for a content idea
type Idea = {
  title: string;
  description: string;
};

/**
 * Generates initial content ideas based on a topic and the user's profile.
 */
export async function generateContentIdeas(
  topic: string
): Promise<{ data?: Idea[]; error?: string }> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in to generate ideas." };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) {
    return { error: "Your profile could not be found. Please try re-onboarding." };
  }

  console.log(`[Server Action] Generating ideas for user ${user.id} on topic: "${topic}"`);

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are an expert YouTube strategist. A creator needs your help. Here is their detailed channel profile:
      - Niche: ${profile.inferred_niche}
      - Core Content Pillars: ${profile.content_pillars.join(', ')}
      - Tone of Voice: ${profile.tone_of_voice}
      - Target Audience: ${profile.inferred_audience}

      **TASK:**
      The creator wants to make a video about the topic: "${topic}".
      Based on their specific channel profile, generate an array of 3 distinct video ideas.
      Your response MUST be a valid JSON array of objects, where each object has ONLY the keys "title" and "description".
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const ideas: Idea[] = JSON.parse(responseText);
    
    return { data: ideas };

  } catch (error) {
    console.error("[Server Action] An error occurred during idea generation:", error);
    return { error: "Failed to generate ideas. The AI may be busy. Please try again in a moment." };
  }
}

/**
 * Generates a script outline for a given idea, personalized to the user's profile.
 */
export async function generateScriptOutline(
  idea: Idea
): Promise<{ data?: string; error?: string }> {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in to generate outlines." };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) {
    return { error: "Your profile could not be found." };
  }

  console.log(`[Server Action] Generating script outline for: "${idea.title}"`);

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are an expert YouTube scriptwriter. A creator needs a script outline. Here is their detailed channel profile:
      - Niche: ${profile.inferred_niche}
      - Tone of Voice: ${profile.tone_of_voice}
      - Target Audience: ${profile.inferred_audience}

      **TASK:**
      The creator wants to make a video with the following title and description:
      - Title: "${idea.title}"
      - Description: "${idea.description}"

      Based on their specific channel profile, generate a structured script outline for a 5-7 minute video. The outline should include:
      1. A strong opening hook (first 15 seconds).
      2. Three main talking points with suggested visuals or B-roll for each.
      3. A concise conclusion summarizing the key takeaways.
      4. A clear call to action relevant to their niche.
      
      Format the output using Markdown.
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    
    return { data: responseText };

  } catch (error) {
    console.error("[Server Action] An error occurred during outline generation:", error);
    return { error: "Failed to generate the script outline. Please try again." };
  }
}

/**
 * Saves a piece of generated content to the database.
 */
export async function saveContent(
  idea: Idea,
  content: string
): Promise<{ data?: { id: string }; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "You must be logged in to save content." }; }

  const { data, error } = await supabase
    .from('generated_content')
    .insert({
      user_id: user.id,
      source_idea_title: idea.title,
      content: content,
    })
    .select('id')
    .single();

  if (error) {
    console.error("Error saving content:", error);
    return { error: "Could not save your content." };
  }
  
  return { data: { id: data.id } };
}

/**
 * Takes existing content and a user's prompt to refine it with the AI.
 */
export async function reiterateContent(
  currentContent: string,
  advisePrompt: string
): Promise<{ data?: string; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "You must be logged in." }; }
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) { return { error: "Your profile could not be found." }; }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  try {
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are an expert YouTube script editor. A creator needs you to refine an existing script outline based on their feedback.
      Their channel profile is:
      - Niche: ${profile.inferred_niche}
      - Tone of Voice: ${profile.tone_of_voice}
      - Target Audience: ${profile.inferred_audience}

      **EXISTING SCRIPT OUTLINE:**
      ---
      ${currentContent}
      ---

      **TASK:**
      Refine the script outline above based on the creator's following instruction: "${advisePrompt}".
      Rewrite the entire script outline, incorporating the feedback. The output should be the complete, improved outline, formatted in Markdown.
    `;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("Error reiterating content:", error);
    return { error: "Failed to reiterate the content." };
  }
}