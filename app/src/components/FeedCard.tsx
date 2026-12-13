import { Link } from "react-router-dom";
import type { FeedItem } from "../data/content";
import { useApp } from "../context/AppContext";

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
  const { getReaction, isSaved, setReaction, toggleSaved, markRead } = useApp();
  const reaction = getReaction(item.id);
  const saved = isSaved(item.id);
  const keywords = (item.keywords ?? []).slice(0, 3);

  return (
    <article className="feed-card" data-type="news">
      <Link
        className="feed-card__media"
        to={`/read/${encodeURIComponent(item.id)}`}
        onClick={() => markRead(item.id)}
        aria-label={`Open ${item.title}`}
      >
        <img src={item.imageUrl} alt="" loading="lazy" />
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
        {keywords.length > 0 ? (
          <ul className="keyword-row">
            {keywords.map((keyword) => (
              <li key={keyword}>{keyword}</li>
            ))}
          </ul>
        ) : null}
        <div className="feed-card__source">
          {item.source}
          {item.publishedAt ? ` · ${formatTime(item.publishedAt)}` : ""}
        </div>

        <div className="reactions" role="group" aria-label="Reactions">
          <button
            type="button"
            className={`reaction ${reaction === "like" ? "is-on" : ""}`}
            aria-pressed={reaction === "like"}
            onClick={() => setReaction(item.id, "like")}
          >
            Like
          </button>
          <button
            type="button"
            className={`reaction ${saved ? "is-on is-saved" : ""}`}
            aria-pressed={saved}
            onClick={() => toggleSaved(item.id)}
          >
            Save
          </button>
          <button
            type="button"
            className={`reaction ${reaction === "dislike" ? "is-on is-dislike" : ""}`}
            aria-pressed={reaction === "dislike"}
            onClick={() => setReaction(item.id, "dislike")}
          >
            Dislike
          </button>
        </div>
      </div>
    </article>
  );
}
