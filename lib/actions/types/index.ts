export type Idea = {
  title: string;
  description: string;
  category?: 'E' | 'C' | 'G';
  // Phase 2: every idea carries its funnel framing so generation -> save can
  // tie the content_piece to a goal + funnel_objective + barbell bar.
  bar?: 'top' | 'bottom';
  funnel_objective?: string;
  goal_id?: string;
  pillar?: string;
};

export type Slate = {
  evergreen: Idea[];
  growth: Idea[];
  controversial: Idea[];
};

export type ThumbnailIdea = {
  concept: string;
  elements: string[];
  emotion: string;
};

export type SEOPack = {
  suggested_titles: string[];
  seo_description: string;
  keywords: string[];
  hashtags: string[];
};

export type RepurposedContent = {
  linkedin_article: string;
  twitter_thread: string;
};

export type SocialPosts = {
  linkedin_post: string;
  twitter_post: string;
};

// Phase 2: a content_piece's generated artifacts all live in its `results` jsonb
// (no more dead generated_content columns). Each Workspace tab reads/writes one key.
export type ContentResults = {
  script?: string;
  shorts_script?: string;
  audience_persona?: string;
  seo_pack?: SEOPack;
  repurposed_content?: RepurposedContent;
  social_posts?: SocialPosts;
  pitch_email?: string;
  thumbnail_ideas?: ThumbnailIdea[];
};
