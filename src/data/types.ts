// Grundbegriffe des Spiels: Vogel-Typen, Seltenheitsstufen und Aktionen.

export type BirdType = 'saenger' | 'greif' | 'wasser' | 'wald' | 'nacht' | 'rabe' | 'luft' | 'pracht';

/**
 * Jeder Typ ist gegen zwei andere im Vorteil und gegen zwei im Nachteil.
 * Die Paarungen sind so gewählt, dass kein Typ bevorzugt wird, obwohl es viel mehr
 * Sing- und Wasservögel gibt als z. B. Rabenvögel (per Simulation geprüft).
 */
export const TYPE_INFO: Record<BirdType, { name: string; color: string; strong: BirdType[] }> = {
  saenger: { name: 'Sänger', color: '#ff7a45', strong: ['nacht', 'wald'] },
  greif: { name: 'Greif', color: '#d9453d', strong: ['saenger', 'luft'] },
  wasser: { name: 'Wasser', color: '#2f9bff', strong: ['greif', 'luft'] },
  wald: { name: 'Wald', color: '#2fa866', strong: ['wasser', 'rabe'] },
  nacht: { name: 'Nacht', color: '#5e5ce6', strong: ['wasser', 'pracht'] },
  rabe: { name: 'Rabe', color: '#5b5b66', strong: ['greif', 'nacht'] },
  luft: { name: 'Luft', color: '#22b8c7', strong: ['saenger', 'pracht'] },
  pracht: { name: 'Pracht', color: '#f0479a', strong: ['wald', 'rabe'] },
};

export const TYPE_ORDER = Object.keys(TYPE_INFO) as BirdType[];

export function effectiveness(attack: BirdType, target: BirdType): number {
  if (TYPE_INFO[attack].strong.includes(target)) return 1.5;
  if (TYPE_INFO[target].strong.includes(attack)) return 0.67;
  return 1;
}

export type Rarity = 1 | 2 | 3 | 4 | 5;

export const RARITY: Record<Rarity, { name: string; color: string; points: number; feathers: number; boost: number }> = {
  1: { name: 'Häufig', color: '#8e8e93', points: 10, feathers: 10, boost: 1 },
  2: { name: 'Verbreitet', color: '#30b65a', points: 25, feathers: 20, boost: 1.04 },
  3: { name: 'Selten', color: '#0a84ff', points: 60, feathers: 40, boost: 1.08 },
  4: { name: 'Sehr selten', color: '#bf5af2', points: 150, feathers: 80, boost: 1.13 },
  5: { name: 'Legendär', color: '#ff9f0a', points: 400, feathers: 150, boost: 1.2 },
};

export const RARITY_ORDER: Rarity[] = [5, 4, 3, 2, 1];

export type StatKey = 'atk' | 'def' | 'spd';

export type MoveEffect =
  | { kind: 'heal'; pct: number }
  | { kind: 'stat'; target: 'self' | 'foe'; stat: StatKey; stages: number };

export interface Move {
  id: string;
  name: string;
  type: BirdType | 'neutral';
  power: number;
  acc: number;
  effect?: MoveEffect;
  desc: string;
}

const m = (id: string, name: string, type: Move['type'], power: number, acc: number, desc: string, effect?: MoveEffect): Move => ({
  id, name, type, power, acc, desc, effect,
});

export const BASIC_MOVE = m('schnabelhieb', 'Schnabelhieb', 'neutral', 45, 100, 'Ein schneller, sicherer Hieb.');

