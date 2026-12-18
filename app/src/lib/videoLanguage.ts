import type { FeedItem } from "../data/content";

const LANGUAGE_TO_CODE: Record<string, string> = {
  English: "en",
  Français: "fr",
  中文: "zh",
  Español: "es",
  日本語: "ja",
  Deutsch: "de",
  Italiano: "it",
  Português: "pt",
};

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const CYRILLIC = /[\u0400-\u04FF]/;
const THAI = /[\u0E00-\u0E7F]/;
const DEVANAGARI = /[\u0900-\u097F]/;
const HANGUL = /[\uAC00-\uD7AF]/;
const KANA = /[\u3040-\u30ff]/;
const HAN = /[\u4e00-\u9fff]/;

/** Drop Watch items whose title/description clearly do not match the tagged language. */
export function videoMatchesTaggedLanguage(item: FeedItem): boolean {
  const sample = `${item.title} ${item.description || ""}`;
  const expected = LANGUAGE_TO_CODE[item.language] || "";
  if (!expected) return true;

  if (ARABIC.test(sample) || CYRILLIC.test(sample) || THAI.test(sample) || DEVANAGARI.test(sample) || HANGUL.test(sample)) {
    return false;
  }
  if (expected === "zh") return HAN.test(sample) && !KANA.test(sample);
  if (expected === "ja") return KANA.test(sample) || HAN.test(sample);
  if (["en", "fr", "es", "de", "it", "pt"].includes(expected)) {
    const letters = sample.replace(/[^\p{L}]/gu, "");
    if (letters.length < 8) return !ARABIC.test(sample);
    const latin = (letters.match(/\p{Script=Latin}/gu) || []).length;
    return latin / letters.length >= 0.7;
  }
  return true;
}

export function filterVideosByLanguage(items: FeedItem[]): FeedItem[] {
  return items.filter((item) => item.type !== "video" || videoMatchesTaggedLanguage(item));
}
