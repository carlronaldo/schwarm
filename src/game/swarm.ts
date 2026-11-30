import { SPECIES, SPECIES_BY_ID, type Species } from '../data/species';
import { effectiveness, type BirdType } from '../data/types';
import { growth, starsFor, statsOf } from './progression';
import type { Save } from './store';

// Schwarmschlacht: Alle gesammelten Vögel treten gemeinsam an – jede Sichtung (jedes
// Foto) ist ein Vogel. Die Schlacht läuft von selbst; man wählt vorher eine Taktik
// und darf einmal den Schlachtruf einsetzen.

export interface SwarmEntry { id: string; level: number; stars: number; count: number }
export interface SwarmSetup { name: string; birds: SwarmEntry[] }
export type Tactic = 'sturm' | 'linie' | 'zange';
export type SideId = 0 | 1;

export const MAX_PER_SPECIES = 6;
export const MAX_UNITS = 120;
export const FIELD_W = 60;
export const FIELD_D = 100;
const TIME_LIMIT = 80;

export const TACTICS: Record<Tactic, { name: string; desc: string }> = {
  sturm: { name: 'Sturm', desc: 'Alle stürzen sich sofort auf den Gegner: mehr Tempo, und der erste Treffer sitzt deutlich härter.' },
  linie: { name: 'Linie', desc: 'Geschlossen vorrücken: Alle stecken etwas weniger ein, Fernkämpfer reichen weiter. Lohnt sich mit vielen Fernkämpfern.' },
  zange: { name: 'Zange', desc: 'Sturzjäger, Flitzer und Lautlosjäger umfliegen die Flanken und fallen dem Gegner in den Rücken. Lohnt sich mit vielen schnellen Vögeln.' },
};

export interface Role {
  name: string;
  desc: string;
  /** Reichweite in Feld-Einheiten (über 8 = Fernangriff) */
  range: number;
  speed: number;
  /** Sekunden zwischen zwei Angriffen */
  interval: number;
  power: number;
  /** Aufstellung: 0 = vorderste Reihe */
  front: number;
}

/** Jeder Typ hat in der Schlacht eine eigene Aufgabe. */
export const ROLES: Record<BirdType, Role> = {
  wasser: { name: 'Bollwerk', desc: 'Hält die Front und steckt ein Viertel weniger Schaden ein.', range: 5, speed: 0.8, interval: 1.35, power: 36, front: 0 },
  wald: { name: 'Hacker', desc: 'Hackt fast doppelt so schnell zu wie alle anderen.', range: 5, speed: 1, interval: 0.75, power: 24, front: 1 },
  rabe: { name: 'Anführer', desc: 'Verbündete in seiner Nähe treffen härter.', range: 5, speed: 1, interval: 1.15, power: 36, front: 1 },
  greif: { name: 'Sturzjäger', desc: 'Jagt die hinteren Reihen. Der erste Treffer auf jedes neue Ziel zählt doppelt.', range: 5, speed: 1.25, interval: 1.3, power: 44, front: 2 },
  nacht: { name: 'Lautlosjäger', desc: 'Anfangs unsichtbar. Der erste Treffer aus dem Hinterhalt zählt doppelt.', range: 5, speed: 1.05, interval: 1.3, power: 42, front: 2 },
  luft: { name: 'Flitzer', desc: 'Blitzschnell und weicht etwa jedem dritten Treffer aus.', range: 5, speed: 1.55, interval: 1, power: 30, front: 2 },
  pracht: { name: 'Blender', desc: 'Blendet Gegner aus mittlerer Entfernung – sie schlagen dann langsamer zu.', range: 14, speed: 0.95, interval: 1.3, power: 30, front: 3 },
  saenger: { name: 'Fernkämpfer', desc: 'Schmettert Töne aus sicherer Entfernung.', range: 26, speed: 0.9, interval: 1.25, power: 26, front: 4 },
};

const FAST: BirdType[] = ['greif', 'luft', 'nacht'];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// ───────── Schwärme zusammenstellen ─────────

export function swarmOf(save: Save): SwarmSetup {
  let birds = Object.values(save.birds).map((b) => ({
    id: b.id, level: b.level, stars: starsFor(b.sightings.length), count: Math.min(MAX_PER_SPECIES, b.sightings.length),
  }));
  birds.sort((a, b) => b.level - a.level || a.id.localeCompare(b.id));
  // Obergrenze einhalten: die stärksten zuerst
  let room = MAX_UNITS;
  birds = birds
    .map((b) => {
      const count = Math.min(b.count, room);
      room -= count;
      return { ...b, count };
    })
    .filter((b) => b.count > 0);
  return { name: save.name || 'Du', birds };
}

