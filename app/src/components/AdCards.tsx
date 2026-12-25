import { Link } from "react-router-dom";
import { adTitle, type AdCreative } from "../data/ads";

export function StaticAdCard({
  ad,
  firstLanguage,
}: {
  ad: AdCreative;
  firstLanguage: string;
}) {
  const title = adTitle(ad, firstLanguage);
  return (
    <article className="feed-card feed-card--ad" data-type="ad" data-ad-kind="static">
      <Link className="feed-card__media" to={`/promo/${encodeURIComponent(ad.id)}`} aria-label={`Open ${title}`}>
        <img src={ad.thumbnail} alt="" />
      </Link>
      <div className="feed-card__body">
        <div className="feed-card__meta">
          <span className="ad-tag ad-tag--inline">PR</span>
          <span className="meta-dot">{ad.topic}</span>
        </div>
        <h2 className="feed-card__title">
          <Link to={`/promo/${encodeURIComponent(ad.id)}`}>{title}</Link>
        </h2>
        <div className="feed-card__source">{ad.advertiser}</div>
      </div>
    </article>
  );
}

export function VideoAdCard({
  ad,
  firstLanguage,
}: {
  ad: AdCreative;
  firstLanguage: string;
}) {
  const title = adTitle(ad, firstLanguage);
  return (
    <Link
      to={`/promo/${encodeURIComponent(ad.id)}`}
      className="watch-card watch-card--ad"
      data-type="ad"
      data-ad-kind="video"
    >
      <div className="watch-card__media">
        <img src={ad.thumbnail} alt="" />
        <span className="watch-card__play" aria-hidden="true">
          ▶
        </span>
      </div>
      <div className="watch-card__meta">
        <span className="watch-card__avatar watch-card__avatar--ad" aria-hidden="true" />
        <div>
          <p className="watch-card__account">
            <span className="ad-tag ad-tag--inline">PR</span>
            {ad.advertiser}
          </p>
          <h2 className="watch-card__title">{title}</h2>
        </div>
      </div>
    </Link>
  );
}
