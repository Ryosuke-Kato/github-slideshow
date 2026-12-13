import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { FeedItem } from "../data/content";
import { useApp } from "../context/AppContext";

function safeUrl(raw: string): string {
  try {
    const url = new URL(raw);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    return "";
  }
  return "";
}

export function ArticlePage() {
  const { id = "" } = useParams();
  const { feed, savedItems, markRead } = useApp();
  const local = [...feed, ...savedItems].find((item) => item.id === id);
  const [item, setItem] = useState<FeedItem | null>(local ?? null);

  useEffect(() => {
    markRead(id);
    if (local) {
      setItem(local);
      return;
    }
    void fetch(`/api/item/${encodeURIComponent(id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setItem(data?.item ?? null))
      .catch(() => setItem(null));
  }, [id, local, markRead]);

  const url = item ? safeUrl(item.url) : "";

  return (
    <div className="page page--reader">
      <header className="reader-bar">
        <Link to="/">Back</Link>
        {url ? (
          <a href={url} target="_blank" rel="noreferrer">
            Open in Browser
          </a>
        ) : null}
      </header>
      {item && url ? (
        <>
          <iframe className="reader-frame" title={item.title} src={url} referrerPolicy="no-referrer" />
          <p className="reader-note">
            If the page stays blank, the publisher blocked the in-app view. Use Open in Browser.
          </p>
        </>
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
