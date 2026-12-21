import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DEFAULT_LANGUAGES } from "../../data/content";
import { useApp } from "../../context/AppContext";

export function SetupLanguagesPage() {
  const navigate = useNavigate();
  const { settings, setLanguages, languageOptions } = useApp();
  const options = useMemo(
    () => Array.from(new Set([...DEFAULT_LANGUAGES, ...languageOptions])),
    [languageOptions],
  );
  const [selected, setSelected] = useState<string[]>(
    settings.languages.length ? settings.languages : ["English"],
  );

  function toggle(lang: string) {
    setSelected((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang],
    );
  }

  function onNext() {
    if (selected.length === 0) return;
    setLanguages(selected);
    navigate("/onboarding/b/first");
  }

  return (
    <div className="onb-page onb-page--setup">
      <p className="onb-kicker">Setting</p>
      <h1 className="onb-title">You want to see posts in:</h1>
      <p className="onb-body">Choose one or more languages for your feed.</p>
      <ul className="onb-checklist">
        {options.map((lang) => {
          const checked = selected.includes(lang);
          return (
            <li key={lang}>
              <button
                type="button"
                className={checked ? "onb-check is-checked" : "onb-check"}
                onClick={() => toggle(lang)}
                aria-pressed={checked}
              >
                <span className="onb-check__box" aria-hidden="true">
                  {checked ? "✓" : ""}
                </span>
                {lang}
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="onb-cta"
        disabled={selected.length === 0}
        onClick={onNext}
      >
        Next
      </button>
    </div>
  );
}
