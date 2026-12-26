import { useMemo, useState } from "react";
import { builtInEraIntro } from "../../data/eraIntros";
import "./EraForm.css";

const FIRST = "__first__";

const byOrder = (a, b) => (a.ORDER ?? 0) - (b.ORDER ?? 0);

// Add a new era, or edit one (`era` given): name, intro, where it sits, and,
// when adding, optionally the book it starts at (splitting an era in two).
// Editing also offers delete, moving any books into another era first.
//
//   eras:   every era, in order, from /api/eras
//   comics: every book (for the split picker and book counts)
//   onDone({ message }) after a successful save or delete
const EraForm = ({ era = null, eras, comics, token, onDone, onCancel }) => {
  const editing = !!era;
  const others = eras.filter((e) => e._id !== era?._id);
  const at = editing ? eras.findIndex((e) => e._id === era._id) : -1;
  const before = at > 0 ? eras[at - 1] : null;

  const [name, setName] = useState(era?.NAME || "");
  const [short, setShort] = useState(era?.SHORT || "");
  const [intro, setIntro] = useState(era?.INTRO || "");
  // which era it goes after: an era id, or FIRST. A new era defaults to the end.
  const last = eras[eras.length - 1];
  const [after, setAfter] = useState(editing ? (before ? before._id : FIRST) : last ? last._id : FIRST);
  const [startAt, setStartAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const booksIn = (eraName) =>
    comics.filter((c) => !c.DIVIDER && c.ERA === eraName).sort(byOrder);

  // Splitting: the books of the era it would go after, to pick a starting book.
  const afterEra = eras.find((e) => e._id === after) || null;
  const splitChoices = useMemo(
    () => (!editing && afterEra ? booksIn(afterEra.NAME) : []),
    // booksIn only reads comics
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editing, afterEra?._id, comics]
  );
  const startIndex = splitChoices.findIndex((c) => c._id === startAt);
  const moving = startIndex === -1 ? 0 : splitChoices.length - startIndex;

  const ownBooks = editing ? booksIn(era.NAME) : [];
  const neighbour = (editing && (eras[at - 1] || eras[at + 1])) || null;
  const [moveTo, setMoveTo] = useState(neighbour?._id || "");

  const builtIn = builtInEraIntro(name || era?.NAME || "");

  const send = async (method, url, body) => {
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 404 && !data.message) {
      throw new Error("The backend doesn't know about eras yet. Restart it (rerun start-dev.bat).");
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error("Your login has expired. Log out and back in, then try again.");
    }
    if (!res.ok) throw new Error(data.message || `Couldn't save (${res.status}).`);
    return data;
  };

  const save = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError("Give the era a name.");
    setBusy(true);
    setError("");
    try {
      if (editing) {
        const body = { NAME: trimmed, SHORT: short, INTRO: intro };
        const was = before ? before._id : FIRST;
        if (after !== was) body.AFTER = after === FIRST ? null : after;
        const data = await send("PUT", `/api/eras/${era._id}`, body);
        onDone({
          message: data.renamedFrom
            ? `Renamed “${data.renamedFrom}” to “${trimmed}”.`
            : `Saved “${trimmed}”.`,
        });
      } else {
        const body = { NAME: trimmed, SHORT: short, INTRO: intro };
        if (startAt) body.START_AT = startAt;
        else body.AFTER = after === FIRST ? null : after;
        const data = await send("POST", "/api/eras", body);
        onDone({
          message: data.moved
            ? `Created “${trimmed}” with ${data.moved} book${data.moved === 1 ? "" : "s"} from ${afterEra?.NAME}.`
            : `Created “${trimmed}”. Drag books into it in Reorder mode, or add one.`,
          era: trimmed,
        });
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      const body = ownBooks.length ? { MOVE_TO: moveTo } : {};
      const data = await send("DELETE", `/api/eras/${era._id}`, body);
      onDone({
        message: data.moved
          ? `Deleted “${era.NAME}”. Its ${data.moved} book${data.moved === 1 ? "" : "s"} moved to ${data.movedTo}.`
          : `Deleted “${era.NAME}”.`,
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form className="era-form" onSubmit={save}>
      <label className="field">
        <span className="field-label">Name</span>
        <input
          className="field-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. The Krakoan Age"
          maxLength={80}
          autoFocus
          required
        />
      </label>

      <label className="field">
        <span className="field-label">Place it after</span>
        <select className="field-input" value={after} onChange={(e) => { setAfter(e.target.value); setStartAt(""); }}>
          <option value={FIRST}>— At the very start —</option>
          {others.map((e) => (
            <option key={e._id} value={e._id}>
              {e.NAME}
            </option>
          ))}
        </select>
      </label>

      {!editing && splitChoices.length > 0 && (
        <label className="field">
          <span className="field-label">Books</span>
          <select className="field-input" value={startAt} onChange={(e) => setStartAt(e.target.value)}>
            <option value="">Start empty</option>
            <optgroup label={`Split ${afterEra.NAME}: start the new era at…`}>
              {splitChoices.map((c, i) => (
                <option key={c._id} value={c._id} disabled={i === 0}>
                  {c.YEAR ? `${c.YEAR} · ` : ""}
                  {c.TITLE}
                </option>
              ))}
            </optgroup>
          </select>
          <span className="era-form-hint">
            {moving
              ? `This book and the ${moving - 1} after it move out of ${afterEra.NAME} (${splitChoices.length - moving} stay).`
              : "Pick a book to split the era above in two, or start with no books."}
          </span>
        </label>
      )}

      <label className="field">
        <span className="field-label">One-line summary</span>
        <input
          className="field-input"
          value={short}
          onChange={(e) => setShort(e.target.value)}
          placeholder={builtIn?.short || "Shown on the Timeline's track view"}
          maxLength={140}
        />
      </label>

      <label className="field">
        <span className="field-label">Intro</span>
        <textarea
          className="field-input era-form-intro"
          value={intro}
          onChange={(e) => setIntro(e.target.value)}
          placeholder={builtIn?.intro || "A sentence or two to set the scene. Shown on the Timeline."}
          maxLength={1200}
          rows={3}
        />
        {builtIn && !short && !intro && (
          <span className="era-form-hint">Left blank, the built-in intro shown in grey is used.</span>
        )}
      </label>

      {error && <p className="era-form-error" role="alert">{error}</p>}

      <div className="era-form-actions">
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn btn--red" disabled={busy}>
          {busy ? "Saving…" : editing ? "Save era" : "Create era"}
        </button>
      </div>

      {editing && (
        <div className="era-form-danger">
          {!deleting ? (
            <button type="button" className="era-form-delete-link" onClick={() => setDeleting(true)}>
              Delete this era…
            </button>
          ) : (
            <>
              {ownBooks.length > 0 ? (
                <label className="field">
                  <span className="field-label">
                    Move its {ownBooks.length} book{ownBooks.length === 1 ? "" : "s"} to
                  </span>
                  <select className="field-input" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                    {others.map((e) => (
                      <option key={e._id} value={e._id}>
                        {e.NAME}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="era-form-hint">This era has no books, so nothing else changes.</p>
              )}
              <div className="era-form-actions">
                <button type="button" className="btn" onClick={() => setDeleting(false)} disabled={busy}>
                  Keep it
                </button>
                <button type="button" className="btn btn--ink" onClick={remove} disabled={busy || (ownBooks.length > 0 && !moveTo)}>
                  Delete era
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </form>
  );
};

export default EraForm;
