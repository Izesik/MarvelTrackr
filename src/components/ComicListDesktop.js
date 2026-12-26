import React, { memo, useCallback, useState, useEffect, useMemo, useRef } from "react";
//import comics from '../comics_all_marvel_human_readable.json';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import "./ComicListNEW.css";
import ComicCardMobile from "./ComicCardMobile";
import EventCard from "./EventCard";
import AddComic from "./AddComic";
import EraForm from "./EraForm/EraForm";
import ContextMenu from "./ContextMenu/ContextMenu";
import * as Dialog from "@radix-ui/react-dialog";
import UpNext from "./UpNext/UpNext";
import CollectionFilter from "./CollectionFilter/CollectionFilter";
import { makeMatcher } from "./CollectionFilter/filterComics";
import { characterIndex } from "../utils/characterSuggest";

// NEW COMPONENTS
import EraTitle from "./EraHeader/EraTitle";
import ProgressHeader from "./ProgressHeader/ProgressHeader";
import EraNav from "./EraNav/EraNav";
import useCollapsedEras from "../hooks/useCollapsedEras";
import useEras, { orderedEraNames } from "../hooks/useEras";
import useComics from "../hooks/useComics";
import { coverSrc, slug } from "../utils/utils";

const eraDomId = (era) => `era-${slug(era || "uncategorized")}`;
const comicDomId = (id) => `comic-${id}`;
// cards never slide around while dragging; a drop bar shows the spot instead
const noShuffle = () => null;

