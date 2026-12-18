import { useEffect, useMemo, useState } from "react";
import "./Characters.css";
import { coverSrc } from "../../utils/utils";
import { characterHref, characterIndex, characterKey, costars } from "../../utils/characterSuggest";
import { getKeyInfo } from "../../data/timelineInfo";

// #/characters        -> every key character, searchable
// #/character/<name>  -> one character's books in reading order
const Characters = ({ name, onFindInCollection }) => {
  const [comics, setComics] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/comics")
      .then((r) => r.json())
      .then(setComics)
      .catch(() => setError(true));
  }, []);

  const index = useMemo(() => (comics ? characterIndex(comics) : []), [comics]);

  if (error) return <main className="ch"><p className="ch-empty">Couldn't load the collection. Is the server running?</p></main>;
  if (!comics) return <main className="ch"><p className="ch-empty">Loading…</p></main>;

  if (name) {
    const entry = index.find((e) => e.key === characterKey(name));
    return entry ? (
      <CharacterPage entry={entry} index={index} onFind={onFindInCollection} />
    ) : (
      <main className="ch">
        <a className="ch-back" href="#/characters">← All characters</a>
        <p className="ch-empty">No books list “{name}” as a key character yet.</p>
      </main>
    );
  }
  return <CharacterIndex index={index} />;
};

const CharacterIndex = ({ index }) => {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = q ? index.filter((e) => e.spellings.some((s) => s.toLowerCase().includes(q))) : index;

  return (
    <main className="ch">
      <header className="ch-intro">
        <p className="ch-kicker">Who's who</p>
        <h1 className="ch-title display">Characters</h1>
        <p className="ch-lede">
          Everyone listed as a key character in your collection, most-featured first. Pick one to see
          their books in reading order.
        </p>
        <input
          type="search"
          className="field-input ch-search"
          placeholder={`Search ${index.length} characters…`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      </header>
      {shown.length ? (
        <ul className="ch-index">
          {shown.map((e) => (
            <li key={e.key}>
              <a href={characterHref(e.name)}>
                <span>{e.name}</span>
                <em>{e.comics.length}</em>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ch-empty">Nobody matches “{query}”.</p>
      )}
    </main>
  );
};

const CharacterPage = ({ entry, index, onFind }) => {
  const books = entry.comics;
  const read = books.filter((c) => c.READ).length;
  const owned = books.filter((c) => c.PURCHASE_STATUS === "Purchased").length;
  const years = books.map((c) => parseInt(c.YEAR, 10)).filter(Boolean);
  const span = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "—";
  const next = books.find((c) => !c.READ);
  const pals = costars(entry, index);
  const otherSpellings = entry.spellings.filter((s) => s !== entry.name);

  // group by era, keeping reading order
  const eras = [];
  for (const c of books) {
    const era = c.ERA || "Uncategorized";
    if (eras[eras.length - 1]?.era !== era) eras.push({ era, books: [] });
    eras[eras.length - 1].books.push(c);
  }

  return (
    <main className="ch">
      <a className="ch-back" href="#/characters">← All characters</a>
      <header className="ch-intro">
        <p className="ch-kicker">Key character</p>
        <h1 className="ch-title display">{entry.name}</h1>
        {otherSpellings.length > 0 && (
          <p className="ch-aka">Also listed as {otherSpellings.join(" · ")}</p>
        )}
        <dl className="ch-stats">
          <div>
            <dt>Books</dt>
            <dd>{books.length}</dd>
          </div>
          <div>
            <dt>Read</dt>
            <dd>
              {read}
              <small>/{books.length}</small>
            </dd>
          </div>
          <div>
            <dt>Owned</dt>
            <dd>
              {owned}
              <small>/{books.length}</small>
            </dd>
          </div>
          <div>
            <dt>Spanning</dt>
            <dd className="ch-span">{span}</dd>
          </div>
        </dl>
      </header>

      {next && (
        <button type="button" className="ch-next" onClick={() => onFind?.(next)}>
          <img src={coverSrc(next.COVER_ART)} alt="" />
          <span className="ch-next-text">
            <span className="ch-next-label">{read ? "Your next with them" : "Start here"}</span>
            <span className="ch-next-title display">{next.TITLE}</span>
            <span className="ch-next-meta">
              {[next.ERA, next.YEAR].filter(Boolean).join(" · ")}
              {next.PURCHASE_STATUS !== "Purchased" && " · not owned yet"}
            </span>
          </span>
          <span className="ch-next-go" aria-hidden="true">→</span>
        </button>
      )}

      <section aria-label="Books in reading order">
        {eras.map(({ era, books: list }, i) => (
          <div key={`${era}-${i}`} className="ch-era">
            <h2 className="ch-era-name">
              {era} <span>{list.length}</span>
            </h2>
            <ol className="ch-books">
              {list.map((c) => {
                const key = getKeyInfo(c);
                const isOwned = c.PURCHASE_STATUS === "Purchased";
                return (
                  <li key={c._id}>
                    <button
                      type="button"
                      className={`ch-book${c.READ ? " is-read" : ""}${isOwned ? "" : " is-unowned"}`}
                      onClick={() => onFind?.(c)}
                      title={c.TITLE}
                    >
                      <span className="ch-book-cover">
                        <img src={coverSrc(c.COVER_ART)} alt="" loading="lazy" />
                        {c.READ && <span className="ch-book-read" aria-label="Read">✓</span>}
                        {(c.EVENT || key) && (
                          <span className={`ch-book-flag${c.EVENT ? " is-event" : ""}`}>
                            {c.EVENT ? "Event" : "★ Key"}
                          </span>
                        )}
                      </span>
                      <span className="ch-book-title">{c.TITLE}</span>
                      <span className="ch-book-meta">
                        {c.YEAR}
                        {!isOwned && " · not owned"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </section>

      {pals.length > 0 && (
        <section className="ch-pals">
          <h2 className="ch-h2 display">Often alongside</h2>
          <ul>
            {pals.map((p) => (
              <li key={p.key}>
                <a href={characterHref(p.name)}>
                  {p.name} <em>{p.shared}</em>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
};

export default Characters;
