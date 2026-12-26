import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./TimelineTrack.css";
import { coverSrc, slug, StatusTag } from "../../utils/utils";
import { getEventSynopsis, normalizeTitle } from "../../data/eventSynopses";
import { getLeadsTo } from "../../data/timelineInfo";
import { getEventArt } from "../../data/eventArt";
import SpeechBubble, { Bubble } from "./SpeechBubble";

// Track geometry. Everything vertical is driven from here (as CSS variables)
// so the connecting lines, drawn in SVG, line up with the covers.
// h = track height, spine = y of the line; both grow to fill the screen in
// fullscreen mode.
const ZOOMS = [
  { id: "detail", label: "Detail" },
  { id: "close", label: "Close" },
  { id: "wide", label: "Wide" },
  { id: "far", label: "Far" },
  { id: "whole", label: "Whole" },
];
const ZOOM_KEY = "mct_timeline_zoom";

const GEO = {
  detail: {
    slot: { book: 26, key: 124, event: 184, beat: 300 },
    gap: 90,
    pad: 160,
    event: [104, 156],
    key: [76, 114],
    tick: 10,
    h: 524,
    spine: 292,
  },
  close: {
    slot: { book: 18, key: 88, event: 136, beat: 250 },
    gap: 64,
    pad: 120,
    event: [74, 111],
    key: [54, 81],
    tick: 8,
    h: 444,
    spine: 244,
  },
  wide: {
    slot: { book: 9, key: 58, event: 86, beat: 220 },
    gap: 36,
    pad: 80,
    event: [52, 78],
    key: [38, 57],
    tick: 6,
    h: 390,
    spine: 210,
  },
  // Overview markers only. "far" uses these units as pixels (x unit), and
  // "whole" stretches them to fit the viewport exactly.
  far: {
    slot: { book: 1, key: 6, event: 8, beat: 3 },
    gap: 6,
    pad: 40,
    tick: 3,
    h: 410,
    spine: 214,
    overview: true,
    unit: 4,
  },
  whole: {
    slot: { book: 1, key: 6, event: 8, beat: 3 },
    gap: 6,
    pad: 28,
    tick: 2,
    h: 410,
    spine: 214,
    overview: true,
  },
};

const readZoom = () => {
  try {
    const z = localStorage.getItem(ZOOM_KEY);
    return ZOOMS.some((o) => o.id === z) ? z : "close";
  } catch {
    return "close";
  }
};

const geometryFor = (zoom, mobile, units, viewportWidth) => {
  const g = GEO[zoom];
  if (g.overview) {
    const unit =
      zoom === "whole"
        ? Math.max(0.5, (viewportWidth - g.pad * 2) / Math.max(1, units))
        : g.unit * (mobile ? 0.75 : 1);
    const slot = Object.fromEntries(Object.entries(g.slot).map(([k, v]) => [k, v * unit]));
    return { ...g, slot, gap: g.gap * unit };
  }
  if (zoom === "close" && mobile) return { ...g, event: [60, 90], key: [46, 69] };
  if (zoom === "detail" && mobile) return { ...g, event: [84, 126], key: [62, 93], h: 480, spine: 262 };
  return g;
};

// Where a key read's hanging cover ends, so lines can start beneath it.
const keyBottom = (geo, spine) => (geo.overview ? spine + 10 : spine + 13 + 14 + geo.key[1] + 26);

// Flatten chapters into a list of entries in reading order.
const flatten = (chapters) =>
  chapters.map((ch) => ({
    ch,
    entries: ch.segments.flatMap((seg) =>
      seg.type === "run"
        ? seg.comics.map((comic) => ({ type: "book", comic, id: comic._id }))
        : seg.type === "beat"
        ? [{ type: "beat", beat: seg.beat, id: `beat-${seg.after._id}` }]
        : [{ type: seg.type, comic: seg.comic, info: seg.info, id: seg.comic._id }]
    ),
  }));

const countUnits = (flat) => {
  const w = GEO.whole;
  return flat.reduce(
    (n, { entries }, i) =>
      n + (i ? w.gap : 0) + entries.reduce((m, e) => m + w.slot[e.type], 0),
    0
  );
};

// Lay every entry out left-to-right.
const buildLayout = (flat, geo) => {
  let x = geo.pad;
  const items = [];
  const eras = [];
  flat.forEach(({ ch, entries }, ci) => {
    if (ci > 0) x += geo.gap;
    const start = x - geo.gap / 2;
    for (const entry of entries) {
      const w = geo.slot[entry.type];
      items.push({ ...entry, x: x + w / 2, w, chapter: ch });
      x += w;
    }
    eras.push({ ...ch, start: ci ? start : geo.pad / 2, end: x + geo.gap / 2 });
  });
  return { items, eras, width: x + geo.pad };
};

