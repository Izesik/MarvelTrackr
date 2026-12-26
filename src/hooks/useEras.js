import { useCallback, useEffect, useState } from "react";

// The eras, in reading order, from /api/eras: [{ _id, NAME, ORDER, SHORT, INTRO }].
// `eras` stays null if the backend has no era list (an older server that
// hasn't been restarted): callers then fall back to the eras the books name.
//
// Like useComics, the list is shared and kept between page switches, so a
// page that opens again doesn't flash its era strip while it reloads.
let cache; // undefined: never loaded; null: the server has no era list
let json = "";
let inflight = null;
const listeners = new Set();

const publish = (data) => {
  cache = data;
  json = JSON.stringify(data);
  listeners.forEach((fn) => fn(data));
};

const refreshEras = () => {
  if (!inflight) {
    inflight = fetch("/api/eras")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => (Array.isArray(data) ? data : null))
      .catch(() => null)
      .then((data) => {
        if (JSON.stringify(data) !== json || cache === undefined) publish(data);
        return cache;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
};

export default function useEras() {
  const [eras, setLocal] = useState(() => cache ?? null);

  useEffect(() => {
    listeners.add(setLocal);
    refreshEras();
    return () => listeners.delete(setLocal);
  }, []);

  const setEras = useCallback((next) => {
    publish(typeof next === "function" ? next(cache ?? null) : next);
  }, []);

  return { eras, setEras, reload: refreshEras };
}

// Era names in order: the era list first, then any era a book names that the
// list doesn't know about yet (books without an era: undefined, "Uncategorized").
export const orderedEraNames = (eras, books) => {
  const names = (eras || []).map((e) => e.NAME);
  for (const b of books) {
    if (!names.includes(b.ERA)) names.push(b.ERA);
  }
  return names;
};
