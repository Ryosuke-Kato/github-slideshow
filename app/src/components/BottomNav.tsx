import { NavLink } from "react-router-dom";

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      <NavLink to="/" end className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}>
        <span className="nav-icon" aria-hidden="true">
          ▦
        </span>
        Feed
      </NavLink>
      <NavLink
        to="/saved"
        className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}
      >
        <span className="nav-icon" aria-hidden="true">
          ◇
        </span>
        Saved
      </NavLink>
      <NavLink
        to="/settings"
        className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}
      >
        <span className="nav-icon" aria-hidden="true">
          ✎
        </span>
        Settings
      </NavLink>
    </nav>
  );
}
