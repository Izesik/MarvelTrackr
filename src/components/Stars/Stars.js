import "./Stars.css";
// Small inline-SVG star row used in the overview and era headers.
// Half stars are drawn with a clip rather than a gradient, so many instances
// on the page never collide on SVG ids.
const STAR_PATH =
  "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z";

const Stars = ({ rating = 0, className = "" }) => {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;

  return (
    <span className={`stars ${className}`} aria-label={`${rating} out of 5`} role="img">
      {Array.from({ length: 5 }, (_, i) => {
        const state = i < full ? "filled" : i === full && half ? "half-filled" : "empty";
        return (
          <span key={i} className={`stars-item ${state}`} aria-hidden="true">
            <svg viewBox="0 0 24 24" className="stars-bg">
              <path d={STAR_PATH} />
            </svg>
            <svg viewBox="0 0 24 24" className="stars-fg">
              <path d={STAR_PATH} />
            </svg>
          </span>
        );
      })}
    </span>
  );
};

export default Stars;
