"use client";

import { useState } from 'react';
import { SparklesIcon } from '@heroicons/react/24/solid';
import { analyzeChannel, confirmAndSaveProfile } from './actions';

type AnalysisResult = {
  inferred_niche: string;
  inferred_audience: string;
  content_pillars: string[];
  tone_of_voice: string;
};

export default function OnboardingPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const handleAnalysisSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setAnalysisResult(null);
    const formData = new FormData(event.currentTarget);
    const result = await analyzeChannel(formData);
    setIsLoading(false);
    if (result.error) {
      alert(result.error);
    } else if (result.data) {
      setAnalysisResult(result.data);
    }
  };

  const handleConfirmAndSave = async () => {
    // --- START DEBUGGING ---
    console.log("--- Debugging Confirm Button ---");
    console.log("1. 'Confirm & Build My Blueprint' button was clicked.");

    if (!analysisResult) {
      console.error("2. Error: No analysis result found in state. Cannot save.");
      alert("Something went wrong, the analysis result is missing. Please try analyzing again.");
      return;
    }
    
    console.log("2. Analysis data is present. Preparing to send to server:", analysisResult);
    // --- END DEBUGGING ---

    setIsSaving(true);
    const result = await confirmAndSaveProfile(analysisResult);
    
    if (result?.error) {
      setIsSaving(false);
      console.error("4. Received an error from the server action:", result.error);
      alert(`An error occurred while saving: ${result.error}`);
    }
    // A successful call will automatically redirect, so we don't need a success message here.
  };

  return (
    <div className="bg-[#050816] min-h-screen text-[#e5e7eb] flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        <div className="text-center">
            <SparklesIcon className="w-16 h-16 mx-auto text-purple-400" />
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white mt-4">
                Let&apos;s Build Your Blueprint
            </h1>
            <p className="mt-4 text-lg text-gray-400">
                Paste your YouTube channel URL below. Our AI will perform a deep analysis to create a hyper-personalized strategy, just for you.
            </p>
        </div>

        <div className="mt-8 p-8 rounded-2xl bg-white/5 border border-gray-700 shadow-2xl shadow-indigo-500/10">
          <form onSubmit={handleAnalysisSubmit}>
            <div className="flex flex-col gap-4">
                <label htmlFor="channelUrl" className="text-gray-300 font-medium text-left">Your YouTube Channel URL</label>
                <input 
                    id="channelUrl" 
                    name="channelUrl" 
                    type="url" 
                    placeholder="https://www.youtube.com/@yourchannel" 
                    className="w-full px-4 py-3 rounded-lg bg-gray-900 border border-gray-600 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                    required 
                />
                <button 
                    type="submit" 
                    disabled={isLoading || !!analysisResult} 
                    className="group cta-button text-white font-semibold px-8 py-3 rounded-lg w-full transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
                >
                    {isLoading ? 'Analyzing Channel...' : 'Analyze My Channel'}
                </button>
            </div>
          </form>
        </div>

        {analysisResult && (
          <div className="mt-8 p-8 rounded-2xl bg-gray-900 border border-gray-700 animate-fade-in">
              <h3 className="text-2xl font-bold text-white mb-4">Analysis Complete!</h3>
              <p className="text-gray-400 mb-6">Here&apos;s what we learned. Does this look right? You can edit this on your dashboard later.</p>
              <div className="space-y-4 text-left">
                  <div><p className="font-semibold text-indigo-400">Inferred Niche:</p><p className="text-gray-300">{analysisResult.inferred_niche}</p></div>
                  <div><p className="font-semibold text-indigo-400">Likely Audience:</p><p className="text-gray-300">{analysisResult.inferred_audience}</p></div>
                  <div><p className="font-semibold text-indigo-400">Core Content Pillars:</p><ul className="list-disc list-inside text-gray-300">{analysisResult.content_pillars.map(pillar => <li key={pillar}>{pillar}</li>)}</ul></div>
                  <div><p className="font-semibold text-indigo-400">Your Tone of Voice:</p><p className="text-gray-300">{analysisResult.tone_of_voice}</p></div>
              </div>
              <button 
                onClick={handleConfirmAndSave} 
                disabled={isSaving} 
                className="mt-8 cta-button text-white font-semibold px-8 py-3 rounded-lg w-full disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isSaving ? 'Saving & Building...' : 'Confirm & Build My Blueprint'}
              </button>
          </div>
        )}
      </div>
    </div>
  );
}