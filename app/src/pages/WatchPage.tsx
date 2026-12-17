import { Link } from "react-router-dom";
import { SectionTabs } from "../components/SectionTabs";
import { useApp } from "../context/AppContext";
import { uiCopyFor } from "../lib/uiCopy";

export function WatchPage() {
  const { videoFeed, settings, videoLoading, videoError } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);
  const topicPreview = settings.commonTopics.slice(0, 2).join(", ");

  return (
    <div className="page page--watch">
      <header className="page-header">
        <p className="brand">Currents</p>
        <h1>{copy.explore}</h1>
        <p className="lede">
          {copy.shortVideos} · {settings.languages.length ? settings.languages.join(", ") : ""}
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

      {videoLoading ? (
        <div className="empty-state">
          <h2>{copy.loadingShorts}</h2>
          <p>{copy.loadingShortsHint}</p>
        </div>
      ) : videoError ? (
        <div className="empty-state">
          <h2>{copy.watchUnavailable}</h2>
          <p>{videoError}</p>
        </div>
      ) : videoFeed.length === 0 ? (
        <div className="empty-state">
          <h2>{copy.noShorts}</h2>
          <p>{copy.noShortsHint}</p>
        </div>
      ) : (
        <div className="watch-grid">
          {videoFeed.map((item, index) => (
            <Link
              key={item.id}
              to={`/watch/${encodeURIComponent(item.id)}`}
              className="watch-card"
              style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
            >
              <div className="watch-card__media">
                <img src={item.imageUrl} alt="" loading="lazy" />
              </div>
              <div className="watch-card__meta">
                <img
                  className="watch-card__avatar"
                  src={item.accountIcon || item.imageUrl}
                  alt=""
                  loading="lazy"
                />
                <div>
                  <p className="watch-card__account">{item.author || item.source}</p>
                  <h2 className="watch-card__title">{item.title}</h2>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
