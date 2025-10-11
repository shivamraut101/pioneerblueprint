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

interface YouTubeScrapedItem {
  title: string;
  views?: string;
}

// --- HELPER 1: URL NORMALIZER ---
function normalizeYoutubeUrl(url: string): string {
  console.log(`[Normalize] Original URL: ${url}`);
  const match = url.match(/(?:youtube\.com\/(?:(@|c\/|channel\/))([^/]+))/);
  if (match && match[2]) {
    const normalized = `https://www.youtube.com/${match[1]}${match[2]}`;
    console.log(`[Normalize] Normalized URL: ${normalized}`);
    return normalized;
  }
  if (!url.includes('youtube.com') && url.startsWith('@')) {
    const normalized = `https://www.youtube.com/@${url}`;
    console.log(`[Normalize] Normalized from handle: ${normalized}`);
    return normalized;
  }
  const fallback = url.split('?')[0].replace(/\/$/, '');
  console.log(`[Normalize] Fallback URL: ${fallback}`);
  return fallback;
}

// --- HELPER 2: THE INTELLIGENT SCRAPER ---
async function scrapeYouTubePage(fullUrl: string, pageType: 'videos' | 'shorts' | 'playlists' | 'posts', maxItems: number = 10): Promise<YouTubeScrapedItem[]> {
  console.log(`[Scraper] Starting to scrape (${pageType}): ${fullUrl} with limit ${maxItems}`);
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
    console.log(`[Scraper] Browser launched for ${fullUrl}`);

    const page = await browser.newPage();
    await page.goto(fullUrl, { waitUntil: 'networkidle2' });
    console.log(`[Scraper] Page navigation successful for ${fullUrl}`);

    if (pageType === 'shorts' || pageType === 'videos' || pageType === 'playlists') {
      await page.evaluate(async () => {
        for (let i = 0; i < 4; i++) {
          window.scrollBy(0, window.innerHeight);
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      });
      if (pageType === 'shorts') {
        try {
          await page.waitForSelector('div.shortsLockupViewModelHostOutsideMetadataSubhead span.yt-core-attributed-string', { timeout: 20000 });
          console.log(`[Scraper] Shorts views elements loaded for ${fullUrl}`);
        } catch (e) {
          console.log(`[Scraper] Timeout waiting for Shorts views on ${fullUrl}, attempting fallback. Error ${e}`);
          const domContent = await page.content();
          console.log(`[Scraper] Sample DOM content for Shorts:`, domContent.substring(0, 1000));
        }
      }
    }

    let containerSelector = '';
    let itemSelector = '';

    switch (pageType) {
      case 'videos':
        containerSelector = '#contents.ytd-rich-grid-renderer';
        itemSelector = 'ytd-rich-item-renderer';
        break;
      case 'shorts':
        containerSelector = '#contents.ytd-rich-grid-renderer';
        itemSelector = 'ytd-rich-item-renderer';
        break;
      case 'playlists':
        containerSelector = '#contents.ytd-item-section-renderer';
        itemSelector = 'yt-lockup-view-model';
        break;
      case 'posts':
        containerSelector = '#contents.ytd-item-section-renderer';
        itemSelector = '#content-text';
        break;
    }
    
    try {
      await page.waitForSelector(containerSelector, { timeout: 20000 });
      console.log(`[Scraper] Container '${containerSelector}' found for ${fullUrl}`);
    } catch (e) {
      console.log(`[Scraper] Container '${containerSelector}' not found for ${fullUrl}, returning empty. Error ${e}`);
      return [];
    }

    let items: YouTubeScrapedItem[] = [];
    for (let attempt = 1; attempt <= 2; attempt++) {
      items = await page.evaluate((selector, pageType, maxItems) => 
        Array.from(document.querySelectorAll(selector))
          .map(el => {
            let title = '';
            let views = '';
            if (pageType === 'shorts') {
              const titleEl = el.querySelector('h3.shortsLockupViewModelHostMetadataTitle span.yt-core-attributed-string');
              let viewsEl = el.querySelector('div.shortsLockupViewModelHostOutsideMetadataSubhead span.yt-core-attributed-string');
              if (!viewsEl) {
                viewsEl = el.querySelector('div[class*="MetadataSubhead"] span.yt-core-attributed-string');
              }
              title = titleEl ? (titleEl as HTMLElement).innerText.trim() : '';
              views = viewsEl ? (viewsEl as HTMLElement).innerText.trim() : '';
            } else if (pageType === 'videos') {
              const titleEl = el.querySelector('#video-title');
              const viewsEl = el.querySelector('#metadata-line > span:nth-child(1)');
              title = titleEl ? (titleEl as HTMLElement).innerText.trim() : '';
              views = viewsEl ? (viewsEl as HTMLElement).innerText.trim() : '';
            } else if (pageType === 'playlists') {
              const titleEl = el.querySelector('h3 a span.yt-core-attributed-string');
              const viewsEl = el.querySelector('.yt-badge-shape__text');
              title = titleEl ? (titleEl as HTMLElement).innerText.trim() : '';
              views = viewsEl ? (viewsEl as HTMLElement).innerText.trim() : '';
            } else if (pageType === 'posts') {
              title = (el as HTMLElement).innerText.trim();
            }
            return { title, views };
          })
          .filter(item => item.title.length > 5 && !item.title.toLowerCase().includes('comment'))
          .slice(0, maxItems),
        itemSelector,
        pageType,
        maxItems
      );
      console.log(`[Scraper] Attempt ${attempt}: Found ${items.length} items on ${fullUrl}`);
      if (pageType === 'shorts') {
        console.log(`[Scraper] Shorts items:`, items);
      }
      if (pageType === 'shorts' && items.length > 0 && items.every(item => item.views)) {
        break;
      }
      if (pageType !== 'shorts' && items.length > 0) {
        break;
      }
      if (attempt < 2) {
        console.log(`[Scraper] Retrying ${pageType} extraction for ${fullUrl}`);
        await page.evaluate(async () => {
          window.scrollBy(0, window.innerHeight);
          await new Promise(resolve => setTimeout(resolve, 3000));
        });
      }
    }

    const uniqueItems: YouTubeScrapedItem[] = [];
    const seenTitles = new Set();
    for (const item of items) {
      if (!seenTitles.has(item.title)) {
        seenTitles.add(item.title);
        uniqueItems.push(item);
      }
    }
    items = uniqueItems;

    if (items.length === 0) {
      console.log(`[Scraper] No items found for ${pageType} with selector ${itemSelector} on ${fullUrl}`);
    }
    return items;
  } catch (error) {
    console.error(`[Scraper] Scraping failed for ${fullUrl}:`, error);
    return [];
  } finally {
    if (browser) {
      await browser.close();
      console.log(`[Scraper] Browser closed for ${fullUrl}`);
    }
  }
}

