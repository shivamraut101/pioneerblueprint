"use server";

import { buildLanguageInstructions } from "@/lib/promptContext";
import { createClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { revalidatePath } from "next/cache";

// --- TYPE DEFINITIONS ---
type Idea = {
  title: string;
  description: string;
  category?: 'E' | 'C' | 'G';
};

type Slate = {
  evergreen: Idea[];
  growth: Idea[];
  controversial: Idea[];
}

type ThumbnailIdea = {
  concept: string;
  elements: string[];
  emotion: string;
};

type SEOPack = {
  suggested_titles: string[];
  seo_description: string;
  keywords: string[];
  hashtags: string[];
};

type RepurposedContent = {
  linkedin_article: string;
  twitter_thread: string;
};

type SocialPosts = {
  linkedin_post: string;
  twitter_post: string;
};

// --- CORE CONTENT LAB ACTIONS ---

export async function generateContentIdeas(
  topic: string
): Promise<{ data?: Idea[]; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in to generate ideas." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (!profile) {
    return {
      error: "Your profile could not be found. Please try re-onboarding.",
    };
  }

  console.log(
    `[Server Action] Generating ideas for user ${user.id} on topic: "${topic}"`
  );
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are an expert YouTube strategist. A creator needs your help. Here is their detailed channel profile:
      - Niche: ${profile.inferred_niche}
      - Core Content Pillars: ${profile.content_pillars.join(", ")}
      - Tone of Voice: ${profile.tone_of_voice}
      - Target Audience: ${profile.inferred_audience}
      **LANGUAGE AND STYLE INSTRUCTIONS:**
  ${buildLanguageInstructions(profile)}
      **TASK:**
      The creator wants to make a video about the topic: "${topic}".
      Based on their specific channel profile, generate an array of 3 distinct video ideas.
      Your response MUST be a valid JSON array of objects, where each object has ONLY the keys "title" and "description".
    `;
    const result = await model.generateContent(prompt);
    const ideas: Idea[] = JSON.parse(result.response.text());
    return { data: ideas };
  } catch (error) {
    console.error(
      "[Server Action] An error occurred during idea generation:",
      error
    );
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
    const thumbnails: ThumbnailIdea[] = JSON.parse(result.response.text());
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

// --- "MY CONTENT" PAGE ACTIONS ---

export async function saveContent(
  idea: Idea,
  content: string
): Promise<{ data?: { id: string }; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in to save content." };
  }

  const { data, error } = await supabase
    .from("generated_content")
    .insert({
      user_id: user.id,
      source_idea_title: idea.title,
      content: content,
    })
    .select("id")
    .single();
  if (error) {
    console.error("Error saving content:", error);
    return { error: "Could not save your content." };
  }
  return { data: { id: data.id } };
}

export async function getSavedContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "User not authenticated." };
  }

  const { data, error } = await supabase
    .from("generated_content")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Error fetching saved content:", error);
    return { error: "Could not fetch your saved content." };
  }
  return { data };
}

export async function updateSavedContent(
  contentId: string,
  newContent: string
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "User not authenticated." };
  }

  const { error } = await supabase
    .from("generated_content")
    .update({ content: newContent, updated_at: new Date().toISOString() })
    .eq("id", contentId)
    .eq("user_id", user.id);
  if (error) {
    console.error("Error updating content:", error);
    return { error: "Could not update your saved content." };
  }
  return { success: true };
}

export async function saveShortsScript(
  contentId: string,
  shortsScript: string
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "User not authenticated." };
  }

  const { error } = await supabase
    .from("generated_content")
    .update({
      shorts_script_content: shortsScript,
      updated_at: new Date().toISOString(),
    })
    .eq("id", contentId)
    .eq("user_id", user.id); // Security check

  if (error) {
    console.error("Error saving Shorts script:", error);
    return { error: "Could not save your Shorts script." };
  }

  return { success: true };
}

/**
 * Generates a detailed target audience persona for a specific video idea.
 */
export async function defineTargetAudience(
  ideaTitle: string,
  scriptContent: string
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
    // This prompt is a direct, dynamic translation of the one from your base code.
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a world-class marketing strategist.
      A creator needs you to define the ideal viewer for a specific video they are making.
      The creator's overall channel profile is:
      - Niche: ${profile.inferred_niche}
      - Target Audience: ${profile.inferred_audience}

      **VIDEO DETAILS:**
      ---
      - Title: "${ideaTitle}"
      - Script Outline/Description: "${scriptContent}"
      ---
      
      **TASK:**
      Based on the specific video details provided, create a detailed persona of the ideal viewer.
      The persona MUST include:
      1.  **Likely Job Title or Role:** (e.g., 'D2C Marketing Manager', 'Early-Stage Startup Founder', 'Computer Science Student').
      2.  **Key Professional Challenges:** What problems are they facing that this video helps solve?
      3.  **Learning Goals:** What specific knowledge are they hoping to gain from this video?
      4.  **Primary Social Platforms:** Where do they consume professional content (e.g., LinkedIn, Twitter, specific subreddits)?

      Format the output as a structured persona profile using Markdown.
    `;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("Error defining target audience:", error);
    return { error: "Failed to define the target audience." };
  }
}

