const HTTPS_UPGRADE_HOSTS = new Set([
  "www.chinanews.com.cn",
  "chinanews.com.cn",
  "www.cma.gov.cn",
  "cma.gov.cn",
  "finance.people.com.cn",
  "sports.sina.com.cn",
  "sports.sina.cn",
  "tech.sina.com.cn",
  "news.sina.com.cn",
]);

function parseUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url;
  } catch {
    return null;
  }
}

/** Unwrap RSS redirect links and prefer HTTPS when that host serves it. */
export function normalizePublisherUrl(raw: string): string {
  const parsed = parseUrl(raw);
  if (!parsed) return "";
  let url = parsed;
  if (url.hostname === "go.rss.sina.com.cn") {
    const inner = url.searchParams.get("url");
    const next = inner ? parseUrl(inner) : null;
    if (next) url = next;
  }
  if (url.protocol === "http:" && HTTPS_UPGRADE_HOSTS.has(url.hostname)) {
    url.protocol = "https:";
  }
  return url.toString();
}

/** People.cn article photos load on www over HTTPS. Other HTTP images try HTTPS first. */
export function displayMediaUrl(raw: string | undefined): string {
  const value = String(raw || "").trim();
  if (!value || value.startsWith("/")) return value;
  const url = parseUrl(value);
  if (!url) return value;
  if (
    url.hostname.endsWith(".people.com.cn") &&
    url.hostname !== "www.people.com.cn" &&
    url.hostname !== "paper.people.com.cn" &&
    /^\/(?:mediafile|NMediaFile)\//i.test(url.pathname)
  ) {
    url.protocol = "https:";
    url.hostname = "www.people.com.cn";
    return url.toString();
  }
  if (url.protocol === "http:") url.protocol = "https:";
  return url.toString();
}

export function mediaUrlCandidates(raw: string | undefined): string[] {
  const original = String(raw || "").trim();
  const preferred = displayMediaUrl(original);
  return [...new Set([preferred, original].filter(Boolean))];
}
