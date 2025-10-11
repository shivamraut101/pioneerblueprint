export async function spotTrend(
  topic?: string
): Promise<{ data?: string; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { return { error: "You must be logged in." }; }

  // Fetch the user's profile for personalization
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return {
      error: "Your profile could not be found. Please try re-onboarding.",
    };
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    const model = genAI.getGenerativeModel({ model: process.env.AI_MODEL || "gemini-2.5-flash" });

    // Personalize the prompt using profile data
    const topicClause = topic ? `related to the topic of "${topic}"` : '';
    const prompt = `
      **SYSTEM INSTRUCTION:**
      You are a world-class Indian creator economy analyst with deep expertise in digital marketing trends, brand partnerships, and the Indian content ecosystem. You have access to real-time data and understand the nuances of the Indian market across tier-1, tier-2, and tier-3 cities.

      **CREATOR PROFILE ANALYSIS:**
      - Primary Niche: ${profile.inferred_niche}
      - Content Pillars: ${profile.content_pillars.join(", ")}
      - Brand Voice: ${profile.tone_of_voice}
      - Target Demographics: ${profile.inferred_audience}
      
      **MISSION:**
      Identify ONE high-impact, emerging trend in the Indian creator economy ${topicClause} that represents a clear monetization opportunity for this specific creator. Focus on trends that are:
      - Currently gaining momentum (last 30-60 days)
      - Aligned with the creator's existing content pillars
      - Actionable within the next 3-6 months
      - Backed by real market data or case studies

      **RESPONSE FORMAT:**
      Structure your analysis using this exact format:

      ## 🚀 Trend Spotlight: [Compelling Trend Name]

      ### What's Happening Right Now
      [2-3 sentences explaining the trend with specific data points, statistics, or real examples from Indian creators/brands. Include timeline context and momentum indicators.]

      ### Market Intelligence
      **Current Market Size/Growth:** [Specific numbers or percentages if available]
      **Key Players:** [Name 2-3 brands/creators already capitalizing on this]
      **Geographic Focus:** [Which Indian markets/cities are leading this trend]

      ### Personalized Opportunity Assessment
      **Direct Impact on Your Channel:**
      - 💰 **Revenue Potential:** [Specific monetization avenue tied to their niche]
      - 📈 **Growth Leverage:** [How this trend can accelerate their channel growth]
      - 🎯 **Audience Alignment:** [Why their specific audience will respond to this trend]

      **Brand Partnership Angles:**
      - [Specific type of brand/industry that would sponsor this content]
      - [Estimated partnership value range or collaboration format]
      - [Unique positioning advantage for this creator]

      ### Competitive Landscape
      **First-Mover Advantage:** [What window of opportunity exists]
      **Saturation Risk:** [Timeline before market becomes crowded]

      ### Immediate Action Plan
      1. **Week 1-2:** [Specific first step]
      2. **Week 3-4:** [Content creation milestone]
      3. **Month 2-3:** [Partnership outreach strategy]

      ### 🔥 Viral Video Concept
      **Title:** "[High-CTR title optimized for Indian audience]"
      **Hook Strategy:** [First 3-second hook idea]
      **Value Proposition:** [Key takeaway for viewers]

      **Pro Tip:** [One actionable insider insight or lesser-known opportunity within this trend]
    `;
    const result = await model.generateContent(prompt);
    return { data: result.response.text() };
  } catch (error) {
    console.error("Error spotting trend:", error);
    return { error: "Failed to spot a new trend." };
  }
}