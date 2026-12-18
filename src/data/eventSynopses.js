// Short, spoiler-light synopses for the crossover events on the Timeline.
// They set up the premise and the stakes, never the ending.
//
// Keys are matched against comic titles with case and punctuation ignored,
// so "SIEGE", "Siege" and "Siege!" all hit the same entry. Add an entry here
// whenever a new event is added to the collection.
//
// scope: Cosmic | Mutant | Avengers | Earth-wide | Street-level

const SYNOPSES = {
  "Thanos Wars: Infinity Origin": {
    scope: "Cosmic",
    synopsis:
      "Jim Starlin's cosmic saga that introduced Thanos. The Mad Titan, devoted to Death herself, hunts the Cosmic Cube, and it falls to Captain Mar-Vell, Rick Jones and the Avengers to stop a would-be god. Every Infinity story that follows grows from this one.",
  },
  "Marvel Super Heroes Secret Wars": {
    scope: "Cosmic",
    synopsis:
      "An all-powerful being called the Beyonder plucks Earth's heroes and villains from their homes and drops them on Battleworld, a patchwork planet built for one purpose: a fight. The winners are promised their heart's desire. The original line-wide event, and the debut of Spider-Man's black costume.",
  },
  "The Infinity Gauntlet": {
    scope: "Cosmic",
    synopsis:
      "Thanos finally holds all six Infinity Gems, and with a snap of his fingers he erases half of all life in the universe to win Death's affection. Adam Warlock, the Silver Surfer and Earth's surviving heroes mount a near-hopeless counterattack against a being who is now, quite literally, God.",
  },
  "The Infinity War": {
    scope: "Cosmic",
    synopsis:
      "Adam Warlock's purged evil half, the Magus, returns with an army of twisted doppelgängers of Earth's heroes. With Thanos as an uneasy ally, the heroes have to work out which of them are real before the Magus gets hold of the Gauntlet.",
  },
  "The Infinity Crusade": {
    scope: "Cosmic",
    synopsis:
      "Now it's Warlock's good half. The Goddess decides to end all sin by remaking the universe, whether it wants saving or not. She recruits heroes with faith in their hearts, and friends find themselves on opposite sides of a holy war.",
  },
  "X-Men: Age Of Apocalypse": {
    scope: "Mutant",
    synopsis:
      "Legion travels back in time to kill Magneto before he can become a villain, and kills his own father, Charles Xavier, instead. Reality snaps into a nightmare where Apocalypse rules North America and Magneto leads the X-Men. Only one survivor of the old world knows this was never meant to happen.",
  },
  "Onslaught Saga": {
    scope: "Earth-wide",
    synopsis:
      "A psychic entity born in the darkest corner of Professor X's mind rises as Onslaught. The X-Men, Avengers and Fantastic Four join forces against a threat big enough to reshape the whole Marvel line.",
  },
  "Operation: Zero Tolerance": {
    scope: "Mutant",
    synopsis:
      "After Onslaught, mutants are feared more than ever, and the government sanctions Bastion's Operation: Zero Tolerance. His Prime Sentinels are sleeper agents who look like ordinary people, and they hunt the X-Men across the country. The team is scattered, with no base and no allies.",
  },
  "Avengers/X-Men: Maximum Security": {
    scope: "Cosmic",
    synopsis:
      "The galactic powers decide Earth is too dangerous to leave alone and turn the whole planet into a prison for the universe's worst criminals, with Ronan the Accuser as warden. Meanwhile, something is quietly absorbing the inmates.",
  },
  "Avengers: The Kang Dynasty": {
    scope: "Avengers",
    synopsis:
      "Kang the Conqueror stops toying with time and simply invades. He devastates Washington, D.C., demands Earth's surrender, and drags the Avengers into a long, grinding war for the planet. Kurt Busiek's Avengers run at full scale.",
  },
  "Avengers: Disassembled": {
    scope: "Avengers",
    synopsis:
      "Avengers Mansion explodes. A teammate long thought dead walks back in. Every disaster that could hit the Avengers arrives on the same day, and the team races to find out who is tearing them apart from the inside. The end of one Avengers era and the starting gun for the next decade.",
  },
  "House Of M": {
    scope: "Earth-wide",
    synopsis:
      "With Wanda Maximoff's reality-warping powers spiralling out of control, the Avengers and X-Men meet to decide her fate. Then the world changes: mutants rule, Magneto is king and every hero is living their dream life. Only a handful remember the real world, and they have to decide whether it's worth getting back.",
  },
  "X-Men: Decimation": {
    scope: "Mutant",
    synopsis:
      "The fallout of House of M. Millions of mutants wake up powerless, and fewer than two hundred remain. The X-Men gather the survivors at the Xavier Institute while the world decides what to do with a species on the brink of extinction.",
  },
  "Annihilation": {
    scope: "Cosmic",
    synopsis:
      "Annihilus breaks out of the Negative Zone with a wave of destruction that wipes out the Nova Corps in a single strike. Lone survivor Richard Rider, Drax, Gamora, the Silver Surfer, Ronan and the Super-Skrull become the last defence of the known universe. The rebirth of Marvel's cosmic line.",
  },
  "Civil War": {
    scope: "Earth-wide",
    synopsis:
      "A televised fight in Stamford, Connecticut goes horribly wrong, and the public demands that superheroes register with the government. Iron Man backs registration; Captain America refuses. Friends pick sides, and Marvel's heroes go to war with each other.",
  },
  "X-Men: Messiah Complex": {
    scope: "Mutant",
    synopsis:
      "Cerebro detects the first mutant birth since M-Day, and every faction wants the child: the X-Men, the Marauders, the Purifiers, even Cable. It's a race against time across every X-book, with the future of the species at stake.",
  },
  "Secret Invasion": {
    scope: "Earth-wide",
    synopsis:
      "The shape-shifting Skrulls have been replacing heroes for years, and nobody can tell who is real. When the invasion finally launches, trust collapses, and Earth's heroes are fighting an enemy that could be standing right next to them.",
  },
  "SIEGE": {
    scope: "Avengers",
    synopsis:
      "Norman Osborn runs national security and his own team of Dark Avengers, and he manufactures a pretext to invade Asgard, which now floats above Oklahoma. The scattered Avengers reunite for one last stand to end Osborn's Dark Reign.",
  },
  "Daredevil: Shadowland": {
    scope: "Street-level",
    synopsis:
      "Daredevil has taken command of the Hand, the ninja cult he spent years fighting, and built a fortress in the middle of Hell's Kitchen. When his methods turn lethal, Luke Cage, Iron Fist, Spider-Man and the Punisher have to stop their friend.",
  },
  "Chaos War": {
    scope: "Cosmic",
    synopsis:
      "Amatsu-Mikaboshi, the Chaos King, sets out to return all of existence to the void, starting with the gods. Hercules, newly ascended as the Prince of Power, assembles a God Squad to stop him, while the dead begin to rise.",
  },
  "Fear Itself": {
    scope: "Earth-wide",
    synopsis:
      "The Serpent, Odin's forgotten brother and the true God of Fear, returns and hands seven enchanted hammers to champions who become his Worthy, heroes and villains alike. Panic grips the world as Thor faces an enemy from his father's past.",
  },
  "Avengers vs. X-Men": {
    scope: "Earth-wide",
    synopsis:
      "The Phoenix Force is heading for Earth, and it seems to be coming for Hope Summers. Cyclops sees salvation for mutantkind; Captain America sees an extinction-level threat. The disagreement escalates into open war.",
  },
  "Age Of Ultron": {
    scope: "Avengers",
    synopsis:
      "Ultron has already won. The story opens in a world he has conquered, with a handful of broken heroes hiding in the ruins. Their last plan is a desperate one, and it involves time travel, which has never ended well for anyone.",
  },
  "Infinity": {
    scope: "Cosmic",
    synopsis:
      "The Avengers fly into deep space to confront the ancient Builders, and Thanos uses the empty Earth to invade, searching for something hidden on the planet. A two-front war by Jonathan Hickman, with Earth's defences split between the stars and home.",
  },
  "Avengers & X-Men: Axis": {
    scope: "Earth-wide",
    synopsis:
      "The Red Skull, wielding Charles Xavier's stolen brain, becomes the Red Onslaught. Heroes and villains cast a spell to stop him that inverts their moral compasses, and suddenly the Avengers are the monsters and the villains are the heroes.",
  },
  "Secret Wars (2015)": {
    scope: "Cosmic",
    // drawn as lines on the Track view to the books that pick up the pieces
    leadsTo: [
      "All-New, All-Different Avengers Vol. 1: The Magnificent Seven",
      "Spider-Man: Miles Morales Vol. 1",
      "Wolverine: Old Man Logan Vol. 1: Berzerker",
    ],
    synopsis:
      "Universes are colliding and every reality is dying, Marvel's own included. From the wreckage Doctor Doom builds Battleworld and rules it as God. The culmination of years of Jonathan Hickman's Avengers stories.",
  },
  "Civil War II": {
    scope: "Earth-wide",
    synopsis:
      "A new Inhuman named Ulysses can see the future. Captain Marvel wants to use his visions to stop crimes before they happen; Iron Man says punishing people for things they haven't done is wrong. Another schism, another war.",
  },
  "Secret Empire": {
    scope: "Earth-wide",
    synopsis:
      "Steve Rogers, rewritten by a Cosmic Cube to believe he has always been a Hydra agent, takes control of America. Hydra rules, the heroes are broken and scattered, and the resistance has to fight the man who stood for everything they believe in.",
  },
  "Infinity Wars": {
    scope: "Cosmic",
    synopsis:
      "The Infinity Stones are back in play, and Gamora is after all of them. Rival factions race to claim the stones, and Gamora's plan folds reality into something very strange: the Infinity Warps.",
  },
  "The War Of The Realms": {
    scope: "Earth-wide",
    synopsis:
      "Malekith the Accursed has conquered nine of the Ten Realms. Midgard is the last, and his invasion starts in New York City. Every Marvel hero is pulled into the war as Thor's long saga builds toward its climax.",
  },
  "HOUSE OF X / POWERS OF X": {
    scope: "Mutant",
    synopsis:
      "Charles Xavier offers mutants a nation of their own on the living island of Krakoa, and the world has to respond. Told across past, present and several possible futures, Jonathan Hickman's two intertwined series rebuild the X-Men from the ground up.",
  },
  "Empyre": {
    scope: "Cosmic",
    synopsis:
      "The Kree and the Skrulls, enemies for millennia, are united under one emperor, Hulkling, and their armada arrives at Earth. The Avengers and Fantastic Four have to work out whether it's an invasion or an alliance against an older enemy: the Cotati.",
  },
  "X Of Swords By Johnathan Hickman": {
    scope: "Mutant",
    synopsis:
      "Arakko, Krakoa's long-lost sister island, returns from a hellish dimension, and the fate of both worlds will be settled by a tournament of swords. Krakoa has to choose ten champions.",
  },
  "Devils Reign": {
    scope: "Street-level",
    synopsis:
      "Wilson Fisk is Mayor of New York, and he has outlawed superheroes. With a team of villains he calls the Thunderbolts and secrets he has stolen from the heroes, the Kingpin turns the city against Daredevil and every hero in it.",
  },
  "Judgement Day": {
    scope: "Earth-wide",
    synopsis:
      "The Eternals declare war on mutantkind while the Avengers try to keep the peace. Then a Celestial called the Progenitor awakens and announces that it will judge the whole planet in seven days, and everyone on Earth has to prove they deserve to survive.",
  },
};

// Case, spacing and punctuation are ignored when matching titles.
export const normalizeTitle = (title = "") =>
  String(title).toLowerCase().replace(/[^a-z0-9]/g, "");

const INDEX = Object.fromEntries(
  Object.entries(SYNOPSES).map(([title, entry]) => [normalizeTitle(title), entry])
);

export const getEventSynopsis = (title) => INDEX[normalizeTitle(title)] || null;