// --- HELPER 3: AI ANALYSIS ---
async function performAIAnalysis(prompt: string, analysisType: 'Standard' | 'Deep'): Promise<AnalysisResult> {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash", generationConfig: { responseMimeType: "application/json" } });
  const maxRetries = 2;
  let retryDelay = 10000; // Reduced to 10s for faster retries

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[${analysisType} Analysis] AI attempt ${attempt} of ${maxRetries}`);
      const result = await model.generateContent(prompt);
      const rawResponse = result.response.text();
      console.log(`[${analysisType} Analysis] Raw AI response:`, rawResponse);
      const analysisResult = JSON.parse(rawResponse) as AnalysisResult;
      const requiredKeys = ['inferred_niche', 'inferred_audience', 'content_pillars', 'tone_of_voice'];
      if (!analysisResult || typeof analysisResult !== 'object') {
        throw new Error('Invalid AI response: Null or non-object result');
      }
      if (!requiredKeys.every(key => key in analysisResult) || !Array.isArray(analysisResult.content_pillars)) {
        throw new Error('Invalid AI response: Missing required keys or invalid content_pillars');
      }
      if (!analysisResult.inferred_niche || !analysisResult.inferred_audience || analysisResult.content_pillars.length === 0 || !analysisResult.tone_of_voice) {
        throw new Error('Invalid AI response: Empty or invalid values');
      }
      console.log(`[${analysisType} Analysis] AI response validated successfully on attempt ${attempt}.`, analysisResult);
      return analysisResult;
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`[${analysisType} Analysis] AI attempt ${attempt} failed:`, errorMessage);
      if (errorMessage.includes('429 Too Many Requests') && attempt < maxRetries) {
        const retryInfoMatch = errorMessage.match(/retryDelay":"(\d+)s"/);
        retryDelay = retryInfoMatch ? parseInt(retryInfoMatch[1]) * 1000 : retryDelay;
        console.log(`[${analysisType} Analysis] Quota exceeded, retrying in ${retryDelay}ms`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      } else {
        throw new Error(`AI call failed after ${attempt} attempts: ${errorMessage}`);
      }
    }
  }
  throw new Error('All AI retries failed');
}



// --- ACTION 1: STANDARD ANALYSIS ---
export async function analyzeChannel(
  formData: FormData
): Promise<{ data?: AnalysisResult & { channelName: string }; error?: string }> {
  console.log(`[Standard Analysis] Action started.`);
  const channelUrl = formData.get("channelUrl") as string;
  if (!channelUrl) { return { error: "Channel URL is required." }; }

  const baseUrl = normalizeYoutubeUrl(channelUrl);
  const channelName = baseUrl.split('/').pop() || 'Unknown Channel';
  
  try {
    // Check cache
    const supabase = await createClient();
    const { data: cachedProfile } = await supabase.from('profiles').select().eq('username', channelName).single();
    if (cachedProfile) {
      console.log(`[Standard Analysis] Returning cached profile for ${channelName}`);
      return {
        data: {
          inferred_niche: cachedProfile.inferred_niche,
          inferred_audience: cachedProfile.inferred_audience,
          content_pillars: cachedProfile.content_pillars,
          tone_of_voice: cachedProfile.tone_of_voice,
          channelName
        }
      };
    }

    // Scrape once
    const videoItems = await scrapeYouTubePage(`${baseUrl}/videos`, 'videos', 10);
    if (videoItems.length === 0) {
      throw new Error("Could not find any content on the videos page. The channel might be new or the URL is incorrect.");
    }

    const videoTitles = videoItems.map(item => item.title);
    const context = `Recent Video Titles:\n- ${videoTitles.join('\n- ')}`;
    console.log(`[Standard Analysis] Context for AI:`, context);

    const prompt = `
      You are an expert YouTube channel analyst. Based ONLY on the following video titles, perform a quick standard analysis.
      Your response MUST be a valid JSON object with ONLY these keys: "inferred_niche", "inferred_audience", "content_pillars", "tone_of_voice".
      --- Scraped Video Titles ---
      ${context}
      --- End of Data ---
    `;
    
    const analysisResult = await performAIAnalysis(prompt, 'Standard');
    return { data: { ...analysisResult, channelName } };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[Standard Analysis] Error:`, errorMessage);
    if (errorMessage.includes('All AI retries failed')) {
      return {
        error: "Wow, our platform is buzzing with activity! Too many creators are analyzing channels right now. Try again in a few minutes to jump in!"
      };
    }
    return { error: errorMessage };
  }
}

