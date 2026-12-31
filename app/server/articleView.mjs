import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isSafeHttpUrl } from "./text.mjs";
import { fetchKrArticleDetails } from "./extract.mjs";
import {
  hkoForecastFeedUrl,
  hkoForecastHtml,
  isChallengeInterstitial,
  isPublisherHomepage,
  mobileAlternateUrl,
  pageLooksMissing,
  pinViewport,
  preferredArticleUrl,
  publisherPageReadable,
  sanitizePublisherHtml,
} from "../src/lib/mobileArticle.ts";
import { normalizePublisherUrl } from "../src/lib/publisherUrl.ts";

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
// srcdoc frames report location.href as about:srcdoc. Medium's router passes that
// value to new URL() and the page dies with "Application Error / Invalid URL".
const URL_SHIM = `<script>(function(){
  var base = document.querySelector("base");
  var fallback = base && base.href ? base.href : "";
  if (!fallback || !window.URL) return;
  var NativeURL = window.URL;
  function bad(value){
    if (value == null || value === "") return true;
    var text = String(value);
    return text === "null" || text.indexOf("about:") === 0;
  }
  function PatchedURL(url, baseUrl){
    if (arguments.length > 1 && bad(baseUrl)) baseUrl = fallback;
    if (arguments.length > 1) return new NativeURL(url, baseUrl);
    try { return new NativeURL(url); }
    catch (err) { return new NativeURL(url, fallback); }
  }
  PatchedURL.prototype = NativeURL.prototype;
  if (NativeURL.createObjectURL) PatchedURL.createObjectURL = function(obj){ return NativeURL.createObjectURL(obj); };
  if (NativeURL.revokeObjectURL) PatchedURL.revokeObjectURL = function(url){ return NativeURL.revokeObjectURL(url); };
  if (NativeURL.canParse) PatchedURL.canParse = function(url, baseUrl){
    if (arguments.length > 1 && bad(baseUrl)) baseUrl = fallback;
    return NativeURL.canParse(url, baseUrl);
  };
  if (NativeURL.parse) PatchedURL.parse = function(url, baseUrl){
    if (arguments.length > 1 && bad(baseUrl)) baseUrl = fallback;
    return NativeURL.parse(url, baseUrl);
  };
  window.URL = PatchedURL;
})();</script>`;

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

function isMediumPage(html, pageUrl) {
  if (String(html || "").includes("cdn-client.medium.com")) return true;
  try {
    const host = new URL(pageUrl).hostname.toLowerCase();
    return host === "medium.com" || host.endsWith(".medium.com");
  } catch {
    return false;
  }
}

