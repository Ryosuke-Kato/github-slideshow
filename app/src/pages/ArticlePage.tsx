import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { FeedItem } from "../data/content";
import feedSnapshot from "../data/feedSnapshot.json";
import { useApp } from "../context/AppContext";
import { loadArticleDocument } from "../lib/articleView";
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
  const { feed, savedItems, markRead, settings } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);
  const catalog = (feedSnapshot as { items?: FeedItem[] }).items ?? [];
  const item = useMemo(() => {
    return [...feed, ...savedItems, ...catalog].find((entry) => entry.id === id) ?? null;
  }, [catalog, feed, id, savedItems]);
  const url = item ? safeUrl(item.url) : "";
  const [frame, setFrame] = useState<{ kind: "src"; src: string } | { kind: "srcdoc"; srcdoc: string } | null>(
    null,
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    markRead(id);
  }, [id, markRead]);

  useEffect(() => {
    let cancelled = false;
    setFrame(null);
    setFailed(false);
    if (!item || !url) {
      setFailed(true);
      return;
    }
    void loadArticleDocument(item.id, url).then((doc) => {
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
  }, [item, url]);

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
      </header>
      {item && frame ? (
        <iframe
          className="article-web__frame"
          title={item.title}
          src={frame.kind === "src" ? frame.src : undefined}
          srcDoc={frame.kind === "srcdoc" ? frame.srcdoc : undefined}
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="empty-state">
          <h2>{failed ? "Article unavailable" : copy.loading}</h2>
          <p>
            {failed
              ? "This publisher page could not be opened in Currents."
              : "Opening the publisher page."}
          </p>
        </div>
      )}
    </div>
  );
}
