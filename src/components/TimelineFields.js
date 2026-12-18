import React, { useMemo, useState } from "react";
import { normalizeTitle } from "../data/eventSynopses";
import { getKeyInfo, getLeadsTo } from "../data/timelineInfo";
import { getBeat } from "../data/storyBeats";

// The "On the timeline" part of the edit form: key read settings and the
// books this one sets up. Starts from what the Timeline currently shows
// (built-in picks or earlier edits); only saved once you change something.

export const timelineDefaults = (comic, title, allComics) => {
  const subject = comic ? { ...comic, TITLE: title || comic.TITLE } : { TITLE: title || "" };
  const info = getKeyInfo(subject);
  const beat = getBeat(subject);
  const { ids, titles } = getLeadsTo(subject);

  let leadsTo = ids || [];
  if (!ids) {
    const byTitle = new Map();
    for (const c of allComics) {
      byTitle.set(normalizeTitle(c.TITLE), c._id);
      const k = getKeyInfo(c);
      for (const alias of [k?.title, ...(k?.aliases || [])].filter(Boolean)) {
        if (!byTitle.has(normalizeTitle(alias))) byTitle.set(normalizeTitle(alias), c._id);
      }
    }
    leadsTo = titles.map((t) => byTitle.get(normalizeTitle(t))).filter(Boolean);
  }

  return {
    touched: false,
    keyOn: !!info,
    saga: !!info?.saga,
    who: info?.who || "",
    blurb: info?.blurb || "",
    leadsTo,
    beatOn: !!beat,
    beatLabel: beat?.label || "",
    beatText: beat?.text || "",
  };
};

const TimelineFields = ({ value, onChange, isEvent, allComics, selfId }) => {
  const [query, setQuery] = useState("");
  const set = (patch) => onChange({ ...value, ...patch, touched: true });

  const byId = useMemo(() => new Map(allComics.map((c) => [c._id, c])), [allComics]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return allComics
      .filter(
        (c) =>
          !c.DIVIDER &&
          c._id !== selfId &&
          !value.leadsTo.includes(c._id) &&
          c.TITLE.toLowerCase().includes(q)
      )
      .sort((a, b) => (a.ORDER ?? 0) - (b.ORDER ?? 0))
      .slice(0, 8);
  }, [query, allComics, selfId, value.leadsTo]);

  const addTarget = (id) => {
    set({ leadsTo: [...value.leadsTo, id] });
    setQuery("");
  };

  return (
    <fieldset className="tl-fields">
      <legend>On the timeline</legend>

      {!isEvent && (
        <div className="tl-fields-key">
          <label className="tl-fields-check">
            <input
              type="checkbox"
              checked={value.keyOn}
              onChange={(e) => set({ keyOn: e.target.checked })}
            />
            <span className="tl-fields-box" aria-hidden="true">★</span>
            Key read
          </label>

          {value.keyOn && (
            <div className="tl-fields-key-body">
              <div className="tl-fields-row">
                <label className="tl-fields-check tl-fields-check--small">
                  <input
                    type="checkbox"
                    checked={value.saga}
                    onChange={(e) => set({ saga: e.target.checked })}
                  />
                  <span className="tl-fields-box" aria-hidden="true">✓</span>
                  Grand story
                </label>
                <label className="tl-fields-who">
                  <span>Essential for</span>
                  <input
                    type="text"
                    className="field-input"
                    placeholder="e.g. Daredevil (optional)"
                    value={value.who}
                    onChange={(e) => set({ who: e.target.value })}
                  />
                </label>
              </div>
              <label className="tl-fields-blurb">
                <span>Why it matters (spoiler-light)</span>
                <textarea
                  className="field-input"
                  rows={3}
                  placeholder="Get yourself hyped. Setup and stakes, never the ending."
                  value={value.blurb}
                  onChange={(e) => set({ blurb: e.target.value })}
                />
              </label>
            </div>
          )}
        </div>
      )}

      <div className="tl-fields-leads">
        <span className="tl-fields-label">Sets up</span>
        {value.leadsTo.length > 0 && (
          <div className="tl-fields-chips">
            {value.leadsTo.map((id) => (
              <span key={id} className="tl-fields-chip">
                {byId.get(id)?.TITLE || "Unknown comic"} →
                <button
                  type="button"
                  aria-label={`Remove ${byId.get(id)?.TITLE || "link"}`}
                  onClick={() => set({ leadsTo: value.leadsTo.filter((x) => x !== id) })}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="tl-fields-search">
          <input
            type="text"
            className="field-input"
            placeholder="Search for a book it leads into…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (matches[0]) addTarget(matches[0]._id);
              }
            }}
          />
          {matches.length > 0 && (
            <ul className="tl-fields-results">
              {matches.map((c) => (
                <li key={c._id}>
                  <button type="button" onClick={() => addTarget(c._id)}>
                    {c.TITLE}
                    <span>
                      {[c.ERA, c.YEAR].filter(Boolean).join(" · ")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="tl-fields-hint">Drawn as a line on the Timeline's Track view.</p>
      </div>

      <div className="tl-fields-key tl-fields-beat">
        <label className="tl-fields-check">
          <input
            type="checkbox"
            checked={value.beatOn}
            onChange={(e) => set({ beatOn: e.target.checked })}
          />
          <span className="tl-fields-box tl-fields-box--beat" aria-hidden="true">❝</span>
          Caption after this book
        </label>

        {value.beatOn && (
          <div className="tl-fields-key-body">
            <label className="tl-fields-who">
              <span>Opener</span>
              <input
                type="text"
                className="field-input"
                placeholder="e.g. Meanwhile… (optional)"
                maxLength={60}
                value={value.beatLabel}
                onChange={(e) => set({ beatLabel: e.target.value })}
              />
            </label>
            <label className="tl-fields-blurb">
              <span>Caption</span>
              <textarea
                className="field-input"
                rows={2}
                maxLength={500}
                placeholder="Bridge to what's next. Tease it, don't spoil it."
                value={value.beatText}
                onChange={(e) => set({ beatText: e.target.value })}
              />
            </label>
            {value.beatText.trim() && (
              <div className="tl-fields-preview">
                <span className="tl-fields-label">Preview</span>
                <p className="tl-beat">
                  {value.beatLabel.trim() && (
                    <span className="tl-beat-label">{value.beatLabel.trim()}</span>
                  )}{" "}
                  {value.beatText.trim()}
                </p>
              </div>
            )}
            <p className="tl-fields-hint">The yellow box on the Timeline, right after this book.</p>
          </div>
        )}
      </div>
    </fieldset>
  );
};

export default TimelineFields;
