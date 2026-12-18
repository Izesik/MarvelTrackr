import "./EraTitle.css";
import Stars from "../Stars/Stars";

const EraTitle = ({
  era = "Untitled Era",
  index = null,
  purchasedComics = 0,
  totalComics = 0,
  totalCost = 0,
  totalPages = 0,
  averageRating = 0,
  collapsed = false,
  onToggle = null,
  controlsId,
}) => {
  const rating = parseFloat(averageRating);
  const hasRating = !Number.isNaN(rating) && rating > 0;
  const progress = totalComics ? Math.round((purchasedComics / totalComics) * 100) : 0;

  return (
    <header className={`era-title${collapsed ? " is-collapsed" : ""}`}>
      <div className="era-title-main">
        {index != null && (
          <span className="era-index" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
        <h2 className="era-name display">
          {onToggle ? (
            <button
              type="button"
              className="era-toggle"
              onClick={onToggle}
              aria-expanded={!collapsed}
              aria-controls={controlsId}
              title={collapsed ? "Show this era" : "Hide this era"}
            >
              {era}
              <svg className="era-caret" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 6l5 5 5-5" />
              </svg>
            </button>
          ) : (
            era
          )}
        </h2>
      </div>

      <dl className="era-stats">
        <div className="era-stat">
          <dt>Owned</dt>
          <dd>
            {purchasedComics}/{totalComics}
            <span className="era-meter" aria-hidden="true">
              <span style={{ width: `${progress}%` }} />
            </span>
          </dd>
        </div>
        <div className="era-stat">
          <dt>Spent</dt>
          <dd>${totalCost.toFixed(2)}</dd>
        </div>
        <div className="era-stat">
          <dt>Pages</dt>
          <dd>{totalPages.toLocaleString()}</dd>
        </div>
        <div className="era-stat">
          <dt>Rating</dt>
          <dd>
            {hasRating ? (
              <>
                {rating.toFixed(1)} <Stars rating={rating} />
              </>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>
    </header>
  );
};

export default EraTitle;
