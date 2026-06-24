"use client";

import { useState, useTransition } from "react";
// Import all the necessary server actions for the complete workspace
import {
  reiterateContent,
  updateSavedContent,
  generateThumbnailIdeas,
  reiterateThumbnailIdeas,
  saveThumbnailIdeas,
  generateShortsScript,
  reiterateShortsScript,
  saveShortsScript,
  defineTargetAudience,
  saveAudiencePersona,
  reiterateAudiencePersona,
  optimizeSEO,
  saveSEOPack,
  reiterateSEOPack,
  repurposeForText,
  saveRepurposedContent,
  reiterateRepurposedContent,
  draftSocialPosts,
  saveSocialPosts,
  reiterateSocialPosts,
  draftPitchEmail,
  savePitchEmail,
  reiteratePitchEmail,
  generateScriptOutline,
} from "@/lib/actions";
import type { ContentResults } from "@/lib/actions";
import type { ContentPiece } from "@/lib/actions/founder/types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  Loader2,
  Sparkles,
  Image as ImageIcon,
  Film,
  Users,
  Search,
  Newspaper,
  Send,
  Mail,
  FileText,
} from "lucide-react";

// --- TYPE DEFINITIONS ---
type SocialPosts = { linkedin_post: string; twitter_post: string };
type RepurposedContent = { linkedin_article: string; twitter_thread: string };
type SEOPack = {
  suggested_titles: string[];
  seo_description: string;
  keywords: string[];
  hashtags: string[];
};
type ThumbnailIdea = {
  concept: string;
  elements: string[];
  emotion: string;
};

