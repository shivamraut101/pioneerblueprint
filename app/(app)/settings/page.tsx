import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SettingsForm } from "@/components/SettingsForm";

// This is the main Server Component for the settings page
export default async function SettingsPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login');
    }

    // Fetch the user's current profile to pass to the form
    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
    
    if (!profile) {
        // If for some reason there is no profile, send them to onboarding to create one
        redirect('/onboarding');
    }

    return (
        <div className="animate-fade-in">
            <header className="mb-12">
                <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
                    Profile & Settings
                </h1>
                <p className="mt-4 text-lg text-gray-400">
                    Manage your account and customize your AI&apos;s personality.
                </p>
            </header>
            
            <main>
                {/* We render the interactive client component, passing the server-fetched data as a prop */}
                <SettingsForm profile={profile} />

                {/* We will add the Account Management (e.g., change password) section here later */}
            </main>
        </div>
    );
}