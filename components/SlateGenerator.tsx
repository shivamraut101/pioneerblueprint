"use client";

import { useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { generateECGContentSlate, createContentFromIdea, saveStrategicSlate } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Loader2, Sparkles, PlusCircle } from 'lucide-react';

// Type definitions
type Idea = { title: string; description: string; category: 'E' | 'C' | 'G' };
type Slate = { evergreen: Idea[]; growth: Idea[]; controversial: Idea[]; };

// Define the props our component will receive from the parent page
type SlateGeneratorProps = {
  activeTopic: string;
  onTopicChange: (topic: string) => void;
  activeSlate: Slate | null;
  onSlateGenerated: (slate: Slate | null) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
};

export function SlateGenerator({ 
  activeTopic, 
  onTopicChange, 
  activeSlate, 
  onSlateGenerated,
  isLoading,
  setIsLoading
}: SlateGeneratorProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const router = useRouter();
  const [, startTransition] = useTransition();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    onSlateGenerated(null); // Clear previous slate
    const result = await generateECGContentSlate(activeTopic);
    if (result.data) {
      // Validate and ensure each idea has the correct category type
      const validatedSlate: Slate = {
        evergreen: result.data.evergreen.map(idea => ({
          ...idea,
          category: idea.category as 'E' | 'C' | 'G' || 'E' // Default to 'E' if undefined
        })),
        growth: result.data.growth.map(idea => ({
          ...idea,
          category: idea.category as 'E' | 'C' | 'G' || 'G' // Default to 'G' if undefined
        })),
        controversial: result.data.controversial.map(idea => ({
          ...idea,
          category: idea.category as 'E' | 'C' | 'G' || 'C' // Default to 'C' if undefined
        }))
      };
      onSlateGenerated(validatedSlate); // Pass the validated slate up to the parent page
    } else if (result.error) {
      alert(result.error);
    }
    setIsLoading(false);
  };

  const handleSaveSlate = () => {
    if (!activeSlate) return;
    setIsSaving(true);
    setSaveSuccess(false);
    // Pass the topic from the parent's state
    startTransition(async () => {
      const result = await saveStrategicSlate(activeTopic, activeSlate);
      if (result.error) {
        alert(result.error);
      } else {
        setSaveSuccess(true);
        // In the future, we could trigger a refresh of the saved slates list here
        setTimeout(() => setSaveSuccess(false), 2000);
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
  
  const getCategoryBadgeColor = (category: 'E' | 'C' | 'G') => {
    switch (category) {
      case 'E': return 'bg-blue-100 text-blue-800 border-blue-300 hover:bg-blue-200';
      case 'C': return 'bg-pink-100 text-pink-800 border-pink-300 hover:bg-pink-200';
      case 'G': return 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <Card className="glass-panel border-purple-900/40">
      <CardHeader className="pb-4">
        <CardTitle className="text-3xl font-bold text-white tracking-tight">Create Your Content Slate</CardTitle>
        <CardDescription className="text-gray-300 text-lg">
          Generate a vibrant 10-idea slate for YouTube & Instagram using the ECG framework. Enter a topic to spark ideas!
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-4 mb-8">
          <Input 
            name="topic" 
            value={activeTopic} 
            onChange={(e) => onTopicChange(e.target.value)} 
            placeholder="e.g., 'Viral Video Ideas for 2025'" 
            required 
            className="border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-gray-900 placeholder-gray-400"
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
          <Accordion type="multiple" defaultValue={['evergreen', 'growth', 'controversial']} className="w-full">
            <AccordionItem value="evergreen" className="border-b-0">
              <AccordionTrigger className="text-xl font-semibold text-blue-600 hover:text-blue-700 hover:no-underline py-3 px-4 rounded-t-lg bg-blue-50">Evergreen Ideas ({activeSlate.evergreen.length})</AccordionTrigger>
              <AccordionContent className="pt-4 space-y-4 px-4">
                {activeSlate.evergreen.map((idea, index) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    key={`e-${index}`} 
                    className="p-5 rounded-xl bg-white/5 backdrop-blur-sm border border-blue-500/20 shadow-lg hover:shadow-blue-500/10 transition-all"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${getCategoryBadgeColor(idea.category)} transition-colors`}>Evergreen</span>
                    </div>
                    <h4 className="font-semibold text-white text-lg">{idea.title}</h4>
                    <p className="text-sm text-gray-300 mt-2 leading-relaxed">{idea.description}</p>
                    <Button 
                      onClick={() => handleAddToContent(idea)} 
                      variant="outline" 
                      size="sm" 
                      className="mt-4 bg-transparent border-blue-400/50 text-blue-300 hover:bg-blue-500/20 hover:text-white rounded-lg transition-colors"
                    >
                      <PlusCircle className="mr-2 h-4 w-4" /> Add to Content
                    </Button>
                  </motion.div>
                ))}
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="growth" className="border-b-0">
              <AccordionTrigger className="text-xl font-semibold text-green-600 hover:text-green-700 hover:no-underline py-3 px-4 bg-green-50">Growth Ideas ({activeSlate.growth.length})</AccordionTrigger>
              <AccordionContent className="pt-4 space-y-4 px-4">
                {activeSlate.growth.map((idea, index) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    key={`g-${index}`} 
                    className="p-5 rounded-xl bg-white/5 backdrop-blur-sm border border-green-500/20 shadow-lg hover:shadow-green-500/10 transition-all"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${getCategoryBadgeColor(idea.category)} transition-colors`}>Growth</span>
                    </div>
                    <h4 className="font-semibold text-white text-lg">{idea.title}</h4>
                    <p className="text-sm text-gray-300 mt-2 leading-relaxed">{idea.description}</p>
                    <Button 
                      onClick={() => handleAddToContent(idea)} 
                      variant="outline" 
                      size="sm" 
                      className="mt-4 bg-transparent border-green-400/50 text-green-300 hover:bg-green-500/20 hover:text-white rounded-lg transition-colors"
                    >
                      <PlusCircle className="mr-2 h-4 w-4" /> Add to Content
                    </Button>
                  </motion.div>
                ))}
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="controversial" className="border-b-0">
              <AccordionTrigger className="text-xl font-semibold text-pink-600 hover:text-pink-700 hover:no-underline py-3 px-4 rounded-b-lg bg-pink-50">Trend Latching Ideas ({activeSlate.controversial.length})</AccordionTrigger>
              <AccordionContent className="pt-4 space-y-4 px-4">
                {activeSlate.controversial.map((idea, index) => (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    key={`c-${index}`} 
                    className="p-5 rounded-xl bg-white/5 backdrop-blur-sm border border-pink-500/20 shadow-lg hover:shadow-pink-500/10 transition-all"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${getCategoryBadgeColor(idea.category)} transition-colors`}>Trend Latching</span>
                    </div>
                    <h4 className="font-semibold text-white text-lg">{idea.title}</h4>
                    <p className="text-sm text-gray-300 mt-2 leading-relaxed">{idea.description}</p>
                    <Button 
                      onClick={() => handleAddToContent(idea)} 
                      variant="outline" 
                      size="sm" 
                      className="mt-4 bg-transparent border-pink-400/50 text-pink-300 hover:bg-pink-500/20 hover:text-white rounded-lg transition-colors"
                    >
                      <PlusCircle className="mr-2 h-4 w-4" /> Add to Content
                    </Button>
                  </motion.div>
                ))}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}
      </CardContent>
      {activeSlate && (
        <CardFooter className="justify-between items-center p-6">
          {saveSuccess && <p className="text-sm text-green-600 font-medium animate-pulse">Slate saved successfully!</p>}
          <Button 
            onClick={handleSaveSlate} 
            disabled={isSaving} 
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold rounded-lg shadow-md transition-all duration-300 ml-auto"
          >
            {isSaving && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
            Save This Slate
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}