export function Workspace({
  initialContent,
}: {
  initialContent: ContentPiece;
}) {
  // Phase 2: the piece's artifacts live in its results jsonb; identity/funnel
  // framing is on the content_piece itself.
  const results = (initialContent.results ?? {}) as ContentResults;
  const title = initialContent.title;
  const description =
    typeof initialContent.metadata?.description === "string"
      ? initialContent.metadata.description
      : "";
  // Bottom-of-funnel (conversion) pieces hide the pure-applause tooling.
  const showApplause = initialContent.bar !== "bottom";

  // --- STATE MANAGEMENT ---
  const [editableContent, setEditableContent] = useState(results.script ?? "");
  const [iterationPrompt, setIterationPrompt] = useState("");
  const [isReiterating, setIsReiterating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const [thumbnailIdeas, setThumbnailIdeas] = useState<ThumbnailIdea[]>(
    results.thumbnail_ideas || []
  );
  const [isGeneratingThumbs, setIsGeneratingThumbs] = useState(false);
  const [thumbIterationPrompt, setThumbIterationPrompt] = useState("");
  const [isReiteratingThumbs, setIsReiteratingThumbs] = useState(false);
  const [isSavingThumbs, setIsSavingThumbs] = useState(false);
  const [thumbsSaveSuccess, setThumbsSaveSuccess] = useState(false);

  const [shortsScript, setShortsScript] = useState<string | null>(
    results.shorts_script || null
  );
  const [isGeneratingShorts, setIsGeneratingShorts] = useState(false);
  const [shortsIterationPrompt, setShortsIterationPrompt] = useState("");
  const [isReiteratingShorts, setIsReiteratingShorts] = useState(false);
  const [isSavingShorts, setIsSavingShorts] = useState(false);
  const [shortsSaveSuccess, setShortsSaveSuccess] = useState(false);

  const [audiencePersona, setAudiencePersona] = useState<string | null>(
    results.audience_persona || null
  );
  const [isDefiningAudience, setIsDefiningAudience] = useState(false);
  const [audienceIterationPrompt, setAudienceIterationPrompt] = useState("");
  const [isReiteratingAudience, setIsReiteratingAudience] = useState(false);
  const [isSavingAudience, setIsSavingAudience] = useState(false);
  const [audienceSaveSuccess, setAudienceSaveSuccess] = useState(false);

  const [seoPack, setSeoPack] = useState<SEOPack | null>(
    results.seo_pack || null
  );
  const [isGeneratingSEO, setIsGeneratingSEO] = useState(false);
  const [seoIterationPrompt, setSeoIterationPrompt] = useState("");
  const [isReiteratingSEO, setIsReiteratingSEO] = useState(false);
  const [isSavingSEO, setIsSavingSEO] = useState(false);
  const [seoSaveSuccess, setSeoSaveSuccess] = useState(false);

  const [repurposedContent, setRepurposedContent] =
    useState<RepurposedContent | null>(
      results.repurposed_content || null
    );
  const [isGeneratingRepurposed, setIsGeneratingRepurposed] = useState(false);
  const [repurposeIterationPrompt, setRepurposeIterationPrompt] = useState("");
  const [isReiteratingRepurposed, setIsReiteratingRepurposed] = useState(false);
  const [isSavingRepurposed, setIsSavingRepurposed] = useState(false);
  const [repurposeSaveSuccess, setRepurposeSaveSuccess] = useState(false);

  const [socialPosts, setSocialPosts] = useState<SocialPosts | null>(
    results.social_posts || null
  );
  const [isGeneratingSocial, setIsGeneratingSocial] = useState(false);
  const [socialIterationPrompt, setSocialIterationPrompt] = useState("");
  const [isReiteratingSocial, setIsReiteratingSocial] = useState(false);
  const [isSavingSocial, setIsSavingSocial] = useState(false);
  const [socialSaveSuccess, setSocialSaveSuccess] = useState(false);

  const [pitchEmail, setPitchEmail] = useState<string | null>(
    results.pitch_email || null
  );
  const [isGeneratingPitch, setIsGeneratingPitch] = useState(false);
  const [pitchIterationPrompt, setPitchIterationPrompt] = useState("");
  const [isReiteratingPitch, setIsReiteratingPitch] = useState(false);
  const [isSavingPitch, setIsSavingPitch] = useState(false);
  const [pitchSaveSuccess, setPitchSaveSuccess] = useState(false);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [, startTransition] = useTransition();

  // --- HANDLER FUNCTIONS ---

  // Add a new handler for the initial script generation
  const handleScriptGeneration = () => {
    startTransition(async () => {
  setIsGeneratingScript(true);
  const result = await generateScriptOutline({
    title: title,
    description: description
  });
    if (result.data) setEditableContent(result.data);
    else if (result.error) alert(result.error);
    setIsGeneratingScript(false);

    });
  };

  const handleReiteration = (event: React.FormEvent<HTMLFormElement>) => {
    startTransition(async () => {
    event.preventDefault();
    if (!editableContent || !iterationPrompt) return;
    setIsReiterating(true);
    const result = await reiterateContent(editableContent, iterationPrompt);
    if (result.data) setEditableContent(result.data);
    else if (result.error) alert(result.error);
    setIterationPrompt("");
    setIsReiterating(false);

    });
  };
  const handleUpdate = () => {
    startTransition(async () => {
    setIsUpdating(true);
    await updateSavedContent(initialContent.id, editableContent);
    setIsUpdating(false);

    });
  };
  const handleThumbnailGeneration = () => {
    startTransition(async () => {
    setIsGeneratingThumbs(true);
    const result = await generateThumbnailIdeas(
      title
    );
    if (result.data) setThumbnailIdeas(result.data);
    else if (result.error) alert(result.error);
    setIsGeneratingThumbs(false);

    });
  };
  const handleThumbnailReiteration = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!thumbnailIdeas || thumbnailIdeas.length === 0 || !thumbIterationPrompt)
      return;
    setIsReiteratingThumbs(true);
    const result = await reiterateThumbnailIdeas(
      thumbnailIdeas,
      thumbIterationPrompt,
      title
    );
    if (result.data) setThumbnailIdeas(result.data);
    else if (result.error) alert(result.error);
    setThumbIterationPrompt("");
    setIsReiteratingThumbs(false);
  };
  const handleSaveThumbnails = () => {
    startTransition(async () => {
    if (!thumbnailIdeas || thumbnailIdeas.length === 0) return;
    setIsSavingThumbs(true);
    setThumbsSaveSuccess(false);
    const result = await saveThumbnailIdeas(initialContent.id, thumbnailIdeas);
    if (result.error) {
      alert(result.error);
    } else {
      setThumbsSaveSuccess(true);
      setTimeout(() => setThumbsSaveSuccess(false), 2000);
    }
    setIsSavingThumbs(false);

    });
  };
  const handleShortsGeneration = () => {
    startTransition(async () => {
    setIsGeneratingShorts(true);
    const result = await generateShortsScript(
      title,
      editableContent
    );
    if (result.data) setShortsScript(result.data);
    else if (result.error) alert(result.error);
    setIsGeneratingShorts(false);

    });
  };
  const handleShortsReiteration = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!shortsScript || !shortsIterationPrompt) return;
    setIsReiteratingShorts(true);
    const result = await reiterateShortsScript(
      shortsScript,
      shortsIterationPrompt
    );
    if (result.data) setShortsScript(result.data);
    else if (result.error) alert(result.error);
    setShortsIterationPrompt("");
    setIsReiteratingShorts(false);
  };
  const handleSaveShorts = () => {
    startTransition(async () => {
    if (!shortsScript) return;
    setIsSavingShorts(true);
    setShortsSaveSuccess(false);
    const result = await saveShortsScript(initialContent.id, shortsScript);
    if (result.error) alert(result.error);
    else {
      setShortsSaveSuccess(true);
      setTimeout(() => setShortsSaveSuccess(false), 2000);
    }
    setIsSavingShorts(false);

    });
  };
  const handleAudienceDefinition = () => {
    startTransition(async () => {
    setIsDefiningAudience(true);
    const result = await defineTargetAudience(
      title,
      editableContent
    );
    if (result.data) setAudiencePersona(result.data);
    else if (result.error) alert(result.error);
    setIsDefiningAudience(false);

    });
  };
  const handleAudienceReiteration = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!audiencePersona || !audienceIterationPrompt) return;
    setIsReiteratingAudience(true);
    const result = await reiterateAudiencePersona(
      audiencePersona,
      audienceIterationPrompt
    );
    if (result.data) setAudiencePersona(result.data);
    else if (result.error) alert(result.error);
    setAudienceIterationPrompt("");
    setIsReiteratingAudience(false);
  };
  const handleSaveAudience = () => {
    startTransition(async () => {
    if (!audiencePersona) return;
    setIsSavingAudience(true);
    setAudienceSaveSuccess(false);
    const result = await saveAudiencePersona(
      initialContent.id,
      audiencePersona
    );
    if (result.error) alert(result.error);
    else {
      setAudienceSaveSuccess(true);
      setTimeout(() => setAudienceSaveSuccess(false), 2000);
    }
    setIsSavingAudience(false);

    });
  };
  const handleSEOGeneration = () => {
    startTransition(async () => {
    setIsGeneratingSEO(true);
    const result = await optimizeSEO(
      title,
      editableContent
    );
    if (result.data) setSeoPack(result.data);
    else if (result.error) alert(result.error);
    setIsGeneratingSEO(false);

    });
  };
  const handleSEOReiteration = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!seoPack || !seoIterationPrompt) return;
    setIsReiteratingSEO(true);
    const result = await reiterateSEOPack(
      seoPack,
      seoIterationPrompt,
      title,
      editableContent
    );
    if (result.data) setSeoPack(result.data);
    else if (result.error) alert(result.error);
    setSeoIterationPrompt("");
    setIsReiteratingSEO(false);
  };
  const handleSaveSEO = () => {
    startTransition(async () => {
    if (!seoPack) return;
    setIsSavingSEO(true);
    setSeoSaveSuccess(false);
    const result = await saveSEOPack(initialContent.id, seoPack);
    if (result.error) alert(result.error);
    else {
      setSeoSaveSuccess(true);
      setTimeout(() => setSeoSaveSuccess(false), 2000);
    }
    setIsSavingSEO(false);

    });
  };
  const handleRepurposeGeneration = () => {
    startTransition(async () => {
    setIsGeneratingRepurposed(true);
    const result = await repurposeForText(
      title,
      editableContent
    );
    if (result.data) setRepurposedContent(result.data);
    else if (result.error) alert(result.error);
    setIsGeneratingRepurposed(false);

    });
  };
  const handleRepurposeReiteration = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!repurposedContent || !repurposeIterationPrompt) return;
    setIsReiteratingRepurposed(true);
    const result = await reiterateRepurposedContent(
      repurposedContent,
      repurposeIterationPrompt,
      title
    );
    if (result.data) setRepurposedContent(result.data);
    else if (result.error) alert(result.error);
    setRepurposeIterationPrompt("");
    setIsReiteratingRepurposed(false);
  };
  const handleSaveRepurposed = () => {
    startTransition(async () => {
    if (!repurposedContent) return;
    setIsSavingRepurposed(true);
    setRepurposeSaveSuccess(false);
    const result = await saveRepurposedContent(
      initialContent.id,
      repurposedContent
    );
    if (result.error) alert(result.error);
    else {
      setRepurposeSaveSuccess(true);
      setTimeout(() => setRepurposeSaveSuccess(false), 2000);
    }
    setIsSavingRepurposed(false);

    });
  };
  const handleSocialPostsGeneration = () => {
    startTransition(async () => {
    setIsGeneratingSocial(true);
    const result = await draftSocialPosts(
      title,
      editableContent
    );
    if (result.data) setSocialPosts(result.data);
    else if (result.error) alert(result.error);
    setIsGeneratingSocial(false);

    });
  };
  const handleSocialPostsReiteration = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!socialPosts || !socialIterationPrompt) return;
    setIsReiteratingSocial(true);
    const result = await reiterateSocialPosts(
      socialPosts,
      socialIterationPrompt,
      title
    );
    if (result.data) setSocialPosts(result.data);
    else if (result.error) alert(result.error);
    setSocialIterationPrompt("");
    setIsReiteratingSocial(false);
  };
  const handleSaveSocialPosts = () => {
    startTransition(async () => {
    if (!socialPosts) return;
    setIsSavingSocial(true);
    setSocialSaveSuccess(false);
    const result = await saveSocialPosts(initialContent.id, socialPosts);
    if (result.error) alert(result.error);
    else {
      setSocialSaveSuccess(true);
      setTimeout(() => setSocialSaveSuccess(false), 2000);
    }
    setIsSavingSocial(false);

    });
  };
  const handlePitchGeneration = () => {
    startTransition(async () => {
    setIsGeneratingPitch(true);
    const result = await draftPitchEmail(
      title,
      editableContent
    );
    if (result.data) setPitchEmail(result.data);
    else if (result.error) alert(result.error);
    setIsGeneratingPitch(false);

    });
  };
  const handlePitchReiteration = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!pitchEmail || !pitchIterationPrompt) return;
    setIsReiteratingPitch(true);
    const result = await reiteratePitchEmail(pitchEmail, pitchIterationPrompt);
    if (result.data) setPitchEmail(result.data);
    else if (result.error) alert(result.error);
    setPitchIterationPrompt("");
    setIsReiteratingPitch(false);
  };
  const handleSavePitch = () => {
    startTransition(async () => {
    if (!pitchEmail) return;
    setIsSavingPitch(true);
    setPitchSaveSuccess(false);
    const result = await savePitchEmail(initialContent.id, pitchEmail);
    if (result.error) alert(result.error);
    else {
      setPitchSaveSuccess(true);
      setTimeout(() => setPitchSaveSuccess(false), 2000);
    }
    setIsSavingPitch(false);

    });
  };

  return (
    <div className="animate-fade-in">
      <header className="mb-8">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
          {title}
        </h1>
        <p className="mt-4 text-lg text-gray-400">
          Use the tools below to develop this idea into a finished piece of
          content.
        </p>
        {!showApplause && (
          <p className="mt-2 text-sm text-amber-300/80">
            Bottom-of-funnel piece — applause tabs (thumbnails / SEO / social / pitch) hidden; focus is conversion.
          </p>
        )}
      </header>

      <Tabs defaultValue="script" className="w-full">
        <TabsList className={`grid w-full ${showApplause ? "grid-cols-8" : "grid-cols-4"}`}>
          <TabsTrigger value="script">Script</TabsTrigger>
          <TabsTrigger value="shorts">Shorts/Reels</TabsTrigger>
          {showApplause && <TabsTrigger value="thumbnails">Thumbnails</TabsTrigger>}
          <TabsTrigger value="audience">Audience</TabsTrigger>
          {showApplause && <TabsTrigger value="seo">SEO</TabsTrigger>}
          <TabsTrigger value="repurpose">Repurpose</TabsTrigger>
          {showApplause && <TabsTrigger value="social">Social Posts</TabsTrigger>}
          {showApplause && <TabsTrigger value="pitch">Pitch Email</TabsTrigger>}
        </TabsList>

        <TabsContent value="script" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader><CardTitle>Script Editor & Refiner</CardTitle></CardHeader>
            <CardContent>
              {isGeneratingScript ? (
                <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin text-accent"/></div>
              ) : editableContent ? (
                <div className="h-[50vh] flex flex-col gap-4">
                  <Textarea value={editableContent} onChange={(e) => setEditableContent(e.target.value)} className="flex-grow resize-none bg-background text-base h-full" placeholder="Your script outline..."/>
                  <form onSubmit={handleReiteration} className="flex-shrink-0 flex gap-2">
                    <Input value={iterationPrompt} onChange={(e) => setIterationPrompt(e.target.value)} placeholder="e.g., 'Make the conclusion stronger...'" required />
                    <Button type="submit" disabled={isReiterating} variant="secondary" className="bg-green-600 hover:bg-green-500">{isReiterating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Refine</Button>
                  </form>
                </div>
              ) : (
                <div className="text-center py-12 min-h-[50vh] flex flex-col justify-center items-center">
                  <p className="text-muted-foreground mb-4">Your script is empty. Let&apos;s create the first draft!</p>
                  <Button onClick={handleScriptGeneration} className="cta-button">
                    <FileText className="mr-2 h-4 w-4" />
                    Generate Script Outline
                  </Button>
                </div>
              )}
            </CardContent>
            {editableContent && (
              <CardFooter>
                <Button onClick={handleUpdate} disabled={isUpdating} className="cta-button">
                  {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Script Changes
                </Button>
              </CardFooter>
            )}
          </Card>
        </TabsContent>
        <TabsContent value="shorts" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>AI Shorts/Reels Scriptwriter</CardTitle>
              <CardContent className="pt-4 text-sm text-muted-foreground">
                This tool analyzes your main script to create a punchy,
                high-retention vertical video adaptation.
              </CardContent>
            </CardHeader>
            <CardContent>
              {isGeneratingShorts ? (
                <div className="flex justify-center items-center h-48">
                  <Loader2 className="h-8 w-8 animate-spin text-accent" />
                </div>
              ) : shortsScript ? (
                <div className="h-[50vh] flex flex-col gap-4">
                  <Textarea
                    value={shortsScript}
                    onChange={(e) => setShortsScript(e.target.value)}
                    className="flex-grow resize-none bg-background text-base h-full prose prose-invert max-w-none"
                  />
                  <form
                    onSubmit={handleShortsReiteration}
                    className="flex-shrink-0 flex gap-2"
                  >
                    <Input
                      value={shortsIterationPrompt}
                      onChange={(e) => setShortsIterationPrompt(e.target.value)}
                      placeholder="e.g., 'Make the hook even faster...'"
                      required
                    />
                    <Button
                      type="submit"
                      disabled={isReiteratingShorts}
                      variant="secondary"
                      className="bg-green-600 hover:bg-green-500"
                    >
                      {isReiteratingShorts && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Refine
                    </Button>
                  </form>
                </div>
              ) : (
                <div className="text-center py-12 min-h-[50vh] flex flex-col justify-center items-center">
                  <p className="text-muted-foreground mb-4">
                    Adapt your main script into a high-retention vertical video.
                  </p>
                  <Button
                    onClick={handleShortsGeneration}
                    disabled={isGeneratingShorts}
                    className="cta-button"
                  >
                    {isGeneratingShorts && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    <Film className="mr-2 h-4 w-4" />
                    Generate Shorts/Reels Script
                  </Button>
                </div>
              )}
            </CardContent>
            {shortsScript && (
              <CardFooter className="justify-between items-center">
                {shortsSaveSuccess && (
                  <p className="text-sm text-green-400 animate-fade-in">
                    Shorts script saved!
                  </p>
                )}
                <Button
                  onClick={handleSaveShorts}
                  disabled={isSavingShorts}
                  className="cta-button ml-auto"
                >
                  {isSavingShorts && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save Shorts Script
                </Button>
              </CardFooter>
            )}
          </Card>
        </TabsContent>
        {showApplause && (
        <TabsContent value="thumbnails" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>AI Thumbnail Strategist</CardTitle>
              <CardDescription>
                Generate and refine high-CTR thumbnail concepts for your video.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isGeneratingThumbs ? (
                <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin text-accent"/></div>
              ) : thumbnailIdeas.length > 0 ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {thumbnailIdeas.map((thumb, index) => (
                      <Card key={index} className="bg-background">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <ImageIcon className="w-5 h-5 text-accent"/> Concept {index + 1}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="font-semibold">{thumb.concept || 'Concept details missing.'}</p>
                          {/* --- THIS IS THE FIX --- */}
                          {/* We use optional chaining (?.) and a fallback to prevent crashes and show a useful message. */}
                          <p className="text-sm text-muted-foreground mt-2"><strong>Elements:</strong> {thumb.elements?.join(', ') || 'Not specified'}</p>
                          <p className="text-sm text-muted-foreground mt-1"><strong>Emotion:</strong> {thumb.emotion || 'Not specified'}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <form onSubmit={handleThumbnailReiteration} className="pt-6 border-t">
                    <Label className="text-base font-semibold">Refine Thumbnail Concepts</Label>
                    <div className="flex gap-2 mt-2">
                      <Input value={thumbIterationPrompt} onChange={(e) => setThumbIterationPrompt(e.target.value)} placeholder="e.g., 'Make them brighter and use a surprised face...'" required />
                      <Button type="submit" disabled={isReiteratingThumbs} variant="secondary" className="bg-green-600 hover:bg-green-500">
                        {isReiteratingThumbs && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Refine
                      </Button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="text-center py-12 min-h-[50vh] flex flex-col justify-center items-center">
                  <p className="text-muted-foreground mb-4">Get high-CTR thumbnail concepts to make your video stand out.</p>
                  <Button onClick={handleThumbnailGeneration} disabled={isGeneratingThumbs} className="cta-button">
                    {isGeneratingThumbs && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate Thumbnail Ideas
                  </Button>
                </div>
              )}
            </CardContent>
            {thumbnailIdeas.length > 0 && (
              <CardFooter className="justify-between items-center">
                {thumbsSaveSuccess && <p className="text-sm text-green-400 animate-fade-in">Thumbnail ideas saved!</p>}
                <Button onClick={handleSaveThumbnails} disabled={isSavingThumbs} className="cta-button ml-auto">
                  {isSavingThumbs && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Thumbnail Ideas
                </Button>
              </CardFooter>
            )}
          </Card>
        </TabsContent>
        )}
        <TabsContent value="audience" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>AI Audience Persona Generator</CardTitle>
              <CardContent className="pt-4 text-sm text-muted-foreground">
                Define and refine a hyper-specific persona for this video to
                guide your editing, packaging, and promotion.
              </CardContent>
            </CardHeader>
            <CardContent>
              {isDefiningAudience ? (
                <div className="flex justify-center items-center h-48">
                  <Loader2 className="h-8 w-8 animate-spin text-accent" />
                </div>
              ) : audiencePersona ? (
                <div className="h-[50vh] flex flex-col gap-4">
                  <Textarea
                    value={audiencePersona}
                    onChange={(e) => setAudiencePersona(e.target.value)}
                    className="flex-grow resize-none bg-background text-base h-full prose prose-invert max-w-none"
                  />
                  <form
                    onSubmit={handleAudienceReiteration}
                    className="flex-shrink-0 flex gap-2"
                  >
                    <Input
                      value={audienceIterationPrompt}
                      onChange={(e) =>
                        setAudienceIterationPrompt(e.target.value)
                      }
                      placeholder="e.g., 'Make this persona more focused on startups...'"
                      required
                    />
                    <Button
                      type="submit"
                      disabled={isReiteratingAudience}
                      variant="secondary"
                      className="bg-green-600 hover:bg-green-500"
                    >
                      {isReiteratingAudience && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Refine
                    </Button>
                  </form>
                </div>
              ) : (
                <div className="text-center py-12 min-h-[50vh] flex flex-col justify-center items-center">
                  <p className="text-muted-foreground mb-4">
                    Get a detailed breakdown of the ideal viewer for this
                    specific video.
                  </p>
                  <Button
                    onClick={handleAudienceDefinition}
                    disabled={isDefiningAudience}
                    className="cta-button"
                  >
                    {isDefiningAudience && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    <Users className="mr-2 h-4 w-4" />
                    Define Target Audience
                  </Button>
                </div>
              )}
            </CardContent>
            {audiencePersona && (
              <CardFooter className="justify-between items-center">
                {audienceSaveSuccess && (
                  <p className="text-sm text-green-400 animate-fade-in">
                    Audience persona saved!
                  </p>
                )}
                <Button
                  onClick={handleSaveAudience}
                  disabled={isSavingAudience}
                  className="cta-button ml-auto"
                >
                  {isSavingAudience && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save Audience Persona
                </Button>
              </CardFooter>
            )}
          </Card>
        </TabsContent>
        {showApplause && (
        <TabsContent value="seo" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>AI SEO Optimizer</CardTitle>
              <CardContent className="pt-4 text-sm text-muted-foreground">
                Generate a complete SEO package for your video to maximize
                discovery.
              </CardContent>
            </CardHeader>
            <CardContent>
              {isGeneratingSEO ? (
                <div className="flex justify-center items-center h-48">
                  <Loader2 className="h-8 w-8 animate-spin text-accent" />
                </div>
              ) : seoPack ? (
                <div className="space-y-6">
                  <div>
                    <Label className="text-base font-semibold">
                      Suggested Titles
                    </Label>
                    <div className="mt-2 space-y-2">
                      {seoPack.suggested_titles?.map((t, i) => (
                        <p
                          key={i}
                          className="text-sm p-3 bg-background rounded-md border"
                        >
                          {t}
                        </p>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-base font-semibold">
                      SEO Description
                    </Label>
                    <Textarea
                      value={seoPack.seo_description}
                      readOnly
                      className="text-sm mt-2 p-3 bg-background rounded-md border whitespace-pre-wrap h-40 resize-none"
                    />
                  </div>
                  <div>
                    <Label className="text-base font-semibold">Keywords</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {seoPack.keywords?.map((kw, i) => (
                        <span
                          key={i}
                          className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded-full"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-base font-semibold">Hashtags</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {seoPack.hashtags?.map((tag, i) => (
                        <span
                          key={i}
                          className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <form
                    onSubmit={handleSEOReiteration}
                    className="pt-6 border-t"
                  >
                    <Label className="text-base font-semibold">
                      Refine SEO Pack
                    </Label>
                    <div className="flex gap-2 mt-2">
                      <Input
                        value={seoIterationPrompt}
                        onChange={(e) => setSeoIterationPrompt(e.target.value)}
                        placeholder="e.g., 'Make the titles more intriguing...'"
                        required
                      />
                      <Button
                        type="submit"
                        disabled={isReiteratingSEO}
                        variant="secondary"
                        className="bg-green-600 hover:bg-green-500"
                      >
                        {isReiteratingSEO && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Refine
                      </Button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="text-center py-12 min-h-[50vh] flex flex-col justify-center items-center">
                  <p className="text-muted-foreground mb-4">
                    Get a complete SEO package to help your video get
                    discovered.
                  </p>
                  <Button
                    onClick={handleSEOGeneration}
                    disabled={isGeneratingSEO}
                    className="cta-button"
                  >
                    {isGeneratingSEO && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    <Search className="mr-2 h-4 w-4" />
                    Generate SEO Pack
                  </Button>
                </div>
              )}
            </CardContent>
            {seoPack && (
              <CardFooter className="justify-between items-center">
                {seoSaveSuccess && (
                  <p className="text-sm text-green-400 animate-fade-in">
                    SEO Pack saved!
                  </p>
                )}
                <Button
                  onClick={handleSaveSEO}
                  disabled={isSavingSEO}
                  className="cta-button ml-auto"
                >
                  {isSavingSEO && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save SEO Pack
                </Button>
              </CardFooter>
            )}
          </Card>
        </TabsContent>
        )}
        <TabsContent value="repurpose" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>AI Content Repurposer</CardTitle>
              <CardDescription>
                Turn your video script into engaging text-based content to
                maximize its reach.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isGeneratingRepurposed ? (
                <div className="flex justify-center items-center h-48">
                  <Loader2 className="h-8 w-8 animate-spin text-accent" />
                </div>
              ) : repurposedContent ? (
                <div className="space-y-4">
                  <Tabs defaultValue="linkedin" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="linkedin">
                        LinkedIn Article
                      </TabsTrigger>
                      <TabsTrigger value="twitter">
                        Twitter/X Thread
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent value="linkedin" className="mt-2">
                      <Textarea
                        value={repurposedContent.linkedin_article}
                        onChange={(e) =>
                          setRepurposedContent({
                            ...repurposedContent,
                            linkedin_article: e.target.value,
                          })
                        }
                        className="h-64 resize-none bg-background text-base prose prose-invert max-w-none"
                      />
                    </TabsContent>
                    <TabsContent value="twitter" className="mt-2">
                      <Textarea
                        value={repurposedContent.twitter_thread}
                        onChange={(e) =>
                          setRepurposedContent({
                            ...repurposedContent,
                            twitter_thread: e.target.value,
                          })
                        }
                        className="h-64 resize-none bg-background text-base prose prose-invert max-w-none"
                      />
                    </TabsContent>
                  </Tabs>
                  <form
                    onSubmit={handleRepurposeReiteration}
                    className="pt-6 border-t"
                  >
                    <Label className="text-base font-semibold">
                      Refine Repurposed Content
                    </Label>
                    <div className="flex gap-2 mt-2">
                      <Input
                        value={repurposeIterationPrompt}
                        onChange={(e) =>
                          setRepurposeIterationPrompt(e.target.value)
                        }
                        placeholder="e.g., 'Make the Twitter thread more provocative...'"
                        required
                      />
                      <Button
                        type="submit"
                        disabled={isReiteratingRepurposed}
                        variant="secondary"
                        className="bg-green-600 hover:bg-green-500"
                      >
                        {isReiteratingRepurposed && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Refine
                      </Button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="text-center py-12 min-h-[50vh] flex flex-col justify-center items-center">
                  <p className="text-muted-foreground mb-4">
                    Extend your video&apos;s reach by turning it into a LinkedIn
                    article and a Twitter thread.
                  </p>
                  <Button
                    onClick={handleRepurposeGeneration}
                    disabled={isGeneratingRepurposed}
                    className="cta-button"
                  >
                    {isGeneratingRepurposed && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    <Newspaper className="mr-2 h-4 w-4" />
                    Repurpose for Text
                  </Button>
                </div>
              )}
            </CardContent>
            {repurposedContent && (
              <CardFooter className="justify-between items-center">
                {repurposeSaveSuccess && (
                  <p className="text-sm text-green-400 animate-fade-in">
                    Content saved!
                  </p>
                )}
                <Button
                  onClick={handleSaveRepurposed}
                  disabled={isSavingRepurposed}
                  className="cta-button ml-auto"
                >
                  {isSavingRepurposed && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save Repurposed Content
                </Button>
              </CardFooter>
            )}
          </Card>
        </TabsContent>
        {showApplause && (
        <TabsContent value="social" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>AI Social Post Drafter</CardTitle>
              <CardDescription>
                Generate short, promotional posts to drive traffic to your main
                video.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isGeneratingSocial ? (
                <div className="flex justify-center items-center h-48">
                  <Loader2 className="h-8 w-8 animate-spin text-accent" />
                </div>
              ) : socialPosts ? (
                <div className="space-y-4">
                  <Tabs defaultValue="linkedin_post" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="linkedin_post">LinkedIn</TabsTrigger>
                      <TabsTrigger value="twitter_post">Twitter/X</TabsTrigger>
                    </TabsList>
                    <TabsContent value="linkedin_post" className="mt-2">
                      <Textarea
                        value={socialPosts.linkedin_post}
                        onChange={(e) =>
                          setSocialPosts({
                            ...socialPosts,
                            linkedin_post: e.target.value,
                          })
                        }
                        className="h-48 resize-none bg-background text-base prose prose-invert max-w-none"
                      />
                    </TabsContent>
                    <TabsContent value="twitter_post" className="mt-2">
                      <Textarea
                        value={socialPosts.twitter_post}
                        onChange={(e) =>
                          setSocialPosts({
                            ...socialPosts,
                            twitter_post: e.target.value,
                          })
                        }
                        className="h-48 resize-none bg-background text-base prose prose-invert max-w-none"
                      />
                    </TabsContent>
                  </Tabs>
                  <form
                    onSubmit={handleSocialPostsReiteration}
                    className="pt-6 border-t"
                  >
                    <Label className="text-base font-semibold">
                      Refine Social Posts
                    </Label>
                    <div className="flex gap-2 mt-2">
                      <Input
                        value={socialIterationPrompt}
                        onChange={(e) =>
                          setSocialIterationPrompt(e.target.value)
                        }
                        placeholder="e.g., 'Make the LinkedIn post more formal...'"
                        required
                      />
                      <Button
                        type="submit"
                        disabled={isReiteratingSocial}
                        variant="secondary"
                        className="bg-green-600 hover:bg-green-500"
                      >
                        {isReiteratingSocial && (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Refine
                      </Button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="text-center py-12 min-h-[40vh] flex flex-col justify-center items-center">
                  <p className="text-muted-foreground mb-4">
                    Generate short, punchy posts to promote your video on social
                    media.
                  </p>
                  <Button
                    onClick={handleSocialPostsGeneration}
                    disabled={isGeneratingSocial}
                    className="cta-button"
                  >
                    {isGeneratingSocial && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    <Send className="mr-2 h-4 w-4" />
                    Draft Social Posts
                  </Button>
                </div>
              )}
            </CardContent>
            {socialPosts && (
              <CardFooter className="justify-between items-center">
                {socialSaveSuccess && (
                  <p className="text-sm text-green-400 animate-fade-in">
                    Social posts saved!
                  </p>
                )}
                <Button
                  onClick={handleSaveSocialPosts}
                  disabled={isSavingSocial}
                  className="cta-button ml-auto"
                >
                  {isSavingSocial && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save Social Posts
                </Button>
              </CardFooter>
            )}
          </Card>
        </TabsContent>
        )}
        {showApplause && (
        <TabsContent value="pitch" className="mt-4">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>AI Sponsorship Pitch Drafter</CardTitle>
              <CardDescription>
                Turn your content idea into a professional sponsorship pitch
                email to send to brands.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isGeneratingPitch ? (
                <div className="flex justify-center items-center h-48">
                  <Loader2 className="h-8 w-8 animate-spin text-accent" />
                </div>
              ) : pitchEmail ? (
                <div className="h-[50vh] flex flex-col gap-4">
                  <Textarea
                    value={pitchEmail}
                    onChange={(e) => setPitchEmail(e.target.value)}
                    className="flex-grow resize-none bg-background text-base h-full prose prose-invert max-w-none"
                  />
                  <form
                    onSubmit={handlePitchReiteration}
                    className="flex-shrink-0 flex gap-2"
                  >
                    <Input
                      value={pitchIterationPrompt}
                      onChange={(e) => setPitchIterationPrompt(e.target.value)}
                      placeholder="e.g., 'Make the tone more confident...'"
                      required
                    />
                    <Button
                      type="submit"
                      disabled={isReiteratingPitch}
                      variant="secondary"
                      className="bg-green-600 hover:bg-green-500"
                    >
                      {isReiteratingPitch && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Refine
                    </Button>
                  </form>
                </div>
              ) : (
                <div className="text-center py-12 min-h-[50vh] flex flex-col justify-center items-center">
                  <p className="text-muted-foreground mb-4">
                    Generate a compelling, professional email to pitch this
                    video idea to potential sponsors.
                  </p>
                  <Button
                    onClick={handlePitchGeneration}
                    disabled={isGeneratingPitch}
                    className="cta-button"
                  >
                    {isGeneratingPitch && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    <Mail className="mr-2 h-4 w-4" />
                    Draft Pitch Email
                  </Button>
                </div>
              )}
            </CardContent>
            {pitchEmail && (
              <CardFooter className="justify-between items-center">
                {pitchSaveSuccess && (
                  <p className="text-sm text-green-400 animate-fade-in">
                    Pitch email saved!
                  </p>
                )}
                <Button
                  onClick={handleSavePitch}
                  disabled={isSavingPitch}
                  className="cta-button ml-auto"
                >
                  {isSavingPitch && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Save Pitch Email
                </Button>
              </CardFooter>
            )}
          </Card>
        </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