const ComicListDesktop = ({ isOwner = false, token = null, focusComicId = null, onFocusHandled }) => {
  const { comics, setComics, reload: reloadComics } = useComics();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const filteredComics = comics.filter((comic) => !comic.DIVIDER); // Filter out comics with DIVIDER set to true
  const [isEditMode, setIsEditMode] = useState(false); // Toggle for dragging
  const { isCollapsed, toggle: toggleEra, expand: expandEra, setAll: setAllEras, collapsedCount } =
    useCollapsedEras();

  // Eras in reading order, including ones with no books yet.
  const { eras: savedEras, reload: reloadEras } = useEras();
  const eras = orderedEraNames(savedEras, filteredComics);
  const [eraDialog, setEraDialog] = useState(null); // null | { era: an era from /api/eras, or null to add one }

  const totalComics = filteredComics.length;
  const purchasedComics = comics.filter(
    (comic) => comic["PURCHASE_STATUS"] === "Purchased",
  ).length;
  const readComics = filteredComics.filter((comic) => comic.READ).length;

  const totalCost = comics.reduce((total, comic) => {
    return (
      total +
      (comic["PURCHASE_STATUS"] === "Purchased" && comic.COST
        ? parseFloat(comic.COST)
        : 0)
    );
  }, 0);

  // Calculate the total pages
  const totalPages = comics.reduce((total, comic) => {
    return total + (comic.PAGES ? parseInt(comic.PAGES) : 0);
  }, 0);

  // Calculate the average rating
  const ratings = comics
    .filter((comic) => comic.RATING != null && comic.RATING > 0)
    .map((comic) => parseFloat(comic.RATING));
  const averageRating = ratings.length
    ? (
        ratings.reduce((total, rating) => total + rating, 0) / ratings.length
      ).toFixed(1)
    : "N/A";

  // useComics loads the list (and keeps it between pages); this re-fetches
  // after changes the server makes (renumbering when a book is added).
  const loadComics = reloadComics;

  /* Function to handle saving a comic (either new or edited) */
  const handleComicSaved = useCallback((newComic) => {
    let shifted = false;
    setComics((prevComics) => {
      // Check if it's an edit or a new comic
      const existingIndex = prevComics.findIndex((c) => c._id === newComic._id);

      shifted = existingIndex === -1 || prevComics[existingIndex].ORDER !== newComic.ORDER;
      if (existingIndex !== -1) {
        // Update existing comic
        const updatedComics = [...prevComics];
        updatedComics[existingIndex] = newComic;
        return updatedComics;
      } else {
        // Add new comic
        return [...prevComics, newComic];
      }
    });
    // Adding a book or changing its era renumbers others on the server: reload.
    if (shifted) loadComics();
    setIsModalOpen(false); // Close modal after saving
  }, [loadComics, setComics]);

  const handleComicDeleted = useCallback((deletedComicId) => {
    setComics((prevComics) =>
      prevComics.filter((c) => c._id !== deletedComicId),
    );
  }, [setComics]);

  // ---------- Reordering ----------
  // Cards stay put while you drag; a red insertion bar shows where the book
  // will land (cards in a mixed grid with full-width events shuffle badly).
  // Dropping into another era moves the book into that era; dropping on an
  // era's header puts it at the end of that era. Every move can be undone.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // press-and-hold on touch, so normal scrolling still works
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const [activeId, setActiveId] = useState(null);
  const [dropTarget, setDropTargetState] = useState(null); // { id, side } | { era }
  const dropTargetRef = useRef(null);
  const [toast, setToast] = useState(null); // { message, undo?, error? }
  const toastTimer = useRef(0);

  const setDropTarget = (next) => {
    const cur = dropTargetRef.current;
    const same =
      (!cur && !next) ||
      (cur && next && cur.id === next.id && cur.side === next.side && cur.era === next.era);
    if (same) return;
    dropTargetRef.current = next;
    setDropTargetState(next);
  };

  const showToast = (next) => {
    window.clearTimeout(toastTimer.current);
    setToast(next);
    toastTimer.current = window.setTimeout(() => setToast(null), next.error ? 7000 : 6000);
  };
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  // Only things you can actually see can be dropped on (not collapsed eras).
  const collisionDetection = (args) => {
    const visible = args.droppableContainers.filter((c) => {
      const r = c.rect.current;
      return r && r.width > 0 && r.height > 0;
    });
    const scoped = { ...args, droppableContainers: visible };
    const hit = pointerWithin(scoped);
    return hit.length ? hit : closestCenter(scoped);
  };

  const pointerOf = (event) => {
    const e = event.activatorEvent;
    const point = e?.touches?.[0] || e?.changedTouches?.[0] || e;
    if (point && typeof point.clientX === "number") {
      return { x: point.clientX + event.delta.x, y: point.clientY + event.delta.y };
    }
    return null; // keyboard
  };

  const trackDropTarget = (event) => {
    const { over, active } = event;
    if (!over || over.id === active.id) return setDropTarget(null);
    if (String(over.id).startsWith("era-drop:")) {
      return setDropTarget({ era: over.data.current?.era ?? null });
    }
    const overComic = comics.find((c) => c._id === over.id);
    const p = pointerOf(event);
    let side;
    if (p) {
      const r = over.rect;
      side = overComic?.EVENT
        ? p.y > r.top + r.height / 2 ? "after" : "before"
        : p.x > r.left + r.width / 2 ? "after" : "before";
    } else {
      // keyboard: moving forward lands after, moving back lands before
      const order = (id) => comics.find((c) => c._id === id)?.ORDER ?? 0;
      side = order(over.id) > order(active.id) ? "after" : "before";
    }
    setDropTarget({ id: over.id, side });
  };

  const saveOrder = async (list) => {
    const response = await fetch("/api/comics/reorder", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ comics: list.map(({ _id, ORDER }) => ({ _id, ORDER })) }),
    });
    if (!response.ok) throw new Error("Couldn't save the new order");
  };

  const saveEra = async (id, era) => {
    const response = await fetch(`/api/comics/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ ERA: era }),
    });
    if (!response.ok) throw new Error("Couldn't move it to the new era");
  };

  const byOrder = (a, b) => (a.ORDER ?? 0) - (b.ORDER ?? 0);

  // Persist a new arrangement; roll back if the server says no.
  const commit = async (prev, next, eraChange) => {
    setComics(next);
    try {
      if (eraChange) await saveEra(eraChange.id, eraChange.to);
      await saveOrder(next);
      return true;
    } catch (error) {
      console.error(error);
      setComics(prev);
      if (eraChange) saveEra(eraChange.id, eraChange.from).catch(() => {});
      showToast({ message: `${error.message}. Nothing was changed.`, error: true });
      return false;
    }
  };

  const moveComic = async (id, target) => {
    const prev = comics;
    const sorted = [...comics].sort(byOrder);
    const moving = sorted.find((c) => c._id === id);
    if (!moving || !target) return;
    const rest = sorted.filter((c) => c._id !== id);

    let insertAt;
    let newEra;
    let where;
    if (target.id) {
      const idx = rest.findIndex((c) => c._id === target.id);
      if (idx === -1) return;
      insertAt = target.side === "after" ? idx + 1 : idx;
      newEra = rest[idx].ERA;
      where = `${target.side} “${rest[idx].TITLE}”`;
    } else {
      let last = -1;
      rest.forEach((c, i) => {
        if (!c.DIVIDER && c.ERA === target.era) last = i;
      });
      if (last === -1) {
        // an era with no books yet: right after the books of the eras before it
        const rank = (era) => eras.indexOf(era);
        const targetRank = rank(target.era);
        rest.forEach((c, i) => {
          const r = rank(c.ERA);
          if (!c.DIVIDER && r !== -1 && r < targetRank) last = i;
        });
      }
      insertAt = last + 1;
      newEra = target.era;
      where = `to the end of ${target.era || "Uncategorized"}`;
    }

    const oldIndex = sorted.findIndex((c) => c._id === id);
    if (insertAt === oldIndex && newEra === moving.ERA) return; // dropped where it was

    const next = [...rest.slice(0, insertAt), { ...moving, ERA: newEra }, ...rest.slice(insertAt)].map(
      (c, i) => ({ ...c, ORDER: i })
    );
    const eraChange = newEra !== moving.ERA ? { id, from: moving.ERA, to: newEra } : null;

    const ok = await commit(prev, next, eraChange);
    if (!ok) return;
    showToast({
      message: `Moved “${moving.TITLE}” ${where}${
        eraChange && target.id ? ` (now in ${newEra || "Uncategorized"})` : ""
      }.`,
      undo: async () => {
        setToast(null);
        const undone = await commit(
          next,
          prev,
          eraChange ? { id, from: eraChange.to, to: eraChange.from } : null
        );
        if (undone) showToast({ message: "Move undone." });
      },
    });
  };

  const onDragStart = ({ active }) => {
    setActiveId(active.id);
    setDropTarget(null);
  };

  const onDragEnd = () => {
    const id = activeId;
    const target = dropTargetRef.current;
    setActiveId(null);
    setDropTarget(null);
    if (isEditMode && id && target) moveComic(id, target);
  };

  const onDragCancel = () => {
    setActiveId(null);
    setDropTarget(null);
  };

  const activeComic = activeId ? comics.find((c) => c._id === activeId) : null;

  const getEraStatistics = (era) => {
    const eraComics = comics.filter((comic) => comic.ERA === era);
    const totalCost = eraComics.reduce(
      (total, comic) => total + (comic.COST ? parseFloat(comic.COST) : 0),
      0,
    );
    const totalPages = eraComics.reduce(
      (total, comic) => total + (comic.PAGES ? parseInt(comic.PAGES) : 0),
      0,
    );
    const ratings = eraComics
      .filter((comic) => comic.RATING != null && comic.RATING > 0)
      .map((comic) => parseFloat(comic.RATING));
    const averageRating = ratings.length
      ? (
          ratings.reduce((total, rating) => total + rating, 0) / ratings.length
        ).toFixed(1)
      : "N/A";
    const purchasedComics = eraComics.filter(
      (comic) => comic["PURCHASE_STATUS"] === "Purchased",
    ).length;

    return { totalCost, totalPages, averageRating, purchasedComics };
  };

  // One pass per era: its comics (in list order) and its stats.
  const eraData = useMemo(
    () =>
      eras.map((era, num) => {
        const eraComics = comics.filter((comic) => comic.ERA === era);
        return {
          era,
          num, // keeps its number while other eras are filtered away
          id: eraDomId(era),
          comics: eraComics,
          ids: eraComics.map((c) => c._id), // stable per render of `comics`
          stats: getEraStatistics(era),
          saved: savedEras?.find((e) => e.NAME === era) || null, // its /api/eras entry
        };
      }),
    // getEraStatistics only reads `comics`; `eras` follows comics + savedEras
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [comics, savedEras],
  );

  // ---------- Search & filters ----------
  const [query, setQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState([]);
  const matcher = useMemo(() => makeMatcher(query, activeFilters), [query, activeFilters]);
  const filtering = !!matcher && !isEditMode;

  const shownEraData = useMemo(() => {
    if (!filtering) return eraData;
    return eraData
      .map((e) => {
        const list = e.comics.filter(matcher);
        return { ...e, comics: list, ids: list.map((c) => c._id), total: e.comics.length };
      })
      .filter((e) => e.comics.length > 0);
  }, [eraData, matcher, filtering]);
  const shownCount = shownEraData.reduce((n, e) => n + e.comics.length, 0);

  // "daredevil" -> offer Daredevil's character page
  const characters = useMemo(() => characterIndex(comics), [comics]);
  const matchingCharacters = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 3) return [];
    const flat = q.replace(/^the\s+/, "").replace(/[^a-z0-9]/g, "");
    // exact name ("daredevil") beats a partial one; then most-featured
    const ranked = characters
      .map((c) => {
        const parts = c.key.split("|");
        const score = parts.includes(flat) ? 2 : c.spellings.some((s) => s.toLowerCase().includes(q)) ? 1 : 0;
        return { c, parts, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || b.c.comics.length - a.c.comics.length);
    const picked = [];
    for (const r of ranked) {
      if (picked.length === 2) break;
      const top = picked[0];
      if (top) {
        // skip a bare duplicate ("Miles Morales" vs "Spider-Man (Miles Morales)")
        // and minor matches ("Elektra (Daredevil)" next to Matt's 58 books)
        if (r.score < top.score) continue; // exact match found: skip partial ones
        if (r.parts.every((p) => top.parts.includes(p))) continue;
        if (r.c.comics.length < top.c.comics.length / 4) continue;
      }
      picked.push(r);
    }
    return picked.map((r) => r.c);
  }, [characters, query]);

  const startReorder = () => {
    setQuery("");
    setActiveFilters([]);
    setIsEditMode(true);
  };

  const eraNavItems = useMemo(
    () =>
      shownEraData.map(({ era, num, id, comics: eraComics, stats }) => ({
        id,
        index: num,
        era,
        name: era || "Uncategorized",
        total: eraComics.length,
        owned: stats.purchasedComics,
        collapsed: !filtering && isCollapsed(era),
      })),
    [shownEraData, isCollapsed, filtering],
  );

  // Scroll to a specific comic in the grid (opening its era if needed) and flash it.
  const jumpToComic = (comic) => {
    // a hidden book can't be scrolled to: drop the filters first
    if (filtering && !matcher(comic)) {
      setQuery("");
      setActiveFilters([]);
      window.setTimeout(() => jumpToComic(comic), 60);
      return;
    }
    // If its era is folded, open it and let the unfold finish (0.28s in CSS)
    // first; scrolling while the page is still changing height lands short.
    const wasCollapsed = isCollapsed(comic.ERA);
    expandEra(comic.ERA);
    window.setTimeout(() => {
      const el = document.getElementById(comicDomId(comic._id));
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.remove("is-spotlit");
      void el.offsetWidth; // restart the animation if clicked twice
      el.classList.add("is-spotlit");
      window.setTimeout(() => el.classList.remove("is-spotlit"), 2400);
    }, wasCollapsed ? 320 : 0);
  };

  // Arriving via #/comic/<id> (e.g. "Find in collection" on the Timeline).
  useEffect(() => {
    if (!focusComicId || comics.length === 0) return;
    const target = comics.find((c) => c._id === focusComicId);
    if (target) jumpToComic(target);
    onFocusHandled?.();
    // jumpToComic is recreated each render; we only want to react to the id / data arriving
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusComicId, comics.length]);

  // ---------- Right-click: "Add a comic before / after" ----------
  const [addPlacement, setAddPlacement] = useState(null); // null | { anchor, side } | { era }
  const [ctxMenu, setCtxMenu] = useState(null); // { x, y, title, items }
  const closeCtxMenu = useCallback(() => setCtxMenu(null), []);

  const openAdd = (placement) => {
    setAddPlacement(placement);
    setIsModalOpen(true);
  };

  // a placed book: close, reload, then bring it into view
  const handlePlacedSaved = (saved) => {
    setIsModalOpen(false);
    Promise.resolve(loadComics()).then(() => window.setTimeout(() => jumpToComic(saved), 80));
    showToast({ message: `Added “${saved.TITLE}”.` });
  };

  const shortTitle = (t = "") => (t.length > 42 ? `${t.slice(0, 40).trimEnd()}…` : t);

  const onCollectionContextMenu = (e) => {
    // Shift + right-click still gets the browser's own menu
    if (!isOwner || activeId || e.shiftKey) return;
    if (e.target.closest("input, textarea, select, [contenteditable='true'], [role='dialog']")) return;
    const section = e.target.closest(".era-section");
    if (!section) return;

    const sorted = [...comics].filter((c) => !c.DIVIDER).sort(byOrder);
    const byId = (id) => sorted.find((c) => c._id === id);
    const idOf = (el) => el?.id?.replace(/^comic-/, "");
    const eraName = section.dataset.era || undefined;
    const eraLabel = eraName || "Uncategorized";
    const eraBooks = sorted.filter((c) => c.ERA === eraName);
    const before = (c) => ({ anchor: c, side: "before" });
    const after = (c) => ({ anchor: c, side: "after" });
    const menu = (title, items) => {
      e.preventDefault();
      setCtxMenu({ x: e.clientX, y: e.clientY, title, items });
    };

    // On a book: before or after it
    const card = e.target.closest(".sortable-item");
    if (card) {
      const comic = byId(idOf(card));
      if (!comic) return;
      const i = sorted.indexOf(comic);
      const prev = sorted[i - 1]?.ERA === comic.ERA ? sorted[i - 1] : null;
      const next = sorted[i + 1]?.ERA === comic.ERA ? sorted[i + 1] : null;
      return menu(shortTitle(comic.TITLE), [
        {
          icon: "←",
          label: "Add a comic before",
          hint: prev ? `Between “${shortTitle(prev.TITLE)}” and this` : `First in ${eraLabel}`,
          onSelect: () => openAdd(before(comic)),
        },
        {
          icon: "→",
          label: "Add a comic after",
          hint: next ? `Between this and “${shortTitle(next.TITLE)}”` : `Last in ${eraLabel}`,
          onSelect: () => openAdd(after(comic)),
        },
      ]);
    }

    // On the era's title bar: its start or its end
    if (e.target.closest(".era-drop")) {
      if (e.target.closest("button, a")) return;
      if (!eraBooks.length) {
        return menu(eraLabel, [
          { icon: "+", label: "Add a comic to this era", onSelect: () => openAdd({ era: eraName }) },
        ]);
      }
      return menu(eraLabel, [
        {
          icon: "⇤",
          label: "Add at the start",
          hint: `Before “${shortTitle(eraBooks[0].TITLE)}”`,
          onSelect: () => openAdd(before(eraBooks[0])),
        },
        {
          icon: "⇥",
          label: "Add at the end",
          hint: `After “${shortTitle(eraBooks[eraBooks.length - 1].TITLE)}”`,
          onSelect: () => openAdd(after(eraBooks[eraBooks.length - 1])),
        },
      ]);
    }

    // In the gaps of the grid: the spot between the two nearest books
    const cards = [...section.querySelectorAll(".sortable-item")];
    if (!cards.length) {
      return menu(eraLabel, [
        { icon: "+", label: "Add a comic to this era", onSelect: () => openAdd({ era: eraName }) },
      ]);
    }
    let best = null;
    for (const el of cards) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
      const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
      const d = dx * dx + dy * dy * 4; // rows matter more than columns
      if (!best || d < best.d) best = { el, r, d };
    }
    if (!best) return;
    const near = byId(idOf(best.el));
    if (!near) return;
    // full-width events split top/bottom; covers split left/right
    const side = near.EVENT
      ? e.clientY > best.r.top + best.r.height / 2 ? "after" : "before"
      : e.clientX > best.r.left + best.r.width / 2 ? "after" : "before";
    const i = sorted.indexOf(near);
    const other = side === "after" ? sorted[i + 1] : sorted[i - 1];
    const neighbour = other?.ERA === near.ERA ? other : null;
    const [a, b] = side === "after" ? [near, neighbour] : [neighbour, near];
    const hint = a && b
      ? `Between “${shortTitle(a.TITLE)}” and “${shortTitle(b.TITLE)}”`
      : a
      ? `At the end of ${eraLabel}, after “${shortTitle(a.TITLE)}”`
      : `At the start of ${eraLabel}, before “${shortTitle(b.TITLE)}”`;
    return menu(eraLabel, [
      {
        icon: "+",
        label: "Add a comic here",
        hint,
        onSelect: () => openAdd(side === "after" ? after(near) : before(near)),
      },
    ]);
  };

  const jumpToEra = ({ era, id }) => {
    expandEra(era);
    // wait a frame so an expanding era has its height before we scroll
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  return (
    <>
      <EraNav
        eras={eraNavItems}
        allCollapsed={eras.length > 0 && collapsedCount >= eras.length}
        onToggleAll={() => setAllEras(eras, collapsedCount < eras.length)}
        onJump={jumpToEra}
      />
      {/* Edit Mode Banner — sticky below navbar */}
      {isEditMode && (
        <div className="edit-mode-banner" role="status">
          <span className="edit-mode-pip" aria-hidden="true" />
          <p>Reorder mode: drag covers to change the reading order. Changes save as you go.</p>
        </div>
      )}
      <main className="comic-list-container">
        <div className="comic-list">
          <ProgressHeader
            purchasedComics={purchasedComics}
            readComics={readComics}
            totalComics={totalComics}
            totalCost={totalCost}
            totalPages={totalPages}
            averageRating={averageRating}
          />
          <UpNext
            comics={comics}
            isOwner={isOwner}
            token={token}
            onComicSaved={handleComicSaved}
            onJump={jumpToComic}
          />
          <CollectionFilter
            query={query}
            onQuery={setQuery}
            active={activeFilters}
            onActive={setActiveFilters}
            shown={shownCount}
            total={totalComics}
            characters={matchingCharacters}
            disabled={isEditMode}
          />
          {isOwner && (
            <div className={`comic-actions${isEditMode ? " is-editing" : ""}`}>
              <button
                className={`btn ${isEditMode ? "btn--yellow" : ""}`}
                onClick={() => (isEditMode ? setIsEditMode(false) : startReorder())}
                aria-pressed={isEditMode}
                type="button"
              >
                {isEditMode ? "Done reordering" : "Reorder"}
              </button>

              {savedEras && (
                <button className="btn" type="button" onClick={() => setEraDialog({ era: null })}>
                  + Add era
                </button>
              )}

              <Dialog.Root open={isModalOpen} onOpenChange={setIsModalOpen}>
                <Dialog.Trigger asChild>
                  <button className="btn btn--red" type="button" onClick={() => setAddPlacement(null)}>
                    + Add comic
                  </button>
                </Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Overlay className="DialogOverlay" />
                  <Dialog.Content className="DialogContent" aria-describedby={undefined}>
                    <div className="sheet-bar">
                      <Dialog.Title className="sheet-bar-label">New comic</Dialog.Title>
                      <div className="sheet-bar-actions">
                        <Dialog.Close asChild>
                          <button className="icon-btn" aria-label="Close" type="button">
                            ✕
                          </button>
                        </Dialog.Close>
                      </div>
                    </div>
                    <AddComic
                      key={
                        addPlacement?.anchor
                          ? `${addPlacement.anchor._id}-${addPlacement.side}`
                          : addPlacement?.era ?? "new"
                      }
                      onClose={() => setIsModalOpen(false)}
                      onComicSaved={addPlacement ? handlePlacedSaved : handleComicSaved}
                      token={token}
                      placement={addPlacement}
                    />
                  </Dialog.Content>
                </Dialog.Portal>
              </Dialog.Root>
            </div>
          )}

          <DndContext
            sensors={sensors}
            collisionDetection={collisionDetection}
            onDragStart={onDragStart}
            onDragMove={trackDropTarget}
            onDragOver={trackDropTarget}
            onDragEnd={onDragEnd}
            onDragCancel={onDragCancel}
            autoScroll={{ threshold: { x: 0, y: 0.18 }, acceleration: 14 }}
          >
            <div
              className={activeId ? "is-dragging-any" : undefined}
              onContextMenu={isOwner ? onCollectionContextMenu : undefined}
            >
            {filtering && shownEraData.length === 0 && (
              <div className="cf-empty">
                <strong>No books match</strong>
                Try fewer words or turn off a filter.
              </div>
            )}
            {shownEraData.map(({ era, num, id, comics: eraComics, ids, stats, total, saved }) => {
              const collapsed = !filtering && isCollapsed(era);
              return (
              <section id={id} key={id} className="era-section" data-era={era ?? ""}>
                <EraDropZone era={era} enabled={isEditMode} isTarget={!!dropTarget && !dropTarget.id && dropTarget.era === era} dragging={!!activeId}>
                <EraTitle
                  era={era || "Uncategorized"}
                  index={num}
                  purchasedComics={stats.purchasedComics}
                  totalComics={total ?? eraComics.length}
                  totalCost={stats.totalCost}
                  totalPages={stats.totalPages}
                  averageRating={stats.averageRating}
                  collapsed={collapsed}
                  onToggle={() => toggleEra(era)}
                  onEdit={isOwner && saved ? () => setEraDialog({ era: saved }) : null}
                  controlsId={`${id}-body`}
                />
                </EraDropZone>
                <div
                  id={`${id}-body`}
                  className={`era-body${collapsed ? " is-collapsed" : ""}`}
                  inert={collapsed ? "" : undefined}
                >
                <div className="era-body-inner">
                {eraComics.length === 0 && (
                  <p className="era-empty">
                    No books in this era yet.
                    {isOwner && " Drag books onto its title in Reorder mode, or pick it when adding a comic."}
                  </p>
                )}
                <SortableContext items={ids} strategy={noShuffle}>
                  <div className="comic-grid">
                    {eraComics.map((comic) => (
                        <SortableComic
                          key={comic._id}
                          comic={comic}
                          isEditMode={isEditMode}
                          isOwner={isOwner}
                          token={token}
                          handleComicDeleted={handleComicDeleted}
                          handleComicSaved={handleComicSaved}
                          dropSide={dropTarget?.id === comic._id ? dropTarget.side : null}
                          isSource={activeId === comic._id}
                        />
                      ))}
                  </div>
                </SortableContext>
                </div>
                </div>
              </section>
              );
            })}
            </div>

            <DragOverlay dropAnimation={null}>
              {activeComic ? (
                <div className={`drag-ghost${activeComic.EVENT ? " drag-ghost--event" : ""}`}>
                  <img src={coverSrc(activeComic.COVER_ART)} alt="" />
                  <span className="drag-ghost-title">{activeComic.TITLE}</span>
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>

          <Dialog.Root open={!!eraDialog} onOpenChange={(open) => !open && setEraDialog(null)}>
            <Dialog.Portal>
              <Dialog.Overlay className="DialogOverlay" />
              <Dialog.Content className="DialogContent DialogContent--narrow" aria-describedby={undefined}>
                <div className="sheet-bar">
                  <Dialog.Title className="sheet-bar-label">
                    {eraDialog?.era ? `Edit era · ${eraDialog.era.NAME}` : "New era"}
                  </Dialog.Title>
                  <div className="sheet-bar-actions">
                    <Dialog.Close asChild>
                      <button className="icon-btn" aria-label="Close" type="button">
                        ✕
                      </button>
                    </Dialog.Close>
                  </div>
                </div>
                {eraDialog && savedEras && (
                  <EraForm
                    key={eraDialog.era?._id || "new"}
                    era={eraDialog.era}
                    eras={savedEras}
                    comics={comics}
                    token={token}
                    onCancel={() => setEraDialog(null)}
                    onDone={({ message, era: created }) => {
                      setEraDialog(null);
                      loadComics();
                      reloadEras();
                      showToast({ message });
                      if (created) {
                        expandEra(created);
                        // let the new section render, then bring it into view
                        window.setTimeout(() => {
                          document
                            .getElementById(eraDomId(created))
                            ?.scrollIntoView({ behavior: "smooth", block: "start" });
                        }, 400);
                      }
                    }}
                  />
                )}
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          {ctxMenu && (
            <ContextMenu
              x={ctxMenu.x}
              y={ctxMenu.y}
              title={ctxMenu.title}
              items={ctxMenu.items}
              onClose={closeCtxMenu}
            />
          )}

          {toast && (
            <div className={`move-toast${toast.error ? " is-error" : ""}`} role="status" aria-live="polite">
              <span>{toast.message}</span>
              {toast.undo && (
                <button type="button" className="move-toast-undo" onClick={toast.undo}>
                  Undo
                </button>
              )}
              <button type="button" className="move-toast-close" aria-label="Dismiss" onClick={() => setToast(null)}>
                ×
              </button>
            </div>
          )}
        </div>
      </main>
    </>
  );
};

// An era header doubles as a drop target: "put it at the end of this era".
const EraDropZone = ({ era, enabled, isTarget, dragging, children }) => {
  const { setNodeRef } = useDroppable({
    id: `era-drop:${era ?? ""}`,
    data: { era },
    disabled: !enabled,
  });
  return (
    <div
      ref={setNodeRef}
      className={`era-drop${enabled && dragging ? " is-armed" : ""}${isTarget ? " is-target" : ""}`}
    >
      {children}
      {enabled && dragging && (
        <span className="era-drop-hint" aria-hidden="true">
          Drop here to move to the end of this era
        </span>
      )}
    </div>
  );
};

// The card itself only re-renders when its own comic changes. While
// dragging, dnd-kit re-renders every sortable each time the pointer crosses
// onto a new cover; without this every one of ~300 cards re-rendered too.
const CardBody = memo(({ comic, isOwner, token, onSaved, onDeleted }) =>
  comic.EVENT ? (
    <EventCard
      comic={comic}
      isOwner={isOwner}
      token={token}
      onComicSaved={onSaved}
      onComicDeleted={onDeleted}
    />
  ) : (
    <ComicCardMobile
      comic={comic}
      isOwner={isOwner}
      token={token}
      onComicSaved={onSaved}
      onComicDeleted={onDeleted}
    />
  )
);

const EDIT_STYLE = { touchAction: "manipulation", cursor: "grab" };

const SortableComic = memo(function SortableComic({
  comic,
  isEditMode,
  isOwner,
  token,
  handleComicSaved,
  handleComicDeleted,
  dropSide,
  isSource,
}) {
  const { attributes, listeners, setNodeRef } = useSortable({
    id: comic._id,
    disabled: !isEditMode,
  });

  return (
    <div
      ref={setNodeRef}
      id={comicDomId(comic._id)}
      style={isEditMode ? EDIT_STYLE : undefined}
      {...(isEditMode ? { ...attributes, ...listeners } : {})}
      className={`sortable-item${comic.EVENT ? " sortable-item--event" : ""}${
        dropSide ? ` drop-${dropSide}` : ""
      }${isSource ? " is-drag-source" : ""}`}
    >
      <CardBody
        comic={comic}
        isOwner={isOwner}
        token={token}
        onSaved={handleComicSaved}
        onDeleted={handleComicDeleted}
      />
    </div>
  );
});

export default ComicListDesktop;
