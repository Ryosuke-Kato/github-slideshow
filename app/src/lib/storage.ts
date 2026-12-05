import { DEFAULT_LANGUAGES, DEFAULT_TOPICS } from "../data/content";

export type Reaction = "like" | "dislike" | "none";

export interface UserSettings {
  languages: string[];
  topics: string[];
  customLanguages: string[];
  customTopics: string[];
}

export interface UserReactions {
  [itemId: string]: {
    reaction: Reaction;
    saved: boolean;
  };
}

const SETTINGS_KEY = "currents.settings.v1";
const REACTIONS_KEY = "currents.reactions.v1";

export const defaultSettings = (): UserSettings => ({
  languages: ["English", "Français", "中文"],
  topics: ["Politics", "Technology"],
  customLanguages: [],
  customTopics: [],
});

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings();
    const parsed = JSON.parse(raw) as UserSettings;
    return {
      languages: parsed.languages ?? defaultSettings().languages,
      topics: parsed.topics ?? defaultSettings().topics,
      customLanguages: parsed.customLanguages ?? [],
      customTopics: parsed.customTopics ?? [],
    };
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: UserSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadReactions(): UserReactions {
  try {
    const raw = localStorage.getItem(REACTIONS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as UserReactions;
  } catch {
    return {};
  }
}

export function saveReactions(reactions: UserReactions): void {
  localStorage.setItem(REACTIONS_KEY, JSON.stringify(reactions));
}

export function allLanguageOptions(settings: UserSettings): string[] {
  const set = new Set([...DEFAULT_LANGUAGES, ...settings.customLanguages]);
  return Array.from(set);
}

export function allTopicOptions(settings: UserSettings): string[] {
  const set = new Set([...DEFAULT_TOPICS, ...settings.customTopics]);
  return Array.from(set);
}
