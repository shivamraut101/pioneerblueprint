"use client";

import { useState } from 'react';
import { scheduleContentCalendar } from '@/app/(app)/dashboard/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, CalendarDays } from 'lucide-react';

export function CalendarScheduler() {
  const [isLoading, setIsLoading] = useState(false);
  const [calendar, setCalendar] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsLoading(true);
    setCalendar(null);
    const result = await scheduleContentCalendar();
    if (result.data) {
      setCalendar(result.data);
    } else if (result.error) {
      alert(result.error);
    }
    setIsLoading(false);
  };

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-6">
        <h3 className="text-xl font-bold text-white">Content Calendar Scheduler</h3>
        <p className="text-muted-foreground text-sm mb-4">
          Turn your saved content ideas into an actionable, multi-platform schedule.
        </p>
        
        {!calendar && (
          <div className="text-center py-8">
            <Button onClick={handleGenerate} disabled={isLoading} className="cta-button">
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <CalendarDays className="mr-2 h-4 w-4" />
              {isLoading ? 'Scheduling...' : 'Plan My Content Calendar'}
            </Button>
          </div>
        )}

        {calendar && (
          <div className="p-4 rounded-lg bg-background border mt-6 animate-fade-in">
             <div className="prose prose-invert max-w-none prose-p:text-gray-300 prose-headings:text-white">
                <pre className="bg-transparent p-0 whitespace-pre-wrap font-sans text-black">{calendar}</pre>
              </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}