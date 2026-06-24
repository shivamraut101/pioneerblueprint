import { redirect } from "next/navigation";
import { getFounderCore } from "@/lib/actions/founder/model";
import LanguagePreference from "../onboarding/LanguagePreference";

// Language Preferences for the Settings page (Server Component).
// Reads prefs out of the Founder OS "You" model (context.prefs).
export default async function LanguagePreferencesSection() {
  const { data: core, error } = await getFounderCore();
  if (error) {
    redirect("/login");
  }
  if (!core) {
    redirect("/onboarding");
  }

  const prefs = core.context?.prefs ?? {};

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
          initialRegion={prefs.region ?? undefined}
          initialContentLanguages={prefs.content_languages ?? undefined}
          initialDialect={prefs.dialect ?? undefined}
          initialAppLanguage={prefs.app_language ?? undefined}
          submitLabel="Save Preferences"
        />
      </main>
    </div>
  );
}