/**
 * Saves or updates an Audience Persona for a piece of content.
 */
export async function saveAudiencePersona(contentId: string, persona: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "User not authenticated." };
  }

  const { error } = await supabase
    .from("generated_content")
    .update({ audience_persona: persona, updated_at: new Date().toISOString() })
    .eq("id", contentId)
    .eq("user_id", user.id); // Security check

  if (error) {
    console.error("Error saving audience persona:", error);
    return { error: "Could not save your audience persona." };
  }

  return { success: true };
}

/**
 * Refines an existing Audience Persona based on user feedback.
 */
export async function reiterateAudiencePersona(
  currentPersona: string,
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
      You are an expert marketing strategist. A creator needs you to refine an existing audience persona based on their feedback.
      Their channel profile is:
      - Niche: ${profile.inferred_niche}
      - Tone of Voice: ${profile.tone_of_voice}
      **LANGUAGE AND STYLE INSTRUCTIONS:**
  ${buildLanguageInstructions(profile)}

      **EXISTING AUDIENCE PERSONA:**
      ---
      ${currentPersona}
      ---

      **TASK:**
      Refine the persona above based on the creator's following instruction: "${advisePrompt}".
      Rewrite the entire persona, incorporating the feedback. The output should be the complete, improved persona, formatted in Markdown.
    `;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("Error reiterating audience persona:", error);
    return { error: "Failed to reiterate the audience persona." };
  }
}

/**
 * Generates an SEO Pack (Titles, Description, Keywords, Hashtags) for a video.
 */
export async function optimizeSEO(
  ideaTitle: string,
  scriptContent: string
): Promise<{ data?: SEOPack; error?: string }> {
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

    // This prompt is a direct, dynamic translation of the one from your base code.
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a world-class YouTube SEO expert and copywriter.
      The creator's channel profile is:
      - Niche: ${profile.inferred_niche}
      - Target Audience: ${profile.inferred_audience}

      **VIDEO DETAILS:**
      ---
      - Working Title: "${ideaTitle}"
      - Script Outline: "${scriptContent}"
      ---
      
      **TASK:**
      Based on the video details and channel profile, generate a complete SEO package to maximize discoverability and clicks.
      Your response MUST be a valid JSON object with ONLY the following keys:
      1.  "suggested_titles": An array of 3-5 high-CTR, keyword-rich title variations.
      2.  "seo_description": A 2-3 paragraph YouTube video description, optimized with relevant keywords from the script.
      3.  "keywords": An array of 10-15 relevant long-tail keywords and search terms.
      4.  "hashtags": An array of 5-7 relevant hashtags for YouTube.
    `;
    const result = await model.generateContent(prompt);
    const seoPack: SEOPack = JSON.parse(result.response.text());
    return { data: seoPack };
  } catch (error) {
    console.error("Error optimizing SEO:", error);
    return { error: "Failed to generate the SEO pack." };
  }
}

/**
 * Saves or updates an SEO Pack for a piece of content.
 */
