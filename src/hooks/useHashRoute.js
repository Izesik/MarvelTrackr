import { useCallback, useEffect, useState } from "react";

// Tiny hash router. Routes:
//   #/            -> { page: "collection" }
//   #/timeline    -> { page: "timeline" }
//   #/reading     -> { page: "reading" }   (reading log + shopping list)
//   #/characters  -> { page: "characters" }  (every key character)
//   #/character/<name> -> { page: "characters", character: "<name>" }
//   #/comic/<id>  -> { page: "collection", comicId: "<id>" }  (jump to a comic)
const parse = (hash) => {
  const path = hash.replace(/^#\/?/, "");
  const [first, second] = path.split("/");
  if (first === "timeline") return { page: "timeline" };
  if (first === "reading") return { page: "reading" };
  if (first === "characters") return { page: "characters" };
  if (first === "character" && second) {
    return { page: "characters", character: decodeURIComponent(second) };
  }
  if (first === "comic" && second) return { page: "collection", comicId: decodeURIComponent(second) };
  return { page: "collection" };
};

export default function useHashRoute() {
  const [route, setRoute] = useState(() => parse(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const navigate = useCallback((hash, { replace = false } = {}) => {
    if (replace) {
      window.history.replaceState(null, "", hash);
      setRoute(parse(hash));
    } else {
      window.location.hash = hash;
    }
  }, []);

  return { ...route, navigate };
}
