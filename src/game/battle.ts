import { SPECIES, SPECIES_BY_ID, type Species } from '../data/species';
import { effectiveness, MOVE_UNLOCK, movesFor, type Move, type StatKey } from '../data/types';
import { growth, statsOf } from './progression';

export interface FighterSetup { id: string; level: number; stars: number }
export interface SideSetup { name: string; team: FighterSetup[] }

export interface Fighter {
  sp: Species;
  level: number;
  stars: number;
  maxHp: number;
  hp: number;
  base: Record<StatKey, number>;
  stage: Record<StatKey, number>;
  moves: Move[];
  heals: number;
}

export interface Side { name: string; team: Fighter[]; active: number }

export type Action = { kind: 'move'; move: number } | { kind: 'switch'; to: number };
export type SideId = 0 | 1;

/** Ein Schritt des Kampfverlaufs, den die Oberfläche nacheinander abspielt. */
export type Ev =
  | { k: 'text'; text: string }
  | { k: 'use'; side: SideId; text: string; attack: boolean }
  | { k: 'hp'; side: SideId; idx: number; hp: number; hurt: boolean; text?: string }
  | { k: 'faint'; side: SideId; text: string }
  | { k: 'switch'; side: SideId; to: number; text: string }
  | { k: 'stat'; side: SideId; text: string };

const STAT_NAME: Record<StatKey, string> = { atk: 'Kraft', def: 'Schutz', spd: 'Tempo' };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function makeFighter(f: FighterSetup): Fighter {
  const sp = SPECIES_BY_ID[f.id];
  const st = statsOf(sp, f.level, f.stars);
  return {
    sp, level: f.level, stars: f.stars, maxHp: st.hp, hp: st.hp,
    base: { atk: st.atk, def: st.def, spd: st.spd },
    stage: { atk: 0, def: 0, spd: 0 },
    moves: movesFor(sp.type).filter((_, i) => f.level >= MOVE_UNLOCK[i]),
    heals: 2,
  };
}

export class Battle {
  sides: [Side, Side];

  constructor(a: SideSetup, b: SideSetup) {
    this.sides = [
      { name: a.name, team: a.team.map(makeFighter), active: 0 },
      { name: b.name, team: b.team.map(makeFighter), active: 0 },
    ];
  }

  active(s: SideId): Fighter {
    return this.sides[s].team[this.sides[s].active];
  }

  label(s: SideId): string {
    const f = this.active(s);
    return s === 0 ? f.sp.de : `Gegner-${f.sp.de}`;
  }

  stat(f: Fighter, key: StatKey): number {
    const st = f.stage[key];
    return f.base[key] * (st >= 0 ? 1 + 0.3 * st : 1 / (1 + 0.3 * -st));
  }

  aliveCount(s: SideId): number {
    return this.sides[s].team.filter((f) => f.hp > 0).length;
  }

  winner(): SideId | null {
    if (this.aliveCount(1) === 0) return 0;
    if (this.aliveCount(0) === 0) return 1;
    return null;
  }

  needsReplace(s: SideId): boolean {
    return this.active(s).hp <= 0 && this.aliveCount(s) > 0;
  }

  canSwitch(s: SideId): boolean {
    return this.sides[s].team.some((f, i) => i !== this.sides[s].active && f.hp > 0);
  }

  private doSwitch(s: SideId, to: number, ev: Ev[], forced: boolean) {
    const side = this.sides[s];
    const out = this.active(s);
    if (to === side.active || !side.team[to] || side.team[to].hp <= 0) return;
    out.stage = { atk: 0, def: 0, spd: 0 };
    side.active = to;
    const inn = side.team[to].sp.de;
    const who = s === 0 ? '' : 'Gegner: ';
    ev.push({
      k: 'switch', side: s, to,
      text: forced ? `${who}${inn} landet im Ring!` : `${who}${out.sp.de} fliegt zurück – ${inn} landet!`,
    });
  }

  replace(s: SideId, to: number): Ev[] {
    const ev: Ev[] = [];
    this.doSwitch(s, to, ev, true);
    return ev;
  }

