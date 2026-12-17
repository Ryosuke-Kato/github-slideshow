import { Link } from "react-router-dom";
import { SectionTabs } from "../components/SectionTabs";
import { useApp } from "../context/AppContext";

export function WatchPage() {
  const { videoFeed, settings, videoLoading, videoError } = useApp();
  const topicPreview = settings.commonTopics.slice(0, 2).join(", ");

  return (
    <div className="page page--watch">
      <header className="page-header">
        <p className="brand">Currents</p>
        <h1>Explore</h1>
        <p className="lede">
          Short videos · {settings.languages.length ? settings.languages.join(", ") : "All languages"}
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

      {videoLoading ? (
        <div className="empty-state">
          <h2>Loading shorts…</h2>
          <p>Pulling YouTube Shorts for your languages and topics.</p>
        </div>
      ) : videoError ? (
        <div className="empty-state">
          <h2>Watch unavailable</h2>
          <p>{videoError}</p>
        </div>
      ) : videoFeed.length === 0 ? (
        <div className="empty-state">
          <h2>No shorts yet</h2>
          <p>Pick languages and topics in Setting, or try again after Refresh feed.</p>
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