// --- ACTION 2: DEEP ANALYSIS ---
export async function deepAnalyzeChannel(
  formData: FormData
): Promise<{ data?: AnalysisResult & { channelName: string }; error?: string }> {
  console.log(`[Deep Analysis] Action started.`);
  const channelUrl = formData.get("channelUrl") as string;
  if (!channelUrl) { return { error: "Channel URL is required." }; }

  const baseUrl = normalizeYoutubeUrl(channelUrl);
  const channelName = baseUrl.split('/').pop() || 'Unknown Channel';
  
  try {
    // Check cache
    const supabase = await createClient();
    const { data: cachedProfile } = await supabase.from('profiles').select().eq('username', channelName).single();
    if (cachedProfile) {
      console.log(`[Deep Analysis] Returning cached profile for ${channelName}`);
      return {
        data: {
          inferred_niche: cachedProfile.inferred_niche,
          inferred_audience: cachedProfile.inferred_audience,
          content_pillars: cachedProfile.content_pillars,
          tone_of_voice: cachedProfile.tone_of_voice,
          channelName
        }
      };
    }

    // Scrape once
    const pagesToScrape: { path: string; type: 'videos' | 'shorts' | 'playlists' | 'posts'; maxItems: number }[] = [
      { path: '/videos', type: 'videos', maxItems: 10 },
      { path: '/shorts', type: 'shorts', maxItems: 15 },
      { path: '/playlists', type: 'playlists', maxItems: 5 },
      { path: '/posts', type: 'posts', maxItems: 5 }
    ];
    
    const scrapingPromises = pagesToScrape.map(page => 
      scrapeYouTubePage(baseUrl + page.path, page.type, page.maxItems)
    );

    const [videoItems, shortItems, playlistItems, postItems] = await Promise.all(scrapingPromises);
    
    console.log(`[Deep Analysis] Full shortItems:`, shortItems);
    
    const videoTitles = videoItems.map(item => item.title);
    const shortTitles = shortItems.map(item => `${item.title} (${item.views || 'N/A'})`);
    const playlistTitles = videoItems.map(item => item.title);
    const postContents = postItems.map(item => item.title);
    console.log(`[Deep Analysis] Scraped data:`, { videoTitles, shortTitles, playlistTitles, postContents });

    const cleanedPostContents = postContents
      .map(post => post.replace(/(https?:\/\/[^\s]+)/g, ''))
      .map(post => post.replace(/link/gi, ''))
      .filter(post => post.trim().length > 5);

    const sortedShortItems = [...shortItems].sort((a, b) => {
      const aViews = parseFloat(a.views?.replace('K views', '') || '0') * 1000;
      const bViews = parseFloat(b.views?.replace('K views', '') || '0') * 1000;
      return bViews - aViews;
    });
    const highEngagementShorts = sortedShortItems.slice(0, 5).map(item => `- ${item.title}: ${item.views || 'N/A'}`);

    const comprehensiveContext = `
      **Recent Video Titles:**\n${videoTitles.length > 0 ? `- ${videoTitles.join('\n- ')}` : 'N/A'}
      **Video Engagement (Views):**\n${videoItems.length > 0 ? videoItems.map(item => `- ${item.title}: ${item.views || 'N/A'}`).join('\n') : 'N/A'}
      **Recent Shorts Titles (Top 5 by Views):**\n${highEngagementShorts.length > 0 ? highEngagementShorts.join('\n') : 'N/A'}
      **All Shorts Engagement (Views):**\n${shortItems.length > 0 ? shortItems.map(item => `- ${item.title}: ${item.views || 'N/A'}`).join('\n') : 'N/A'}
      **Playlist Titles:**\n${playlistTitles.length > 0 ? `- ${playlistTitles.join('\n- ')}` : 'N/A'}
      **Playlist Details (Video Counts):**\n${playlistItems.length > 0 ? playlistItems.map(item => `- ${item.title}: ${item.views || 'N/A'}`).join('\n') : 'N/A'}
      **Community Post Snippets:**\n${cleanedPostContents.length > 0 ? `- ${cleanedPostContents.join('\n- ')}` : 'N/A'}
    `;
    console.log(`[Deep Analysis] Comprehensive context for AI prepared.`);

    const prompt = `
      You are an expert YouTube channel analyst. Perform a DEEP analysis based on the comprehensive data scraped from the channel's videos, Shorts, playlists, and community posts. Follow these guidelines:
      - **Inferred Niche**: Identify the primary content focus (e.g., beauty, lifestyle, technology) and include specific angles like skincare, festival content, or regional comparisons (e.g., India vs. Silicon Valley).
      - **Inferred Audience**: Specify the target demographic (e.g., age 18-35, young women, professionals) and geographic/cultural focus (e.g., Indian viewers) based on content themes and engagement. Prioritize high-view Shorts for audience insights.
      - **Content Pillars**: List 4-5 specific content categories (e.g., "skincare tips," "makeup tutorials," "festival-inspired content"). Cross-reference videos, Shorts, and posts for consistency. Avoid generic categories.
      - **Tone of Voice**: Describe the stylistic tone (e.g., "informative," "engaging," "aspirational") based on titles and post snippets. Highlight specific language cues (e.g., "glowing skin," "viral").
      - Weigh high-engagement Shorts (sorted by views) heavily for niche and audience inference.
      - Incorporate regional cues (e.g., India focus for Navratri) and beauty/lifestyle themes where evident.
      - Ensure all keys are specific, actionable, and avoid generic terms like "general audience" or "engaging."
      Your response MUST be a valid JSON object with ONLY these keys: "inferred_niche", "inferred_audience", "content_pillars", "tone_of_voice".
      --- Comprehensive Scraped Data ---
      ${comprehensiveContext}
      --- End of Data ---
    `;
    
    const analysisResult = await performAIAnalysis(prompt, 'Deep');
    return { data: { ...analysisResult, channelName } };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[Deep Analysis] Error:`, errorMessage);
    if (errorMessage.includes('All AI retries failed')) {
      return {
        error: "Wow, our platform is buzzing with activity! Too many creators are analyzing channels right now. Try again in a few minutes to jump in!"
      };
    }
    return { error: errorMessage };
  }
}

// --- ACTION 3: CONFIRM AND SAVE PROFILE ---
export async function confirmAndSaveProfile(
  analysisData: AnalysisResult,
  channelUrl: string
) {
  console.log(`[Save Profile] Action started.`);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "You must be logged in to save a profile." }; }

  const baseUrl = normalizeYoutubeUrl(channelUrl);
  const username = baseUrl.split('/').pop() || null;
 
  const profileData = {
    id: user.id,
    username,
    ...analysisData,
    updated_at: new Date().toISOString(),
  };
  console.log(`[Save Profile] Data prepared for saving:`, profileData);

  const { error } = await supabase.from('profiles').upsert(profileData).eq('id', user.id);
  if (error) {
    console.error("[Save Profile] Error saving profile:", error);
    return { error: error.message };
  }

  console.log(`[Save Profile] Profile saved successfully for user ${user.id}. Redirecting...`);
  redirect('/onboarding/language');
}