import React from "react";
import "./AppHeader.css";
import useTheme from "../../hooks/useTheme";

const AppHeader = ({
  title = "Marvel Trackr",
  user = null,
  onLogin = () => {},
  onLogout = () => {},
  onAdminPanel = () => {},
  showAdminPanel = false,
  page = "collection",
}) => {
  const safeTitle = title ? String(title) : "Marvel Trackr";
  // Split the last word off so it can carry the highlighter mark.
  const words = safeTitle.trim().split(/\s+/);
  const lastWord = words.pop();
  const leadWords = words.join(" ");
  const userName = user?.name ? String(user.name) : "";
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <a className="brand" href="#/" aria-label={`${safeTitle} home`}>
          <span className="brand-mark" aria-hidden="true">
            #1
          </span>
          <span className="brand-name display">
            {leadWords && <>{leadWords} </>}
            <span className="brand-hl">{lastWord}</span>
          </span>
        </a>

        <nav className="app-tabs" aria-label="Screens">
          <a
            href="#/"
            className={`app-tab${page === "collection" ? " is-active" : ""}`}
            aria-current={page === "collection" ? "page" : undefined}
          >
            Collection
          </a>
          <a
            href="#/timeline"
            className={`app-tab${page === "timeline" ? " is-active" : ""}`}
            aria-current={page === "timeline" ? "page" : undefined}
          >
            Timeline
          </a>
          <a
            href="#/reading"
            className={`app-tab${page === "reading" ? " is-active" : ""}`}
            aria-current={page === "reading" ? "page" : undefined}
            aria-label="Reading log"
          >
            <span className="app-tab-extra">Reading&nbsp;</span>Log
          </a>
        </nav>

        <nav className="app-header-nav" aria-label="Account">
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            type="button"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={isDark}
            title={isDark ? "Lights on" : "Lights off"}
          >
            {isDark ? (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="4.5" />
                <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
              </svg>
            )}
          </button>
          {user ? (
            <>
              <span className="header-user" title={userName}>
                {userName}
              </span>
              {showAdminPanel && (
                <button className="btn btn--yellow" onClick={onAdminPanel} type="button">
                  Admin
                </button>
              )}
              <button className="btn" onClick={onLogout} type="button">
                Log out
              </button>
            </>
          ) : (
            <button className="btn btn--ink" onClick={onLogin} type="button">
              Log in
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};

export default AppHeader;
