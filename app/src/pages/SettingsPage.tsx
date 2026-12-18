import { useState } from "react";
import { topicLabel } from "../data/content";
import { useApp } from "../context/AppContext";
import { uiCopyFor } from "../lib/uiCopy";

type PickerKind = "languages" | "commonTopics" | "languageTopics" | null;

export function SettingsPage() {
  const {
    settings,
    languageOptions,
    topicOptions,
    toggleLanguage,
    setLanguages,
    setCommonTopics,
    setLanguageTopics,
    focusLanguage,
    setFirstLanguage,
    refreshFeed,
    feedLoading,
  } = useApp();

  const [picker, setPicker] = useState<PickerKind>(null);
  const [draftLanguages, setDraftLanguages] = useState<string[]>(settings.languages);
  const [draftCommonTopics, setDraftCommonTopics] = useState<string[]>(settings.commonTopics);
  const [draftTopicsByLanguage, setDraftTopicsByLanguage] = useState<Record<string, string[]>>({});
  const [draftTopicLanguage, setDraftTopicLanguage] = useState<string | null>(
    settings.focusedLanguage,
  );
  const focused = settings.focusedLanguage;
  const copy = uiCopyFor(settings.firstLanguage);
  const draftLanguageTopics = draftTopicLanguage
    ? (draftTopicsByLanguage[draftTopicLanguage] ?? [])
    : [];

  const openLanguagePicker = () => {
    setDraftLanguages(settings.languages);
    setPicker("languages");
  };

  const openCommonTopicsPicker = () => {
    setDraftCommonTopics(settings.commonTopics);
    setPicker("commonTopics");
  };

  const openLanguageTopicsPicker = () => {
    const lang = settings.focusedLanguage ?? settings.languages[0] ?? null;
    setDraftTopicLanguage(lang);
    setDraftTopicsByLanguage(
      Object.fromEntries(
        settings.languages.map((item) => [item, settings.topicsByLanguage[item] ?? []]),
      ),
    );
    setPicker("languageTopics");
  };

  const toggleDraftLanguage = (lang: string) => {
    setDraftLanguages((prev) =>
      prev.includes(lang) ? prev.filter((item) => item !== lang) : [...prev, lang],
    );
  };

  const toggleDraftCommonTopic = (topic: string) => {
    setDraftCommonTopics((prev) =>
      prev.includes(topic) ? prev.filter((item) => item !== topic) : [...prev, topic],
    );
  };

  const toggleDraftLanguageTopic = (topic: string) => {
    if (!draftTopicLanguage) return;
    setDraftTopicsByLanguage((prev) => {
      const current = prev[draftTopicLanguage] ?? [];
      const next = current.includes(topic)
        ? current.filter((item) => item !== topic)
        : [...current, topic];
      return { ...prev, [draftTopicLanguage]: next };
    });
  };

  const languageTopicChoices = topicOptions.filter(
    (topic) => !settings.commonTopics.includes(topic),
  );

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

      <section className="tag-section">
        <div className="settings-row">
          <div className="tag-section__head">
            <h2>{copy.commonTopics}</h2>
            <p>{copy.commonTopicsHint}</p>
          </div>
          <button
            type="button"
            className="tag-plus"
            aria-label={copy.commonTopics}
            onClick={openCommonTopicsPicker}
          >
            +
          </button>
        </div>
      </section>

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
          <button type="button" className="tag-plus" aria-label={copy.favoriteLanguages} onClick={openLanguagePicker}>
            +
          </button>
        </div>
      </section>

      <section className="tag-section">
        <div className="settings-row">
          <div className="tag-section__head">
            <h2>{copy.topicsPerLanguage}</h2>
            <p>{copy.topicsPerLanguageHint}</p>
          </div>
          <button
            type="button"
            className="tag-plus"
            aria-label={copy.topicsPerLanguage}
            onClick={openLanguageTopicsPicker}
            disabled={settings.languages.length === 0}
          >
            +
          </button>
        </div>
        {settings.languages.length === 0 ? (
          <div className="empty-state empty-state--compact">
            <p>{copy.selectLanguageFirst}</p>
          </div>
        ) : null}
      </section>

      <p className="settings-note">{copy.settingsNote}</p>

      <button type="button" className="tag-add-confirm" onClick={() => refreshFeed()} disabled={feedLoading}>
        {feedLoading ? copy.loading : copy.refreshFeed}
      </button>

      {picker === "languages" ? (
        <div className="choice-backdrop" role="presentation" onClick={() => setPicker(null)}>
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
                    <input type="checkbox" checked={checked} onChange={() => toggleDraftLanguage(lang)} />
                    {lang}
                  </label>
                );
              })}
            </div>
            <div className="choice-actions">
              <button type="button" className="tag-add-cancel" onClick={() => setPicker(null)}>
                {copy.cancel}
              </button>
              <button
                type="button"
                className="tag-add-confirm"
                onClick={() => {
                  setLanguages(draftLanguages);
                  setPicker(null);
                }}
              >
                {copy.done}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {picker === "commonTopics" ? (
        <div className="choice-backdrop" role="presentation" onClick={() => setPicker(null)}>
          <div
            className="choice-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="common-topics-picker-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="common-topics-picker-title">{copy.commonTopics}</h2>
            <p>{copy.commonTopicsHint}</p>
            <div className="choice-list">
              {topicOptions.map((topic) => {
                const checked = draftCommonTopics.includes(topic);
                return (
                  <label key={topic} className={`choice-row ${checked ? "is-on" : ""}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDraftCommonTopic(topic)}
                    />
                    <span>{topicLabel(topic)}</span>
                  </label>
                );
              })}
            </div>
            <div className="choice-actions">
              <button type="button" className="tag-add-cancel" onClick={() => setPicker(null)}>
                {copy.cancel}
              </button>
              <button
                type="button"
                className="tag-add-confirm"
                onClick={() => {
                  setCommonTopics(draftCommonTopics);
                  setPicker(null);
                }}
              >
                {copy.done}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {picker === "languageTopics" ? (
        <div className="choice-backdrop" role="presentation" onClick={() => setPicker(null)}>
          <div
            className="choice-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="language-topics-picker-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="language-topics-picker-title">{copy.topicsPerLanguage}</h2>
            <p>{copy.topicsPerLanguageHint}</p>
            <div className="lang-topics__tabs" role="tablist" aria-label={copy.topicsPerLanguage}>
              {settings.languages.map((lang) => {
                const open = draftTopicLanguage === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    role="tab"
                    aria-selected={open}
                    className={`lang-topics__tab ${open ? "is-open" : ""}`}
                    onClick={() => {
                      setDraftTopicLanguage(lang);
                      focusLanguage(lang);
                    }}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
            <div className="choice-list">
              {languageTopicChoices.map((topic) => {
                const checked = draftLanguageTopics.includes(topic);
                return (
                  <label key={topic} className={`choice-row ${checked ? "is-on" : ""}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDraftLanguageTopic(topic)}
                    />
                    <span>{topicLabel(topic)}</span>
                  </label>
                );
              })}
            </div>
            <div className="choice-actions">
              <button type="button" className="tag-add-cancel" onClick={() => setPicker(null)}>
                {copy.cancel}
              </button>
              <button
                type="button"
                className="tag-add-confirm"
                onClick={() => {
                  for (const lang of settings.languages) {
                    setLanguageTopics(lang, draftTopicsByLanguage[lang] ?? []);
                  }
                  setPicker(null);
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
