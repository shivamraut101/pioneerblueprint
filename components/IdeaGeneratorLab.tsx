"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation'; // Import useRouter for redirection
import { generateContentIdeas, createContentFromIdea } from '@/app/(app)/dashboard/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Sparkles, PlusCircle } from 'lucide-react';

type Idea = { title: string; description: string; };

export function IdeaGeneratorLab() {
  const [topic, setTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const router = useRouter(); // Hook for programmatic navigation

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setIdeas([]);
    const result = await generateContentIdeas(topic);
    if (result.data) {
      setIdeas(result.data);
    } else if (result.error) {
      alert(result.error);
    }
    setIsLoading(false);
  };

  const handleAddToContent = async (idea: Idea) => {
    const result = await createContentFromIdea(idea);
    if (result.error) {
      alert(result.error);
    } else if (result.data) {
      // On success, automatically navigate the user to the new project's workspace!
      router.push(`/my-content/${result.data.newContentId}`);
    }
  };

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-6">
        <h3 className="text-xl font-bold text-white">Idea Generator</h3>
        <p className="text-muted-foreground text-sm mb-4">
          Start your workflow by generating a batch of personalized ideas.
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 mb-6">
          <Input name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g., 'A video about Mamaearth's strategy'" required />
          <Button type="submit" disabled={isLoading} className="cta-button w-full sm:w-auto">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Sparkles className="mr-2 h-4 w-4" />
            {isLoading ? 'Generating...' : 'Generate Ideas'}
          </Button>
        </form>

        <div className="space-y-4">
          {ideas.map((idea, index) => (
            <div key={index} className="p-4 rounded-lg bg-background border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h4 className="font-semibold text-white">{idea.title}</h4>
                <p className="text-sm text-muted-foreground mt-1">{idea.description}</p>
              </div>
              <Button onClick={() => handleAddToContent(idea)} variant="outline" size="sm" className="flex-shrink-0">
                <PlusCircle className="mr-2 h-4 w-4" />
                Add to My Content
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}