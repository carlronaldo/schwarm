import { useSyncExternalStore } from 'react';
import { SPECIES, SPECIES_BY_ID } from '../data/species';
import { RARITY } from '../data/types';
import { deletePhoto, photoFingerprint, savePhoto } from './photos';
import {
  applyXp, MAX_LEVEL, RESIGHT_FEATHERS, RESIGHT_XP, starsFor, TEAM_SIZE, TRAIN_COST, TRAIN_PER_SIGHTING, TRAIN_XP,
} from './progression';

export interface Sighting {
  id: string;
  /** ISO-Datum JJJJ-MM-TT */
  date: string;
  place?: string;
  photoId: string;
  /** Fingerabdruck des Fotos, um doppelte Belege zu erkennen */
  hash?: string;
}

export interface OwnedBird {
  id: string;
  level: number;
  xp: number;
  /** Freie Trainingseinheiten – es gibt sie nur für erneute, per Foto belegte Sichtungen */
  trainings: number;
  sightings: Sighting[];
}

export interface Save {
  v: 1;
  name: string;
  feathers: number;
  birds: Record<string, OwnedBird>;
  team: string[];
  wins: number;
  losses: number;
  swarmWins: number;
  swarmLosses: number;
}

const KEY = 'schwarm-save-v1';

const fresh = (): Save => ({ v: 1, name: '', feathers: 0, birds: {}, team: [], wins: 0, losses: 0, swarmWins: 0, swarmLosses: 0 });

function sanitize(raw: unknown): Save {
  const base = fresh();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<Save>;
  const birds: Record<string, OwnedBird> = {};
  for (const [id, b] of Object.entries(r.birds ?? {})) {
    if (!SPECIES_BY_ID[id] || !b || !Array.isArray(b.sightings) || b.sightings.length === 0) continue;
    const sightings = b.sightings
      .filter((s) => s && typeof s.photoId === 'string')
      .map((s) => ({
        id: String(s.id), date: String(s.date), place: s.place ? String(s.place) : undefined, photoId: s.photoId,
        hash: typeof s.hash === 'string' ? s.hash : undefined,
      }));
    if (sightings.length === 0) continue;
    // Ältere Spielstände kennen noch keine Trainingseinheiten: bisherige Wiedersichtungen zählen nachträglich.
    const trainings = typeof b.trainings === 'number' && Number.isFinite(b.trainings)
      ? Math.max(0, Math.floor(b.trainings))
      : (sightings.length - 1) * TRAIN_PER_SIGHTING;
    birds[id] = {
      id,
      level: Math.min(50, Math.max(1, Math.floor(Number(b.level) || 1))),
      xp: Math.max(0, Math.floor(Number(b.xp) || 0)),
      trainings,
      sightings,
    };
  }
  return {
    v: 1,
    name: typeof r.name === 'string' ? r.name.slice(0, 24) : '',
    feathers: Math.max(0, Math.floor(Number(r.feathers) || 0)),
    birds,
    team: (Array.isArray(r.team) ? r.team : []).filter((id) => birds[id]).slice(0, TEAM_SIZE),
    wins: Math.max(0, Math.floor(Number(r.wins) || 0)),
    losses: Math.max(0, Math.floor(Number(r.losses) || 0)),
    swarmWins: Math.max(0, Math.floor(Number(r.swarmWins) || 0)),
    swarmLosses: Math.max(0, Math.floor(Number(r.swarmLosses) || 0)),
  };
}

function load(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sanitize(JSON.parse(raw)) : fresh();
  } catch {
    return fresh();
  }
}

let state: Save = load();
const listeners = new Set<() => void>();

function commit(next: Save) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* Speicher voll oder gesperrt – der Stand bleibt für diese Sitzung erhalten */
  }
  listeners.forEach((l) => l());
}

export function getSave(): Save {
  return state;
}

