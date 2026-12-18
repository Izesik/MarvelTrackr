import { useEffect, useMemo, useState } from "react";
import "./Timeline.css";
import EraNav from "../EraNav/EraNav";
import ComicDetailModal from "../ComicDetailModal";
import { coverSrc, slug, StatusTag } from "../../utils/utils";
import { getEventSynopsis } from "../../data/eventSynopses";
import { getKeyInfo } from "../../data/timelineInfo";
import { getBeat } from "../../data/storyBeats";
import { getEraIntro } from "../../data/eraIntros";
import TimelineTrack from "./TimelineTrack";

const HIGHLIGHTS_KEY = "mct_timeline_highlights";
const VIEW_KEY = "mct_timeline_view";

const readPref = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};
const writePref = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
};

const tlEraId = (era) => `tl-era-${slug(era || "uncategorized")}`;

const yearSpan = (comics) => {
  const years = comics.map((c) => parseInt(c.YEAR, 10)).filter((y) => !Number.isNaN(y));
  if (!years.length) return "";
  const min = Math.min(...years);
  const max = Math.max(...years);
  return min === max ? String(min) : `${min}–${max}`;
};

// Split an era's comics (already in reading order) into "runs" of regular
// books, broken up by single "key" reads and "event" entries.
const segment = (comics) => {
  const out = [];
  for (const comic of comics) {
    if (comic.EVENT) {
      out.push({ type: "event", comic, info: getEventSynopsis(comic.TITLE) });
    } else if (getKeyInfo(comic)) {
      out.push({ type: "key", comic, info: getKeyInfo(comic) });
    } else {
      const last = out[out.length - 1];
      if (last?.type === "run") last.comics.push(comic);
      else out.push({ type: "run", comics: [comic] });
    }
    const beat = getBeat(comic);
    if (beat) out.push({ type: "beat", beat, after: comic });
  }
  return out;
};

