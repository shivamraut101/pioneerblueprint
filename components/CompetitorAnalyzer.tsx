"use client";

import { useState } from 'react';
import { analyzeCompetitor } from '@/app/(app)/dashboard/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Telescope } from 'lucide-react';

export function CompetitorAnalyzer() {
  const [channelIdentifier, setChannelIdentifier] = useState(''); // Renamed state for clarity
  const [isLoading, setIsLoading] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setAnalysis(null);
    const result = await analyzeCompetitor(channelIdentifier);
    if (result.data) {
      setAnalysis(result.data);
    } else if (result.error) {
      alert(result.error);
    }
    setIsLoading(false);
  };

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-6">
        <h3 className="text-xl font-bold text-black">Competitor Analysis Snapshot</h3>
        <p className="text-muted-foreground text-sm mb-4">
          Get a strategic overview of any creator&apos;s content strategy.
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 mb-6">
          <Input 
            name="channelIdentifier" 
            value={channelIdentifier} 
            onChange={(e) => setChannelIdentifier(e.target.value)} 
            // --- THIS IS THE UPDATED PLACEHOLDER TEXT ---
            placeholder="Enter Channel Name or URL (e.g., https://youtube.com/@mkbhd)" 
            required 
          />
          <Button type="submit" disabled={isLoading} className="cta-button w-full sm:w-auto">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Telescope className="mr-2 h-4 w-4" />
            {isLoading ? 'Analyzing...' : 'Analyze Channel'}
          </Button>
        </form>

        {analysis && (
          <div className="p-4 rounded-lg bg-background border animate-fade-in">
             <div className="prose prose-invert max-w-none prose-p:text-gray-300 prose-headings:text-white">
                <pre className="bg-transparent p-0 whitespace-pre-wrap font-sans text-black">{analysis}</pre>
              </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}