import { Capacitor, CapacitorHttp } from "@capacitor/core";

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

export function prepareArticleHtml(html: string, pageUrl: string): string {
  let next = html;
  next = next.replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi, "");
  next = next.replace(/<meta[^>]+http-equiv=["']?X-Frame-Options["']?[^>]*>/gi, "");
  const base = `<base href="${escapeAttr(pageUrl)}">`;
  if (/<head[^>]*>/i.test(next)) return next.replace(/<head[^>]*>/i, (tag) => `${tag}${base}`);
  return `${base}${next}`;
}

function looksLikeAppShell(html: string): boolean {
  return html.includes('id="root"') && html.includes("Currents");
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