// any book -> the books it sets up (edited in the comic's form, or built in)
const buildLinks = (items) => {
  const byTitle = new Map();
  const byId = new Map();
  items.forEach((it) => {
    if (!it.comic) return;
    byId.set(it.comic._id, it);
    byTitle.set(normalizeTitle(it.comic.TITLE), it);
    // a book can be pointed at by its saved title, its canonical title or an alias
    for (const alias of [it.info?.title, ...(it.info?.aliases || [])].filter(Boolean)) {
      byTitle.set(normalizeTitle(alias), it);
    }
  });
  const links = [];
  items.forEach((from) => {
    if (!from.comic) return;
    const { ids, titles } = getLeadsTo(from.comic);
    const targets = ids ? ids.map((id) => byId.get(id)) : titles.map((t) => byTitle.get(normalizeTitle(t)));
    for (const to of targets) {
      if (to && to !== from) links.push({ id: `${from.id}>${to.id}`, from, to });
    }
  });
  return links;
};

const useIsMobile = () => {
  const query = "(max-width: 640px)";
  const [mobile, setMobile] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMobile(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return mobile;
};

const TimelineTrack = ({ chapters, onOpen, onFind, eraJump }) => {
  const viewportRef = useRef(null);
  const stageRef = useRef(null);
  const minimapRef = useRef(null);
  const drag = useRef(null);
  const [view, setView] = useState({ left: 0, width: 1 });
  const [vpWidth, setVpWidth] = useState(1000);
  const [vpHeight, setVpHeight] = useState(0);
  const [theater, setTheater] = useState(false);
  const [zoom, setZoomState] = useState(readZoom);
  const mobile = useIsMobile();

  const flat = useMemo(() => flatten(chapters), [chapters]);
  const units = useMemo(() => countUnits(flat), [flat]);
  // In fullscreen, cover-level zooms scale to fit the available height.
  // The filled layout (track fills the window) is the default except on
  // phones, where the page just flows; fullscreen always fills.
  const filled = theater || !mobile;
  const fill = filled && vpHeight > 0 && !GEO[zoom].overview;
  const geo = useMemo(() => {
    const g = geometryFor(zoom, mobile, units, vpWidth);
    if (!fill) return g;
    const k = Math.min(1.7, Math.max(0.6, (vpHeight - 20) / g.h));
    if (k === 1) return g;
    const sc = (v) => Math.round(v * k);
    return {
      ...g,
      slot: Object.fromEntries(Object.entries(g.slot).map(([t, v]) => [t, v * k])),
      gap: g.gap * k,
      pad: g.pad * k,
      event: g.event.map(sc),
      key: g.key.map(sc),
      tick: sc(g.tick),
      h: sc(g.h),
      spine: sc(g.spine),
    };
  }, [zoom, mobile, units, vpWidth, fill, vpHeight]);
  const layout = useMemo(() => buildLayout(flat, geo), [flat, geo]);
  const highlights = useMemo(
    () => layout.items.filter((i) => i.type === "key" || i.type === "event"),
    [layout]
  );
  const links = useMemo(() => buildLinks(layout.items), [layout]);

  // In the overview, stagger markers onto stems of different heights so
  // neighbours don't pile on top of each other.
  const lifts = useMemo(() => {
    const out = new Map();
    if (!geo.overview) return out;
    for (const type of ["event", "key"]) {
      const tierEnds = [];
      for (const it of highlights) {
        if (it.type !== type) continue;
        let t = tierEnds.findIndex((end) => it.x - end >= 15);
        if (t === -1) t = tierEnds.length < 9 ? tierEnds.length : 0;
        tierEnds[t] = it.x;
        out.set(it.id, 24 + t * 17);
      }
    }
    return out;
  }, [geo.overview, highlights]);
  const readingItem = layout.items.find((i) => i.comic?.IsReading);

  // Start on the first big moment at or after the current read.
  const [selectedIdx, setSelectedIdx] = useState(() => {
    if (!readingItem) return 0;
    const i = highlights.findIndex((h) => h.x >= readingItem.x);
    return i === -1 ? Math.max(0, highlights.length - 1) : i;
  });
  // A regular book can be selected too; it then overrides the highlight.
  // Kept by id so it survives zoom (which rebuilds the layout).
  const [bookSelId, setBookSelId] = useState(null);
  const selectedBook = bookSelId ? layout.items.find((i) => i.id === bookSelId) : null;
  const selected = selectedBook || highlights[selectedIdx];
  const selectedIdxRef = useRef(selectedIdx);
  selectedIdxRef.current = selectedIdx;

  const centerOn = useCallback((x, smooth = true) => {
    const vp = viewportRef.current;
    if (!vp) return;
    vp.scrollTo({ left: x - vp.clientWidth / 2, behavior: smooth ? "smooth" : "auto" });
  }, []);

  // Zooming keeps whatever was in the middle of the screen in the middle.
  const focusAfterZoom = useRef(null);
  const setZoom = useCallback(
    (next, focusId) => {
      if (next === zoom) return;
      const vp = viewportRef.current;
      if (focusId) focusAfterZoom.current = focusId;
      else if (vp) {
        const mid = vp.scrollLeft + vp.clientWidth / 2;
        let best = null;
        for (const it of layout.items) {
          if (!best || Math.abs(it.x - mid) < Math.abs(best.x - mid)) best = it;
        }
        focusAfterZoom.current = best?.id ?? null;
      }
      setZoomState(next);
      try {
        localStorage.setItem(ZOOM_KEY, next);
      } catch {
        /* ignore */
      }
    },
    [zoom, layout.items]
  );
  const zoomBy = useCallback(
    (dir) => {
      const i = ZOOMS.findIndex((z) => z.id === zoom);
      const next = ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, i + dir))];
      setZoom(next.id);
    },
    [zoom, setZoom]
  );

  // Glide to whatever is selected (instantly on first paint and after a zoom).
  // An era jump can ask to keep the camera where it is via skipCenter.
  const firstPaint = useRef(true);
  const skipCenter = useRef(false);
  const lastLayout = useRef(layout);
  useLayoutEffect(() => {
    if (!selected) return;
    if (lastLayout.current !== layout) {
      lastLayout.current = layout;
      const focus = focusAfterZoom.current;
      focusAfterZoom.current = null;
      const target = (focus && layout.items.find((i) => i.id === focus)) || selected;
      centerOn(target.x, false);
      return;
    }
    if (skipCenter.current) {
      skipCenter.current = false;
      return;
    }
    centerOn(selected.x, !firstPaint.current);
    firstPaint.current = false;
  }, [selected, layout, centerOn]);

  // Era strip clicks: show that era from its start, and select the first big
  // moment at or after it (some eras have no events or key reads of their own).
  useEffect(() => {
    if (!eraJump) return;
    const era = layout.eras.find((e) => e.id === eraJump.id);
    if (!era) return;
    setBookSelId(null);
    setPanelOpen(false);
    const i = highlights.findIndex((h) => h.x >= era.start);
    if (i !== -1 && highlights[i].chapter.id === era.id) {
      setSelectedIdx(i);
    } else {
      // No highlights in this era: frame the era itself; the panel shows what's next.
      if (i !== -1 && i !== selectedIdxRef.current) {
        skipCenter.current = true;
        setSelectedIdx(i);
      }
      centerOn(era.start + viewportRef.current.clientWidth / 2 - 24);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eraJump]);

  // Track what's visible, for the minimap window and the "whole" fit.
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      setView({ left: vp.scrollLeft, width: vp.clientWidth });
      setVpWidth(vp.clientWidth);
      setVpHeight(vp.clientHeight);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    vp.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(onScroll);
    ro.observe(vp);
    return () => {
      vp.removeEventListener("scroll", onScroll);
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  // Mouse wheel scrolls sideways (falls through to the page at either end).
  // Ctrl/Cmd + wheel (and trackpad pinch) zooms.
  const zoomByRef = useRef(zoomBy);
  zoomByRef.current = zoomBy;
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    let lastZoom = 0;
    const onWheel = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const now = Date.now();
        if (now - lastZoom < 350 || Math.abs(e.deltaY) < 2) return;
        lastZoom = now;
        zoomByRef.current(e.deltaY > 0 ? 1 : -1);
        return;
      }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const max = vp.scrollWidth - vp.clientWidth;
      if ((vp.scrollLeft <= 0 && e.deltaY < 0) || (vp.scrollLeft >= max - 1 && e.deltaY > 0)) return;
      e.preventDefault();
      vp.scrollLeft += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY * 1.4;
    };
    vp.addEventListener("wheel", onWheel, { passive: false });
    return () => vp.removeEventListener("wheel", onWheel);
  }, []);

  // Click-and-drag to pan (mouse only; touch already pans natively).
  const onPointerDown = (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { x: e.clientX, left: viewportRef.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 4) {
      d.moved = true;
      viewportRef.current.classList.add("is-dragging");
    }
    if (d.moved) viewportRef.current.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    if (!drag.current) return;
    const moved = drag.current.moved;
    viewportRef.current?.classList.remove("is-dragging");
    // Let the click that ends a drag be swallowed, then reset.
    setTimeout(() => (drag.current = null), 0);
    if (!moved) drag.current = null;
  };
  // Swallow the click that ends a drag, so panning never opens anything.
  const guardClick = (fn) => (e) => {
    if (drag.current?.moved) {
      e.preventDefault();
      return;
    }
    fn(e);
  };

  // Speech bubble for the key read under the mouse (or keyboard focus).
  // Mouse only: on touch a tap selects the read and the panel shows its blurb.
  const [bubble, setBubble] = useState(null);
  const bubbleTimer = useRef(null);
  const hideBubble = useCallback(() => {
    clearTimeout(bubbleTimer.current);
    setBubble(null);
  }, []);
  const showBubble = (item, el, delay = 140) => {
    clearTimeout(bubbleTimer.current);
    if (panelShown) return;
    bubbleTimer.current = setTimeout(() => {
      if (drag.current?.moved) return;
      setBubble({ item, anchor: el.querySelector(".tt-node-cover") || el });
    }, delay);
  };
  const bubbleProps = (item) =>
    item.type === "key"
      ? {
          onPointerEnter: (e) => e.pointerType === "mouse" && showBubble(item, e.currentTarget),
          onPointerLeave: hideBubble,
          onFocus: (e) => e.currentTarget.matches(":focus-visible") && showBubble(item, e.currentTarget, 0),
          onBlur: hideBubble,
        }
      : {};
  // The bubble is pinned to the window, so drop it when anything moves.
  useEffect(() => {
    if (!bubble) return;
    window.addEventListener("scroll", hideBubble, true);
    window.addEventListener("resize", hideBubble);
    return () => {
      window.removeEventListener("scroll", hideBubble, true);
      window.removeEventListener("resize", hideBubble);
    };
  }, [bubble, hideBubble]);
  useEffect(() => hideBubble, [hideBubble]);
  useEffect(hideBubble, [zoom, theater, hideBubble]);

  // ---------- Details pop-out ----------
  // With room to spare (desktop / fullscreen) a click grows the book into a
  // big speech bubble right where you clicked, instead of a panel off to the
  // side (on an ultrawide that was a head-turn away). Phones keep the panel
  // below the track.
  const floating = filled;
  const [panelOpen, setPanelOpen] = useState(false);
  const panelShown = floating && panelOpen;
  const [panelAnchor, setPanelAnchor] = useState(null);
  const closePanel = useCallback(() => setPanelOpen(false), []);
  // a click on a book: open it; a second click on the open one closes it
  const clickItem = (item) => {
    hideBubble();
    if (panelShown && selected?.id === item.id) setPanelOpen(false);
    else {
      selectItem(item);
      setPanelOpen(true);
    }
  };
  // Escape closes the pop-out first (before it would leave fullscreen)
  useEffect(() => {
    if (!panelShown) return;
    const onKey = (e) => {
      if (e.key !== "Escape" || document.querySelector('[role="dialog"]:not(.sb)')) return;
      e.stopPropagation();
      setPanelOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [panelShown]);

  // From a regular book, Prev/Next go to the nearest event or key read on
  // that side of it.
  const bookNeighbours = (book) => {
    const next = highlights.findIndex((h) => h.x > book.x);
    return { prev: (next === -1 ? highlights.length : next) - 1, next };
  };
  const step = (dir) => {
    if (selectedBook) {
      const { prev, next } = bookNeighbours(selectedBook);
      const i = dir < 0 ? prev : next;
      if (i < 0) return;
      setBookSelId(null);
      setSelectedIdx(i);
      return;
    }
    setSelectedIdx((i) => Math.min(highlights.length - 1, Math.max(0, i + dir)));
  };
  const selectItem = (item) => {
    const i = highlights.indexOf(item);
    if (i !== -1) {
      setBookSelId(null);
      setSelectedIdx(i);
    } else if (item?.type === "book") setBookSelId(item.id);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomBy(-1);
    } else if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      zoomBy(1);
    } else if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      toggleTheater();
    }
  };

  // Minimap: click or drag to fly anywhere.
  // Returns false once the minimap is gone (the track unmounted mid-drag).
  const scrubTo = (clientX, smooth) => {
    const el = minimapRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    centerOn(frac * layout.width, smooth);
    return true;
  };
  const onMinimapDown = (e) => {
    scrubTo(e.clientX, false);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    const move = (ev) => {
      if (!scrubTo(ev.clientX, false)) up();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const pct = (x) => `${(x / layout.width) * 100}%`;

  // ---------- Fullscreen ("theater") mode ----------
  // The track takes over the window; we also ask the browser for real
  // fullscreen on the whole page (so dialogs still show), but the mode works
  // without it.
  const toggleTheater = useCallback(() => {
    const next = !theater;
    try {
      if (next && !document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else if (!next && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      /* fullscreen not allowed: the in-page mode still works */
    }
    setTheater(next);
  }, [theater]);

  useEffect(() => {
    if (!theater) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape" && !document.querySelector('[role="dialog"]')) setTheater(false);
    };
    const onFsChange = () => {
      if (!document.fullscreenElement) setTheater(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFsChange);
    viewportRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFsChange);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, [theater]);

  // Re-centre on the selection when the stage changes size.
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (selectedRef.current) centerOn(selectedRef.current.x, false);
    });
    return () => cancelAnimationFrame(id);
  }, [theater, filled, centerOn]);

  // The pop-out points at the selected book's cover (or its tick / marker).
  const selectedId = selected?.id;
  useLayoutEffect(() => {
    if (!panelShown || !selectedId) return setPanelAnchor(null);
    const el = viewportRef.current?.querySelector(`[data-tt-id="${CSS.escape(selectedId)}"]`);
    setPanelAnchor(el ? el.querySelector(".tt-node-cover") || el : null);
  }, [panelShown, selectedId, layout]);

  if (!layout.items.length) return null;

  // Connecting lines sag beneath the track, from under a key read's cover to
  // the book it sets up.
  // In fullscreen the track grows to fill the screen; the content stays centred.
  const H = filled && vpHeight > 0 ? vpHeight : geo.h;
  const S = geo.spine + Math.round((H - geo.h) / 2);
  const kb = keyBottom(geo, S);
  const endY = (item) => {
    if (item.type === "book") return S + (geo.overview ? 8 : 12); // just under the tick
    if (geo.overview) {
      const lift = lifts.get(item.id) ?? 0;
      return item.type === "key" ? S + lift : S - lift;
    }
    return item.type === "key" ? kb : S + 6;
  };
  const linkPath = ({ from, to }) => {
    if (geo.overview) {
      // S-curve between the two markers
      const y1 = endY(from);
      const y2 = endY(to);
      const dx = (to.x - from.x) * 0.45;
      return `M${from.x} ${y1} C${from.x + dx} ${y1} ${to.x - dx} ${y2} ${to.x} ${y2}`;
    }
    const y1 = endY(from);
    const y2 = endY(to);
    const low = Math.max(y1, y2);
    const room = Math.min(H - 6, kb + 80) - low;
    const sag = Math.min(room, Math.max(14, Math.abs(to.x - from.x) * 0.05));
    const yc = low + sag / 0.75;
    return `M${from.x} ${y1} C${from.x} ${yc} ${to.x} ${yc} ${to.x} ${y2}`;
  };
  const selId = selected?.id;
  const setsUp = links.filter((l) => l.from.id === selId).map((l) => l.to);
  const setUpBy = links.filter((l) => l.to.id === selId).map((l) => l.from);

  const trackStyle = {
    "--tt-h": `${H}px`,
    "--tt-spine": `${S}px`,
    "--tt-event-w": `${geo.event?.[0] ?? 0}px`,
    "--tt-event-h": `${geo.event?.[1] ?? 0}px`,
    "--tt-key-w": `${geo.key?.[0] ?? 0}px`,
    "--tt-key-h": `${geo.key?.[1] ?? 0}px`,
    "--tt-tick": `${geo.tick}px`,
  };

  return (
    <section
      className={`tt tt--${zoom}${geo.overview ? " tt--overview" : ""}${filled ? " is-filled" : ""}${theater ? " is-theater" : ""}`}
      style={trackStyle}
      aria-label="Horizontal timeline"
    >
      <div className="tt-toolbar">
        <p className="tt-hint">
          Drag, scroll or swipe · <kbd>←</kbd> <kbd>→</kbd> step · <kbd>−</kbd> <kbd>+</kbd> zoom ·{" "}
          <kbd>F</kbd> fullscreen
        </p>
        <div className="tt-toolbar-actions">
        <div className="tt-zoom" role="group" aria-label="Zoom">
          <button
            type="button"
            className="tt-zoom-step"
            onClick={() => zoomBy(1)}
            disabled={zoom === "whole"}
            aria-label="Zoom out"
          >
            −
          </button>
          {ZOOMS.map((z) => (
            <button
              key={z.id}
              type="button"
              className={zoom === z.id ? "is-active" : ""}
              aria-pressed={zoom === z.id}
              onClick={() => setZoom(z.id, z.id === "whole" ? null : selected?.id)}
            >
              {z.label}
            </button>
          ))}
          <button
            type="button"
            className="tt-zoom-step"
            onClick={() => zoomBy(-1)}
            disabled={zoom === "detail"}
            aria-label="Zoom in"
          >
            +
          </button>
        </div>
        <button
          type="button"
          className={`tt-theater-btn${theater ? " is-on" : ""}`}
          onClick={toggleTheater}
          aria-pressed={theater}
          title={theater ? "Exit fullscreen (Esc)" : "Fullscreen (F)"}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            {theater ? (
              <path d="M6 1v5H1M10 1v5h5M6 15v-5H1M10 15v-5h5" />
            ) : (
              <path d="M1 6V1h5M15 6V1h-5M1 10v5h5M15 10v5h-5" />
            )}
          </svg>
          <span>{theater ? "Exit" : "Fullscreen"}</span>
        </button>
        </div>
      </div>

      <div className="tt-stage" ref={stageRef}>

      <div
        className="tt-viewport"
        ref={viewportRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onClick={(e) => {
          // a click on the empty track closes the pop-out
          if (panelShown && !drag.current?.moved && !e.target.closest(".tt-node, .tt-book, .tt-beat-dot")) {
            setPanelOpen(false);
          }
        }}
        aria-label="Timeline track. Left and right arrow keys move between events and key reads; plus and minus zoom."
      >
        <div className="tt-canvas" style={{ width: layout.width }}>
          {/* Era bands */}
          {layout.eras.map((era) => (
            <div
              key={era.id}
              className="tt-era"
              style={{ left: era.start, width: era.end - era.start }}
              title={geo.overview ? [era.name, era.intro?.short].filter(Boolean).join(": ") : undefined}
            >
              <span className="tt-era-label">
                <span className="tt-era-num">{String(era.index + 1).padStart(2, "0")}</span>
                <span className="tt-era-name">{era.name}</span>
                {era.span && !geo.overview && <span className="tt-era-span">{era.span}</span>}
              </span>
              {era.intro && !geo.overview && <p className="tt-era-intro">{era.intro.short}</p>}
            </div>
          ))}

          {/* Event art: a painted cut-out beside big events (cover zooms only).
              After the era bands so it sits over their shading and keeps the
              :nth-child striping intact. */}
          {!geo.overview &&
            layout.items.map((item) => {
              if (item.type !== "event") return null;
              const art = getEventArt(item.comic.TITLE);
              if (!art) return null;
              return (
                <div
                  key={`art-${item.id}`}
                  className={`tt-art${art.side === "right" ? " tt-art--right" : ""}${art.center ? " tt-art--center" : ""}${art.framed ? " tt-art--framed" : ""}${selId === item.id ? " is-active" : ""}`}
                  style={{
                    left: item.x,
                    ...(art.anchor != null && { "--art-anchor": art.anchor }),
                    ...(art.lift != null && { "--art-lift": art.lift }),
                  }}
                  aria-hidden="true"
                >
                  <img src={art.src} alt="" loading="lazy" draggable="false" />
                </div>
              );
            })}

          <div className="tt-spine" />

          {/* Connections: key reads -> what they set up */}
          <svg
            className="tt-links"
            width={layout.width}
            height={H}
            viewBox={`0 0 ${layout.width} ${H}`}
            aria-hidden="true"
          >
            {links.map((l) => {
              const active = l.from.id === selId || l.to.id === selId;
              if (geo.overview && !active) return null;
              return (
                <g key={l.id} className={`tt-link${active ? " is-active" : ""}`}>
                  <path d={linkPath(l)} />
                  <circle cx={l.to.x} cy={endY(l.to)} r={active ? 4 : 3} />
                </g>
              );
            })}
          </svg>

          {readingItem && (
            <div className="tt-here" style={{ left: readingItem.x }}>
              <span>You are here</span>
            </div>
          )}

          {layout.items.map((item) => {
            if (item.type === "beat") {
              return geo.overview ? (
                <button
                  key={item.id}
                  type="button"
                  className="tt-beat-dot"
                  style={{ left: item.x }}
                  title={`${item.beat.label} ${item.beat.text}`.trim()}
                  aria-label={`Story beat: ${`${item.beat.label} ${item.beat.text}`.trim()}. Zoom in to read.`}
                  onClick={guardClick(() => setZoom("close", item.id))}
                  tabIndex={-1}
                />
              ) : (
                <p
                  key={item.id}
                  className="tt-beat"
                  style={{ left: item.x, width: item.w - 28 }}
                >
                  <span className="tt-beat-label">{item.beat.label}</span> {item.beat.text}
                </p>
              );
            }

            const { comic } = item;
            const owned = comic.PURCHASE_STATUS === "Purchased";
            const isSelected = selId === item.id;
            const cls = `${owned ? " is-owned" : ""}${isSelected ? " is-selected" : ""}`;

            if (item.type === "book") {
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`tt-book${cls}${comic.IsReading ? " is-reading" : ""}${comic.READ ? " is-read" : ""}`}
                  style={{ left: item.x }}
                  onClick={guardClick(() => clickItem(item))}
                  aria-pressed={isSelected}
                  data-tt-id={item.id}
                  title={`${comic.TITLE}${comic.YEAR ? ` (${comic.YEAR})` : ""}`}
                  aria-label={comic.TITLE}
                  tabIndex={-1}
                />
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                className={`tt-node tt-node--${item.type}${cls}${comic.READ ? " is-read" : ""}`}
                style={
                  geo.overview
                    ? { left: item.x, "--lift": `${lifts.get(item.id) ?? 0}px` }
                    : { left: item.x }
                }
                onClick={guardClick(() => clickItem(item))}
                data-tt-id={item.id}
                {...bubbleProps(item)}
                title={
                  geo.overview && item.type !== "key"
                    ? `${comic.TITLE}${comic.YEAR ? ` (${comic.YEAR})` : ""}`
                    : undefined
                }
                aria-label={`${item.type === "event" ? "Event" : "Key read"}: ${comic.TITLE}`}
                aria-pressed={isSelected}
                tabIndex={-1}
              >
                {!geo.overview && (
                  <>
                    <span className="tt-node-year">{comic.YEAR}</span>
                    <span className="tt-node-cover">
                      <img src={coverSrc(comic.COVER_ART)} alt="" loading="lazy" draggable="false" />
                      {comic.READ && <span className="tt-read-stamp">✓</span>}
                    </span>
                    <span className="tt-node-stem" aria-hidden="true" />
                  </>
                )}
                <span className="tt-node-mark" aria-hidden="true">
                  {item.type === "key" && (
                    <svg viewBox="0 0 24 24">
                      <path d="M12 1.8l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.6l-6.3 3.6 1.5-7.1L1.8 9.2 9 8.4z" />
                    </svg>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Minimap */}
      <div
        className="tt-minimap"
        ref={minimapRef}
        onPointerDown={onMinimapDown}
        role="slider"
        aria-label="Timeline position"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(((view.left + view.width / 2) / layout.width) * 100)}
      >
        {layout.eras.map((era) => (
          <span
            key={era.id}
            className="tt-mini-era"
            style={{ left: pct(era.start), width: pct(era.end - era.start) }}
            title={era.name}
          />
        ))}
        {highlights.map((h) => (
          <span
            key={h.id}
            className={`tt-mini-mark tt-mini-mark--${h.type}`}
            style={{ left: pct(h.x) }}
          />
        ))}
        {readingItem && <span className="tt-mini-here" style={{ left: pct(readingItem.x) }} />}
        <span
          className="tt-mini-window"
          style={{ left: pct(view.left), width: pct(Math.min(view.width, layout.width)) }}
          aria-hidden="true"
        />
      </div>
      </div>

      {bubble && (
        <SpeechBubble anchor={bubble.anchor} comic={bubble.item.comic} info={bubble.item.info} />
      )}

      {selected && panelShown && panelAnchor && (
        <Bubble
          anchor={panelAnchor}
          bounds={stageRef.current}
          clearHeader={!theater}
          className="sb--panel"
          interactive
          label={`Details: ${selected.comic.TITLE}`}
        >
          <DetailPanel
            item={selected}
            index={selectedIdx}
            total={highlights.length}
            between={selectedBook ? bookNeighbours(selectedBook) : null}
            onPrev={() => step(-1)}
            onNext={() => step(1)}
            onOpen={onOpen}
            onFind={onFind}
            setsUp={setsUp}
            setUpBy={setUpBy}
            onSelect={selectItem}
            onClose={closePanel}
          />
        </Bubble>
      )}

      {selected && !floating && (
        <DetailPanel
          item={selected}
          index={selectedIdx}
          total={highlights.length}
          between={selectedBook ? bookNeighbours(selectedBook) : null}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
          onOpen={onOpen}
          onFind={onFind}
          setsUp={setsUp}
          setUpBy={setUpBy}
          onSelect={selectItem}
        />
      )}
    </section>
  );
};

const DetailPanel = ({
  item,
  index,
  total,
  between,
  onPrev,
  onNext,
  onOpen,
  onFind,
  setsUp = [],
  setUpBy = [],
  onSelect,
  onClose,
}) => {
  const { comic, type } = item;
  const isEvent = type === "event";
  const isBook = type === "book";
  const info = isEvent ? getEventSynopsis(comic.TITLE) : item.info;
  const text = isEvent || isBook ? info?.synopsis || comic.DESCRIPTION : info?.blurb;
  const issues =
    isBook && comic.ISSUES && comic.ISSUES !== "No issues information available" ? comic.ISSUES : null;
  const atStart = isBook ? between.prev < 0 : index === 0;
  const atEnd = isBook ? between.next === -1 : index === total - 1;

  return (
    <article className={`tt-panel tt-panel--${type}`} aria-live="polite">
      <div className="tt-panel-nav">
        <button type="button" className="btn" onClick={onPrev} disabled={atStart}>
          ◀ Prev
        </button>
        <span className="tt-panel-count">
          {isBook ? (
            <span>Lead-in book</span>
          ) : (
            <>
              {index + 1} <span>/ {total}</span>
            </>
          )}
        </span>
        <button type="button" className="btn" onClick={onNext} disabled={atEnd}>
          Next ▶
        </button>
        {onClose && (
          <button type="button" className="icon-btn tt-panel-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        )}
      </div>

      <div className="tt-panel-main" key={comic._id}>
        <button
          type="button"
          className="tt-panel-cover"
          onClick={() => onOpen(comic)}
          aria-label={`Details for ${comic.TITLE}`}
        >
          <img src={coverSrc(comic.COVER_ART)} alt="" />
        </button>

        <div className="tt-panel-body">
          <p className="tt-panel-meta">
            {[item.chapter.name, comic.YEAR].filter(Boolean).join("  ·  ")}
          </p>
          <div className="tt-panel-tags">
            {isEvent ? (
              <>
                <span className="tag tag--event">Event</span>
                {info?.scope && (
                  <span className={`tag tl-scope tl-scope--${slug(info.scope)}`}>{info.scope}</span>
                )}
              </>
            ) : isBook ? null : (
              <>
                <span className="tag tt-tag-key">★ Key read</span>
                {info?.saga && <span className="tag tl-kind tl-kind--saga">Grand story</span>}
                {info?.who && <span className="tag tl-kind tl-kind--who">Essential {info.who}</span>}
              </>
            )}
            <StatusTag status={comic.PURCHASE_STATUS} showUnowned />
            {comic.IsReading && <span className="tag tag--reading">Reading now</span>}
            {comic.READ && <span className="tag tag--read">✓ Read</span>}
          </div>
          <h3 className="tt-panel-title display">{comic.TITLE}</h3>
          {text && <p className={`tt-panel-text${isBook ? " tt-panel-text--clamp" : ""}`}>{text}</p>}
          {issues && <p className="tt-panel-issues">{issues}</p>}
          {(setUpBy.length > 0 || setsUp.length > 0) && (
            <dl className="tt-threads">
              {setUpBy.length > 0 && (
                <div>
                  <dt>Set up by</dt>
                  <dd>
                    {setUpBy.map((it) => (
                      <button key={it.id} type="button" onClick={() => onSelect(it)}>
                        ← {it.comic.TITLE}
                      </button>
                    ))}
                  </dd>
                </div>
              )}
              {setsUp.length > 0 && (
                <div>
                  <dt>Sets up</dt>
                  <dd>
                    {setsUp.map((it) => (
                      <button key={it.id} type="button" onClick={() => onSelect(it)}>
                        {it.comic.TITLE} →
                      </button>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          )}
          <div className="tt-panel-actions">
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
      </div>
    </article>
  );
};

export default TimelineTrack;