export function useSave(): Save {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export interface SightingResult {
  speciesId: string;
  isNew: boolean;
  feathers: number;
  xp: number;
  levelUps: number;
  starUp: boolean;
  stars: number;
  count: number;
  /** neu freigeschaltete Trainingseinheiten */
  trainings: number;
}

/** Dasselbe Foto wurde für diese Art schon einmal als Beleg verwendet. */
export class DuplicatePhotoError extends Error {}

export async function addSighting(speciesId: string, photo: Blob, date: string, place: string): Promise<SightingResult> {
  const sp = SPECIES_BY_ID[speciesId];
  if (!sp) throw new Error('Unbekannte Art');
  // Jede Sichtung braucht ein eigenes Bild als Beleg
  const hash = await photoFingerprint(photo);
  if (state.birds[speciesId]?.sightings.some((s) => s.hash === hash)) throw new DuplicatePhotoError();
  const photoId = uid();
  await savePhoto(photoId, photo);
  // Den Browser bitten, die Sammlung nicht bei Speicherknappheit zu löschen
  void navigator.storage?.persist?.().catch(() => {});
  const sighting: Sighting = { id: uid(), date, place: place.trim() || undefined, photoId, hash };
  const existing = state.birds[speciesId];
  if (!existing) {
    const feathers = RARITY[sp.rarity].feathers;
    const bird: OwnedBird = { id: speciesId, level: 1, xp: 0, trainings: 0, sightings: [sighting] };
    const team = state.team.length < TEAM_SIZE ? [...state.team, speciesId] : state.team;
    commit({ ...state, feathers: state.feathers + feathers, birds: { ...state.birds, [speciesId]: bird }, team });
    return { speciesId, isNew: true, feathers, xp: 0, levelUps: 0, starUp: false, stars: 1, count: 1, trainings: 0 };
  }
  const before = starsFor(existing.sightings.length);
  const sightings = [...existing.sightings, sighting];
  const after = starsFor(sightings.length);
  const grown = applyXp(existing.level, existing.xp, RESIGHT_XP);
  commit({
    ...state,
    feathers: state.feathers + RESIGHT_FEATHERS,
    birds: {
      ...state.birds,
      [speciesId]: { ...existing, sightings, level: grown.level, xp: grown.xp, trainings: existing.trainings + TRAIN_PER_SIGHTING },
    },
  });
  return {
    speciesId, isNew: false, feathers: RESIGHT_FEATHERS, xp: RESIGHT_XP, levelUps: grown.ups,
    starUp: after > before, stars: after, count: sightings.length, trainings: TRAIN_PER_SIGHTING,
  };
}

export async function removeSighting(speciesId: string, sightingId: string) {
  const bird = state.birds[speciesId];
  if (!bird) return;
  const gone = bird.sightings.find((s) => s.id === sightingId);
  if (!gone) return;
  const sightings = bird.sightings.filter((s) => s.id !== sightingId);
  const birds = { ...state.birds };
  let team = state.team;
  if (sightings.length === 0) {
    delete birds[speciesId];
    team = team.filter((id) => id !== speciesId);
  } else {
    // Mit der Sichtung verfallen auch ihre noch nicht genutzten Trainingseinheiten
    birds[speciesId] = { ...bird, sightings, trainings: Math.max(0, bird.trainings - TRAIN_PER_SIGHTING) };
  }
  commit({ ...state, birds, team });
  await deletePhoto(gone.photoId);
}

/**
 * Trainiert einen Vogel. Das geht nur mit einer freien Trainingseinheit – und die gibt es
 * ausschließlich für eine erneute, per Foto belegte Sichtung der Art.
 * Rückgabe: true, wenn trainiert wurde.
 */
export function train(speciesId: string): boolean {
  const bird = state.birds[speciesId];
  if (!bird || bird.trainings <= 0 || bird.level >= MAX_LEVEL || state.feathers < TRAIN_COST) return false;
  const grown = applyXp(bird.level, bird.xp, TRAIN_XP);
  commit({
    ...state,
    feathers: state.feathers - TRAIN_COST,
    birds: { ...state.birds, [speciesId]: { ...bird, level: grown.level, xp: grown.xp, trainings: bird.trainings - 1 } },
  });
  return true;
}

export function toggleTeam(speciesId: string) {
  if (!state.birds[speciesId]) return;
  if (state.team.includes(speciesId)) commit({ ...state, team: state.team.filter((id) => id !== speciesId) });
  else if (state.team.length < TEAM_SIZE) commit({ ...state, team: [...state.team, speciesId] });
}

export function setTeamSlot(slot: number, speciesId: string | null) {
  const team = [...state.team];
  if (speciesId === null) team.splice(slot, 1);
  else {
    const at = team.indexOf(speciesId);
    if (at >= 0) team.splice(at, 1);
    if (slot >= team.length) team.push(speciesId);
    else team[Math.min(slot, team.length)] = speciesId;
  }
  commit({ ...state, team: team.slice(0, TEAM_SIZE) });
}

export function setName(name: string) {
  commit({ ...state, name: name.slice(0, 24) });
}

export interface BattleReward {
  won: boolean;
  feathers: number;
  xp: number;
  ups: { id: string; from: number; to: number }[];
}

export function applyBattle(won: boolean, teamIds: string[], foeAvgLevel: number): BattleReward {
  const xp = Math.round(won ? 50 + 8 * foeAvgLevel : 18 + 3 * foeAvgLevel);
  const feathers = won ? 20 : 6;
  const birds = { ...state.birds };
  const ups: BattleReward['ups'] = [];
  for (const id of teamIds) {
    const b = birds[id];
    if (!b) continue;
    const grown = applyXp(b.level, b.xp, xp);
    if (grown.ups > 0) ups.push({ id, from: b.level, to: grown.level });
    birds[id] = { ...b, level: grown.level, xp: grown.xp };
  }
  commit({
    ...state, birds, feathers: state.feathers + feathers,
    wins: state.wins + (won ? 1 : 0), losses: state.losses + (won ? 0 : 1),
  });
  return { won, feathers, xp, ups };
}

/** Belohnung nach einer Schwarmschlacht: Federn und etwas Erfahrung für alle Vögel. */
export function applySwarm(won: boolean): BattleReward {
  const xp = won ? 12 : 5;
  const feathers = won ? 30 : 10;
  const birds = { ...state.birds };
  const ups: BattleReward['ups'] = [];
  for (const b of Object.values(state.birds)) {
    const grown = applyXp(b.level, b.xp, xp);
    if (grown.ups > 0) ups.push({ id: b.id, from: b.level, to: grown.level });
    birds[b.id] = { ...b, level: grown.level, xp: grown.xp };
  }
  commit({
    ...state, birds, feathers: state.feathers + feathers,
    swarmWins: state.swarmWins + (won ? 1 : 0), swarmLosses: state.swarmLosses + (won ? 0 : 1),
  });
  return { won, feathers, xp, ups };
}

export function replaceSave(raw: unknown) {
  commit(sanitize(raw));
}

export function resetSave() {
  commit(fresh());
}

// ───────── Abgeleitete Werte ─────────

export function scoreOf(save: Save): number {
  return Object.keys(save.birds).reduce((sum, id) => sum + RARITY[SPECIES_BY_ID[id].rarity].points, 0);
}

export function totalSightings(save: Save): number {
  return Object.values(save.birds).reduce((n, b) => n + b.sightings.length, 0);
}

export interface Trophy { id: string; name: string; desc: string; done: boolean; progress: string }

export function trophies(save: Save): Trophy[] {
  const owned = Object.values(save.birds);
  const ids = new Set(owned.map((b) => b.id));
  const count = owned.length;
  const ofType = (t: string) => owned.filter((b) => SPECIES_BY_ID[b.id].type === t).length;
  const ofRarity = (r: number) => owned.filter((b) => SPECIES_BY_ID[b.id].rarity >= r).length;
  const has = (list: string[]) => list.filter((id) => ids.has(id)).length;
  const maxLevel = owned.reduce((m, b) => Math.max(m, b.level), 0);
  const maxSight = owned.reduce((m, b) => Math.max(m, b.sightings.length), 0);
  const sight = totalSightings(save);
  const tits = ['kohlmeise', 'blaumeise', 'tannenmeise', 'haubenmeise', 'schwanzmeise'];
  const total = SPECIES.length;
  const t = (id: string, name: string, desc: string, have: number, need: number): Trophy => ({
    id, name, desc, done: have >= need, progress: `${Math.min(have, need)}/${need}`,
  });
  return [
    t('first', 'Erste Feder', 'Entdecke deine erste Art', count, 1),
    t('ten', 'Zehnerschwarm', 'Entdecke 10 Arten', count, 10),
    t('quarter', 'Artenkenner', 'Entdecke 25 Arten', count, 25),
    t('half', 'Halbzeit', 'Entdecke 50 Arten', count, 50),
    t('all', 'Vollständig', `Entdecke alle ${total} Arten`, count, total),
    t('rare', 'Seltener Fund', 'Entdecke eine seltene Art', ofRarity(3), 1),
    t('epic', 'Glückstag', 'Entdecke eine sehr seltene Art', ofRarity(4), 1),
    t('legend', 'Legende', 'Entdecke eine legendäre Art', ofRarity(5), 1),
    t('tits', 'Meisenknödel', 'Entdecke alle fünf Meisen', has(tits), tits.length),
    t('owls', 'Nachtschwärmer', 'Entdecke 3 Nachtvögel', ofType('nacht'), 3),
    t('raptors', 'Greifvogelkenner', 'Entdecke 5 Greifvögel', ofType('greif'), 5),
    t('water', 'Wasserratte', 'Entdecke 8 Wasservögel', ofType('wasser'), 8),
    t('corvids', 'Rabenbande', 'Entdecke 4 Rabenvögel', ofType('rabe'), 4),
    t('regular', 'Stammgast', 'Sichte eine Art 6-mal', maxSight, 6),
    t('diligent', 'Fleißiger Beobachter', 'Sammle 50 Sichtungen', sight, 50),
    t('win', 'Erster Sieg', 'Gewinne einen Kampf', save.wins, 1),
    t('pro', 'Arena-Profi', 'Gewinne 10 Kämpfe', save.wins, 10),
    t('coach', 'Trainer', 'Bringe einen Vogel auf Stufe 10', maxLevel, 10),
    t('swarm', 'Schwarmführer', 'Gewinne eine Schwarmschlacht', save.swarmWins, 1),
    t('swarm5', 'Herr der Lüfte', 'Gewinne 5 Schwarmschlachten', save.swarmWins, 5),
  ];
}
