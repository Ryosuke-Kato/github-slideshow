/** Pick a phone-sized publisher URL and keep framed pages on the article. */

function parseHttpUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url;
  } catch {
    return null;
  }
}

function hostKey(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
}

function absolutize(href: string, pageUrl: string): string {
  try {
    const url = new URL(href, pageUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.toString();
  } catch {
    return "";
  }
}

function attr(tag: string, name: string): string {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return (match?.[2] || match?.[3] || match?.[4] || "").trim();
}

function sameDocument(left: string, right: string): boolean {
  try {
    const a = new URL(left);
    const b = new URL(right);
    a.hash = "";
    b.hash = "";
    return a.toString() === b.toString();
  } catch {
    return left === right;
  }
}

/** IT之家 desktop articles redirect to a mobile path built from the numeric id. */
export function preferredArticleUrl(raw: string): string {
  const url = parseHttpUrl(raw);
  if (!url) return raw;
  const host = url.hostname.toLowerCase();
  if (host === "ithome.com" || host === "www.ithome.com") {
    const numbered = url.pathname.match(/^\/(\d+)\/(\d+)\/(\d+)\.html?$/i);
    if (numbered) return `https://m.ithome.com/html/${numbered[1]}${numbered[2]}${numbered[3]}.htm`;
    const flat = url.pathname.match(/^\/html\/(?:[^/]+\/)?(\d+)\.html?$/i);
    if (flat) return `https://m.ithome.com/html/${flat[1]}.htm`;
  }
  if (host === "huxiu.com" || host === "www.huxiu.com") {
    const article = url.pathname.match(/^\/article\/(\d+)\.html$/i);
    if (article) return `https://m.huxiu.com/article/${article[1]}.html${url.search}`;
  }
  if (host === "cnbeta.com.tw" || host === "www.cnbeta.com.tw" || host === "cnbeta.com" || host === "www.cnbeta.com") {
    const article = url.pathname.match(/\/(\d+)\.html?$/i);
    if (article) return `https://m.cnbeta.com.tw/view/${article[1]}.htm`;
  }
  if (host === "m.cnbeta.com" || host === "m.cnbeta.com.tw") {
    const article = url.pathname.match(/\/(\d+)\.html?$/i);
    if (article) return `https://m.cnbeta.com.tw/view/${article[1]}.htm`;
  }
  return url.toString();
}

/** The forecast page is a script shell. The Observatory publishes the same report as RSS. */
export function hkoForecastFeedUrl(raw: string): string {
  const url = parseHttpUrl(raw);
  if (!url || !/(^|\.)weather\.gov\.hk$/i.test(url.hostname)) return "";
  if (!/\/flw\.htm$/i.test(url.pathname)) return "";
  if (/\/sc\//i.test(url.pathname)) return "https://rss.weather.gov.hk/rss/LocalWeatherForecast_uc.xml";
  if (/\/en\//i.test(url.pathname)) return "https://rss.weather.gov.hk/rss/LocalWeatherForecast.xml";
  return "https://rss.weather.gov.hk/rss/LocalWeatherForecast_uc.xml";
}

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function hkoForecastHtml(xml: string, pageUrl: string): string {
  const item = String(xml || "").match(/<item\b[\s\S]*?<\/item>/i)?.[0] || "";
  const title = decodeXml(item.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "");
  const description = decodeXml(item.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i)?.[1] || "");
  if (!title || description.length < 40) return "";
  const paragraphs = description
    .split(/\n{2,}/)
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter((part) => part.length >= 8)
    .map((part) => `<p>${part.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`)
    .join("");
  if (!paragraphs) return "";
  const safeTitle = title.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${safeTitle}</title></head><body><h1>${safeTitle}</h1>${paragraphs}<p><a href="${pageUrl.replace(/"/g, "")}">香港天文台</a></p></body></html>`;
}

