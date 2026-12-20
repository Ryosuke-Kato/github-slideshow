const LANG_PAIR: Record<string, string> = {
  English: "en",
  Français: "fr",
  "Simplified Chinese": "zh-CN",
  "Traditional Chinese": "zh-TW",
  中文: "zh-CN",
  Español: "es",
  日本語: "ja",
  Deutsch: "de",
  Italiano: "it",
  Português: "pt",
  Turkish: "tr",
  Vietnamese: "vi",
  Russian: "ru",
  Korean: "ko",
};

export function languageCode(name: string): string {
  return LANG_PAIR[name] || "en";
}

export async function translateText(
  text: string,
  sourceLanguage: string,
  targetLanguage: string,
): Promise<string> {
  const trimmed = text.trim().slice(0, 480);
  if (!trimmed) return "";
  const source = languageCode(sourceLanguage);
  const target = languageCode(targetLanguage);
  if (source === target) return trimmed;

  const url = new URL("https://api.mymemory.translated.net/get");
  url.searchParams.set("q", trimmed);
  url.searchParams.set("langpair", `${source}|${target}`);

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error("Translation unavailable");
  const data = (await res.json()) as {
    responseData?: { translatedText?: string };
    responseStatus?: number;
  };
  if (data.responseStatus && data.responseStatus !== 200) {
    throw new Error("Translation unavailable");
  }
  return (data.responseData?.translatedText || "").trim() || trimmed;
}

export function speakText(text: string, language: string): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = languageCode(language);
  window.speechSynthesis.speak(utter);
}
