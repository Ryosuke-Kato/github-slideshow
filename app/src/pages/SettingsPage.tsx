import { TagPicker } from "../components/TagPicker";
import { useApp } from "../context/AppContext";

export function SettingsPage() {
  const {
    settings,
    languageOptions,
    topicOptions,
    topicOptionsForFocusedLanguage,
    selectLanguage,
    toggleCommonTopic,
    toggleLanguageTopic,
    addLanguage,
    addCommonTopic,
    addLanguageTopic,
  } = useApp();

  const focused = settings.focusedLanguage;
  const languageTopics = focused
    ? (settings.topicsByLanguage[focused] ?? [])
    : [];

  return (
    <div className="page page--settings">
      <header className="page-header page-header--center">
        <p className="brand">Currents</p>
        <h1>Setting</h1>
        <p className="lede">
          Common topics apply everywhere; add extras per selected language.
        </p>
      </header>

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
