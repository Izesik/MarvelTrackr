import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStar as fullStar, faStarHalfAlt as halfStar } from '@fortawesome/free-solid-svg-icons';
import { faStar as emptyStar } from '@fortawesome/free-regular-svg-icons';

// Where cover images are served from. Override with REACT_APP_API_URL when deploying.
const API_BASE = process.env.REACT_APP_API_URL ?? 'http://localhost:5000';
const DEFAULT_COVER = '/Images/DefaultCover.webp';

export const coverSrc = (path) => `${API_BASE}${path || DEFAULT_COVER}`;

// "Pre-Ordered" -> "pre-ordered", "Not Purchased" -> "not-purchased"
export const slug = (value = '') => String(value).trim().toLowerCase().replace(/\s+/g, '-');

export const renderStars = (rating) => {
  const stars = [];
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 !== 0;

  for (let i = 1; i <= 5; i++) {
    if (i <= fullStars) {
      stars.push(<FontAwesomeIcon key={i} icon={fullStar} className="star filled" />);
    } else if (i === fullStars + 1 && hasHalfStar) {
      stars.push(<FontAwesomeIcon key={i} icon={halfStar} className="star half-filled" />);
    } else {
      stars.push(<FontAwesomeIcon key={i} icon={emptyStar} className="star" />);
    }
  }
  return stars;
};

// Small stamped label for purchase status. Renders nothing for empty / not purchased
// unless `showUnowned` is set.
export const StatusTag = ({ status, showUnowned = false, className = '' }) => {
  if (!status) return null;
  if (status === 'Not Purchased' && !showUnowned) return null;
  return <span className={`tag tag--${slug(status)} ${className}`}>{status}</span>;
};
