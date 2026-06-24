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