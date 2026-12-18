import "./ProgressHeader.css";
import Stars from "../Stars/Stars";

const toNum = (val, isInt = false) => {
  const num = isInt ? parseInt(val, 10) : parseFloat(val);
  return Number.isNaN(num) ? 0 : num;
};

const ProgressHeader = ({
  purchasedComics = 0,
  readComics = 0,
  totalComics = 0,
  totalCost = 0,
  totalPages = 0,
  averageRating = 0,
  title = "The Collection",
}) => {
  const purchased = toNum(purchasedComics, true);
  const read = toNum(readComics, true);
  const total = Math.max(toNum(totalComics, true), 1);
  const cost = toNum(totalCost);
  const pages = toNum(totalPages, true);
  const rating = Math.max(0, Math.min(5, toNum(averageRating)));
  const progress = Math.round((purchased / total) * 100);

  return (
    <section className="overview" aria-labelledby="overview-title">
      <div className="overview-head">
        <h2 id="overview-title" className="overview-title display">
          {title}
        </h2>
        <p className="overview-count">
          <strong>{purchased}</strong> of {total} on the shelf
        </p>
      </div>

      <div
        className="overview-bar"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Collection progress"
      >
        <div className="overview-bar-fill" style={{ width: `${progress}%` }} />
        <span className="overview-bar-pct">{progress}%</span>
      </div>

      <dl className="overview-stats">
        <div className="overview-stat">
          <dt>Owned</dt>
          <dd>
            {purchased}
            <span className="overview-stat-sub">/{total}</span>
          </dd>
        </div>
        <div className="overview-stat">
          <dt>Read</dt>
          <dd>
            {read}
            <span className="overview-stat-sub">/{total}</span>
          </dd>
        </div>
        <div className="overview-stat">
          <dt>Spent</dt>
          <dd>
            ${cost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </dd>
        </div>
        <div className="overview-stat">
          <dt>Pages</dt>
          <dd>{pages.toLocaleString()}</dd>
        </div>
        <div className="overview-stat">
          <dt>Avg. rating</dt>
          <dd className="overview-rating">
            {rating > 0 ? (
              <>
                {rating.toFixed(1)}
                <Stars rating={rating} />
              </>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
};

export default ProgressHeader;