export function unitCount(s: SwarmSetup): number {
  return s.birds.reduce((n, b) => n + b.count, 0);
}

/** Grobe Kampfkraft als eine Zahl – zum Vergleichen zweier Schwärme. */
export function strength(s: SwarmSetup): number {
  let sum = 0;
  for (const b of s.birds) {
    const st = statsOf(SPECIES_BY_ID[b.id], b.level, b.stars);
    sum += b.count * (st.hp / 2 + st.atk + st.def + st.spd / 2);
  }
  return Math.round(sum / 10);
}

export function rolesOf(s: SwarmSetup): { type: BirdType; count: number }[] {
  const map = new Map<BirdType, number>();
  for (const b of s.birds) {
    const t = SPECIES_BY_ID[b.id].type;
    map.set(t, (map.get(t) ?? 0) + b.count);
  }
  return [...map.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count);
}

export function avgLevel(s: SwarmSetup): number {
  const n = unitCount(s);
  return n ? s.birds.reduce((sum, b) => sum + b.level * b.count, 0) / n : 1;
}

/** Wilder Gegner in ähnlicher Größe und Stärke wie der eigene Schwarm. */
export function wildSwarm(units: number, level: number): SwarmSetup {
  const want = clamp(Math.round(units * (0.85 + Math.random() * 0.22)), 2, MAX_UNITS);
  const maxRarity = level >= 10 ? 5 : level >= 5 ? 4 : 3;
  const birds: SwarmEntry[] = [];
  const used = new Set<string>();
  let total = 0;
  let guard = 0;
  while (total < want && guard++ < 4000) {
    const sp = SPECIES[Math.floor(Math.random() * SPECIES.length)];
    if (used.has(sp.id) || sp.rarity > maxRarity || Math.random() > 1 / sp.rarity) continue;
    used.add(sp.id);
    const count = Math.min(want - total, 1 + Math.floor(Math.random() * (sp.rarity <= 2 ? 4 : 2)));
    birds.push({ id: sp.id, level: Math.max(1, Math.round(level + Math.random() * 2 - 1.2)), stars: 1, count });
    total += count;
    if (used.size >= SPECIES.length) break;
  }
  const names = ['Wilder Schwarm', 'Zugvogel-Geschwader', 'Heckenbande', 'Uferkolonie', 'Waldrand-Trupp', 'Morgenchor'];
  return { name: names[Math.floor(Math.random() * names.length)], birds };
}

export function pickTactic(s: SwarmSetup): Tactic {
  const n = unitCount(s) || 1;
  const share = (types: BirdType[]) => rolesOf(s).filter((r) => types.includes(r.type)).reduce((a, r) => a + r.count, 0) / n;
  const weights: [Tactic, number][] = [
    ['sturm', 1],
    ['linie', 0.7 + share(['saenger', 'pracht', 'wasser']) * 1.5],
    ['zange', 0.5 + share(FAST) * 2.5],
  ];
  let roll = Math.random() * weights.reduce((a, w) => a + w[1], 0);
  for (const [t, w] of weights) if ((roll -= w) <= 0) return t;
  return 'sturm';
}

// ───────── Die Schlacht ─────────

export interface Unit {
  uid: number;
  side: SideId;
  sp: Species;
  type: BirdType;
  role: Role;
  level: number;
  maxHp: number; hp: number; atk: number; def: number; spd: number;
  range: number;
  x: number; y: number; vx: number; vy: number;
  /** Flughöhe und Flügelschlag-Versatz (nur für die Darstellung) */
  alt: number; phase: number;
  target: Unit | null;
  retarget: number;
  cd: number;
  /** nächster Treffer ist der erste auf dieses Ziel */
  fresh: boolean;
  /** hat in dieser Schlacht schon einmal zugeschlagen */
  struck: boolean;
  stealth: number;
  dazzled: number;
  waypoint: { x: number; y: number } | null;
  lunge: number;
  hit: number;
  dodge: number;
  /** -1 = fliegt; sonst Sekunden seit dem Ausscheiden */
  dead: number;
}

export interface Shot { x: number; y: number; from: Unit; target: Unit; dmg: number }
export interface Puff { x: number; y: number; alt: number; vx: number; vy: number; va: number; life: number; color: string }