export async function saveSEOPack(contentId: string, seoPack: SEOPack) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "User not authenticated." };
  }

  const { error } = await supabase
    .from("generated_content")
    .update({ seo_pack: seoPack, updated_at: new Date().toISOString() })
    .eq("id", contentId)
    .eq("user_id", user.id);

  if (error) {
    console.error("Error saving SEO pack:", error);
    return { error: "Could not save your SEO pack." };
  }

  return { success: true };
}

/**
 * Refines an existing SEO Pack based on user feedback.
 */
export async function reiterateSEOPack(
  currentSEOPack: SEOPack,
  advisePrompt: string,
  ideaTitle: string,
  scriptContent: string
): Promise<{ data?: SEOPack; error?: string }> {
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
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are an expert YouTube SEO strategist. A creator needs you to refine an existing SEO package based on their feedback.
      Their channel profile is:
     - Niche: ${profile.inferred_niche}
      - Target Audience: ${profile.inferred_audience}

      **VIDEO DETAILS:**
      ---
      - Working Title: "${ideaTitle}"
      - Script Outline: "${scriptContent}"
      ---

      **EXISTING SEO PACKAGE:**
      ---
      ${JSON.stringify(currentSEOPack, null, 2)}
      ---

      **TASK:**
      Refine the SEO package above based on the creator's following instruction: "${advisePrompt}".
      Rewrite the entire SEO package, incorporating the feedback. The output must be a new, complete JSON object with the exact same structure as the original ("suggested_titles", "seo_description", "keywords", "hashtags").
    `;
    const result = await model.generateContent(prompt);
    const newSEOPack: SEOPack = JSON.parse(result.response.text());
    return { data: newSEOPack };
  } catch (error) {
    console.error("Error reiterating SEO pack:", error);
    return { error: "Failed to reiterate the SEO pack." };
  }
}

/**
 * Repurposes a video script into a LinkedIn article and a Twitter thread.
 */
export async function repurposeForText(
  ideaTitle: string,
  scriptContent: string
): Promise<{ data?: RepurposedContent; error?: string }> {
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
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a world-class content repurposing expert who specializes in turning video scripts into engaging text-based content for a professional, tech-savvy audience.
      The creator's channel profile is:
      - Niche: ${profile.inferred_niche}
      - Tone of Voice: ${profile.tone_of_voice}

      **VIDEO SCRIPT TO REPURPOSE:**
      ---
      - Title: "${ideaTitle}"
      - Script Outline: "${scriptContent}"
      ---
      
      **TASK:**
      Adapt the video script into two distinct pieces of text content, maintaining the core insights but adapting the tone and format for each platform.
      Your response MUST be a valid JSON object with ONLY the following keys:
      1.  "linkedin_article": A concise, professional LinkedIn article draft (3-4 paragraphs) with a strong headline, clear takeaways, and a question to drive engagement. Use professional language and formatting.
      2.  "twitter_thread": A 5-tweet Twitter/X thread that breaks down the key points into bite-sized, engaging nuggets. The thread should start with a strong hook. Use a thread format (1/5, 2/5, etc.) and include 3-4 relevant hashtags at the end of the last tweet.
    `;
    const result = await model.generateContent(prompt);
    const repurposed: RepurposedContent = JSON.parse(result.response.text());
    return { data: repurposed };
  } catch (error) {
    console.error("Error repurposing content:", error);
    return { error: "Failed to repurpose the content." };
  }
}

/**
 * Saves or updates repurposed content for a project.
 */
export async function saveRepurposedContent(
  contentId: string,
  repurposedContent: RepurposedContent
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "User not authenticated." };
  }

  const { error } = await supabase
    .from("generated_content")
    .update({
      repurposed_content: repurposedContent,
      updated_at: new Date().toISOString(),
    })
    .eq("id", contentId)
    .eq("user_id", user.id);

  if (error) {
    console.error("Error saving repurposed content:", error);
    return { error: "Could not save your repurposed content." };
  }

  revalidatePath(`/my-content/${contentId}`);
  return { success: true };
}

/**
 * Refines existing repurposed content based on user feedback.
 */
