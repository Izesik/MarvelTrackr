import { useMemo, useState } from "react";
import "./ReadingLog.css";
import { coverSrc, ebaySearchUrl } from "../../utils/utils";
import { formatDate, isOnOrder, readingOrder, readingStats, shoppingList } from "../../utils/readingProgress";
import useComics from "../../hooks/useComics";

const monthLabel = (d) => d.toLocaleDateString(undefined, { month: "short" });

const MonthChart = ({ months }) => {
  const max = Math.max(1, ...months.map((m) => m.count));
  const [hover, setHover] = useState(null);
  return (
    <figure className="rl-chart">
      <figcaption className="rl-chart-title display">Books finished per month</figcaption>
      <div className="rl-chart-plot" onMouseLeave={() => setHover(null)}>
        <div className="rl-chart-grid" aria-hidden="true">
          <span data-v={max} />
          <span data-v={Math.round(max / 2)} />
          <span data-v={0} />
        </div>
        <div className="rl-chart-bars" aria-hidden="true">
          {months.map((m, i) => (
            <div
              key={i}
              className={`rl-bar-slot${hover === i ? " is-hover" : ""}`}
              onMouseEnter={() => setHover(i)}
            >
              {m.count > 0 && <span className="rl-bar" style={{ height: `${(m.count / max) * 100}%` }} />}
              {hover === i && (
                <span className="rl-tip">
                  <strong>
                    {m.start.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                  </strong>
                  {m.count} book{m.count === 1 ? "" : "s"}
                  {m.pages ? ` · ${m.pages.toLocaleString()} pages` : ""}
                </span>
              )}
            </div>
          ))}
        </div>
        <div className="rl-chart-axis" aria-hidden="true">
          {months.map((m, i) => (
            <span key={i}>{monthLabel(m.start)}</span>
          ))}
        </div>
      </div>
      <table className="sr-only">
        <caption>Books finished per month</caption>
        <thead>
          <tr>
            <th>Month</th>
            <th>Books</th>
            <th>Pages</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m, i) => (
            <tr key={i}>
              <td>{m.start.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</td>
              <td>{m.count}</td>
              <td>{m.pages}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
};

const ReadingLog = ({ onFindInCollection }) => {
  // shared with the other pages, so coming back here doesn't start from empty
  const { comics: list, loaded, error } = useComics();
  const comics = loaded ? list : null;

  const ordered = useMemo(() => readingOrder(comics || []), [comics]);
  const stats = useMemo(() => readingStats(ordered), [ordered]);
  const shop = useMemo(() => shoppingList(ordered), [ordered]);

  if (error) return <main className="rl"><p className="rl-empty">Couldn't load the collection. Is the server running?</p></main>;
  if (!comics) return <main className="rl"><p className="rl-empty">Loading…</p></main>;

  const pct = stats.total ? Math.round((stats.read / stats.total) * 100) : 0;
  const soon = shop.filter((s) => s.soon);
  const later = shop.filter((s) => !s.soon);
  const onOrder = shop.filter((s) => isOnOrder(s.comic)).length;
  const toBuy = shop.length - onOrder;

  return (
    <main className="rl">
      <header className="rl-intro">
        <p className="rl-kicker">The reading log</p>
        <h1 className="rl-title display">
          {stats.read} <span>of {stats.total} read</span>
        </h1>
        <div className="rl-progress" role="img" aria-label={`${pct}% of the reading order finished`}>
          <span style={{ width: `${pct}%` }} />
          <em>{pct}%</em>
        </div>
        <a className="rl-link" href="#/characters">Browse by character →</a>
      </header>

      <dl className="rl-stats" aria-label="Pace">
        <div>
          <dt>This month</dt>
          <dd>{stats.thisMonth}</dd>
        </div>
        <div>
          <dt>This year</dt>
          <dd>
            {stats.thisYear}
            <small>{stats.pagesThisYear.toLocaleString()} pages</small>
          </dd>
        </div>
        <div>
          <dt>Pace</dt>
          <dd>
            {stats.perWeek != null ? stats.perWeek.toFixed(1) : "—"}
            <small>{stats.perWeek != null ? "books a week" : "finish 2 books to see it"}</small>
          </dd>
        </div>
        <div>
          <dt>{stats.eraName ? `Finish ${stats.eraName}` : "Finish this era"}</dt>
          <dd className="rl-eta">
            {stats.eraEta ? formatDate(stats.eraEta, { month: "short", year: "numeric" }) : "—"}
            <small>{stats.eraLeft} book{stats.eraLeft === 1 ? "" : "s"} left</small>
          </dd>
        </div>
        <div>
          <dt>Finish everything</dt>
          <dd className="rl-eta">
            {stats.allEta ? formatDate(stats.allEta, { month: "short", year: "numeric" }) : "—"}
            <small>{stats.remaining} books left</small>
          </dd>
        </div>
      </dl>

      <div className="rl-columns">
        <div className="rl-col">
          <MonthChart months={stats.months} />

          <section className="rl-card">
            <h2 className="rl-h2 display">Recently finished</h2>
            {stats.recent.length ? (
              <ol className="rl-recent">
                {stats.recent.map(({ comic, at }) => (
                  <li key={comic._id}>
                    <img src={coverSrc(comic.COVER_ART)} alt="" loading="lazy" />
                    <span className="rl-recent-text">
                      <button type="button" onClick={() => onFindInCollection?.(comic)}>
                        {comic.TITLE}
                      </button>
                      {comic.NOTE && <q>{comic.NOTE}</q>}
                    </span>
                    <time dateTime={at.toISOString()}>{formatDate(at, { month: "short", day: "numeric" })}</time>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="rl-empty">Nothing dated yet. Books you mark read from now on show up here.</p>
            )}
            {stats.undated > 0 && (
              <p className="rl-note">
                {stats.undated} book{stats.undated === 1 ? " was" : "s were"} read before dates were tracked.
                Open one and set its finish date to count it here.
              </p>
            )}
          </section>
        </div>

        <section className="rl-card rl-shop" aria-labelledby="rl-shop-title">
          <h2 id="rl-shop-title" className="rl-h2 display">
            Shopping list{" "}
            <span>
              {toBuy} to buy{onOrder > 0 && ` · ${onOrder} on order`}
            </span>
          </h2>
          {shop.length === 0 ? (
            <p className="rl-empty">You own everything left to read.</p>
          ) : (
            <>
              {soon.length > 0 && <h3 className="rl-h3">Coming up soon</h3>}
              <ShopList items={soon} onFind={onFindInCollection} />
              {later.length > 0 && <h3 className="rl-h3">Later</h3>}
              <ShopList items={later} onFind={onFindInCollection} />
            </>
          )}
        </section>
      </div>
    </main>
  );
};

const ShopList = ({ items, onFind }) =>
  items.length ? (
    <ol className="rl-shop-list">
      {items.map(({ comic, booksAway }) => (
        <li key={comic._id}>
          <img src={coverSrc(comic.COVER_ART)} alt="" loading="lazy" />
          <div className="rl-shop-text">
            <button type="button" onClick={() => onFind?.(comic)}>
              {comic.TITLE}
            </button>
            <span>
              {booksAway === 0 ? "Reading now" : booksAway === 1 ? "Next up" : `${booksAway} books away`}
              {comic.ERA ? ` · ${comic.ERA}` : ""}
            </span>
          </div>
          {isOnOrder(comic) ? (
            // already bought, just not here yet: no buy buttons
            <span className={`tag rl-shop-status tag--${comic.PURCHASE_STATUS === "Pre-Ordered" ? "pre-ordered" : "ordered"}`}>
              {comic.PURCHASE_STATUS === "Pre-Ordered" ? "Pre-ordered" : "Ordered"}
            </span>
          ) : (
            <>
              {comic.LINK && (
                <a className="btn rl-shop-buy" href={comic.LINK} target="_blank" rel="noopener noreferrer">
                  Amazon ↗
                </a>
              )}
              <a className="btn rl-shop-buy" href={ebaySearchUrl(comic)} target="_blank" rel="noopener noreferrer">
                eBay ↗
              </a>
            </>
          )}
        </li>
      ))}
    </ol>
  ) : null;

export default ReadingLog;
