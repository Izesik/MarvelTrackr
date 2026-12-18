import { useEffect, useRef, useState } from "react";
import "./ReadNote.css";

// "Your thoughts" on a finished book. The owner edits it in place (saved when
// you click away or press Save); everyone else sees it as a quote.
const ReadNote = ({ comic, isOwner, token, onComicSaved, prompt, autoFocus, onDone }) => {
  const [text, setText] = useState(comic.NOTE || "");
  const [state, setState] = useState("idle"); // idle | saving | saved | error
  const saved = useRef(comic.NOTE || "");

  useEffect(() => {
    setText(comic.NOTE || "");
    saved.current = comic.NOTE || "";
  }, [comic._id, comic.NOTE]);

  if (!isOwner) {
    return comic.NOTE ? (
      <blockquote className="read-note-quote">
        <span>My take</span>
        {comic.NOTE}
      </blockquote>
    ) : null;
  }

  const save = async () => {
    const value = text.trim();
    if (value === saved.current) return onDone?.();
    setState("saving");
    try {
      const res = await fetch(`/api/comics/${comic._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ NOTE: value }),
      });
      if (!res.ok) throw new Error();
      saved.current = value;
      setState("saved");
      onComicSaved?.(await res.json());
      onDone?.();
    } catch {
      setState("error");
    }
  };

  return (
    <div className="read-note">
      <label className="read-note-label" htmlFor={`note-${comic._id}`}>
        {prompt || "Your thoughts"}
      </label>
      <textarea
        id={`note-${comic._id}`}
        className="field-input"
        rows={3}
        maxLength={2000}
        placeholder="What hit, what didn't, favourite moment…"
        value={text}
        autoFocus={autoFocus}
        onChange={(e) => {
          setText(e.target.value);
          setState("idle");
        }}
        onBlur={onDone ? undefined : save}
      />
      <div className="read-note-foot">
        <span className={`read-note-state is-${state}`} role="status">
          {state === "saving" && "Saving…"}
          {state === "saved" && "✓ Saved"}
          {state === "error" && "Couldn't save. Try again."}
        </span>
        {onDone && (
          <button type="button" className="btn read-note-skip" onClick={onDone}>
            Skip
          </button>
        )}
        <button
          type="button"
          className="btn btn--yellow read-note-save"
          onMouseDown={(e) => e.preventDefault()} /* don't blur-save twice */
          onClick={save}
          disabled={state === "saving"}
        >
          Save
        </button>
      </div>
    </div>
  );
};

export default ReadNote;
