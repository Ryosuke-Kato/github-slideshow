import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { FeedItem } from "../data/content";
import { ArticleTranslateTab } from "../components/ArticleTranslateTab";
import { useApp } from "../context/AppContext";
import { loadArticleDocument, readerArticleDocument } from "../lib/articleView";
import { loadFeedCatalog } from "../lib/catalog";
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

function hostLabel(raw: string): string {
  try {
    return new URL(raw).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function ArticlePage() {
  const { id = "" } = useParams();
  const { feed, savedItems, markRead, settings, isSaved, toggleSaved } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);
  const [catalog, setCatalog] = useState<FeedItem[]>([]);
  const [catalogReady, setCatalogReady] = useState(false);
  const item = useMemo(() => {
    return [...feed, ...savedItems, ...catalog].find((entry) => entry.id === id) ?? null;
  }, [catalog, feed, id, savedItems]);
  const url = item ? safeUrl(item.url) : "";
  const [frame, setFrame] = useState<{ kind: "src"; src: string } | { kind: "srcdoc"; srcdoc: string } | null>(
    null,
  );
  const [failed, setFailed] = useState(false);
  const [selectedText, setSelectedText] = useState("");
  const [phraseTranslation, setPhraseTranslation] = useState("");
  const [phrases, setPhrases] = useState<SavedPhrase[]>(() => loadSavedPhrases());
  const onTranslation = useCallback((translation: string) => {
    setPhraseTranslation(translation);
  }, []);
  const [selectionArticleId, setSelectionArticleId] = useState(id);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boundDocument = useRef<Document | null>(null);
  const phraseSaved = Boolean(
    item && selectedText && phrases.some((entry) => entry.id === makePhraseId(selectedText, item.language)),
  );
  const savePhrase = (payload: { phrase: string; translation: string }) => {
    if (!item) return;
    const next = upsertSavedPhrase(phrases, {
      phrase: payload.phrase,
      translation: payload.translation,
      language: item.language,
      firstLanguage: settings.firstLanguage,
      sourceItemId: item.id,
      sourceTitle: item.title,
    });
    saveSavedPhrases(next);
    setPhrases(next);
    window.dispatchEvent(new Event("currents:phrases-changed"));
  };

  if (selectionArticleId !== id) {
    setSelectionArticleId(id);
    setSelectedText("");
    setPhraseTranslation("");
  }

  useEffect(() => {
    markRead(id);
  }, [id, markRead]);

  useEffect(() => {
    let cancelled = false;
    void loadFeedCatalog()
      .then((items) => {
        if (!cancelled) setCatalog(items);
      })
      .catch(() => {
        if (!cancelled) setCatalog([]);
      })
      .finally(() => {
        if (!cancelled) setCatalogReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    saveSavedPhrases(phrases);
  }, [phrases]);

  useEffect(() => {
    const reload = () => setPhrases(loadSavedPhrases());
    window.addEventListener("currents:phrases-changed", reload);
    return () => window.removeEventListener("currents:phrases-changed", reload);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setFrame(null);
    setFailed(false);
    if (!item || !url) {
      setFailed(catalogReady);
      return;
    }
    void loadArticleDocument(item.id, url, item).then((doc) => {
      if (cancelled) return;
      if (!doc) {
        setFailed(true);
        return;
      }
      setFrame(doc);
    });
    return () => {
      cancelled = true;
    };
  }, [catalogReady, item, url]);

  useEffect(() => {
    let settled = false;
    const fallback = () => {
      if (settled || !item || !url || frame?.kind === "srcdoc") return;
      settled = true;
      void readerArticleDocument(item, url).then((doc) => {
        if (doc) setFrame(doc);
      });
    };
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow) return;
      if (!event.data) return;
      if (event.data.type === "currents:article-ready") {
        const length = Number(event.data.textLength || 0);
        const missing = Boolean(event.data.missing);
        if (!event.data.done || !item || !url || frame?.kind === "srcdoc") return;
        if (!missing && length >= 40) {
          settled = true;
          return;
        }
        fallback();
        return;
      }
      if (event.data.type !== "currents:selection") return;
      const text = String(event.data.text || "").trim().slice(0, 480);
      if (text.length >= 2) setSelectedText(text);
    };
    window.addEventListener("message", onMessage);
    const timer = frame?.kind === "src" ? window.setTimeout(fallback, 5200) : 0;
    return () => {
      window.removeEventListener("message", onMessage);
      if (timer) window.clearTimeout(timer);
    };
  }, [frame?.kind, item, url]);

  const readFrameSelection = () => {
    try {
      const frame = frameRef.current;
      const win = frame?.contentWindow;
      const doc = frame?.contentDocument;
      const text = win?.getSelection()?.toString().trim().slice(0, 480) || "";
      if (text.length >= 2) setSelectedText(text);
      if (!doc || !win || boundDocument.current === doc) return;
      boundDocument.current = doc;
      const send = () => {
        const next = win.getSelection()?.toString().trim().slice(0, 480) || "";
        if (next.length >= 2) setSelectedText(next);
      };
      doc.addEventListener("mouseup", send);
      doc.addEventListener("touchend", send);
      doc.addEventListener("keyup", send);
      doc.addEventListener("selectionchange", send);
    } catch {
      // Cross-origin publisher pages report selection through the injected bridge.
    }
  };

  return (
    <div className="page page--article-web">
      <header className="article-web__bar">
        <Link to="/explore/read" className="article-web__back" aria-label={copy.flashBack}>
          ←
        </Link>
        <div className="article-web__heading">
          <p className="article-web__title">{item?.title || "Article"}</p>
          <p className="article-web__host">{url ? hostLabel(url) : item?.source || ""}</p>
        </div>
        {item ? (
          <button
            type="button"
            className={`article-web__save ${isSaved(item.id) ? "is-on" : ""}`}
            aria-label={isSaved(item.id) ? copy.saved : "Save"}
            aria-pressed={isSaved(item.id)}
            onClick={() => toggleSaved(item.id, item)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {isSaved(item.id) ? (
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
        ) : null}
      </header>
      {item ? (
        <div className="article-guide">
          <p>{copy.selectToTranslate}</p>
          <button
            type="button"
            className={`article-translate__save ${phraseSaved ? "is-on" : ""}`}
            aria-label={phraseSaved ? copy.phraseSaved : copy.savePhrase}
            aria-pressed={phraseSaved}
            disabled={phraseSaved || !selectedText || !phraseTranslation.trim()}
            onClick={() => savePhrase({ phrase: selectedText, translation: phraseTranslation })}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {phraseSaved ? (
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
      ) : null}
      {item && frame ? (
        <iframe
          ref={frameRef}
          className="article-web__frame"
          title={item.title}
          src={frame.kind === "src" ? frame.src : undefined}
          srcDoc={frame.kind === "srcdoc" ? frame.srcdoc : undefined}
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-forms"
          onLoad={readFrameSelection}
        />
      ) : (
        <div className="empty-state">
          <h2>{failed ? "Article unavailable" : copy.loading}</h2>
          <p>
            {failed
              ? "This publisher page could not be opened in Polyjournal."
              : "Opening the publisher page."}
          </p>
        </div>
      )}
      {item && selectedText ? (
        <ArticleTranslateTab
          key={selectedText}
          selectedText={selectedText}
          sourceLanguage={item.language}
          firstLanguage={settings.firstLanguage}
          translatingLabel={copy.flashTranslating}
          errorLabel={copy.flashTranslateFailed}
          playLabel={copy.flashSpeak}
          saveLabel={copy.savePhrase}
          savedLabel={copy.phraseSaved}
          saved={phraseSaved}
          disclosureLabel={copy.translateDisclosure}
          onSave={savePhrase}
          onTranslation={onTranslation}
        />
      ) : null}
    </div>
  );
}
