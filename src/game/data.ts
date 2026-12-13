import kaiPortrait from "@/assets/kai.jpg";
import ryoPortrait from "@/assets/ryo.jpg";
import renPortrait from "@/assets/ren.jpg";
import yukiPortrait from "@/assets/yuki.jpg";
import arenaArt from "@/assets/arena.jpg";

export const ARENA_ART = arenaArt;

export type FighterId = "goku" | "luffy" | "naruto" | "ichigo";

export type SkillType = "beam" | "buff" | "rush" | "bomb";

export interface Skill {
  name: string;
  short: string;
  type: SkillType;
  cost: number;
  cooldown: number;
  damage: number;
  color: string;
  glyph: string;
  description: string;
}

export interface FighterColors {
  gi: string;
  accent: string;
  skin: string;
  hair: string;
  belt: string;
  undershirt: string;
  boot: string;
}

export interface Fighter {
  id: FighterId;
  name: string;
  first: string;
  last: string;
  epithet: string;
  universe: string;
  portrait: string;
  quote: string;
  blurb: string;
  colors: FighterColors;
  outfit: "gi" | "pirate" | "ninja" | "robe";
  hairStyle: "spiky" | "messy" | "blond" | "swept";
  hat: boolean;
  headband: boolean;
  sword: boolean;
  emblem: string;
  stats: { power: number; speed: number; technique: number };
  skills: [Skill, Skill, Skill, Skill];
}

const skill = (
  name: string,
  short: string,
  type: SkillType,
  cost: number,
  cooldown: number,
  damage: number,
  color: string,
  glyph: string,
  description: string
): Skill => ({ name, short, type, cost, cooldown, damage, color, glyph, description });

