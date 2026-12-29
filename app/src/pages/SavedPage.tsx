import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FeedCard } from "../components/FeedCard";
import { SectionTabs } from "../components/SectionTabs";
import { useApp } from "../context/AppContext";
import {
  groupPhrasesByLanguage,
  groupSavedByLanguage,
  hasAnySaves,
  loadSavedPhrases,
  removeSavedPhrase,
  saveSavedPhrases,
  type SavedPhrase,
} from "../lib/flashcards";
import { uiCopyFor } from "../lib/uiCopy";

export function SavedPage() {
  const { savedItems, settings } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);
  const [phrases, setPhrases] = useState<SavedPhrase[]>(() => loadSavedPhrases());
  const itemGroups = groupSavedByLanguage(savedItems);
  const phraseGroups = groupPhrasesByLanguage(phrases);
  const languages = [
    ...new Set([...itemGroups.map((g) => g.language), ...phraseGroups.map((g) => g.language)]),
  ].sort((a, b) => a.localeCompare(b));
  const [openLanguage, setOpenLanguage] = useState<string | null>(null);
  const openItems = itemGroups.find((group) => group.language === openLanguage)?.items ?? [];
  const openPhrases = phraseGroups.find((group) => group.language === openLanguage)?.phrases ?? [];
  const articles = openItems.filter((item) => item.type !== "video");
  const videos = openItems.filter((item) => item.type === "video");
  const openCount = openItems.length + openPhrases.length;

  useEffect(() => {
    saveSavedPhrases(phrases);
  }, [phrases]);

  useEffect(() => {
    const reload = () => setPhrases(loadSavedPhrases());
    window.addEventListener("focus", reload);
    window.addEventListener("currents:phrases-changed", reload);
    return () => {
      window.removeEventListener("focus", reload);
      window.removeEventListener("currents:phrases-changed", reload);
    };
  }, []);

  const languageCount = (language: string) => {
    const items = itemGroups.find((group) => group.language === language)?.items.length ?? 0;
    const phraseCount =
      phraseGroups.find((group) => group.language === language)?.phrases.length ?? 0;
    return items + phraseCount;
  };

  return (
    <div className="page page--saved">
      <header className="page-header">
        <p className="brand">Polyjournal</p>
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

      {!hasAnySaves(savedItems, phrases) ? (
        <div className="empty-state">
          <h2>{copy.noSaves}</h2>
          <p>{copy.noSavesHint}</p>
        </div>
      ) : openLanguage ? (
        <div className="saved-detail">
          <button
            type="button"
            className="saved-detail__back"
            onClick={() => setOpenLanguage(null)}
          >
            ← {copy.flashBack}
          </button>
          <h2 className="saved-detail__title">{openLanguage}</h2>
          <p className="saved-detail__count">{openCount}</p>

          {openPhrases.length > 0 ? (
            <section className="saved-section">
              <h3>{copy.phrases}</h3>
              <div className="phrase-list">
                {openPhrases.map((entry) => (
                  <div key={entry.id} className="phrase-card">
                    <p className="phrase-card__source">{entry.phrase}</p>
                    {entry.translation ? (
                      <p className="phrase-card__translation">{entry.translation}</p>
                    ) : null}
                    <div className="phrase-card__meta">
                      <span>{entry.sourceTitle}</span>
                      <button
                        type="button"
                        className="phrase-card__remove"
                        onClick={() => setPhrases((prev) => removeSavedPhrase(prev, entry.id))}
                      >
                        {copy.removePhrase}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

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
          {languages.map((language) => (
            <button
              key={language}
              type="button"
              className="lang-stat lang-stat--button"
              role="listitem"
              onClick={() => setOpenLanguage(language)}
            >
              <div className="lang-stat__text">
                <h2>{language}</h2>
                <p>{languageCount(language)}</p>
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
