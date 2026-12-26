import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./ContextMenu.css";

const MARGIN = 8;

// A small custom right-click menu.
//   x, y:   where the click happened (viewport coordinates)
//   title:  optional small heading
//   items:  [{ label, hint?, icon?, onSelect }]
// Closes on Escape, a click elsewhere, scrolling or resizing.
const ContextMenu = ({ x, y, title, items, onClose }) => {
  const ref = useRef(null);
  const [pos, setPos] = useState({ left: x, top: y, ready: false });

  // keep it on screen: flip left/up when it would spill over an edge
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const left = x + width + MARGIN > vw ? Math.max(MARGIN, x - width) : x;
    const top = y + height + MARGIN > vh ? Math.max(MARGIN, y - height) : y;
    setPos({ left, top, ready: true });
    el.querySelector("[role='menuitem']")?.focus({ preventScroll: true });
  }, [x, y]);

  useEffect(() => {
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) onClose();
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onClose, true);
    window.addEventListener("resize", onClose);
    window.addEventListener("blur", onClose);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onClose, true);
      window.removeEventListener("resize", onClose);
      window.removeEventListener("blur", onClose);
    };
  }, [onClose]);

  // arrow keys move between items
  const onKeyDown = (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const list = [...ref.current.querySelectorAll("[role='menuitem']")];
    const i = list.indexOf(document.activeElement);
    const next = e.key === "ArrowDown" ? (i + 1) % list.length : (i - 1 + list.length) % list.length;
    list[next]?.focus();
  };

  return createPortal(
    <div
      ref={ref}
      className={`ctx-menu${pos.ready ? " is-ready" : ""}`}
      style={{ left: pos.left, top: pos.top }}
      role="menu"
      aria-label={title || "Actions"}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      {title && <p className="ctx-menu-title">{title}</p>}
      {items.map((item, i) => (
        <button
          key={i}
          type="button"
          role="menuitem"
          className="ctx-menu-item"
          onClick={() => {
            onClose();
            item.onSelect();
          }}
        >
          {item.icon && (
            <span className="ctx-menu-icon" aria-hidden="true">
              {item.icon}
            </span>
          )}
          <span className="ctx-menu-text">
            <span className="ctx-menu-label">{item.label}</span>
            {item.hint && <span className="ctx-menu-hint">{item.hint}</span>}
          </span>
        </button>
      ))}
    </div>,
    document.body
  );
};

export default ContextMenu;
