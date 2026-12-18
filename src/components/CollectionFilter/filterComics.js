import { getKeyInfo } from "../../data/timelineInfo";

export const FILTERS = [
  { key: "unread", label: "Unread", test: (c) => !c.READ, excludes: "read" },
  { key: "read", label: "Read", test: (c) => !!c.READ, excludes: "unread" },
  { key: "unowned", label: "Not owned", test: (c) => c.PURCHASE_STATUS !== "Purchased", excludes: "owned" },
  { key: "owned", label: "Owned", test: (c) => c.PURCHASE_STATUS === "Purchased", excludes: "unowned" },
  { key: "key", label: "★ Key reads", test: (c) => !!getKeyInfo(c) },
  { key: "event", label: "Events", test: (c) => !!c.EVENT },
];

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// Every word of the search has to appear somewhere in the book:
// title, key characters, issues collected, era or year.
export const makeMatcher = (query, active) => {
  const words = norm(query).split(" ").filter(Boolean);
  const tests = FILTERS.filter((f) => active.includes(f.key)).map((f) => f.test);
  if (!words.length && !tests.length) return null;
  const cache = new WeakMap();
  const haystack = (c) => {
    if (!cache.has(c)) {
      cache.set(
        c,
        ` ${norm([c.TITLE, (c.KEY_CHARACTERS || []).join(" "), c.ISSUES, c.ERA, c.YEAR].join(" "))} `
      );
    }
    return cache.get(c);
  };
  return (c) => {
    if (!tests.every((t) => t(c))) return false;
    if (!words.length) return true;
    const h = haystack(c);
    return words.every((w) => h.includes(` ${w}`)); // words match from their start
  };
};
