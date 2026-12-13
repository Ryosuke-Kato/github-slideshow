import { TagPicker } from "../components/TagPicker";
import { useApp } from "../context/AppContext";

export function SettingsPage() {
  const {
    settings,
    languageOptions,
    topicOptions,
    toggleLanguage,
    toggleTopic,
    addLanguage,
    addTopic,
    refreshFeed,
    feedLoading,
  } = useApp();

  return (
    <div className="page page--settings">
      <header className="page-header page-header--center">
        <p className="brand">Currents</p>
        <h1>Setting</h1>
        <p className="lede">Selected topics apply to every selected language.</p>
      </header>

      <TagPicker
        label="Topics"
        hint="These topics apply identically across the languages you select."
        options={topicOptions}
        selected={settings.commonTopics}
        onToggle={toggleTopic}
        onAdd={addTopic}
        placeholder="Custom topic"
      />

      <TagPicker
        label="Language"
        hint="Tap a language to include or remove it from the feed."
        options={languageOptions}
        selected={settings.languages}
        onToggle={toggleLanguage}
        onAdd={addLanguage}
        placeholder="Custom language"
      />

      <button type="button" className="tag-add-confirm" onClick={() => refreshFeed()} disabled={feedLoading}>
        {feedLoading ? "Loading…" : "Refresh feed"}
      </button>
    </div>
  );
}
