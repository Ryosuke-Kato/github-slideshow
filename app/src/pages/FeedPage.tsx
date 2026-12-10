import { FeedCard } from "../components/FeedCard";
import { useApp } from "../context/AppContext";

export function FeedPage() {
  const { feed, settings, newsStatus, feedLoading } = useApp();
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

      {feedLoading ? (
        <div className="empty-state">
          <h2>Loading live news…</h2>
          <p>Fetching from NewsAPI.org for your languages and topics.</p>
        </div>
      ) : feed.length === 0 ? (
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
        {newsStatus.kind === "live" &&
          `Live news via NewsAPI.org (${newsStatus.count}${newsStatus.cached ? ", cached" : ""}) · YouTube items are still sample clips.`}
        {newsStatus.kind === "sample" &&
          "Showing sample stories. Add a free NewsAPI.org key in Settings for live articles."}
        {newsStatus.kind === "error" &&
          `Live fetch failed (${newsStatus.message}). Showing sample corpus.`}
      </p>
    </div>
  );
}
