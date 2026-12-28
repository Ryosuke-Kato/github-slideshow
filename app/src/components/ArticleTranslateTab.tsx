import { useEffect, useState } from "react";
import { speakText, translateText } from "../lib/translate";

interface Props {
  selectedText: string;
  sourceLanguage: string;
  firstLanguage: string;
  translatingLabel: string;
  errorLabel: string;
  playLabel: string;
  disclosureLabel: string;
}

export function ArticleTranslateTab({
  selectedText,
  sourceLanguage,
  firstLanguage,
  translatingLabel,
  errorLabel,
  playLabel,
  disclosureLabel,
}: Props) {
  const [open, setOpen] = useState(true);
  const [translation, setTranslation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError("");
      setTranslation("");
      try {
        const next = await translateText(selectedText, sourceLanguage, firstLanguage);
        if (!cancelled) setTranslation(next);
      } catch {
        if (!cancelled) setError(errorLabel);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [errorLabel, firstLanguage, selectedText, sourceLanguage]);

  if (!selectedText.trim()) return null;

  return (
    <section className={`article-translate ${open ? "is-open" : "is-collapsed"}`} aria-label="Translation">
      <button
        type="button"
        className="article-translate__toggle"
        aria-expanded={open}
        aria-label={open ? "Hide translation" : "Show translation"}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">{open ? "▾" : "▴"}</span>
      </button>
      {open ? (
        <div className="article-translate__body">
          <div className="article-translate__selected">
            <p>{selectedText}</p>
            <button
              type="button"
              className="article-translate__audio"
              aria-label={playLabel}
              onClick={() => speakText(selectedText, sourceLanguage)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 10v4h4l5 4V6L7 10H3zm13.5 2a3.5 3.5 0 0 0-1.5-2.8v5.6A3.5 3.5 0 0 0 16.5 12zM15 5.2v1.7a6 6 0 0 1 0 10.2v1.7a7.7 7.7 0 0 0 0-13.6z" />
              </svg>
            </button>
          </div>
          <div className="article-translate__result">
            {loading ? <p>{translatingLabel}</p> : null}
            {error ? <p>{error}</p> : null}
            {!loading && !error ? <p>{translation}</p> : null}
          </div>
          <p className="article-translate__disclosure">{disclosureLabel}</p>
        </div>
      ) : null}
    </section>
  );
}
