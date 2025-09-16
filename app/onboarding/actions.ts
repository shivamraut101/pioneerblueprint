"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

type AnalysisResult = {
  inferred_niche: string;
  inferred_audience: string;
  content_pillars: string[];
  tone_of_voice: string;
};

// This function analyzes the channel URL using the Gemini API.
export async function analyzeChannel(
  formData: FormData
): Promise<{ data?: AnalysisResult; error?: string }> {
  const channelUrl = formData.get("channelUrl");

  if (!channelUrl || typeof channelUrl !== "string") {
    return { error: "Channel URL is required." };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const prompt = `
      You are an expert YouTube channel analyst. Your task is to perform a deep analysis of the provided YouTube channel URL.
      Based on the channel's public information (video titles, descriptions, community posts, about page), you must infer the following attributes.
      Your response MUST be a valid JSON object with ONLY the following keys and appropriate string or string array values: "inferred_niche", "inferred_audience", "content_pillars", "tone_of_voice".

      YouTube Channel URL: ${channelUrl}
    `;

    // Implement retry mechanism
    const MAX_RETRIES = 3;
    let lastError;
    
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const analysisResult: AnalysisResult = JSON.parse(responseText);
        return { data: analysisResult };
      } catch (error) {
        console.error(`[Server Action] Attempt ${attempt}/${MAX_RETRIES} failed:`, error);
        lastError = error;
        
        // If this is not the last attempt, wait before retrying
        if (attempt < MAX_RETRIES) {
          // Exponential backoff: 1s, 2s, 4s, etc.
          const delay = attempt * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    // All retries failed
    return { error: `Failed to analyze the channel after ${MAX_RETRIES} attempts: ${lastError instanceof Error ? lastError.message : String(lastError)}. The AI service may be temporarily unavailable.` };
  } catch (error) {
    console.error("[Server Action] An error occurred during AI analysis:", error);
    return { error: "Failed to analyze the channel. Please ensure the URL is correct." };
  }
}

// This function saves the profile data, including the extracted username.
export async function confirmAndSaveProfile(
  analysisData: AnalysisResult,
  channelUrl: string // It now accepts the channelUrl
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in to save a profile." };
  }

  // --- Logic to extract username from URL ---
  let username = null;
  try {
    // Handles URLs like https://www.youtube.com/@VarunMayya
    if (channelUrl.includes('/@')) {
      username = channelUrl.split('/@')[1].split('/')[0];
    }
    // You could add more logic here for other URL formats like /channel/ or /c/
  } catch (e) {
    console.error("Could not parse username from channel URL:", e);
  }
  console.log(`[Server Action] Extracted username: ${username}`);
  // --- End of username logic ---

  const profileData = {
    id: user.id,
    username: username, // Save the newly extracted username
    inferred_niche: analysisData.inferred_niche,
    inferred_audience: analysisData.inferred_audience,
    content_pillars: analysisData.content_pillars,
    tone_of_voice: analysisData.tone_of_voice,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from('profiles')
    .update(profileData)
    .eq('id', user.id);

  if (error) {
    console.error("[Server Action] Error saving profile:", error);
    return { error: "Could not save your profile. Please try again." };
  }

  redirect('/dashboard');
}