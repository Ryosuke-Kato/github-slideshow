import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DEFAULT_LANGUAGES } from "../../data/content";
import { useApp } from "../../context/AppContext";

const OTHER = "__other__";

export function SetupFirstLanguagePage() {
  const navigate = useNavigate();
  const { settings, setFirstLanguage, setLanguages, languageOptions } = useApp();
  const feedLanguages = settings.languages.length ? settings.languages : ["English"];
  const allOptions = useMemo(
    () => Array.from(new Set([...DEFAULT_LANGUAGES, ...languageOptions])),
    [languageOptions],
  );
  const outside = allOptions.filter((l) => !feedLanguages.includes(l));

  const [choice, setChoice] = useState(
    feedLanguages.includes(settings.firstLanguage)
      ? settings.firstLanguage
      : feedLanguages[0] ?? "English",
  );
  const [otherLang, setOtherLang] = useState(outside[0] ?? "English");

  function onNext() {
    const first = choice === OTHER ? otherLang : choice;
    setFirstLanguage(first);
    if (!feedLanguages.includes(first)) {
      setLanguages([first, ...feedLanguages]);
    }
    navigate("/onboarding/b/topics");
  }

  return (
    <div className="onb-page onb-page--setup">
      <p className="onb-kicker">Setting</p>
      <h1 className="onb-title">Which is your 1st language?</h1>
      <p className="onb-body">Pick one — used for navigation labels and translations.</p>
      <ul className="onb-checklist">
        {feedLanguages.map((lang) => {
          const checked = choice === lang;
          return (
            <li key={lang}>
              <button
                type="button"
                className={checked ? "onb-check is-checked" : "onb-check"}
                onClick={() => setChoice(lang)}
                aria-pressed={checked}
              >
                <span className="onb-check__box" aria-hidden="true">
                  {checked ? "●" : ""}
                </span>
                {lang}
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            className={choice === OTHER ? "onb-check is-checked" : "onb-check"}
            onClick={() => setChoice(OTHER)}
            aria-pressed={choice === OTHER}
          >
            <span className="onb-check__box" aria-hidden="true">
              {choice === OTHER ? "●" : ""}
            </span>
            Not in the list
          </button>
        </li>
      </ul>
      {choice === OTHER ? (
        <label className="onb-select">
          <span>Choose another language</span>
          <select value={otherLang} onChange={(e) => setOtherLang(e.target.value)}>
            {outside.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <button type="button" className="onb-cta" onClick={onNext}>
        Next
      </button>
    </div>
  );
}
