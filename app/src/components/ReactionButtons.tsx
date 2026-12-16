import { useApp } from "../context/AppContext";
import type { FeedItem } from "../data/content";

function LikeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 11v9H4v-9h3zm3.2 9h7.1c.8 0 1.5-.5 1.7-1.3l1.6-6.2A1.6 1.6 0 0 0 19 10.5h-5.2l.8-3.6A2 2 0 0 0 12.6 4.5L8.8 10.2c-.3.4-.6.9-.6 1.5V20z" />
    </svg>
  );
}

function SaveIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />
    </svg>
  );
}

function DislikeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M17 13V4h3v9h-3zm-3.2-9H6.7c-.8 0-1.5.5-1.7 1.3L3.4 11.5A1.6 1.6 0 0 0 5 13.5h5.2l-.8 3.6A2 2 0 0 0 11.4 19.5L15.2 13.8c.3-.4.6-.9.6-1.5V4z" />
    </svg>
  );
}

export function ReactionButtons({ item }: { item: FeedItem }) {
  const { getReaction, isSaved, setReaction, toggleSaved } = useApp();
  const reaction = getReaction(item.id);
  const saved = isSaved(item.id);
  return (
    <div className="reactions" role="group" aria-label="Reactions">
      <button
        type="button"
        className={`reaction ${reaction === "like" ? "is-on" : ""}`}
        aria-pressed={reaction === "like"}
        aria-label="Like"
        onClick={() => setReaction(item.id, "like")}
      >
        <LikeIcon />
        Like
      </button>
      <button
        type="button"
        className={`reaction ${saved ? "is-on is-saved" : ""}`}
        aria-pressed={saved}
        aria-label="Save"
        onClick={() => toggleSaved(item.id, item)}
      >
        <SaveIcon />
        Save
      </button>
      <button
        type="button"
        className={`reaction ${reaction === "dislike" ? "is-on is-dislike" : ""}`}
        aria-pressed={reaction === "dislike"}
        aria-label="Dislike"
        onClick={() => setReaction(item.id, "dislike")}
      >
        <DislikeIcon />
        Dislike
      </button>
    </div>
  );
}