export const FIGHTERS: Fighter[] = [
  {
    id: "goku",
    name: "Goku",
    first: "GO",
    last: "KU",
    epithet: "The Saiyan Vanguard",
    universe: "Earth's Strongest",
    portrait: kaiPortrait,
    quote: "I'm just getting warmed up.",
    blurb:
      "A pure-hearted warrior who lives for the next fight. Balanced, explosive, and lethal at every range.",
    colors: {
      gi: "#ee7415",
      accent: "#1e4fa3",
      skin: "#e8b48b",
      hair: "#14141c",
      belt: "#1b438c",
      undershirt: "#204f9e",
      boot: "#183a7b",
    },
    outfit: "gi",
    hairStyle: "spiky",
    hat: false,
    headband: false,
    sword: false,
    emblem: "悟",
    stats: { power: 9, speed: 8, technique: 9 },
    skills: [
      skill("Kamehameha", "Kame", "beam", 20, 3.5, 17, "#3fe8ff", "◻", "Charge and fire a piercing ki wave."),
      skill("Kaio-ken", "Kaio", "buff", 25, 11, 0, "#4ade80", "◺", "Surge your ki. +40% speed and damage briefly."),
      skill("Meteor Smash", "Meteor", "rush", 30, 7, 22, "#ff7657", "◯", "Blitz forward with an explosive flying strike."),
      skill("Spirit Bomb", "Spirit", "bomb", 60, 15, 34, "#7c9dff", "✕", "Gather the world's energy into a devastating orb."),
    ],
  },
  {
    id: "luffy",
    name: "Luffy",
    first: "LU",
    last: "FFY",
    epithet: "The Straw Hat Captain",
    universe: "Grand Line",
    portrait: ryoPortrait,
    quote: "I'm gonna be king of the pirates!",
    blurb:
      "A rubber-bodied brawler with an unbreakable will. Relentless pressure, wild reach, and a grin you can't knock off.",
    colors: {
      gi: "#c92c2c",
      accent: "#e9b83b",
      skin: "#dfa273",
      hair: "#17151a",
      belt: "#e8b23c",
      undershirt: "#1d4a8f",
      boot: "#8c6239",
    },
    outfit: "pirate",
    hairStyle: "messy",
    hat: true,
    headband: false,
    sword: false,
    emblem: "麦",
    stats: { power: 9, speed: 9, technique: 6 },
    skills: [
      skill("Gum-Gum Pistol", "Pistol", "beam", 18, 3, 15, "#ffce5c", "◻", "A rubber fist launched across the arena."),
      skill("Gear Second", "Gear 2", "buff", 25, 10, 0, "#ff7a5c", "◺", "Pump your blood. Overclock speed and power."),
      skill("Gum-Gum Rocket", "Rocket", "rush", 28, 6.5, 20, "#ff9d4d", "◯", "Slingshot yourself headfirst into the target."),
      skill("King Kong Gun", "Kong", "bomb", 55, 14, 33, "#ff5d7a", "✕", "An enormous rubber fist that cracks the temple."),
    ],
  },
  {
    id: "naruto",
    name: "Naruto",
    first: "NA",
    last: "RUTO",
    epithet: "The Hidden Leaf's Flame",
    universe: "Shinobi World",
    portrait: renPortrait,
    quote: "I never go back on my word.",
    blurb:
      "A shinobi whose determination bends reality. Fast, technical, and built to overwhelm with chakra pressure.",
    colors: {
      gi: "#e6791d",
      accent: "#1f335e",
      skin: "#e9b489",
      hair: "#e6c54a",
      belt: "#243a66",
      undershirt: "#22242f",
      boot: "#232a38",
    },
    outfit: "ninja",
    hairStyle: "blond",
    hat: false,
    headband: true,
    sword: false,
    emblem: "忍",
    stats: { power: 7, speed: 10, technique: 8 },
    skills: [
      skill("Rasengan", "Rasen", "beam", 18, 3.2, 14, "#64bcff", "◻", "Hurl a spiraling sphere of compressed chakra."),
      skill("Sage Mode", "Sage", "buff", 24, 10, 0, "#f5b642", "◺", "Draw in natural energy and sharpen everything."),
      skill("Shadow Rush", "Shadow", "rush", 27, 6.5, 20, "#ff9157", "◯", "A clone-assisted blink directly behind the guard."),
      skill("Rasenshuriken", "Shuriken", "bomb", 55, 14, 32, "#8fb4ff", "✕", "A screaming wind blade that detonates on contact."),
    ],
  },
  {
    id: "ichigo",
    name: "Ichigo",
    first: "ICHI",
    last: "GO",
    epithet: "The Soul Reaper",
    universe: "Soul Society",
    portrait: yukiPortrait,
    quote: "If I don't fight, I can't protect anyone.",
    blurb:
      "A substitute soul reaper carrying a blade the size of his resolve. Long-range spirit pressure and punishing counters.",
    colors: {
      gi: "#171b24",
      accent: "#e7ebf1",
      skin: "#ecc19a",
      hair: "#ef7d26",
      belt: "#d7dde6",
      undershirt: "#232733",
      boot: "#11141a",
    },
    outfit: "robe",
    hairStyle: "swept",
    hat: false,
    headband: false,
    sword: true,
    emblem: "月",
    stats: { power: 10, speed: 7, technique: 9 },
    skills: [
      skill("Getsuga Tensho", "Getsuga", "beam", 21, 3.6, 18, "#5bc2ff", "◻", "Release a crescent of devouring spirit energy."),
      skill("Hollow Mask", "Mask", "buff", 26, 11, 0, "#a16bff", "◺", "Borrow the hollow within. Heavy damage boost."),
      skill("Flash Step", "Flash", "rush", 29, 7, 22, "#ff7f9d", "◯", "Vanish and reappear inside the opponent's guard."),
      skill("Bankai Burst", "Bankai", "bomb", 58, 15, 33, "#fa5f8b", "✕", "Compress your reiatsu into a crashing wave."),
    ],
  },
];

export const getFighter = (id: FighterId): Fighter =>
  FIGHTERS.find((f) => f.id === id) ?? FIGHTERS[0];

export type Difficulty = "rookie" | "warrior" | "master";

export const DIFFICULTIES: { id: Difficulty; label: string; blurb: string; multiplier: number }[] = [
  { id: "rookie", label: "Rookie", blurb: "Learn the ropes", multiplier: 0.78 },
  { id: "warrior", label: "Warrior", blurb: "A true rival", multiplier: 1 },
  { id: "master", label: "Master", blurb: "No mercy", multiplier: 1.22 },
];

export const SKILL_KEYS = ["1", "2", "3", "4"] as const;

export type CombatSnapshot = {
  hp: number;
  maxHp: number;
  ki: number;
  combo: number;
  roundsWon: number;
  buffed: boolean;
  cooldowns: number[];
  hpGhost: number;
};

export type HudSnapshot = {
  player: CombatSnapshot;
  opponent: CombatSnapshot;
  timer: number;
  round: number;
  maxRounds: number;
  phase: string;
  paused: boolean;
  muted: boolean;
};

export type MatchResult = {
  winner: "player" | "opponent";
  playerName: string;
  opponentName: string;
  playerScore: number;
  opponentScore: number;
  maxCombo: number;
  damageDealt: number;
  duration: number;
  perfect: boolean;
};

export type Announcement = {
  id: number;
  text: string;
  sub?: string;
  tone?: "teal" | "amber" | "red" | "white";
};
