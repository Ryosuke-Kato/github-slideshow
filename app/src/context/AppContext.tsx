import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { FeedItem } from "../data/content";
import feedSnapshot from "../data/feedSnapshot.json";
import { selectFeed } from "../lib/mixer";
import {
  allLanguageOptions,
  allTopicOptions,
  loadReactions,
  loadSettings,
  saveReactions,
  saveSettings,
  type Reaction,
  type UserReactions,
  type UserSettings,
} from "../lib/storage";

interface AppContextValue {
  settings: UserSettings;
  reactions: UserReactions;
  languageOptions: string[];
  topicOptions: string[];
  feed: FeedItem[];
  savedItems: FeedItem[];
  feedLoading: boolean;
  feedError: string;
  refreshFeed: () => void;
  toggleLanguage: (lang: string) => void;
  setLanguages: (languages: string[]) => void;
  setCommonTopics: (topics: string[]) => void;
  setFirstLanguage: (language: string) => void;
  focusLanguage: (lang: string) => void;
  toggleTopic: (topic: string) => void;
  toggleLanguageTopic: (topic: string) => void;
  addTopic: (topic: string) => void;
  addLanguageTopic: (topic: string) => void;
  setReaction: (id: string, reaction: Reaction) => void;
  toggleSaved: (id: string, item?: FeedItem) => void;
  markRead: (id: string) => void;
  getReaction: (id: string) => Reaction;
  isSaved: (id: string) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);
const USER_KEY = "currents.user.v1";
const READ_KEY = "currents.read.v1";

