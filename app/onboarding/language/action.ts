"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function saveLanguagePreferences(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be logged in to save preferences." };
  }

  // Parse form fields
  const region = formData.get("region") as string;
  const content_languages_raw = formData.get("content_languages") as string;
  const dialect_raw = formData.get("dialect") as string;
  const custom_dialect = formData.get("custom_dialect") as string;
  const app_language = formData.get("app_language") as string;

  // Parse content_languages correctly
  const content_languages = content_languages_raw
    ? content_languages_raw.split(",").map(l => l.trim()).filter(Boolean)
    : [];

  // Handle dialect
  const dialect = (dialect_raw === "Other" && custom_dialect) ? custom_dialect : (dialect_raw === "no-dialect" ? "" : dialect_raw);

  if (!region || !app_language || content_languages.length === 0) {
    return { error: "Missing required fields." };
  }

  // Update user profile in Supabase
  const { error } = await supabase
    .from("profiles")
    .update({
      region,
      content_languages,
      dialect,
      app_language,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }
  
  // Redirect to next onboarding step or dashboard
  redirect("/dashboard");
}