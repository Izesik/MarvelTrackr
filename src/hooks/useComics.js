import { useCallback, useEffect, useState } from "react";

// One copy of the collection, shared by every page and kept between page
// switches. A page shows what's already loaded straight away, then quietly
// refreshes from the server; it only re-renders if something changed. So
// going Collection -> Timeline -> Log no longer starts each page from empty
// (progress bars refilling, the era strip flickering).
//
// Changes made on one page (saving, reordering) go through setComics and
// every page sees them.

let cache = null; // the last list we have, or null before the first load
let json = ""; // cache as JSON, to skip re-renders when a refresh changes nothing
let inflight = null;
let lastError = false;
const listeners = new Set();

const publish = (data) => {
  cache = data;
  json = JSON.stringify(data);
  lastError = false;
  listeners.forEach((fn) => fn(data));
};

// Fetch the latest list. Page opens share one request; `force` (a reload
// after saving) always asks again, and an older answer arriving late never
// overwrites a newer one.
let seq = 0;
export const refreshComics = (force = false) => {
  if (inflight && !force) return inflight;
  const mine = ++seq;
  const request = fetch("/api/comics")
    .then((r) => r.json())
    .then((data) => {
      if (!Array.isArray(data)) throw new Error("Unexpected response");
      if (mine === seq && JSON.stringify(data) !== json) publish(data);
      return cache;
    })
    .catch((err) => {
      console.error("Error fetching comics:", err);
      if (mine === seq) {
        lastError = true;
        listeners.forEach((fn) => fn(cache));
      }
      return cache;
    })
    .finally(() => {
      if (inflight === request) inflight = null;
    });
  inflight = request;
  return request;
};

// -> { comics, setComics, loaded, error, reload }
//   comics:  the list ([] until the first load)
//   loaded:  true once there's data (or the first load failed)
//   error:   the last load failed and there's nothing to show
export default function useComics() {
  const [comics, setLocal] = useState(() => cache ?? []);
  const [status, setStatus] = useState(() => ({ loaded: cache !== null, error: false }));

  useEffect(() => {
    const onChange = (data) => {
      setLocal(data ?? []);
      setStatus({ loaded: true, error: lastError && data === null });
    };
    listeners.add(onChange);
    refreshComics();
    return () => listeners.delete(onChange);
  }, []);

  // Same shape as a useState setter: a list, or a function of the current one.
  const setComics = useCallback((next) => {
    seq++; // a refresh already on its way predates this change: ignore it
    publish(typeof next === "function" ? next(cache ?? []) : next);
  }, []);

  const reload = useCallback(() => refreshComics(true), []);

  return { comics, setComics, loaded: status.loaded, error: status.error, reload };
}
