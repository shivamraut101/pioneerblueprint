"use client";

import { useState } from 'react';

export function ScriptOutliner() {
  const [videoTitle, setVideoTitle] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [outline, setOutline] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setOutline(null);

    // In the next step, we will replace this with a call to our new Server Action.
    console.log(`Submitting title for outline generation: "${videoTitle}"`);

    // --- AI ANALYSIS SIMULATION ---
    await new Promise(resolve => setTimeout(resolve, 2500));
    const mockOutline = `
### Your AI-Generated Script Outline

**1. The Hook (0-15 seconds)**
   - Start with a provocative question related to "${videoTitle}".
   - Show a quick, visually stunning B-roll to grab attention.
   - State the core promise of the video: "By the end of this, you'll know exactly..."

**2. Main Point 1 (1-2 minutes)**
   - Introduce the first key concept.
   - Use on-screen text to highlight important data or keywords.
   - *Visual Idea:* A simple animation or chart.

**3. Main Point 2 (2-4 minutes)**
   - Build on the previous point with a real-world example.
   - *Visual Idea:* Screen recording or a case study graphic.

**4. Conclusion & Call to Action (CTA)**
   - Summarize the three main takeaways in a quick, punchy list.
   - Ask the audience a question to encourage comments.
   - Remind viewers to subscribe for more content on [Your Niche].
    `;
    setOutline(mockOutline);
    // --- END SIMULATION ---
    
    setIsLoading(false);
  };

  return (
    <div className="w-full mt-12 pt-8 border-t border-gray-700">
        <h2 className="text-2xl font-bold text-white">AI Script Outliner</h2>
        <p className="text-gray-400 mt-2 mb-6">Have an idea? Paste the title below, and the AI will generate a structured script outline tailored to your channel&apos;s style.</p>

        <form onSubmit={handleSubmit}>
            <div className="flex flex-col sm:flex-row gap-2">
                <input
                    name="title"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    placeholder="e.g., 'The REAL Reason Myntra is Winning'"
                    className="flex-grow px-4 py-3 rounded-lg bg-gray-900 border border-gray-600 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                />
                <button
                    type="submit"
                    disabled={isLoading}
                    className="cta-button text-white font-semibold px-6 py-3 rounded-lg transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center"
                >
                    {isLoading ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                          Outlining...
                        </>
                    ) : 'Generate Outline'}
                </button>
            </div>
        </form>

        {/* Results Area */}
        {outline && (
            <div className="mt-8 p-6 rounded-lg bg-gray-900 border border-gray-700 animate-fade-in">
                {/* Using a 'whitespace-pre-wrap' class helps render the line breaks from our string */}
                <div className="prose prose-invert max-w-none">
                  <pre className="bg-transparent p-0 whitespace-pre-wrap text-gray-300">{outline}</pre>
                </div>
            </div>
        )}
    </div>
  );
}