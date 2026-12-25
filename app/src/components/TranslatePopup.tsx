import { useEffect, useState } from "react";
import { speakText, translateText } from "../lib/translate";

interface Props {
  selectedText: string;
  sourceLanguage: string;
  firstLanguage: string;
  anchor: { top: number; left: number } | null;
  saved: boolean;
  onSave: (payload: { phrase: string; translation: string }) => void;
  onClose: () => void;
  saveLabel: string;
  savedLabel: string;
  closeLabel: string;
  translatingLabel: string;
  errorLabel: string;
  playLabel: string;
  disclosureLabel: string;
}

export function TranslatePopup({
  selectedText,
  sourceLanguage,
  firstLanguage,
  anchor,
  saved,
  onSave,
  onClose,
  saveLabel,
  savedLabel,
  closeLabel,
  translatingLabel,
  errorLabel,
  playLabel,
  disclosureLabel,
}: Props) {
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

  if (!anchor || !selectedText.trim()) return null;

  return (
    <div
      className="translate-popup"
      style={{ top: Math.max(8, anchor.top), left: Math.min(anchor.left, 220) }}
      role="dialog"
      aria-label="Translation"
    >
      <div className="translate-popup__selected">
        <p>{selectedText}</p>
        <div className="translate-popup__icons">
          <button
            type="button"
            className="translate-popup__audio"
            aria-label={playLabel}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              speakText(selectedText, sourceLanguage);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 10v4h4l5 4V6L7 10H3zm13.5 2a3.5 3.5 0 0 0-1.5-2.8v5.6A3.5 3.5 0 0 0 16.5 12zM15 5.2v1.7a6 6 0 0 1 0 10.2v1.7a7.7 7.7 0 0 0 0-13.6z" />
            </svg>
          </button>
          <button
            type="button"
            className={`translate-popup__save ${saved ? "is-on" : ""}`}
            aria-label={saved ? savedLabel : saveLabel}
            aria-pressed={saved}
            disabled={loading || Boolean(error) || !translation.trim()}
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
      <div className="translate-popup__result">
        {loading ? <p>{translatingLabel}</p> : null}
        {error ? <p>{error}</p> : null}
        {!loading && !error ? <p>{translation}</p> : null}
      </div>
      <p className="translate-popup__disclosure">{disclosureLabel}</p>
      <button type="button" className="translate-popup__close" onClick={onClose}>
        {closeLabel}
      </button>
    </div>
  );
}
