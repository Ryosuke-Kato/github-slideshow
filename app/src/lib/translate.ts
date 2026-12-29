import { Capacitor, CapacitorHttp } from "@capacitor/core";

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
  if (LANG_PAIR[name]) return LANG_PAIR[name];
  if (/^[a-z]{2}(?:-[A-Za-z]{2})?$/.test(name)) return name;
  return "en";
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
let speechPlayer: HTMLAudioElement | null = null;

const SILENT_WAV =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

function pickVoice(voices: SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice | undefined {
  const want = lang.toLowerCase();
  const prefix = want.slice(0, 2);
  return (
    voices.find((voice) => voice.lang.toLowerCase() === want) ||
    voices.find((voice) => voice.lang.toLowerCase().startsWith(`${prefix}-`)) ||
    voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix))
  );
}

function speechChunks(text: string): string[] {
  const clean = text.trim().slice(0, 480);
  if (!clean) return [];
  const chunks: string[] = [];
  let rest = clean;
  while (rest.length > 180) {
    let cut = rest.lastIndexOf(" ", 180);
    if (cut < 80) cut = 180;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

function player(): HTMLAudioElement {
  if (!speechPlayer) speechPlayer = new Audio();
  return speechPlayer;
}

/** Keep playback allowed after the click while speech audio is fetched. */
function unlockPlayer(): void {
  const audio = player();
  audio.src = SILENT_WAV;
  void audio.play().catch(() => {});
}

const SPEAK_LOCALE: Record<string, string> = {
  en: "en-US",
  fr: "fr-FR",
  "zh-CN": "zh-CN",
  "zh-TW": "zh-TW",
  es: "es-ES",
  ja: "ja-JP",
  de: "de-DE",
  it: "it-IT",
  pt: "pt-BR",
  tr: "tr-TR",
  vi: "vi-VN",
  ru: "ru-RU",
  ko: "ko-KR",
};

function googleSpeechUrl(text: string, lang: string): string {
  const url = new URL("https://translate.google.com/translate_tts");
  url.searchParams.set("ie", "UTF-8");
  url.searchParams.set("client", "tw-ob");
  url.searchParams.set("tl", lang);
  url.searchParams.set("q", text);
  return url.toString();
}

/** Browser-readable speech audio. Google Translate blocks cross-origin reads. */
function corsSpeechUrl(text: string, lang: string): string {
  const url = new URL("https://code.responsivevoice.org/getvoice.php");
  url.searchParams.set("t", text);
  url.searchParams.set("tl", SPEAK_LOCALE[lang] || "en-US");
  return url.toString();
}

function headerValue(headers: Record<string, string> | undefined, name: string): string {
  if (!headers) return "";
  const want = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === want) return String(value || "");
  }
  return "";
}

function blobFromNativeData(data: unknown): Blob {
  if (data instanceof Blob) return data;
  let base64 = String(data || "");
  const comma = base64.indexOf(",");
  if (base64.startsWith("data:") && comma >= 0) base64 = base64.slice(comma + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: "audio/mpeg" });
}

async function blobUrlFromResponse(response: Response): Promise<string> {
  const type = response.headers.get("content-type") || "";
  if (!response.ok || !type.includes("audio")) throw new Error("Speech unavailable");
  const blob = await response.blob();
  if (!blob.size) throw new Error("Speech unavailable");
  return URL.createObjectURL(blob);
}

async function nativeSpeechClip(url: string, headers: Record<string, string> = {}): Promise<string> {
  const response = await CapacitorHttp.get({
    url,
    headers: { Accept: "audio/mpeg", ...headers },
    responseType: "blob",
  });
  const type = headerValue(response.headers as Record<string, string> | undefined, "content-type");
  if (response.status < 200 || response.status >= 300) throw new Error("Speech unavailable");
  if (type && !type.includes("audio") && !type.includes("octet-stream")) {
    throw new Error("Speech unavailable");
  }
  const blob = blobFromNativeData(response.data);
  if (!blob.size) throw new Error("Speech unavailable");
  return URL.createObjectURL(blob);
}

async function loadSpeechClip(text: string, lang: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    try {
      return await nativeSpeechClip(googleSpeechUrl(text, lang));
    } catch {
      return nativeSpeechClip(corsSpeechUrl(text, lang), {
        Referer: "https://responsivevoice.org/",
      });
    }
  }

  // Local and self-hosted servers can proxy Google speech. Published static
  // hosting has no /api/speak, and the browser cannot read Google's audio.
  try {
    const proxied = await fetch(
      `/api/speak?lang=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`,
      { signal: AbortSignal.timeout(8000) },
    );
    return await blobUrlFromResponse(proxied);
  } catch {
    const direct = await fetch(corsSpeechUrl(text, lang), { signal: AbortSignal.timeout(8000) });
    return blobUrlFromResponse(direct);
  }
}

function playClip(src: string, generation: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (generation !== speakGeneration) {
      resolve();
      return;
    }
    const audio = player();
    const finish = () => {
      audio.onended = null;
      audio.onerror = null;
      resolve();
    };
    audio.onended = finish;
    audio.onerror = () => {
      audio.onended = null;
      audio.onerror = null;
      reject(new Error("Speech unavailable"));
    };
    audio.src = src;
    void audio.play().catch(reject);
  });
}

async function speakWithAudio(phrase: string, lang: string, generation: number): Promise<void> {
  const chunks = speechChunks(phrase);
  for (const chunk of chunks) {
    if (generation !== speakGeneration) return;
    const src = await loadSpeechClip(chunk, lang);
    try {
      await playClip(src, generation);
    } finally {
      URL.revokeObjectURL(src);
    }
  }
}

function speakWithSynthesis(phrase: string, lang: string, generation: number): Promise<boolean> {
  const synth = window.speechSynthesis;
  if (!synth || synth.getVoices().length === 0) return Promise.resolve(false);
  return new Promise((resolve) => {
    const utter = new SpeechSynthesisUtterance(phrase);
    utter.lang = lang;
    utter.rate = 1;
    const voice = pickVoice(synth.getVoices(), lang);
    if (voice) utter.voice = voice;
    let settled = false;
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };
    utter.onstart = () => done(true);
    utter.onend = () => done(true);
    utter.onerror = () => done(false);
    synth.cancel();
    synth.speak(utter);
    if (synth.paused) synth.resume();
    window.setTimeout(() => {
      if (generation !== speakGeneration) {
        done(true);
        return;
      }
      if (!synth.speaking && !synth.pending) done(false);
    }, 700);
  });
}

/** Speak from a click. Plays speech audio first, then the device voice if audio fails. */
export function speakText(text: string, language: string): void {
  if (typeof window === "undefined") return;
  const phrase = text.trim();
  if (!phrase) return;
  const generation = ++speakGeneration;
  const lang = languageCode(language);
  unlockPlayer();
  window.speechSynthesis?.cancel();

  void (async () => {
    try {
      await speakWithAudio(phrase, lang, generation);
      return;
    } catch {
      // Fall through to the device voice when speech audio cannot be loaded.
    }
    if (generation !== speakGeneration) return;
    await speakWithSynthesis(phrase, lang, generation);
  })();
}