export class SwarmBattle {
  units: Unit[] = [];
  shots: Shot[] = [];
  puffs: Puff[] = [];
  time = 0;
  winner: SideId | null = null;
  names: [string, string];
  tactics: [Tactic, Tactic];
  /** verbleibende Sekunden des Schlachtrufs */
  rally: [number, number] = [0, 0];
  rallyUsed: [boolean, boolean] = [false, false];
  started: [number, number] = [0, 0];
  private totalHp: [number, number] = [0, 0];
  private dealt: [Map<string, number>, Map<string, number>] = [new Map(), new Map()];
  private aiRallyAt = 7 + Math.random() * 10;
  private nextUid = 1;

  constructor(a: SwarmSetup, b: SwarmSetup, tactics: [Tactic, Tactic]) {
    this.names = [a.name, b.name];
    this.tactics = tactics;
    this.deploy(0, a);
    this.deploy(1, b);
  }

  private deploy(side: SideId, setup: SwarmSetup) {
    const list: Unit[] = [];
    for (const b of setup.birds) {
      const sp = SPECIES_BY_ID[b.id];
      if (!sp) continue;
      const st = statsOf(sp, b.level, b.stars);
      const role = ROLES[sp.type];
      for (let i = 0; i < b.count; i++) {
        list.push({
          uid: this.nextUid++, side, sp, type: sp.type, role, level: b.level,
          maxHp: st.hp, hp: st.hp, atk: st.atk, def: st.def, spd: st.spd,
          range: role.range * (this.tactics[side] === 'linie' && role.range > 8 ? 1.1 : 1),
          x: 0, y: 0, vx: 0, vy: 0,
          alt: 2.5 + Math.random() * 3.5, phase: Math.random() * 10,
          target: null, retarget: Math.random() * 0.5, cd: 0.4 + Math.random() * 0.8,
          fresh: true, struck: false,
          stealth: sp.type === 'nacht' ? 5 : 0, dazzled: 0, waypoint: null,
          lunge: 0, hit: 0, dodge: 0, dead: -1,
        });
      }
    }
    // Aufstellung in Reihen: Bollwerke vorn, Fernkämpfer hinten
    list.sort((p, q) => p.role.front - q.role.front || Math.random() - 0.5);
    const n = list.length;
    const perRow = clamp(Math.ceil(Math.sqrt(n * 1.4)), 4, 10);
    const rows = Math.ceil(n / perRow);
    const rowGap = Math.min(4.6, 21 / Math.max(1, rows));
    const dir = side === 0 ? 1 : -1;
    const frontY = FIELD_D / 2 + dir * 27;
    list.forEach((u, i) => {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, n - row * perRow);
      const col = i % perRow;
      const gap = Math.min(5.8, 54 / perRow);
      u.x = FIELD_W / 2 + (col - (inRow - 1) / 2) * gap + (Math.random() - 0.5) * 1.2;
      u.y = frontY + dir * row * rowGap + (Math.random() - 0.5) * 1.2;
      if (this.tactics[side] === 'zange' && FAST.includes(u.type)) {
        u.waypoint = { x: u.x < FIELD_W / 2 ? 4 : FIELD_W - 4, y: FIELD_D / 2 - dir * 33 };
      }
    });
    this.units.push(...list);
    this.started[side] = n;
    this.totalHp[side] = list.reduce((s, u) => s + u.maxHp, 0);
  }

  alive(side: SideId): number {
    let n = 0;
    for (const u of this.units) if (u.side === side && u.dead < 0) n++;
    return n;
  }

  /** Anteil der verbliebenen Ausdauer eines Schwarms (0…1) */
  hpShare(side: SideId): number {
    let hp = 0;
    for (const u of this.units) if (u.side === side && u.dead < 0) hp += u.hp;
    return this.totalHp[side] ? hp / this.totalHp[side] : 0;
  }

  /** Die Art, die für eine Seite am meisten Schaden angerichtet hat. */
  hero(side: SideId): { sp: Species; dealt: number } | null {
    let best: { sp: Species; dealt: number } | null = null;
    for (const [id, dealt] of this.dealt[side]) if (!best || dealt > best.dealt) best = { sp: SPECIES_BY_ID[id], dealt: Math.round(dealt) };
    return best;
  }

  useRally(side: SideId): boolean {
    if (this.rallyUsed[side] || this.winner !== null) return false;
    this.rallyUsed[side] = true;
    this.rally[side] = 6;
    return true;
  }

  private pickTarget(u: Unit, alive: Unit[]) {
    const hunter = u.type === 'greif' || u.type === 'nacht' || (this.tactics[u.side] === 'zange' && FAST.includes(u.type));
    let best: Unit | null = null;
    let bestScore = Infinity;
    for (const e of alive) {
      if (e.side === u.side || e.stealth > 0) continue;
      let score = Math.hypot(e.x - u.x, e.y - u.y);
      if (effectiveness(u.type, e.type) > 1) score *= 0.8;
      if (hunter && (e.type === 'saenger' || e.type === 'pracht')) score *= this.tactics[u.side] === 'zange' ? 0.4 : 0.55;
      if (e === u.target) score *= 0.85;
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }
    if (best !== u.target) u.fresh = true;
    u.target = best;
  }

  private damage(u: Unit, t: Unit, alive: Unit[]): number {
    const ratio = clamp(Math.pow(u.atk / t.def, 0.8), 0.5, 2);
    let dmg = 0.4 * u.role.power * ratio * growth(u.level) * effectiveness(u.type, t.type) * (0.9 + Math.random() * 0.2);
    let bonus = 1;
    if (u.type === 'greif' && u.fresh) bonus *= 2;
    if (u.type === 'nacht' && !u.struck) bonus *= 2;
    if (this.tactics[u.side] === 'sturm' && !u.struck) bonus *= 1.7;
    // Zange: Wer die Flanke umflogen hat, trifft beim ersten Angriff in den Rücken
    const flanker = this.tactics[u.side] === 'zange' && FAST.includes(u.type);
    if (flanker && !u.struck) bonus *= 1.8;
    dmg *= Math.min(bonus, 2.5);
    if (flanker) dmg *= 1.2;
    // Je länger die Schlacht dauert, desto härter die Treffer – so zieht sich kein Endkampf endlos hin
    dmg *= 1 + Math.max(0, this.time - 35) * 0.04;
    // Anführer in der Nähe?
    for (const a of alive) {
      if (a !== u && a.side === u.side && a.type === 'rabe' && Math.hypot(a.x - u.x, a.y - u.y) < 12) {
        dmg *= 1.15;
        break;
      }
    }
    return dmg;
  }

  private strike(from: Unit, t: Unit, dmg: number) {
    if (t.dead >= 0) return;
    if (t.type === 'luft' && Math.random() < 0.3) {
      t.dodge = 0.35;
      return;
    }
    if (t.type === 'wasser') dmg *= 0.75;
    const flanker = this.tactics[from.side] === 'zange' && FAST.includes(from.type);
    if (this.tactics[t.side] === 'linie' && !flanker) dmg *= 0.94; // von hinten hilft die Deckung nicht
    if (t.waypoint) dmg *= 0.55; // im weiten Bogen schwer zu treffen
    dmg = Math.max(1, Math.round(dmg));
    t.hp -= dmg;
    t.hit = 0.16;
    this.dealt[from.side].set(from.sp.id, (this.dealt[from.side].get(from.sp.id) ?? 0) + dmg);
    if (from.type === 'pracht') t.dazzled = 3;
    if (t.hp <= 0) {
      t.hp = 0;
      t.dead = 0;
      for (let i = 0; i < 6; i++) {
        this.puffs.push({
          x: t.x, y: t.y, alt: t.alt, vx: (Math.random() - 0.5) * 9, vy: (Math.random() - 0.5) * 5,
          va: 2 + Math.random() * 5, life: 0.9 + Math.random() * 0.5, color: i % 2 ? t.sp.c.back : t.sp.c.belly,
        });
      }
    }
  }

  step(dt: number) {
    // Effekte laufen auch nach dem Ende weiter
    for (const p of this.puffs) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alt += p.va * dt;
      p.va -= 9 * dt;
    }
    this.puffs = this.puffs.filter((p) => p.life > 0 && p.alt > -0.5);
    for (const u of this.units) {
      if (u.dead >= 0) u.dead += dt;
      u.hit = Math.max(0, u.hit - dt);
      u.lunge = Math.max(0, u.lunge - dt);
      u.dodge = Math.max(0, u.dodge - dt);
    }
    this.units = this.units.filter((u) => u.dead < 0.9);
    if (this.winner !== null) return;

    this.time += dt;
    this.rally[0] = Math.max(0, this.rally[0] - dt);
    this.rally[1] = Math.max(0, this.rally[1] - dt);
    if (!this.rallyUsed[1] && (this.time > this.aiRallyAt || this.alive(1) < this.started[1] * 0.55)) this.useRally(1);

    const alive = this.units.filter((u) => u.dead < 0);

    for (const u of alive) {
      u.stealth = Math.max(0, u.stealth - dt);
      u.dazzled = Math.max(0, u.dazzled - dt);
      u.cd -= dt;
      u.retarget -= dt;
      if (!u.target || u.target.dead >= 0 || u.target.stealth > 0 || u.retarget <= 0) {
        this.pickTarget(u, alive);
        u.retarget = 0.45 + Math.random() * 0.3;
      }

      const tactic = this.tactics[u.side];
      const speed = (5 + u.spd / 11) * u.role.speed * (tactic === 'sturm' ? 1.15 : 1) * (this.rally[u.side] > 0 ? 1.2 : 1)
        * (u.waypoint ? 1.5 : 1);
      let dx = 0;
      let dy = 0;
      const t = u.target;
      const dist = t ? Math.hypot(t.x - u.x, t.y - u.y) : Infinity;

      if (u.waypoint) {
        const wx = u.waypoint.x - u.x;
        const wy = u.waypoint.y - u.y;
        const wd = Math.hypot(wx, wy);
        if (wd < 5 || dist < 6) u.waypoint = null;
        else {
          dx = (wx / wd) * speed;
          dy = (wy / wd) * speed;
        }
      } else if (t) {
        // Richtung zum Ziel. Stehen beide exakt am selben Punkt (etwa in der Feldecke), zählt eine Zufallsrichtung.
        const angle = Math.random() * Math.PI * 2;
        const nx = dist > 0.001 ? (t.x - u.x) / dist : Math.cos(angle);
        const ny = dist > 0.001 ? (t.y - u.y) / dist : Math.sin(angle);
        if (dist > u.range * 0.92) {
          dx = nx * speed;
          dy = ny * speed;
        } else if (u.range > 8 && dist < u.range * 0.4) {
          dx = -nx * speed * 0.55;
          dy = -ny * speed * 0.55;
        }
        if (dist <= u.range && u.cd <= 0) {
          u.cd = u.role.interval * (1.15 - u.spd / 400) * (u.dazzled > 0 ? 1.5 : 1) / (this.rally[u.side] > 0 ? 1.3 : 1)
            * (0.9 + Math.random() * 0.2);
          u.stealth = 0;
          const dmg = this.damage(u, t, alive);
          u.fresh = false;
          u.struck = true;
          if (u.range > 8) this.shots.push({ x: u.x, y: u.y, from: u, target: t, dmg });
          else {
            u.lunge = 0.2;
            this.strike(u, t, dmg);
          }
        }
      }
      const k = Math.min(1, dt * 6);
      u.vx += (dx - u.vx) * k;
      u.vy += (dy - u.vy) * k;
      u.x = clamp(u.x + u.vx * dt, 1.5, FIELD_W - 1.5);
      u.y = clamp(u.y + u.vy * dt, 1.5, FIELD_D - 1.5);
    }

    // Abstand halten, damit sich Verbündete nicht stapeln
    for (let i = 0; i < alive.length; i++) {
      const a = alive[i];
      for (let j = i + 1; j < alive.length; j++) {
        const b = alive[j];
        if (a.side !== b.side) continue;
        const ox = b.x - a.x;
        const oy = b.y - a.y;
        const d2 = ox * ox + oy * oy;
        if (d2 > 19.36) continue;
        if (d2 < 0.0001) {
          // exakt übereinander: mit einem kleinen Zufallsschubs trennen
          a.x += (Math.random() - 0.5) * 0.4;
          a.y += (Math.random() - 0.5) * 0.4;
          continue;
        }
        const d = Math.sqrt(d2);
        const push = ((4.4 - d) / d) * 0.5;
        a.x -= ox * push;
        a.y -= oy * push;
        b.x += ox * push;
        b.y += oy * push;
      }
    }

    // Nach dem Auseinanderschieben wieder ins Feld holen
    for (const u of alive) {
      u.x = clamp(u.x, 1.5, FIELD_W - 1.5);
      u.y = clamp(u.y, 1.5, FIELD_D - 1.5);
    }

    // Fernangriffe fliegen ihrem Ziel nach
    for (const s of this.shots) {
      const ox = s.target.x - s.x;
      const oy = s.target.y - s.y;
      const d = Math.hypot(ox, oy);
      const stepLen = 46 * dt;
      if (s.target.dead >= 0) s.dmg = 0;
      else if (d <= stepLen + 1) {
        this.strike(s.from, s.target, s.dmg);
        s.dmg = 0;
      } else {
        s.x += (ox / d) * stepLen;
        s.y += (oy / d) * stepLen;
      }
    }
    this.shots = this.shots.filter((s) => s.dmg > 0);

    const a = this.alive(0);
    const b = this.alive(1);
    if (a === 0 || b === 0) this.winner = a === 0 ? 1 : 0;
    else if (this.time >= TIME_LIMIT) this.winner = this.hpShare(0) > this.hpShare(1) ? 0 : 1;
    if (this.winner !== null) this.shots = [];
  }

  get timeLeft(): number {
    return Math.max(0, TIME_LIMIT - this.time);
  }
}
