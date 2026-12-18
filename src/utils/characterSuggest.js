// Suggest key characters for a comic by spotting names from the rest of the
// collection in its title / description / issues.
//
// Names in the collection look like "Spider-Man (Peter Parker)" or
// "Inhumans (Medusa, Black Bolt, Karnak)". A name is spotted if its main part
// ("Spider-Man") or any part in brackets ("Peter Parker") appears in the text,
// as a whole word, in its usual capitalisation or in ALL CAPS. Where the
// collection spells the same character several ways, the most-used spelling
// wins; where two different characters share a main part (Peter and Miles are
// both "Spider-Man"), the one whose real name is also in the text wins.

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const splitName = (full) => {
  const m = full.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
  const base = (m ? m[1] : full).trim();
  const inner = m
    ? m[2]
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  return { base, inner };
};

const groupKey = (base) =>
  base
    .toLowerCase()
    .replace(/^the\s+/, "")
    .replace(/[^a-z0-9]/g, "");

// Whole-word, case-sensitive search for the name as written and in ALL CAPS.
const findIn = (text, name) => {
  if (!name || name.length < 3) return -1;
  const variants = [...new Set([name, name.replace(/^The\s+/, ""), name.toUpperCase()])];
  let best = -1;
  for (const v of variants) {
    if (v.length < 3) continue;
    const re = new RegExp(`(^|[^A-Za-z0-9])${escapeRe(v)}(?=$|[^A-Za-z0-9])`);
    const m = re.exec(text);
    if (m && (best === -1 || m.index < best)) best = m.index;
  }
  return best;
};

// counts: Map of full character name -> how many comics use it
export const suggestCharacters = (text, counts, already = []) => {
  if (!text || !counts || counts.size === 0) return [];

  // 1. Collapse spellings of the same character into one identity:
  //    "Captain America (Steve Rogers)" and "Steve Rogers (Captain America)"
  //    are the same person. Team-style names ("Inhumans (Medusa, ...)") only
  //    match on their main part.
  const identities = new Map();
  for (const [name, count] of counts) {
    const { base, inner } = splitName(name);
    const aliases = inner.length === 1 ? [base, inner[0]] : [base];
    const key = aliases.map(groupKey).filter(Boolean).sort().join("|");
    if (!key) continue;
    const id = identities.get(key) || { aliases, names: new Map(), total: 0 };
    id.names.set(name, count);
    id.total += count;
    identities.set(key, id);
  }

  const takenAliases = new Set(
    already.flatMap((n) => {
      const { base, inner } = splitName(n);
      return [base, ...(inner.length === 1 ? inner : [])].map(groupKey);
    })
  );

  // 2. Find which aliases of each identity appear in the text.
  const hits = [];
  for (const [key, id] of identities) {
    if (id.aliases.some((a) => takenAliases.has(groupKey(a)))) continue;
    const found = id.aliases
      .map((a) => ({ alias: groupKey(a), pos: findIn(text, a) }))
      .filter((f) => f.pos !== -1);
    if (!found.length) continue;
    hits.push({
      key,
      id,
      found,
      complete: found.length === id.aliases.length, // every part of the name is in the text
      pos: Math.min(...found.map((f) => f.pos)),
    });
  }

  // 3. When several characters share a name that appears ("Spider-Man" for
  //    Peter and Miles), keep the ones fully named in the text; if none is,
  //    keep the one the collection uses most.
  const keep = new Set();
  const byAlias = new Map();
  for (const h of hits) {
    for (const f of h.found) {
      if (!byAlias.has(f.alias)) byAlias.set(f.alias, []);
      byAlias.get(f.alias).push(h);
    }
  }
  for (const group of byAlias.values()) {
    // "Spider-Man" + "Miles Morales" both in the text -> Spider-Man (Miles Morales)
    const fullyNamed = group.filter((h) => h.complete && h.id.aliases.length > 1);
    if (fullyNamed.length) fullyNamed.forEach((h) => keep.add(h.key));
    // otherwise the version of that name the collection uses most
    else keep.add(group.reduce((a, b) => (b.id.total > a.id.total ? b : a)).key);
  }
  // Drop anything that lost in some group to a fully named character
  // (bare "Miles Morales" once "Spider-Man (Miles Morales)" is in).
  for (const group of byAlias.values()) {
    if (group.some((h) => h.complete && h.id.aliases.length > 1)) {
      group
        .filter((h) => !(h.complete && h.id.aliases.length > 1))
        .forEach((h) => keep.delete(h.key));
    }
  }

  return hits
    .filter((h) => keep.has(h.key))
    .sort((a, b) => a.pos - b.pos)
    .map((h) => [...h.id.names].sort((a, b) => b[1] - a[1])[0][0]);
};

export const countCharacters = (comics) => {
  const counts = new Map();
  for (const comic of comics) {
    for (const name of comic.KEY_CHARACTERS || []) {
      const n = String(name).trim();
      if (n) counts.set(n, (counts.get(n) || 0) + 1);
    }
  }
  return counts;
};

// ---------- Character pages ----------

// One key per character, however it's spelled: "Captain America (Steve Rogers)"
// and "Steve Rogers (Captain America)" share a key. Team-style names
// ("Inhumans (Medusa, Black Bolt)") key on their main part.
export const characterKey = (name) => {
  const { base, inner } = splitName(String(name));
  const aliases = inner.length === 1 ? [base, inner[0]] : [base];
  return aliases.map(groupKey).filter(Boolean).sort().join("|");
};

// Every character in the collection: { key, name (most-used spelling),
// spellings, comics } with comics in reading order.
export const characterIndex = (comics) => {
  const ordered = comics
    .filter((c) => !c.DIVIDER)
    .sort((a, b) => (a.ORDER ?? 0) - (b.ORDER ?? 0));
  const byKey = new Map();
  for (const comic of ordered) {
    const seen = new Set();
    for (const raw of comic.KEY_CHARACTERS || []) {
      const name = String(raw).trim();
      const key = name && characterKey(name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const entry = byKey.get(key) || { key, spellings: new Map(), comics: [] };
      entry.spellings.set(name, (entry.spellings.get(name) || 0) + 1);
      entry.comics.push(comic);
      byKey.set(key, entry);
    }
  }
  return [...byKey.values()]
    .map((e) => ({
      ...e,
      name: [...e.spellings].sort((a, b) => b[1] - a[1])[0][0],
      spellings: [...e.spellings.keys()],
    }))
    .sort((a, b) => b.comics.length - a.comics.length || a.name.localeCompare(b.name));
};

// Characters who share the most books with this one.
export const costars = (entry, index, limit = 8) =>
  index
    .filter((other) => other.key !== entry.key)
    .map((other) => ({
      ...other,
      shared: other.comics.filter((c) => entry.comics.includes(c)).length,
    }))
    .filter((o) => o.shared > 0)
    .sort((a, b) => b.shared - a.shared || b.comics.length - a.comics.length)
    .slice(0, limit);

export const characterHref = (name) => `#/character/${encodeURIComponent(name)}`;
