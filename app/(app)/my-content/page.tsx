"use client";

import { useState, useEffect } from 'react';
import { getContentPieces } from '@/lib/actions/founder/model';
import type { ContentPiece } from '@/lib/actions/founder/types';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Loader2, BookMarked } from 'lucide-react';
import Link from 'next/link';

export default function MyContentPage() {
  const [contents, setContents] = useState<ContentPiece[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadContent = async () => {
      const result = await getContentPieces();
      if (result.data) {
        setContents(result.data);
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
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">My Content</h1>
        <p className="mt-4 text-lg text-gray-400">Your content pieces — each tied to a goal and its place in the funnel. Select one to enter its workspace.</p>
      </header>

      <main>
        {contents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {contents.map((item) => {
              const description =
                typeof item.metadata?.description === 'string' ? item.metadata.description : '';
              return (
                <Link href={`/my-content/${item.id}`} key={item.id}>
                  <Card className="bg-card border-border hover:border-accent transition-colors h-full flex flex-col">
                    <CardHeader>
                      <CardTitle className="flex items-start gap-3">
                        <BookMarked className="w-6 h-6 text-accent flex-shrink-0 mt-1" />
                        <span>{item.title}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex-grow">
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        {item.bar && (
                          <span className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border ${item.bar === 'bottom' ? 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10' : 'border-sky-500/40 text-sky-300 bg-sky-500/10'}`}>
                            {item.bar === 'bottom' ? 'Bottom · convert' : 'Top · reach'}
                          </span>
                        )}
                        {item.funnel_objective && (
                          <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border border-purple-500/40 text-purple-200 bg-purple-500/10">
                            {item.funnel_objective}
                          </span>
                        )}
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border border-white/15 text-gray-300 bg-white/5">
                          {item.status}
                        </span>
                      </div>
                      {description && (
                        <p className="text-sm text-muted-foreground line-clamp-4">{description}</p>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 px-8 rounded-2xl bg-card border-2 border-dashed border-border">
            <h2 className="text-2xl font-bold text-foreground">Your Library is Empty</h2>
            <p className="text-muted-foreground mt-2">Head over to the Content Lab to generate and save your first idea.</p>
          </div>
        )}
      </main>
    </div>
  );
}
