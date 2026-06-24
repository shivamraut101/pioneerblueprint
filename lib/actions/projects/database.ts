"use server";

import { safeParseJSON } from "@/lib/utils/jsonParser";

import {
  buildLanguageInstructions,
  nearestActiveGoalId,
  toProfileContext,
  buildFounderPromptContext,
} from "@/lib/promptContext";
import {
  getFounderModel,
  logContentPiece,
  updateContentPieceResults,
} from "@/lib/actions/founder/model";
import { createClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { revalidatePath } from "next/cache";
import { Idea, ThumbnailIdea, SEOPack, RepurposedContent, SocialPosts, Slate } from "../types";

// Internal: the founder core + goals used to ground generator prompts.
async function founderForPrompt() {
  const { data: model } = await getFounderModel();
  return { core: model?.core ?? null, goals: model?.goals ?? [] };
}

// --- "MY CONTENT" WORKSPACE SAVE ACTIONS (write content_pieces.results jsonb) ---

export async function updateSavedContent(
  contentId: string,
  newContent: string
) {
  const { error } = await updateContentPieceResults(contentId, {
    script: newContent,
  });
  if (error) return { error };
  return { success: true };
}

export async function saveShortsScript(
  contentId: string,
  shortsScript: string
) {
  const { error } = await updateContentPieceResults(contentId, {
    shorts_script: shortsScript,
  });
  if (error) return { error };
  return { success: true };
}

/**
 * Generates a detailed target audience persona for a specific video idea.
 */
export async function defineTargetAudience(
  ideaTitle: string,
  scriptContent: string
): Promise<{ data?: string; error?: string }> {
  const { core, goals } = await founderForPrompt();
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
    });
    const prompt = `${buildFounderPromptContext(core, goals)}

**TASK:**
You are a world-class marketing strategist. Define the ideal viewer for this specific video, aligned with the founder's funnel above.

**VIDEO DETAILS:**
---
- Title: "${ideaTitle}"
- Script Outline/Description: "${scriptContent}"
---

The persona MUST include:
1. **Likely Job Title or Role** (e.g., 'D2C Marketing Manager', 'Early-Stage Startup Founder').
2. **Key Professional Challenges** this video helps solve.
3. **Learning Goals** they want from this video.
4. **Primary Social Platforms** where they consume professional content.

Format the output as a structured persona profile using Markdown.`;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("[defineTargetAudience]", error);
    return { error: "Failed to define the target audience." };
  }
}

/**
 * Saves or updates an Audience Persona for a piece of content.
 */
export async function saveAudiencePersona(contentId: string, persona: string) {
  const { error } = await updateContentPieceResults(contentId, {
    audience_persona: persona,
  });
  if (error) return { error };
  return { success: true };
}

/**
 * Refines an existing Audience Persona based on user feedback.
 */
export async function reiterateAudiencePersona(
  currentPersona: string,
  advisePrompt: string
): Promise<{ data?: string; error?: string }> {
  const { core, goals } = await founderForPrompt();
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
    });
    const prompt = `${buildFounderPromptContext(core, goals)}

**LANGUAGE AND STYLE INSTRUCTIONS:**
${buildLanguageInstructions(toProfileContext(core))}

**EXISTING AUDIENCE PERSONA:**
---
${currentPersona}
---

**TASK:**
Refine the persona above based on the founder's instruction: "${advisePrompt}".
Rewrite the entire persona, incorporating the feedback. Output the complete, improved persona in Markdown.`;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("[reiterateAudiencePersona]", error);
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
  const { core, goals } = await founderForPrompt();
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `${buildFounderPromptContext(core, goals)}

**TASK:**
You are a world-class YouTube SEO expert and copywriter.

**VIDEO DETAILS:**
---
- Working Title: "${ideaTitle}"
- Script Outline: "${scriptContent}"
---

Generate a complete SEO package to maximize discoverability and clicks.
Your response MUST be a valid JSON object with ONLY these keys:
1. "suggested_titles": array of 3-5 high-CTR, keyword-rich title variations.
2. "seo_description": a 2-3 paragraph YouTube description optimized with keywords from the script.
3. "keywords": array of 10-15 relevant long-tail keywords and search terms.
4. "hashtags": array of 5-7 relevant hashtags for YouTube.`;
    const result = await model.generateContent(prompt);
    const seoPack: SEOPack = safeParseJSON(result.response.text()) as any;
    return { data: seoPack };
  } catch (error) {
    console.error("[optimizeSEO]", error);
    return { error: "Failed to generate the SEO pack." };
  }
}

/**
 * Saves or updates an SEO Pack for a piece of content.
 */
