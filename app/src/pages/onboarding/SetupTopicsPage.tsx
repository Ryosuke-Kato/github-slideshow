import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DEFAULT_TOPICS } from "../../data/content";
import { useApp } from "../../context/AppContext";

export function SetupTopicsPage() {
  const navigate = useNavigate();
  const { settings, setCommonTopics, topicOptions } = useApp();
  const options = topicOptions.length ? topicOptions : [...DEFAULT_TOPICS];
  const [selected, setSelected] = useState<string[]>(
    settings.commonTopics.length ? settings.commonTopics : ["Politics", "Engineering - IT"],
  );

  function toggle(topic: string) {
    setSelected((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic],
    );
  }

  function onFinish() {
    if (selected.length === 0) return;
    setCommonTopics(selected);
    navigate("/onboarding/c/generating");
  }

  return (
    <div className="onb-page onb-page--setup">
      <p className="onb-kicker">Topics</p>
      <h1 className="onb-title">You want to see posts about:</h1>
      <p className="onb-body">Select the topics that interest you.</p>
      <ul className="onb-checklist onb-checklist--topics onb-checklist--tall">
        {options.map((topic) => {
          const checked = selected.includes(topic);
          return (
            <li key={topic}>
              <button
                type="button"
                className={checked ? "onb-check is-checked" : "onb-check"}
                onClick={() => toggle(topic)}
                aria-pressed={checked}
              >
                <span className="onb-check__box" aria-hidden="true">
                  {checked ? "✓" : ""}
                </span>
                {topic}
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="onb-cta"
        disabled={selected.length === 0}
        onClick={onFinish}
      >
        Finish!
      </button>
    </div>
  );
}
