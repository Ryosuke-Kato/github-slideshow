const CHALLENGE_MARKERS = [
  "火山引擎",
  "正在进行安全检测",
  "为保障您的访问安全",
  "__waf_verification_challenge",
  "Just a moment...",
  "cf-browser-verification",
  "challenge-platform",
];

export function isChallengeText(value: string | undefined): boolean {
  const text = String(value || "");
  return CHALLENGE_MARKERS.some((marker) => text.includes(marker));
}

export function isChallengeHtml(html: string | undefined): boolean {
  const text = String(html || "");
  if (!text.trim()) return false;
  if (isChallengeText(text)) return true;
  return text.includes("请耐心等待") && text.includes("安全检测");
}

export function readableParagraphs(paragraphs: string[] | undefined): string[] {
  return (paragraphs || [])
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph && !isChallengeText(paragraph) && !/googletag|document\.write\s*\(|window\.[A-Za-z_$][\w$]*\s*=/.test(paragraph));
}
