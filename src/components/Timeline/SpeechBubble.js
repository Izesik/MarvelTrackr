import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./SpeechBubble.css";

const MARGIN = 10; // keep clear of the edges
const GAP = 16; // room for the tail between bubble and cover

const samePos = (a, b) =>
  a && b && ["left", "top", "tail", "maxH", "side", "off"].every((k) => a[k] === b[k]);

// A comic speech bubble pointing at `anchor` (an element). Rendered into
// <body> with fixed positioning so the track's scroll box can't clip it, and
// it follows the anchor every frame (the track glides and can be dragged).
// It sits above the anchor when it fits, otherwise below; if it fits neither
// way it opens beside the anchor (wide screens have room to spare). It never leaves
// `bounds` (an element, default the window) or slide under the sticky header
// and era strip (`clearHeader`). Taller content scrolls inside.
const headerBottom = () => {
  const css = getComputedStyle(document.documentElement);
  return (parseFloat(css.getPropertyValue("--header-h")) || 0) + (parseFloat(css.getPropertyValue("--eranav-h")) || 0);
};

export const Bubble = ({ anchor, bounds, clearHeader = false, className = "", interactive = false, label, children }) => {
  const ref = useRef(null);
  const innerRef = useRef(null);
  const [pos, setPos] = useState(null);

  useEffect(() => {
    let frame = 0;
    let last = null;
    const place = () => {
      frame = requestAnimationFrame(place);
      const el = ref.current;
      const inner = innerRef.current;
      if (!el || !inner || !anchor?.isConnected) return;
      const a = anchor.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const b = bounds?.getBoundingClientRect() ?? { top: 0, bottom: vh, left: 0, right: vw };
      const top0 = Math.max(b.top, clearHeader ? headerBottom() : 0) + MARGIN;
      const bottom0 = Math.min(b.bottom, vh) - MARGIN;
      const left0 = Math.max(b.left, 0) + MARGIN;
      const right0 = Math.min(b.right, vw) - MARGIN;

      const width = el.offsetWidth;
      const natural = inner.scrollHeight + 6; // + borders
      const roomAbove = a.top - GAP - top0;
      const roomBelow = bottom0 - (a.bottom + GAP);
      const centre = a.left + a.width / 2;
      const middle = a.top + a.height / 2;
      const off = centre < b.left || centre > b.right; // its book scrolled out of view
      const roomRight = right0 - (a.right + GAP);
      const roomLeft = a.left - GAP - left0;
      let next;
      if (natural > roomAbove && natural > roomBelow && Math.max(roomRight, roomLeft) >= width) {
        // beside it, centred on the cover as far as the edges allow
        const side = roomRight >= width ? "right" : "left";
        const room = bottom0 - top0;
        const height = Math.min(natural, room);
        const top = Math.round(Math.min(Math.max(middle - height / 2, top0), bottom0 - height));
        const left = Math.round(side === "right" ? a.right + GAP : a.left - GAP - width);
        const tail = Math.round(Math.min(Math.max(middle - top, 26), height - 26));
        next = { left, top, tail, maxH: Math.floor(room), side, off };
      } else {
        const side = natural <= roomAbove || (natural > roomBelow && roomAbove >= roomBelow) ? "above" : "below";
        const room = Math.max(120, side === "above" ? roomAbove : roomBelow);
        const height = Math.min(natural, room);
        const left = Math.round(Math.min(Math.max(centre - width / 2, left0), Math.max(left0, right0 - width)));
        const top = Math.round(side === "above" ? a.top - GAP - height : a.bottom + GAP);
        const tail = Math.round(Math.min(Math.max(centre - left, 26), width - 26));
        next = { left, top, tail, maxH: Math.floor(room), side, off };
      }
      if (!samePos(next, last)) {
        last = next;
        setPos(next);
      }
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [anchor, bounds, clearHeader]);

  if (!anchor) return null;

  return createPortal(
    <div
      ref={ref}
      className={`sb ${className}${pos ? ` is-shown is-${pos.side}` : ""}${
        pos?.off ? " is-off" : ""
      }${interactive ? " is-interactive" : ""}`}
      style={
        pos
          ? { left: pos.left, top: pos.top, "--sb-tail": `${pos.tail}px`, "--sb-max-h": `${pos.maxH}px` }
          : { left: 0, top: 0, visibility: "hidden" }
      }
      role={interactive ? "dialog" : "tooltip"}
      aria-label={label}
    >
      <div className="sb-inner" ref={innerRef}>
        {children}
      </div>
      <svg className="sb-tail" viewBox="0 0 30 22" aria-hidden="true">
        <path d="M2 0 C8 8 12 14 6 22 C16 18 24 10 28 0" />
      </svg>
    </div>,
    document.body
  );
};

// The hover bubble for a key read: title and its pitch.
const SpeechBubble = ({ anchor, comic, info }) => (
  <Bubble anchor={anchor}>
    <p className="sb-flag">
      ★ Key read
      {comic.YEAR && <span className="sb-year">{comic.YEAR}</span>}
    </p>
    <p className="sb-title">{comic.TITLE}</p>
    {info?.blurb && <p className="sb-text">{info.blurb}</p>}
    {(info?.saga || info?.who) && (
      <p className="sb-tags">
        {[info.saga && "Grand story", info.who && `Essential ${info.who}`].filter(Boolean).join("  ·  ")}
      </p>
    )}
  </Bubble>
);

export default SpeechBubble;
