import { useEffect, useMemo, useRef } from "react";
import { StaticAdCard } from "../components/AdCards";
import { FeedCard } from "../components/FeedCard";
import { SectionTabs } from "../components/SectionTabs";
import { useApp } from "../context/AppContext";
import { insertAds, selectAds } from "../lib/ads";
import { uiCopyFor } from "../lib/uiCopy";

export function FeedPage() {
  const {
    feed,
    settings,
    feedLoading,
    feedLoadingMore,
    feedHasMore,
    feedError,
    loadMoreFeed,
  } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);
  const languageTopics = settings.languages.flatMap((lang) => settings.topicsByLanguage[lang] ?? []);
  const topicPreview = [...settings.commonTopics, ...languageTopics]
    .filter((topic, index, all) => all.indexOf(topic) === index)
    .slice(0, 4)
    .join(", ");
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const slots = useMemo(
    () => insertAds(feed, selectAds("static", settings)),
    [feed, settings],
  );

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || feedLoading || feedLoadingMore || !feedHasMore) return;
    const root = node.closest(".phone__screen");
    const scrollRoot = root instanceof Element ? root : null;

    const maybeLoad = () => {
      const rootBox = scrollRoot?.getBoundingClientRect();
      const nodeBox = node.getBoundingClientRect();
      const visibleBottom = rootBox ? rootBox.bottom + 240 : window.innerHeight + 240;
      const visibleTop = rootBox ? rootBox.top - 240 : -240;
      if (nodeBox.top <= visibleBottom && nodeBox.bottom >= visibleTop) loadMoreFeed();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMoreFeed();
      },
      { root: scrollRoot, rootMargin: "240px 0px", threshold: 0 },
    );
    observer.observe(node);
    maybeLoad();
    scrollRoot?.addEventListener("scroll", maybeLoad, { passive: true });
    return () => {
      observer.disconnect();
      scrollRoot?.removeEventListener("scroll", maybeLoad);
    };
  }, [feedHasMore, feedLoading, feedLoadingMore, feed.length, loadMoreFeed]);

  return (
    <div className="page page--feed">
      <header className="page-header">
        <p className="brand">Polyjournal</p>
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
          {slots.map((slot, index) => (
            <div
              key={slot.kind === "ad" ? `${slot.ad.id}-${index}` : slot.item.id}
              className="feed-list__item"
              style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
            >
              {slot.kind === "ad" ? (
                <StaticAdCard ad={slot.ad} firstLanguage={settings.firstLanguage} />
              ) : (
                <FeedCard item={slot.item} />
              )}
            </div>
          ))}
          <div ref={sentinelRef} className="feed-sentinel" aria-hidden={!feedLoadingMore}>
            {feedLoadingMore ? <p className="feed-sentinel__label">{copy.loading}</p> : null}
            {!feedHasMore ? <p className="feed-sentinel__label feed-sentinel__label--done">·</p> : null}
          </div>
        </div>
      )}
    </div>
  );
}