function visibleArticleText(html: string): string {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** JS shells, bot checks, and deleted-page notices cannot be read inside the app frame. */
export function publisherPageReadable(html: string): boolean {
  const text = String(html || "");
  if (!text.trim() || isChallengeInterstitial(text)) return false;
  if (/verify that you're not a robot|JavaScript is disabled/i.test(text)) return false;
  if (pageLooksMissing(text)) return false;
  // OSCHINA and similar sites ship a boot shell. The article is fetched later and fails inside the app frame.
  if (/class=["'][^"']*app-boot/.test(text) && visibleArticleText(text).length < 240) return false;
  return visibleArticleText(text).length >= 40;
}

const CHALLENGE_MARKERS = [
  "火山引擎",
  "正在进行安全检测",
  "为保障您的访问安全",
  "__waf_verification_challenge",
  "Just a moment...",
  "cf-browser-verification",
  "challenge-platform",
];

/** Full articles sometimes embed a challenge script. Only a short interstitial should be rejected. */
export function isChallengeInterstitial(html: string): boolean {
  const text = String(html || "");
  if (!text.trim()) return false;
  const title = text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "";
  if (/just a moment|attention required|安全检测|火山引擎/i.test(title)) return true;
  const marked = CHALLENGE_MARKERS.some((marker) => text.includes(marker)) || (text.includes("请耐心等待") && text.includes("安全检测"));
  if (!marked) return false;
  const visible = text
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length >= 15000 && visible.length >= 400 && title.trim()) return false;
  return true;
}

/**
 * Desktop pages often name the phone article in the HTML.
 * 中国新闻网 galleries use wap_url, which is not the desktop path with /m prefixed.
 */
export function mobileAlternateUrl(html: string, pageUrl: string): string {
  const wap = String(html || "").match(/\bwap_url\s*=\s*["']([^"']+)["']/i);
  if (wap?.[1]) {
    const resolved = absolutize(wap[1], pageUrl);
    if (resolved && !sameDocument(resolved, pageUrl)) return resolved;
  }

  const links = String(html || "").match(/<link\b[^>]*>/gi) || [];
  for (const tag of links) {
    const rel = attr(tag, "rel");
    const href = attr(tag, "href");
    const media = attr(tag, "media");
    const type = attr(tag, "type");
    if (!href || !/\balternate\b/i.test(rel)) continue;
    if (/rss|atom|xml/i.test(type)) continue;
    const mobileHint = /max-width|handheld|mobile/i.test(media) || /^(?:https?:)?\/\/m\./i.test(href);
    if (!mobileHint) continue;
    const resolved = absolutize(href, pageUrl);
    if (resolved && !sameDocument(resolved, pageUrl)) return resolved;
  }

  const page = parseHttpUrl(pageUrl);
  if (!page) return "";
  const host = page.hostname.toLowerCase();
  if ((host === "www.chinanews.com.cn" || host === "chinanews.com.cn") && !page.pathname.startsWith("/m/")) {
    page.protocol = "https:";
    page.hostname = "www.chinanews.com.cn";
    page.pathname = `/m${page.pathname.startsWith("/") ? page.pathname : `/${page.pathname}`}`;
    return page.toString();
  }
  return "";
}

export function isPublisherHomepage(finalUrl: string, articleUrl: string): boolean {
  const final = parseHttpUrl(finalUrl);
  const article = parseHttpUrl(articleUrl);
  if (!final || !article) return false;
  const articlePath = article.pathname.replace(/\/+$/, "") || "/";
  if (articlePath === "/") return false;
  const finalPath = final.pathname.replace(/\/+$/, "") || "/";
  const homePath = finalPath === "/" || /^\/index\.(?:html?|shtml|php)$/i.test(finalPath);
  if (!homePath) return false;
  const finalHost = hostKey(final.hostname);
  const articleHost = hostKey(article.hostname);
  return finalHost === articleHost || finalHost.endsWith(`.${articleHost}`) || articleHost.endsWith(`.${finalHost}`);
}

export function pageLooksMissing(html: string): boolean {
  const text = String(html || "");
  const title = text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "";
  if (/404|页面不存在|找不到页面|找不到您访问的页面|not found/i.test(title)) return true;
  const visible = visibleArticleText(text).slice(0, 280);
  return /您访问的页面不存在|找不到您访问的页面|页面不存在或已删除|可能暂无权限或已删除/.test(visible);
}

const VIEWPORT = `<meta name="viewport" content="width=device-width, initial-scale=1">`;

/** Phone browsers ignore a viewport tag that is parsed after scripts, and desktop pages then stay wide. */
export function pinViewport(html: string): string {
  const viewport = VIEWPORT;
  let next = String(html || "").replace(/<meta\b[^>]*name=["']?viewport["']?[^>]*>/gi, "");
  if (/<head[^>]*>/i.test(next)) return next.replace(/<head[^>]*>/i, (tag) => `${tag}${viewport}`);
  return `${viewport}${next}`;
}

const FIT_STYLE = `<style id="currents-article-fit">html,body{max-width:100%;}img,video,svg,canvas,iframe{max-width:100%!important;height:auto!important;}table{max-width:100%;}</style>`;

// Use the visible frame width. A desktop layout viewport can report innerWidth equal to the page width.
const FIT_SCRIPT = `<script>(function(){function viewWidth(){var root=document.documentElement;var visual=window.visualViewport&&window.visualViewport.width;var values=[window.innerWidth,root&&root.clientWidth,visual].filter(function(n){return n>0;});return values.length?Math.min.apply(Math,values):0;}function fit(){var root=document.documentElement;if(!root||!document.body)return;root.style.zoom="";var view=viewWidth();if(view>0){var nodes=document.body.querySelectorAll("[style]");for(var i=0;i<nodes.length;i++){var el=nodes[i];var wide=parseFloat(el.style.width);if(wide>view+12){el.style.width="100%";el.style.maxWidth="100%";}}}var width=Math.max(root.scrollWidth,document.body.scrollWidth);if(width>view+12&&view>0){root.style.zoom=String(view/width);}}function report(done){var text=String(document.body&&document.body.innerText||"").replace(/\\s+/g," ").trim();var missing=/页面不存在|找不到您访问的页面|页面不存在或已删除|PAGE NOT FOUND/i.test(String(document.title||"")+" "+text.slice(0,240));parent.postMessage({type:"currents:article-ready",textLength:text.length,done:!!done,missing:missing,href:String(location.href||"")},"*");}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",fit);else fit();window.addEventListener("load",function(){fit();report();});setTimeout(fit,500);setTimeout(function(){fit();report(true);},1600);setTimeout(fit,2800);})();</script>`;
const WEATHER_STYLE = `<style id="currents-weather-fit">.box,.box2,.articleBox{display:block!important;width:100%!important;max-width:100%!important;min-width:0!important;}</style>`;

/**
 * Framed pages do not run at the publisher URL. Drop scripts that treat that as
 * a hotlink and send the reader to the site homepage, then fit the page to the phone.
 */
export function sanitizePublisherHtml(html: string, pageUrl: string): string {
  let next = String(html || "");
  next = next.replace(/<script\b[^>]*\bsrc=["'][^"']*ua\.min\.js[^"']*["'][^>]*>\s*<\/script>/gi, "");
  next = next.replace(/<script\b[^>]*\bsrc=["'][^"']*ua\.min\.js[^"']*["'][^>]*\/?>/gi, "");
  next = next.replace(/<script\b[^>]*\bsrc=["'][^"']*(?:37hd|hd_utf8)[^"']*["'][^>]*>\s*<\/script>/gi, "");
  next = next.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (block) => {
    if (/document\.write/i.test(block) && /(?:37hd|utf8pro|hd_utf8)/i.test(block)) return "";
    if (/location(?:\.href)?\s*=/.test(block) && /ithome\.com/.test(block) && /www\.ithome\.com\/?["']/.test(block)) return "";
    // 中央社 removes the document when the page is not opened on cna.com.tw.
    if (block.includes("_0x543b") || block.includes("document.children[0].remove")) return "";
    return block;
  });
  next = next.replace(/<meta\b[^>]*http-equiv=["']?refresh["']?[^>]*>/gi, (tag) => {
    const target = tag.match(/url\s*=\s*["']?([^"'>\s]+)/i)?.[1] || "";
    if (target && isPublisherHomepage(absolutize(target, pageUrl), pageUrl)) return "";
    return tag;
  });
  next = pinViewport(next);
  let host = "";
  try {
    host = new URL(pageUrl).hostname;
  } catch {
    host = "";
  }
  const weather = /(^|\.)weather\.com\.cn$/i.test(host) ? WEATHER_STYLE : "";
  if (/<\/head>/i.test(next)) next = next.replace(/<\/head>/i, `${weather}${FIT_STYLE}${FIT_SCRIPT}</head>`);
  else next = `${weather}${FIT_STYLE}${FIT_SCRIPT}${next}`;
  return next;
}