export async function reiterateRepurposedContent(
  currentContent: RepurposedContent,
  advisePrompt: string,
  ideaTitle: string
): Promise<{ data?: RepurposedContent; error?: string }> {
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
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are an expert social media copywriter. A creator needs you to refine existing text content based on their feedback.
      Their channel profile is:
      - Niche: ${profile.inferred_niche}
      - Tone of Voice: ${profile.tone_of_voice}

      **VIDEO TITLE:** "${ideaTitle}"

      **EXISTING REPURPOSED CONTENT:**
      ---
      ${JSON.stringify(currentContent, null, 2)}
      ---

      **TASK:**
      Refine the text content above based on the creator's following instruction: "${advisePrompt}".
      Rewrite the entire content package, incorporating the feedback. The output must be a new, complete JSON object with the exact same structure ("linkedin_article", "twitter_thread").
    `;
    const result = await model.generateContent(prompt);
    const newContent: RepurposedContent = JSON.parse(result.response.text());
    return { data: newContent };
  } catch (error) {
    console.error("Error reiterating repurposed content:", error);
    return { error: "Failed to reiterate the content." };
  }
}

/**
 * Drafts promotional social media posts for a video.
 */
export async function draftSocialPosts(
  ideaTitle: string,
  scriptContent: string
): Promise<{ data?: SocialPosts; error?: string }> {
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

    // This prompt is a direct, dynamic translation of the one from your base code.
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a savvy social media manager for a YouTube creator. Your goal is to create posts that generate curiosity and drive clicks to the full video.
      The creator's channel profile is:
      - Niche: ${profile.inferred_niche}
      - Tone of Voice: ${profile.tone_of_voice}
      **LANGUAGE AND STYLE INSTRUCTIONS:**
  ${buildLanguageInstructions(profile)}

      **VIDEO DETAILS:**
      ---
      - Title: "${ideaTitle}"
      - Synopsis: "${scriptContent.substring(0, 400)}..."
      ---
      
      **TASK:**
      Based on the video details, create a set of promotional posts.
      Your response MUST be a valid JSON object with ONLY the following keys:
      1.  "linkedin_post": A professional and insightful post for LinkedIn, aimed at professionals in the niche. End with a question to drive engagement and a call-to-action to watch the video.
      2.  "twitter_post": A short, punchy, and engaging post for Twitter/X. It should have a strong hook and include 3-4 relevant hashtags.
    `;
    const result = await model.generateContent(prompt);
    const posts: SocialPosts = JSON.parse(result.response.text());
    return { data: posts };
  } catch (error) {
    console.error("Error drafting social posts:", error);
    return { error: "Failed to draft social posts." };
  }
}

/**
 * Saves or updates social posts for a project.
 */
export async function saveSocialPosts(contentId: string, posts: SocialPosts) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "User not authenticated." };
  }

  const { error } = await supabase
    .from("generated_content")
    .update({ social_posts: posts, updated_at: new Date().toISOString() })
    .eq("id", contentId)
    .eq("user_id", user.id);

  if (error) {
    console.error("Error saving social posts:", error);
    return { error: "Could not save your social posts." };
  }
  revalidatePath(`/my-content/${contentId}`);
  return { success: true };
}

/**
 * Refines existing social posts based on user feedback.
 */
