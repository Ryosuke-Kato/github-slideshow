import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import type { FeedItem } from "../data/content";
import feedSnapshot from "../data/feedSnapshot.json";
import { useApp } from "../context/AppContext";
import { ReactionButtons } from "../components/ReactionButtons";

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
  const { feed, savedItems, markRead } = useApp();
  const catalog = (feedSnapshot as { items?: FeedItem[] }).items ?? [];
  const item = useMemo(() => {
    return (
      [...feed, ...savedItems, ...catalog].find((entry) => entry.id === id) ?? null
    );
  }, [catalog, feed, id, savedItems]);

  useEffect(() => {
    markRead(id);
  }, [id, markRead]);

  const url = item ? safeUrl(item.url) : "";
  const image = item ? safeUrl(item.imageUrl) : "";
  const paragraphs = item?.paragraphs?.filter(Boolean).slice(0, 3) ?? [];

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
      {item ? (
        <article className="reader-article">
          {image ? <img className="reader-image" src={image} alt="" /> : null}
          <h1>{item.title}</h1>
          <p className="reader-meta">
            {[item.author, item.source, item.publishedAt ? formatTime(item.publishedAt) : ""]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <ReactionButtons item={item} />
          {paragraphs.length > 0 ? (
            paragraphs.map((paragraph) => <p key={paragraph.slice(0, 48)}>{paragraph}</p>)
          ) : (
            <p className="reader-note">
              The publisher did not provide readable paragraphs. Use Open in Browser for the full article.
            </p>
          )}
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
