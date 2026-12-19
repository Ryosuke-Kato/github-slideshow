import { useState } from "react";
import { Link } from "react-router-dom";
import { FeedCard } from "../components/FeedCard";
import { SectionTabs } from "../components/SectionTabs";
import { useApp } from "../context/AppContext";
import { groupSavedByLanguage } from "../lib/flashcards";
import { uiCopyFor } from "../lib/uiCopy";

export function SavedPage() {
  const { savedItems, settings } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);
  const groups = groupSavedByLanguage(savedItems);
  const [openLanguage, setOpenLanguage] = useState<string | null>(null);
  const openGroup = groups.find((group) => group.language === openLanguage) ?? null;
  const articles = openGroup?.items.filter((item) => item.type !== "video") ?? [];
  const videos = openGroup?.items.filter((item) => item.type === "video") ?? [];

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
          { to: "/review/flashcards", label: copy.flashcard },
          { to: "/review/saved", label: copy.saved },
        ]}
      />

      {savedItems.length === 0 ? (
        <div className="empty-state">
          <h2>{copy.noSaves}</h2>
          <p>{copy.noSavesHint}</p>
        </div>
      ) : openGroup ? (
        <div className="saved-detail">
          <button
            type="button"
            className="saved-detail__back"
            onClick={() => setOpenLanguage(null)}
          >
            ← {copy.flashBack}
          </button>
          <h2 className="saved-detail__title">{openGroup.language}</h2>
          <p className="saved-detail__count">{openGroup.items.length}</p>

          {articles.length > 0 ? (
            <section className="saved-section">
              <h3>{copy.articles}</h3>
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
              <h3>{copy.videos}</h3>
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
        </div>
      ) : (
        <div className="lang-stat-list" role="list" aria-label={copy.saved}>
          {groups.map((group) => (
            <button
              key={group.language}
              type="button"
              className="lang-stat lang-stat--button"
              role="listitem"
              onClick={() => setOpenLanguage(group.language)}
            >
              <div className="lang-stat__text">
                <h2>{group.language}</h2>
                <p>{group.items.length}</p>
              </div>
              <span className="lang-stat__chevron" aria-hidden="true">
                ›
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