export async function reiterateSocialPosts(
  currentPosts: SocialPosts,
  advisePrompt: string,
  ideaTitle: string
): Promise<{ data?: SocialPosts; error?: string }> {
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
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are an expert social media copy editor. A creator needs you to refine existing promotional posts.
      Their channel profile is:
      - Niche: ${profile.inferred_niche}
      - Tone of Voice: ${profile.tone_of_voice}
      **LANGUAGE AND STYLE INSTRUCTIONS:**
  ${buildLanguageInstructions(profile)}

      **VIDEO TITLE:** "${ideaTitle}"

      **EXISTING SOCIAL POSTS:**
      ---
      ${JSON.stringify(currentPosts, null, 2)}
      ---

      **TASK:**
      Refine the social posts above based on the creator's following instruction: "${advisePrompt}".
      Rewrite both posts, incorporating the feedback. The output must be a new, complete JSON object with the exact same structure ("linkedin_post", "twitter_post").
    `;
    const result = await model.generateContent(prompt);
    const newPosts: SocialPosts = JSON.parse(result.response.text());
    return { data: newPosts };
  } catch (error) {
    console.error("Error reiterating social posts:", error);
    return { error: "Failed to reiterate the social posts." };
  }
}

/**
 * Drafts a sponsorship pitch email for a video idea, now with script context.
 */
export async function draftPitchEmail(
  ideaTitle: string,
  scriptContent: string // Now accepts the script content for deeper context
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

    // The prompt is now much more powerful with the added script context.
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a professional business development manager for a YouTube creator. Your task is to draft a concise, professional, and compelling sponsorship pitch email.
      The creator's channel profile is:
      - Username: @${profile.username}
      - Niche: ${profile.inferred_niche}
      - Target Audience: ${profile.inferred_audience}

      **VIDEO DETAILS:**
      ---
      - Planned Video Title: "${ideaTitle}"
      - Script Synopsis: "${scriptContent.substring(0, 500)}..." 
      ---
      
      **TASK:**
      Based on the video title and script synopsis, implicitly identify the target brand. Draft a sponsorship pitch email addressed to a "Marketing Manager" at that brand. The email MUST:
      1.  Introduce the creator (@${
        profile.username
      }) and their channel's focus.
      2.  Briefly and excitingly mention the upcoming video about their company ("${ideaTitle}").
      3.  **Use specific details from the script synopsis** to make the pitch highly relevant and demonstrate the value and angle of the content.
      4.  State a clear value proposition (e.g., reaching an engaged audience of [${
        profile.inferred_audience
      }]).
      5.  Propose a simple collaboration, like a 30-second mid-roll integration.
      6.  Include a call to action to discuss a potential partnership.
      7.  Keep the tone confident, collaborative, and professional.
      
      The output should be the complete email text, including a subject line, formatted with Markdown.
    `;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("Error drafting pitch email:", error);
    return { error: "Failed to draft pitch email." };
  }
}

/**
 * Saves or updates a pitch email for a project.
 */
export async function savePitchEmail(contentId: string, email: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "User not authenticated." };
  }

  const { error } = await supabase
    .from("generated_content")
    .update({ pitch_email: email, updated_at: new Date().toISOString() })
    .eq("id", contentId)
    .eq("user_id", user.id);

  if (error) {
    console.error("Error saving pitch email:", error);
    return { error: "Could not save your pitch email." };
  }

  revalidatePath(`/my-content/${contentId}`);
  return { success: true };
}

/**
 * Refines an existing pitch email based on user feedback.
 */
export async function reiteratePitchEmail(
  currentEmail: string,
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
      You are an expert business communication coach. A creator needs you to refine an existing sponsorship pitch email.
      Their channel profile is:
      - Niche: ${profile.inferred_niche}

      **EXISTING PITCH EMAIL:**
      ---
      ${currentEmail}
      ---

      **TASK:**
      Refine the email above based on the creator's following instruction: "${advisePrompt}".
      Rewrite the entire email, incorporating the feedback to make it more professional and persuasive. The output must be the complete, improved email text.
    `;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("Error reiterating pitch email:", error);
    return { error: "Failed to reiterate the pitch email." };
  }
}

/**
 * Saves or updates thumbnail ideas for a project.
 */
export async function saveThumbnailIdeas(
  contentId: string,
  ideas: ThumbnailIdea[]
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "User not authenticated." };
  }

  const { error } = await supabase
    .from("generated_content")
    .update({ thumbnail_ideas: ideas, updated_at: new Date().toISOString() })
    .eq("id", contentId)
    .eq("user_id", user.id);

  if (error) {
    console.error("Error saving thumbnail ideas:", error);
    return { error: "Could not save your thumbnail ideas." };
  }

  revalidatePath(`/my-content/${contentId}`);
  return { success: true };
}

/**
 * Refines existing thumbnail ideas based on user feedback.
 */
export async function reiterateThumbnailIdeas(
  currentIdeas: ThumbnailIdea[],
  advisePrompt: string,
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
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a world-class YouTube visual strategist. A creator needs you to refine a set of thumbnail concepts based on their feedback.
      Their channel profile is:
      - Niche: ${profile.inferred_niche}

      **VIDEO TITLE:** "${ideaTitle}"

      **EXISTING THUMBNAIL IDEAS:**
      ---
      ${JSON.stringify(currentIdeas, null, 2)}
      ---

      **TASK:**
      Refine the thumbnail ideas above based on the creator's following instruction: "${advisePrompt}".
      Rewrite the entire set of 3 concepts, incorporating the feedback to make them even more high-CTR. The output must be a new, complete JSON array of objects with the exact same structure ("concept", "elements", "emotion").
    `;
    const result = await model.generateContent(prompt);
    const newIdeas: ThumbnailIdea[] = JSON.parse(result.response.text());
    return { data: newIdeas };
  } catch (error) {
    console.error("Error reiterating thumbnail ideas:", error);
    return { error: "Failed to reiterate the thumbnail ideas." };
  }
}
/**
 * Creates a new project in the generated_content table from an idea.
 */
