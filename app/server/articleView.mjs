import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isSafeHttpUrl } from "./text.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAGE_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36",
  Accept: "text/html,application/xhtml+xml",
};
const MAX_HTML = 1_800_000;

export function isPublicHttpUrl(raw) {
  if (!isSafeHttpUrl(raw)) return false;
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return false;
    if (host === "::1" || host === "[::1]") return false;
    if (/^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

const SELECTION_BRIDGE = `<script>(function(){function send(){var text=String(window.getSelection&&window.getSelection().toString()||"").trim().slice(0,480);if(text.length<2)return;parent.postMessage({type:"currents:selection",text:text},"*");}document.addEventListener("mouseup",send);document.addEventListener("touchend",send);document.addEventListener("keyup",send);document.addEventListener("selectionchange",send);})();</script>`;

// Sandboxed publisher pages cannot touch cookies or storage. A memory shim keeps those pages rendering.
const STORAGE_SHIM = `<script>(function(){
function memory(){
  var data = {};
  return {
    getItem: function(k){ k = String(k); return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
    setItem: function(k, v){ data[String(k)] = String(v); },
    removeItem: function(k){ delete data[String(k)]; },
    clear: function(){ data = {}; },
    key: function(i){ return Object.keys(data)[i] || null; },
    get length(){ return Object.keys(data).length; }
  };
}
["localStorage","sessionStorage"].forEach(function(name){
  try { window[name].getItem("__currents__"); }
  catch (e) {
    try { Object.defineProperty(window, name, { configurable: true, value: memory() }); } catch (err) {}
  }
});
try { void document.cookie; }
catch (e) {
  var cookie = "";
  try {
    Object.defineProperty(document, "cookie", {
      configurable: true,
      get: function(){ return cookie; },
      set: function(v){ cookie = String(v).split(";")[0]; }
    });
  } catch (err) {}
}
})();</script>`;

export const ARTICLE_FRAME_CSP = "sandbox allow-scripts allow-forms; frame-ancestors 'self'";

export function prepareArticleHtml(html, pageUrl) {
  let next = String(html || "");
  next = next.replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi, "");
  next = next.replace(/<meta[^>]+http-equiv=["']?X-Frame-Options["']?[^>]*>/gi, "");
  const head = `<meta http-equiv="Content-Security-Policy" content="sandbox allow-scripts allow-forms"><base href="${escapeAttr(pageUrl)}">${STORAGE_SHIM}`;
  if (/<head[^>]*>/i.test(next)) next = next.replace(/<head[^>]*>/i, (tag) => `${tag}${head}`);
  else next = `${head}${next}`;
  if (/<\/body>/i.test(next)) return next.replace(/<\/body>/i, `${SELECTION_BRIDGE}</body>`);
  return `${next}${SELECTION_BRIDGE}`;
}

function snapshotItems() {
  try {
    const raw = readFileSync(path.join(root, "src", "data", "feedSnapshot.json"), "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.items) ? parsed.items : [];
  } catch {
    return [];
  }
}

export function findArticleUrl(id, catalog) {
  const item =
    catalog.find((entry) => entry.id === id) || snapshotItems().find((entry) => entry.id === id);
  const url = item?.url || "";
  return isPublicHttpUrl(url) ? url : "";
}

export async function fetchArticleHtml(pageUrl) {
  if (!isPublicHttpUrl(pageUrl)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(pageUrl, {
      signal: controller.signal,
      headers: PAGE_HEADERS,
      redirect: "follow",
    });
    const finalUrl = res.url || pageUrl;
    if (!res.ok || !isPublicHttpUrl(finalUrl)) return null;
    const type = res.headers.get("content-type") || "";
    if (type && !/html|xml|text\/plain/i.test(type)) return null;
    const html = (await res.text()).slice(0, MAX_HTML);
    if (!html.trim()) return null;
    return { html: prepareArticleHtml(html, finalUrl), url: finalUrl };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
