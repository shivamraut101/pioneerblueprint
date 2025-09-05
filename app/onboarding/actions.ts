"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

// Define a type for our analysis result for robust type safety.
type AnalysisResult = {
  inferred_niche: string;
  inferred_audience: string;
  content_pillars: string[];
  tone_of_voice: string;
};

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

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const analysisResult: AnalysisResult = JSON.parse(responseText);
    return { data: analysisResult };
  } catch (error) {
    console.error("[Server Action] An error occurred during AI analysis:", error);
    return { error: "Failed to analyze the channel. Please ensure the URL is correct or try again." };
  }
}


export async function confirmAndSaveProfile(analysisData: AnalysisResult) {
  // --- START DEBUGGING ---
  console.log("\n--- Debugging Server Action: confirmAndSaveProfile ---");
  console.log("1. Server action was successfully invoked.");
  console.log("2. Received analysis data:", analysisData);
  // --- END DEBUGGING ---
  const supabase = createClient(cookies());
  
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    console.error("3. Error: No authenticated user found. User must be logged in to save a profile.");
    return { error: "You must be logged in to save a profile." };
  }

  console.log(`3. Found authenticated user: ${user.id}`);

  const profileData = {
    id: user.id,
    inferred_niche: analysisData.inferred_niche,
    inferred_audience: analysisData.inferred_audience,
    content_pillars: analysisData.content_pillars,
    tone_of_voice: analysisData.tone_of_voice,
    updated_at: new Date().toISOString(),
  };

  console.log("4. Attempting to save the following data to Supabase:", profileData);

  const { error } = await supabase
    .from('profiles')
    .update(profileData)
    .eq('id', user.id);

  if (error) {
    console.error("5. Supabase Error! Failed to save profile:", error);
    return { error: "Could not save your profile. Please try again." };
  }

  console.log("5. Profile saved successfully!");
  
  // On success, redirect the user to their new dashboard.
  redirect('/dashboard');
}