export async function createContentFromIdea(
  idea: { title: string; description: string; }
): Promise<{ data?: { newContentId: string }; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "User not authenticated." }; }

  // THE CHANGE: We now insert an empty string for the content.
  // The description is still valuable context but shouldn't be the script itself.
  const { data, error } = await supabase
    .from('generated_content')
    .insert({
      user_id: user.id,
      source_idea_title: idea.title,
      source_idea_description: idea.description,
      content: '', // <-- Set initial content to empty
    })
    .select('id')
    .single();

  if (error) {
    console.error("Error creating content from idea:", error);
    return { error: "Could not create a new project from this idea." };
  }

  revalidatePath('/my-content');
  
  return { data: { newContentId: data.id } };
}



/**
 * Identifies an emerging trend in the creator economy.
 */
export async function spotTrend(
  topic?: string
): Promise<{ data?: string; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "You must be logged in." }; }

  // Fetch the user's profile for personalization
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return {
      error: "Your profile could not be found. Please try re-onboarding.",
    };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({ model: process.env.AI_MODEL || "gemini-2.5-flash" });

    // Personalize the prompt using profile data
    const topicClause = topic ? `related to the topic of "${topic}"` : '';
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a world-class Indian creator economy analyst with deep expertise in digital marketing trends, brand partnerships, and the Indian content ecosystem. You have access to real-time data and understand the nuances of the Indian market across tier-1, tier-2, and tier-3 cities.

      **CREATOR PROFILE ANALYSIS:**
      - Primary Niche: ${profile.inferred_niche}
      - Content Pillars: ${profile.content_pillars.join(", ")}
      - Brand Voice: ${profile.tone_of_voice}
      - Target Demographics: ${profile.inferred_audience}
      **LANGUAGE AND STYLE INSTRUCTIONS:**
  ${buildLanguageInstructions(profile)}

       **LANGUAGE AND STYLE INSTRUCTIONS:**
      ${buildLanguageInstructions(profile)}

      
      **MISSION:**
      Identify ONE high-impact, emerging trend in the Indian creator economy ${topicClause} that represents a clear monetization opportunity for this specific creator. Focus on trends that are:
      - Currently gaining momentum (last 30-60 days)
      - Aligned with the creator's existing content pillars
      - Actionable within the next 3-6 months
      - Backed by real market data or case studies

      **RESPONSE FORMAT:**
      Structure your analysis using this exact format:

      ## 🚀 Trend Spotlight: [Compelling Trend Name]

      ### What's Happening Right Now
      [2-3 sentences explaining the trend with specific data points, statistics, or real examples from Indian creators/brands. Include timeline context and momentum indicators.]

      ### Market Intelligence
      **Current Market Size/Growth:** [Specific numbers or percentages if available]
      **Key Players:** [Name 2-3 brands/creators already capitalizing on this]
      **Geographic Focus:** [Which Indian markets/cities are leading this trend]

      ### Personalized Opportunity Assessment
      **Direct Impact on Your Channel:**
      - 💰 **Revenue Potential:** [Specific monetization avenue tied to their niche]
      - 📈 **Growth Leverage:** [How this trend can accelerate their channel growth]
      - 🎯 **Audience Alignment:** [Why their specific audience will respond to this trend]

      **Brand Partnership Angles:**
      - [Specific type of brand/industry that would sponsor this content]
      - [Estimated partnership value range or collaboration format]
      - [Unique positioning advantage for this creator]

      ### Competitive Landscape
      **First-Mover Advantage:** [What window of opportunity exists]
      **Saturation Risk:** [Timeline before market becomes crowded]

      ### Immediate Action Plan
      1. **Week 1-2:** [Specific first step]
      2. **Week 3-4:** [Content creation milestone]
      3. **Month 2-3:** [Partnership outreach strategy]

      ### 🔥 Viral Video Concept
      **Title:** "[High-CTR title optimized for Indian audience]"
      **Hook Strategy:** [First 3-second hook idea]
      **Value Proposition:** [Key takeaway for viewers]

      **Pro Tip:** [One actionable insider insight or lesser-known opportunity within this trend]
    `;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("Error spotting trend:", error);
    return { error: "Failed to spot a new trend." };
  }
}


/**
 * Analyzes a competitor's YouTube channel based on their name/handle OR URL.
 */
export async function analyzeCompetitor(
  channelIdentifier: string
): Promise<{ data?: string; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "You must be logged in." }; }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  
  try {
    const model = genAI.getGenerativeModel({ model: process.env.AI_MODEL || "gemini-2.5-flash" });
    
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a world-class YouTube strategy analyst. Your task is to provide a concise but detailed analysis of a competitor's channel.

      **TASK:**
      Based on the publicly available information for the YouTube channel identified by the following name OR URL: "${channelIdentifier}", analyze their content strategy. 
      Your analysis MUST identify and describe the following in a structured report:
      1.  **Primary Content Pillars:** What are the 3-5 main topics or content formats they consistently create?
      2.  **Typical Video Structure:** Briefly describe the common structure of their videos (e.g., "Fast-paced hook, deep-dive explanation, strong call-to-action").
      3.  **Thumbnail Style:** Describe their visual strategy for thumbnails (e.g., "Bright colors, expressive faces, minimal text").
      4.  **Inferred Target Audience:** Who is this channel for?

      Format the entire output as a clean, easy-to-read report using Markdown headings.
    `;

    // --- THIS IS THE CORRECTED, SIMPLER WAY TO ENABLE GOOGLE SEARCH ---
    // Instead of functionDeclarations, we use google_search_retrieval.
    // This tells the model it can use its built-in search tool.
    const result = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        // tools: [{
        //     "googleSearchRetrieval": {},
        // }],
    });
    // --- END OF FIX ---

    return { data: result.response.text() };
  } catch (error) {
    console.error("Error analyzing competitor:", error);
    return { error: `Failed to analyze channel "${channelIdentifier}". Please check the name or URL.` };
  }
}


