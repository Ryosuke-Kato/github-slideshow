import { SectionTabs } from "../components/SectionTabs";
import { useApp } from "../context/AppContext";
import { uiCopyFor } from "../lib/uiCopy";

export function QuizPage() {
  const { settings } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);

  return (
    <div className="page page--quiz">
      <header className="page-header">
        <p className="brand">Currents</p>
        <h1>{copy.review}</h1>
        <p className="lede">{copy.practiceSaved}</p>
      </header>

      <SectionTabs
        label={copy.reviewTabs}
        tabs={[
          { to: "/review/quiz", label: copy.quiz },
          { to: "/review/saved", label: copy.saved },
        ]}
      />

      <div className="empty-state">
        <h2>{copy.quizComingSoon}</h2>
        <p>{copy.quizComingSoonHint}</p>
      </div>
    </div>
  );
}
