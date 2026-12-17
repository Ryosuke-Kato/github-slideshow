import { FeedCard } from "../components/FeedCard";
import { SectionTabs } from "../components/SectionTabs";
import { useApp } from "../context/AppContext";
import { uiCopyFor } from "../lib/uiCopy";

export function FeedPage() {
  const { feed, settings, feedLoading, feedError } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);
  const languageTopics = settings.languages.flatMap((lang) => settings.topicsByLanguage[lang] ?? []);
  const topicPreview = [...settings.commonTopics, ...languageTopics]
    .filter((topic, index, all) => all.indexOf(topic) === index)
    .slice(0, 4)
    .join(", ");

  return (
    <div className="page page--feed">
      <header className="page-header">
        <p className="brand">Currents</p>
        <h1>{copy.explore}</h1>
        <p className="lede">
          {settings.languages.length ? settings.languages.join(", ") : copy.yourFeedLede}
          {topicPreview ? ` · ${topicPreview}` : ""}
        </p>
      </header>

      <SectionTabs
        label={copy.exploreTabs}
        tabs={[
          { to: "/explore/read", label: copy.read, end: true },
          { to: "/explore/watch", label: copy.watch },
        ]}
      />

      {feedLoading ? (
        <div className="empty-state">
          <h2>{copy.loadingArticles}</h2>
          <p>{copy.loadingArticlesHint}</p>
        </div>
      ) : feedError ? (
        <div className="empty-state">
          <h2>{copy.feedUnavailable}</h2>
          <p>{feedError}</p>
        </div>
      ) : feed.length === 0 ? (
        <div className="empty-state">
          <h2>{copy.nothingMatches}</h2>
          <p>{copy.nothingMatchesHint}</p>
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
