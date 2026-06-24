"use client";

import { useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation'; // Import useRouter for redirection
import { generateContentIdeas, createContentFromIdea, type Idea } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Sparkles, PlusCircle } from 'lucide-react';

export function IdeaGeneratorLab() {
  const [topic, setTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const router = useRouter(); // Hook for programmatic navigation
  const [, startTransition] = useTransition();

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

  const handleAddToContent = (idea: Idea) => {
    startTransition(async () => {
      const result = await createContentFromIdea(idea);
      if (result.error) {
        alert(result.error);
      } else if (result.data) {
        // Phase 2: the new content_pieces row is visible on /founder (the live
        // surface). The /my-content workspace is repointed in a later step.
        router.push('/founder');
      }
    });
  };

  return (
    <Card className="glass-panel border-purple-900/40">
      <CardContent className="p-6">
        <h3 className="text-2xl font-bold text-white tracking-tight">Idea Generator</h3>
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

        <motion.div 
          className="space-y-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ staggerChildren: 0.1 }}
        >
          {ideas.map((idea, index) => (
            <motion.div 
              key={index} 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="p-5 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-white/10 transition-colors"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  {idea.bar && (
                    <span className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border ${idea.bar === 'bottom' ? 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10' : 'border-sky-500/40 text-sky-300 bg-sky-500/10'}`}>
                      {idea.bar === 'bottom' ? 'Bottom · convert' : 'Top · reach'}
                    </span>
                  )}
                  {idea.funnel_objective && (
                    <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border border-purple-500/40 text-purple-200 bg-purple-500/10">
                      {idea.funnel_objective}
                    </span>
                  )}
                </div>
                <h4 className="font-semibold text-white text-lg">{idea.title}</h4>
                <p className="text-sm text-gray-300 mt-1">{idea.description}</p>
              </div>
              <Button onClick={() => handleAddToContent(idea)} className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-md flex-shrink-0">
                <PlusCircle className="mr-2 h-4 w-4" />
                Add to My Content
              </Button>
            </motion.div>
          ))}
        </motion.div>
      </CardContent>
    </Card>
  );
}