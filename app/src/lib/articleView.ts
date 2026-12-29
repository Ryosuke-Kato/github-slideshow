import { Capacitor, CapacitorHttp } from "@capacitor/core";

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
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

export function prepareArticleHtml(html: string, pageUrl: string): string {
  let next = html;
  next = next.replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi, "");
  next = next.replace(/<meta[^>]+http-equiv=["']?X-Frame-Options["']?[^>]*>/gi, "");
  const head = `<meta http-equiv="Content-Security-Policy" content="sandbox allow-scripts allow-forms"><base href="${escapeAttr(pageUrl)}">${STORAGE_SHIM}`;
  if (/<head[^>]*>/i.test(next)) next = next.replace(/<head[^>]*>/i, (tag) => `${tag}${head}`);
  else next = `${head}${next}`;
  if (/<\/body>/i.test(next)) return next.replace(/<\/body>/i, `${SELECTION_BRIDGE}</body>`);
  return `${next}${SELECTION_BRIDGE}`;
}

function looksLikeAppShell(html: string): boolean {
  return html.includes('id="root"') && (html.includes("Polyjournal") || html.includes("Currents"));
}

export async function loadArticleDocument(
  id: string,
  pageUrl: string,
): Promise<{ kind: "src"; src: string } | { kind: "srcdoc"; srcdoc: string } | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      const response = await CapacitorHttp.get({
        url: pageUrl,
        headers: { Accept: "text/html,application/xhtml+xml" },
        responseType: "text",
      });
      const html = typeof response.data === "string" ? response.data : "";
      if (response.status >= 200 && response.status < 400 && html.trim()) {
        return { kind: "srcdoc", srcdoc: prepareArticleHtml(html, pageUrl) };
      }
    } catch {
      return null;
    }
    return null;
  }

  try {
    const response = await fetch(`/api/article-view/${encodeURIComponent(id)}`, {
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(15000),
    });
    const type = response.headers.get("content-type") || "";
    const html = await response.text();
    if (response.ok && type.includes("text/html") && html.trim() && !looksLikeAppShell(html)) {
      return { kind: "src", src: `/api/article-view/${encodeURIComponent(id)}` };
    }
  } catch {
    // Static hosting has no article proxy.
  }

  // Some publishers allow framing. Sites that send X-Frame-Options still need the proxy or the native fetch.
  return { kind: "src", src: pageUrl };
}
