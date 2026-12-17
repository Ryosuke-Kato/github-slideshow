import { useEffect, useState } from "react";
import { speakText, translateText } from "../lib/translate";

interface Props {
  selectedText: string;
  sourceLanguage: string;
  firstLanguage: string;
  anchor: { top: number; left: number } | null;
  onClose: () => void;
}

export function TranslatePopup({
  selectedText,
  sourceLanguage,
  firstLanguage,
  anchor,
  onClose,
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
        if (!cancelled) setError("Translation unavailable right now.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [firstLanguage, selectedText, sourceLanguage]);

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
        <button
          type="button"
          className="translate-popup__audio"
          aria-label="Play audio"
          onClick={() => speakText(selectedText, sourceLanguage)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 10v4h4l5 4V6L7 10H3zm13.5 2a3.5 3.5 0 0 0-1.5-2.8v5.6A3.5 3.5 0 0 0 16.5 12zM15 5.2v1.7a6 6 0 0 1 0 10.2v1.7a7.7 7.7 0 0 0 0-13.6z" />
          </svg>
        </button>
      </div>
      <div className="translate-popup__result">
        {loading ? <p>Translating…</p> : null}
        {error ? <p>{error}</p> : null}
        {!loading && !error ? <p>{translation}</p> : null}
      </div>
      <button type="button" className="translate-popup__close" onClick={onClose}>
        Close
      </button>
    </div>
  );
}
