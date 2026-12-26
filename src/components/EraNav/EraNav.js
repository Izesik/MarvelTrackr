import { useEffect, useRef, useState } from "react";
import "./EraNav.css";

// "The Silver Age" -> "Silver Age", "MARVEL FRESH START ERA" -> "MARVEL FRESH START"
const shortName = (name) => name.replace(/^the\s+/i, "").replace(/\s+era$/i, "");

// Sticky strip of era chips. Highlights the era you're reading and jumps on click.
const EraNav = ({ eras, onJump, allCollapsed, onToggleAll }) => {
  const [activeId, setActiveId] = useState(eras[0]?.id);
  const navRef = useRef(null);
  const trackRef = useRef(null);
  const [canScroll, setCanScroll] = useState({ left: false, right: false });

  // Track which directions have more chips, to show/hide the arrow buttons.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const max = track.scrollWidth - track.clientWidth;
      setCanScroll({ left: track.scrollLeft > 2, right: track.scrollLeft < max - 2 });
    };
    measure();
    track.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => {
      track.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, [eras.length]);

  const hasEras = eras.length > 0;

  // Mouse wheels only scroll vertically; turn that into sideways scrolling
  // while over the strip. At either end the wheel falls through to the page.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // trackpad already scrolls sideways
      const max = track.scrollWidth - track.clientWidth;
      const atStart = track.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = track.scrollLeft >= max - 1 && e.deltaY > 0;
      if (max <= 0 || atStart || atEnd) return;
      e.preventDefault();
      track.scrollLeft += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    };
    track.addEventListener("wheel", onWheel, { passive: false });
    return () => track.removeEventListener("wheel", onWheel);
    // re-attach once the strip actually renders (it's absent until comics load)
  }, [hasEras]);

  const nudge = (dir) => {
    const track = trackRef.current;
    track?.scrollBy({ left: dir * track.clientWidth * 0.6, behavior: "smooth" });
  };

  // Scroll-spy: the active era is the last section whose top has reached the
  // spot a jump scrolls it to. That spot is the section's scroll-margin-top
  // (it clears the header, this strip and, on the collection, the sticky
  // search bar), so clicking a chip always highlights that chip.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const navBottom = navRef.current?.getBoundingClientRect().bottom ?? 0;
      let current = eras[0]?.id;
      for (const era of eras) {
        const el = document.getElementById(era.id);
        if (!el) continue;
        const landsAt = parseFloat(getComputedStyle(el).scrollMarginTop) || navBottom;
        if (el.getBoundingClientRect().top <= Math.max(landsAt, navBottom) + 40) current = era.id;
      }
      setActiveId(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [eras]);

  // Keep the active chip visible inside the horizontally scrolling track
  // (scrolls the track only, never the page).
  useEffect(() => {
    const track = trackRef.current;
    const chip = track?.querySelector(`[data-era-id="${CSS.escape(activeId || "")}"]`);
    if (!track || !chip) return;
    const left = chip.offsetLeft - track.offsetLeft;
    const right = left + chip.offsetWidth;
    if (left < track.scrollLeft + 24 || right > track.scrollLeft + track.clientWidth - 24) {
      track.scrollTo({ left: left - track.clientWidth / 3, behavior: "smooth" });
    }
  }, [activeId]);

  if (eras.length === 0) return null;

  return (
    <nav className="era-nav" aria-label="Eras" ref={navRef}>
      <div className="era-nav-inner">
        <div
          className={`era-nav-scroller${canScroll.left ? " can-left" : ""}${
            canScroll.right ? " can-right" : ""
          }`}
        >
        <button
          type="button"
          className="era-nav-arrow era-nav-arrow--left"
          onClick={() => nudge(-1)}
          aria-label="Scroll eras left"
          tabIndex={-1}
        >
          ‹
        </button>
        <ol className="era-nav-track" ref={trackRef}>
          {eras.map((era) => (
            <li key={era.id}>
              <a
                href={`#${era.id}`}
                data-era-id={era.id}
                className={`era-chip${era.id === activeId ? " is-active" : ""}${
                  era.collapsed ? " is-collapsed" : ""
                }`}
                aria-current={era.id === activeId ? "true" : undefined}
                title={`${era.name} · ${era.owned}/${era.total} owned${
                  era.collapsed ? " (collapsed)" : ""
                }`}
                onClick={(e) => {
                  e.preventDefault();
                  onJump(era);
                }}
              >
                <span className="era-chip-num">{String(era.index + 1).padStart(2, "0")}</span>
                <span className="era-chip-name">{shortName(era.name)}</span>
              </a>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="era-nav-arrow era-nav-arrow--right"
          onClick={() => nudge(1)}
          aria-label="Scroll eras right"
          tabIndex={-1}
        >
          ›
        </button>
        </div>
        {onToggleAll && (
          <button type="button" className="era-nav-all" onClick={onToggleAll}>
            {allCollapsed ? "Expand all" : "Collapse all"}
          </button>
        )}
      </div>
    </nav>
  );
};

export default EraNav;
