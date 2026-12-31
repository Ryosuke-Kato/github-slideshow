const MENU_ID = "save-to-current";
const CLIPS_KEY = "currents.extension.clips.v1";
const MAX_CLIPS = 200;

function ensureMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create(
      {
        id: MENU_ID,
        title: "Save to Polyjournal",
        contexts: ["selection"],
      },
      () => {
        void chrome.runtime.lastError;
      },
    );
  });
}

ensureMenu();
chrome.runtime.onInstalled.addListener(ensureMenu);
chrome.runtime.onStartup.addListener(ensureMenu);

async function loadClips() {
  const stored = await chrome.storage.local.get(CLIPS_KEY);
  return Array.isArray(stored[CLIPS_KEY]) ? stored[CLIPS_KEY] : [];
}

async function saveClip(info, tab) {
  const text = String(info.selectionText || "").trim().slice(0, 280);
  if (!text) return null;
  const clip = {
    id: crypto.randomUUID(),
    text,
    url: info.pageUrl || tab?.url || "",
    title: tab?.title || "",
    savedAt: new Date().toISOString(),
    imported: false,
  };
  const clips = [clip, ...(await loadClips())].slice(0, MAX_CLIPS);
  await chrome.storage.local.set({ [CLIPS_KEY]: clips });
  const tabs = await chrome.tabs.query({});
  await Promise.all(
    tabs.map((item) =>
      item.id
        ? chrome.tabs.sendMessage(item.id, { type: "currents:import" }).catch(() => {})
        : Promise.resolve(),
    ),
  );
  return clip;
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID) return;
  void saveClip(info, tab);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "currents:pending") {
    void loadClips().then((clips) => sendResponse(clips.filter((clip) => !clip.imported)));
    return true;
  }
  if (message?.type === "currents:imported") {
    const ids = new Set(Array.isArray(message.ids) ? message.ids : []);
    void loadClips().then(async (clips) => {
      const next = clips.map((clip) => (ids.has(clip.id) ? { ...clip, imported: true } : clip));
      await chrome.storage.local.set({ [CLIPS_KEY]: next });
      sendResponse({ ok: true });
    });
    return true;
  }
  if (message?.type === "currents:list") {
    void loadClips().then((clips) => sendResponse(clips.slice(0, 12)));
    return true;
  }
  return false;
});

// Used by the local verification script to exercise the same save path as the menu.
globalThis.saveClip = saveClip;
