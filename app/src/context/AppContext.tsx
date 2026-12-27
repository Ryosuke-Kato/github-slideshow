import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { canonicalizeTopic, canonicalizeTopics, type FeedItem } from "../data/content";
import feedSnapshot from "../data/feedSnapshot.json";
import videoSnapshot from "../data/videoSnapshot.json";
import { selectFeedPage, selectVideoFeed } from "../lib/mixer";
import {
  allLanguageOptions,
  allTopicOptions,
  loadReactions,
  loadSettings,
  saveReactions,
  saveSettings,
  type NotificationRoutine,
  type Reaction,
  type UserReactions,
  type UserSettings,
} from "../lib/storage";
import { filterVideosByLanguage } from "../lib/videoLanguage";

interface AppContextValue {
  settings: UserSettings;
  reactions: UserReactions;
  languageOptions: string[];
  topicOptions: string[];
  feed: FeedItem[];
  videoFeed: FeedItem[];
  savedItems: FeedItem[];
  feedLoading: boolean;
  feedLoadingMore: boolean;
  feedHasMore: boolean;
  videoLoading: boolean;
  feedError: string;
  videoError: string;
  refreshFeed: () => void;
  loadMoreFeed: () => void;
  toggleLanguage: (lang: string) => void;
  setLanguages: (languages: string[]) => void;
  setCommonTopics: (topics: string[]) => void;
  setLanguageTopics: (language: string, topics: string[]) => void;
  setFirstLanguage: (language: string) => void;
  setNotification: (notification: NotificationRoutine) => void;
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
const READ_KEY = "currents.read.v1";

function loadRead(): string[] {
  try {
    return JSON.parse(localStorage.getItem(READ_KEY) || "[]") as string[];
  } catch {
    return [];
  }
}

const FEED_PAGE_SIZE = 20;

async function loadFeedPage(
  languages: string[],
  topics: string[],
  topicsByLanguage: Record<string, string[]>,
  reactions: UserReactions,
  page: number,
  excludeIds: string[] = [],
): Promise<{ items: FeedItem[]; hasMore: boolean }> {
  const disliked = new Set(
    Object.entries(reactions)
      .filter(([, value]) => value.reaction === "dislike")
      .map(([id]) => id),
  );
  const excluded = new Set(excludeIds);
  try {
    const res = await fetch("/api/feed", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        languages,
        topics,
        topicsByLanguage,
        pageSize: FEED_PAGE_SIZE,
        // Shown ids are the cursor. Keep page at 0 so the server returns the
        // next unseen slice instead of skipping ahead.
        page: excludeIds.length > 0 ? 0 : page,
        excludeIds,
      }),
      signal: AbortSignal.timeout(8000),
    });
    const type = res.headers.get("content-type") || "";
    if (res.ok && type.includes("application/json")) {
      const data = (await res.json()) as { items?: FeedItem[]; hasMore?: boolean };
      if (Array.isArray(data.items)) {
        return {
          items: data.items,
          hasMore: Boolean(data.hasMore ?? data.items.length >= FEED_PAGE_SIZE),
        };
      }
    }
  } catch {
    // Published hosting serves the static snapshot when /api is absent.
  }

  const bundled = (feedSnapshot as { items?: FeedItem[] }).items ?? [];
  if (bundled.length > 0) {
    return selectFeedPage(
      bundled,
      languages,
      topics,
      disliked,
      FEED_PAGE_SIZE,
      topicsByLanguage,
      page,
      excluded,
    );
  }

  const snap = await fetch("/feed.json", { cache: "no-store" });
  if (!snap.ok) throw new Error("Feed snapshot unavailable");
  const data = (await snap.json()) as { items?: FeedItem[] };
  return selectFeedPage(
    data.items ?? [],
    languages,
    topics,
    disliked,
    FEED_PAGE_SIZE,
    topicsByLanguage,
    page,
    excluded,
  );
}

function loadVideoItems(
  languages: string[],
  topics: string[],
  topicsByLanguage: Record<string, string[]>,
  reactions: UserReactions,
): FeedItem[] {
  const disliked = new Set(
    Object.entries(reactions)
      .filter(([, value]) => value.reaction === "dislike")
      .map(([id]) => id),
  );
  const bundled = filterVideosByLanguage(
    ((videoSnapshot as { items?: FeedItem[] }).items ?? []).filter((item) => item.type === "video"),
  );
  return selectVideoFeed(bundled, languages, topics, disliked, topicsByLanguage);
}