function userId(): string {
  const existing = localStorage.getItem(USER_KEY);
  if (existing) return existing;
  const created = `u-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(USER_KEY, created);
  return created;
}

function loadRead(): string[] {
  try {
    return JSON.parse(localStorage.getItem(READ_KEY) || "[]") as string[];
  } catch {
    return [];
  }
}

async function loadFeedItems(
  languages: string[],
  topics: string[],
  topicsByLanguage: Record<string, string[]>,
  reactions: UserReactions,
): Promise<FeedItem[]> {
  const disliked = new Set(
    Object.entries(reactions)
      .filter(([, value]) => value.reaction === "dislike")
      .map(([id]) => id),
  );
  try {
    const res = await fetch("/api/feed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: userId(),
        languages,
        topics,
        topicsByLanguage,
        pageSize: 40,
      }),
    });
    const type = res.headers.get("content-type") || "";
    if (res.ok && type.includes("application/json")) {
      const data = (await res.json()) as { items?: FeedItem[] };
      if (Array.isArray(data.items)) return data.items;
    }
  } catch {
    // Published hosting serves the static snapshot when /api is absent.
  }

  // Bundle the snapshot so a host that 404s /api/feed and /feed.json still has articles.
  const bundled = (feedSnapshot as { items?: FeedItem[] }).items ?? [];
  if (bundled.length > 0) {
    return selectFeed(bundled, languages, topics, disliked, 40, topicsByLanguage);
  }

  const snap = await fetch("/feed.json", { cache: "no-store" });
  if (!snap.ok) throw new Error("Feed snapshot unavailable");
  const data = (await snap.json()) as { items?: FeedItem[] };
  return selectFeed(data.items ?? [], languages, topics, disliked, 40, topicsByLanguage);
}

async function postFeedback(itemId: string, type: string) {
  try {
    await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: userId(), itemId, type }),
    });
  } catch {
    // Local reactions still apply if the feed API is briefly unavailable.
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [reactions, setReactions] = useState<UserReactions>(() => loadReactions());
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState("");
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveReactions(reactions);
  }, [reactions]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setFeedLoading(true);
      setFeedError("");
      try {
        const items = await loadFeedItems(
          settings.languages,
          settings.commonTopics,
          settings.topicsByLanguage,
          reactions,
        );
        if (!cancelled) setFeed(items);
      } catch (error) {
        if (!cancelled) {
          setFeedError(error instanceof Error ? error.message : "Feed unavailable");
          setFeed([]);
        }
      } finally {
        if (!cancelled) setFeedLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [settings, reactions, refreshNonce]);

  const languageOptions = useMemo(() => allLanguageOptions(settings), [settings]);
  const topicOptions = useMemo(() => allTopicOptions(settings), [settings]);

  const [savedStore, setSavedStore] = useState<FeedItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("currents.savedItems.v1") || "[]") as FeedItem[];
    } catch {
      return [];
    }
  });

  const savedItems = useMemo(() => {
    const byId = new Map(savedStore.map((item) => [item.id, item]));
    for (const item of feed) {
      if (reactions[item.id]?.saved) byId.set(item.id, item);
    }
    return [...byId.values()].filter((item) => reactions[item.id]?.saved);
  }, [feed, reactions, savedStore]);

  useEffect(() => {
    localStorage.setItem("currents.savedItems.v1", JSON.stringify(savedItems));
  }, [savedItems]);

  const refreshFeed = useCallback(() => setRefreshNonce((n) => n + 1), []);

  const toggleLanguage = (lang: string) => {
    setSettings((prev) => {
      const has = prev.languages.includes(lang);
      const languages = has ? prev.languages.filter((l) => l !== lang) : [...prev.languages, lang];
      const focusedLanguage =
        prev.focusedLanguage && languages.includes(prev.focusedLanguage)
          ? prev.focusedLanguage
          : (languages[0] ?? null);
      return { ...prev, languages, focusedLanguage };
    });
  };

  const setLanguages = (languages: string[]) => {
    setSettings((prev) => ({
      ...prev,
      languages,
      focusedLanguage:
        prev.focusedLanguage && languages.includes(prev.focusedLanguage)
          ? prev.focusedLanguage
          : (languages[0] ?? null),
    }));
  };

  const setCommonTopics = (topics: string[]) => {
    const common = new Set(topics);
    setSettings((prev) => ({
      ...prev,
      commonTopics: [...new Set(topics)],
      topicsByLanguage: Object.fromEntries(
        Object.entries(prev.topicsByLanguage)
          .map(([lang, list]) => [lang, list.filter((topic) => !common.has(topic))] as const)
          .filter(([, list]) => list.length > 0),
      ),
    }));
  };

  const setFirstLanguage = (language: string) => {
    setSettings((prev) => {
      const without = prev.languages.filter((lang) => lang !== language);
      const languages = [language, ...without];
      const focusedLanguage =
        prev.focusedLanguage && languages.includes(prev.focusedLanguage)
          ? prev.focusedLanguage
          : language;
      return { ...prev, languages, focusedLanguage };
    });
  };

  const focusLanguage = (lang: string) => {
    setSettings((prev) => ({ ...prev, focusedLanguage: lang }));
  };

  const toggleLanguageTopic = (topic: string) => {
    setSettings((prev) => {
      const lang = prev.focusedLanguage;
      if (!lang || prev.commonTopics.includes(topic)) return prev;
      const current = prev.topicsByLanguage[lang] ?? [];
      const next = current.includes(topic)
        ? current.filter((item) => item !== topic)
        : [...current, topic];
      const topicsByLanguage = { ...prev.topicsByLanguage };
      if (next.length === 0) delete topicsByLanguage[lang];
      else topicsByLanguage[lang] = next;
      return { ...prev, topicsByLanguage };
    });
  };

  const toggleTopic = (topic: string) => {
    setSettings((prev) => {
      const has = prev.commonTopics.includes(topic);
      return {
        ...prev,
        commonTopics: has
          ? prev.commonTopics.filter((t) => t !== topic)
          : [...prev.commonTopics, topic],
      };
    });
  };

  const addTopic = (topic: string) => {
    const trimmed = topic.trim();
    if (!trimmed) return;
    setSettings((prev) => ({
      ...prev,
      customTopics: prev.customTopics.includes(trimmed)
        ? prev.customTopics
        : [...prev.customTopics, trimmed],
      commonTopics: prev.commonTopics.includes(trimmed)
        ? prev.commonTopics
        : [...prev.commonTopics, trimmed],
    }));
  };

  const addLanguageTopic = (topic: string) => {
    const trimmed = topic.trim();
    if (!trimmed) return;
    setSettings((prev) => {
      const lang = prev.focusedLanguage;
      if (!lang) return prev;
      const customTopics = prev.customTopics.includes(trimmed)
        ? prev.customTopics
        : [...prev.customTopics, trimmed];
      if (prev.commonTopics.includes(trimmed)) return { ...prev, customTopics };
      const current = prev.topicsByLanguage[lang] ?? [];
      const next = current.includes(trimmed) ? current : [...current, trimmed];
      return {
        ...prev,
        customTopics,
        topicsByLanguage: { ...prev.topicsByLanguage, [lang]: next },
      };
    });
  };

  const setReaction = (id: string, reaction: Reaction) => {
    setReactions((prev) => {
      const current = prev[id] ?? { reaction: "none" as Reaction, saved: false };
      const nextReaction = current.reaction === reaction ? "none" : reaction;
      return { ...prev, [id]: { ...current, reaction: nextReaction } };
    });
    const current = reactions[id]?.reaction ?? "none";
    const next = current === reaction ? "none" : reaction;
    if (next === "like" || next === "dislike") void postFeedback(id, next);
    if (next === "dislike") refreshFeed();
  };

  const toggleSaved = (id: string, known?: FeedItem) => {
    const item = known ?? feed.find((entry) => entry.id === id) ?? savedStore.find((entry) => entry.id === id);
    setReactions((prev) => {
      const current = prev[id] ?? { reaction: "none" as Reaction, saved: false };
      return { ...prev, [id]: { ...current, saved: !current.saved } };
    });
    if (item) {
      setSavedStore((prev) => {
        const exists = prev.some((entry) => entry.id === id);
        if (reactions[id]?.saved) return prev.filter((entry) => entry.id !== id);
        return exists ? prev : [...prev, item];
      });
    }
    if (!reactions[id]?.saved) void postFeedback(id, "save");
  };

  const markRead = (id: string) => {
    const read = new Set(loadRead());
    read.add(id);
    localStorage.setItem(READ_KEY, JSON.stringify([...read]));
    void postFeedback(id, "click");
  };

  const value: AppContextValue = {
    settings,
    reactions,
    languageOptions,
    topicOptions,
    feed,
    savedItems,
    feedLoading,
    feedError,
    refreshFeed,
    toggleLanguage,
    setLanguages,
    setCommonTopics,
    setFirstLanguage,
    focusLanguage,
    toggleTopic,
    toggleLanguageTopic,
    addTopic,
    addLanguageTopic,
    setReaction,
    toggleSaved,
    markRead,
    getReaction: (id) => reactions[id]?.reaction ?? "none",
    isSaved: (id) => Boolean(reactions[id]?.saved),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
