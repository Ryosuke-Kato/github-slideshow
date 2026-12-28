import { useEffect, useMemo, useState } from "react";
import { SAMPLE_IMAGE, thumbnailSrc } from "../lib/media";
import { Link, useParams } from "react-router-dom";
import type { FeedItem } from "../data/content";
import feedSnapshot from "../data/feedSnapshot.json";
import { useApp } from "../context/AppContext";
import { ReactionButtons } from "../components/ReactionButtons";
import { TranslatePopup } from "../components/TranslatePopup";
import {
  loadSavedPhrases,
  makePhraseId,
  saveSavedPhrases,
  upsertSavedPhrase,
  type SavedPhrase,
} from "../lib/flashcards";
import { uiCopyFor } from "../lib/uiCopy";

function safeUrl(raw: string): string {
  try {
    const url = new URL(raw);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    return "";
  }
  return "";
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ArticlePage() {
  const { id = "" } = useParams();
  const { feed, savedItems, markRead, settings } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);
  const catalog = (feedSnapshot as { items?: FeedItem[] }).items ?? [];
  const item = useMemo(() => {
    return (
      [...feed, ...savedItems, ...catalog].find((entry) => entry.id === id) ?? null
    );
  }, [catalog, feed, id, savedItems]);
  const [selection, setSelection] = useState<{
    text: string;
    top: number;
    left: number;
  } | null>(null);
  const [phrases, setPhrases] = useState<SavedPhrase[]>(() => loadSavedPhrases());
  const image = item ? thumbnailSrc(safeUrl(item.imageUrl) || item.imageUrl) : SAMPLE_IMAGE;
  const [imageSrc, setImageSrc] = useState(image);

  useEffect(() => {
    markRead(id);
  }, [id, markRead]);

  useEffect(() => {
    setImageSrc(image);
  }, [image]);

  useEffect(() => {
    saveSavedPhrases(phrases);
  }, [phrases]);

  useEffect(() => {
    const reload = () => setPhrases(loadSavedPhrases());
    window.addEventListener("currents:phrases-changed", reload);
    return () => window.removeEventListener("currents:phrases-changed", reload);
  }, []);

  useEffect(() => {
    const onSelection = () => {
      const current = window.getSelection();
      const text = current?.toString().trim() || "";
      if (!text || text.length < 2 || !current || current.rangeCount === 0) {
        return;
      }
      const range = current.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const screen = document.querySelector(".phone__screen")?.getBoundingClientRect();
      setSelection({
        text: text.slice(0, 280),
        top: rect.bottom - (screen?.top || 0) + 8,
        left: Math.max(12, rect.left - (screen?.left || 0)),
      });
    };
    document.addEventListener("mouseup", onSelection);
    document.addEventListener("touchend", onSelection);
    return () => {
      document.removeEventListener("mouseup", onSelection);
      document.removeEventListener("touchend", onSelection);
    };
  }, []);

  const url = item ? safeUrl(item.url) : "";
  const paragraphs = item?.paragraphs?.filter(Boolean).slice(0, 3) ?? [];

  return (
    <div className="page page--reader">
      <header className="reader-bar">
        <Link to="/explore/read">Back</Link>
        {url ? (
          <a href={url} target="_blank" rel="noreferrer">
            Open in Browser
          </a>
        ) : null}
      </header>
      {item ? (
        <article className="reader-article">
          <img
            className="reader-image"
            src={imageSrc}
            alt=""
            onError={() => {
              if (imageSrc !== SAMPLE_IMAGE) setImageSrc(SAMPLE_IMAGE);
            }}
          />
          <h1>{item.title}</h1>
          <p className="reader-meta">
            {[item.author, item.source, item.publishedAt ? formatTime(item.publishedAt) : ""]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <ReactionButtons item={item} />
          <p className="reader-hint">{copy.selectToTranslate}</p>
          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph) => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)
          ) : (
            <p className="reader-note">
              The publisher did not provide readable paragraphs. Use Open in Browser for the full article.
            </p>
          )}
          <TranslatePopup
            selectedText={selection?.text || ""}
            sourceLanguage={item.language}
            firstLanguage={settings.firstLanguage}
            anchor={selection ? { top: selection.top, left: selection.left } : null}
            saved={Boolean(
              selection?.text &&
                phrases.some(
                  (entry) =>
                    entry.id === makePhraseId(selection.text, item.language),
                ),
            )}
            onSave={({ phrase, translation }) => {
              setPhrases((prev) =>
                upsertSavedPhrase(prev, {
                  phrase,
                  translation,
                  language: item.language,
                  firstLanguage: settings.firstLanguage,
                  sourceItemId: item.id,
                  sourceTitle: item.title,
                }),
              );
            }}
            onClose={() => setSelection(null)}
            saveLabel={copy.savePhrase}
            savedLabel={copy.phraseSaved}
            closeLabel={copy.done}
            translatingLabel={copy.flashTranslating}
            errorLabel={copy.flashTranslateFailed}
            playLabel={copy.flashSpeak}
            disclosureLabel={copy.translateDisclosure}
          />
        </article>
      ) : (
        <div className="empty-state">
          <h2>Article unavailable</h2>
          <p>This story is no longer in the current feed.</p>
        </div>
      )}
      <div className="ad-slot" aria-hidden="true" />
    </div>
  );
}
