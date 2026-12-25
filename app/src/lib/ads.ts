import { AD_CATALOG, type AdCreative, type AdKind } from "../data/ads";
import type { UserSettings } from "./storage";

/** One ad after every 4 content cards, so ads are 20% of the combined list. */
export const AD_CONTENT_INTERVAL = 4;

export type FeedSlot<T> =
  | { kind: "item"; item: T }
  | { kind: "ad"; ad: AdCreative };

export function selectedAdTopics(settings: UserSettings): string[] {
  const topics = [
    ...settings.commonTopics,
    ...settings.languages.flatMap((language) => settings.topicsByLanguage[language] ?? []),
  ];
  return [...new Set(topics.filter(Boolean))];
}

export function selectAds(
  kind: AdKind,
  settings: UserSettings,
  catalog: AdCreative[] = AD_CATALOG,
): AdCreative[] {
  const ofKind = catalog.filter((ad) => ad.kind === kind);
  const topics = selectedAdTopics(settings);
  const matched = topics.length > 0 ? ofKind.filter((ad) => topics.includes(ad.topic)) : ofKind;
  const pool = matched.length > 0 ? matched : ofKind;
  const language = settings.firstLanguage;
  return [...pool].sort((a, b) => {
    const aLocal = a.titles[language] ? 0 : 1;
    const bLocal = b.titles[language] ? 0 : 1;
    return aLocal - bLocal || a.topic.localeCompare(b.topic);
  });
}

export function insertAds<T>(items: T[], ads: AdCreative[], interval = AD_CONTENT_INTERVAL): FeedSlot<T>[] {
  if (items.length === 0) return [];
  if (ads.length === 0 || interval <= 0) return items.map((item) => ({ kind: "item", item }));

  const slots: FeedSlot<T>[] = [];
  let adIndex = 0;
  items.forEach((item, index) => {
    slots.push({ kind: "item", item });
    if ((index + 1) % interval === 0) {
      slots.push({ kind: "ad", ad: ads[adIndex % ads.length] });
      adIndex += 1;
    }
  });
  return slots;
}

export function adShare(slots: FeedSlot<unknown>[]): number {
  if (slots.length === 0) return 0;
  return slots.filter((slot) => slot.kind === "ad").length / slots.length;
}
