// Non-event books that matter, highlighted on the Timeline as "Key reads".
//
//   saga:  true if it feeds the big, line-wide story (sets up an event,
//          starts a saga, or changes the status quo for everyone)
//   who:   the character it's essential for, if any
//   blurb: one hype-y, spoiler-light paragraph: why you should be excited
//   aliases: other titles the same book might be saved under
//   leadsTo: titles this book sets up; drawn as connecting lines on the
//            Track view of the Timeline
//
// Keys must match comic titles (case, spacing and punctuation are ignored).

import { normalizeTitle } from "./eventSynopses";

const KEY_READS = {
  // ----- The Silver Age -----
  "Fantastic Four Vol.1": {
    saga: true,
    blurb:
      "Where the Marvel Universe starts. Four people, one stolen rocket, a dose of cosmic rays, and every story on this page traces back to it. Lee and Kirby invent a universe in real time.",
  },
  "Fantastic Four Vol.2": {
    saga: true,
    blurb:
      "The Galactus Trilogy lives here. A planet-eater arrives, his herald has second thoughts, and Marvel goes cosmic for the first time. Black Panther debuts in this volume too. Peak Kirby.",
  },
  "The Amazing Spider-Man Vol.1 (1963)": {
    who: "Spider-Man",
    blurb:
      "Amazing Fantasy #15. You know the line about great power, but you haven't felt it until you've read it here. Ditko's Peter Parker is the template every superhero since has borrowed from.",
  },
  "The Amazing Spider-Man Vol.4 (1963)": {
    who: "Spider-Man",
    blurb:
      "Contains one of the most famous issues in comics history, the moment the Silver Age grew up. If you somehow don't already know what happens, go in blind.",
  },
  "Eternals: The Complete Collection (Jack Kirby)": {
    leadsTo: ["Eternals: Only Death Is Eternal (Vol.1)"],
    saga: true,
    blurb:
      "Kirby unleashed: space gods called Celestials, the immortal Eternals, the monstrous Deviants, and a secret buried in human history. Ignored for decades, then it becomes the foundation of Judgment Day. Plant the seed now.",
  },
  "Iron Man: Demon in a Bottle": {
    who: "Iron Man",
    blurb:
      "Tony Stark's toughest enemy isn't a villain. The story that made Iron Man human, and still the definitive Tony Stark story.",
  },
  "MOON KNIGHT OMNIBUS Vol.1": {
    who: "Moon Knight",
    blurb:
      "Mercenary, cabbie, millionaire, avatar of Khonshu. Marc Spector's first appearances and the start of Doug Moench and Bill Sienkiewicz's run. The fist of the moon god starts here.",
  },

  // ----- The Dark Age -----
  "DAREDEVIL: BORN AGAIN": {
    who: "Daredevil",
    blurb:
      "The Kingpin learns who Daredevil really is and takes Matt Murdock's life apart, piece by piece. Frank Miller and David Mazzucchelli's masterpiece, regularly called the best superhero story ever told.",
  },
  "Spider-Man: Kraven's Last Hunt": {
    who: "Spider-Man",
    blurb:
      "Kraven the Hunter's final, obsessive attempt to prove he's better than Spider-Man. Dark, strange and unforgettable. This is the story that made a C-list villain legendary.",
  },

  // ----- The Modern Age -----
  "Daredevil: Guardian Devil (Vol.1)": {
    who: "Daredevil",
    blurb:
      "Marvel Knights begins. Kevin Smith and Joe Quesada hand Matt Murdock a baby who might be the Messiah or the Antichrist, and a storm aimed straight at his faith. Daredevil is back on top.",
  },
  "Avengers Assemble (Vol.1)": {
    leadsTo: ["Avengers Forever"],
    saga: true,
    who: "Avengers",
    blurb:
      "Heroes Reborn is over and Kurt Busiek and George Pérez call every Avenger who ever lived back to the mansion. Morgan le Fay rewrites reality, the classic team reforms, and the run many fans call the best Avengers ever begins.",
  },
  "Avengers Forever": {
    leadsTo: ["Avengers: The Kang Dynasty"],
    saga: true,
    blurb:
      "Kurt Busiek's love letter to every era of the Avengers. Kang, Immortus and a team plucked from across time fight over the Avengers' entire history. Huge, nerdy and essential before the Kang Dynasty.",
  },
  "Daredevil: Underboss (Vol.4)": {
    who: "Daredevil",
    blurb:
      "Brian Michael Bendis and Alex Maleev begin the crime-noir run that defines Daredevil for twenty years. A coup inside the Kingpin's empire sets off a chain reaction that changes everything for Matt Murdock.",
  },
  "Daredevil: Out (Vol.5)": {
    leadsTo: ["Daredevil: Hardcore (Vol.7)"],
    who: "Daredevil",
    blurb:
      "The fallout from Underboss lands on the front page, and Matt Murdock's one unbreakable secret is suddenly everybody's business. The arc that sets the course for Daredevil's next five years.",
  },
  "Alias (Vol.1)": {
    leadsTo: ["Alias (Vol.2)"],
    who: "Jessica Jones",
    blurb:
      "Meet Jessica Jones: ex-superhero, now a hard-drinking private eye. The book that launched Marvel's MAX imprint, and the character who becomes the heart of the New Avengers era.",
  },
  "Spider-Man: Blue": {
    who: "Spider-Man",
    blurb:
      "Loeb and Sale's Valentine to Gwen Stacy, as Peter remembers falling in love. Gorgeous, bittersweet, and one of the most romantic superhero books ever made.",
  },
  "Daredevil: Hardcore (Vol.7)": {
    leadsTo: ["Daredevil: King of Hell's Kitchen (Vol.9)"],
    who: "Daredevil",
    blurb:
      "An old enemy comes home to Hell's Kitchen to take back what's his, and Matt is done playing by the rules. Bendis and Maleev's run hits its first huge climax.",
  },
  "Alias (Vol.2)": {
    leadsTo: ["The Pulse Vol. 1: Thin Air", "New Avengers Vol.1 - Breakout"],
    who: "Jessica Jones",
    blurb:
      "Jessica finally has to face the man who broke her. 'Purple' tells the story of why Jessica Jones quit being a superhero, and it's as harrowing as Marvel gets. It ends by pointing her life somewhere new.",
  },
  "Avengers: The Complete Collection by Geoff Johns (Vol.2)": {
    leadsTo: ["Avengers: Disassembled"],
    saga: true,
    who: "Avengers",
    blurb:
      "Geoff Johns' Red Zone: a deadly attack on American soil, a villain hiding in plain sight, and the Avengers at their most powerful. The last great story of the old team before everything falls apart.",
  },
  "New X-Men Modern Era Epic Collection: E Is For Extinction (X-Men Epic Collection)": {
    aliases: ["New X-Men: E Is For Extinction"],
    leadsTo: ["Astonishing X-Men: Gifted (Vol.1)", "House Of M"],
    saga: true,
    who: "X-Men",
    blurb:
      "Grant Morrison throws out the spandex and rebuilds the X-Men as wild, mind-bending sci-fi. In the very first issues a new enemy does the unthinkable to mutantkind, and the X-Men are never the same. Astonishing X-Men and House of M both grow out of this run.",
  },
  "Daredevil: King of Hell's Kitchen (Vol.9)": {
    leadsTo: ["Daredevil: Murdock Papers (Vol.13)"],
    who: "Daredevil",
    blurb:
      "A year later, Daredevil does something no hero has ever done: he stands up and declares that Hell's Kitchen is his. Bold, controversial and the start of the road to Bendis's finale.",
  },

  // ----- Crisis and Rebirth -----
  "Daredevil: Murdock Papers (Vol.13)": {
    who: "Daredevil",
    blurb:
      "Everything Bendis and Maleev have built comes due at once. The FBI, the Kingpin and every enemy Matt has made are closing in, and the final chapter of the run ends on one of Daredevil's all-time great cliffhangers.",
  },
  "Captain America: Winter Soldier": {
    saga: true,
    who: "Captain America",
    blurb:
      "Ed Brubaker brings a ghost back from Steve Rogers' past. The comic behind the movie, and the start of a Cap run whose ripples run through the next decade of Marvel.",
  },
  "Astonishing X-Men: Gifted (Vol.1)": {
    who: "X-Men",
    blurb:
      "Joss Whedon and John Cassaday put the X-Men back in costume and back on the front page. A 'cure' for mutation, a returning favourite, and some of the sharpest team dialogue Marvel has ever printed.",
  },
  "Secret War": {
    leadsTo: ["Civil War"],
    saga: true,
    blurb:
      "Nick Fury runs an illegal black-ops mission, and the bill comes due a year later. Bendis plants the next decade here: the New Avengers, the road to Civil War, and a world where heroes stop trusting S.H.I.E.L.D.",
  },
  "New Avengers Vol.1 - Breakout": {
    leadsTo: ["Secret Invasion"],
    saga: true,
    blurb:
      "A mass breakout at the Raft throws Captain America, Iron Man, Spider-Man, Luke Cage, Spider-Woman and the Sentry together. The Avengers are reborn, and this book is the spine of Marvel for the next eight years. Watch the background.",
  },
  "Iron Man: Extremis": {
    who: "Iron Man",
    blurb:
      "Warren Ellis and Adi Granov rebuild Tony Stark for the 21st century. Sleek, scary and hugely influential: the Iron Man you know from the movies starts here.",
  },
  "Daredevil: The Devil, Inside and Out Part 1 (Vol.14)": {
    who: "Daredevil",
    blurb:
      "Matt Murdock is in prison, surrounded by the men he put there. Ed Brubaker and Michael Lark pick up where Bendis left off and somehow raise the stakes.",
  },
  "Moon Knight: The Bottom (Vol.1)": {
    who: "Moon Knight",
    blurb:
      "Charlie Huston and David Finch drag Marc Spector back from rock bottom, literally. Brutal, bloody, and the start of Moon Knight's modern era.",
  },
  "Death of Captain America": {
    leadsTo: ["Captain America: Reborn (DARK REIGN)"],
    saga: true,
    who: "Captain America",
    blurb:
      "The title isn't a metaphor. Brubaker's boldest move, in a Captain America book that reads like a political thriller. Keep tissues nearby.",
  },
  "Spider-Man: One More Day": {
    who: "Spider-Man",
    blurb:
      "The most argued-about Spider-Man story ever published. Peter faces an impossible choice that resets his whole life. Love it or hate it, everything in Brand New Day flows from it.",
  },

  // ----- Age of Conflict -----
  "Annihilation: Conquest Book Two": {
    saga: true,
    blurb:
      "The Phalanx swallows Kree space, and a ragtag crew of cosmic misfits gathers around Star-Lord. This is where the modern Guardians of the Galaxy come from.",
  },
  "Invincible Iron Man: The Five Nightmares (Vol.1)": {
    who: "Iron Man",
    blurb:
      "Matt Fraction and Salvador Larroca start their long, Eisner-winning run, with Tony Stark against a new generation of terror built on his own technology.",
  },

  // ----- Dark Reign -----
  "Dark Avengers: Assemble (Vol.1) (DARK REIGN)": {
    leadsTo: ["SIEGE"],
    saga: true,
    blurb:
      "Norman Osborn builds his own Avengers out of villains wearing heroes' costumes, and America loves them. The Dark Reign at its most twisted.",
  },
  "Avengers/X-men: Utopia (DARK REIGN)": {
    leadsTo: ["X-Men: Second Coming"],
    saga: true,
    who: "X-Men",
    blurb:
      "Cyclops makes his boldest move yet: a mutant island nation off the coast of San Francisco. The X-Men stop hiding and start a new chapter of mutant history.",
  },
  "Captain America: Reborn (DARK REIGN)": {
    saga: true,
    who: "Captain America",
    blurb:
      "Steve Rogers is lost somewhere in time, and Norman Osborn wants him to stay there. Brubaker's big payoff, and the countdown to Siege.",
  },

  // ----- Siege -----
  "Fantastic Four By Jonathan Hickman Vol. 1": {
    leadsTo: ["Secret Wars (2015)"],
    saga: true,
    blurb:
      "Reed Richards joins a council of himselves from across the multiverse, sworn to 'solve everything'. Jonathan Hickman's saga starts here and runs through FF and Avengers all the way to Secret Wars. Read every page carefully.",
  },

  // ----- The Heroic Age -----
  "X-Men: Second Coming": {
    leadsTo: ["Avengers vs. X-Men"],
    saga: true,
    who: "X-Men",
    blurb:
      "Hope Summers comes home, and every enemy the X-Men have ever had is waiting for her. The finale of the Messiah trilogy and the end of the post-M-Day era.",
  },

  // ----- Modern Renaissance -----
  "Daredevil By Mark Waid (Vol.1)": {
    who: "Daredevil",
    blurb:
      "After decades of tragedy, Mark Waid, Paolo Rivera and Marcos Martin let Matt Murdock have fun again. Bright, clever, Eisner-winning, and proof that Daredevil works in daylight.",
  },
  "X-Men Schism": {
    leadsTo: ["Avengers vs. X-Men"],
    saga: true,
    who: "X-Men",
    blurb:
      "Cyclops and Wolverine finally disagree too hard. A rift over whether children should fight splits the X-Men in two, and the fault line runs straight into Avengers vs. X-Men.",
  },

  // ----- MARVEL NOW! -----
  "Uncanny Avengers: The Red Shadow (Vol.1)": {
    leadsTo: ["Avengers & X-Men: Axis"],
    saga: true,
    blurb:
      "Avengers and X-Men on one team, and the Red Skull has stolen something unthinkable from a fallen hero. Rick Remender lights the long fuse that goes off in Axis.",
  },
  "Thor: God Of Thunder (Vol.1)": {
    leadsTo: ["The War Of The Realms"],
    saga: true,
    who: "Thor",
    blurb:
      "Gorr the God Butcher is murdering gods across all of time, and three Thors from three different eras have to stop him. Jason Aaron and Esad Ribić begin a seven-year Thor saga that ends in War of the Realms. Pure heavy-metal hype.",
  },
  "Avengers Vol. 1: Avengers World": {
    leadsTo: ["Infinity", "Avengers: Time Runs Out Vol. 1"],
    saga: true,
    blurb:
      "Hickman takes the Avengers and makes them bigger: a whole Avengers world, built to face threats too large for one team. Every page is a puzzle piece for Secret Wars.",
  },
  "Original Sin": {
    leadsTo: ["Mighty Thor: Thunder in Her Veins"],
    saga: true,
    blurb:
      "Someone has murdered the Watcher, and the secrets in his eyes are spilling out. It's a cosmic murder mystery, and the fallout changes Thor, Nick Fury and more.",
  },
  "Spider-Verse": {
    who: "Spider-Man",
    blurb:
      "Something is hunting Spider-People across the multiverse, so every Spider-Man ever printed teams up to fight back. Fan service done exactly right.",
  },
  "Avengers: Time Runs Out Vol. 1": {
    leadsTo: ["Secret Wars (2015)"],
    saga: true,
    blurb:
      "Eight months later, the Avengers are at war with each other and the multiverse is nearly gone. Hickman's long build hits the final stretch into Secret Wars. Buckle up.",
  },
  "Avengers: Time Runs Out Vol. 2": {
    saga: true,
    blurb:
      "The Illuminati's secrets are out, and every hero picks a side. The Cabal is doing the dirty work nobody else will, and the incursions keep coming.",
  },
  "Avengers: Time Runs Out Vol. 3": {
    saga: true,
    blurb:
      "Now the truth behind the incursions starts to surface, and it is bigger than any single universe. Doom has been busy.",
  },
  "Avengers: Time Runs Out Vol. 4": {
    saga: true,
    blurb:
      "The last days of the Marvel Universe. Every thread Hickman has pulled since Avengers World is drawn tight. The final page hands you straight to Secret Wars #1.",
  },

  // ----- All-New All-Different -----
  "All-New, All-Different Avengers Vol. 1: The Magnificent Seven": {
    aliases: ["All New, All Different Avengers 1: The Magnificent Seven"],
    saga: true,
    blurb:
      "Eight months after the end of everything. No mansion, no money, no plan: just Sam Wilson's Cap, Jane Foster's Thor, Iron Man, Vision, Nova, Ms. Marvel and Miles Morales, thrown together by a crisis. Mark Waid's fresh start is the clearest sign the world has reset.",
  },
  "Spider-Man: Miles Morales Vol. 1": {
    aliases: [
      "Miles Morales: Spider-Man Vol. 1",
      "Spider-Man: Miles Morales Vol. 1 (2016)",
      "Spider-Man Vol. 1: Miles Morales",
    ],
    who: "Miles Morales",
    saga: true,
    blurb:
      "The most direct fallout of Secret Wars: Miles, his family and his whole life now belong to the main Marvel Universe. Bendis and Pichelli, who created him, show what it's like to be the new kid in a universe full of veterans.",
  },
  "Wolverine: Old Man Logan Vol. 1: Berzerker": {
    who: "Wolverine",
    blurb:
      "The Logan from the bleak Old Man Logan future wakes up in the present and sets out to stop that future from ever happening. A grizzled, violent, surprisingly heartfelt Wolverine book.",
  },

  // ----- Marvel Legacy -----
  "Daredevil: Back In Black - Mayor Fisk (Vol.6)": {
    leadsTo: ["Devils Reign"],
    saga: true,
    who: "Daredevil",
    blurb:
      "Wilson Fisk wins the election. The Kingpin is now the Mayor of New York, and that seed grows all the way into Devil's Reign.",
  },
  "Amazing Spider-Man: Red Goblin": {
    who: "Spider-Man",
    blurb:
      "Norman Osborn bonded to the Carnage symbiote. Dan Slott caps a ten-year run on Amazing Spider-Man with Peter's worst nightmare.",
  },

  // ----- Fresh Start -----
  "Infinity Countdown": {
    leadsTo: ["Infinity Wars"],
    saga: true,
    blurb:
      "The Infinity Stones are scattered across the galaxy, and every major power is racing to collect them. The fuse for Infinity Wars.",
  },
  "Mighty Thor: Thunder in Her Veins": {
    leadsTo: ["The War Of The Realms"],
    who: "Thor",
    blurb:
      "Jane Foster wields the hammer while fighting cancer: a god in battle, a mortal patient in between. Jason Aaron's Thor saga at its most moving.",
  },
  "Avengers: The Final Host (Vol.1)": {
    saga: true,
    blurb:
      "The Celestials come back to Earth, and the Avengers uncover a secret a million years old. Jason Aaron's Avengers begins big and only gets bigger.",
  },
  "Daredevil: Know Fear (Vol.1)": {
    leadsTo: ["Devils Reign"],
    who: "Daredevil",
    blurb:
      "Chip Zdarsky and Marco Checchetto put Matt Murdock on trial with his own faith, and build straight toward Devil's Reign. Modern Daredevil at its best.",
  },
  "X-Men: Hellfire Gala": {
    saga: true,
    who: "X-Men",
    blurb:
      "Mutantkind throws the party of the century, and makes an announcement the world will never forget. Krakoa at its most dazzling.",
  },
  "Inferno": {
    aliases: ["X-Men Inferno", "X-Men: Inferno"],
    saga: true,
    who: "X-Men",
    blurb:
      "Hickman's final X-Men story. Moira MacTaggert's secrets come due, and the Krakoan dream reaches breaking point.",
  },
  "Eternals: Only Death Is Eternal (Vol.1)": {
    leadsTo: ["Judgement Day"],
    saga: true,
    blurb:
      "Kieron Gillen brings back Kirby's Eternals with a murder and a mystery. Remember that seed from the Silver Age? This is the direct prologue to Judgment Day.",
  },
};

// Index every title plus its aliases (for books whose title can vary, e.g.
// what Amazon's autofill calls them).
const INDEX = Object.fromEntries(
  Object.entries(KEY_READS).flatMap(([title, entry]) => {
    const withTitle = { ...entry, title }; // keep the canonical title for links
    return [title, ...(entry.aliases || [])].map((t) => [normalizeTitle(t), withTitle]);
  })
);

export const getKeyRead = (title) => INDEX[normalizeTitle(title)] || null;
