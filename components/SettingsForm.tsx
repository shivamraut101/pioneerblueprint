"use client";

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from 'lucide-react';
// 1. Import our new server action
import { updateProfile } from '@/app/(app)/settings/actions';

type Profile = {
    username: string | null;
    inferred_niche: string | null;
    inferred_audience: string | null;
    content_pillars: string[] | null;
    tone_of_voice: string | null;
};

export function SettingsForm({ profile }: { profile: Profile }) {
    const [username, setUsername] = useState(profile.username || '');
    const [niche, setNiche] = useState(profile.inferred_niche || '');
    const [audience, setAudience] = useState(profile.inferred_audience || '');
    const [pillars, setPillars] = useState(profile.content_pillars?.join('\n') || '');
    const [tone, setTone] = useState(profile.tone_of_voice || '');
    const [isSaving, setIsSaving] = useState(false);
    const [successMessage, setSuccessMessage] = useState(''); // For user feedback

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsSaving(true);
        setSuccessMessage('');

        // 2. Prepare the data and call the server action
        const result = await updateProfile({
            username,
            inferred_niche: niche,
            inferred_audience: audience,
            content_pillars: pillars.split('\n').filter(p => p.trim() !== ''), // Split by line and remove empty lines
            tone_of_voice: tone,
        });

        setIsSaving(false);

        if (result.error) {
            alert(result.error);
        } else {
            // 3. Show a success message and clear it after a few seconds
            setSuccessMessage('Profile saved successfully!');
            setTimeout(() => {
                setSuccessMessage('');
            }, 3000);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <Card className="bg-card border-border">
                <CardHeader>
                    <CardTitle>Your AI Profile</CardTitle>
                    <CardDescription>
                        This information is used by the AI to generate hyper-personalized content. You can edit it at any time to refine your strategy.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="username">Username</Label>
                        <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="niche">Inferred Niche</Label>
                        <Input id="niche" value={niche} onChange={(e) => setNiche(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="audience">Likely Audience</Label>
                        <Textarea id="audience" value={audience} onChange={(e) => setAudience(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="pillars">Core Content Pillars (one per line)</Label>
                        <Textarea id="pillars" value={pillars} onChange={(e) => setPillars(e.target.value)} rows={5} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="tone">Tone of Voice</Label>
                        <Input id="tone" value={tone} onChange={(e) => setTone(e.target.value)} />
                    </div>
                </CardContent>
                <CardFooter className="flex justify-between items-center">
                    <Button type="submit" disabled={isSaving} className="cta-button">
                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </Button>
                    {successMessage && (
                        <p className="text-sm text-green-400 animate-fade-in">{successMessage}</p>
                    )}
                </CardFooter>
            </Card>
        </form>
    );
}