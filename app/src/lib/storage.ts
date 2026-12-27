import {
  canonicalizeLanguage,
  canonicalizeTopics,
  DEFAULT_LANGUAGES,
  DEFAULT_TOPICS,
} from "../data/content";

export type Reaction = "like" | "dislike" | "none";

export const NOTIFICATION_MINUTES = [0, 15, 30, 45] as const;
export type NotificationMinute = (typeof NOTIFICATION_MINUTES)[number];

export const NOTIFICATION_HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
export type NotificationHour = (typeof NOTIFICATION_HOURS)[number];

export const NOTIFICATION_MERIDIEMS = ["AM", "PM"] as const;
export type NotificationMeridiem = (typeof NOTIFICATION_MERIDIEMS)[number];

export const NOTIFICATION_DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;
export type NotificationDay = (typeof NOTIFICATION_DAYS)[number];

export interface NotificationRoutine {
  enabled: boolean;
  meridiems: NotificationMeridiem[];
  hour: NotificationHour;
  minute: NotificationMinute;
  days: NotificationDay[];
}

export interface UserSettings {
  languages: string[];
  /** Topics applied to every selected language. */
  commonTopics: string[];
  /** Extra topics scoped to one language (never overlapping commonTopics). */
  topicsByLanguage: Record<string, string[]>;
  /** Language whose per-language topics panel is open. */
  focusedLanguage: string | null;
  /** Native language used for the learning translator. */
  firstLanguage: string;
  customLanguages: string[];
  customTopics: string[];
  notification: NotificationRoutine;
}

export interface UserReactions {
  [itemId: string]: {
    reaction: Reaction;
    saved: boolean;
  };
}

const SETTINGS_KEY = "currents.settings.v2";
const LEGACY_SETTINGS_KEY = "currents.settings.v1";
const REACTIONS_KEY = "currents.reactions.v1";
const NEWS_API_KEY = "currents.newsapiorg.key.v1";
const LEGACY_NEWS_API_KEY = "currents.newsapi.key.v1";

export const defaultNotification = (): NotificationRoutine => ({
  enabled: false,
  meridiems: ["AM"],
  hour: 8,
  minute: 0,
  days: [],
});

export const defaultSettings = (): UserSettings => ({
  languages: ["English", "Français", "简体中文"],
  commonTopics: ["Politics", "Engineering - IT"],
  topicsByLanguage: {},
  focusedLanguage: "English",
  firstLanguage: "English",
  customLanguages: [],
  customTopics: [],
  notification: defaultNotification(),
});

function isNotificationMinute(value: unknown): value is NotificationMinute {
  return NOTIFICATION_MINUTES.includes(value as NotificationMinute);
}

function isNotificationHour(value: unknown): value is NotificationHour {
  return NOTIFICATION_HOURS.includes(value as NotificationHour);
}

export function normalizeNotification(raw: unknown): NotificationRoutine {
  const defaults = defaultNotification();
  if (!raw || typeof raw !== "object") return defaults;
  const value = raw as Partial<NotificationRoutine>;
  const meridiems = NOTIFICATION_MERIDIEMS.filter((item) =>
    Array.isArray(value.meridiems) ? value.meridiems.includes(item) : false,
  );
  const days = NOTIFICATION_DAYS.filter((item) =>
    Array.isArray(value.days) ? value.days.includes(item) : false,
  );
  return {
    enabled: Boolean(value.enabled),
    meridiems: meridiems.length > 0 ? meridiems : defaults.meridiems,
    hour: isNotificationHour(value.hour) ? value.hour : defaults.hour,
    minute: isNotificationMinute(value.minute) ? value.minute : defaults.minute,
    days,
  };
}

function stripCommonFromLanguageMap(
  topicsByLanguage: Record<string, string[]>,
  commonTopics: string[],
): Record<string, string[]> {
  const common = new Set(commonTopics);
  const next: Record<string, string[]> = {};
  for (const [lang, topics] of Object.entries(topicsByLanguage)) {
    const filtered = canonicalizeTopics(topics).filter((t) => !common.has(t));
    if (filtered.length > 0) next[lang] = filtered;
  }
  return next;
}

