import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SettingsForm } from "@/components/settings/SettingsForm";

// Profile Section for the modular Settings page (Server Component)
export default async function ProfileSection() {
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

  // Render the settings form with profile data
  return (
    <div className="animate-fade-in">
      <header className="mb-8">
        <h2 className="text-2xl font-bold text-white">Profile & Settings</h2>
        <p className="mt-2 text-gray-400">
          Manage your account and customize your AI&apos;s personality.
        </p>
      </header>
      <main>
        {/* Pass the server-fetched profile to the interactive client component */}
        <SettingsForm profile={profile} />
        {/* Add Account Management (change password, etc.) below if needed */}
      </main>
    </div>
  );
}