  private doMove(s: SideId, move: Move, ev: Ev[]) {
    const o = (1 - s) as SideId;
    const me = this.active(s);
    const foe = this.active(o);
    const fx = move.effect;
    ev.push({ k: 'use', side: s, attack: !fx, text: `${this.label(s)} setzt ${move.name} ein!` });

    if (fx?.kind === 'heal') {
      if (me.heals <= 0 || me.hp >= me.maxHp) {
        ev.push({ k: 'text', text: 'Aber das bringt gerade nichts.' });
        return;
      }
      me.heals--;
      me.hp = Math.min(me.maxHp, me.hp + Math.round(me.maxHp * fx.pct));
      ev.push({ k: 'hp', side: s, idx: this.sides[s].active, hp: me.hp, hurt: false, text: `${this.label(s)} schöpft neue Kraft.` });
      return;
    }

    if (fx?.kind === 'stat') {
      const targetSide = fx.target === 'self' ? s : o;
      const target = this.active(targetSide);
      const before = target.stage[fx.stat];
      target.stage[fx.stat] = clamp(before + fx.stages, -3, 3);
      if (target.stage[fx.stat] === before) {
        ev.push({ k: 'text', text: 'Mehr geht nicht.' });
        return;
      }
      const dir = fx.stages > 0 ? (fx.stages > 1 ? 'steigt deutlich' : 'steigt') : 'sinkt';
      ev.push({ k: 'stat', side: targetSide, text: `${STAT_NAME[fx.stat]} von ${this.label(targetSide)} ${dir}!` });
      return;
    }

    // Tempo zählt doppelt: Wer schneller ist, weicht öfter aus und landet häufiger Volltreffer.
    const edge = clamp(this.stat(foe, 'spd') / this.stat(me, 'spd'), 0.5, 2);
    const hitChance = move.acc * (edge > 1 ? 1 - Math.min(0.24, (edge - 1) * 0.4) : 1);
    if (Math.random() * 100 >= hitChance) {
      ev.push({ k: 'text', text: `${this.label(o)} weicht aus!` });
      return;
    }
    const eff = move.type === 'neutral' ? 1 : effectiveness(move.type, foe.sp.type);
    const stab = move.type === me.sp.type ? 1.2 : 1;
    const crit = Math.random() < 0.06 + (edge < 1 ? Math.min(0.2, (1 / edge - 1) * 0.3) : 0);
    const ratio = clamp(Math.pow(this.stat(me, 'atk') / this.stat(foe, 'def'), 0.8), 0.5, 2);
    const dmg = Math.max(1, Math.round(
      0.4 * move.power * ratio * growth(me.level) * eff * stab * (crit ? 1.5 : 1) * (0.9 + Math.random() * 0.2),
    ));
    foe.hp = Math.max(0, foe.hp - dmg);
    const notes: string[] = [];
    if (crit) notes.push('Volltreffer!');
    if (eff > 1) notes.push('Das sitzt – klarer Vorteil!');
    if (eff < 1) notes.push('Wenig Wirkung …');
    ev.push({ k: 'hp', side: o, idx: this.sides[o].active, hp: foe.hp, hurt: true, text: notes.join(' ') || undefined });
    if (foe.hp <= 0) ev.push({ k: 'faint', side: o, text: `${this.label(o)} ist erschöpft und zieht sich zurück.` });
  }

  /** Spielt eine komplette Runde aus. */
  turn(a0: Action, a1: Action): Ev[] {
    const ev: Ev[] = [];
    const acts = [a0, a1];
    for (const s of [0, 1] as SideId[]) {
      const a = acts[s];
      if (a.kind === 'switch') this.doSwitch(s, a.to, ev, false);
    }
    const s0 = this.stat(this.active(0), 'spd');
    const s1 = this.stat(this.active(1), 'spd');
    const first: SideId = s0 === s1 ? (Math.random() < 0.5 ? 0 : 1) : s0 > s1 ? 0 : 1;
    for (const s of [first, (1 - first) as SideId]) {
      const a = acts[s];
      if (a.kind !== 'move') continue;
      const me = this.active(s);
      if (me.hp <= 0 || this.active((1 - s) as SideId).hp <= 0) continue;
      const move = me.moves[a.move] ?? me.moves[0];
      this.doMove(s, move, ev);
    }
    return ev;
  }

  /** Einfache Gegner-KI: meist der beste Zug, manchmal Abwechslung. */
  aiAction(s: SideId): Action {
    const me = this.active(s);
    const foe = this.active((1 - s) as SideId);
    const scored = me.moves.map((mv, i) => {
      let score: number;
      const fx = mv.effect;
      if (fx?.kind === 'heal') score = me.heals > 0 && me.hp / me.maxHp < 0.4 ? 140 : 0;
      else if (fx?.kind === 'stat') {
        const target = fx.target === 'self' ? me : foe;
        const room = Math.abs(target.stage[fx.stat]) < 2;
        score = room && me.hp / me.maxHp > 0.6 ? 38 : 4;
      } else {
        const eff = mv.type === 'neutral' ? 1 : effectiveness(mv.type, foe.sp.type);
        score = mv.power * (mv.acc / 100) * eff * (mv.type === me.sp.type ? 1.2 : 1);
      }
      return { i, score: score * (0.85 + Math.random() * 0.3) };
    });
    scored.sort((a, b) => b.score - a.score);
    const pick = Math.random() < 0.85 || scored.length < 2 ? scored[0] : scored[1];
    return { kind: 'move', move: pick.i };
  }

  aiReplace(s: SideId): number {
    const foe = this.active((1 - s) as SideId);
    let best = -1;
    let bestScore = -Infinity;
    this.sides[s].team.forEach((f, i) => {
      if (f.hp <= 0) return;
      const score = effectiveness(f.sp.type, foe.sp.type) - effectiveness(foe.sp.type, f.sp.type) + f.hp / f.maxHp * 0.2;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    });
    return best;
  }
}

/** Stellt einen wilden Trainingsgegner passend zur eigenen Teamstärke zusammen. */
export function wildTeam(size: number, avgLevel: number): SideSetup {
  const pool = SPECIES.filter((s) => s.rarity <= (avgLevel >= 12 ? 5 : avgLevel >= 6 ? 4 : 3));
  const team: FighterSetup[] = [];
  const used = new Set<string>();
  while (team.length < size) {
    // Häufige Arten kommen öfter vor
    const cand = pool[Math.floor(Math.random() * pool.length)];
    if (used.has(cand.id) || Math.random() > 1 / cand.rarity) continue;
    used.add(cand.id);
    const level = Math.max(1, Math.round(avgLevel + (Math.random() * 2 - 1.2)));
    team.push({ id: cand.id, level, stars: 1 });
  }
  const names = ['Wilder Schwarm', 'Heckenbande', 'Parkbewohner', 'Waldrand-Trupp', 'Uferschwarm', 'Morgenchor'];
  return { name: names[Math.floor(Math.random() * names.length)], team };
}
