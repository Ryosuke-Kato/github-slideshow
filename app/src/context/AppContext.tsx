import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { FEED_ITEMS, type FeedItem } from "../data/content";
import { rankFeed } from "../lib/rank";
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
  toggleLanguage: (lang: string) => void;
  toggleTopic: (topic: string) => void;
  addLanguage: (lang: string) => void;
  addTopic: (topic: string) => void;
  setReaction: (id: string, reaction: Reaction) => void;
  toggleSaved: (id: string) => void;
  getReaction: (id: string) => Reaction;
  isSaved: (id: string) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [reactions, setReactions] = useState<UserReactions>(() => loadReactions());

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveReactions(reactions);
  }, [reactions]);

  const languageOptions = useMemo(() => allLanguageOptions(settings), [settings]);
  const topicOptions = useMemo(() => allTopicOptions(settings), [settings]);

  const feed = useMemo(
    () => rankFeed(FEED_ITEMS, settings, reactions),
    [settings, reactions],
  );

  const savedItems = useMemo(
    () => FEED_ITEMS.filter((item) => reactions[item.id]?.saved),
    [reactions],
  );

  const toggleLanguage = (lang: string) => {
    setSettings((prev) => {
      const has = prev.languages.includes(lang);
      return {
        ...prev,
        languages: has
          ? prev.languages.filter((l) => l !== lang)
          : [...prev.languages, lang],
      };
    });
  };

  const toggleTopic = (topic: string) => {
    setSettings((prev) => {
      const has = prev.topics.includes(topic);
      return {
        ...prev,
        topics: has ? prev.topics.filter((t) => t !== topic) : [...prev.topics, topic],
      };
    });
  };

  const addLanguage = (lang: string) => {
    const trimmed = lang.trim();
    if (!trimmed) return;
    setSettings((prev) => {
      const customLanguages = prev.customLanguages.includes(trimmed)
        ? prev.customLanguages
        : [...prev.customLanguages, trimmed];
      const languages = prev.languages.includes(trimmed)
        ? prev.languages
        : [...prev.languages, trimmed];
      return { ...prev, customLanguages, languages };
    });
  };

  const addTopic = (topic: string) => {
    const trimmed = topic.trim();
    if (!trimmed) return;
    setSettings((prev) => {
      const customTopics = prev.customTopics.includes(trimmed)
        ? prev.customTopics
        : [...prev.customTopics, trimmed];
      const topics = prev.topics.includes(trimmed)
        ? prev.topics
        : [...prev.topics, trimmed];
      return { ...prev, customTopics, topics };
    });
  };

  const setReaction = (id: string, reaction: Reaction) => {
    setReactions((prev) => {
      const current = prev[id] ?? { reaction: "none" as Reaction, saved: false };
      const nextReaction = current.reaction === reaction ? "none" : reaction;
      return {
        ...prev,
        [id]: { ...current, reaction: nextReaction },
      };
    });
  };

  const toggleSaved = (id: string) => {
    setReactions((prev) => {
      const current = prev[id] ?? { reaction: "none" as Reaction, saved: false };
      return {
        ...prev,
        [id]: { ...current, saved: !current.saved },
      };
    });
  };

  const getReaction = (id: string): Reaction =>
    reactions[id]?.reaction ?? "none";

  const isSaved = (id: string): boolean => Boolean(reactions[id]?.saved);

  const value: AppContextValue = {
    settings,
    reactions,
    languageOptions,
    topicOptions,
    feed,
    savedItems,
    toggleLanguage,
    toggleTopic,
    addLanguage,
    addTopic,
    setReaction,
    toggleSaved,
    getReaction,
    isSaved,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