export async function saveSEOPack(contentId: string, seoPack: SEOPack) {
  const { error } = await updateContentPieceResults(contentId, {
    seo_pack: seoPack,
  });
  if (error) return { error };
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
  const { core, goals } = await founderForPrompt();
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `${buildFounderPromptContext(core, goals)}

**TASK:**
You are an expert YouTube SEO strategist refining an existing SEO package.

**VIDEO DETAILS:**
---
- Working Title: "${ideaTitle}"
- Script Outline: "${scriptContent}"
---

**EXISTING SEO PACKAGE:**
---
${JSON.stringify(currentSEOPack, null, 2)}
---

Refine it based on the founder's instruction: "${advisePrompt}".
Output a new, complete JSON object with the exact same structure ("suggested_titles", "seo_description", "keywords", "hashtags").`;
    const result = await model.generateContent(prompt);
    const newSEOPack: SEOPack = safeParseJSON(result.response.text()) as any;
    return { data: newSEOPack };
  } catch (error) {
    console.error("[reiterateSEOPack]", error);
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
  const { core, goals } = await founderForPrompt();
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `${buildFounderPromptContext(core, goals)}

**TASK:**
You are a world-class content repurposing expert. Adapt this video script into text content for a professional, tech-savvy audience that feeds the funnel above.

**VIDEO SCRIPT TO REPURPOSE:**
---
- Title: "${ideaTitle}"
- Script Outline: "${scriptContent}"
---

Your response MUST be a valid JSON object with ONLY these keys:
1. "linkedin_article": a concise, professional LinkedIn article draft (3-4 paragraphs) with a strong headline, clear takeaways, and an engagement question.
2. "twitter_thread": a 5-tweet X thread breaking the key points into bite-sized nuggets, starting with a strong hook, in (1/5, 2/5, ...) format with 3-4 hashtags at the end.`;
    const result = await model.generateContent(prompt);
    const repurposed: RepurposedContent = safeParseJSON(result.response.text()) as any;
    return { data: repurposed };
  } catch (error) {
    console.error("[repurposeForText]", error);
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
  const { error } = await updateContentPieceResults(contentId, {
    repurposed_content: repurposedContent,
  });
  if (error) return { error };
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
  const { core, goals } = await founderForPrompt();
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `${buildFounderPromptContext(core, goals)}

**VIDEO TITLE:** "${ideaTitle}"

**EXISTING REPURPOSED CONTENT:**
---
${JSON.stringify(currentContent, null, 2)}
---

**TASK:**
Refine the text content above based on the founder's instruction: "${advisePrompt}".
Output a new, complete JSON object with the exact same structure ("linkedin_article", "twitter_thread").`;
    const result = await model.generateContent(prompt);
    const newContent: RepurposedContent = safeParseJSON(result.response.text()) as any;
    return { data: newContent };
  } catch (error) {
    console.error("[reiterateRepurposedContent]", error);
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
  const { core, goals } = await founderForPrompt();
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `${buildFounderPromptContext(core, goals)}

**LANGUAGE AND STYLE INSTRUCTIONS:**
${buildLanguageInstructions(toProfileContext(core))}

**TASK:**
You are a savvy social media manager. Create posts that generate curiosity and drive clicks to the full video, feeding the funnel above.

**VIDEO DETAILS:**
---
- Title: "${ideaTitle}"
- Synopsis: "${scriptContent.substring(0, 400)}..."
---

Your response MUST be a valid JSON object with ONLY these keys:
1. "linkedin_post": a professional, insightful LinkedIn post ending with an engagement question and a CTA to watch the video.
2. "twitter_post": a short, punchy X post with a strong hook and 3-4 hashtags.`;
    const result = await model.generateContent(prompt);
    const posts: SocialPosts = safeParseJSON(result.response.text()) as any;
    return { data: posts };
  } catch (error) {
    console.error("[draftSocialPosts]", error);
    return { error: "Failed to draft social posts." };
  }
}

/**
 * Saves or updates social posts for a project.
 */
export async function saveSocialPosts(contentId: string, posts: SocialPosts) {
  const { error } = await updateContentPieceResults(contentId, {
    social_posts: posts,
  });
  if (error) return { error };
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
  const { core, goals } = await founderForPrompt();
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `${buildFounderPromptContext(core, goals)}

**LANGUAGE AND STYLE INSTRUCTIONS:**
${buildLanguageInstructions(toProfileContext(core))}

**VIDEO TITLE:** "${ideaTitle}"

**EXISTING SOCIAL POSTS:**
---
${JSON.stringify(currentPosts, null, 2)}
---

**TASK:**
Refine the social posts above based on the founder's instruction: "${advisePrompt}".
Output a new, complete JSON object with the exact same structure ("linkedin_post", "twitter_post").`;
    const result = await model.generateContent(prompt);
    const newPosts: SocialPosts = safeParseJSON(result.response.text()) as any;
    return { data: newPosts };
  } catch (error) {
    console.error("[reiterateSocialPosts]", error);
    return { error: "Failed to reiterate the social posts." };
  }
}

