import { useEffect, useMemo, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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

function VideoSlide({
  item,
  active,
  warm,
  saved,
  onSave,
}: {
  item: FeedItem;
  active: boolean;
  warm: boolean;
  saved: boolean;
  onSave: () => void;
}) {
  const embedId = item.videoId || "";
  return (
    <section className="watch-reel__slide" data-video-id={item.id}>
      <div className="player player--reel">
        <div className="player__frame">
          {embedId && warm ? (
            <iframe
              title={item.title}
              src={`https://www.youtube.com/embed/${encodeURIComponent(embedId)}?playsinline=1${
                active ? "&autoplay=1" : ""
              }`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <img src={item.imageUrl} alt="" />
          )}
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
            onClick={onSave}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}

export function VideoPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { videoFeed, savedItems, markRead, isSaved, toggleSaved } = useApp();
  const catalog = (videoSnapshot as { items?: FeedItem[] }).items ?? [];
  const reelRef = useRef<HTMLDivElement | null>(null);

  const current = useMemo(() => {
    return (
      [...videoFeed, ...savedItems, ...catalog].find(
        (entry) => entry.id === id && entry.type === "video",
      ) ?? null
    );
  }, [catalog, id, savedItems, videoFeed]);

  const sameLanguageReel = useMemo(() => {
    if (!current) return [] as FeedItem[];
    const lang = current.language;
    const fromFeed = videoFeed.filter((item) => item.type === "video" && item.language === lang);
    const pool = fromFeed.length > 0
      ? fromFeed
      : [...videoFeed, ...catalog].filter((item) => item.type === "video" && item.language === lang);
    const seen = new Set<string>();
    const ordered: FeedItem[] = [];
    for (const item of pool) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      ordered.push(item);
    }
    if (!seen.has(current.id)) ordered.unshift(current);
    return ordered;
  }, [catalog, current, videoFeed]);

  useEffect(() => {
    if (!id) return;
    // A short counts as read after at most 1 second on screen.
    const timer = window.setTimeout(() => markRead(id), 1000);
    return () => window.clearTimeout(timer);
  }, [id, markRead]);

  useEffect(() => {
    const root = reelRef.current;
    if (!root || sameLanguageReel.length === 0) return;
    const active = root.querySelector(`[data-video-id="${CSS.escape(id)}"]`);
    if (active instanceof HTMLElement) {
      active.scrollIntoView({ block: "start" });
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.6)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const nextId = (visible.target as HTMLElement).dataset.videoId;
        if (nextId && nextId !== id) {
          navigate(`/watch/${encodeURIComponent(nextId)}`, { replace: true });
        }
      },
      { root, threshold: [0.6, 0.75, 0.9] },
    );
    for (const slide of root.querySelectorAll<HTMLElement>("[data-video-id]")) {
      observer.observe(slide);
    }
    return () => observer.disconnect();
  }, [id, navigate, sameLanguageReel]);

  if (!current) {
    return (
      <div className="page page--player">
        <header className="reader-bar">
          <Link to="/explore/watch">Back</Link>
        </header>
        <div className="empty-state">
          <h2>Video unavailable</h2>
          <p>This short is no longer in the current Watch feed.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page page--player page--reel">
      <header className="reader-bar reader-bar--overlay">
        <Link to="/explore/watch">Back</Link>
        {current.url ? (
          <a href={safeUrl(current.url)} target="_blank" rel="noreferrer">
            Open on YouTube
          </a>
        ) : null}
      </header>

      <div ref={reelRef} className="watch-reel" aria-label={`${current.language} shorts`}>
        {sameLanguageReel.map((item, index) => {
          const activeIndex = sameLanguageReel.findIndex((entry) => entry.id === id);
          const warm = Math.abs(index - activeIndex) <= 1;
          return (
            <VideoSlide
              key={item.id}
              item={item}
              active={item.id === id}
              warm={warm}
              saved={isSaved(item.id)}
              onSave={() => toggleSaved(item.id, item)}
            />
          );
        })}
      </div>
      <p className="watch-reel__hint" aria-hidden="true">
        Swipe for next {current.language} short
      </p>
    </div>
  );
}