// Medium boots a client router from the frame URL. In the app that URL is not the
// article path, and a sandboxed srcdoc URL makes the router throw Invalid URL.
// The article text is already in the server HTML, so drop the client app and keep the page.
function stripMediumApp(html) {
  return String(html || "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<script\b[^>]*\/?>/gi, "")
    .replace(/<link\b[^>]*(?:rel=["']?(?:modulepreload|preload)["']?[^>]*as=["']?script["']?|as=["']?script["']?[^>]*rel=["']?(?:modulepreload|preload)["']?)[^>]*>/gi, "");
}

export function prepareArticleHtml(html, pageUrl) {
  let next = String(html || "");
  next = next.replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi, "");
  next = next.replace(/<meta[^>]+http-equiv=["']?X-Frame-Options["']?[^>]*>/gi, "");
  next = next.replace(/<meta[^>]+name=["']?router-uri["']?[^>]*>/gi, "");
  if (isMediumPage(next, pageUrl)) next = stripMediumApp(next);
  next = sanitizePublisherHtml(next, pageUrl);
  const head = `<meta http-equiv="Content-Security-Policy" content="sandbox allow-scripts allow-forms"><base href="${escapeAttr(pageUrl)}">${URL_SHIM}${STORAGE_SHIM}`;
  if (/<head[^>]*>/i.test(next)) next = next.replace(/<head[^>]*>/i, (tag) => `${tag}${head}`);
  else next = `${head}${next}`;
  next = pinViewport(next);
  if (/<\/body>/i.test(next)) return next.replace(/<\/body>/i, `${SELECTION_BRIDGE}</body>`);
  return `${next}${SELECTION_BRIDGE}`;
}

function decodeHtml(buffer, contentType) {
  const head = buffer.subarray(0, 2400).toString("latin1");
  const charset = (
    contentType.match(/charset=([^;]+)/i)?.[1] ||
    head.match(/charset=["']?([\w-]+)/i)?.[1] ||
    "utf-8"
  )
    .trim()
    .toLowerCase();
  const labels = charset === "gb2312" || charset === "gbk" ? ["gb18030", "gbk", "utf-8"] : [charset, "utf-8", "gb18030"];
  for (const label of labels) {
    try {
      return new TextDecoder(label).decode(buffer);
    } catch {
      // Try the next charset label.
    }
  }
  return buffer.toString("utf8");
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
  const url = normalizePublisherUrl(item?.url || "") || item?.url || "";
  return isPublicHttpUrl(url) ? url : "";
}

async function fetchRawArticle(pageUrl) {
  if (!isPublicHttpUrl(pageUrl)) return null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 22000);
    try {
      const res = await fetch(pageUrl, {
        signal: controller.signal,
        headers: PAGE_HEADERS,
        redirect: "follow",
      });
      const finalUrl = res.url || pageUrl;
      if (!res.ok || !isPublicHttpUrl(finalUrl)) {
        if (attempt === 0 && (res.status === 403 || res.status === 429 || res.status >= 500)) {
          await new Promise((resolve) => setTimeout(resolve, 800));
          continue;
        }
        return null;
      }
      const type = res.headers.get("content-type") || "";
      if (type && !/html|xml|text\/plain/i.test(type)) return null;
      const html = decodeHtml(Buffer.from(await res.arrayBuffer()), res.headers.get("content-type") || "").slice(0, MAX_HTML);
      if (!html.trim() || pageLooksMissing(html)) return null;
      return { html, url: finalUrl };
    } catch {
      if (attempt === 1) return null;
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

async function fetchHkoForecast(pageUrl) {
  const feedUrl = hkoForecastFeedUrl(pageUrl);
  if (!feedUrl) return null;
  const feed = await fetchRawArticle(feedUrl);
  const html = feed ? hkoForecastHtml(feed.html, pageUrl) : "";
  return html ? { html, url: pageUrl } : null;
}

async function fetchPublisherPage(pageUrl) {
  const normalized = normalizePublisherUrl(pageUrl) || pageUrl;
  const forecast = await fetchHkoForecast(normalized);
  if (forecast) return forecast;
  const preferred = preferredArticleUrl(normalized);
  let page = await fetchRawArticle(preferred);
  if (!page && preferred !== normalized) page = await fetchRawArticle(normalized);
  if (!page) return null;
  if (isPublisherHomepage(page.url, normalized) && preferred !== normalized) {
    const original = await fetchRawArticle(normalized);
    if (original && !isPublisherHomepage(original.url, normalized)) page = original;
  }
  if (!page || isPublisherHomepage(page.url, normalized) || !publisherPageReadable(page.html)) return null;

  const alternate = mobileAlternateUrl(page.html, page.url);
  if (alternate && alternate !== page.url && isPublicHttpUrl(alternate)) {
    const mobile = await fetchRawArticle(alternate);
    if (mobile && !isPublisherHomepage(mobile.url, normalized) && publisherPageReadable(mobile.html)) page = mobile;
  }
  return page;
}

export async function fetchArticleHtml(pageUrl) {
  const page = await fetchPublisherPage(pageUrl);
  if (!page) return null;
  if (isChallengeInterstitial(page.html)) {
    const recovered = await fetchKrArticleDetails(page.url);
    if (!recovered?.paragraphs?.length) return null;
    const image = recovered.imageUrl
      ? `<img src="${escapeAttr(recovered.imageUrl)}" alt="" referrerpolicy="no-referrer">`
      : "";
    const body = recovered.paragraphs.map((paragraph) => `<p>${escapeAttr(paragraph)}</p>`).join("");
    const article = `<!doctype html><html><head><meta charset="utf-8"><title>36氪</title></head><body>${image}${body}</body></html>`;
    return { html: prepareArticleHtml(article, page.url), url: page.url };
  }
  return { html: prepareArticleHtml(page.html, page.url), url: page.url };
}
