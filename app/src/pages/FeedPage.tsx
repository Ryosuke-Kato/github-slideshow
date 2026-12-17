import { FeedCard } from "../components/FeedCard";
import { SectionTabs } from "../components/SectionTabs";
import { useApp } from "../context/AppContext";

export function FeedPage() {
  const { feed, settings, feedLoading, feedError } = useApp();
  const languageTopics = settings.languages.flatMap((lang) => settings.topicsByLanguage[lang] ?? []);
  const topicPreview = [...settings.commonTopics, ...languageTopics]
    .filter((topic, index, all) => all.indexOf(topic) === index)
    .slice(0, 4)
    .join(", ");

  return (
    <div className="page page--feed">
      <header className="page-header">
        <p className="brand">Currents</p>
        <h1>Explore</h1>
        <p className="lede">
          {settings.languages.length ? settings.languages.join(", ") : "All languages"}
          {topicPreview ? ` · ${topicPreview}` : ""}
        </p>
      </header>

      <SectionTabs
        label="Explore"
        tabs={[
          { to: "/explore/read", label: "Read", end: true },
          { to: "/explore/watch", label: "Watch" },
        ]}
      />

      {feedLoading ? (
        <div className="empty-state">
          <h2>Loading articles…</h2>
          <p>Pulling RSS feeds for your languages and topics.</p>
        </div>
      ) : feedError ? (
        <div className="empty-state">
          <h2>Feed unavailable</h2>
          <p>{feedError}</p>
        </div>
      ) : feed.length === 0 ? (
        <div className="empty-state">
          <h2>Nothing matches yet</h2>
          <p>Pick languages and topics in Setting, or clear a few dislikes.</p>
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
    </div>
  );
}
