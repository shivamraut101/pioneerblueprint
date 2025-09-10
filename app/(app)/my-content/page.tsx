"use client";

import { useState, useEffect } from 'react';
import { getSavedContent, reiterateContent, updateSavedContent } from '@/app/(app)/dashboard/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Loader2, BookMarked, Sparkles } from 'lucide-react';

type SavedContent = {
  id: string;
  source_idea_title: string;
  content: string;
  created_at: string;
};

export default function MyContentPage() {
  // All state management logic remains the same
  const [contents, setContents] = useState<SavedContent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedContent, setSelectedContent] = useState<SavedContent | null>(null);
  const [editableContent, setEditableContent] = useState('');
  const [isReiterating, setIsReiterating] = useState(false);
  const [iterationPrompt, setIterationPrompt] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // All handler functions remain the same
  useEffect(() => {
    const loadContent = async () => {
      const result = await getSavedContent();
      if (result.data) {
        setContents(result.data as SavedContent[]);
      } else if (result.error) {
        alert(result.error);
      }
      setIsLoading(false);
    };
    loadContent();
  }, []);

  const openModalWithContent = (content: SavedContent) => {
    setSelectedContent(content);
    setEditableContent(content.content);
    setIsModalOpen(true);
  };

  const handleReiteration = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editableContent || !iterationPrompt) return;
    setIsReiterating(true);
    const result = await reiterateContent(editableContent, iterationPrompt);
    if (result.error) {
      alert(result.error);
    } else if (result.data) {
      setEditableContent(result.data);
    }
    setIterationPrompt('');
    setIsReiterating(false);
  };
  
  const handleUpdate = async () => {
    if (!selectedContent) return;
    setIsUpdating(true);
    const result = await updateSavedContent(selectedContent.id, editableContent);
    if (result.error) {
      alert(result.error);
    } else {
      const updatedContent = { ...selectedContent, content: editableContent };
      setContents(contents.map(c => c.id === selectedContent.id ? updatedContent : c));
      setIsModalOpen(false);
    }
    setIsUpdating(false);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <div>
      <header className="mb-12">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">My Saved Content</h1>
        <p className="mt-4 text-lg text-gray-400">Your personal library of AI-generated and refined script outlines.</p>
      </header>
      
      <main>
        {contents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {contents.map((item) => (
              <Card key={item.id} onClick={() => openModalWithContent(item)} className="bg-gray-900 border-gray-700 hover:border-indigo-500 transition-colors cursor-pointer flex flex-col">
                <CardHeader>
                  <CardTitle className="text-lg text-white flex items-start gap-3">
                    <BookMarked className="w-6 h-6 text-indigo-400 flex-shrink-0 mt-1" />
                    <span>{item.source_idea_title}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="text-sm text-gray-400 line-clamp-4">{item.content}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-8 rounded-2xl bg-white/5 border-2 border-dashed border-gray-700">
            <h2 className="text-2xl font-bold text-white">Your Library is Empty</h2>
            <p className="text-gray-400 mt-2">Head over to the AI Content Lab to generate and save your first script.</p>
          </div>
        )}
      </main>

      {/* --- THE DEFINITIVE, CORRECTED WORKSPACE MODAL --- */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        {selectedContent && (
          // CHANGED: Increased width to max-w-7xl for a true workspace feel
          <DialogContent className="bg-[#0b0f21] border-gray-700 text-white  w-full 
    sm:max-w-2xl md:max-w-4xl lg:max-w-5xl xl:max-w-7xl h-[90vh] flex flex-col">
              <DialogHeader className="flex-shrink-0">
                  <DialogTitle className="text-2xl">{selectedContent.source_idea_title}</DialogTitle>
                  <DialogDescription>
                    This is your creative workspace. Edit your script directly or use the AI Control Panel to refine it.
                  </DialogDescription>
              </DialogHeader>
              
              {/* --- Main Content Area --- */}
              {/* This div grows to fill the space and allows the textarea inside it to scroll */}
              <div className="flex-grow py-4 overflow-y-auto">
                  <Textarea 
                    id="script-editor"
                    value={editableContent}
                    onChange={(e) => setEditableContent(e.target.value)}
                    className="w-full h-full resize-none bg-gray-950/50 border-gray-600 text-base"
                  />
              </div>

              {/* --- Fixed Action Footer --- */}
              <DialogFooter className="flex-shrink-0 pt-4 flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                {/* AI Refiner on the left */}
                <form onSubmit={handleReiteration} className="w-full sm:w-auto flex-grow max-w-lg">
                  <div className="flex items-center gap-2">
                    <Input 
                        id="refine-prompt"
                        value={iterationPrompt} 
                        onChange={(e) => setIterationPrompt(e.target.value)} 
                        placeholder="e.g., 'Make it funnier...'" 
                        className="flex-grow bg-gray-900 border-gray-600" 
                        required 
                    />
                    <Button type="submit" disabled={isReiterating} variant="secondary" className="bg-green-600 hover:bg-green-500 flex-shrink-0">
                        {isReiterating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                        <span className="ml-2 hidden sm:inline">Refine</span>
                    </Button>
                  </div>
                </form>
                {/* Save Button on the right */}
                <Button onClick={handleUpdate} disabled={isUpdating} className="w-full sm:w-auto cta-button">
                  {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {isUpdating ? 'Saving...' : 'Save Changes & Close'}
                </Button>
              </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}