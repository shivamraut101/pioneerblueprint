export type Idea = {
  title: string;
  description: string;
  category?: 'E' | 'C' | 'G';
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
