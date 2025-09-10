import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error || !profile) {
    redirect('/onboarding');
  }

  return (
    <div>
      <header className="mb-12">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
          Dashboard
        </h1>
        <p className="mt-4 text-lg text-gray-400">Welcome back, @{profile.username || user.email}! This is your strategic overview.</p>
      </header>

      <main>
          <div className="p-8 rounded-2xl bg-white/5 border border-gray-700">
            <h2 className="text-2xl font-bold text-white mb-6">Your AI-Generated Channel Profile</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 text-left">
                <div>
                    <p className="font-semibold text-indigo-400 mb-1">Your Inferred Niche:</p>
                    <p className="text-gray-300 text-lg">{profile.inferred_niche}</p>
                </div>
                 <div>
                    <p className="font-semibold text-indigo-400 mb-1">Your Likely Audience:</p>
                    <p className="text-gray-300">{profile.inferred_audience}</p>
                </div>
                <div>
                    <p className="font-semibold text-indigo-400 mb-1">Your Core Content Pillars:</p>
                    <ul className="list-disc list-inside text-gray-300 space-y-1">
                        {profile.content_pillars?.map((pillar: string) => <li key={pillar}>{pillar}</li>)}
                    </ul>
                </div>
                <div>
                    <p className="font-semibold text-indigo-400 mb-1">Your Tone of Voice:</p>
                    <p className="text-gray-300">{profile.tone_of_voice}</p>
                </div>
            </div>
          </div>
      </main>
    </div>
  );
}