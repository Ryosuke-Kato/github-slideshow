const LANG_PAIR: Record<string, string> = {
  English: "en",
  Français: "fr",
  简体中文: "zh-CN",
  繁體中文: "zh-TW",
  "Simplified Chinese": "zh-CN",
  "Traditional Chinese": "zh-TW",
  中文: "zh-CN",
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

let speakGeneration = 0;

function pickVoice(voices: SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice | undefined {
  const want = lang.toLowerCase();
  const prefix = want.slice(0, 2);
  return (
    voices.find((voice) => voice.lang.toLowerCase() === want) ||
    voices.find((voice) => voice.lang.toLowerCase().startsWith(`${prefix}-`)) ||
    voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix))
  );
}

/** Speak immediately from a click. Chrome drops speech if cancel and speak share a tick. */
export function speakText(text: string, language: string): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const phrase = text.trim();
  if (!phrase) return;
  const synth = window.speechSynthesis;
  const generation = ++speakGeneration;
  const lang = languageCode(language);

  const speakNow = () => {
    if (generation !== speakGeneration) return;
    const utter = new SpeechSynthesisUtterance(phrase);
    utter.lang = lang;
    utter.rate = 1;
    const voice = pickVoice(synth.getVoices(), lang);
    if (voice) utter.voice = voice;
    synth.speak(utter);
    if (synth.paused) synth.resume();
  };

  synth.cancel();
  window.setTimeout(() => {
    if (generation !== speakGeneration) return;
    if (synth.getVoices().length === 0) {
      const onVoices = () => {
        synth.removeEventListener("voiceschanged", onVoices);
        speakNow();
      };
      synth.addEventListener("voiceschanged", onVoices);
      window.setTimeout(speakNow, 300);
      return;
    }
    speakNow();
  }, 40);
}
