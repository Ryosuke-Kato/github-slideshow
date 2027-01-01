import { useEffect, useState } from "react";
import { speakText, translateText } from "../lib/translate";

interface Props {
  selectedText: string;
  sourceLanguage: string;
  firstLanguage: string;
  translatingLabel: string;
  errorLabel: string;
  playLabel: string;
  saveLabel: string;
  savedLabel: string;
  saved: boolean;
  disclosureLabel: string;
  onSave: (payload: { phrase: string; translation: string }) => void;
  onTranslation: (translation: string) => void;
}

export function ArticleTranslateTab({
  selectedText,
  sourceLanguage,
  firstLanguage,
  translatingLabel,
  errorLabel,
  playLabel,
  saveLabel,
  savedLabel,
  saved,
  disclosureLabel,
  onSave,
  onTranslation,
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
      onTranslation("");
      try {
        const next = await translateText(selectedText, sourceLanguage, firstLanguage);
        if (!cancelled) {
          setTranslation(next);
          onTranslation(next);
        }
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
  }, [errorLabel, firstLanguage, onTranslation, selectedText, sourceLanguage]);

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
            <div className="article-translate__icons">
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
              <button
                type="button"
                className={`article-translate__save ${saved ? "is-on" : ""}`}
                aria-label={saved ? savedLabel : saveLabel}
                aria-pressed={saved}
                disabled={saved || loading || Boolean(error) || !translation.trim()}
                onClick={() => onSave({ phrase: selectedText, translation })}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {saved ? (
                    <path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1z" />
                  ) : (
                    <path
                      d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  )}
                </svg>
              </button>
            </div>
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
