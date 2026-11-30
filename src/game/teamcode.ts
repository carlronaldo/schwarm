import { SPECIES, SPECIES_BY_ID } from '../data/species';
import type { FighterSetup, SideSetup } from './battle';
import { MAX_LEVEL, starsFor, TEAM_SIZE } from './progression';
import type { Save } from './store';
import { MAX_PER_SPECIES, MAX_UNITS, swarmOf, type SwarmEntry, type SwarmSetup } from './swarm';

// Eine Herausforderung ist ein kurzer Text (oder Link), den man Freunden schickt.
// Sie enthält nur Spielername sowie Arten, Stufen, Sterne und Anzahl der Vögel –
// keine Fotos und keine Orte. Daraus lassen sich Duell-Team und Schwarm nachbauen.

const V1 = 'SW1-'; // nur Duell-Team (erste Version)
const V2 = 'SW2-'; // Duell-Team und ganzer Schwarm

export interface Challenge {
  name: string;
  team: SideSetup;
  swarm: SwarmSetup;
}

function toB64Url(bytes: Uint8Array): string {
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(code: string): Uint8Array {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

// Jede Art bekommt eine feste Kennzahl (2 Bytes), abgeleitet aus ihrer Kennung.
// So bleiben Codes kurz und hängen nicht von der Reihenfolge in der Artenliste ab.
const CODE_OF = new Map<string, number>();
const ID_OF = new Map<number, string>();
for (const id of SPECIES.map((s) => s.id).sort()) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  let code = ((h >>> 16) ^ h) & 0xffff;
  while (ID_OF.has(code)) code = (code + 1) & 0xffff;
  CODE_OF.set(id, code);
  ID_OF.set(code, id);
}

export function teamOf(save: Save): SideSetup {
  return {
    name: save.name || 'Du',
    team: save.team
      .filter((id) => save.birds[id])
      .map((id) => ({ id, level: save.birds[id].level, stars: starsFor(save.birds[id].sightings.length) })),
  };
}

export function encodeChallenge(save: Save): string {
  const swarm = swarmOf(save).birds;
  const name = new TextEncoder().encode((save.name || 'Freund').slice(0, 20));
  const team = save.team.map((id) => swarm.findIndex((b) => b.id === id)).filter((i) => i >= 0);
  const bytes = new Uint8Array(1 + name.length + 1 + swarm.length * 4 + 1 + team.length);
  let at = 0;
  bytes[at++] = name.length;
  bytes.set(name, at);
  at += name.length;
  bytes[at++] = swarm.length;
  for (const b of swarm) {
    const code = CODE_OF.get(b.id)!;
    bytes[at++] = code >> 8;
    bytes[at++] = code & 0xff;
    bytes[at++] = b.level;
    bytes[at++] = (b.count << 3) | b.stars;
  }
  bytes[at++] = team.length;
  for (const i of team) bytes[at++] = i;
  return V2 + toB64Url(bytes);
}

function decodeV2(payload: string): Challenge | null {
  const bytes = fromB64Url(payload);
  let at = 0;
  const nameLen = bytes[at++];
  const name = new TextDecoder().decode(bytes.slice(at, at + nameLen)).slice(0, 20) || 'Freund';
  at += nameLen;
  const n = bytes[at++];
  const birds: SwarmEntry[] = [];
  let room = MAX_UNITS;
  for (let i = 0; i < n; i++) {
    const id = ID_OF.get((bytes[at] << 8) | bytes[at + 1]);
    const level = bytes[at + 2];
    const packed = bytes[at + 3];
    at += 4;
    if (!id || birds.some((b) => b.id === id)) continue;
    const count = Math.min(room, MAX_PER_SPECIES, Math.max(1, packed >> 3));
    if (count <= 0) continue;
    room -= count;
    birds.push({ id, level: Math.min(MAX_LEVEL, Math.max(1, level || 1)), stars: Math.min(5, Math.max(1, packed & 7)), count });
  }
  if (birds.length === 0) return null;
  const teamLen = Math.min(TEAM_SIZE, bytes[at++] ?? 0);
  const team: FighterSetup[] = [];
  for (let i = 0; i < teamLen; i++) {
    const b = birds[bytes[at++]];
    if (b && !team.some((t) => t.id === b.id)) team.push({ id: b.id, level: b.level, stars: b.stars });
  }
  if (team.length === 0) birds.slice(0, TEAM_SIZE).forEach((b) => team.push({ id: b.id, level: b.level, stars: b.stars }));
  return { name, team: { name, team }, swarm: { name, birds } };
}

function decodeV1(payload: string): Challenge | null {
  const [rawName, ...rest] = new TextDecoder().decode(fromB64Url(payload)).split('|');
  const team = rest
    .slice(0, TEAM_SIZE)
    .map((p) => {
      const [id, level, stars] = p.split('.');
      if (!SPECIES_BY_ID[id]) return null;
      return {
        id,
        level: Math.min(MAX_LEVEL, Math.max(1, Math.floor(Number(level)) || 1)),
        stars: Math.min(5, Math.max(1, Math.floor(Number(stars)) || 1)),
      };
    })
    .filter((t): t is FighterSetup => t !== null);
  if (team.length === 0) return null;
  const name = (rawName || 'Freund').slice(0, 20);
  return { name, team: { name, team }, swarm: { name, birds: team.map((t) => ({ ...t, count: 1 })) } };
}

export function decodeChallenge(input: string): Challenge | null {
  try {
    let code = input.trim();
    const hashAt = code.indexOf('duell=');
    if (hashAt >= 0) code = code.slice(hashAt + 6);
    code = decodeURIComponent(code).trim();
    if (code.startsWith(V2)) return decodeV2(code.slice(V2.length));
    if (code.startsWith(V1)) return decodeV1(code.slice(V1.length));
    return null;
  } catch {
    return null;
  }
}

export function challengeLink(code: string): string {
  return `${location.origin}${location.pathname}#duell=${code}`;
}
