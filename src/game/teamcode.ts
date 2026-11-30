import { SPECIES_BY_ID } from '../data/species';
import type { SideSetup } from './battle';
import { MAX_LEVEL, starsFor, TEAM_SIZE } from './progression';
import type { Save } from './store';

// Ein Team-Code ist ein kurzer Text, den man Freunden schickt. Er enthält nur
// Spielername, Arten, Stufen und Sterne – keine Fotos und keine Orte.

const PREFIX = 'SW1-';

function toB64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(code: string): string {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function teamOf(save: Save): SideSetup {
  return {
    name: save.name || 'Du',
    team: save.team
      .filter((id) => save.birds[id])
      .map((id) => ({ id, level: save.birds[id].level, stars: starsFor(save.birds[id].sightings.length) })),
  };
}

export function encodeTeam(side: SideSetup): string {
  const parts = [side.name.replace(/\|/g, ' ').slice(0, 20), ...side.team.map((t) => `${t.id}.${t.level}.${t.stars}`)];
  return PREFIX + toB64Url(parts.join('|'));
}

export function decodeTeam(input: string): SideSetup | null {
  try {
    let code = input.trim();
    const hashAt = code.indexOf('duell=');
    if (hashAt >= 0) code = code.slice(hashAt + 6);
    code = decodeURIComponent(code).trim();
    if (!code.startsWith(PREFIX)) return null;
    const [name, ...rest] = fromB64Url(code.slice(PREFIX.length)).split('|');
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
      .filter((t): t is NonNullable<typeof t> => t !== null);
    if (team.length === 0) return null;
    return { name: (name || 'Freund').slice(0, 20), team };
  } catch {
    return null;
  }
}

export function challengeLink(code: string): string {
  return `${location.origin}${location.pathname}#duell=${code}`;
}
