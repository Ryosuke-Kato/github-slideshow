import { useState } from "react";
import { TagPicker } from "../components/TagPicker";
import { useApp } from "../context/AppContext";
import { uiCopyFor } from "../lib/uiCopy";

export function SettingsPage() {
  const {
    settings,
    languageOptions,
    topicOptions,
    toggleLanguage,
    setLanguages,
    focusLanguage,
    toggleTopic,
    toggleLanguageTopic,
    addTopic,
    addLanguageTopic,
    setFirstLanguage,
    refreshFeed,
    feedLoading,
  } = useApp();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [draftLanguages, setDraftLanguages] = useState<string[]>(settings.languages);
  const focused = settings.focusedLanguage;
  const perLanguageOptions = topicOptions.filter((topic) => !settings.commonTopics.includes(topic));
  const copy = uiCopyFor(settings.firstLanguage);

  const openPicker = () => {
    setDraftLanguages(settings.languages);
    setPickerOpen(true);
  };

  const toggleDraft = (lang: string) => {
    setDraftLanguages((prev) =>
      prev.includes(lang) ? prev.filter((item) => item !== lang) : [...prev, lang],
    );
  };

  return (
    <div className="page page--settings">
      <header className="page-header page-header--center">
        <p className="brand">Currents</p>
        <h1>{copy.setting}</h1>
        <p className="lede">{copy.firstLanguageHint}</p>
      </header>

      <section className="tag-section">
        <div className="tag-section__head">
          <h2>{copy.firstLanguage}</h2>
          <p>{copy.firstLanguageHint}</p>
        </div>
        <div className="tag-cloud" role="radiogroup" aria-label={copy.firstLanguage}>
          {languageOptions.map((lang) => {
            const selected = settings.firstLanguage === lang;
            return (
              <button
                key={lang}
                type="button"
                role="radio"
                className={`tag ${selected ? "tag--active" : ""}`}
                aria-checked={selected}
                onClick={() => setFirstLanguage(lang)}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </section>

      <TagPicker
        label={copy.commonTopics}
        hint={copy.commonTopicsHint}
        options={topicOptions}
        selected={settings.commonTopics}
        onToggle={toggleTopic}
        onAdd={addTopic}
        placeholder={copy.commonTopics}
      />

      <section className="tag-section">
        <div className="tag-section__head">
          <h2>{copy.language}</h2>
          <p>{copy.languageHint}</p>
        </div>
        <div className="tag-cloud" role="group" aria-label={copy.language}>
          {settings.languages.map((lang) => (
            <button
              key={lang}
              type="button"
              className={`tag tag--active ${focused === lang ? "tag--focused" : ""}`}
              aria-pressed="true"
              onClick={() => toggleLanguage(lang)}
            >
              {lang}
            </button>
          ))}
          <button type="button" className="tag-plus" aria-label={copy.favoriteLanguages} onClick={openPicker}>
            +
          </button>
        </div>
      </section>

      <section className="lang-topics">
        <div className="tag-section__head">
          <h2>{copy.topicsPerLanguage}</h2>
          <p>{copy.topicsPerLanguageHint}</p>
        </div>
        {settings.languages.length === 0 ? (
          <div className="empty-state empty-state--compact">
            <p>{copy.selectLanguageFirst}</p>
          </div>
        ) : (
          <div className="lang-topics__folder">
            <div className="lang-topics__tabs" role="tablist" aria-label={copy.topicsPerLanguage}>
              {settings.languages.map((lang) => {
                const open = focused === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    role="tab"
                    aria-selected={open}
                    className={`lang-topics__tab ${open ? "is-open" : ""}`}
                    onClick={() => focusLanguage(lang)}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
            {focused ? (
              <div className="lang-topics__panel" role="tabpanel" aria-label={focused}>
                <TagPicker
                  embedded
                  label={focused}
                  options={perLanguageOptions}
                  selected={settings.topicsByLanguage[focused] ?? []}
                  onToggle={toggleLanguageTopic}
                  onAdd={addLanguageTopic}
                  placeholder={focused}
                />
              </div>
            ) : null}
          </div>
        )}
      </section>

      <p className="settings-note">{copy.settingsNote}</p>

      <button type="button" className="tag-add-confirm" onClick={() => refreshFeed()} disabled={feedLoading}>
        {feedLoading ? copy.loading : copy.refreshFeed}
      </button>

      {pickerOpen ? (
        <div className="choice-backdrop" role="presentation" onClick={() => setPickerOpen(false)}>
          <div
            className="choice-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="language-picker-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="language-picker-title">{copy.favoriteLanguages}</h2>
            <p>{copy.favoriteLanguagesHint}</p>
            <div className="choice-list">
              {languageOptions.map((lang) => {
                const checked = draftLanguages.includes(lang);
                return (
                  <label key={lang} className={`choice-row ${checked ? "is-on" : ""}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDraft(lang)}
                    />
                    {lang}
                  </label>
                );
              })}
            </div>
            <div className="choice-actions">
              <button type="button" className="tag-add-cancel" onClick={() => setPickerOpen(false)}>
                {copy.cancel}
              </button>
              <button
                type="button"
                className="tag-add-confirm"
                onClick={() => {
                  setLanguages(draftLanguages);
                  setPickerOpen(false);
                }}
              >
                {copy.done}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
