import React, { useState } from "react";
import "./EventCard.css";
import { coverSrc, StatusTag } from "../utils/utils";
import ComicDetailModal from "./ComicDetailModal";

// Full-width row that marks a crossover event in the reading order.
const EventCard = ({ comic, isOwner, token, onComicSaved, onComicDeleted }) => {
  const [isModalOpen, setModalOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={`event-card ${comic.PURCHASE_STATUS === "Purchased" ? "is-owned" : ""}`}
        onClick={() => setModalOpen(true)}
      >
        <span className="event-card-flag" aria-hidden="true">
          Event
        </span>
        <img
          className="event-card-cover"
          src={coverSrc(comic.COVER_ART)}
          alt=""
          loading="lazy"
          draggable="false"
        />
        <span className="event-card-text">
          <span className="event-card-title display">{comic.TITLE}</span>
          {comic.YEAR && <span className="event-card-year">{comic.YEAR}</span>}
        </span>
        <span className="event-card-tags">
          {comic.IsReading && <span className="tag tag--reading">Reading</span>}
          {comic.READ && <span className="tag tag--read">✓ Read</span>}
          <StatusTag status={comic.PURCHASE_STATUS} showUnowned />
        </span>
      </button>

      <ComicDetailModal
        comic={comic}
        open={isModalOpen}
        onOpenChange={setModalOpen}
        isOwner={isOwner}
        token={token}
        onComicSaved={onComicSaved}
        onComicDeleted={onComicDeleted}
      />
    </>
  );
};

export default EventCard;
