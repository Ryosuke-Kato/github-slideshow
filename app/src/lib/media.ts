import { displayMediaUrl, mediaUrlCandidates } from "./publisherUrl";

export const SAMPLE_IMAGE = "/sample-article.svg";

export function thumbnailSrc(url: string | undefined): string {
  const value = String(url || "").trim();
  if (!value || value.includes("sample-article") || /people\.com\.cn\/img\/|counter\.people\.cn|\/c\.gif/i.test(value)) {
    return SAMPLE_IMAGE;
  }
  return displayMediaUrl(value) || SAMPLE_IMAGE;
}

export function thumbnailCandidates(url: string | undefined): string[] {
  const value = String(url || "").trim();
  if (!value || value.includes("sample-article")) return [SAMPLE_IMAGE];
  return [...new Set([...mediaUrlCandidates(value), SAMPLE_IMAGE])];
}
