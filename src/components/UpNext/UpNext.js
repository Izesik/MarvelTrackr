import { useMemo, useState } from "react";
import "./UpNext.css";
import { coverSrc } from "../../utils/utils";
import ReadNote from "../ReadNote/ReadNote";
import CurrentlyReading from "../CurrentlyReading/CurrentlyReading";
import { currentBook, nextToBuy, readingOrder, unreadAhead } from "../../utils/readingProgress";

const OPEN_KEY = "mct_upnext_open";
const readOpen = () => {
  try {
    return localStorage.getItem(OPEN_KEY) === "1";
  } catch {
    return false;
  }
};

// The "Now reading" card, with Up next folded into its bottom: the next few
// unread books, a heads-up about the next one you don't own, and (for the
// owner) a one-click "finished, start the next".
const UpNext = ({ comics, isOwner, token, onComicSaved, onJump }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [justFinished, setJustFinished] = useState(null); // ask "how was it?"
  const [open, setOpen] = useState(readOpen);

  const ordered = useMemo(() => readingOrder(comics), [comics]);
  const current = useMemo(() => currentBook(ordered), [ordered]);
  const ahead = useMemo(() => unreadAhead(ordered), [ordered]);
  const buy = useMemo(() => nextToBuy(ordered), [ordered]);

  if (!current && !justFinished) return null;
  const reading = current?.IsReading ? current : null;
  const next = ahead.slice(0, 4);

  const toggle = () => {
    setOpen((o) => {
      try {
        localStorage.setItem(OPEN_KEY, o ? "0" : "1");
      } catch {}
      return !o;
    });
  };

  const put = async (id, body) => {
    const res = await fetch(`/api/comics/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? "Login expired" : "Save failed");
    return res.json();
  };

  const finish = async () => {
    setBusy(true);
    setError("");
    try {
      const done = await put(current._id, { READ: true, IsReading: false });
      onComicSaved(done);
      setJustFinished(done);
      if (ahead[0]) onComicSaved(await put(ahead[0]._id, { IsReading: true }));
    } catch (e) {
      setError(`${e.message}. Try again.`);
    } finally {
      setBusy(false);
    }
  };

  const finishButton = isOwner && reading && (
    <button type="button" className="btn btn--red" onClick={finish} disabled={busy}>
      {busy ? "Saving…" : "✓ Finished it"}
    </button>
  );

  const notePrompt = justFinished && (
    <div className="up-next-note">
      <ReadNote
        comic={justFinished}
        isOwner
        token={token}
        onComicSaved={onComicSaved}
        prompt={`Finished ${justFinished.TITLE}! How was it?`}
        autoFocus
        onDone={() => setJustFinished(null)}
      />
    </div>
  );

  const first = next[0];
  const panelId = "up-next-panel";
  const upNext = (
    <section className={`up-next${open ? " is-open" : ""}`} aria-label="Up next">
      {error && <p className="up-next-error">{error}</p>}
      {notePrompt}

      <div className="up-next-bar">
        <button
          type="button"
          className="up-next-toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={toggle}
        >
          <span className="up-next-title display">Up next</span>
          {!open && first && (
            <span className="up-next-peek">
              {first.TITLE}
              {next.length > 1 && <em> +{next.length - 1} more</em>}
            </span>
          )}
          {!open && !first && <span className="up-next-peek">Nothing left unread</span>}
          {!open && buy && (
            <span className="up-next-flag" title={`${buy.comic.TITLE} isn't owned yet`}>
              ! Buy soon
            </span>
          )}
          <span className="up-next-chev" aria-hidden="true" />
        </button>
        <a className="up-next-more" href="#/reading">
          Reading log →
        </a>
      </div>

      <div id={panelId} className="up-next-body" inert={open ? undefined : ""}>
        <div className="up-next-inner">
          {next.length ? (
            <ol className="up-next-list">
              {next.map((c, i) => {
                const owned = c.PURCHASE_STATUS === "Purchased";
                return (
                  <li key={c._id}>
                    <button type="button" className="up-next-item" onClick={() => onJump?.(c)}>
                      <span className="up-next-num">{i + 1}</span>
                      <img src={coverSrc(c.COVER_ART)} alt="" loading="lazy" />
                      <span className="up-next-text">
                        <span className="up-next-name">{c.TITLE}</span>
                        <span className={`up-next-own${owned ? "" : " is-missing"}`}>
                          {owned ? "On the shelf" : "Not owned"}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="up-next-done">That's the last unread book. Time to add more!</p>
          )}

          {buy && (
            <div className="up-next-buy">
              <span className="up-next-buy-icon" aria-hidden="true">!</span>
              <p>
                <strong>{buy.comic.TITLE}</strong> is{" "}
                {buy.booksAway === 1 ? "next" : `${buy.booksAway} books away`}, and you don't own it yet.
              </p>
              {buy.comic.LINK && (
                <a className="btn btn--yellow" href={buy.comic.LINK} target="_blank" rel="noopener noreferrer">
                  Buy on Amazon ↗
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );

  // Normally it all lives inside the Now reading card. With nothing marked
  // "reading" it stands on its own.
  return reading ? (
    <CurrentlyReading comic={reading} onJump={onJump} actions={finishButton}>
      {upNext}
    </CurrentlyReading>
  ) : (
    <div className="up-next-solo">{upNext}</div>
  );
};

export default UpNext;
