// Where you are in the reading order, what's next, what to buy, and your pace.

const DAY = 864e5;

const byOrder = (a, b) => (a.ORDER ?? Number.MAX_SAFE_INTEGER) - (b.ORDER ?? Number.MAX_SAFE_INTEGER);

// The order the collection shows: eras in the order they first appear, then
// books by ORDER within each era. Matches the page even if a book's ORDER
// ever drifts outside its era's stretch.
export const readingOrder = (comics) => {
  const sorted = comics.filter((c) => !c.DIVIDER).sort(byOrder);
  const eraRank = new Map();
  for (const c of sorted) if (!eraRank.has(c.ERA)) eraRank.set(c.ERA, eraRank.size);
  return sorted.sort((a, b) => eraRank.get(a.ERA) - eraRank.get(b.ERA) || byOrder(a, b));
};

const isOwned = (c) => c.PURCHASE_STATUS === "Purchased";
// bought but not here yet
export const isOnOrder = (c) => c.PURCHASE_STATUS === "Ordered" || c.PURCHASE_STATUS === "Pre-Ordered";

// The book you're on, or the first unread one when nothing is marked "reading".
export const currentBook = (ordered) =>
  ordered.find((c) => c.IsReading) || ordered.find((c) => !c.READ) || null;

// Unread books after the current one, in reading order.
export const unreadAhead = (ordered) => {
  const current = currentBook(ordered);
  if (!current) return [];
  const from = ordered.indexOf(current);
  return ordered.slice(from + 1).filter((c) => !c.READ);
};

// The first book coming up that you don't own yet, and how many reads away it is.
export const nextToBuy = (ordered, within = 12) => {
  const ahead = unreadAhead(ordered);
  // ordered / pre-ordered books are taken care of: nothing to buy there
  const idx = ahead.slice(0, within).findIndex((c) => !isOwned(c) && !isOnOrder(c));
  return idx === -1 ? null : { comic: ahead[idx], booksAway: idx + 1 };
};

// The next book coming up that's ordered or pre-ordered (on its way).
export const nextOnOrder = (ordered, within = 12) => {
  const ahead = unreadAhead(ordered);
  const idx = ahead.slice(0, within).findIndex(isOnOrder);
  return idx === -1 ? null : { comic: ahead[idx], booksAway: idx + 1 };
};

// Unowned books still to read, in order. `soon` ones are within the next `within` reads.
export const shoppingList = (ordered, within = 12) => {
  const current = currentBook(ordered);
  const ahead = unreadAhead(ordered);
  const list = [...(current && !isOwned(current) && !current.READ ? [current] : []), ...ahead];
  return list
    .map((c) => ({ comic: c, booksAway: c === current ? 0 : ahead.indexOf(c) + 1 }))
    .filter(({ comic }) => !isOwned(comic))
    .map((item) => ({ ...item, soon: item.booksAway <= within }));
};

export const readDate = (c) => {
  if (!c.READ || !c.READ_AT) return null;
  const d = new Date(c.READ_AT);
  return Number.isNaN(d.getTime()) ? null : d;
};

// Pace over the last 8 weeks (or since you started dating reads, if sooner).
export const readingStats = (ordered, now = new Date()) => {
  const dated = ordered
    .map((c) => ({ comic: c, at: readDate(c) }))
    .filter((r) => r.at)
    .sort((a, b) => b.at - a.at);
  const read = ordered.filter((c) => c.READ);
  const undated = read.length - dated.length;

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const thisMonth = dated.filter((r) => r.at >= startOfMonth);
  const thisYear = dated.filter((r) => r.at >= startOfYear);
  const pages = (rows) => rows.reduce((t, r) => t + (parseInt(r.comic.PAGES, 10) || 0), 0);

  const windowDays = 56;
  const first = dated.length ? dated[dated.length - 1].at : null;
  const spanDays = first ? Math.max(7, Math.min(windowDays, (now - first) / DAY)) : 0;
  const recent = dated.filter((r) => now - r.at <= spanDays * DAY);
  const perWeek = dated.length >= 2 && spanDays ? (recent.length / spanDays) * 7 : null;

  const remaining = ordered.filter((c) => !c.READ);
  const current = currentBook(ordered);
  const eraLeft = current ? remaining.filter((c) => c.ERA === current.ERA) : [];
  const eta = (count) =>
    perWeek && count ? new Date(now.getTime() + (count / perWeek) * 7 * DAY) : null;

  // books finished per month, last 12 months (oldest first)
  const months = Array.from({ length: 12 }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    const rows = dated.filter((r) => r.at >= start && r.at < end);
    return { start, count: rows.length, pages: pages(rows) };
  });

  return {
    total: ordered.length,
    read: read.length,
    undated,
    recent: dated.slice(0, 8),
    thisMonth: thisMonth.length,
    thisYear: thisYear.length,
    pagesThisYear: pages(thisYear),
    perWeek,
    remaining: remaining.length,
    eraName: current?.ERA || null,
    eraLeft: eraLeft.length,
    eraEta: eta(eraLeft.length),
    allEta: eta(remaining.length),
    months,
  };
};

export const formatDate = (d, opts = { month: "short", day: "numeric", year: "numeric" }) =>
  d ? d.toLocaleDateString(undefined, opts) : "";

// <input type="date"> value <-> stored date. Noon local time so it never slips a day.
export const toDateInput = (d) => {
  if (!d) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const fromDateInput = (value) => (value ? new Date(`${value}T12:00:00`).toISOString() : null);
