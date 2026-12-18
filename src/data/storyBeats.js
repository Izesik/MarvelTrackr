// Narration captions on the Timeline, placed right after the named book.
// They bridge one stretch of the story to the next, like the yellow caption
// boxes in a comic. Spoiler-light: tease what's coming, never how it ends.
//
// Keys must match comic titles (case, spacing and punctuation are ignored).
// A caption set in a comic's edit form (BEAT on the comic) replaces these.

import { normalizeTitle } from "./eventSynopses";

const STORY_BEATS = {
  "Fantastic Four Vol.1": {
    label: "1961…",
    text: "A stolen rocket, four passengers, a storm of cosmic rays. Nothing will ever be the same.",
  },
  "Thanos Wars: Infinity Origin": {
    label: "Meanwhile…",
    text: "Thanos is beaten, not finished. The Mad Titan never forgets a grudge, or a gem.",
  },
  "Marvel Super Heroes Secret Wars": {
    label: "Back on Earth…",
    text: "Spider-Man comes home from Battleworld in a strange new black suit. That will matter.",
  },
  "The Infinity Crusade": {
    label: "Meanwhile…",
    text: "The cosmic trilogy closes. Down on Earth, the X-Men are about to have the worst decade of their lives.",
  },
  "X-Men: Age Of Apocalypse": {
    label: "Later…",
    text: "Reality snaps back into place. But something dark is growing in the mind of Charles Xavier.",
  },
  "Operation: Zero Tolerance": {
    label: "The '90s end…",
    text: "The heroes are battered, scattered and out of fashion. A new generation of storytellers is on the way.",
  },
  "Avengers: The Kang Dynasty": {
    label: "For now…",
    text: "Kang is beaten and the Avengers have never been stronger. Enjoy it. It is all about to come apart.",
  },
  "Avengers: Disassembled": {
    label: "The Avengers are gone.",
    text: "The team is disbanded and the mansion is rubble. So who picks up the mantle? Somewhere in a prison called the Raft, an alarm is about to go off…",
  },
  "House Of M": {
    label: "The morning after…",
    text: "Reality is restored. Mostly. Count the mutants. Then count again.",
  },
  "Annihilation": {
    label: "Out in the stars…",
    text: "The cosmos is in ruins, but a ragtag band of survivors is only getting started.",
  },
  "Civil War": {
    label: "The war is over.",
    text: "Registration is law and the heroes are split down the middle. Not everyone who fought it will be around for what comes next.",
  },
  "X-Men: Messiah Complex": {
    label: "One child. One hope.",
    text: "Cable runs into the future with mutantkind's last chance. The X-Men are on their own.",
  },
  "Secret Invasion": {
    label: "A new top cop.",
    text: "The Skrulls are beaten, and the man the public thanks for it is Norman Osborn. Welcome to the Dark Reign.",
  },
  "SIEGE": {
    label: "The sun comes up.",
    text: "Osborn's reign is over. For the first time in years the heroes get to just be heroes. This is the Heroic Age.",
  },
  "Daredevil: Shadowland": {
    label: "Hell's Kitchen…",
    text: "Matt Murdock walks away from everything. When he comes back, he is going to try something new: smiling.",
  },
  "Fear Itself": {
    label: "Meanwhile, on Utopia…",
    text: "The X-Men are cracking in two. Cyclops wants soldiers. Wolverine wants a school.",
  },
  "Avengers vs. X-Men": {
    label: "The dust settles.",
    text: "Marvel hands its biggest books to a new crew and starts fresh. Marvel NOW! begins.",
  },
  "Infinity": {
    label: "Tick, tock.",
    text: "Earth survives the invasion, but worlds keep colliding. The incursions are speeding up.",
  },
  "Spider-Verse": {
    label: "Eight months later…",
    text: "Every universe is dying, and ours is next in line. Hickman's clock is about to strike midnight.",
  },
  "Secret Wars (2015)": {
    label: "After the end…",
    text: "Everything ended. Then something new began. All-New, All-Different.",
  },
  "Civil War II": {
    label: "Meanwhile…",
    text: "Another war between friends. And somewhere, a Cosmic Cube is quietly rewriting a legend.",
  },
  "Secret Empire": {
    label: "Back to basics.",
    text: "The darkest chapter of Steve Rogers' life is closed. Marvel reaches back for its legacy.",
  },
  "Infinity Wars": {
    label: "Far beyond Midgard…",
    text: "Thor's long saga is heading for its final chapter. Ten Realms. One war.",
  },
  "The War Of The Realms": {
    label: "Meanwhile…",
    text: "Charles Xavier has a proposal for every mutant on Earth: come home.",
  },
  "HOUSE OF X / POWERS OF X": {
    label: "Krakoa is open.",
    text: "Mutants have never been this strong, or this sure of themselves. What could possibly go wrong?",
  },
  "Devils Reign": {
    label: "Look up.",
    text: "The streets are quiet for once. Overhead, something the size of a continent is waking up.",
  },
  // Vol. 5 ends with FF #28, the prologue to One World Under Doom.
  "Fantastic Four By Ryan North Vol. 5: Aliens, Ghosts And Alternate Earths (Fantastic Four (2022-2025))": {
    label: "Six months later…",
    text: "Doom saved the world from the long night and took the Sorcerer Supreme's mantle as his reward. Then Latveria's borders closed. Now he's ready to share his vision. With everyone.",
  },
};

const INDEX = Object.fromEntries(
  Object.entries(STORY_BEATS).map(([title, entry]) => [normalizeTitle(title), entry])
);

export const getStoryBeat = (title) => INDEX[normalizeTitle(title)] || null;

// The caption after a comic: your own (BEAT) if you've set one, else the built-in.
// -> { label, text, custom? } or null
export const getBeat = (comic) => {
  if (!comic) return null;
  const custom = comic.BEAT;
  if (custom && typeof custom === "object") {
    return custom.on && custom.text ? { label: custom.label || "", text: custom.text, custom: true } : null;
  }
  return getStoryBeat(comic.TITLE);
};
