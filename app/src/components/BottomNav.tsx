import { NavLink } from "react-router-dom";

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      <NavLink
        to="/explore"
        className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}
      >
        <span className="nav-icon" aria-hidden="true">
          ▦
        </span>
        Explore
      </NavLink>
      <NavLink
        to="/review"
        className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}
      >
        <span className="nav-icon" aria-hidden="true">
          ◇
        </span>
        Review
      </NavLink>
      <NavLink
        to="/settings"
        className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}
      >
        <span className="nav-icon" aria-hidden="true">
          ✎
        </span>
        Setting
      </NavLink>
    </nav>
  );
}
