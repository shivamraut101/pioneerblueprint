"use client";

import { useState, useEffect } from 'react';
import { SparklesIcon } from '@heroicons/react/24/solid';
import { analyzeChannel, deepAnalyzeChannel, confirmAndSaveProfile } from './actions';

type AnalysisResult = {
  inferred_niche: string;
  inferred_audience: string;
  content_pillars: string[] | string; // Type can now be an array OR a string
  tone_of_voice: string;
};

type AnalysisData = AnalysisResult & { channelName: string };

const loadingMessages = [
  "Connecting to your channel...",
  "Reading your latest content...",
  "Our AI is analyzing your strategy...",
  "Defining your ideal audience...",
  "Building your final blueprint...",
];

export default function OnboardingPage() {
  const [channelUrl, setChannelUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState(loadingMessages[0]);
  const [isDeepAnalysis, setIsDeepAnalysis] = useState(false);

  useEffect(() => {
    if (isLoading) {
      let messageIndex = 0;
      setLoadingMessage(loadingMessages[messageIndex]);
      const interval = setInterval(() => {
        messageIndex = (messageIndex + 1) % loadingMessages.length;
        setLoadingMessage(loadingMessages[messageIndex]);
      }, 2500);
      return () => clearInterval(interval);
    }
  }, [isLoading]);

  const handleAnalysisSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setAnalysisResult(null);
    setError(null);

    const formData = new FormData(event.currentTarget);
    const MAX_RETRIES = 2;
    const analysisFunction = isDeepAnalysis ? deepAnalyzeChannel : analyzeChannel;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      console.log(`Analysis attempt ${attempt} using ${isDeepAnalysis ? 'Deep' : 'Standard'} mode...`);
      const result = await analysisFunction(formData);
      
      if (result.data) {
        setAnalysisResult(result.data);
        setIsLoading(false);
        return;
      }
      if (attempt === MAX_RETRIES) {
        setError(result.error || "An unknown error occurred after multiple attempts.");
        setIsLoading(false);
      }
    }
  };

  const handleConfirmAndSave = async () => {
    if (!analysisResult || !channelUrl) {
      setError("Missing analysis data or channel URL.");
      return;
    };
    setIsSaving(true);
    setError(null);
    
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { channelName, ...dataToSave } = analysisResult;
    // Convert content_pillars to array if it's a string
    const normalizedData = {
      ...dataToSave,
      content_pillars: Array.isArray(dataToSave.content_pillars) 
        ? dataToSave.content_pillars 
        : [dataToSave.content_pillars]
    };
    const result = await confirmAndSaveProfile(normalizedData, channelUrl);
    if (result?.error) {
      setIsSaving(false);
      setError(result.error);
    }
  };
  
  const handleTryAgain = () => {
    setAnalysisResult(null);
    setError(null);
  };

  return (
    <div className="bg-[#050816] min-h-screen text-[#e5e7eb] flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        <div className="text-center">
            <SparklesIcon className="w-16 h-16 mx-auto text-purple-400" />
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white mt-4">
                Let&apos;s Build Your Blueprint
            </h1>
        </div>

        {!analysisResult && (
          <div className="mt-8 p-8 rounded-2xl bg-white/5 border border-gray-700">
            {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-400 mx-auto"></div>
                  <p className="mt-4 text-lg text-gray-300 transition-opacity duration-500">{loadingMessage}</p>
                </div>
            ) : (
              <form onSubmit={handleAnalysisSubmit}>
                <div className="flex flex-col gap-4">
                  <label htmlFor="channelUrl" className="text-gray-300 font-medium text-left">Your YouTube Channel URL</label>
                  <input 
                      id="channelUrl" name="channelUrl" type="url"
                      value={channelUrl} onChange={(e) => setChannelUrl(e.target.value)}
                      placeholder="https://www.youtube.com/@yourchannel" 
                      className="w-full px-4 py-3 rounded-lg bg-gray-900 border border-gray-600 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                      required 
                  />
                  <div className="flex items-center gap-3">
                    <input 
                      id="deepAnalysis" type="checkbox"
                      checked={isDeepAnalysis} onChange={(e) => setIsDeepAnalysis(e.target.checked)}
                      className="h-5 w-5 rounded bg-gray-700 border-gray-600 text-indigo-500 focus:ring-indigo-600"
                    />
                    <label htmlFor="deepAnalysis" className="text-gray-300">
                      Perform Deep Analysis (slower, more accurate)
                    </label>
                  </div>
                  <button 
                      type="submit" disabled={isLoading} 
                      className="cta-button text-white font-semibold px-8 py-3 rounded-lg w-full disabled:opacity-60 flex items-center justify-center"
                  >
                      Analyze My Channel
                  </button>
                  {error && <p className="text-red-400 mt-2 text-center">{error}</p>}
                </div>
              </form>
            )}
          </div>
        )}
        
        {analysisResult && (
          <div className="mt-8 p-8 rounded-2xl bg-gray-900 border border-gray-700 animate-fade-in">
              <h3 className="text-2xl font-bold text-white mb-4">
                Blueprint for {analysisResult.channelName}
              </h3>
              <p className="text-gray-400 mb-6">Here&apos;s what we learned. Does this look right? You can edit this on your dashboard later.</p>
              
              <div className="space-y-4 text-left">
                  <div><p className="font-semibold text-indigo-400">Inferred Niche:</p><p className="text-gray-300">{analysisResult.inferred_niche}</p></div>
                  <div><p className="font-semibold text-indigo-400">Likely Audience:</p><p className="text-gray-300">{analysisResult.inferred_audience}</p></div>
                  
                  {/* --- THIS IS THE FIX --- */}
                  <div>
                    <p className="font-semibold text-indigo-400">Core Content Pillars:</p>
                    {Array.isArray(analysisResult.content_pillars) ? (
                      <ul className="list-disc list-inside text-gray-300">
                        {analysisResult.content_pillars.map(pillar => <li key={pillar}>{pillar}</li>)}
                      </ul>
                    ) : (
                      // Fallback for when the AI returns a string instead of an array
                      <p className="text-gray-300">{analysisResult.content_pillars}</p>
                    )}
                  </div>
                  {/* --- END OF FIX --- */}

                  <div><p className="font-semibold text-indigo-400">Your Tone of Voice:</p><p className="text-gray-300">{analysisResult.tone_of_voice}</p></div>
              </div>
              
              <div className="mt-8 space-y-4">
                <button 
                  onClick={handleConfirmAndSave} disabled={isSaving} 
                  className="cta-button text-white font-semibold px-8 py-3 rounded-lg w-full disabled:opacity-60"
                >
                  {isSaving ? 'Saving...' : 'Confirm & Build My Blueprint'}
                </button>
                <button 
                  onClick={handleTryAgain} disabled={isSaving} 
                  className="bg-gray-700 hover:bg-gray-600 text-white font-semibold px-8 py-3 rounded-lg w-full disabled:opacity-60"
                >
                  Analyze a Different Channel
                </button>
                {error && <p className="text-red-400 mt-2 text-center">{error}</p>}
              </div>
          </div>
        )}
      </div>
    </div>
  );
}