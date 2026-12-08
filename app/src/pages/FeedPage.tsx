import { FeedCard } from "../components/FeedCard";
import { useApp } from "../context/AppContext";

export function FeedPage() {
  const { feed, settings } = useApp();
  const commonPreview = settings.commonTopics.slice(0, 2).join(", ");
  const hasPerLang = Object.values(settings.topicsByLanguage).some(
    (topics) => topics.length > 0,
  );

  return (
    <div className="page page--feed">
      <header className="page-header">
        <p className="brand">Currents</p>
        <h1>Your feed</h1>
        <p className="lede">
          Matched to{" "}
          {settings.languages.length
            ? settings.languages.slice(0, 3).join(", ")
            : "all languages"}
          {commonPreview ? ` · common: ${commonPreview}` : ""}
          {settings.commonTopics.length > 2 ? "…" : ""}
          {hasPerLang ? " · plus per-language topics" : ""}
        </p>
      </header>

      {feed.length === 0 ? (
        <div className="empty-state">
          <h2>Nothing matches yet</h2>
          <p>
            Pick languages and topics in Settings, or clear a few dislikes.
          </p>
        </div>
      ) : (
        <div className="feed-list">
          {feed.map((item, index) => (
            <div
              key={item.id}
              className="feed-list__item"
              style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
            >
              <FeedCard item={item} />
            </div>
          ))}
        </div>
      )}
      <p className="sample-note">
        Showing sample multilingual stories while live APIs are unconnected.
      </p>
    </div>
  );
}
