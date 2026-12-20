import type { FeedItem } from "../data/content";

export type FlashKind = "news" | "video" | "phrase";

export interface FlashMastery {
  /** Consecutive Know taps. Mastered at 2. */
  correctStreak: number;
  lastSeenAt: string;
}

export type FlashMasteryMap = Record<string, FlashMastery>;

export interface FlashCard {
  id: string;
  language: string;
  kind: FlashKind;
  phrase: string;
  sourceLabel: string;
  title: string;
  imageUrl?: string;
  translation?: string;
}

export interface SavedPhrase {
  id: string;
  phrase: string;
  translation: string;
  language: string;
  firstLanguage: string;
  sourceItemId: string;
  sourceTitle: string;
  savedAt: string;
}

const MASTERY_KEY = "currents.flashMastery.v1";
const PHRASES_KEY = "currents.savedPhrases.v1";
export const FLASH_SESSION_SIZE = 10;
export const FLASH_MASTERED_STREAK = 2;

export function loadFlashMastery(): FlashMasteryMap {
  try {
    const raw = localStorage.getItem(MASTERY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as FlashMasteryMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveFlashMastery(map: FlashMasteryMap): void {
  localStorage.setItem(MASTERY_KEY, JSON.stringify(map));
}

export function loadSavedPhrases(): SavedPhrase[] {
  try {
    const raw = localStorage.getItem(PHRASES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedPhrase[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSavedPhrases(phrases: SavedPhrase[]): void {
  localStorage.setItem(PHRASES_KEY, JSON.stringify(phrases));
}

function phraseHash(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

export function makePhraseId(phrase: string, language: string): string {
  return `ph-${language}-${phraseHash(phrase.trim().toLowerCase())}`;
}

export function upsertSavedPhrase(
  phrases: SavedPhrase[],
  entry: Omit<SavedPhrase, "id" | "savedAt"> & { id?: string; savedAt?: string },
): SavedPhrase[] {
  const id = entry.id || makePhraseId(entry.phrase, entry.language);
  const next: SavedPhrase = {
    id,
    phrase: entry.phrase.trim().slice(0, 280),
    translation: entry.translation.trim().slice(0, 480),
    language: entry.language,
    firstLanguage: entry.firstLanguage,
    sourceItemId: entry.sourceItemId,
    sourceTitle: entry.sourceTitle,
    savedAt: entry.savedAt || new Date().toISOString(),
  };
  const without = phrases.filter((item) => item.id !== id);
  return [next, ...without];
}

export function removeSavedPhrase(phrases: SavedPhrase[], id: string): SavedPhrase[] {
  return phrases.filter((item) => item.id !== id);
}

export function masteryFor(map: FlashMasteryMap, id: string): FlashMastery {
  return map[id] ?? { correctStreak: 0, lastSeenAt: "" };
}

export function isMastered(map: FlashMasteryMap, id: string): boolean {
  return masteryFor(map, id).correctStreak >= FLASH_MASTERED_STREAK;
}

export function phraseForItem(item: FeedItem): string {
  const paragraph = item.paragraphs?.find((line) => line.trim())?.trim();
  if (paragraph) return paragraph.slice(0, 280);
  const description = item.description?.trim();
  if (description) return description.slice(0, 280);
  return item.title.trim();
}

export function cardFromItem(item: FeedItem): FlashCard | null {
  const phrase = phraseForItem(item);
  if (!phrase) return null;
  return {
    id: item.id,
    language: item.language,
    kind: item.type === "video" ? "video" : "news",
    phrase,
    sourceLabel: item.source || item.author || "",
    title: item.title,
    imageUrl: item.imageUrl,
  };
}

export function cardFromPhrase(entry: SavedPhrase): FlashCard {
  return {
    id: entry.id,
    language: entry.language,
    kind: "phrase",
    phrase: entry.phrase,
    sourceLabel: entry.sourceTitle || "Phrase",
    title: entry.sourceTitle || entry.phrase,
    translation: entry.translation,
  };
}

export function groupSavedByLanguage(items: FeedItem[]): { language: string; items: FeedItem[] }[] {
  const byLang = new Map<string, FeedItem[]>();
  for (const item of items) {
    const lang = item.language || "English";
    const list = byLang.get(lang) ?? [];
    list.push(item);
    byLang.set(lang, list);
  }
  return [...byLang.entries()]
    .map(([language, list]) => ({
      language,
      items: [...list].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)),
    }))
    .sort((a, b) => b.items.length - a.items.length || a.language.localeCompare(b.language));
}

export function groupPhrasesByLanguage(
  phrases: SavedPhrase[],
): { language: string; phrases: SavedPhrase[] }[] {
  const byLang = new Map<string, SavedPhrase[]>();
  for (const item of phrases) {
    const lang = item.language || "English";
    const list = byLang.get(lang) ?? [];
    list.push(item);
    byLang.set(lang, list);
  }
  return [...byLang.entries()]
    .map(([language, list]) => ({
      language,
      phrases: [...list].sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt)),
    }))
    .sort((a, b) => b.phrases.length - a.phrases.length || a.language.localeCompare(b.language));
}

export function dueCardsForLanguage(
  items: FeedItem[],
  phrases: SavedPhrase[],
  language: string,
  mastery: FlashMasteryMap,
  limit = FLASH_SESSION_SIZE,
): FlashCard[] {
  const fromItems = items
    .filter((item) => item.language === language)
    .filter((item) => !isMastered(mastery, item.id))
    .map(cardFromItem)
    .filter((card): card is FlashCard => Boolean(card));
  const fromPhrases = phrases
    .filter((item) => item.language === language)
    .filter((item) => !isMastered(mastery, item.id))
    .map(cardFromPhrase);

  // Prefer saved phrases, then never-seen / lower streak items.
  const cards = [...fromPhrases, ...fromItems];
  cards.sort((a, b) => {
    const phraseBoost = (card: FlashCard) => (card.kind === "phrase" ? 0 : 1);
    if (phraseBoost(a) !== phraseBoost(b)) return phraseBoost(a) - phraseBoost(b);
    const ma = masteryFor(mastery, a.id);
    const mb = masteryFor(mastery, b.id);
    if (ma.correctStreak !== mb.correctStreak) return ma.correctStreak - mb.correctStreak;
    const ta = ma.lastSeenAt ? Date.parse(ma.lastSeenAt) : 0;
    const tb = mb.lastSeenAt ? Date.parse(mb.lastSeenAt) : 0;
    return ta - tb;
  });

  const pool = cards.length <= limit ? cards : shuffle(cards).slice(0, limit);
  return pool;
}

function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
  }
  return next;
}

/** Know once → streak 1; Know twice → mastered (2). Don't know → reset to 0. */
export function applyFlashAnswer(
  map: FlashMasteryMap,
  id: string,
  know: boolean,
): FlashMasteryMap {
  const current = masteryFor(map, id);
  const correctStreak = know
    ? Math.min(FLASH_MASTERED_STREAK, current.correctStreak + 1)
    : 0;
  return {
    ...map,
    [id]: {
      correctStreak,
      lastSeenAt: new Date().toISOString(),
    },
  };
}

export function languageStats(
  items: FeedItem[],
  phrases: SavedPhrase[],
  mastery: FlashMasteryMap,
) {
  const counts = new Map<string, { saved: number; due: number }>();
  const bump = (language: string, id: string) => {
    const row = counts.get(language) ?? { saved: 0, due: 0 };
    row.saved += 1;
    if (!isMastered(mastery, id)) row.due += 1;
    counts.set(language, row);
  };
  for (const item of items) bump(item.language || "English", item.id);
  for (const phrase of phrases) bump(phrase.language || "English", phrase.id);
  return [...counts.entries()]
    .map(([language, row]) => ({ language, saved: row.saved, due: row.due }))
    .sort((a, b) => b.saved - a.saved || a.language.localeCompare(b.language));
}

export function hasAnySaves(items: FeedItem[], phrases: SavedPhrase[]): boolean {
  return items.length > 0 || phrases.length > 0;
}
