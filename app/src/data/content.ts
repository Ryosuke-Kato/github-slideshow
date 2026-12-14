export type LanguageCode = string;
export type Topic = string;
export type ContentType = "news";

export interface FeedItem {
  id: string;
  type: ContentType;
  title: string;
  description: string;
  language: LanguageCode;
  topic: Topic;
  keywords?: string[];
  imageUrl: string;
  source: string;
  publishedAt: string;
  url: string;
}

export const DEFAULT_LANGUAGES = [
  "English",
  "Français",
  "中文",
  "Español",
  "日本語",
  "Deutsch",
  "Italiano",
  "Português",
];
export const DEFAULT_TOPICS = [
  "Politics",
  "Technology",
  "Food",
  "History",
  "Science",
  "Business",
  "Culture",
  "Sports",
  "Health",
  "Environment",
];
