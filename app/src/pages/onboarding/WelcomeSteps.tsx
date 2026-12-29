import { Link } from "react-router-dom";
import { OnboardingVisual } from "./OnboardingVisual";

const STEPS = [
  {
    path: "/onboarding/a/1",
    title: "Welcome to Polyjournal!",
    body: "With Polyjournal, you can enjoy newsfeeds in multiple languages.",
    visual: "welcome" as const,
    next: "/onboarding/a/2",
    cta: "Continue",
  },
  {
    path: "/onboarding/a/2",
    title: "Read & Watch",
    body: "In reading, you can look up translations and play dictation.",
    visual: "readWatch" as const,
    next: "/onboarding/a/3",
    cta: "Continue",
  },
  {
    path: "/onboarding/a/3",
    title: "Save & Review",
    body: "By saving phrases and posts, you can learn languages in your own way.",
    visual: "saveReview" as const,
    next: "/onboarding/b/languages",
    cta: "Start setting",
  },
];

export function WelcomeStep({ index }: { index: 0 | 1 | 2 }) {
  const step = STEPS[index];
  return (
    <div className="onb-page">
      <div className="onb-progress" aria-hidden="true">
        {STEPS.map((_, i) => (
          <span key={i} className={i === index ? "is-active" : i < index ? "is-done" : ""} />
        ))}
      </div>
      <OnboardingVisual variant={step.visual} />
      <h1 className="onb-title">{step.title}</h1>
      <p className="onb-body">{step.body}</p>
      <Link to={step.next} className="onb-cta">
        {step.cta}
      </Link>
    </div>
  );
}

export function WelcomeA1() {
  return <WelcomeStep index={0} />;
}
export function WelcomeA2() {
  return <WelcomeStep index={1} />;
}
export function WelcomeA3() {
  return <WelcomeStep index={2} />;
}