async function postFeedback(itemId: string, type: string) {
  try {
    await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, type }),
    });
  } catch {
    // Local reactions still apply if the feed API is briefly unavailable.
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [reactions, setReactions] = useState<UserReactions>(() => loadReactions());
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [videoFeed, setVideoFeed] = useState<FeedItem[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedLoadingMore, setFeedLoadingMore] = useState(false);
  const [feedHasMore, setFeedHasMore] = useState(true);
  const loadMoreInFlight = useRef(false);
  const [videoLoading, setVideoLoading] = useState(true);
  const [feedError, setFeedError] = useState("");
  const [videoError, setVideoError] = useState("");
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
      setFeedLoadingMore(false);
      loadMoreInFlight.current = false;
      setFeedHasMore(true);
      setVideoLoading(true);
      setFeedError("");
      setVideoError("");
      try {
        const page = await loadFeedPage(
          settings.languages,
          settings.commonTopics,
          settings.topicsByLanguage,
          reactions,
          0,
        );
        if (!cancelled) {
          setFeed(page.items);
          setFeedHasMore(page.hasMore);
        }
      } catch (error) {
        if (!cancelled) {
          setFeedError(error instanceof Error ? error.message : "Feed unavailable");
          setFeed([]);
          setFeedHasMore(false);
        }
      } finally {
        if (!cancelled) setFeedLoading(false);
      }

      try {
        const videos = loadVideoItems(
          settings.languages,
          settings.commonTopics,
          settings.topicsByLanguage,
          reactions,
        );
        if (!cancelled) setVideoFeed(videos);
      } catch (error) {
        if (!cancelled) {
          setVideoError(error instanceof Error ? error.message : "Watch unavailable");
          setVideoFeed([]);
        }
      } finally {
        if (!cancelled) setVideoLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [
    settings.languages,
    settings.commonTopics,
    settings.topicsByLanguage,
    reactions,
    refreshNonce,
  ]);

  const loadMoreFeed = useCallback(() => {
    if (feedLoading || feedLoadingMore || !feedHasMore || loadMoreInFlight.current) return;
    loadMoreInFlight.current = true;
    setFeedLoadingMore(true);
    void (async () => {
      try {
        const page = await loadFeedPage(
          settings.languages,
          settings.commonTopics,
          settings.topicsByLanguage,
          reactions,
          0,
          feed.map((item) => item.id),
        );
        setFeed((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const appended = page.items.filter((item) => !seen.has(item.id));
          return appended.length ? [...prev, ...appended] : prev;
        });
        setFeedHasMore(page.hasMore && page.items.length > 0);
      } catch {
        setFeedHasMore(false);
      } finally {
        loadMoreInFlight.current = false;
        setFeedLoadingMore(false);
      }
    })();
  }, [
    feed,
    feedHasMore,
    feedLoading,
    feedLoadingMore,
    reactions,
    settings.commonTopics,
    settings.languages,
    settings.topicsByLanguage,
  ]);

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
    for (const item of [...feed, ...videoFeed]) {
      if (reactions[item.id]?.saved) byId.set(item.id, item);
    }
    return [...byId.values()].filter((item) => reactions[item.id]?.saved);
  }, [feed, reactions, savedStore, videoFeed]);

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
      const firstLanguage = languages[0] ?? prev.firstLanguage;
      return { ...prev, languages, focusedLanguage, firstLanguage };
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
      firstLanguage: languages[0] ?? prev.firstLanguage,
    }));
  };

  const setCommonTopics = (topics: string[]) => {
    const commonTopics = canonicalizeTopics(topics);
    const common = new Set<string>(commonTopics);
    setSettings((prev) => ({
      ...prev,
      commonTopics,
      topicsByLanguage: Object.fromEntries(
        Object.entries(prev.topicsByLanguage)
          .map(([lang, list]) => [lang, list.filter((topic) => !common.has(topic))] as const)
          .filter(([, list]) => list.length > 0),
      ),
    }));
  };

  const setLanguageTopics = (language: string, topics: string[]) => {
    const next = canonicalizeTopics(topics);
    setSettings((prev) => {
      const filtered = next.filter((topic) => !prev.commonTopics.includes(topic));
      const topicsByLanguage = { ...prev.topicsByLanguage };
      if (filtered.length === 0) delete topicsByLanguage[language];
      else topicsByLanguage[language] = filtered;
      return { ...prev, topicsByLanguage };
    });
  };

  const focusLanguage = (lang: string) => {
    setSettings((prev) => ({ ...prev, focusedLanguage: lang }));
  };

  const setNotification = (notification: NotificationRoutine) => {
    setSettings((prev) => ({ ...prev, notification }));
  };

  const setFirstLanguage = (language: string) => {
    setSettings((prev) => {
      const without = prev.languages.filter((lang) => lang !== language);
      const languages = [language, ...without];
      const focusedLanguage =
        prev.focusedLanguage && languages.includes(prev.focusedLanguage)
          ? prev.focusedLanguage
          : language;
      return { ...prev, languages, focusedLanguage, firstLanguage: language };
    });
  };

  const toggleLanguageTopic = (topic: string) => {
    const canonical = canonicalizeTopic(topic);
    if (!canonical) return;
    setSettings((prev) => {
      const lang = prev.focusedLanguage;
      if (!lang || prev.commonTopics.includes(canonical)) return prev;
      const current = prev.topicsByLanguage[lang] ?? [];
      const next = current.includes(canonical)
        ? current.filter((item) => item !== canonical)
        : [...current, canonical];
      const topicsByLanguage = { ...prev.topicsByLanguage };
      if (next.length === 0) delete topicsByLanguage[lang];
      else topicsByLanguage[lang] = next;
      return { ...prev, topicsByLanguage };
    });
  };

  const toggleTopic = (topic: string) => {
    const canonical = canonicalizeTopic(topic);
    if (!canonical) return;
    setSettings((prev) => {
      const has = prev.commonTopics.includes(canonical);
      return {
        ...prev,
        commonTopics: has
          ? prev.commonTopics.filter((t) => t !== canonical)
          : [...prev.commonTopics, canonical],
      };
    });
  };

  // Free-text topics are disabled; keep no-op handlers for older callers.
  const addTopic = (_topic: string) => {};
  const addLanguageTopic = (_topic: string) => {};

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
    const item =
      known ??
      feed.find((entry) => entry.id === id) ??
      videoFeed.find((entry) => entry.id === id) ??
      savedStore.find((entry) => entry.id === id);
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
    videoFeed,
    savedItems,
    feedLoading,
    feedLoadingMore,
    feedHasMore,
    videoLoading,
    feedError,
    videoError,
    refreshFeed,
    loadMoreFeed,
    toggleLanguage,
    setLanguages,
    setCommonTopics,
    setLanguageTopics,
    setFirstLanguage,
    setNotification,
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
