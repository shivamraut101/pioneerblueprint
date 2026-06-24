"use server";

import { saveContentProfile } from "@/lib/actions/founder/model";

// Shape the SettingsForm sends (legacy field names kept for the form contract).
type ProfileData = {
    username: string;
    inferred_niche: string;
    inferred_audience: string;
    content_pillars: string[];
    tone_of_voice: string;
};

export async function updateProfile(
  profileData: ProfileData
): Promise<{ error?: string }> {
  // Writes into founder_model.context.content_profile (revalidates /founder + /settings).
  const res = await saveContentProfile({
    username: profileData.username,
    niche: profileData.inferred_niche,
    audience: profileData.inferred_audience,
    pillars: profileData.content_pillars,
    tone: profileData.tone_of_voice,
  });
  if (res.error) {
    return { error: res.error };
  }
  return {};
}
