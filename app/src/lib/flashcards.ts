import type { FeedItem } from "../data/content";

export type FlashKind = "news" | "video";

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
}

const MASTERY_KEY = "currents.flashMastery.v1";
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

export function dueCardsForLanguage(
  items: FeedItem[],
  language: string,
  mastery: FlashMasteryMap,
  limit = FLASH_SESSION_SIZE,
): FlashCard[] {
  const cards = items
    .filter((item) => item.language === language)
    .filter((item) => !isMastered(mastery, item.id))
    .map(cardFromItem)
    .filter((card): card is FlashCard => Boolean(card));

  // Prefer never-seen, then lower streak, then older lastSeen.
  cards.sort((a, b) => {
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

export function languageStats(items: FeedItem[], mastery: FlashMasteryMap) {
  return groupSavedByLanguage(items).map(({ language, items: list }) => {
    const due = list.filter((item) => !isMastered(mastery, item.id)).length;
    return { language, saved: list.length, due };
  });
}
