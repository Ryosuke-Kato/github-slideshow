import { FeedCard } from "../components/FeedCard";
import { SectionTabs } from "../components/SectionTabs";
import { useApp } from "../context/AppContext";
import { Link } from "react-router-dom";

export function SavedPage() {
  const { savedItems } = useApp();
  const articles = savedItems.filter((item) => item.type !== "video");
  const videos = savedItems.filter((item) => item.type === "video");

  return (
    <div className="page page--saved">
      <header className="page-header">
        <p className="brand">Currents</p>
        <h1>Review</h1>
        <p className="lede">Articles and shorts you tucked away.</p>
      </header>

      <SectionTabs
        label="Review"
        tabs={[
          { to: "/review/quiz", label: "Quiz" },
          { to: "/review/saved", label: "Saved" },
        ]}
      />

      {savedItems.length === 0 ? (
        <div className="empty-state">
          <h2>No saves yet</h2>
          <p>Tap Save on a story or short to keep it here.</p>
        </div>
      ) : (
        <>
          {articles.length > 0 ? (
            <section className="saved-section">
              <h2>Articles</h2>
              <div className="feed-list">
                {articles.map((item, index) => (
                  <div
                    key={item.id}
                    className="feed-list__item"
                    style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                  >
                    <FeedCard item={item} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}
          {videos.length > 0 ? (
            <section className="saved-section">
              <h2>Videos</h2>
              <div className="watch-grid">
                {videos.map((item) => (
                  <Link
                    key={item.id}
                    to={`/watch/${encodeURIComponent(item.id)}`}
                    className="watch-card"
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
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
