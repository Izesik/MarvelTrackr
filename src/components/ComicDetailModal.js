import React, { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Cross2Icon, Pencil1Icon, TrashIcon } from "@radix-ui/react-icons";
import "./Modal.css";
import { coverSrc, ebaySearchUrl, renderStars, slug, StatusTag } from "../utils/utils";
import AddComic from "./AddComic";
import { formatDate, fromDateInput, readDate, toDateInput } from "../utils/readingProgress";
import { characterHref } from "../utils/characterSuggest";
import ReadNote from "./ReadNote/ReadNote";

// Shared detail / edit sheet for both regular comic cards and event rows.
const ComicDetailModal = ({
  comic,
  open,
  onOpenChange,
  isOwner,
  token,
  onComicSaved,
  onComicDeleted,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [savingRead, setSavingRead] = useState(false);

  // One-click "I've read this" for the owner; saves straight away.
  const toggleRead = async () => {
    setSavingRead(true);
    try {
      const response = await fetch(`/api/comics/${comic._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ READ: !comic.READ }),
      });
      if (response.ok) onComicSaved?.(await response.json());
      else console.error("Error updating read status");
    } finally {
      setSavingRead(false);
    }
  };

  const finishedAt = readDate(comic);
  const setFinishedAt = async (value) => {
    const response = await fetch(`/api/comics/${comic._id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ READ_AT: fromDateInput(value) }),
    });
    if (response.ok) onComicSaved?.(await response.json());
  };

  const handleOpenChange = (next) => {
    if (!next) setIsEditing(false);
    onOpenChange(next);
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${comic.TITLE}"? This can't be undone.`)) return;

    const response = await fetch(`/api/comics/${comic._id}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (response.ok) {
      onComicDeleted(comic._id);
      handleOpenChange(false);
    } else {
      console.error("Error deleting comic");
    }
  };

  const hasRating = comic.RATING && comic.RATING > 0;
  const characters = Array.isArray(comic.KEY_CHARACTERS) ? comic.KEY_CHARACTERS : [];
  const issues =
    comic.ISSUES && comic.ISSUES !== "No issues information available" ? comic.ISSUES : null;
  const meta = [comic.ERA, comic.YEAR, comic.PAGES ? `${comic.PAGES} pp` : null]
    .filter(Boolean)
    .join("  ·  ");

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="DialogOverlay" />
        <Dialog.Content className="DialogContent" aria-describedby={undefined}>
          <div className="sheet-bar">
            <span className="sheet-bar-label">{isEditing ? "Editing" : meta}</span>
            <div className="sheet-bar-actions">
              {isOwner && !isEditing && (
                <button
                  className="icon-btn"
                  onClick={() => setIsEditing(true)}
                  aria-label="Edit comic"
                  type="button"
                >
                  <Pencil1Icon />
                </button>
              )}
              {isOwner && isEditing && (
                <button
                  className="icon-btn icon-btn--danger"
                  onClick={handleDelete}
                  aria-label="Delete comic"
                  type="button"
                >
                  <TrashIcon />
                </button>
              )}
              <Dialog.Close asChild>
                <button className="icon-btn" aria-label="Close" type="button">
                  <Cross2Icon />
                </button>
              </Dialog.Close>
            </div>
          </div>

          {isOwner && isEditing ? (
            <AddComic
              comic={comic}
              onClose={() => handleOpenChange(false)}
              onComicSaved={onComicSaved}
              onComicDeleted={onComicDeleted}
              token={token}
            />
          ) : (
            <div className="detail">
              <div className="detail-cover">
                <img src={coverSrc(comic.COVER_ART)} alt={`${comic.TITLE} cover art`} />
              </div>

              <div className="detail-body">
                <Dialog.Title className="detail-title display">{comic.TITLE}</Dialog.Title>

                <div className="detail-tags">
                  <StatusTag status={comic.PURCHASE_STATUS} showUnowned />
                  {comic.HARDCOVER && (
                    <span className={`tag tag--${slug(comic.HARDCOVER)}`}>{comic.HARDCOVER}</span>
                  )}
                  {comic.IsReading && <span className="tag tag--reading">Reading</span>}
                  {comic.READ && !isOwner && <span className="tag tag--read">✓ Read</span>}
                  {comic.EVENT && <span className="tag tag--event">Event</span>}
                </div>

                <div className="detail-rating">
                  {hasRating ? renderStars(comic.RATING) : <span>Not rated yet</span>}
                </div>

                {issues && <p className="detail-issues">{issues}</p>}

                {isOwner && (
                  <button
                    type="button"
                    className={`read-toggle${comic.READ ? " is-read" : ""}`}
                    onClick={toggleRead}
                    disabled={savingRead}
                    aria-pressed={!!comic.READ}
                  >
                    <span className="read-toggle-box" aria-hidden="true">
                      {comic.READ ? "✓" : ""}
                    </span>
                    {comic.READ ? "Read" : "Mark as read"}
                  </button>
                )}
                {comic.READ && isOwner && (
                  <label className="read-date">
                    <span>Finished</span>
                    <input
                      type="date"
                      className="field-input"
                      value={toDateInput(finishedAt)}
                      max={toDateInput(new Date())}
                      onChange={(e) => setFinishedAt(e.target.value)}
                    />
                  </label>
                )}
                {comic.READ && !isOwner && finishedAt && (
                  <p className="read-date-text">Finished {formatDate(finishedAt)}</p>
                )}
              </div>

              {comic.READ && (isOwner || comic.NOTE) && (
                <ReadNote comic={comic} isOwner={isOwner} token={token} onComicSaved={onComicSaved} />
              )}

              {comic.DESCRIPTION && <p className="detail-description">{comic.DESCRIPTION}</p>}

              {characters.length > 0 && (
                <div className="detail-characters">
                  <h4 className="detail-subhead">
                    Key characters <a href="#/characters">Browse all →</a>
                  </h4>
                  <ul>
                    {characters.map((name) => (
                      <li key={name}>
                        <a href={characterHref(name)}>{name}</a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="detail-buy-row">
                {comic.LINK && (
                  <a
                    href={comic.LINK}
                    className="btn btn--yellow btn--block detail-buy"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Buy on Amazon ↗
                  </a>
                )}
                <a
                  href={ebaySearchUrl(comic)}
                  className="btn btn--block detail-buy"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Buy on eBay ↗
                </a>
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default ComicDetailModal;
