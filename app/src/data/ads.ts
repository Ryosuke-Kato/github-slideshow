import { DEFAULT_LANGUAGES, DEFAULT_TOPICS, type DefaultTopic } from "./content";

export type AdKind = "static" | "video";

export interface AdCreative {
  id: string;
  kind: AdKind;
  topic: DefaultTopic;
  advertiser: string;
  url: string;
  thumbnail: string;
  videoUrl?: string;
  titles: Record<string, string>;
}

const TOPIC_LINE: Record<string, Record<DefaultTopic, string>> = {
  English: Object.fromEntries(DEFAULT_TOPICS.map((topic) => [topic, `${topic} picks for your feed`])) as Record<
    DefaultTopic,
    string
  >,
  Français: Object.fromEntries(
    DEFAULT_TOPICS.map((topic) => [topic, `Sélection ${topic} pour votre fil`]),
  ) as Record<DefaultTopic, string>,
  简体中文: Object.fromEntries(DEFAULT_TOPICS.map((topic) => [topic, `为你的资讯流挑选的${topic}`])) as Record<
    DefaultTopic,
    string
  >,
  繁體中文: Object.fromEntries(DEFAULT_TOPICS.map((topic) => [topic, `為你的資訊流挑選的${topic}`])) as Record<
    DefaultTopic,
    string
  >,
  Español: Object.fromEntries(
    DEFAULT_TOPICS.map((topic) => [topic, `Selección de ${topic} para tu feed`]),
  ) as Record<DefaultTopic, string>,
  日本語: Object.fromEntries(DEFAULT_TOPICS.map((topic) => [topic, `あなたのフィード向け${topic}`])) as Record<
    DefaultTopic,
    string
  >,
  Deutsch: Object.fromEntries(
    DEFAULT_TOPICS.map((topic) => [topic, `${topic}-Auswahl für Ihren Feed`]),
  ) as Record<DefaultTopic, string>,
  Italiano: Object.fromEntries(
    DEFAULT_TOPICS.map((topic) => [topic, `Selezione ${topic} per il tuo feed`]),
  ) as Record<DefaultTopic, string>,
  Português: Object.fromEntries(
    DEFAULT_TOPICS.map((topic) => [topic, `Seleção de ${topic} para o seu feed`]),
  ) as Record<DefaultTopic, string>,
  Türkçe: Object.fromEntries(
    DEFAULT_TOPICS.map((topic) => [topic, `Akışınız için ${topic} seçkisi`]),
  ) as Record<DefaultTopic, string>,
  "Tiếng Việt": Object.fromEntries(
    DEFAULT_TOPICS.map((topic) => [topic, `Gợi ý ${topic} cho bảng tin của bạn`]),
  ) as Record<DefaultTopic, string>,
  Русский: Object.fromEntries(
    DEFAULT_TOPICS.map((topic) => [topic, `Подборка ${topic} для вашей ленты`]),
  ) as Record<DefaultTopic, string>,
  한국어: Object.fromEntries(DEFAULT_TOPICS.map((topic) => [topic, `내 피드용 ${topic} 추천`])) as Record<
    DefaultTopic,
    string
  >,
};

const VIDEO_PREFIX: Record<string, string> = {
  English: "Watch",
  Français: "Voir",
  简体中文: "观看",
  繁體中文: "觀看",
  Español: "Ver",
  日本語: "視聴",
  Deutsch: "Ansehen",
  Italiano: "Guarda",
  Português: "Ver",
  Türkçe: "İzle",
  "Tiếng Việt": "Xem",
  Русский: "Смотреть",
  한국어: "보기",
};

const TOPIC_HUE: Record<DefaultTopic, number> = Object.fromEntries(
  DEFAULT_TOPICS.map((topic, index) => [topic, (index * 27) % 360]),
) as Record<DefaultTopic, number>;

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function adThumbnail(topic: string, kind: AdKind): string {
  const hue = TOPIC_HUE[topic as DefaultTopic] ?? 168;
  const label = kind === "video" ? "VIDEO" : "STORY";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800" viewBox="0 0 640 800">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="hsl(${hue} 42% 28%)"/>
        <stop offset="1" stop-color="hsl(${(hue + 40) % 360} 48% 46%)"/>
      </linearGradient>
    </defs>
    <rect width="640" height="800" fill="url(#g)"/>
    <circle cx="520" cy="120" r="90" fill="rgba(255,255,255,0.12)"/>
    <text x="48" y="120" fill="#fff" font-family="Georgia, serif" font-size="42">${escapeXml(topic)}</text>
    <text x="48" y="720" fill="rgba(255,255,255,0.86)" font-family="sans-serif" font-size="28">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function titlesFor(topic: DefaultTopic, kind: AdKind): Record<string, string> {
  const titles: Record<string, string> = {};
  for (const language of DEFAULT_LANGUAGES) {
    const line = TOPIC_LINE[language]?.[topic] || TOPIC_LINE.English[topic];
    titles[language] = kind === "video" ? `${VIDEO_PREFIX[language] || "Watch"} · ${line}` : line;
  }
  return titles;
}

function slug(topic: string): string {
  return topic.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export const AD_CATALOG: AdCreative[] = DEFAULT_TOPICS.flatMap((topic) => {
  const idBase = slug(topic) || "topic";
  return [
    {
      id: `ad-static-${idBase}`,
      kind: "static" as const,
      topic,
      advertiser: "Polyjournal Partners",
      url: `https://example.com/pr/${idBase}`,
      thumbnail: adThumbnail(topic, "static"),
      titles: titlesFor(topic, "static"),
    },
    {
      id: `ad-video-${idBase}`,
      kind: "video" as const,
      topic,
      advertiser: "Polyjournal Partners",
      url: `https://example.com/pr/${idBase}-video`,
      thumbnail: adThumbnail(topic, "video"),
      videoUrl: "/ads/pr-spot.mp4",
      titles: titlesFor(topic, "video"),
    },
  ];
});

export function adTitle(ad: AdCreative, firstLanguage: string): string {
  return ad.titles[firstLanguage] || ad.titles.English || ad.topic;
}

export function findAd(id: string): AdCreative | undefined {
  return AD_CATALOG.find((ad) => ad.id === id);
}
