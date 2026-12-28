const PHRASES_KEY = "currents.savedPhrases.v1";
const SETTINGS_KEY = "currents.settings.v2";

function isCurrentsPage() {
  return Boolean(document.querySelector('meta[name="currents-app"]'));
}

function phraseHash(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function importClips(clips) {
  const settings = readJson(SETTINGS_KEY, {});
  const language = settings.focusedLanguage || settings.firstLanguage || "English";
  const firstLanguage = settings.firstLanguage || "English";
  let phrases = readJson(PHRASES_KEY, []);
  if (!Array.isArray(phrases)) phrases = [];
  const imported = [];

  for (const clip of clips) {
    const phrase = String(clip.text || "").trim().slice(0, 280);
    if (!phrase) continue;
    const id = `ph-${language}-${phraseHash(phrase.toLowerCase())}`;
    const next = {
      id,
      phrase,
      translation: "",
      language,
      firstLanguage,
      sourceItemId: clip.url || "chrome-extension",
      sourceTitle: clip.title || "Chrome",
      savedAt: clip.savedAt || new Date().toISOString(),
    };
    phrases = [next, ...phrases.filter((item) => item.id !== id)];
    imported.push(clip.id);
  }

  localStorage.setItem(PHRASES_KEY, JSON.stringify(phrases));
  window.dispatchEvent(new CustomEvent("currents:phrases-changed"));
  return imported;
}

async function pullPending() {
  if (!isCurrentsPage()) return;
  const clips = await chrome.runtime.sendMessage({ type: "currents:pending" });
  if (!Array.isArray(clips) || clips.length === 0) return;
  const imported = importClips(clips);
  if (imported.length > 0) {
    await chrome.runtime.sendMessage({ type: "currents:imported", ids: imported });
  }
}

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "currents:import") void pullPending();
});

void pullPending();
