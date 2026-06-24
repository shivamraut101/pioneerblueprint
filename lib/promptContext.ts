import type {
  FounderCore,
  Goal,
  ContentProfile,
  LanguagePrefs,
} from "@/lib/actions/founder/types";

export interface ProfileContext {
  content_languages?: string | string[];
  dialect?: string;
  region?: string;
  tone_of_voice?: string;
  [key: string]: unknown;
}

export function buildLanguageInstructions(profile: ProfileContext) {
    const languages = Array.isArray(profile.content_languages) ? profile.content_languages : [profile.content_languages];
    const mainLang = languages?.[0] || "English";
    const dialect = profile.dialect || "";
    const region = profile.region || "";
    const tone = profile.tone_of_voice || "";
    const emojis = (tone.match(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}]/gu) || []).join(" ");
  
    let instructions = "";
    let example = "";
  
    // Language-first instructions
    if (mainLang === "Hindi") {
      instructions += `- Write every output in Hindi, using a friendly, informal tone as people naturally speak. Avoid robotic/formal sentences.`;
      example =
        '## 🚀 ट्रेंड स्पॉटलाइट: "देसी स्किनिमलिज़्म"\n"देखो यार, आजकल सब लोग नैचुरल स्किन को लेकर बड़े क्रेज़ी हो गए हैं। मेकअप कम, अपना ख्याल ज्यादा! #DesiSkinimalism इंस्टा पर धूम मचा रहा है।"';
    } else if (mainLang === "Hinglish" || mainLang === "hi_en") {
      instructions += `- Write every output in Hinglish (mix Hindi and English). Use the same tone and style as YouTubers talk to their audience—chilled out, relatable, full of expressions and real-life words.`;
      example =
        `## 🚀 Trend Spotlight: "Desi Skinimalism" ( देसी स्किनिमलिज़्म )\n"Are bhai, ab sabko asli beauty dikhani hai! Makeup kam, skin care zyada. Dekh lo #DesiSkinimalism Instagram pe full trend kar raha hai. Apne bhi try karo, mast results aayenge!"`;
    } else if (mainLang === "English") {
      instructions += `- Write every output in English, but use casual, friendly sentences like a real creator talking to their viewers.`;
      example =
        `## 🚀 Trend Spotlight: "Desi Skinimalism"\n"Hey fam, everyone's going crazy for natural skin vibes these days. Less makeup, more self-care! Trust me, #DesiSkinimalism is blowing up on Insta."`;
    } else {
      instructions += `- Write every output in ${mainLang}, using expressions and slang the audience uses in daily life.`;
      example =
        `## 🚀 Trend Spotlight: "Desi Skinimalism"\n[Write in ${mainLang} with a natural, everyday style, using local idioms.]`;
    }
  
    // Dialect
    if (dialect && dialect !== "None") {
      instructions += `\n- Throw in some ${dialect} slang or catchphrases if possible, to make it feel local and personal.`;
      if (dialect === "Bhopali Hindi") {
        example += `\n"Arey wah! Chamatkar ho gaya! Bilkul asli Bhopali style mein, ekdum mast."`;
      }
      // More dialects can be added here
    }
  
    // Region
    if (region) {
      instructions += `\n- For hooks and video titles, use words and references popular in ${region}.`;
    }
  
    // Gentle personalization at the end (optional)
    if (tone) {
      instructions += `\n- Match this creator's vibe: ${tone}.`;
    }
    if (emojis) {
      instructions += `\n- Sprinkle in emojis like these for extra expressiveness: ${emojis}.`;
    }
  
    instructions += `\n\n**Example (write like this):**\n${example}`;
    return instructions;
  }

// --- Founder OS prompt context (Phase 2) -----------------------------------
// Bridges the rich founder_model into the existing generators. The language
// layer (buildLanguageInstructions) stays byte-for-byte the same — we just feed
// it an adapter built from the model, preserving the Hindi/Hinglish/dialect wedge.

const HORIZON_RANK: Record<Goal["horizon"], number> = {
  quarter: 0,
  year: 1,
  "3_year": 2,
  decade: 3,
};

// Map the founder's core (language prefs + tone) onto the flat ProfileContext
// shape buildLanguageInstructions already understands — zero edits to the wedge.
export function toProfileContext(core: FounderCore | null): ProfileContext {
  const cp: ContentProfile = core?.context?.content_profile ?? {};
  const prefs: LanguagePrefs = core?.context?.prefs ?? {};
  return {
    content_languages: prefs.content_languages ?? undefined,
    dialect: prefs.dialect ?? undefined,
    region: prefs.region ?? undefined,
    tone_of_voice: cp.tone ?? undefined,
  };
}

// The nearest active goal (quarter -> decade). Content is the funnel, so a new
// piece binds to the closest active goal unless the founder picks another.
export function nearestActiveGoalId(goals: Goal[]): string | null {
  const active = goals
    .filter((g) => g.status === "active")
    .sort((a, b) => HORIZON_RANK[a.horizon] - HORIZON_RANK[b.horizon]);
  return active[0]?.id ?? null;
}

// The system-prompt block that grounds generation in WHO this founder is and
// forces the "founders or applause?" test. Prepended to every generator prompt.
export function buildFounderPromptContext(
  core: FounderCore | null,
  goals: Goal[] = []
): string {
  if (!core) return "";
  const cp: ContentProfile = core.context?.content_profile ?? {};
  const ladder = goals
    .filter((g) => g.status === "active")
    .sort((a, b) => HORIZON_RANK[a.horizon] - HORIZON_RANK[b.horizon])
    .map((g) => `  - [${g.horizon}] ${g.title}`)
    .join("\n");
  const northStar = core.north_star_metric || "Qualified Reach";

  return `**WHO THIS FOUNDER IS — content must serve THIS person's funnel, not generic virality:**
- Core capability: ${core.core_capability || "—"}
- Positioning (the "only"): ${core.positioning || "—"}
- Vision: ${core.vision || "—"}
- Current focus: ${core.current_focus || "—"}
- North-star metric: ${northStar}${cp.niche ? `\n- Niche: ${cp.niche}` : ""}${cp.audience ? `\n- Audience: ${cp.audience}` : ""}${Array.isArray(cp.pillars) && cp.pillars.length ? `\n- Content pillars: ${cp.pillars.join(", ")}` : ""}

**THE GOAL LADDER — every piece must ladder to one of these:**
${ladder || "  - (no active goals yet)"}

**THE "FOUNDERS OR APPLAUSE?" TEST (non-negotiable):**
Content is the funnel, not the product. Every idea must move the audience toward the north-star metric (${northStar}) — pull in the right people and convert creators into founders. Reject pure-applause ideas (vanity virality that wins views but no qualified reach). Classify each idea's "bar":
- "top": broad-reach / awareness (acceptable applause ONLY if it still ladders to the goal)
- "bottom": high-intent / conversion that deepens trust and pulls qualified founders toward the offer/newsletter
And give a short "funnel_objective" (e.g. "awareness", "credibility", "newsletter conversion").`;
}