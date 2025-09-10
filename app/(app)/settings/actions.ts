"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// Define a type for the profile data we expect from the form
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
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in to update your profile." };
  }

  console.log(`[Server Action] Updating profile for user: ${user.id}`);

  const { error } = await supabase
    .from('profiles')
    .update({
      username: profileData.username,
      inferred_niche: profileData.inferred_niche,
      inferred_audience: profileData.inferred_audience,
      content_pillars: profileData.content_pillars,
      tone_of_voice: profileData.tone_of_voice,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id); // Ensure we only update the logged-in user's profile

  if (error) {
    console.error("Error updating profile:", error);
    return { error: "Could not update your profile." };
  }

  // CRITICAL: Revalidate paths
  // This tells Next.js to clear the cache for these pages, so when the user
  // navigates to them, they will see the fresh, updated data.
  revalidatePath('/dashboard');
  revalidatePath('/settings');

  console.log(`[Server Action] Profile updated successfully for user: ${user.id}`);
  
  return {}; // Return an empty object on success
}