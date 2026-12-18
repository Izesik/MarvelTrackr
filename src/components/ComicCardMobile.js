import React, { useState } from "react";
import "./ComicCardMobile.css";
import { coverSrc, slug } from "../utils/utils";
import ComicDetailModal from "./ComicDetailModal";

const ComicCardMobile = ({ comic, isOwner, token, onComicSaved, onComicDeleted }) => {
  const [isModalOpen, setModalOpen] = useState(false);
  const status = comic.PURCHASE_STATUS;
  const showStatus = status && status !== "Not Purchased";

  return (
    <div
      className={`comic-card ${showStatus ? `is-${slug(status)}` : "is-unowned"}${
        comic.READ ? " is-read" : ""
      }`}
    >
      <button
        type="button"
        className="comic-card-cover"
        onClick={() => setModalOpen(true)}
        aria-label={`${comic.TITLE}${showStatus ? `, ${status}` : ""}${comic.READ ? ", read" : ""}`}
        title={comic.TITLE}
      >
        <img src={coverSrc(comic.COVER_ART)} alt="" loading="lazy" draggable="false" />
        {comic.IsReading && <span className="comic-card-reading">Reading</span>}
        {comic.READ && !comic.IsReading && (
          <span className="comic-card-read" title="Read">
            ✓
          </span>
        )}
        {showStatus && <span className="comic-card-status">{status}</span>}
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
    </div>
  );
};

export default ComicCardMobile;
