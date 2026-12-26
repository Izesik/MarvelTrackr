import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faStar as fullStar, faStarHalfAlt as halfStar } from '@fortawesome/free-solid-svg-icons';
import { faStar as emptyStar } from '@fortawesome/free-regular-svg-icons';

// Live covers are full URLs (Vercel Blob). Ones saved during local development
// are paths on the local backend.
const API_BASE =
  process.env.REACT_APP_API_URL ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : '');
const DEFAULT_COVER = '/Images/DefaultCover.webp';

export const coverSrc = (path) => {
  if (!path) return DEFAULT_COVER;
  return /^https?:\/\//i.test(path) ? path : `${API_BASE}${path}`;
};

// An eBay search for a book: its title tidied up for search ("(Vol.4)" ->
// "Vol 4", series/banner notes like "(DARK REIGN)" or "(Fantastic Four
// (2022-2025))" dropped), plus "hardcover" when that's the edition wanted.
export const ebaySearchUrl = (comic) => {
  let title = String(comic?.TITLE || '')
    .replace(/\(\s*Vol\.?\s*(\d+)\s*\)/gi, ' Vol $1')
    .replace(/\([^()]*\([^()]*\)[^()]*\)/g, ' ') // nested "(Series (2022-2025))"
    .replace(/\[[^\]]*\]/g, ' ') // "[Marvel Premier Collection]"
    .replace(/\([^()\d]*\)/g, ' ') // "(DARK REIGN)", no year in it
    .replace(/\bVol\.\s*/gi, 'Vol ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!/marvel/i.test(title)) title += ' marvel';
  if (comic?.HARDCOVER === 'Hardcover' && !/omnibus|hardcover/i.test(title)) title += ' hardcover';
  return `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(title)}`;
};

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