/**
 * Drafts a sponsorship pitch email for a video idea, now with script context.
 */
export async function draftPitchEmail(
  ideaTitle: string,
  scriptContent: string
): Promise<{ data?: string; error?: string }> {
  const { core, goals } = await founderForPrompt();
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const username = core.context?.content_profile?.username ?? "the founder";
  const audience = core.context?.content_profile?.audience ?? "their audience";

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
    });
    const prompt = `${buildFounderPromptContext(core, goals)}

**TASK:**
You are a professional business development manager. Draft a concise, professional, compelling sponsorship pitch email.

**VIDEO DETAILS:**
---
- Planned Video Title: "${ideaTitle}"
- Script Synopsis: "${scriptContent.substring(0, 500)}..."
---

Implicitly identify the target brand from the video, and address the email to a "Marketing Manager" there. The email MUST:
1. Introduce the founder (@${username}) and their channel's focus.
2. Excitingly mention the upcoming video ("${ideaTitle}").
3. Use specific details from the script synopsis to make the pitch highly relevant.
4. State a clear value proposition (e.g., reaching an engaged audience of [${audience}]).
5. Propose a simple collaboration (e.g., a 30-second mid-roll integration).
6. Include a call to action to discuss a partnership.
7. Keep the tone confident, collaborative, and professional.

Output the complete email text, including a subject line, formatted with Markdown.`;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("[draftPitchEmail]", error);
    return { error: "Failed to draft pitch email." };
  }
}

/**
 * Saves or updates a pitch email for a project.
 */
export async function savePitchEmail(contentId: string, email: string) {
  const { error } = await updateContentPieceResults(contentId, {
    pitch_email: email,
  });
  if (error) return { error };
  return { success: true };
}

/**
 * Refines an existing pitch email based on user feedback.
 */
export async function reiteratePitchEmail(
  currentEmail: string,
  advisePrompt: string
): Promise<{ data?: string; error?: string }> {
  const { core, goals } = await founderForPrompt();
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
    });
    const prompt = `${buildFounderPromptContext(core, goals)}

**EXISTING PITCH EMAIL:**
---
${currentEmail}
---

**TASK:**
Refine the email above based on the founder's instruction: "${advisePrompt}".
Rewrite the entire email to be more professional and persuasive. Output the complete, improved email text.`;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("[reiteratePitchEmail]", error);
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
  const { error } = await updateContentPieceResults(contentId, {
    thumbnail_ideas: ideas,
  });
  if (error) return { error };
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
  const { core, goals } = await founderForPrompt();
  if (!core) {
    return { error: "Set up your founder profile first (finish onboarding)." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({
      model: process.env.AI_MODEL || "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });
    const prompt = `${buildFounderPromptContext(core, goals)}

**VIDEO TITLE:** "${ideaTitle}"

**EXISTING THUMBNAIL IDEAS:**
---
${JSON.stringify(currentIdeas, null, 2)}
---

**TASK:**
You are a world-class YouTube visual strategist. Refine these thumbnail concepts based on the founder's instruction: "${advisePrompt}".
Rewrite the entire set of 3 concepts to be even higher-CTR. Output a new, complete JSON array of objects with the exact same structure ("concept", "elements", "emotion").`;
    const result = await model.generateContent(prompt);
    const newIdeas: ThumbnailIdea[] = safeParseJSON(result.response.text()) as any;
    return { data: newIdeas };
  } catch (error) {
    console.error("[reiterateThumbnailIdeas]", error);
    return { error: "Failed to reiterate the thumbnail ideas." };
  }
}
/**
 * Creates a content_pieces row from an idea, tied to its funnel objective.
 * Phase 2: writes the You-model's funnel ledger, not the dead generated_content.
 */
export async function createContentFromIdea(
  idea: Idea
): Promise<{ data?: { newContentId: string }; error?: string }> {
  let goalId = idea.goal_id ?? null;
  if (!goalId) {
    const { data: model } = await getFounderModel();
    goalId = model ? nearestActiveGoalId(model.goals) : null;
  }

  const { data, error } = await logContentPiece({
    title: idea.title,
    status: "idea",
    bar: idea.bar ?? null,
    funnel_objective: idea.funnel_objective ?? null,
    pillar: idea.pillar ?? null,
    goal_id: goalId,
    metadata: idea.description
      ? { description: idea.description, source: "content-lab" }
      : { source: "content-lab" },
  });

  if (error || !data) {
    return { error: error || "Could not create a content piece from this idea." };
  }

  revalidatePath('/my-content');
  revalidatePath('/founder');

  return { data: { newContentId: data.id } };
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

    const slate: Slate = safeParseJSON(result.response.text()) as any;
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
