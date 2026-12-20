export type LanguageCode = string;
export type Topic = string;
export type ContentType = "news" | "video";

export interface FeedItem {
  id: string;
  type: ContentType;
  title: string;
  description: string;
  language: LanguageCode;
  topic: Topic;
  topics?: string[];
  keywords?: string[];
  imageUrl: string;
  source: string;
  author?: string;
  accountIcon?: string;
  publishedAt: string;
  url: string;
  paragraphs?: string[];
  videoId?: string;
  platform?: "youtube" | "instagram";
}

export const DEFAULT_LANGUAGES = [
  "English",
  "Français",
  "Simplified Chinese",
  "Traditional Chinese",
  "Español",
  "日本語",
  "Deutsch",
  "Italiano",
  "Português",
  "Turkish",
  "Vietnamese",
  "Russian",
  "Korean",
];

/** Fixed topic list shown in Setting. Free-text topics are not allowed. */
export const DEFAULT_TOPICS = [
  "Politics",
  "Law",
  "Business",
  "Economy",
  "Finance",
  "Real Estate",
  "International Trade",
  "Startups",
  "Engineering - IT",
  "Science",
  "Space",
  "Environment",
  "Weather",
  "Automotive",
  "Sports",
  "Entertainment",
  "Gaming",
  "Health",
  "Culture",
  "Fashion",
  "Food",
  "Travel",
  "Education",
  "History",
  "Art",
  "Design",
  "Architecture",
  "Human Rights",
] as const;

export type DefaultTopic = (typeof DEFAULT_TOPICS)[number];

export const TOPIC_EMOJI: Record<DefaultTopic, string> = {
  Politics: "🏛",
  Law: "⚖️",
  Business: "💼",
  Economy: "📈",
  Finance: "💰",
  "Real Estate": "🏠",
  "International Trade": "🌐",
  Startups: "🚀",
  "Engineering - IT": "💻",
  Science: "🔬",
  Space: "🛸",
  Environment: "🌿",
  Weather: "⛅",
  Automotive: "🚗",
  Sports: "⚽",
  Entertainment: "🎬",
  Gaming: "🎮",
  Health: "🩺",
  Culture: "🎭",
  Fashion: "👗",
  Food: "🍽",
  Travel: "✈️",
  Education: "📚",
  History: "📜",
  Art: "🎨",
  Design: "✏️",
  Architecture: "🏗️",
  "Human Rights": "✊",
};

/** Map legacy short topic labels onto the fixed list. */
export const LEGACY_TOPIC_MAP: Record<string, DefaultTopic> = {
  Politics: "Politics",
  Government: "Politics",
  "Politics & Government": "Politics",
  Law: "Law",
  Crime: "Law",
  Justice: "Law",
  "Law - Crime & Justice": "Law",
  Business: "Business",
  Economy: "Economy",
  "Business - Economy": "Business",
  Finance: "Finance",
  Technology: "Engineering - IT",
  Engineering: "Engineering - IT",
  IT: "Engineering - IT",
  AI: "Engineering - IT",
  "Technology - IT - AI": "Engineering - IT",
  "Engineering - IT": "Engineering - IT",
  Science: "Science",
  Space: "Space",
  "Science - Space": "Science",
  Environment: "Environment",
  Weather: "Weather",
  Automotive: "Automotive",
  Sports: "Sports",
  Entertainment: "Entertainment",
  Celebrity: "Entertainment",
  "Entertainment - Celebrity": "Entertainment",
  Gaming: "Gaming",
  Health: "Health",
  Culture: "Culture",
  Fashion: "Fashion",
  "Culture -Fashion": "Culture",
  "Culture - Fashion": "Culture",
  Food: "Food",
  Travel: "Travel",
  Education: "Education",
  History: "History",
  Art: "Art",
  Design: "Design",
  Architecture: "Architecture",
  "Art - Design - Architecture": "Art",
  "Human Rights": "Human Rights",
  Startups: "Startups",
  "Real Estate": "Real Estate",
  "International Trade": "International Trade",
};

/** Map legacy language labels onto the fixed list. */
export const LEGACY_LANGUAGE_MAP: Record<string, string> = {
  中文: "Simplified Chinese",
  Chinese: "Simplified Chinese",
  "简体中文": "Simplified Chinese",
  "繁體中文": "Traditional Chinese",
  "繁体中文": "Traditional Chinese",
  German: "Deutsch",
  Turkish: "Turkish",
  Vietnamese: "Vietnamese",
  Russian: "Russian",
  Korean: "Korean",
};

export function canonicalizeLanguage(language: string): string {
  if (DEFAULT_LANGUAGES.includes(language)) return language;
  return LEGACY_LANGUAGE_MAP[language] ?? language;
}

export function canonicalizeTopic(topic: string): DefaultTopic | null {
  if ((DEFAULT_TOPICS as readonly string[]).includes(topic)) {
    return topic as DefaultTopic;
  }
  return LEGACY_TOPIC_MAP[topic] ?? null;
}

export function topicLabel(topic: string): string {
  const canonical = canonicalizeTopic(topic);
  if (!canonical) return topic;
  return `${TOPIC_EMOJI[canonical]} ${canonical}`;
}

export function canonicalizeTopics(topics: string[]): DefaultTopic[] {
  const next: DefaultTopic[] = [];
  for (const topic of topics) {
    const canonical = canonicalizeTopic(topic);
    if (canonical && !next.includes(canonical)) next.push(canonical);
  }
  return next;
}

export function itemCanonicalTopics(item: FeedItem): DefaultTopic[] {
  return canonicalizeTopics([item.topic, ...(item.topics ?? [])]);
}
