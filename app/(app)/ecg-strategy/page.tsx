"use client";

import { useState } from "react";
import { SlateGenerator } from "@/components/SlateGenerator";
import type { BarbellSlate } from "@/lib/actions";

export default function ECGStrategyPage() {
  const [activeTopic, setActiveTopic] = useState("");
  const [activeSlate, setActiveSlate] = useState<BarbellSlate | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  return (
    <div className="animate-fade-in">
      <div className="max-w-5xl mx-auto space-y-12">
        <header className="mb-8 text-center">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
            Content Barbell
          </h1>
          <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
            Generate a slate that pairs broad-reach ideas with high-conversion
            ideas — no mushy middle. Every idea ties to your funnel goal and
            lands in your content library.
          </p>
        </header>
        <main>
          <SlateGenerator
            activeTopic={activeTopic}
            onTopicChange={setActiveTopic}
            activeSlate={activeSlate}
            onSlateGenerated={setActiveSlate}
            isLoading={isGenerating}
            setIsLoading={setIsGenerating}
          />
        </main>
      </div>
    </div>
  );
}
