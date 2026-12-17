import { Link } from "react-router-dom";
import { FeedCard } from "../components/FeedCard";
import { SectionTabs } from "../components/SectionTabs";
import { useApp } from "../context/AppContext";
import { uiCopyFor } from "../lib/uiCopy";

export function SavedPage() {
  const { savedItems, settings } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);
  const articles = savedItems.filter((item) => item.type !== "video");
  const videos = savedItems.filter((item) => item.type === "video");

  return (
    <div className="page page--saved">
      <header className="page-header">
        <p className="brand">Currents</p>
        <h1>{copy.review}</h1>
        <p className="lede">{copy.articlesVideosSaved}</p>
      </header>

      <SectionTabs
        label={copy.reviewTabs}
        tabs={[
          { to: "/review/quiz", label: copy.quiz },
          { to: "/review/saved", label: copy.saved },
        ]}
      />

      {savedItems.length === 0 ? (
        <div className="empty-state">
          <h2>{copy.noSaves}</h2>
          <p>{copy.noSavesHint}</p>
        </div>
      ) : (
        <>
          {articles.length > 0 ? (
            <section className="saved-section">
              <h2>{copy.articles}</h2>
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
              <h2>{copy.videos}</h2>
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
