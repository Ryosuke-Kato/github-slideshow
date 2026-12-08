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
  languageTopicOptions,
  loadReactions,
  loadSettings,
  saveReactions,
  saveSettings,
  stripCommonFromLanguageMap,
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
  /** Language click: select+focus, focus if already selected, or deselect if focused. */
  selectLanguage: (lang: string) => void;
  toggleCommonTopic: (topic: string) => void;
  toggleLanguageTopic: (topic: string) => void;
  addLanguage: (lang: string) => void;
  addCommonTopic: (topic: string) => void;
  addLanguageTopic: (topic: string) => void;
  setReaction: (id: string, reaction: Reaction) => void;
  toggleSaved: (id: string) => void;
  getReaction: (id: string) => Reaction;
  isSaved: (id: string) => boolean;
  topicOptionsForFocusedLanguage: string[];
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
  const topicOptionsForFocusedLanguage = useMemo(() => {
    if (!settings.focusedLanguage) return [];
    return languageTopicOptions(settings);
  }, [settings]);

  const feed = useMemo(
    () => rankFeed(FEED_ITEMS, settings, reactions),
    [settings, reactions],
  );

  const savedItems = useMemo(
    () => FEED_ITEMS.filter((item) => reactions[item.id]?.saved),
    [reactions],
  );

  const selectLanguage = (lang: string) => {
    setSettings((prev) => {
      const selected = prev.languages.includes(lang);
      if (selected) {
        if (prev.focusedLanguage === lang) {
          const languages = prev.languages.filter((l) => l !== lang);
          const { [lang]: _removed, ...rest } = prev.topicsByLanguage;
          return {
            ...prev,
            languages,
            topicsByLanguage: rest,
            focusedLanguage: languages[0] ?? null,
          };
        }
        return { ...prev, focusedLanguage: lang };
      }
      return {
        ...prev,
        languages: [...prev.languages, lang],
        focusedLanguage: lang,
      };
    });
  };

  const toggleCommonTopic = (topic: string) => {
    setSettings((prev) => {
      const has = prev.commonTopics.includes(topic);
      const commonTopics = has
        ? prev.commonTopics.filter((t) => t !== topic)
        : [...prev.commonTopics, topic];
      return {
        ...prev,
        commonTopics,
        // Drop from per-language lists when moved into common (sketch note).
        topicsByLanguage: has
          ? prev.topicsByLanguage
          : stripCommonFromLanguageMap(prev.topicsByLanguage, commonTopics),
      };
    });
  };

  const toggleLanguageTopic = (topic: string) => {
    setSettings((prev) => {
      const lang = prev.focusedLanguage;
      if (!lang || prev.commonTopics.includes(topic)) return prev;
      const current = prev.topicsByLanguage[lang] ?? [];
      const has = current.includes(topic);
      const nextTopics = has
        ? current.filter((t) => t !== topic)
        : [...current, topic];
      const topicsByLanguage = { ...prev.topicsByLanguage };
      if (nextTopics.length === 0) delete topicsByLanguage[lang];
      else topicsByLanguage[lang] = nextTopics;
      return { ...prev, topicsByLanguage };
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
      return {
        ...prev,
        customLanguages,
        languages,
        focusedLanguage: trimmed,
      };
    });
  };

  const addCommonTopic = (topic: string) => {
    const trimmed = topic.trim();
    if (!trimmed) return;
    setSettings((prev) => {
      const customTopics = prev.customTopics.includes(trimmed)
        ? prev.customTopics
        : [...prev.customTopics, trimmed];
      const commonTopics = prev.commonTopics.includes(trimmed)
        ? prev.commonTopics
        : [...prev.commonTopics, trimmed];
      return {
        ...prev,
        customTopics,
        commonTopics,
        topicsByLanguage: stripCommonFromLanguageMap(
          prev.topicsByLanguage,
          commonTopics,
        ),
      };
    });
  };

  const addLanguageTopic = (topic: string) => {
    const trimmed = topic.trim();
    if (!trimmed) return;
    setSettings((prev) => {
      const lang = prev.focusedLanguage;
      if (!lang) return prev;
      // If it belongs in common already, ignore for per-language.
      if (prev.commonTopics.includes(trimmed)) return prev;
      const customTopics = prev.customTopics.includes(trimmed)
        ? prev.customTopics
        : [...prev.customTopics, trimmed];
      const current = prev.topicsByLanguage[lang] ?? [];
      const nextTopics = current.includes(trimmed)
        ? current
        : [...current, trimmed];
      return {
        ...prev,
        customTopics,
        topicsByLanguage: { ...prev.topicsByLanguage, [lang]: nextTopics },
      };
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
    selectLanguage,
    toggleCommonTopic,
    toggleLanguageTopic,
    addLanguage,
    addCommonTopic,
    addLanguageTopic,
    setReaction,
    toggleSaved,
    getReaction,
    isSaved,
    topicOptionsForFocusedLanguage,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