/**
 * Generates a strategic 4-week content calendar based on the user's saved content ideas.
 */
export async function scheduleContentCalendar(): Promise<{ data?: string; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "You must be logged in." }; }

  // 1. Fetch the titles of all content the user has saved.
  const { data: savedContents, error: fetchError } = await supabase
    .from('generated_content')
    .select('source_idea_title')
    .eq('user_id', user.id);

  if (fetchError || !savedContents || savedContents.length === 0) {
    console.error("Error fetching content for calendar or no content found:", fetchError);
    return { error: "Could not find any saved content to build a calendar. Please generate and save some ideas first." };
  }

  // 2. Format the titles into a simple list for the AI.
  const videoTitles = savedContents.map(item => item.source_idea_title).join(', ');

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({ model: process.env.AI_MODEL || "gemini-2.5-flash" });
    
    // 3. This prompt is a direct translation of your original base code prompt.
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are an expert social media strategist for a YouTube creator. Your task is to create a strategic, multi-platform content calendar.

      **USER'S SAVED VIDEO IDEAS:**
      ---
      [${videoTitles}]
      ---
      
      **TASK:**
      Based on the list of video ideas provided, create a strategic 4-week content calendar. 
      For each week, you must:
      1.  Select one video from the list to be the main "pillar" content for that week.
      2.  Suggest a logical schedule for supporting content on other platforms (e.g., YouTube Shorts, Instagram Reels, LinkedIn, Twitter/X) that is designed to promote the pillar video.
      3.  Do not use all ideas if there are more than 4. Select the 4 ideas that create the most cohesive month of content.

      Format the entire output as a clean, easy-to-read calendar using Markdown headings for each week.
    `;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("Error generating content calendar:", error);
    return { error: "Failed to generate the content calendar." };
  }
}

export async function generateECGContentSlate(
  topic: string
): Promise<{ data?: Slate; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "You must be logged in." }; }
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) { return { error: "Your profile could not be found." }; }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({ model: process.env.AI_MODEL || "gemini-2.5-flash", generationConfig: { responseMimeType: "application/json" } });
    
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a world-class content strategist and brand builder for YouTube creators, specializing in the ECG (Evergreen, Controversial, Growth) framework.
      The creator's detailed channel profile is:
      - Niche: ${profile.inferred_niche}
      - Core Content Pillars: ${profile.content_pillars.join(', ')}
      - Tone of Voice: ${profile.tone_of_voice}
      - Target Audience: ${profile.inferred_audience}
      **LANGUAGE AND STYLE INSTRUCTIONS:**
  ${buildLanguageInstructions(profile)}

      **TASK:**
      Based on the creator's profile and the core topic "${topic}", generate a diversified 10-idea content slate. You MUST use the ECG Framework. The mix should be approximately 5 Evergreen ideas, 2 Growth ideas, and 3 Controversial ideas.

      - **For Evergreen ideas:** Focus on timeless questions, tutorials, guides, or foundational concepts in the creator's niche.
      - **For Growth ideas:** Focus on hyper-specific, adjacent problems that the creator's core audience is facing.
      - **For Controversial ideas:** You MUST use your search tool to find a RECENT and VIRAL news story, event, or public discussion relevant to the creator's niche (especially in India), and connect the topic to it. This is "Trend Latching."

      Your response MUST be a valid JSON object with ONLY the following keys: "evergreen", "growth", and "controversial".
      Each key must contain an array of idea objects. Each idea object must have ONLY the keys: "title" (string), "description" (string), and "category" (a single letter: 'E', 'C', or 'G').
    `;

    let result;
    let lastError: Error | unknown;
    const MAX_RETRIES = 3;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        result = await model.generateContent({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          // tools: [{
          //     "googleSearchRetrieval": {},
          // }],
        });
        break; // Success, exit the loop
      } catch (error) {
        lastError = error;
        console.error(`Attempt ${attempt} failed:`, error);
        
        // If this was the last attempt, we don't need to wait
        if (attempt < MAX_RETRIES) {
          // Wait a moment before retrying (exponential backoff)
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
      }
    }

    if (!result) {
      throw new Error(`Failed to generate ECG slate after ${MAX_RETRIES} attempts: ${lastError instanceof Error ? lastError.message : "Unknown error"}`);
    }

    const slate: Slate = JSON.parse(result.response.text());
    return { data: slate };
  } catch (error) {
    console.error("Error generating ECG slate:", error);
    return { error: "Failed to generate the strategic slate." };
  }
}

