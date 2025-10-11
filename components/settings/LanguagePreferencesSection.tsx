import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import LanguagePreference from "../onboarding/LanguagePreference";

// Server Component for Language Preferences in Settings
export default async function LanguagePreferencesSection() {
  // Create a Supabase client for server-side auth
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // If not logged in, redirect to login
  if (!user) {
    redirect('/login');
  }

  // Fetch the user's current profile to pass to the form
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  // If no profile, redirect to onboarding
  if (!profile) {
    redirect('/onboarding');
  }

  // Render the interactive client form with profile data
  return (
    <div className="animate-fade-in">
      <header className="mb-8">
        <h2 className="text-2xl font-bold text-white">Language & Audience Preferences</h2>
        <p className="mt-2 text-gray-400">
          Edit your language, region, dialect, and app language settings.
        </p>
      </header>
      <main>
      <LanguagePreference
    initialRegion={profile.region}
    initialContentLanguages={profile.content_languages}
    initialDialect={profile.dialect}
    initialAppLanguage={profile.app_language}
    submitLabel="Save Preferences"
    // Optionally pass onSubmit, loading, error handlers
/>
      </main>
    </div>
  );
}