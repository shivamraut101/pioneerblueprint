"use client";

import { useState } from 'react';
import { spotTrend } from '@/app/(app)/dashboard/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, WandSparkles } from 'lucide-react';

export function TrendSpotter() {
  const [topic, setTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [trend, setTrend] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setTrend(null);
    const result = await spotTrend(topic);
    if (result.data) {
      setTrend(result.data);
    } else if (result.error) {
      alert(result.error);
    }
    setIsLoading(false);
  };

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-6">
        <h3 className="text-xl font-bold text-white">Strategic Trend Spotter</h3>
        <p className="text-muted-foreground text-sm mb-4">
          Discover your next big video topic before it&apos;s saturated.
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 mb-6">
          <Input name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Optional: Enter a topic (e.g., 'Gaming')" />
          <Button type="submit" disabled={isLoading} className="cta-button w-full sm:w-auto">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <WandSparkles className="mr-2 h-4 w-4" />
            {isLoading ? 'Spotting...' : 'Spot a New Trend'}
          </Button>
        </form>

        {trend && (
          <div className="p-4 rounded-lg bg-background border animate-fade-in">
             <div className="prose prose-invert max-w-none prose-p:text-gray-300 prose-headings:text-white">
                <pre className="bg-transparent p-0 whitespace-pre-wrap font-sans text-black">{trend}</pre>
              </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}