/** Pro Typ: [Angriff, Taktik, starker Angriff] */
export const TYPE_MOVES: Record<BirdType, [Move, Move, Move]> = {
  saenger: [
    m('triller', 'Trillerschlag', 'saenger', 60, 100, 'Schmetternde Tonfolge.'),
    m('reviergesang', 'Reviergesang', 'saenger', 0, 100, 'Erhöht die eigene Kraft.', { kind: 'stat', target: 'self', stat: 'atk', stages: 1 }),
    m('morgenkonzert', 'Morgenkonzert', 'saenger', 90, 85, 'Volle Lautstärke – trifft nicht immer.'),
  ],
  greif: [
    m('krallengriff', 'Krallengriff', 'greif', 65, 100, 'Packt mit scharfen Fängen zu.'),
    m('scharferblick', 'Scharfer Blick', 'greif', 0, 100, 'Erspäht Schwächen: senkt den Schutz des Gegners.', { kind: 'stat', target: 'foe', stat: 'def', stages: -1 }),
    m('sturzflug', 'Sturzflug', 'greif', 100, 80, 'Wuchtig aus großer Höhe – riskant.'),
  ],
  wasser: [
    m('wasserschwall', 'Wasserschwall', 'wasser', 60, 100, 'Spritzt eine Welle auf den Gegner.'),
    m('gruendeln', 'Gründeln', 'wasser', 0, 100, 'Stärkt sich mit einem Happen (2× pro Kampf).', { kind: 'heal', pct: 0.35 }),
    m('tauchstoss', 'Tauchstoß', 'wasser', 85, 90, 'Taucht ab und stößt von unten zu.'),
  ],
  wald: [
    m('trommelwirbel', 'Trommelwirbel', 'wald', 60, 100, 'Hämmernde Schlagfolge.'),
    m('tarnung', 'Tarnung', 'wald', 0, 100, 'Verschmilzt mit dem Geäst: erhöht den Schutz.', { kind: 'stat', target: 'self', stat: 'def', stages: 1 }),
    m('astbrecher', 'Astbrecher', 'wald', 90, 85, 'Lässt Holz splittern.'),
  ],
  nacht: [
    m('lautlosflug', 'Lautloser Anflug', 'nacht', 65, 100, 'Kommt ohne ein Geräusch.'),
    m('starrerblick', 'Starrer Blick', 'nacht', 0, 100, 'Schüchtert ein: senkt die Kraft des Gegners.', { kind: 'stat', target: 'foe', stat: 'atk', stages: -1 }),
    m('nachtjagd', 'Nachtjagd', 'nacht', 95, 85, 'Schlägt aus der Dunkelheit zu.'),
  ],
  rabe: [
    m('hassen', 'Hassen', 'rabe', 60, 100, 'Lautstarkes Anpöbeln, wie es Krähen mit Greifen tun.'),
    m('list', 'List', 'rabe', 0, 100, 'Trickst den Gegner aus: senkt seinen Schutz.', { kind: 'stat', target: 'foe', stat: 'def', stages: -1 }),
    m('schwarmangriff', 'Schwarmangriff', 'rabe', 90, 85, 'Ruft Verstärkung herbei.'),
  ],
  luft: [
    m('windschnitt', 'Windschnitt', 'luft', 60, 100, 'Haarscharfer Vorbeiflug.'),
    m('aufwind', 'Aufwind', 'luft', 0, 100, 'Nutzt die Thermik: erhöht das Tempo deutlich.', { kind: 'stat', target: 'self', stat: 'spd', stages: 2 }),
    m('wirbelsturz', 'Wirbelsturz', 'luft', 85, 90, 'Schraubt sich im Sturz auf den Gegner.'),
  ],
  pracht: [
    m('farbenrausch', 'Farbenrausch', 'pracht', 60, 100, 'Blendet mit schillerndem Gefieder.'),
    m('imponieren', 'Imponieren', 'pracht', 0, 100, 'Plustert sich auf: senkt die Kraft des Gegners.', { kind: 'stat', target: 'foe', stat: 'atk', stages: -1 }),
    m('prachtstoss', 'Prachtstoß', 'pracht', 88, 88, 'Ein Auftritt, der umhaut.'),
  ],
};

/** Ab welcher Stufe die vier Aktionen verfügbar sind. */
export const MOVE_UNLOCK = [1, 1, 3, 6];

export function movesFor(type: BirdType): Move[] {
  const [a, b, c] = TYPE_MOVES[type];
  return [BASIC_MOVE, a, b, c];
}
