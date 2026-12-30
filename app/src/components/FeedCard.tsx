import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { FeedItem } from "../data/content";
import { useApp } from "../context/AppContext";
import { SAMPLE_IMAGE, thumbnailCandidates, thumbnailSrc } from "../lib/media";
import { ReactionButtons } from "./ReactionButtons";

interface FeedCardProps {
  item: FeedItem;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function FeedCard({ item }: FeedCardProps) {
  const { markRead } = useApp();
  const [imageSrc, setImageSrc] = useState(() => thumbnailSrc(item.imageUrl));
  const [imageAttempt, setImageAttempt] = useState(0);
  useEffect(() => {
    setImageSrc(thumbnailSrc(item.imageUrl));
    setImageAttempt(0);
  }, [item.imageUrl]);
  return (
    <article className="feed-card" data-type="news">
      <Link
        className="feed-card__media"
        to={`/read/${encodeURIComponent(item.id)}`}
        onClick={() => markRead(item.id)}
        aria-label={`Open ${item.title}`}
      >
        <img
          src={imageSrc}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => {
            const candidates = thumbnailCandidates(item.imageUrl);
            const next = candidates[imageAttempt + 1] || SAMPLE_IMAGE;
            setImageAttempt((attempt) => attempt + 1);
            if (next !== imageSrc) setImageSrc(next);
          }}
        />
      </Link>

      <div className="feed-card__body">
        <div className="feed-card__meta">
          <span className="meta-dot">{item.language}</span>
          <span className="meta-dot">{item.topic}</span>
        </div>
        <h2 className="feed-card__title">
          <Link to={`/read/${encodeURIComponent(item.id)}`} onClick={() => markRead(item.id)}>
            {item.title}
          </Link>
        </h2>
        <div className="feed-card__source">
          {item.source}
          {item.publishedAt ? ` · ${formatTime(item.publishedAt)}` : ""}
        </div>

        <ReactionButtons item={item} />
      </div>
    </article>
  );
}
