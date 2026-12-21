import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { TagPicker } from "../components/TagPicker";
import { useApp } from "../context/AppContext";
import { useAuth } from "../context/AuthContext";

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
    refreshFeed,
    feedLoading,
  } = useApp();
  const { session, signOut } = useAuth();
  const navigate = useNavigate();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [draftLanguages, setDraftLanguages] = useState<string[]>(settings.languages);
  const focused = settings.focusedLanguage;
  const perLanguageOptions = topicOptions.filter((topic) => !settings.commonTopics.includes(topic));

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
        <h1>Setting</h1>
        <p className="lede">
          Common topics apply to every language. Each language can also have its own topics.
        </p>
      </header>

      <TagPicker
        label="Common Topics"
        hint="These topics apply to every selected language."
        options={topicOptions}
        selected={settings.commonTopics}
        onToggle={toggleTopic}
        onAdd={addTopic}
        placeholder="Custom topic"
      />

      <section className="tag-section">
        <div className="tag-section__head">
          <h2>Language</h2>
          <p>Tap a selected language to remove it. Use + to choose favorite languages.</p>
        </div>
        <div className="tag-cloud" role="group" aria-label="Language">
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
          <button type="button" className="tag-plus" aria-label="Choose languages" onClick={openPicker}>
            +
          </button>
        </div>
      </section>

      <section className="lang-topics">
        <div className="tag-section__head">
          <h2>Topics for each language</h2>
          <p>
            Each tab is a language. The open tab shows that language’s topics. Use + to type a topic
            for that language only.
          </p>
        </div>
        {settings.languages.length === 0 ? (
          <div className="empty-state empty-state--compact">
            <p>Select a language first.</p>
          </div>
        ) : (
          <div className="lang-topics__folder">
            <div className="lang-topics__tabs" role="tablist" aria-label="Language topics">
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
              <div className="lang-topics__panel" role="tabpanel" aria-label={`${focused} topics`}>
                <TagPicker
                  embedded
                  label={`${focused} topics`}
                  options={perLanguageOptions}
                  selected={settings.topicsByLanguage[focused] ?? []}
                  onToggle={toggleLanguageTopic}
                  onAdd={addLanguageTopic}
                  placeholder={`Topic for ${focused}`}
                />
              </div>
            ) : null}
          </div>
        )}
      </section>

      <button type="button" className="tag-add-confirm" onClick={() => refreshFeed()} disabled={feedLoading}>
        {feedLoading ? "Loading…" : "Refresh feed"}
      </button>

      <section className="tag-section account-section">
        <div className="tag-section__head">
          <h2>Account</h2>
          <p>{session ? `Signed in as ${session.email}` : "Not signed in"}</p>
        </div>
        <button
          type="button"
          className="tag-add-cancel account-signout"
          onClick={() => {
            signOut();
            navigate("/auth", { replace: true });
          }}
        >
          Sign out
        </button>
      </section>

      {pickerOpen ? (
        <div className="choice-backdrop" role="presentation" onClick={() => setPickerOpen(false)}>
          <div
            className="choice-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="language-picker-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="language-picker-title">Favorite languages</h2>
            <p>Select one or more languages.</p>
            <div className="choice-list">
              {languageOptions.map((lang) => {
                const checked = draftLanguages.includes(lang);
                return (
                  <label key={lang} className={`choice-row ${checked ? "is-on" : ""}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggleDraft(lang)} />
                    {lang}
                  </label>
                );
              })}
            </div>
            <div className="choice-actions">
              <button type="button" className="tag-add-cancel" onClick={() => setPickerOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="tag-add-confirm"
                onClick={() => {
                  setLanguages(draftLanguages);
                  setPickerOpen(false);
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
