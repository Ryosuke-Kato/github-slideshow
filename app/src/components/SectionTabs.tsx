import { NavLink } from "react-router-dom";

interface Tab {
  to: string;
  label: string;
  end?: boolean;
}

export function SectionTabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  return (
    <div className="section-tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          role="tab"
          className={({ isActive }) => `section-tab ${isActive ? "is-active" : ""}`}
        >
          {tab.label}
        </NavLink>
      ))}
    </div>
  );
}
