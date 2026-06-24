"use client";

import { useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import { generateContentIdeas, generateScriptOutline, saveContent, reiterateContent } from '@/lib/actions';

// Shadcn/UI Component Imports
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

// Icon Imports (installed with shadcn/ui)
import { Sparkles, CheckCircle, Loader2 } from 'lucide-react';

type Idea = {
  title: string;
  description: string;
};

export function IdeaGenerator() {
  const [topic, setTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalContent, setModalContent] = useState('');
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [currentIdea, setCurrentIdea] = useState<Idea | null>(null);

  // Save & Iterate State
  const [savedContentId, setSavedContentId] = useState<string | null>(null);
  const [iterationPrompt, setIterationPrompt] = useState('');
  const [isReiterating, setIsReiterating] = useState(false);
  const [, startTransition] = useTransition();

  const handleIdeaSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setIsLoading(true); setIdeas([]);
    const result = await generateContentIdeas(topic);
    if (result.error) { alert(result.error); } else if (result.data) { setIdeas(result.data); }
    setIsLoading(false);
  };

  const handleOutlineRequest = async (idea: Idea) => {
    setCurrentIdea(idea); setModalContent(''); setSavedContentId(null);
    setIsModalLoading(true); setIsModalOpen(true);
    const result = await generateScriptOutline(idea);
    if (result.error) { setModalContent(`Error: ${result.error}`); } else if (result.data) { setModalContent(result.data); }
    setIsModalLoading(false);
  };

  const handleSaveScript = () => {
    if (!currentIdea || !modalContent) return;
    setIsModalLoading(true);
    startTransition(async () => {
      const result = await saveContent(currentIdea, modalContent);
      if (result.error) { alert(result.error); } else if (result.data) { setSavedContentId(result.data.id); }
      setIsModalLoading(false);
    });
  };
  
  const handleReiteration = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!modalContent || !iterationPrompt) return;
    setIsReiterating(true);
    startTransition(async () => {
      const result = await reiterateContent(modalContent, iterationPrompt);
      if (result.error) { alert(result.error); } else if (result.data) { setModalContent(result.data); }
      setIterationPrompt('');
      setIsReiterating(false);
    });
  };

  return (
    <div className="w-full">
        <h2 className="text-2xl font-bold text-white">AI Content Lab</h2>
        <p className="text-gray-400 mt-2 mb-6">Brainstorm ideas, generate outlines, and refine your scripts—all in one place.</p>
        <form onSubmit={handleIdeaSubmit}>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g., 'The future of AI in India'" required />
            <Button type="submit" disabled={isLoading} className="cta-button w-full sm:w-auto">
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isLoading ? 'Generating...' : 'Generate Ideas'}
            </Button>
          </div>
        </form>

        <motion.div 
          className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ staggerChildren: 0.1 }}
        >
            {ideas.map((idea, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="glass-panel border-purple-900/50 flex flex-col justify-between h-full hover:scale-[1.02] transition-transform duration-300">
                      <CardHeader>
                        <CardTitle className="text-lg text-white font-bold tracking-wide">{idea.title}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-gray-300 text-sm leading-relaxed">{idea.description}</p>
                      </CardContent>
                      <CardFooter>
                        <Button onClick={() => handleOutlineRequest(idea)} className="w-full bg-indigo-600/80 hover:bg-indigo-500 backdrop-blur-md border border-indigo-400/30 text-white shadow-[0_0_15px_rgba(79,70,229,0.5)] transition-all">
                          <Sparkles className="mr-2 h-4 w-4" />
                          Generate Script Outline
                        </Button>
                      </CardFooter>
                  </Card>
                </motion.div>
            ))}
        </motion.div>

        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogContent className="bg-[#0b0f21] border-gray-700 text-white max-w-3xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="truncate pr-8">{currentIdea?.title}</DialogTitle>
                </DialogHeader>
                {isModalLoading ? (
                    <div className="flex justify-center items-center h-full min-h-[400px]"><Loader2 className="h-12 w-12 animate-spin text-indigo-400" /></div>
                ) : (
                  <>
                    <div className="p-6 overflow-y-auto flex-1 prose prose-invert max-w-none prose-p:text-gray-300 prose-headings:text-white">
                        <pre className="bg-transparent p-0 whitespace-pre-wrap font-sans text-gray-300">{modalContent}</pre>
                    </div>
                    <DialogFooter className="p-4 bg-black/30 border-t border-gray-700">
                      {savedContentId ? (
                          <form onSubmit={handleReiteration} className="w-full">
                            <label className="text-sm font-medium text-gray-300">Refine Script</label>
                            <p className="text-xs text-gray-500 mb-2">Provide feedback or instructions to improve the outline above.</p>
                            <div className="flex gap-2">
                              <Input value={iterationPrompt} onChange={(e) => setIterationPrompt(e.target.value)} placeholder="e.g., 'Make the hook shorter' or 'Add a point about...'" className="text-sm" required />
                              <Button type="submit" disabled={isReiterating} variant="secondary" className="bg-green-600 hover:bg-green-500">
                                {isReiterating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {isReiterating ? 'Refining...' : 'Refine'}
                              </Button>
                            </div>
                          </form>
                      ) : (
                          <div className="flex items-center justify-between w-full">
                              <p className="text-sm text-gray-400">Happy with this draft?</p>
                              <Button onClick={handleSaveScript} className="bg-indigo-600 hover:bg-indigo-500">
                                  <CheckCircle className="mr-2 h-4 w-4"/>
                                  Save to My Content
                              </Button>
                          </div>
                      )}
                    </DialogFooter>
                  </>
                )}
            </DialogContent>
        </Dialog>
    </div>
  );
}