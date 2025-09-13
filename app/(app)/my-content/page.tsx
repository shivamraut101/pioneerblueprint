"use client";

import { useState, useEffect } from 'react';
import { getSavedContent } from '@/app/(app)/dashboard/actions';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Loader2, BookMarked } from 'lucide-react';
import Link from 'next/link'; // Import the Link component

type SavedContent = {
  id: string;
  source_idea_title: string;
  source_idea_description?: string | null;
  content: string;
  created_at: string;
};

export default function MyContentPage() {
  const [contents, setContents] = useState<SavedContent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadContent = async () => {
      const result = await getSavedContent();
      if (result.data) {
        setContents(result.data as SavedContent[]);
      }
      setIsLoading(false);
    };
    loadContent();
  }, []);

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><Loader2 className="h-8 w-8 animate-spin text-accent" /></div>;
  }

  return (
    <div className="animate-fade-in">
      <header className="mb-12">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">My Saved Content</h1>
        <p className="mt-4 text-lg text-gray-400">Your personal library of AI-generated and refined script outlines. Select a project to enter its workspace.</p>
      </header>
      
      <main>
        {contents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {contents.map((item) => (
              // --- CHANGED: The Card is now wrapped in a Link ---
              <Link href={`/my-content/${item.id}`} key={item.id}>
                <Card className="bg-card border-border hover:border-accent transition-colors h-full flex flex-col">
                  <CardHeader>
                    <CardTitle className="flex items-start gap-3">
                      <BookMarked className="w-6 h-6 text-black flex-shrink-0 mt-1" />
                      <span>{item.source_idea_title}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-grow">
                    <p className="text-sm text-muted-foreground line-clamp-4">{item.source_idea_description ?? item.content}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-8 rounded-2xl bg-card border-2 border-dashed border-border">
            <h2 className="text-2xl font-bold text-white">Your Library is Empty</h2>
            <p className="text-muted-foreground mt-2">Head over to the AI Content Lab to generate and save your first script.</p>
          </div>
        )}
      </main>
    </div>
  );
}