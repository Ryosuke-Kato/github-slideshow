import { SectionTabs } from "../components/SectionTabs";

export function QuizPage() {
  return (
    <div className="page page--quiz">
      <header className="page-header">
        <p className="brand">Currents</p>
        <h1>Review</h1>
        <p className="lede">Practice with what you saved.</p>
      </header>

      <SectionTabs
        label="Review"
        tabs={[
          { to: "/review/quiz", label: "Quiz" },
          { to: "/review/saved", label: "Saved" },
        ]}
      />

      <div className="empty-state">
        <h2>Quiz coming soon</h2>
        <p>This space will turn saved articles and videos into practice questions.</p>
      </div>
    </div>
  );
}
