import type { FeedItem } from "../data/content";

const LANGUAGE_TO_CODE: Record<string, string> = {
  English: "en",
  Français: "fr",
  简体中文: "zh-cn",
  繁體中文: "zh-tw",
  "Simplified Chinese": "zh-cn",
  "Traditional Chinese": "zh-tw",
  中文: "zh-cn",
  Español: "es",
  日本語: "ja",
  Deutsch: "de",
  Italiano: "it",
  Português: "pt",
  Türkçe: "tr",
  Turkish: "tr",
  "Tiếng Việt": "vi",
  Vietnamese: "vi",
  Русский: "ru",
  Russian: "ru",
  한국어: "ko",
  Korean: "ko",
};

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const CYRILLIC = /[\u0400-\u04FF]/;
const THAI = /[\u0E00-\u0E7F]/;
const DEVANAGARI = /[\u0900-\u097F]/;
const HANGUL = /[\uAC00-\uD7AF]/;
const KANA = /[\u3040-\u30ff]/;
const HAN = /[\u4e00-\u9fff]/;
const TRAD_MARKERS = /[國語臺灣門東車來時長馬魚鳥龍麼為這說過還會開關風發經]/u;
const SIMP_MARKERS = /[国语台湾门东车来时长马鱼鸟龙么为这说过还会开关风发经]/u;

/** Drop Watch items whose title/description clearly do not match the tagged language. */
export function videoMatchesTaggedLanguage(item: FeedItem): boolean {
  const sample = `${item.title} ${item.description || ""}`;
  const expected = LANGUAGE_TO_CODE[item.language] || "";
  if (!expected) return true;

  if (expected === "ru") return CYRILLIC.test(sample) && !ARABIC.test(sample);
  if (expected === "ko") return HANGUL.test(sample) && !ARABIC.test(sample);

  if (ARABIC.test(sample) || THAI.test(sample) || DEVANAGARI.test(sample)) return false;
  if (expected !== "ru" && CYRILLIC.test(sample)) return false;
  if (expected !== "ko" && HANGUL.test(sample)) return false;

  if (expected === "zh-cn" || expected === "zh-tw" || expected === "zh") {
    if (KANA.test(sample) || HANGUL.test(sample) || CYRILLIC.test(sample)) return false;
    // Prefer Han titles; curated Chinese channels may still ship bilingual Latin headlines.
    if (!HAN.test(sample)) return true;
    const trad = (sample.match(TRAD_MARKERS) || []).length;
    const simp = (sample.match(SIMP_MARKERS) || []).length;
    if (expected === "zh-tw") return trad >= simp;
    if (expected === "zh-cn") return simp >= trad;
    return true;
  }
  if (expected === "ja") return KANA.test(sample) || HAN.test(sample);
  if (["en", "fr", "es", "de", "it", "pt", "tr", "vi"].includes(expected)) {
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
