import { useEffect, useRef } from "react";
import "./CollectionFilter.css";
import { FILTERS } from "./filterComics";
import { characterHref } from "../../utils/characterSuggest";

// Search + quick filters above the collection. Press "/" to jump to search.
const CollectionFilter = ({ query, onQuery, active, onActive, shown, total, characters, disabled }) => {
  const input = useRef(null);
  const filtering = !!query.trim() || active.length > 0;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t.closest?.("input, textarea, select, [contenteditable], [role=dialog]")) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggle = (f) => {
    if (active.includes(f.key)) return onActive(active.filter((k) => k !== f.key));
    onActive([...active.filter((k) => k !== f.excludes), f.key]);
  };

  return (
    <div className={`cf${filtering ? " is-filtering" : ""}${disabled ? " is-disabled" : ""}`} role="search">
      <div className="cf-row">
        <label className="cf-search">
          <span className="sr-only">Search the collection</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="M15.5 15.5 21 21" />
          </svg>
          <input
            ref={input}
            type="search"
            placeholder="Search titles, characters, issues…"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                onQuery("");
                e.currentTarget.blur();
              }
            }}
            disabled={disabled}
          />
          <kbd aria-hidden="true">/</kbd>
        </label>
        <div className="cf-chips" role="group" aria-label="Filters">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`cf-chip${active.includes(f.key) ? " is-on" : ""}`}
              aria-pressed={active.includes(f.key)}
              onClick={() => toggle(f)}
              disabled={disabled}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {disabled ? (
        <p className="cf-status">Search is off while reordering.</p>
      ) : (
        filtering && (
          <p className="cf-status" role="status">
            <strong>{shown}</strong> of {total} books
            {characters.length > 0 && (
              <span className="cf-chars">
                {" · "}
                {characters.map((c, i) => (
                  <span key={c.key}>
                    {i > 0 && ", "}
                    <a href={characterHref(c.name)}>{c.name}'s page →</a>
                  </span>
                ))}
              </span>
            )}
            <button
              type="button"
              className="cf-clear"
              onClick={() => {
                onQuery("");
                onActive([]);
              }}
            >
              Clear
            </button>
          </p>
        )
      )}
    </div>
  );
};

export default CollectionFilter;
