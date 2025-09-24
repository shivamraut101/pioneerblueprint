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

// --- HELPER 1: URL NORMALIZER ---
function normalizeYoutubeUrl(url: string): string {
  // This regex finds the core channel identifier (@handle, /c/name, or /channel/ID)
  const match = url.match(/(?:youtube\.com\/(?:(@|c\/|channel\/))([^/]+))/);
  if (match && match[2]) {
    // Rebuild the clean, base URL from a full URL
    return `https://www.youtube.com/${match[1]}${match[2]}`;
  }
  // If no match, it might be a handle-only input, so we try to build it
  if (!url.includes('youtube.com') && url.startsWith('@')) {
    return `https://www.youtube.com/${url}`;
  }
  // Fallback to a simplified version of the original URL
  return url.split('?')[0].replace(/\/$/, '');
}

// --- HELPER 2: THE SCRAPER ---
async function scrapeYouTubePage(fullUrl: string): Promise<string[]> {
  let browser;
  try {
    const executablePath = process.env.NODE_ENV === 'development' 
      ? process.env.CHROMIUM_PATH
      : await chromium.executablePath();

    if (!executablePath) throw new Error("Chromium path not found.");
    
    browser = await puppeteer.launch({
      args: chromium.args,
      executablePath,
      headless: true, 
      defaultViewport: null, 
    });

    const page = await browser.newPage();
    await page.goto(fullUrl, { waitUntil: 'networkidle2' });
    
    // This flexible selector will try to find titles or text content on various page types
    await page.waitForSelector('#video-title, #title, #content-text', { timeout: 15000 });

    const titles = await page.evaluate(() => 
      Array.from(document.querySelectorAll('#video-title, #title, #content-text'))
           .map(el => (el as HTMLElement).innerText.trim())
           .filter(text => text.length > 5 && !text.toLowerCase().includes('comment')) // Filter out short strings and comments
           .slice(0, 10)
    );
    return titles;
  } catch (error) {
    console.error(`[RAG] Scraping failed for ${fullUrl}:`, error);
    return []; // Return empty array on failure for robustness
  } finally {
    if (browser) await browser.close();
  }
}

// --- ACTION 1: STANDARD ANALYSIS ---
export async function analyzeChannel(
  formData: FormData
): Promise<{ data?: AnalysisResult & { channelName: string }; error?: string }> {
  const channelUrl = formData.get("channelUrl") as string;
  if (!channelUrl) { return { error: "Channel URL is required." }; }

  const baseUrl = normalizeYoutubeUrl(channelUrl);
  const channelName = baseUrl.split('/').pop() || 'Unknown Channel';
  
  try {
    const videoTitles = await scrapeYouTubePage(`${baseUrl}/videos`);
    if (videoTitles.length === 0) {
      throw new Error("Could not find any content on the videos page. The channel might be new or the URL is incorrect.");
    }

    const context = `Recent Video Titles:\n- ${videoTitles.join('\n- ')}`;
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });

    const prompt = `
      You are an expert YouTube channel analyst. Based ONLY on the following video titles, perform a quick standard analysis.
      Your response MUST be a valid JSON object with ONLY these keys: "inferred_niche", "inferred_audience", "content_pillars", "tone_of_voice".
      --- Scraped Video Titles ---
      ${context}
      --- End of Data ---
    `;
    
    const result = await model.generateContent(prompt);
    const analysisResult: AnalysisResult = JSON.parse(result.response.text());
    
    return { data: { ...analysisResult, channelName } };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
    return { error: errorMessage };
  }
}

// --- ACTION 2: DEEP ANALYSIS ---
export async function deepAnalyzeChannel(
  formData: FormData
): Promise<{ data?: AnalysisResult & { channelName: string }; error?: string }> {
  const channelUrl = formData.get("channelUrl") as string;
  if (!channelUrl) { return { error: "Channel URL is required." }; }

  const baseUrl = normalizeYoutubeUrl(channelUrl);
  const channelName = baseUrl.split('/').pop() || 'Unknown Channel';
  
  try {
    const pagesToScrape = ['/videos', '/shorts', '/playlists', '/posts'];
    const promises = pagesToScrape.map(page => scrapeYouTubePage(baseUrl + page));
    const [videoTitles, shortTitles, playlistTitles, postContents] = await Promise.all(promises);

    const comprehensiveContext = `
      **Recent Video Titles:**\n${videoTitles.length > 0 ? `- ${videoTitles.join('\n- ')}` : 'N/A'}
      **Recent Shorts Titles:**\n${shortTitles.length > 0 ? `- ${shortTitles.join('\n- ')}` : 'N/A'}
      **Playlist Titles:**\n${playlistTitles.length > 0 ? `- ${playlistTitles.join('\n- ')}` : 'N/A'}
      **Community Post Snippets:**\n${postContents.length > 0 ? `- ${postContents.join('\n- ')}` : 'N/A'}
    `;

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });

    const prompt = `
      You are an expert YouTube channel analyst. Based on the comprehensive data scraped from multiple pages of the channel, perform a DEEP analysis.
      Synthesize insights from videos, shorts, playlists, and community posts.
      Your response MUST be a valid JSON object with ONLY these keys: "inferred_niche", "inferred_audience", "content_pillars", "tone_of_voice".
      --- Comprehensive Scraped Data ---
      ${comprehensiveContext}
      --- End of Data ---
    `;
    
    const result = await model.generateContent(prompt);
    const analysisResult: AnalysisResult = JSON.parse(result.response.text());
    
    return { data: { ...analysisResult, channelName } };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
    return { error: errorMessage };
  }
}

// --- ACTION 3: CONFIRM AND SAVE PROFILE (Database fix applied) ---
export async function confirmAndSaveProfile(
  analysisData: AnalysisResult,
  channelUrl: string
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "You must be logged in to save a profile." }; }

  const baseUrl = normalizeYoutubeUrl(channelUrl);
  const username = baseUrl.split('/').pop() || null;
 
  const profileData = {
    id: user.id,
    username,
    ...analysisData, // Spreads the core analysis data
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('profiles').upsert(profileData).eq('id', user.id);
  if (error) {
    console.error("[Server Action] Error saving profile:", error);
    return { error: error.message };
  }

  redirect('/dashboard');
}