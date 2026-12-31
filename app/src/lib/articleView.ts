import { Capacitor, CapacitorHttp } from "@capacitor/core";
import type { FeedItem } from "../data/content";
import { isChallengeText, readableParagraphs } from "./challenge";
import {
  hkoForecastFeedUrl,
  hkoForecastHtml,
  isPublisherHomepage,
  mobileAlternateUrl,
  pageLooksMissing,
  isChallengeInterstitial,
  pinViewport,
  preferredArticleUrl,
  publisherPageReadable,
  sanitizePublisherHtml,
} from "./mobileArticle";
import { displayMediaUrl, normalizePublisherUrl } from "./publisherUrl";

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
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

function isMediumPage(html: string, pageUrl: string): boolean {
  if (html.includes("cdn-client.medium.com")) return true;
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
function stripMediumApp(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<script\b[^>]*\/?>/gi, "")
    .replace(
      /<link\b[^>]*(?:rel=["']?(?:modulepreload|preload)["']?[^>]*as=["']?script["']?|as=["']?script["']?[^>]*rel=["']?(?:modulepreload|preload)["']?)[^>]*>/gi,
      "",
    );
}

export function prepareArticleHtml(html: string, pageUrl: string): string {
  let next = html;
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

function looksLikeAppShell(html: string): boolean {
  return html.includes('id="root"') && (html.includes("Polyjournal") || html.includes("Currents"));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function readerDocument(item: FeedItem, paragraphs: string[]): string {
  const image = displayMediaUrl(item.imageUrl);
  const showImage = image && !image.includes("sample-article");
  const body = paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
    body{margin:0;padding:20px 18px 48px;color:#10231f;font:17px/1.65 Figtree,system-ui,sans-serif;background:#fff}
    h1{font-size:1.35rem;line-height:1.35;margin:0 0 8px}
    .meta{color:#2a4540;font-size:.85rem;margin:0 0 16px}
    img{display:block;width:100%;height:auto;border-radius:12px;margin:0 0 16px;background:#e8f0ec}
    p{margin:0 0 14px}
  </style></head><body>
    <h1>${escapeHtml(item.title)}</h1>
    <p class="meta">${escapeHtml(item.source)}</p>
    ${showImage ? `<img src="${escapeHtml(image)}" alt="" referrerpolicy="no-referrer">` : ""}
    ${body}
    ${SELECTION_BRIDGE}
  </body></html>`;
}

function krItemId(pageUrl: string): { id: string; kind: "article" | "newsflash" } | null {
  try {
    const url = new URL(pageUrl);
    if (!url.hostname.endsWith("36kr.com")) return null;
    const match = url.pathname.match(/\/(p|newsflashes)\/(\d+)/);
    if (!match) return null;
    return { id: match[2], kind: match[1] === "newsflashes" ? "newsflash" : "article" };
  } catch {
    return null;
  }
}

async function loadKrArticle(pageUrl: string): Promise<{ paragraphs: string[]; imageUrl: string } | null> {
  const target = krItemId(pageUrl);
  if (!target) return null;
  const endpoint =
    target.kind === "newsflash"
      ? "https://gateway.36kr.com/api/mis/page/newsflash"
      : "https://gateway.36kr.com/api/mis/page/article";
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        partner_id: "web",
        timestamp: Date.now(),
        param: { itemId: Number(target.id), siteId: 1, platformId: 2 },
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      data?: { widgetContent?: string; popinImage?: string; summary?: string };
    };
    const html = String(payload.data?.widgetContent || payload.data?.summary || "");
    const paragraphs = readableParagraphs(
      html
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .split(/<\/p>|<br\s*\/?>/i)
        .map((block) => block.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim())
        .filter((block) => block.length >= 16),
    ).slice(0, 8);
    if (!paragraphs.length && html.trim()) paragraphs.push(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
    if (!paragraphs.length || paragraphs.some((paragraph) => isChallengeText(paragraph))) return null;
    return { paragraphs, imageUrl: String(payload.data?.popinImage || "") };
  } catch {
    return null;
  }
}

async function readerFallback(item: FeedItem | null, pageUrl: string) {
  if (!item) return null;
  let paragraphs = readableParagraphs(item.paragraphs);
  let imageUrl = item.imageUrl;
  if (!paragraphs.length || krItemId(pageUrl)) {
    const recovered = await loadKrArticle(pageUrl);
    if (recovered) {
      paragraphs = recovered.paragraphs;
      if (recovered.imageUrl) imageUrl = recovered.imageUrl;
    }
  }
  if (!paragraphs.length) return null;
  return { kind: "srcdoc" as const, srcdoc: readerDocument({ ...item, imageUrl }, paragraphs) };
}

function publisherHtmlUsable(html: string): boolean {
  return Boolean(html.trim()) && !looksLikeAppShell(html) && !isChallengeInterstitial(html) && publisherPageReadable(html);
}

export async function readerArticleDocument(item: FeedItem | null, pageUrl: string) {
  return readerFallback(item, pageUrl);
}

function leavesForApp(html: string): boolean {
  return /sinanews:\/\//i.test(html) || /name=["']?router-uri["']?/i.test(html);
}

async function fetchNativeHtml(pageUrl: string): Promise<{ html: string; url: string }> {
  const response = await CapacitorHttp.get({
    url: pageUrl,
    headers: { Accept: "text/html,application/xhtml+xml" },
    responseType: "text",
  });
  const html = typeof response.data === "string" ? response.data : "";
  const finalUrl = typeof response.url === "string" && response.url ? response.url : pageUrl;
  if (response.status >= 200 && response.status < 400 && html.trim() && !pageLooksMissing(html)) {
    return { html, url: finalUrl };
  }
  return { html: "", url: finalUrl };
}

async function loadHkoForecast(pageUrl: string): Promise<{ html: string; url: string } | null> {
  const feedUrl = hkoForecastFeedUrl(pageUrl);
  if (!feedUrl) return null;
  const feed = await fetchNativeHtml(feedUrl);
  const html = feed.html ? hkoForecastHtml(feed.html, pageUrl) : "";
  return html ? { html, url: pageUrl } : null;
}

async function loadNativePublisherPage(pageUrl: string): Promise<{ html: string; url: string } | null> {
  const forecast = await loadHkoForecast(pageUrl);
  if (forecast) return forecast;
  const preferred = preferredArticleUrl(pageUrl);
  let page = await fetchNativeHtml(preferred);
  if (!page.html && preferred !== pageUrl) page = await fetchNativeHtml(pageUrl);
  if (!page.html) return null;
  if (isPublisherHomepage(page.url, pageUrl) && preferred !== pageUrl) {
    const original = await fetchNativeHtml(pageUrl);
    if (original.html && !isPublisherHomepage(original.url, pageUrl)) page = original;
  }
  if (!page.html || isPublisherHomepage(page.url, pageUrl)) return null;

  const alternate = mobileAlternateUrl(page.html, page.url);
  if (alternate && alternate !== page.url) {
    const mobile = await fetchNativeHtml(alternate);
    if (mobile.html && !isPublisherHomepage(mobile.url, pageUrl) && !pageLooksMissing(mobile.html) && publisherPageReadable(mobile.html)) {
      page = mobile;
    }
  }
  return page;
}

export async function loadArticleDocument(
  id: string,
  pageUrl: string,
  item: FeedItem | null = null,
): Promise<{ kind: "src"; src: string } | { kind: "srcdoc"; srcdoc: string } | null> {
  const targetUrl = normalizePublisherUrl(pageUrl) || pageUrl;
  const sinaHost = /(^|\.)sina\.(com\.)?cn$/i.test(new URL(targetUrl).hostname);
  if (sinaHost) {
    const reader = await readerFallback(item, targetUrl);
    if (reader) return reader;
  }
  if (Capacitor.isNativePlatform()) {
    try {
      const page =
        (await loadNativePublisherPage(targetUrl)) ||
        (targetUrl !== pageUrl ? await loadNativePublisherPage(pageUrl) : null);
      if (page?.html && !leavesForApp(page.html) && publisherPageReadable(page.html)) {
        return { kind: "srcdoc", srcdoc: prepareArticleHtml(page.html, page.url) };
      }
    } catch {
      // Fall through to the in-app reader when the publisher page cannot be fetched.
    }
    return readerFallback(item, targetUrl);
  }

  try {
    const response = await fetch(`/api/article-view/${encodeURIComponent(id)}`, {
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(28000),
    });
    const type = response.headers.get("content-type") || "";
    const html = await response.text();
    if (response.ok && type.includes("text/html") && publisherHtmlUsable(html) && !leavesForApp(html)) {
      return { kind: "src", src: `/api/article-view/${encodeURIComponent(id)}` };
    }
    const reader = await readerFallback(item, targetUrl);
    if (reader) return reader;
  } catch {
    // Static hosting has no article proxy.
  }

  const pageIsHttp = targetUrl.startsWith("http:");
  const appIsHttps = typeof location !== "undefined" && location.protocol === "https:";
  if (krItemId(targetUrl) || sinaHost || (pageIsHttp && appIsHttps)) {
    const reader = await readerFallback(item, targetUrl);
    if (reader) return reader;
    if (krItemId(targetUrl)) return null;
  }

  const reader = await readerFallback(item, targetUrl);
  if (reader) return reader;

  // Some publishers allow framing. Sites that send X-Frame-Options still need the proxy or the native fetch.
  return { kind: "src", src: targetUrl };
}
