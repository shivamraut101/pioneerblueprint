"use server";

import { redirect } from "next/navigation";
import { savePrefs } from "@/lib/actions/founder/model";

export async function saveLanguagePreferences(formData: FormData) {
  // Parse form fields
  const region = formData.get("region") as string;
  const content_languages_raw = formData.get("content_languages") as string;
  const dialect_raw = formData.get("dialect") as string;
  const custom_dialect = formData.get("custom_dialect") as string;
  const app_language = formData.get("app_language") as string;

  const content_languages = content_languages_raw
    ? content_languages_raw.split(",").map((l) => l.trim()).filter(Boolean)
    : [];

  const dialect =
    dialect_raw === "Other" && custom_dialect
      ? custom_dialect
      : dialect_raw === "no-dialect"
      ? ""
      : dialect_raw;

  if (!region || !app_language || content_languages.length === 0) {
    return { error: "Missing required fields." };
  }

  // Persist into the Founder OS "You" model (context.prefs).
  const res = await savePrefs({ region, content_languages, dialect, app_language });
  if (res.error) {
    return { error: res.error };
  }

  redirect("/founder");
}
