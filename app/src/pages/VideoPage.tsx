import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import type { FeedItem } from "../data/content";
import videoSnapshot from "../data/videoSnapshot.json";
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

export function VideoPage() {
  const { id = "" } = useParams();
  const { videoFeed, savedItems, markRead, isSaved, toggleSaved } = useApp();
  const catalog = (videoSnapshot as { items?: FeedItem[] }).items ?? [];
  const item = useMemo(() => {
    return (
      [...videoFeed, ...savedItems, ...catalog].find(
        (entry) => entry.id === id && entry.type === "video",
      ) ?? null
    );
  }, [catalog, id, savedItems, videoFeed]);

  useEffect(() => {
    markRead(id);
  }, [id, markRead]);

  const embedId = item?.videoId || "";
  const saved = item ? isSaved(item.id) : false;

  return (
    <div className="page page--player">
      <header className="reader-bar">
        <Link to="/explore/watch">Back</Link>
        {item?.url ? (
          <a href={safeUrl(item.url)} target="_blank" rel="noreferrer">
            Open on YouTube
          </a>
        ) : null}
      </header>

      {item && embedId ? (
        <div className="player">
          <div className="player__frame">
            <iframe
              title={item.title}
              src={`https://www.youtube.com/embed/${encodeURIComponent(embedId)}?playsinline=1`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <div className="player__overlay">
            <div className="player__account">
              <img src={item.accountIcon || item.imageUrl} alt="" />
              <div>
                <p>{item.author || item.source}</p>
                <h1>{item.title}</h1>
              </div>
            </div>
            {item.description ? <p className="player__description">{item.description}</p> : null}
            <button
              type="button"
              className={`player__save ${saved ? "is-on" : ""}`}
              aria-pressed={saved}
              aria-label="Save video"
              onClick={() => toggleSaved(item.id, item)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
              </svg>
            </button>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <h2>Video unavailable</h2>
          <p>This short is no longer in the current Watch feed.</p>
        </div>
      )}
    </div>
  );
}
