type Variant = "welcome" | "readWatch" | "saveReview" | "generating";

export function OnboardingVisual({ variant }: { variant: Variant }) {
  if (variant === "welcome" || variant === "generating") {
    return (
      <div className={`onb-visual onb-visual--${variant}`} aria-hidden="true">
        <span className="onb-chip onb-chip--play" />
        <span className="onb-chip onb-chip--doc" />
        <span className="onb-bubble onb-bubble--a">あ</span>
        <span className="onb-bubble onb-bubble--c">C</span>
        <span className="onb-bubble onb-bubble--ar">ع</span>
      </div>
    );
  }
  if (variant === "readWatch") {
    return (
      <div className="onb-visual onb-visual--readWatch" aria-hidden="true">
        <div className="onb-device">
          <div className="onb-device__list">
            <span />
            <span />
            <span />
          </div>
          <div className="onb-device__video" />
          <div className="onb-device__tip">訳</div>
        </div>
        <div className="onb-person" />
      </div>
    );
  }
  return (
    <div className="onb-visual onb-visual--saveReview" aria-hidden="true">
      <div className="onb-save-grid">
        <span className="onb-chip onb-chip--play" />
        <span className="onb-chip onb-chip--doc" />
        <span className="onb-chip onb-chip--play" />
        <span className="onb-chip onb-chip--doc" />
      </div>
      <div className="onb-save-arrow" />
      <div className="onb-save-mark">Save</div>
      <div className="onb-cards">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
