"use client";

import { useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { generateContentSlate, createContentFromIdea, saveContentSlate, type Idea, type BarbellSlate } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Loader2, Sparkles, PlusCircle } from 'lucide-react';

type SlateGeneratorProps = {
  activeTopic: string;
  onTopicChange: (topic: string) => void;
  activeSlate: BarbellSlate | null;
  onSlateGenerated: (slate: BarbellSlate | null) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
};

export function SlateGenerator({
  activeTopic,
  onTopicChange,
  activeSlate,
  onSlateGenerated,
  isLoading,
  setIsLoading,
}: SlateGeneratorProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const router = useRouter();
  const [, startTransition] = useTransition();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    onSlateGenerated(null);
    const result = await generateContentSlate(activeTopic);
    if (result.data) {
      onSlateGenerated(result.data);
    } else if (result.error) {
      alert(result.error);
    }
    setIsLoading(false);
  };

  const handleSaveSlate = () => {
    if (!activeSlate) return;
    setIsSaving(true);
    setSaveMessage(null);
    startTransition(async () => {
      const result = await saveContentSlate(activeTopic, activeSlate);
      if (result.error) {
        alert(result.error);
      } else if (result.data) {
        setSaveMessage(`Saved ${result.data.count} ideas to your library`);
        setTimeout(() => setSaveMessage(null), 3000);
      }
      setIsSaving(false);
    });
  };

  const handleAddToContent = (idea: Idea) => {
    startTransition(async () => {
      const result = await createContentFromIdea(idea);
      if (result.data) {
        router.push(`/my-content/${result.data.newContentId}`);
      } else if (result.error) {
        alert(result.error);
      }
    });
  };

  const renderIdeas = (ideas: Idea[], key: string) =>
    ideas.map((idea, index) => (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.1 }}
        key={`${key}-${index}`}
        className="p-5 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 shadow-lg transition-all"
      >
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border ${idea.bar === 'bottom' ? 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10' : 'border-sky-500/40 text-sky-300 bg-sky-500/10'}`}>
            {idea.bar === 'bottom' ? 'Bottom · convert' : 'Top · reach'}
          </span>
          {idea.funnel_objective && (
            <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border border-purple-500/40 text-purple-200 bg-purple-500/10">
              {idea.funnel_objective}
            </span>
          )}
        </div>
        <h4 className="font-semibold text-white text-lg">{idea.title}</h4>
        <p className="text-sm text-gray-300 mt-2 leading-relaxed">{idea.description}</p>
        <Button
          onClick={() => handleAddToContent(idea)}
          variant="outline"
          size="sm"
          className="mt-4 bg-transparent border-white/20 text-gray-200 hover:bg-white/10 hover:text-white rounded-lg transition-colors"
        >
          <PlusCircle className="mr-2 h-4 w-4" /> Add to Content
        </Button>
      </motion.div>
    ));

  return (
    <Card className="glass-panel border-purple-900/40">
      <CardHeader className="pb-4">
        <CardTitle className="text-3xl font-bold text-white tracking-tight">Build Your Content Barbell</CardTitle>
        <CardDescription className="text-gray-300 text-lg">
          Pair broad-reach (top-of-funnel) ideas with high-conversion (bottom-of-funnel) ideas — every idea tied to your funnel goal. Enter a topic to spark a slate.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 mb-8">
          <Input
            name="topic"
            value={activeTopic}
            onChange={(e) => onTopicChange(e.target.value)}
            placeholder="e.g., 'AI tools for solo founders'"
            required
            className="border-white/15 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-500 bg-white/5"
          />
          <Button
            type="submit"
            disabled={isLoading}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-lg shadow-md transition-all duration-300 w-full sm:w-auto"
          >
            {isLoading && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
            <Sparkles className="mr-2 h-5 w-5" />
            {isLoading ? 'Generating...' : 'Generate Slate'}
          </Button>
        </form>

        {activeSlate && (
          <Accordion type="multiple" defaultValue={['top', 'bottom']} className="w-full space-y-4">
            <AccordionItem value="top" className="border-b-0">
              <AccordionTrigger className="text-xl font-semibold text-sky-300 hover:text-sky-200 hover:no-underline py-3 px-4 rounded-lg bg-sky-500/10">
                Top of Funnel · Reach ({activeSlate.top.length})
              </AccordionTrigger>
              <AccordionContent className="pt-4 space-y-4 px-1">
                {renderIdeas(activeSlate.top, 'top')}
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="bottom" className="border-b-0">
              <AccordionTrigger className="text-xl font-semibold text-emerald-300 hover:text-emerald-200 hover:no-underline py-3 px-4 rounded-lg bg-emerald-500/10">
                Bottom of Funnel · Convert ({activeSlate.bottom.length})
              </AccordionTrigger>
              <AccordionContent className="pt-4 space-y-4 px-1">
                {renderIdeas(activeSlate.bottom, 'bottom')}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}
      </CardContent>
      {activeSlate && (
        <CardFooter className="justify-between items-center p-6">
          {saveMessage && <p className="text-sm text-emerald-400 font-medium animate-pulse">{saveMessage}</p>}
          <Button
            onClick={handleSaveSlate}
            disabled={isSaving}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold rounded-lg shadow-md transition-all duration-300 ml-auto"
          >
            {isSaving && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
            Save All to Library
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
