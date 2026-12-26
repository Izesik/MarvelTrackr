// Painted art floating beside big events on the Timeline track.
//
//   src:    image under MCT/public, wide (about 3:1). Best as a cut-out with a
//           transparent background, so it floats beside the event.
//   anchor: how far across the image (0-1) the event cover's left edge
//           falls; everything right of it tucks under the cover. Default 0.65.
//   side:   "right" to float it to the right of the cover instead (mirrored):
//           then anchor is the point that falls at the cover's right edge,
//           and everything left of it tucks under the cover.
//   center: true to centre the painting behind the cover instead, so it
//           spreads out to both sides of the event (anchor is ignored)
//   lift:   raise it by this many cover-heights, e.g. 0.45 to clear a
//           caption box sitting on the line next to the event
//   framed: true to show it as a small tilted print in a frame instead
//
// Keys must match comic titles (case, spacing and punctuation are ignored).

import { normalizeTitle } from "./eventSynopses";

const EVENT_ART = {
  // Framed alternative: { src: "/art/secret-wars.webp", framed: true }
  "Secret Wars (2015)": { src: "/art/secret-wars-cutout.webp" },
  // the gem streams flow into the cover and end behind it
  "The Infinity Gauntlet": { src: "/art/infinity-gauntlet-cutout.webp", anchor: 0.84 },
  // the trilogy's other bookend: light pours out of the cover to the right
  "The Infinity Crusade": { src: "/art/infinity-crusade-cutout.webp", side: "right", anchor: 0.16 },
  // the burst sits behind the cover, one shield half on each side
  "Civil War": { src: "/art/civil-war-cutout.webp", center: true },
  // the warships fly out of the cover, engines hidden behind it
  "Avengers: The Kang Dynasty": { src: "/art/kang-dynasty-cutout.webp", anchor: 0.82 },
  // reality swirls out of the helmet and into the cover
  "House Of M": { src: "/art/house-of-m-cutout.webp", anchor: 0.84 },
  // Asgard falls; the trail of broken bridge ends behind the cover
  "SIEGE": { src: "/art/siege-cutout.webp", anchor: 0.84 },
  // the firebird rises behind the cover, a wing on each side
  "Avengers vs. X-Men": { src: "/art/avx-cutout.webp", center: true },
  // the island and two portals float free; the last vine runs behind the cover.
  // Lifted clear of the "Meanwhile... come home" caption just before it
  "HOUSE OF X / POWERS OF X": { src: "/art/house-of-x-cutout.webp", anchor: 0.84, lift: 0.45 },
  // echoes Secret Wars: the chained Earth is half tucked under the cover;
  // lifted clear of the "Six months later..." caption just before it
  "One World Under Doom": { src: "/art/one-world-under-doom-cutout.webp", lift: 0.45 },
};

const INDEX = Object.fromEntries(
  Object.entries(EVENT_ART).map(([title, art]) => [
    normalizeTitle(title),
    { ...art, src: `${process.env.PUBLIC_URL || ""}${art.src}` },
  ])
);

export const getEventArt = (title) => INDEX[normalizeTitle(title)] || null;
