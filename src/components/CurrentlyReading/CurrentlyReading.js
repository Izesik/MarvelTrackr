import "./CurrentlyReading.css";
import Stars from "../Stars/Stars";
import { coverSrc, ebaySearchUrl, slug, StatusTag } from "../../utils/utils";

// `actions` go before the usual buttons; `children` span the card's full width
// underneath (Up next lives there).
const CurrentlyReading = ({ comic, onJump, actions, children }) => {
  if (!comic) {
    return null;
  }

  const hasRating = comic.RATING != null && comic.RATING > 0;
  const meta = [
    comic.ERA,
    comic.YEAR,
    comic.PAGES ? `${Number(comic.PAGES).toLocaleString()} pp` : null,
  ].filter(Boolean);
  const issues =
    comic.ISSUES && comic.ISSUES !== "No issues information available"
      ? comic.ISSUES
      : null;

  return (
    <section className="now-reading" aria-labelledby="now-reading-title">
      <span className="now-reading-caption" id="now-reading-title">
        Now reading…
      </span>

      <div className="now-reading-cover">
        <img src={coverSrc(comic.COVER_ART)} alt={`${comic.TITLE} cover art`} />
      </div>

      <div className="now-reading-body">
        <p className="now-reading-meta">{meta.join("  ·  ")}</p>
        <h3 className="now-reading-title display">{comic.TITLE}</h3>

        <div className="now-reading-tags">
          <StatusTag status={comic.PURCHASE_STATUS} />
          {comic.HARDCOVER && (
            <span className={`tag tag--${slug(comic.HARDCOVER)}`}>{comic.HARDCOVER}</span>
          )}
          {comic.EVENT && <span className="tag tag--event">Event</span>}
        </div>

        {issues && <p className="now-reading-issues">{issues}</p>}

        <div className="now-reading-foot">
          <span className="now-reading-rating">
            {hasRating ? <Stars rating={comic.RATING} /> : "Not rated yet"}
          </span>
          <div className="now-reading-actions">
            {actions}
            {onJump && (
              <button type="button" className="btn" onClick={() => onJump(comic)}>
                Jump to it ↓
              </button>
            )}
            {comic.LINK && (
              <a
                href={comic.LINK}
                className="btn btn--yellow"
                target="_blank"
                rel="noopener noreferrer"
              >
                Buy on Amazon ↗
              </a>
            )}
            <a href={ebaySearchUrl(comic)} className="btn" target="_blank" rel="noopener noreferrer">
              Buy on eBay ↗
            </a>
          </div>
        </div>
      </div>

      {children && <div className="now-reading-extra">{children}</div>}
    </section>
  );
};

export default CurrentlyReading;