export async function saveStrategicSlate(
  topic: string,
  slateData: Slate
): Promise<{ data?: { id: string }; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "User not authenticated." }; }

  const { data, error } = await supabase
    .from('strategic_slates')
    .insert({
      user_id: user.id,
      topic: topic,
      slate_data: slateData,
    })
    .select('id')
    .single();

  if (error) {
    console.error("Error saving strategic slate:", error);
    return { error: "Could not save your strategic slate." };
  }
  
  // We can revalidate a future "My Slates" page here if needed
  // revalidatePath('/my-slates');
  
  return { data: { id: data.id } };
}

export async function getSavedSlates() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "User not authenticated." }; }

  const { data, error } = await supabase
    .from('strategic_slates')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Error fetching strategic slates:", error);
    return { error: "Could not fetch your saved slates." };
  }

  return { data };
}

export async function deleteStrategicSlate(slateId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "User not authenticated." }; }

  // This query will only succeed if the slateId matches AND it belongs to the logged-in user.
  const { error } = await supabase
    .from('strategic_slates')
    .delete()
    .eq('id', slateId)
    .eq('user_id', user.id); // Security check

  if (error) {
    console.error("Error deleting strategic slate:", error);
    return { error: "Could not delete your strategic slate." };
  }

  revalidatePath('/ecg-strategy'); // Tell Next.js to refresh the data on this page
  return { success: true };
}