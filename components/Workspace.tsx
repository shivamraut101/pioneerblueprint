"use client";

import { useState } from "react";
// Import all the necessary server actions for this workspace
import { 
  reiterateContent, 
  updateSavedContent, 
  generateThumbnailIdeas, 
  generateShortsScript,
  reiterateShortsScript,
  saveShortsScript,
  defineTargetAudience,
  saveAudiencePersona,
  reiterateAudiencePersona
} from "@/app/(app)/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Loader2, Sparkles, Image as ImageIcon, Film, Users } from "lucide-react";

// Type definitions for our data structures
type SavedContent = {
  id: string;
  source_idea_title: string;
  content: string;
  shorts_script_content?: string | null;
  audience_persona?: string | null;
};
type ThumbnailIdea = {
  concept: string;
  elements: string[];
  emotion: string;
};

export function Workspace({ initialContent }: { initialContent: SavedContent }) {
  // State for the main script editor
  const [editableContent, setEditableContent] = useState(initialContent.content);
  const [iterationPrompt, setIterationPrompt] = useState('');
  const [isReiterating, setIsReiterating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // State for the Thumbnail generator
  const [thumbnailIdeas, setThumbnailIdeas] = useState<ThumbnailIdea[]>([]);
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState(false);

  // State for the Shorts/Reels Workspace
  const [shortsScript, setShortsScript] = useState<string | null>(initialContent.shorts_script_content || null);
  const [isGeneratingShorts, setIsGeneratingShorts] = useState(false);
  const [shortsIterationPrompt, setShortsIterationPrompt] = useState('');
  const [isReiteratingShorts, setIsReiteratingShorts] = useState(false);
  const [isSavingShorts, setIsSavingShorts] = useState(false);
  const [shortsSaveSuccess, setShortsSaveSuccess] = useState(false);
  
  // State for the Audience Persona Workspace
  const [audiencePersona, setAudiencePersona] = useState<string | null>(initialContent.audience_persona || null);
  const [isDefiningAudience, setIsDefiningAudience] = useState(false);
  const [audienceIterationPrompt, setAudienceIterationPrompt] = useState('');
  const [isReiteratingAudience, setIsReiteratingAudience] = useState(false);
  const [isSavingAudience, setIsSavingAudience] = useState(false);
  const [audienceSaveSuccess, setAudienceSaveSuccess] = useState(false);

  // Handler functions
  const handleReiteration = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editableContent || !iterationPrompt) return;
    setIsReiterating(true);
    const result = await reiterateContent(editableContent, iterationPrompt);
    if (result.data) setEditableContent(result.data);
    else if (result.error) alert(result.error);
    setIterationPrompt('');
    setIsReiterating(false);
  };

  const handleUpdate = async () => {
    setIsUpdating(true);
    await updateSavedContent(initialContent.id, editableContent);
    setIsUpdating(false);
  };

  const handleThumbnailGeneration = async () => {
    setIsGeneratingThumbs(true);
    const result = await generateThumbnailIdeas(initialContent.source_idea_title);
    if (result.data) setThumbnailIdeas(result.data);
    else if (result.error) alert(result.error);
    setIsGeneratingThumbs(false);
  };

  const handleShortsGeneration = async () => {
    setIsGeneratingShorts(true);
    const result = await generateShortsScript(initialContent.source_idea_title, editableContent);
    if (result.data) setShortsScript(result.data);
    else if (result.error) alert(result.error);
    setIsGeneratingShorts(false);
  };

  const handleShortsReiteration = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!shortsScript || !shortsIterationPrompt) return;
    setIsReiteratingShorts(true);
    const result = await reiterateShortsScript(shortsScript, shortsIterationPrompt);
    if (result.data) setShortsScript(result.data);
    else if (result.error) alert(result.error);
    setShortsIterationPrompt('');
    setIsReiteratingShorts(false);
  };

  const handleSaveShorts = async () => {
    if (!shortsScript) return;
    setIsSavingShorts(true);
    setShortsSaveSuccess(false);
    const result = await saveShortsScript(initialContent.id, shortsScript);
    if (result.error) {
      alert(result.error);
    } else {
      setShortsSaveSuccess(true);
      setTimeout(() => setShortsSaveSuccess(false), 2000);
    }
    setIsSavingShorts(false);
  };

  const handleAudienceDefinition = async () => {
    setIsDefiningAudience(true);
    const result = await defineTargetAudience(initialContent.source_idea_title, editableContent);
    if (result.data) setAudiencePersona(result.data);
    else if (result.error) alert(result.error);
    setIsDefiningAudience(false);
  };

  const handleAudienceReiteration = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!audiencePersona || !audienceIterationPrompt) return;
    setIsReiteratingAudience(true);
    const result = await reiterateAudiencePersona(audiencePersona, audienceIterationPrompt);
    if (result.data) setAudiencePersona(result.data);
    else if (result.error) alert(result.error);
    setAudienceIterationPrompt('');
    setIsReiteratingAudience(false);
  };

  const handleSaveAudience = async () => {
    if (!audiencePersona) return;
    setIsSavingAudience(true);
    setAudienceSaveSuccess(false);
    const result = await saveAudiencePersona(initialContent.id, audiencePersona);
    if (result.error) {
      alert(result.error);
    } else {
      setAudienceSaveSuccess(true);
      setTimeout(() => setAudienceSaveSuccess(false), 2000);
    }
    setIsSavingAudience(false);
  };

  return (
    <div className="animate-fade-in">
      <header className="mb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">{initialContent.source_idea_title}</h1>
        <p className="mt-4 text-lg text-gray-400">Use the tools below to develop this idea into a finished piece of content.</p>
      </header>

      <Tabs defaultValue="script" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="script">Script</TabsTrigger>
          <TabsTrigger value="shorts">Shorts/Reels</TabsTrigger>
          <TabsTrigger value="thumbnails">Thumbnails</TabsTrigger>
          <TabsTrigger value="audience">Audience</TabsTrigger>
          <TabsTrigger value="promotion" disabled>Promotion</TabsTrigger>
        </TabsList>

        {/* --- SCRIPT TAB --- */}
        <TabsContent value="script" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Script Editor & Refiner</CardTitle>
            </CardHeader>
            <CardContent className="h-[50vh] flex flex-col gap-4">
              <Textarea
                value={editableContent}
                onChange={(e) => setEditableContent(e.target.value)}
                className="flex-grow resize-none bg-background text-base h-full"
                placeholder="Your script outline will appear here..."
              />
              <form onSubmit={handleReiteration} className="flex-shrink-0 flex gap-2">
                <Input value={iterationPrompt} onChange={(e) => setIterationPrompt(e.target.value)} placeholder="e.g., 'Make the conclusion stronger...'" required />
                <Button type="submit" disabled={isReiterating} variant="secondary" className="bg-green-600 hover:bg-green-500">
                  {isReiterating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Refine
                </Button>
              </form>
            </CardContent>
            <CardFooter>
              <Button onClick={handleUpdate} disabled={isUpdating} className="cta-button">
                {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Script Changes
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
        
        {/* --- SHORTS/REELS TAB --- */}
        <TabsContent value="shorts" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>AI Shorts/Reels Scriptwriter</CardTitle>
              <CardContent className="pt-4 text-sm text-muted-foreground">
                This tool analyzes your main script to create a punchy, high-retention vertical video adaptation.
              </CardContent>
            </CardHeader>
            <CardContent>
              {isGeneratingShorts ? (
                  <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin text-accent"/></div>
              ) : shortsScript ? (
                <div className="h-[50vh] flex flex-col gap-4">
                  <Textarea
                    value={shortsScript}
                    onChange={(e) => setShortsScript(e.target.value)}
                    className="flex-grow resize-none bg-background text-base h-full prose prose-invert max-w-none"
                  />
                  <form onSubmit={handleShortsReiteration} className="flex-shrink-0 flex gap-2">
                    <Input value={shortsIterationPrompt} onChange={(e) => setShortsIterationPrompt(e.target.value)} placeholder="e.g., 'Make the hook even faster...'" required />
                    <Button type="submit" disabled={isReiteratingShorts} variant="secondary" className="bg-green-600 hover:bg-green-500">
                      {isReiteratingShorts && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Refine
                    </Button>
                  </form>
                </div>
              ) : (
                <div className="text-center py-12 min-h-[50vh] flex flex-col justify-center items-center">
                  <p className="text-muted-foreground mb-4">Adapt your main script into a high-retention vertical video.</p>
                  <Button onClick={handleShortsGeneration} disabled={isGeneratingShorts} className="cta-button">
                    {isGeneratingShorts && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <Film className="mr-2 h-4 w-4" />
                    Generate Shorts/Reels Script
                  </Button>
                </div>
              )}
            </CardContent>
            {shortsScript && (
              <CardFooter className="justify-between items-center">
                {shortsSaveSuccess && <p className="text-sm text-green-400 animate-fade-in">Shorts script saved!</p>}
                <Button onClick={handleSaveShorts} disabled={isSavingShorts} className="cta-button ml-auto">
                  {isSavingShorts && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Shorts Script
                </Button>
              </CardFooter>
            )}
          </Card>
        </TabsContent>

        {/* --- THUMBNAILS TAB --- */}
        <TabsContent value="thumbnails" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>AI Thumbnail Strategist</CardTitle>
            </CardHeader>
            <CardContent className="min-h-[60vh] flex flex-col justify-center">
              {isGeneratingThumbs ? (
                <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin text-accent"/></div>
              ) : thumbnailIdeas.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-4">Generate high-CTR thumbnail concepts for your video.</p>
                  <Button onClick={handleThumbnailGeneration} disabled={isGeneratingThumbs} className="cta-button">
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate Thumbnail Ideas
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {thumbnailIdeas.map((thumb, index) => (
                    <Card key={index} className="bg-background">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg"><ImageIcon className="w-5 h-5 text-accent"/> Concept {index + 1}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="font-semibold">{thumb.concept}</p>
                        <p className="text-sm text-muted-foreground mt-2"><strong>Elements:</strong> {thumb.elements.join(', ')}</p>
                        <p className="text-sm text-muted-foreground mt-1"><strong>Emotion:</strong> {thumb.emotion}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* --- AUDIENCE TAB --- */}
        <TabsContent value="audience" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>AI Audience Persona Generator</CardTitle>
              <CardContent className="pt-4 text-sm text-muted-foreground">
                Define and refine a hyper-specific persona for this video to guide your editing, packaging, and promotion.
              </CardContent>
            </CardHeader>
            <CardContent>
              {isDefiningAudience ? (
                  <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin text-accent"/></div>
              ) : audiencePersona ? (
                <div className="h-[50vh] flex flex-col gap-4">
                  <Textarea
                    value={audiencePersona}
                    onChange={(e) => setAudiencePersona(e.target.value)}
                    className="flex-grow resize-none bg-background text-base h-full prose prose-invert max-w-none"
                  />
                  <form onSubmit={handleAudienceReiteration} className="flex-shrink-0 flex gap-2">
                    <Input value={audienceIterationPrompt} onChange={(e) => setAudienceIterationPrompt(e.target.value)} placeholder="e.g., 'Make this persona more focused on startups...'" required />
                    <Button type="submit" disabled={isReiteratingAudience} variant="secondary" className="bg-green-600 hover:bg-green-500">
                      {isReiteratingAudience && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Refine
                    </Button>
                  </form>
                </div>
              ) : (
                <div className="text-center py-12 min-h-[50vh] flex flex-col justify-center items-center">
                  <p className="text-muted-foreground mb-4">Get a detailed breakdown of the ideal viewer for this specific video.</p>
                  <Button onClick={handleAudienceDefinition} disabled={isDefiningAudience} className="cta-button">
                    {isDefiningAudience && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <Users className="mr-2 h-4 w-4" />
                    Define Target Audience
                  </Button>
                </div>
              )}
            </CardContent>
            {audiencePersona && (
              <CardFooter className="justify-between items-center">
                {audienceSaveSuccess && <p className="text-sm text-green-400 animate-fade-in">Audience persona saved!</p>}
                <Button onClick={handleSaveAudience} disabled={isSavingAudience} className="cta-button ml-auto">
                  {isSavingAudience && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Audience Persona
                </Button>
              </CardFooter>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}