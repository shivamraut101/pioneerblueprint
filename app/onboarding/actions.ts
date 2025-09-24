"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';

// --- TYPE DEFINITIONS ---
type AnalysisResult = {
  inferred_niche: string;
  inferred_audience: string;
  content_pillars: string[];
  tone_of_voice: string;
};

// --- UPDATED SCRAPER FUNCTION ---
async function scrapeYouTubeChannel(channelUrl: string): Promise<string> {
  console.log(`[RAG] Launching browser...`);
  let browser;
  try {
    const executablePath = process.env.NODE_ENV === 'development' 
      ? process.env.CHROMIUM_PATH
      : await chromium.executablePath();

    if (!executablePath) {
      throw new Error("Chromium path not found. Make sure CHROMIUM_PATH is set in .env.local for development.");
    }
    
    // --- THIS IS THE CORRECTED BLOCK ---
    browser = await puppeteer.launch({
      args: chromium.args,
      executablePath,
      // Use the boolean 'true' which is compatible with all versions.
      headless: true, 
      defaultViewport: null, 
    });
    // --- END OF CORRECTION ---

    const page = await browser.newPage();
    console.log(`[RAG] Navigating to ${channelUrl}/videos`);
    await page.goto(`${channelUrl}/videos`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('#video-title');

    const scrapedData = await page.evaluate(() => {
      const channelName = document.querySelector('meta[property="og:title"]')?.getAttribute('content') || 'Unknown Channel';
      const videoTitles = Array.from(document.querySelectorAll('#video-title'))
                                .map(el => (el as HTMLElement).innerText)
                                .slice(0, 15);
      return { channelName, videoTitles };
    });

    if (scrapedData.videoTitles.length === 0) {
      throw new Error("Could not find any video titles after rendering the page.");
    }
    
    const context = `Channel Name: ${scrapedData.channelName}\nRecent Video Titles:\n- ${scrapedData.videoTitles.join('\n- ')}`;
    return context;
  } catch (error) {
    console.error('[RAG] Scraping with Puppeteer failed:', error);
    throw new Error('Failed to retrieve live data from the YouTube channel.');
  } finally {
    if (browser) await browser.close();
  }
}

// --- ACTION 1 & 2 (No changes below this line) ---

export async function analyzeChannel(
  formData: FormData
): Promise<{ data?: AnalysisResult; error?: string }> {
  const channelUrl = formData.get("channelUrl") as string;
  if (!channelUrl) { return { error: "Channel URL is required." }; }

  try {
    const channelContext = await scrapeYouTubeChannel(channelUrl);
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });

    const prompt = `
      You are an expert YouTube channel analyst. Based ONLY on the following live data, analyze the channel.
      Your response MUST be a valid JSON object with ONLY these keys: "inferred_niche", "inferred_audience", "content_pillars", "tone_of_voice".
      --- Scraped Channel Data ---
      ${channelContext}
      --- End of Data ---
    `;
    
    const result = await model.generateContent(prompt);
    const analysisResult: AnalysisResult = JSON.parse(result.response.text());
    return { data: analysisResult };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
    console.error("[Server Action] Analysis failed:", errorMessage);
    return { error: errorMessage };
  }
}

export async function confirmAndSaveProfile(
  analysisData: AnalysisResult,
  channelUrl: string
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "You must be logged in to save a profile." }; }

  const match = channelUrl.match(/(?:youtube\.com\/(?:@|c\/|channel\/))([^/]+)/);
  const username = match ? match[1] : null;
 
  const profileData = {
    id: user.id,
    username,
    ...analysisData,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('profiles').upsert(profileData).eq('id', user.id);
  if (error) {
    console.error("[Server Action] Error saving profile:", error);
    return { error: "Could not save your profile. Please try again." };
  }

  redirect('/dashboard');
}