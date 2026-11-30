import { baseStats, type Species, type Stats } from '../data/species';

export const MAX_LEVEL = 50;
export const TEAM_SIZE = 3;
export const TRAIN_COST = 15;
export const TRAIN_XP = 45;
/** So viele Trainingseinheiten schaltet jede erneute, per Foto belegte Sichtung einer Art frei. */
export const TRAIN_PER_SIGHTING = 3;
export const RESIGHT_XP = 60;
export const RESIGHT_FEATHERS = 8;

/** Sichtungen, die für 1–5 Sterne nötig sind. */
export const STAR_STEPS = [1, 3, 6, 10, 15];

export function starsFor(sightings: number): number {
  let stars = 1;
  for (let i = 0; i < STAR_STEPS.length; i++) if (sightings >= STAR_STEPS[i]) stars = i + 1;
  return stars;
}

export function nextStarAt(sightings: number): number | null {
  return STAR_STEPS.find((n) => n > sightings) ?? null;
}

export function xpForNext(level: number): number {
  return 40 + level * 20;
}

/** Wachstum pro Stufe – gilt für alle Werte gleichermaßen. */
export function growth(level: number): number {
  return 1 + 0.07 * (level - 1);
}

export function statsOf(sp: Species, level: number, stars: number): Stats {
  const b = baseStats(sp);
  const g = growth(level) * (1 + 0.03 * (stars - 1));
  return { hp: Math.round(b.hp * g), atk: Math.round(b.atk * g), def: Math.round(b.def * g), spd: Math.round(b.spd * g) };
}

export function applyXp(level: number, xp: number, gain: number): { level: number; xp: number; ups: number } {
  let ups = 0;
  xp += gain;
  while (level < MAX_LEVEL && xp >= xpForNext(level)) {
    xp -= xpForNext(level);
    level++;
    ups++;
  }
  if (level >= MAX_LEVEL) xp = 0;
  return { level, xp, ups };
}

export const RANKS: { min: number; name: string }[] = [
  { min: 0, name: 'Neuling' },
  { min: 60, name: 'Gartenbeobachter' },
  { min: 200, name: 'Feldbeobachter' },
  { min: 500, name: 'Vogelkenner' },
  { min: 1100, name: 'Ornithologe' },
  { min: 2200, name: 'Meister-Ornithologe' },
  { min: 4000, name: 'Legende der Lüfte' },
];

export function rankFor(score: number): { name: string; next: number | null; prev: number; index: number } {
  let index = 0;
  for (let i = 0; i < RANKS.length; i++) if (score >= RANKS[i].min) index = i;
  return { name: RANKS[index].name, next: RANKS[index + 1]?.min ?? null, prev: RANKS[index].min, index };
}
