import { useEffect, useState, type FormEvent } from "react";
import { TagPicker } from "../components/TagPicker";
import { useApp } from "../context/AppContext";

export function SettingsPage() {
  const {
    settings,
    languageOptions,
    topicOptions,
    topicOptionsForFocusedLanguage,
    newsApiKey,
    newsStatus,
    feedLoading,
    setNewsApiKey,
    refreshFeed,
    selectLanguage,
    toggleCommonTopic,
    toggleLanguageTopic,
    addLanguage,
    addCommonTopic,
    addLanguageTopic,
  } = useApp();

  const [draftKey, setDraftKey] = useState(newsApiKey);
  useEffect(() => {
    setDraftKey(newsApiKey);
  }, [newsApiKey]);
  const focused = settings.focusedLanguage;
  const languageTopics = focused
    ? (settings.topicsByLanguage[focused] ?? [])
    : [];

  const saveKey = (e: FormEvent) => {
    e.preventDefault();
    setNewsApiKey(draftKey.trim());
  };

  return (
    <div className="page page--settings">
      <header className="page-header page-header--center">
        <p className="brand">Currents</p>
        <h1>Setting</h1>
        <p className="lede">
          Common topics apply everywhere; add extras per selected language.
        </p>
      </header>

      <section className="tag-section api-section">
        <div className="tag-section__head">
          <h2>NewsAPI.org</h2>
          <p>
            Free developer key from{" "}
            <a href="https://newsapi.org/register" target="_blank" rel="noreferrer">
              newsapi.org
            </a>{" "}
            (100 requests/day). Languages: English, Français, 中文, Español.
            Key stays on this device. Leave empty for sample articles.
          </p>
        </div>
        <form className="api-key-form" onSubmit={saveKey}>
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="Paste NewsAPI.org key"
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
            aria-label="NewsAPI.org API key"
          />
          <button type="submit" className="tag-add-confirm">
            Save
          </button>
          <button
            type="button"
            className="tag-add-cancel"
            onClick={() => {
              setDraftKey("");
              setNewsApiKey("");
            }}
          >
            Clear
          </button>
          <button
            type="button"
            className="tag-add-confirm api-refresh"
            onClick={() => refreshFeed()}
            disabled={feedLoading || !newsApiKey.trim()}
          >
            {feedLoading ? "Loading…" : "Refresh feed"}
          </button>
        </form>
        <p className="api-status" role="status">
          {newsStatus.kind === "live" &&
            `Live · ${newsStatus.count} articles${newsStatus.cached ? " (cached 15m)" : ""}`}
          {newsStatus.kind === "sample" &&
            "Sample corpus · add a NewsAPI.org key to pull live news"}
          {newsStatus.kind === "error" && `Error · ${newsStatus.message}`}
        </p>
      </section>

      <TagPicker
        label="Common Topics"
        hint="Applied to the news feed in all languages selected."
        options={topicOptions}
        selected={settings.commonTopics}
        onToggle={toggleCommonTopic}
        onAdd={addCommonTopic}
        placeholder="Custom common topic"
      />

      <TagPicker
        label="Language"
        hint="Tap a language to select and edit it. Tap a different selected language to switch. Tap the focused one again to remove."
        options={languageOptions}
        selected={settings.languages}
        focused={focused}
        onToggle={selectLanguage}
        onAdd={addLanguage}
        placeholder="Custom language"
      />

      <section className="lang-topics">
        <div className="tag-section__head">
          <h2>Topics per language (Selected)</h2>
          <p>Options already in Common Topics are hidden here.</p>
        </div>

        {focused && settings.languages.includes(focused) ? (
          <div className="lang-topics__panel">
            <div className="lang-topics__badge">
              <span>{focused}</span>
              <span className="lang-topics__check" aria-hidden="true">
                ✓
              </span>
            </div>
            <TagPicker
              embedded
              label={`${focused} topics`}
              options={topicOptionsForFocusedLanguage}
              selected={languageTopics}
              onToggle={toggleLanguageTopic}
              onAdd={addLanguageTopic}
              placeholder={`Topic for ${focused}`}
            />
          </div>
        ) : (
          <div className="empty-state empty-state--compact">
            <p>Select a language above to set topics unique to that language.</p>
          </div>
        )}
      </section>
    </div>
  );
}
