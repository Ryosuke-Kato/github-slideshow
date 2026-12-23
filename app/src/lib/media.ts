export const SAMPLE_IMAGE = "/sample-article.svg";

export function thumbnailSrc(url: string | undefined): string {
  const value = String(url || "").trim();
  return value || SAMPLE_IMAGE;
}
