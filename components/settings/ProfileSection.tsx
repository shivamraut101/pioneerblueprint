import { redirect } from "next/navigation";
import { getFounderCore } from "@/lib/actions/founder/model";
import { SettingsForm } from "@/components/settings/SettingsForm";

// Profile Section for the modular Settings page (Server Component).
// Reads the content profile out of the Founder OS "You" model.
export default async function ProfileSection() {
  const { data: core, error } = await getFounderCore();
  if (error) {
    redirect("/login");
  }
  if (!core) {
    // No model row yet → send them through onboarding to create one.
    redirect("/onboarding");
  }

  const cp = core.context?.content_profile ?? {};
  const profile = {
    username: cp.username ?? null,
    inferred_niche: cp.niche ?? null,
    inferred_audience: cp.audience ?? null,
    content_pillars: cp.pillars ?? null,
    tone_of_voice: cp.tone ?? null,
  };

  return (
    <div className="animate-fade-in">
      <header className="mb-8">
        <h2 className="text-2xl font-bold text-white">Profile & Settings</h2>
        <p className="mt-2 text-gray-400">
          Manage your account and customize your AI&apos;s personality.
        </p>
      </header>
      <main>
        <SettingsForm profile={profile} />
      </main>
    </div>
  );
}
