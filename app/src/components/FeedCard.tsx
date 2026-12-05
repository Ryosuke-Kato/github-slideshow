import type { FeedItem } from "../data/content";
import { useApp } from "../context/AppContext";

interface FeedCardProps {
  item: FeedItem;
}

export function FeedCard({ item }: FeedCardProps) {
  const { getReaction, isSaved, setReaction, toggleSaved } = useApp();
  const reaction = getReaction(item.id);
  const saved = isSaved(item.id);

  return (
    <article className="feed-card" data-type={item.type}>
      <a
        className="feed-card__media"
        href={item.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`Open ${item.title}`}
      >
        <img src={item.imageUrl} alt="" loading="lazy" />
        {item.type === "youtube" ? (
          <>
            <span className="feed-card__play" aria-hidden="true">
              ▶
            </span>
            {item.duration ? (
              <span className="feed-card__duration">{item.duration}</span>
            ) : null}
          </>
        ) : null}
      </a>

      <div className="feed-card__body">
        <div className="feed-card__meta">
          <span className={`pill pill--${item.type}`}>
            {item.type === "youtube" ? "YouTube" : "News"}
          </span>
          <span className="meta-dot">{item.language}</span>
          <span className="meta-dot">{item.topic}</span>
        </div>
        <h2 className="feed-card__title">
          <a href={item.url} target="_blank" rel="noreferrer">
            {item.title}
          </a>
        </h2>
        <p className="feed-card__desc">{item.description}</p>
        <div className="feed-card__source">{item.source}</div>

        <div className="reactions" role="group" aria-label="Reactions">
          <button
            type="button"
            className={`reaction ${reaction === "like" ? "is-on" : ""}`}
            aria-pressed={reaction === "like"}
            onClick={() => setReaction(item.id, "like")}
          >
            <span aria-hidden="true">▲</span> Like
          </button>
          <button
            type="button"
            className={`reaction ${saved ? "is-on is-saved" : ""}`}
            aria-pressed={saved}
            onClick={() => toggleSaved(item.id)}
          >
            <span aria-hidden="true">◇</span> Save
          </button>
          <button
            type="button"
            className={`reaction ${reaction === "dislike" ? "is-on is-dislike" : ""}`}
            aria-pressed={reaction === "dislike"}
            onClick={() => setReaction(item.id, "dislike")}
          >
            <span aria-hidden="true">▼</span> Dislike
          </button>
        </div>
      </div>
    </article>
  );
}