const Timeline = ({ onFindInCollection }) => {
  const [comics, setComics] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState(null);
  const [highlightsOnly, setHighlightsOnly] = useState(() => readPref(HIGHLIGHTS_KEY, "0") === "1");
  const [view, setView] = useState(() => (readPref(VIEW_KEY, "list") === "track" ? "track" : "list"));
  const [eraJump, setEraJump] = useState(null);

  const toggleHighlights = () =>
    setHighlightsOnly((on) => {
      writePref(HIGHLIGHTS_KEY, on ? "0" : "1");
      return !on;
    });

  // Bring the track up to fill the window (it sits below the intro).
  const showTrack = () =>
    requestAnimationFrame(() =>
      document.querySelector(".tt.is-filled")?.scrollIntoView({ behavior: "smooth", block: "start" })
    );

  const chooseView = (next) => {
    setView(next);
    writePref(VIEW_KEY, next);
    if (next === "track") showTrack();
  };

  useEffect(() => {
    fetch("/api/comics")
      .then((r) => r.json())
      .then((data) => setComics(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Error fetching comics:", err))
      .finally(() => setLoaded(true));
  }, []);

  const chapters = useMemo(() => {
    const ordered = comics
      .filter((c) => !c.DIVIDER)
      .sort((a, b) => (a.ORDER ?? Number.MAX_SAFE_INTEGER) - (b.ORDER ?? Number.MAX_SAFE_INTEGER));
    const eras = [...new Set(ordered.map((c) => c.ERA))];
    return eras.map((era, index) => {
      const eraComics = ordered.filter((c) => c.ERA === era);
      return {
        era,
        name: era || "Uncategorized",
        id: tlEraId(era),
        index,
        span: yearSpan(eraComics),
        events: eraComics.filter((c) => c.EVENT).length,
        total: eraComics.length,
        owned: eraComics.filter((c) => c.PURCHASE_STATUS === "Purchased").length,
        segments: segment(eraComics),
        intro: getEraIntro(era),
      };
    });
  }, [comics]);

  const allEvents = chapters.flatMap((ch) =>
    ch.segments.filter((s) => s.type === "event").map((s) => s.comic)
  );
  const ownedEvents = allEvents.filter((c) => c.PURCHASE_STATUS === "Purchased").length;
  const keyCount = chapters.reduce(
    (n, ch) => n + ch.segments.filter((s) => s.type === "key").length,
    0
  );
  const eventSpan = yearSpan(allEvents);
  const allBooks = comics.filter((c) => !c.DIVIDER);
  const bookCount = allBooks.length;
  const readCount = allBooks.filter((c) => c.READ).length;

  const jumpToChapter = ({ id }) => {
    if (view === "track") {
      setEraJump({ id, at: Date.now() });
      showTrack();
    }
    else document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <EraNav eras={chapters} onJump={jumpToChapter} />

      <main className="tl">
        <header className="tl-intro">
          <h2 className="tl-intro-title display">The Timeline</h2>
          <p className="tl-intro-lede">
            Marvel's big crossovers, laid out in the order I'm reading them, with the books that
            lead into each one. Omnibuses overlap, so read the years as rough guides rather than
            gospel. Synopses are spoiler-light: setup and stakes, never endings.
          </p>
          {allEvents.length > 0 && (
            <dl className="tl-intro-stats">
              <div>
                <dt>Events</dt>
                <dd>{allEvents.length}</dd>
              </div>
              <div>
                <dt>Spanning</dt>
                <dd>{eventSpan}</dd>
              </div>
              <div>
                <dt>Key reads</dt>
                <dd>{keyCount}</dd>
              </div>
              <div>
                <dt>Read</dt>
                <dd>
                  {readCount}
                  <span className="tl-intro-sub">/{bookCount}</span>
                </dd>
              </div>
              <div>
                <dt>Events owned</dt>
                <dd>
                  {ownedEvents}
                  <span className="tl-intro-sub">/{allEvents.length}</span>
                </dd>
              </div>
            </dl>
          )}

          {allEvents.length > 0 && (
            <div className="tl-controls">
              <ul className="tl-legend" aria-label="Legend">
                <li>
                  <span className="tl-legend-mark tl-legend-mark--event" aria-hidden="true" /> Event
                </li>
                <li>
                  <span className="tl-legend-mark tl-legend-mark--key" aria-hidden="true">★</span> Key read
                </li>
                <li>
                  <span className="tl-legend-mark tl-legend-mark--run" aria-hidden="true" /> Lead-in books
                </li>
                <li>
                  <span className="tl-legend-mark tl-legend-mark--owned" aria-hidden="true" /> Owned
                </li>
                <li>
                  <span className="tl-legend-mark tl-legend-mark--read" aria-hidden="true">✓</span> Read
                </li>
              </ul>
              <div className="tl-view-controls">
                {view === "list" && (
                  <button
                    type="button"
                    className={`tl-switch${highlightsOnly ? " is-on" : ""}`}
                    onClick={toggleHighlights}
                    aria-pressed={highlightsOnly}
                  >
                    <span className="tl-switch-track" aria-hidden="true">
                      <span className="tl-switch-thumb" />
                    </span>
                    Highlights only
                  </button>
                )}
                <div className="tl-views" role="group" aria-label="Timeline view">
                  <button
                    type="button"
                    className={view === "list" ? "is-active" : ""}
                    aria-pressed={view === "list"}
                    onClick={() => chooseView("list")}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M5 2v12M5 4h8M5 8h8M5 12h8" />
                    </svg>
                    List
                  </button>
                  <button
                    type="button"
                    className={view === "track" ? "is-active" : ""}
                    aria-pressed={view === "track"}
                    onClick={() => chooseView("track")}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M1 8h14M4 4v8M9 5v6M13 3v10" />
                    </svg>
                    Track
                  </button>
                </div>
              </div>
            </div>
          )}
        </header>

        {!loaded && <p className="tl-empty">Loading the longbox…</p>}
        {loaded && chapters.length === 0 && (
          <p className="tl-empty">Nothing here yet. Is the server running?</p>
        )}

        {view === "track" && chapters.length > 0 && (
          <TimelineTrack
            chapters={chapters}
            onOpen={setSelected}
            onFind={onFindInCollection}
            eraJump={eraJump}
          />
        )}

        {view === "list" && chapters.map((ch) => (
          <section key={ch.id} id={ch.id} className="tl-era" aria-labelledby={`${ch.id}-title`}>
            <header className="tl-era-head">
              <span className="tl-era-num">{String(ch.index + 1).padStart(2, "0")}</span>
              <div className="tl-era-titles">
                <h3 id={`${ch.id}-title`} className="tl-era-name display">
                  {ch.name}
                </h3>
                <p className="tl-era-meta">
                  {[ch.span, `${ch.total} books`, ch.events ? `${ch.events} events` : "no events"]
                    .filter(Boolean)
                    .join("  ·  ")}
                </p>
                {ch.intro && <p className="tl-era-intro">{ch.intro.intro}</p>}
              </div>
            </header>

            <ol className={`tl-track${highlightsOnly ? " is-highlights" : ""}`}>
              {ch.segments.map((seg) =>
                seg.type === "beat" ? (
                  <BeatItem key={`beat-${seg.after._id}`} beat={seg.beat} />
                ) : seg.type === "key" ? (
                  <KeyItem key={seg.comic._id} comic={seg.comic} info={seg.info} onOpen={setSelected} />
                ) : seg.type === "run" ? (
                  <RunItem
                    key={`run-${seg.comics[0]._id}`}
                    comics={seg.comics}
                    onOpen={setSelected}
                  />
                ) : (
                  <EventItem
                    key={seg.comic._id}
                    comic={seg.comic}
                    onOpen={setSelected}
                    onFind={onFindInCollection}
                  />
                )
              )}
            </ol>
          </section>
        ))}
      </main>

      {selected && (
        <ComicDetailModal
          comic={selected}
          open
          onOpenChange={(open) => !open && setSelected(null)}
          isOwner={false}
        />
      )}
    </>
  );
};

// A narration caption bridging one part of the story to the next.
const BeatItem = ({ beat }) => (
  <li className="tl-item tl-item--beat">
    <span className="tl-node" aria-hidden="true" />
    <div className="tl-body">
      <p className="tl-beat">
        {beat.label && <span className="tl-beat-label">{beat.label}</span>} {beat.text}
      </p>
    </div>
  </li>
);

// A stretch of regular books between events.
const RunItem = ({ comics, onOpen }) => {
  const reading = comics.find((c) => c.IsReading);
  const owned = comics.filter((c) => c.PURCHASE_STATUS === "Purchased").length;

  return (
    <li className={`tl-item tl-item--run${reading ? " is-here" : ""}`}>
      <div className="tl-when">
        {reading && <span className="tl-here">You are here</span>}
        <span className="tl-when-range">{yearSpan(comics)}</span>
      </div>
      <span className="tl-node" aria-hidden="true" />
      <div className="tl-body">
        <p className="tl-run-label">
          {comics.length} {comics.length === 1 ? "book" : "books"}
          <span className="tl-run-owned">  ·  {owned} owned</span>
        </p>
        <ul className="tl-covers">
          {comics.map((c) => (
            <li key={c._id}>
              <button
                type="button"
                className={`tl-cover${c.PURCHASE_STATUS === "Purchased" ? " is-owned" : ""}${
                  c.IsReading ? " is-reading" : ""
                }${c.READ ? " is-read" : ""}`}
                onClick={() => onOpen(c)}
                title={`${c.TITLE}${c.YEAR ? ` (${c.YEAR})` : ""}`}
                aria-label={c.TITLE}
              >
                <img src={coverSrc(c.COVER_ART)} alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
};

// A non-event book worth getting excited about.
const KeyItem = ({ comic, info, onOpen }) => {
  const owned = comic.PURCHASE_STATUS === "Purchased";
  return (
    <li className={`tl-item tl-item--key${owned ? " is-owned" : ""}${comic.IsReading ? " is-here" : ""}`}>
      <div className="tl-when">
        {comic.IsReading && <span className="tl-here">You are here</span>}
        <span className="tl-when-year">{comic.YEAR}</span>
      </div>
      <span className="tl-node" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6l-6.3 3.6 1.5-7.1L1.8 9.2 9 8.4z" />
        </svg>
      </span>
      <article className="tl-key">
        <span className="tl-key-flag" aria-hidden="true">★ Key read</span>
        <button
          type="button"
          className="tl-key-cover"
          onClick={() => onOpen(comic)}
          aria-label={`Details for ${comic.TITLE}`}
        >
          <img src={coverSrc(comic.COVER_ART)} alt="" loading="lazy" />
        </button>
        <div className="tl-key-body">
          <div className="tl-key-tags">
            {info.saga && <span className="tag tl-kind tl-kind--saga">Grand story</span>}
            {info.who && <span className="tag tl-kind tl-kind--who">Essential {info.who}</span>}
            {owned && <span className="tag tag--purchased">Owned</span>}
            {comic.READ && <span className="tag tag--read">✓ Read</span>}
          </div>
          <h4 className="tl-key-title display">
            <button type="button" onClick={() => onOpen(comic)}>
              {comic.TITLE}
            </button>
          </h4>
          <p className="tl-key-blurb">{info.blurb}</p>
        </div>
      </article>
    </li>
  );
};

// A crossover event: the big beats on the spine.
const EventItem = ({ comic, onOpen, onFind }) => {
  const info = getEventSynopsis(comic.TITLE);
  const owned = comic.PURCHASE_STATUS === "Purchased";
  const issues =
    comic.ISSUES && comic.ISSUES !== "No issues information available" ? comic.ISSUES : null;

  return (
    <li className={`tl-item tl-item--event${owned ? " is-owned" : ""}${comic.IsReading ? " is-here" : ""}`}>
      <div className="tl-when">
        {comic.IsReading && <span className="tl-here">You are here</span>}
        <span className="tl-year display">{comic.YEAR || "—"}</span>
      </div>
      <span className="tl-node" aria-hidden="true" />
      <article className="tl-event">
        <button
          type="button"
          className="tl-event-cover"
          onClick={() => onOpen(comic)}
          aria-label={`Details for ${comic.TITLE}`}
        >
          <img src={coverSrc(comic.COVER_ART)} alt="" loading="lazy" />
        </button>

        <div className="tl-event-body">
          <div className="tl-event-tags">
            <span className="tag tag--event">Event</span>
            {info?.scope && <span className={`tag tl-scope tl-scope--${slug(info.scope)}`}>{info.scope}</span>}
            <StatusTag status={comic.PURCHASE_STATUS} showUnowned />
            {comic.READ && <span className="tag tag--read">✓ Read</span>}
          </div>
          <h4 className="tl-event-title display">
            <span className="tl-event-year-inline">{comic.YEAR}</span>
            {comic.TITLE}
          </h4>
          <p className="tl-event-synopsis">
            {info?.synopsis || comic.DESCRIPTION || "No synopsis yet."}
          </p>
          {issues && <p className="tl-event-issues">{issues}</p>}
          <div className="tl-event-actions">
            <button type="button" className="btn" onClick={() => onOpen(comic)}>
              Details
            </button>
            {onFind && (
              <button type="button" className="btn btn--ink" onClick={() => onFind(comic)}>
                Find in collection →
              </button>
            )}
          </div>
        </div>
      </article>
    </li>
  );
};

export default Timeline;
