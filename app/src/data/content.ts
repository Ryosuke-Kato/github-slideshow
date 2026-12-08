export type LanguageCode = string;
export type Topic = string;
export type ContentType = "youtube" | "news";

export interface FeedItem {
  id: string;
  type: ContentType;
  title: string;
  description: string;
  language: LanguageCode;
  topic: Topic;
  imageUrl: string;
  duration?: string;
  source: string;
  publishedAt: string;
  url: string;
}

export const DEFAULT_LANGUAGES = ["English", "Français", "中文", "Español", "日本語"];
export const DEFAULT_TOPICS = [
  "Politics",
  "Technology",
  "Food",
  "History",
  "Science",
  "Business",
  "Culture",
  "Sports",
  "Health",
  "Environment",
];

/** Sample multilingual corpus — stands in for live news / YouTube APIs. */
export const FEED_ITEMS: FeedItem[] = [
  {
    id: "yt-1",
    type: "youtube",
    title: "How AI chips reshaped the semiconductor race",
    description:
      "A clear walkthrough of why advanced packaging and power efficiency now decide who leads the AI hardware market.",
    language: "English",
    topic: "Technology",
    imageUrl:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?w=640&h=360&fit=crop",
    duration: "4:57",
    source: "Tech Briefing",
    publishedAt: "2026-12-04T14:00:00Z",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
  {
    id: "news-1",
    type: "news",
    title: "Coalition talks stall over climate spending bill",
    description:
      "Negotiators remain divided on how quickly fossil subsidies should phase out, delaying a key parliamentary vote.",
    language: "English",
    topic: "Politics",
    imageUrl:
      "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=640&h=360&fit=crop",
    source: "Civic Desk",
    publishedAt: "2026-12-05T09:20:00Z",
    url: "#",
  },
  {
    id: "news-2",
    type: "news",
    title: "La France accélère sur les trains de nuit",
    description:
      "Plusieurs lignes nocturnes vont rouvrir d’ici 2027 pour relier les grandes métropoles sans avion.",
    language: "Français",
    topic: "Environment",
    imageUrl:
      "https://images.unsplash.com/photo-1474487548417-781cb71495f3?w=640&h=360&fit=crop",
    source: "Le Signal",
    publishedAt: "2026-12-05T08:10:00Z",
    url: "#",
  },
  {
    id: "yt-2",
    type: "youtube",
    title: "巴黎设计周：可持续材质的新浪潮",
    description:
      "设计师展示用再生纺织与生物塑料打造的家具原型，探讨美学与碳足迹如何共存。",
    language: "中文",
    topic: "Culture",
    imageUrl:
      "https://images.unsplash.com/photo-1497366216548-37526070297c?w=640&h=360&fit=crop",
    duration: "8:12",
    source: "设计现场",
    publishedAt: "2026-12-03T18:30:00Z",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
  {
    id: "news-3",
    type: "news",
    title: "Startups espagnolas impulsan la salud digital",
    description:
      "Un clúster en Barcelona atrae capital para plataformas de seguimiento remoto de pacientes crónicos.",
    language: "Español",
    topic: "Health",
    imageUrl:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=640&h=360&fit=crop",
    source: "Mercado Norte",
    publishedAt: "2026-12-04T11:45:00Z",
    url: "#",
  },
  {
    id: "news-4",
    type: "news",
    title: "Quantum sensors leave the lab for factory floors",
    description:
      "Precision magnetometers are being piloted to detect microscopic flaws in aerospace parts before assembly.",
    language: "English",
    topic: "Science",
    imageUrl:
      "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=640&h=360&fit=crop",
    source: "Lab Wire",
    publishedAt: "2026-12-05T07:00:00Z",
    url: "#",
  },
  {
    id: "yt-3",
    type: "youtube",
    title: "Pourquoi les marchés misent sur l’énergie offshore",
    description:
      "Analyse des projets éoliens en mer du Nord et de leur impact sur les prix de l’électricité en Europe.",
    language: "Français",
    topic: "Business",
    imageUrl:
      "https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=640&h=360&fit=crop",
    duration: "6:41",
    source: "Marchés Live",
    publishedAt: "2026-12-02T16:00:00Z",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
  {
    id: "news-5",
    type: "news",
    title: "東京の都市農業が再注目される理由",
    description:
      "屋上菜園とコミュニティマーケットが、食料自給と地域のつながりを同時に支えている。",
    language: "日本語",
    topic: "Environment",
    imageUrl:
      "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=640&h=360&fit=crop",
    source: "都市ノート",
    publishedAt: "2026-12-04T05:30:00Z",
    url: "#",
  },
  {
    id: "news-6",
    type: "news",
    title: "League finals draw record streaming audience",
    description:
      "Night-game viewership jumped 38% as free highlight clips funneled fans into the live broadcast.",
    language: "English",
    topic: "Sports",
    imageUrl:
      "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=640&h=360&fit=crop",
    source: "Pitch Daily",
    publishedAt: "2026-12-05T02:15:00Z",
    url: "#",
  },
  {
    id: "yt-4",
    type: "youtube",
    title: "Open-source browsers fight back on privacy",
    description:
      "Developers demo tracker blocking, local AI summarization, and why default search deals still matter.",
    language: "English",
    topic: "Technology",
    imageUrl:
      "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=640&h=360&fit=crop",
    duration: "11:03",
    source: "Dev Stage",
    publishedAt: "2026-12-01T20:00:00Z",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
  {
    id: "news-7",
    type: "news",
    title: "中欧班列新线路缩短跨境物流时间",
    description:
      "新开通的货运专线将部分电子产品从内地工厂运至欧洲的时间压缩近两天。",
    language: "中文",
    topic: "Business",
    imageUrl:
      "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=640&h=360&fit=crop",
    source: "经贸观察",
    publishedAt: "2026-12-03T12:00:00Z",
    url: "#",
  },
  {
    id: "news-8",
    type: "news",
    title: "Des chercheurs cartographient les récifs menacés",
    description:
      "Une mission océanographique publie une carte haute résolution des coraux vulnérables au réchauffement.",
    language: "Français",
    topic: "Science",
    imageUrl:
      "https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=640&h=360&fit=crop",
    source: "Océan Mag",
    publishedAt: "2026-12-02T09:40:00Z",
    url: "#",
  },
  {
    id: "yt-5",
    type: "youtube",
    title: "Inside the quiet boom of indie game soundtracks",
    description:
      "Composers explain how limited budgets push inventive scores that now chart alongside blockbuster games.",
    language: "English",
    topic: "Culture",
    imageUrl:
      "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=640&h=360&fit=crop",
    duration: "9:28",
    source: "Score Room",
    publishedAt: "2026-12-04T21:10:00Z",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
  {
    id: "news-9",
    type: "news",
    title: "Vaccine delivery drones expand rural coverage",
    description:
      "Pilot routes cut last-mile wait times for clinics that previously relied on weekly ground shipments.",
    language: "English",
    topic: "Health",
    imageUrl:
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=640&h=360&fit=crop",
    source: "Care Report",
    publishedAt: "2026-12-05T06:25:00Z",
    url: "#",
  },
  {
    id: "news-10",
    type: "news",
    title: "El debate electoral se centra en la vivienda",
    description:
      "Candidatos presentan propuestas para alquiler asequible mientras suben los precios en las grandes ciudades.",
    language: "Español",
    topic: "Politics",
    imageUrl:
      "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=640&h=360&fit=crop",
    source: "Plaza Pública",
    publishedAt: "2026-12-04T17:55:00Z",
    url: "#",
  },
  {
    id: "yt-6",
    type: "youtube",
    title: "衛星データで見る都市のヒートアイランド",
    description:
      "熱分布マップから読み解く緑地の効果と、自治体が取り組む冷却インフラの実例。",
    language: "日本語",
    topic: "Science",
    imageUrl:
      "https://images.unsplash.com/photo-1446776653964-20c1d3a81b06?w=640&h=360&fit=crop",
    duration: "7:15",
    source: "宇宙ラボ",
    publishedAt: "2026-12-03T03:00:00Z",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
  {
    id: "news-11",
    type: "news",
    title: "City markets revive forgotten grain breads",
    description:
      "Bakers across the Midwest are milling heritage wheat again, drawing weekend lines for loaves that taste like archives.",
    language: "English",
    topic: "Food",
    imageUrl:
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=640&h=360&fit=crop",
    source: "Table Notes",
    publishedAt: "2026-12-05T10:05:00Z",
    url: "#",
  },
  {
    id: "news-12",
    type: "news",
    title: "中国芯片初创公司公布低功耗推理方案",
    description:
      "面向边缘设备的新型加速器宣称在同样精度下功耗下降三成，引发供应链关注。",
    language: "中文",
    topic: "Technology",
    imageUrl:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?w=640&h=360&fit=crop",
    source: "科技周刊",
    publishedAt: "2026-12-05T04:40:00Z",
    url: "#",
  },
  {
    id: "news-13",
    type: "news",
    title: "Archives digitize letters from the 1918 flu",
    description:
      "A university consortium released searchable scans that map how families described quarantine life a century ago.",
    language: "English",
    topic: "History",
    imageUrl:
      "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=640&h=360&fit=crop",
    source: "Past Forward",
    publishedAt: "2026-12-04T13:20:00Z",
    url: "#",
  },
];
