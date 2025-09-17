"use client";

import { useState, useEffect } from "react";
import { getSavedSlates, deleteStrategicSlate } from "@/app/(app)/dashboard/actions";
import { SlateGenerator } from "@/components/SlateGenerator";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Loader2, Trash2 } from "lucide-react";

// Types
type Idea = { title: string; description: string; category: 'E' | 'C' | 'G' };
type Slate = { evergreen: Idea[]; growth: Idea[]; controversial: Idea[]; };
type StrategicSlate = {
  id: string;
  topic: string;
  created_at: string;
  slate_data: Slate;
};

export default function ECGStrategyPage() {
  const [savedSlates, setSavedSlates] = useState<StrategicSlate[]>([]);
  const [isLoadingSlates, setIsLoadingSlates] = useState(true);
  const [activeTopic, setActiveTopic] = useState('');
  const [activeSlate, setActiveSlate] = useState<Slate | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    const loadSlates = async () => {
      const result = await getSavedSlates();
      if (result.data) {
        setSavedSlates(result.data as StrategicSlate[]);
      } else if (result.error) {
        alert(result.error);
      }
      setIsLoadingSlates(false);
    };
    loadSlates();
  }, []);

  const handleViewSlate = (slateToView: StrategicSlate) => {
    setActiveTopic(slateToView.topic);
    setActiveSlate(slateToView.slate_data);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSlate = async (slateId: string) => {
    const result = await deleteStrategicSlate(slateId);
    if (result.error) {
      alert(result.error);
    } else {
      setSavedSlates(currentSlates => currentSlates.filter(slate => slate.id !== slateId));
    }
  };

  return (
    <div className="bg-white min-h-screen rounded-2xl py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-12">
        <div>
          <header className="mb-8 text-center">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight">ECG Strategy Hub</h1>
            <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
              Create or revisit vibrant content slates for YouTube & Instagram using the Evergreen, Controversial, and Growth framework.
            </p>
          </header>
          <main>
            <SlateGenerator 
              activeTopic={activeTopic}
              onTopicChange={setActiveTopic}
              activeSlate={activeSlate}
              onSlateGenerated={setActiveSlate}
              isLoading={isGenerating}
              setIsLoading={setIsGenerating}
            />
          </main>
        </div>
        <div>
          <header className="mb-8 text-center">
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">My Saved Slates</h2>
            <p className="mt-2 text-lg text-gray-600 max-w-2xl mx-auto">
              Revisit and refine your previously generated content slates for your next viral hit.
            </p>
          </header>
          <main>
            {isLoadingSlates ? (
              <div className="flex items-center justify-center h-24">
                <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
              </div>
            ) : savedSlates.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedSlates.map((slate) => (
                  <Card key={slate.id} className="bg-white border-gray-200 shadow-md hover:shadow-lg rounded-2xl flex flex-col transition-shadow duration-300">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-xl font-semibold text-gray-900">{slate.topic}</CardTitle>
                      <CardDescription className="text-gray-500">
                        Saved on: {new Date(slate.created_at).toLocaleDateString()}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-grow text-gray-600 text-sm">
                      <p>{slate.slate_data.evergreen.length} Evergreen, {slate.slate_data.growth.length} Growth, {slate.slate_data.controversial.length} Trend Latching ideas</p>
                    </CardContent>
                    <CardFooter className="flex items-center gap-3">
                      <Button 
                        variant="outline" 
                        className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white border-none rounded-lg font-semibold transition-all duration-300"
                        onClick={() => handleViewSlate(slate)}
                      >
                        View / Edit
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            size="icon" 
                            className="flex-shrink-0 bg-red-100 text-red-600 hover:bg-red-200 hover:text-red-700 rounded-lg transition-all duration-300"
                            aria-label="Delete slate"
                          >
                            <Trash2 className="h-5 w-5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="bg-white border-gray-200 rounded-2xl shadow-lg">
                          <AlertDialogHeader>
                            <AlertDialogTitle className="text-xl font-bold text-gray-900">Delete Content Slate?</AlertDialogTitle>
                            <AlertDialogDescription className="text-gray-600">
                              This will permanently delete the slate &quot;{slate.topic}&quot;. This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter className="gap-3">
                            <AlertDialogCancel className="bg-gray-100 text-gray-900 hover:bg-gray-200 rounded-lg font-semibold">
                              Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction 
                              onClick={() => handleDeleteSlate(slate.id)}
                              className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg font-semibold"
                            >
                              Delete Slate
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center text-lg">No saved slates yet. Generate one above to get started!</p>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}