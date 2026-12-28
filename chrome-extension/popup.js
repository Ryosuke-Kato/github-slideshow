const list = document.getElementById("clips");

chrome.runtime.sendMessage({ type: "currents:list" }, (clips) => {
  const items = Array.isArray(clips) ? clips : [];
  if (items.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "No saved text yet.";
    list.append(empty);
    return;
  }
  for (const clip of items) {
    const item = document.createElement("li");
    item.textContent = clip.text;
    const meta = document.createElement("span");
    meta.textContent = clip.title || clip.url || "Webpage";
    item.append(meta);
    list.append(item);
  }
});
