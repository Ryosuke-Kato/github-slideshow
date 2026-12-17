import { NavLink } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { uiCopyFor } from "../lib/uiCopy";

export function BottomNav() {
  const { settings } = useApp();
  const copy = uiCopyFor(settings.firstLanguage);

  return (
    <nav className="bottom-nav" aria-label={copy.primaryNav}>
      <NavLink
        to="/explore"
        className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}
      >
        <span className="nav-icon" aria-hidden="true">
          ▦
        </span>
        {copy.explore}
      </NavLink>
      <NavLink
        to="/review"
        className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}
      >
        <span className="nav-icon" aria-hidden="true">
          ◇
        </span>
        {copy.review}
      </NavLink>
      <NavLink
        to="/settings"
        className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}
      >
        <span className="nav-icon" aria-hidden="true">
          ✎
        </span>
        {copy.setting}
      </NavLink>
    </nav>
  );
}
