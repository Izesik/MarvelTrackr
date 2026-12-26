// A short opener for each era on the Timeline: the mood and the setup,
// never the endings.
//
//   short: one line for the Track view (about 12 words)
//   intro: a sentence or two for the List view
//
// Keys must match ERA names (case, spacing and punctuation are ignored).
// These are defaults: an intro written in the app (Edit era) wins.

import { normalizeTitle } from "./eventSynopses";

const ERA_INTROS = {
  "The Silver Age": {
    short: "Lee, Kirby and Ditko build a universe from scratch.",
    intro:
      "Lee, Kirby and Ditko invent a universe in real time: a family of explorers, a kid with spider powers, a planet-eater and a Mad Titan. Everything that follows grows from these pages.",
  },
  "The Dark Age": {
    short: "Grim antiheroes, giant guns, foil covers and cosmic gauntlets.",
    intro:
      "Comics grow up and go grim. Frank Miller breaks Daredevil, Thanos snaps his fingers, and the X-Men become the biggest thing in the business, right up until the speculator bubble bursts and Marvel nearly goes under.",
  },
  "The Modern Age": {
    short: "Marvel rebuilds, one great run at a time.",
    intro:
      "Out of bankruptcy and back to basics. Busiek and Pérez make the Avengers feel mythic again, Bendis and Maleev give Daredevil the crime-noir run of his life, and a new generation of writers starts quietly laying track.",
  },
  "Crisis and Rebirth": {
    short: "Everything breaks. Everything gets rebuilt. Then the heroes go to war.",
    intro:
      "The old order falls in a single bad day, and Marvel spends the next few years tearing up everything it knows. New Avengers, new cosmic wars, far fewer mutants, and a question that splits every hero in two: whose side are you on?",
  },
  "Age Of Conflict": {
    short: "After Civil War: a divided America, a missing Cap, and shapeshifters.",
    intro:
      "Registration is law and the heroes are split into the sanctioned and the hunted. The X-Men fight for their species' last hope, Spider-Man gets a brand new day, and the Skrulls have been closer than anyone realised.",
  },
  "Dark Reign": {
    short: "The villains won. Norman Osborn runs America's security.",
    intro:
      "The bad guys are in charge. Norman Osborn has the keys to national security and his own Avengers team, and the real heroes are outlaws in their own country. Every book in this stretch is waiting for the pushback.",
  },
  "Siege": {
    short: "Osborn makes his move on Asgard. The heroes make their stand.",
    intro:
      "A short, sharp era. Osborn's grip is slipping and he goes for broke, and everyone who has spent the Dark Reign in hiding comes back out at once.",
  },
  "The Heroic Age": {
    short: "The sun comes up. Heroes get to be heroes again.",
    intro:
      "A deliberate breath of fresh air after years of darkness. The Avengers reassemble, Hickman starts building something huge in Fantastic Four, and the X-Men finally have a future to fight for.",
  },
  "Modern Renaissance": {
    short: "Bright new runs, and the X-Men split in two.",
    intro:
      "Some of the best-loved runs of the decade begin here. Waid gives Daredevil his smile back, Hickman's Fantastic Four keeps growing, and an argument between Cyclops and Wolverine fractures the mutant nation.",
  },
  "Rebuilding and Reflection": {
    short: "A quiet stretch between storms. Tie off the threads.",
    intro:
      "No crossovers, just the great ongoing runs wrapping up their stories before Marvel relaunches everything. A good moment to breathe.",
  },
  "MARVEL NOW!": {
    short: "New creative teams on everything. Hickman's clock starts ticking.",
    intro:
      "A line-wide relaunch with new creative teams on every major book. Thor gets an epic, the Avengers go cosmic, and Hickman starts a countdown to the end of everything.",
  },
  "ALL-NEW ALL DIFFERENT MARVEL ERA": {
    short: "After the end of everything, a new universe with new faces.",
    intro:
      "The multiverse has been rebuilt and the line restarts with new faces in old costumes and old faces in new places. Old Man Logan walks into a present he doesn't recognise.",
  },
  "MARVEL LEGACY": {
    short: "Back to the roots: classic numbering, classic villains.",
    intro:
      "Marvel reaches back to its roots after a stretch of darkness. Legacy numbering returns, Kingpin makes a power play at City Hall, and the classic villains come out to remind everyone why they're classics.",
  },
  "MARVEL FRESH START ERA": {
    short: "Big swings: the Realms at war, and a mutant nation.",
    intro:
      "Marvel's big swings of the late 2010s. Aaron's Thor saga reaches its war, Zdarsky's Daredevil asks what a hero owes the law, and Hickman hands mutantkind an island nation and a whole new way to live.",
  },
};

const INDEX = Object.fromEntries(
  Object.entries(ERA_INTROS).map(([era, entry]) => [normalizeTitle(era), entry])
);

// The built-in intro for an era, if there is one.
export const builtInEraIntro = (era) => INDEX[normalizeTitle(era)] || null;

// An era's intro: what was written for it in the app (`saved`, an era from
// /api/eras with SHORT / INTRO), falling back field by field to the built-in one.
export const getEraIntro = (era, saved = null) => {
  const builtIn = builtInEraIntro(era);
  const short = saved?.SHORT || builtIn?.short || "";
  const intro = saved?.INTRO || builtIn?.intro || "";
  return short || intro ? { short, intro } : null;
};