function normalizeSettings(raw: Partial<UserSettings> & { topics?: string[] }): UserSettings {
  const defaults = defaultSettings();
  let languages = [...new Set((raw.languages ?? defaults.languages).map(canonicalizeLanguage))];
  const commonTopics = canonicalizeTopics(
    raw.commonTopics ??
      raw.topics ?? // migrate v1 flat topics → common
      defaults.commonTopics,
  );
  const migratedTopicsByLanguage: Record<string, string[]> = {};
  for (const [lang, topics] of Object.entries(raw.topicsByLanguage ?? {})) {
    const nextLang = canonicalizeLanguage(lang);
    migratedTopicsByLanguage[nextLang] = [
      ...(migratedTopicsByLanguage[nextLang] ?? []),
      ...topics,
    ];
  }
  const topicsByLanguage = stripCommonFromLanguageMap(migratedTopicsByLanguage, commonTopics);
  let focusedLanguage = raw.focusedLanguage
    ? canonicalizeLanguage(raw.focusedLanguage)
    : languages[0] ?? null;
  if (focusedLanguage && !languages.includes(focusedLanguage)) {
    focusedLanguage = languages[0] ?? null;
  }
  const allowed = new Set([...DEFAULT_LANGUAGES, ...(raw.customLanguages ?? []).map(canonicalizeLanguage)]);
  let firstLanguage = raw.firstLanguage
    ? canonicalizeLanguage(raw.firstLanguage)
    : defaults.firstLanguage;
  if (!allowed.has(firstLanguage)) firstLanguage = defaults.firstLanguage;
  // Leftmost selected language is first language (UI + translator).
  if (languages.length > 0) {
    if (languages.includes(firstLanguage) && languages[0] !== firstLanguage) {
      languages = [firstLanguage, ...languages.filter((lang) => lang !== firstLanguage)];
    } else {
      firstLanguage = languages[0];
    }
  }
  return {
    languages,
    commonTopics,
    topicsByLanguage,
    focusedLanguage,
    firstLanguage,
    customLanguages: raw.customLanguages ?? [],
    // Custom free-text topics are no longer supported.
    customTopics: [],
    notification: normalizeNotification(raw.notification),
  };
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY) ?? localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (!raw) return defaultSettings();
    return normalizeSettings(JSON.parse(raw) as Partial<UserSettings> & { topics?: string[] });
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

/** NewsAPI.org key stays on-device (not committed). Empty → sample corpus. */
export function loadNewsApiKey(): string {
  try {
    return (
      localStorage.getItem(NEWS_API_KEY)?.trim() ||
      localStorage.getItem(LEGACY_NEWS_API_KEY)?.trim() ||
      ""
    );
  } catch {
    return "";
  }
}

export function saveNewsApiKey(apiKey: string): void {
  const trimmed = apiKey.trim();
  if (!trimmed) localStorage.removeItem(NEWS_API_KEY);
  else localStorage.setItem(NEWS_API_KEY, trimmed);
}

export function allLanguageOptions(settings: UserSettings): string[] {
  return Array.from(new Set([...DEFAULT_LANGUAGES, ...settings.customLanguages]));
}

export function allTopicOptions(_settings?: UserSettings): string[] {
  return [...DEFAULT_TOPICS];
}

/** Topics that apply to a language: common ∪ language-specific. */
export function effectiveTopicsForLanguage(
  settings: UserSettings,
  language: string,
): string[] {
  const specific = settings.topicsByLanguage[language] ?? [];
  return Array.from(new Set([...settings.commonTopics, ...specific]));
}

/** Topic chips available for a language panel (common topics removed). */
export function languageTopicOptions(settings: UserSettings): string[] {
  const common = new Set(settings.commonTopics);
  return allTopicOptions(settings).filter((t) => !common.has(t));
}

export { stripCommonFromLanguageMap };
