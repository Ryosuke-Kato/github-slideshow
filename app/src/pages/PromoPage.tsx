import { Link, useParams } from "react-router-dom";
import { adTitle, findAd } from "../data/ads";
import { useApp } from "../context/AppContext";

function safeUrl(raw: string): string {
  try {
    const url = new URL(raw);
    if (url.protocol === "http:" || url.protocol === "https:") return url.toString();
  } catch {
    return "";
  }
  return "";
}

export function PromoPage() {
  const { id = "" } = useParams();
  const { settings } = useApp();
  const ad = findAd(id);
  const backTo = ad?.kind === "video" ? "/explore/watch" : "/explore/read";

  if (!ad) {
    return (
      <div className="page">
        <header className="reader-bar">
          <Link to="/explore/read">Back</Link>
        </header>
        <div className="empty-state">
          <h2>Ad unavailable</h2>
          <p>This promotion is no longer in the catalog.</p>
        </div>
      </div>
    );
  }

  const title = adTitle(ad, settings.firstLanguage);
  const href = safeUrl(ad.url);

  return (
    <div className="page page--promo">
      <header className="reader-bar">
        <Link to={backTo}>Back</Link>
        <span className="ad-tag ad-tag--inline">PR</span>
      </header>
      <article className="promo-card">
        <div className="promo-card__media">
          {ad.kind === "video" && ad.videoUrl ? (
            <video src={ad.videoUrl} poster={ad.thumbnail} controls playsInline preload="metadata" />
          ) : (
            <img src={ad.thumbnail} alt="" />
          )}
        </div>
        <p className="promo-card__meta">
          <span className="ad-tag ad-tag--inline">PR</span>
          <span>{ad.topic}</span>
        </p>
        <h1>{title}</h1>
        <p className="promo-card__advertiser">{ad.advertiser}</p>
        {href ? (
          <a className="tag-add-confirm" href={href} target="_blank" rel="noreferrer">
            Open promotion
          </a>
        ) : null}
      </article>
    </div>
  );
}
