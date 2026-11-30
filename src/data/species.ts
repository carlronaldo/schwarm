import type { BirdType, Rarity } from './types';
import { RARITY } from './types';

/** Körperbau eines Vogels. Einheiten relativ zum Rumpf (Radius ≈ 1). */
export interface Look {
  bodyL: number; bodyH: number; bodyW: number;
  /** Haltung: 0 = waagerecht, ~1.2 = aufrecht (Eule) */
  pitch: number;
  head: number;
  neck: number; neckT: number; neckCurve: number; neckLean: number;
  beakL: number; beakT: number; beakBend: number; beakFlat: number;
  tailL: number; tailW: number; tailStyle: 'fan' | 'fork' | 'long'; tailAngle: number;
  wing: number;
  legL: number; legT: number; web: boolean;
  eye: number; eyeYaw: number;
  crest: 'none' | 'tuft' | 'swept' | 'fan' | 'ears';
  crestL: number;
}

/** Gefiederfarben. Nicht gesetzte Felder erben sinnvoll (siehe bird.ts). */
export interface Plumage {
  back: string; belly: string;
  breast?: string; crown?: string; face?: string; throat?: string; mask?: string; nape?: string; front?: string;
  neck?: string; wing?: string; wingTip?: string; wingBar?: string; tail?: string;
  beak: string; legs: string; iris?: string; cere?: string; crest?: string; spots?: string;
}

export type Arch =
  | 'songbird' | 'tit' | 'finch' | 'thrush' | 'wren' | 'wagtail' | 'corvid' | 'raptor' | 'owl' | 'duck' | 'goose'
  | 'swan' | 'heron' | 'stork' | 'crane' | 'flamingo' | 'woodpecker' | 'swallow' | 'pigeon' | 'parrot' | 'gull'
  | 'grebe' | 'rail' | 'wader' | 'kingfisher' | 'grouse' | 'cormorant';

export interface Species {
  id: string;
  de: string;
  sci: string;
  en: string;
  type: BirdType;
  rarity: Rarity;
  /** Körperlänge in cm */
  cm: number;
  arch: Arch;
  c: Plumage;
  s?: Partial<Look>;
  fact: string;
}

const BASE: Look = {
  bodyL: 1, bodyH: 0.78, bodyW: 0.74, pitch: 0.5, head: 0.56,
  neck: 0, neckT: 0.22, neckCurve: 0, neckLean: 0.25,
  beakL: 0.36, beakT: 0.11, beakBend: 0, beakFlat: 1,
  tailL: 0.9, tailW: 0.5, tailStyle: 'fan', tailAngle: 0.1,
  wing: 1, legL: 0.55, legT: 0.045, web: false,
  eye: 0.19, eyeYaw: 0.95, crest: 'none', crestL: 0.4,
};

/** Grundform + Grundwerte [Ausdauer, Kraft, Schutz, Tempo] je Vogelgruppe. */
const ARCH: Record<Arch, { look: Partial<Look>; stats: [number, number, number, number] }> = {
  songbird: { look: {}, stats: [58, 58, 50, 80] },
  tit: { look: { bodyL: 0.9, bodyH: 0.8, head: 0.6, beakL: 0.24, beakT: 0.1, tailL: 0.85, eye: 0.2 }, stats: [54, 56, 50, 86] },
  finch: { look: { head: 0.58, beakL: 0.3, beakT: 0.19, bodyH: 0.8 }, stats: [60, 60, 56, 70] },
  thrush: { look: { bodyL: 1.1, beakL: 0.42, legL: 0.65, tailL: 0.95, pitch: 0.55, head: 0.54 }, stats: [64, 60, 54, 70] },
  wren: { look: { bodyL: 0.85, bodyH: 0.8, bodyW: 0.78, head: 0.58, tailL: 0.5, tailW: 0.4, tailAngle: 1.15, beakL: 0.34, beakT: 0.08, legL: 0.45 }, stats: [50, 56, 48, 94] },
  wagtail: { look: { bodyL: 1.02, bodyH: 0.68, bodyW: 0.64, head: 0.5, tailL: 1.5, tailW: 0.3, tailStyle: 'long', legL: 0.7, beakL: 0.32, beakT: 0.08, pitch: 0.35 }, stats: [54, 56, 48, 88] },
  corvid: { look: { bodyL: 1.15, bodyH: 0.82, head: 0.58, beakL: 0.52, beakT: 0.17, tailL: 1, legL: 0.7, legT: 0.06 }, stats: [68, 66, 58, 64] },
  raptor: { look: { pitch: 0.95, bodyL: 1.15, bodyH: 0.8, bodyW: 0.78, head: 0.52, beakL: 0.36, beakT: 0.17, beakBend: 0.9, tailL: 1, tailW: 0.55, legL: 0.6, legT: 0.07, eye: 0.16, eyeYaw: 0.75 }, stats: [68, 74, 56, 70] },
  owl: { look: { pitch: 1.2, bodyL: 1.05, bodyH: 0.85, bodyW: 0.88, head: 0.75, beakL: 0.2, beakT: 0.11, beakBend: 1, tailL: 0.5, legL: 0.3, legT: 0.08, eye: 0.24, eyeYaw: 0.4 }, stats: [70, 72, 60, 56] },
  duck: { look: { pitch: 0.15, bodyL: 1.25, bodyH: 0.72, bodyW: 0.8, head: 0.5, neck: 0.35, neckT: 0.26, beakL: 0.5, beakT: 0.2, beakFlat: 0.45, tailL: 0.45, tailAngle: 0.4, legL: 0.3, legT: 0.06, web: true }, stats: [76, 54, 68, 50] },
  goose: { look: { pitch: 0.2, bodyL: 1.3, bodyH: 0.76, bodyW: 0.82, head: 0.44, neck: 0.9, neckT: 0.22, neckLean: 0.15, beakL: 0.42, beakT: 0.18, beakFlat: 0.6, tailL: 0.4, tailAngle: 0.3, legL: 0.5, legT: 0.07, web: true }, stats: [82, 60, 70, 44] },
  swan: { look: { pitch: 0.15, bodyL: 1.4, bodyH: 0.78, bodyW: 0.86, head: 0.4, neck: 1.5, neckT: 0.17, neckCurve: 0.3, neckLean: 0.2, beakL: 0.46, beakT: 0.17, beakFlat: 0.55, tailL: 0.4, tailAngle: 0.5, legL: 0.35, legT: 0.07, web: true }, stats: [92, 66, 74, 38] },
  heron: { look: { pitch: 0.7, bodyL: 1.1, bodyH: 0.66, bodyW: 0.62, head: 0.47, neck: 0.95, neckT: 0.15, neckCurve: 0.3, beakL: 0.85, beakT: 0.12, tailL: 0.4, legL: 1.15, legT: 0.06 }, stats: [74, 70, 56, 52] },
  stork: { look: { pitch: 0.6, bodyL: 1.15, bodyH: 0.72, bodyW: 0.68, head: 0.47, neck: 0.9, neckT: 0.17, neckCurve: 0.06, neckLean: 0.2, beakL: 0.95, beakT: 0.13, tailL: 0.4, legL: 1.2, legT: 0.065 }, stats: [78, 68, 60, 50] },
  crane: { look: { pitch: 0.45, bodyL: 1.2, bodyH: 0.74, bodyW: 0.7, head: 0.45, neck: 1.0, neckT: 0.15, neckCurve: 0.08, neckLean: 0.15, beakL: 0.5, beakT: 0.11, tailL: 0.6, tailW: 0.9, tailAngle: -0.5, legL: 1.25, legT: 0.065 }, stats: [80, 66, 62, 54] },
  flamingo: { look: { pitch: 0.4, bodyL: 1.1, bodyH: 0.68, bodyW: 0.64, head: 0.44, neck: 1.35, neckT: 0.12, neckCurve: 0.4, neckLean: 0.25, beakL: 0.45, beakT: 0.19, beakBend: 1.3, tailL: 0.3, legL: 1.5, legT: 0.05, web: true }, stats: [72, 58, 58, 56] },
  woodpecker: { look: { pitch: 1, head: 0.52, beakL: 0.6, beakT: 0.12, tailL: 0.75, tailW: 0.4, tailAngle: -0.25, legL: 0.4, bodyL: 1.05 }, stats: [64, 68, 62, 60] },
  swallow: { look: { bodyL: 1.05, bodyH: 0.62, bodyW: 0.6, wing: 1.35, tailStyle: 'fork', tailL: 1.1, tailW: 0.6, beakL: 0.2, beakT: 0.1, legL: 0.3, pitch: 0.35, head: 0.5 }, stats: [52, 64, 46, 104] },
  pigeon: { look: { bodyL: 1.15, bodyH: 0.85, bodyW: 0.82, head: 0.42, neck: 0.22, neckT: 0.3, beakL: 0.28, beakT: 0.09, tailL: 0.8, legL: 0.45, legT: 0.055 }, stats: [68, 56, 60, 74] },
  parrot: { look: { pitch: 1, bodyL: 1, bodyH: 0.68, bodyW: 0.66, head: 0.56, beakL: 0.24, beakT: 0.17, beakBend: 1.6, tailL: 1.4, tailW: 0.3, tailStyle: 'long', legL: 0.35, legT: 0.055 }, stats: [60, 62, 54, 78] },
  gull: { look: { pitch: 0.3, bodyL: 1.25, bodyH: 0.72, head: 0.5, neck: 0.15, neckT: 0.3, beakL: 0.5, beakT: 0.13, beakBend: 0.3, tailL: 0.6, wing: 1.2, legL: 0.6, web: true }, stats: [66, 62, 56, 68] },
  grebe: { look: { pitch: 0.2, bodyL: 1.2, bodyH: 0.66, bodyW: 0.72, head: 0.42, neck: 0.9, neckT: 0.14, neckLean: 0.1, beakL: 0.6, beakT: 0.09, tailL: 0.15, legL: 0.25, legT: 0.06, web: true, crest: 'ears', crestL: 0.35 }, stats: [66, 60, 60, 60] },
  rail: { look: { pitch: 0.3, bodyL: 1.1, bodyH: 0.85, bodyW: 0.8, head: 0.46, neck: 0.2, neckT: 0.26, beakL: 0.3, beakT: 0.14, tailL: 0.3, tailAngle: 0.5, legL: 0.55, legT: 0.06 }, stats: [70, 54, 64, 52] },
  wader: { look: { pitch: 0.35, bodyL: 1.05, bodyH: 0.74, head: 0.5, neck: 0.12, neckT: 0.26, beakL: 0.35, beakT: 0.08, tailL: 0.5, legL: 0.95, legT: 0.04 }, stats: [62, 60, 54, 78] },
  kingfisher: { look: { bodyL: 0.9, bodyH: 0.78, head: 0.64, beakL: 0.95, beakT: 0.13, tailL: 0.35, tailW: 0.4, legL: 0.25, pitch: 0.9 }, stats: [56, 72, 50, 90] },
  grouse: { look: { pitch: 0.3, bodyL: 1.3, bodyH: 0.95, bodyW: 0.9, head: 0.42, neck: 0.6, neckT: 0.24, neckLean: 0.2, beakL: 0.26, beakT: 0.14, beakBend: 0.6, tailL: 0.9, tailW: 1.2, tailAngle: 1, legL: 0.6, legT: 0.08 }, stats: [84, 64, 70, 40] },
  cormorant: { look: { pitch: 0.9, bodyL: 1.2, bodyH: 0.7, bodyW: 0.68, head: 0.4, neck: 0.8, neckT: 0.15, neckCurve: 0.15, beakL: 0.6, beakT: 0.1, beakBend: 0.5, tailL: 0.7, legL: 0.3, legT: 0.07, web: true }, stats: [72, 66, 60, 56] },
};

const YEL = '#f0c832'; // Wachshaut und Fänge der Greifvögel
const BLK = '#17171a';
const WHT = '#f7f6f2';

function sp(
  id: string, de: string, sci: string, en: string, type: BirdType, rarity: Rarity, cm: number, arch: Arch,
  c: Plumage, fact: string, s?: Partial<Look>,
): Species {
  return { id, de, sci, en, type, rarity, cm, arch, c, fact, s };
}

export const SPECIES: Species[] = [
  // ───────────── Häufig ─────────────
  sp('amsel', 'Amsel', 'Turdus merula', 'Common Blackbird', 'saenger', 1, 25, 'thrush',
    { back: '#1d1d20', belly: '#222226', beak: '#f5a623', legs: '#3a2a20', iris: '#f5a623' },
    'Singt gern in der Dämmerung vom höchsten Punkt im Revier – oft vom Dachfirst.'),
  sp('kohlmeise', 'Kohlmeise', 'Parus major', 'Great Tit', 'saenger', 1, 14, 'tit',
    { back: '#6f8a3a', belly: '#f2d43d', crown: BLK, face: WHT, throat: BLK, wing: '#5b7a99', wingBar: '#f0f0f0', tail: '#4a6077', beak: '#2a2a2a', legs: '#5a6b7a' },
    'Ihr „zi-zi-bäh“ ist einer der ersten Frühlingsboten. Sie hat ein riesiges Repertoire an Rufen.'),
  sp('blaumeise', 'Blaumeise', 'Cyanistes caeruleus', 'Eurasian Blue Tit', 'saenger', 1, 12, 'tit',
    { back: '#7fa05a', belly: '#f4dc4e', crown: '#2f7fd6', face: WHT, mask: '#1e3a6b', throat: '#1e3a6b', wing: '#2f7fd6', wingBar: '#f0f0f0', tail: '#2f6fc0', beak: '#2b2b2b', legs: '#55657a' },
    'Wiegt nur rund 11 Gramm und turnt kopfüber an den dünnsten Zweigen.'),
  sp('haussperling', 'Haussperling', 'Passer domesticus', 'House Sparrow', 'saenger', 1, 15, 'finch',
    { back: '#8a5a34', belly: '#cfc7ba', crown: '#7b7f86', face: '#d9d4ca', nape: '#8b4a2a', throat: '#1f1f1f', wing: '#7a4e2c', wingBar: '#efe9dc', beak: '#2a2a2a', legs: '#a07a5a' },
    'Lebt seit Jahrtausenden in der Nähe des Menschen – fast immer in geselligen Trupps.'),
  sp('buchfink', 'Buchfink', 'Fringilla coelebs', 'Common Chaffinch', 'saenger', 1, 15, 'finch',
    { back: '#8a5b3c', belly: '#e0b09a', breast: '#d07a5c', crown: '#6f8fb0', face: '#d07a5c', wing: '#2b2b2b', wingBar: '#f4f4f0', tail: '#3a3a3a', beak: '#7a8a99', legs: '#8a6a55' },
    'Sein Gesang endet mit einem typischen Schnörkel, dem „Finkenschlag“.', { beakT: 0.15 }),
  sp('star', 'Star', 'Sturnus vulgaris', 'Common Starling', 'saenger', 1, 21, 'thrush',
    { back: '#23302e', belly: '#1e2a33', wing: '#3a3226', beak: '#e8c13a', legs: '#b0604a', spots: '#e8dcc0' },
    'Meister der Imitation: ahmt andere Vögel, Handyklingeln und sogar Alarmanlagen nach.', { tailL: 0.6 }),
  sp('ringeltaube', 'Ringeltaube', 'Columba palumbus', 'Common Wood Pigeon', 'wald', 1, 41, 'pigeon',
    { back: '#8f9aa6', belly: '#b7a5ae', breast: '#b48c98', crown: '#8a97a6', neck: '#e9eef0', wing: '#838e9a', wingBar: '#f2f2f2', tail: '#5a636e', beak: '#e0a23a', legs: '#c0506a', iris: '#f0e060' },
    'Der weiße Halsfleck und das laute Flügelklatschen beim Abflug verraten sie sofort.'),
  sp('stockente', 'Stockente', 'Anas platyrhynchos', 'Mallard', 'wasser', 1, 58, 'duck',
    { back: '#8a7f76', belly: '#c9c6c0', breast: '#6b3a2a', crown: '#1f6b46', face: '#1f6b46', throat: '#1f6b46', neck: '#f2f2f2', wing: '#7d766f', wingBar: '#3355cc', tail: '#2a2a2a', beak: '#e3c12f', legs: '#f08a24' },
    'Die häufigste Ente Europas – und Stammform fast aller Hausenten.'),
  sp('rotkehlchen', 'Rotkehlchen', 'Erithacus rubecula', 'European Robin', 'saenger', 1, 14, 'songbird',
    { back: '#8a7a5c', belly: '#e9e4da', breast: '#e8672c', face: '#e8672c', wing: '#7d6e52', tail: '#7a6b50', beak: '#3a2f28', legs: '#7a5a44' },
    'Singt sogar nachts unter Straßenlaternen und verteidigt sein Revier erstaunlich furchtlos.', { bodyH: 0.84, bodyW: 0.8, head: 0.58, beakL: 0.3, beakT: 0.09 }),
  sp('elster', 'Elster', 'Pica pica', 'Eurasian Magpie', 'rabe', 1, 46, 'corvid',
    { back: BLK, belly: '#f4f4f2', breast: BLK, wing: '#1c3f73', wingBar: '#f4f4f2', tail: '#1f4f45', beak: '#1a1a1a', legs: '#1a1a1a' },
    'Erkennt sich im Spiegel selbst – das schaffen nur sehr wenige Tierarten.', { tailL: 1.7, tailW: 0.4, tailStyle: 'long' }),
  sp('rabenkraehe', 'Rabenkrähe', 'Corvus corone', 'Carrion Crow', 'rabe', 1, 47, 'corvid',
    { back: '#1b1b1f', belly: '#1e1e22', wing: '#20222b', beak: '#18181a', legs: '#18181a' },
    'Hochintelligent: lässt Nüsse auf Straßen fallen und von Autos knacken.'),
  sp('stadttaube', 'Stadttaube', 'Columba livia f. domestica', 'Feral Pigeon', 'luft', 1, 33, 'pigeon',
    { back: '#9aa3ad', belly: '#8f98a3', crown: '#6f7a86', neck: '#4f8a6a', wing: '#a2abb5', wingBar: '#2a2a2a', tail: '#5a636e', beak: '#3a3a3a', legs: '#d0506a', iris: '#e8843a', cere: '#f0f0f0' },
    'Nachfahrin der Felsentaube – findet über hunderte Kilometer zurück nach Hause.'),
  sp('zilpzalp', 'Zilpzalp', 'Phylloscopus collybita', 'Common Chiffchaff', 'saenger', 1, 11, 'songbird',
    { back: '#8a8f5a', belly: '#e6e2c2', mask: '#6a6a45', beak: '#3a3020', legs: '#2a2a2a' },
    'Ruft seinen eigenen Namen: „zilp-zalp, zilp-zalp“.', { bodyH: 0.72, beakL: 0.28, beakT: 0.07 }),
  sp('moenchsgrasmuecke', 'Mönchsgrasmücke', 'Sylvia atricapilla', 'Eurasian Blackcap', 'saenger', 1, 14, 'songbird',
    { back: '#8a8a80', belly: '#cfcfc6', crown: BLK, nape: '#8a8a80', face: '#b5b5ad', beak: '#3a3a3a', legs: '#4a4a55' },
    'Das Männchen trägt eine schwarze, das Weibchen eine rotbraune Kappe.', { beakL: 0.3, beakT: 0.08 }),
  sp('gruenfink', 'Grünfink', 'Chloris chloris', 'European Greenfinch', 'saenger', 1, 15, 'finch',
    { back: '#7c9440', belly: '#a8b84a', wing: '#6a7a50', wingBar: '#f0d83a', tail: '#4a4a40', beak: '#e0c0a8', legs: '#c09080' },
    'Kräftiger Schnabel, perfekt zum Knacken von Sonnenblumenkernen.'),
  sp('zaunkoenig', 'Zaunkönig', 'Troglodytes troglodytes', 'Eurasian Wren', 'saenger', 1, 10, 'wren',
    { back: '#8a5e3a', belly: '#c7a880', wing: '#7a5030', mask: '#d9c4a0', beak: '#5a4030', legs: '#a07050' },
    'Einer der kleinsten Vögel Europas – und trotzdem einer der lautesten Sänger.'),
  sp('heckenbraunelle', 'Heckenbraunelle', 'Prunella modularis', 'Dunnock', 'saenger', 1, 14, 'songbird',
    { back: '#8a6240', belly: '#9aa0a8', breast: '#8a9098', crown: '#8a8a88', face: '#8a9098', wing: '#7a5636', beak: '#2a2a2a', legs: '#c8906a' },
    'Unauffällig wie ein Spatz, aber mit feinem Schnabel und bleigrauer Brust.', { beakL: 0.3, beakT: 0.07 }),

  // ───────────── Verbreitet ─────────────
  sp('eichelhaeher', 'Eichelhäher', 'Garrulus glandarius', 'Eurasian Jay', 'rabe', 2, 34, 'corvid',
    { back: '#b08a78', belly: '#c9a592', crown: '#d8c8b8', face: '#c9a592', throat: '#f0ece6', wing: '#1c1c1e', wingBar: '#3a8ee6', tail: '#1a1a1a', beak: '#2a2a2a', legs: '#b08a70', iris: '#c8d8e8' },
    'Versteckt im Herbst tausende Eicheln als Wintervorrat – und pflanzt so ganze Wälder.', { beakL: 0.42, beakT: 0.15, crest: 'swept', crestL: 0.22 }),
  sp('buntspecht', 'Buntspecht', 'Dendrocopos major', 'Great Spotted Woodpecker', 'wald', 2, 23, 'woodpecker',
    { back: BLK, belly: '#f0ece2', crown: BLK, nape: '#d6262b', face: '#f4f2ea', wing: BLK, wingBar: '#f4f4f0', tail: BLK, beak: '#4a4a50', legs: '#5a6068' },
    'Trommelt mit bis zu 20 Schlägen pro Sekunde – ganz ohne Kopfschmerzen.'),
  sp('kleiber', 'Kleiber', 'Sitta europaea', 'Eurasian Nuthatch', 'wald', 2, 14, 'tit',
    { back: '#6f8fb5', belly: '#e0a468', face: '#f2efe8', mask: BLK, wing: '#5a7595', beak: '#3a3f48', legs: '#8a6a50' },
    'Der einzige heimische Vogel, der kopfüber den Stamm hinunterlaufen kann.', { beakL: 0.5, beakT: 0.09, tailL: 0.5, bodyL: 1 }),
  sp('stieglitz', 'Stieglitz', 'Carduelis carduelis', 'European Goldfinch', 'saenger', 2, 12, 'finch',
    { back: '#a8794a', belly: '#f0e8dc', breast: '#d8b48a', crown: BLK, face: '#f7f4ee', front: '#d42a2a', wing: BLK, wingBar: '#f6d32d', tail: BLK, beak: '#f0dcc8', legs: '#c09a88' },
    'Liebt Distelsamen – daher auch der Name „Distelfink“.', { beakT: 0.14, beakL: 0.34 }),
  sp('maeusebussard', 'Mäusebussard', 'Buteo buteo', 'Common Buzzard', 'greif', 2, 54, 'raptor',
    { back: '#6b4a32', belly: '#e0cfb4', breast: '#7a5638', face: '#7a5a40', wing: '#5a3e2a', tail: '#8a6a4a', beak: '#2a2a2a', cere: YEL, legs: YEL, iris: '#5a3a1a', spots: '#6b4a32' },
    'Der häufigste Greifvogel Deutschlands – sein „hiääh“ klingt wie eine miauende Katze.', { bodyW: 0.84, tailL: 0.8 }),
  sp('graureiher', 'Graureiher', 'Ardea cinerea', 'Grey Heron', 'wasser', 2, 94, 'heron',
    { back: '#8a96a3', belly: '#e8eaec', crown: '#f2f2f2', mask: BLK, face: '#f2f2f2', neck: '#dfe3e6', wing: '#7a8794', wingTip: '#2a2f36', beak: '#e8b23a', legs: '#a89060', iris: '#f0e060', crest: BLK },
    'Steht minutenlang regungslos im Wasser, bevor er blitzschnell zustößt.', { crest: 'swept', crestL: 0.5 }),
  sp('hoeckerschwan', 'Höckerschwan', 'Cygnus olor', 'Mute Swan', 'wasser', 2, 150, 'swan',
    { back: '#fafafa', belly: '#f4f4f2', front: BLK, beak: '#f07a24', legs: '#2a2a2a' },
    'Mit bis zu 12 kg einer der schwersten flugfähigen Vögel der Welt.'),
  sp('blaesshuhn', 'Blässhuhn', 'Fulica atra', 'Eurasian Coot', 'wasser', 2, 38, 'rail',
    { back: '#24262b', belly: '#2c2e34', front: '#fafafa', beak: '#fafafa', legs: '#8a9a70', iris: '#b02a2a' },
    'Kein Huhn, sondern eine Ralle – mit Schwimmlappen statt Schwimmhäuten an den Zehen.'),
  sp('teichhuhn', 'Teichhuhn', 'Gallinula chloropus', 'Common Moorhen', 'wasser', 2, 33, 'rail',
    { back: '#4a3e30', belly: '#3a3f4a', crown: '#2a2c32', face: '#2a2c32', front: '#d6262b', wingBar: '#fafafa', beak: '#d6262b', legs: '#b8c83a', iris: '#b02a2a' },
    'Nickt beim Schwimmen ständig mit dem Kopf und zuckt mit dem weißen Schwanz.', { bodyH: 0.78, legL: 0.7 }),
  sp('mauersegler', 'Mauersegler', 'Apus apus', 'Common Swift', 'luft', 2, 17, 'swallow',
    { back: '#3a332c', belly: '#40382f', throat: '#c9c0b0', beak: '#1f1f1f', legs: '#2a2a2a' },
    'Schläft, frisst und paart sich im Flug – bleibt bis zu zehn Monate ununterbrochen in der Luft.', { wing: 1.6, tailL: 0.7, legL: 0.2, beakL: 0.14 }),
  sp('rauchschwalbe', 'Rauchschwalbe', 'Hirundo rustica', 'Barn Swallow', 'luft', 2, 18, 'swallow',
    { back: '#1f2f5a', belly: '#f2ead8', breast: '#1f2f5a', throat: '#b0432a', front: '#b0432a', face: '#1f2f5a', wing: '#1c2748', beak: '#1f1f1f', legs: '#2a2a2a' },
    'Fliegt jedes Jahr bis ins südliche Afrika und zurück – oft ins selbe Nest.', { tailL: 1.45 }),
  sp('mehlschwalbe', 'Mehlschwalbe', 'Delichon urbicum', 'Common House Martin', 'luft', 2, 13, 'swallow',
    { back: '#1c2a4a', belly: '#fafafa', throat: '#fafafa', face: '#1c2a4a', beak: '#1f1f1f', legs: '#f0f0f0' },
    'Baut ihr Nest aus über tausend Lehmkügelchen außen an Hauswände.', { tailL: 0.8 }),
  sp('bachstelze', 'Bachstelze', 'Motacilla alba', 'White Wagtail', 'saenger', 2, 18, 'wagtail',
    { back: '#9a9ea3', belly: '#f6f6f4', breast: BLK, crown: BLK, face: '#fafafa', throat: BLK, wing: '#3a3a3e', wingBar: '#fafafa', tail: '#1f1f22', beak: '#1f1f22', legs: '#1f1f22' },
    'Wippt ständig mit dem langen Schwanz – daher der Spitzname „Wippsterz“.'),
  sp('singdrossel', 'Singdrossel', 'Turdus philomelos', 'Song Thrush', 'saenger', 2, 22, 'thrush',
    { back: '#8a6a48', belly: '#f2ead8', breast: '#ecd9b0', beak: '#5a4636', legs: '#d0a588', spots: '#4a3626' },
    'Zerschlägt Schneckenhäuser auf einem Lieblingsstein, der „Drosselschmiede“.'),
  sp('feldsperling', 'Feldsperling', 'Passer montanus', 'Eurasian Tree Sparrow', 'saenger', 2, 14, 'finch',
    { back: '#8a5a34', belly: '#d9d2c4', crown: '#7a4226', face: '#f2efe8', throat: '#1f1f1f', wing: '#7a4e2c', wingBar: '#efe9dc', beak: '#2a2a2a', legs: '#a07a5a' },
    'Vom Haussperling leicht zu unterscheiden: kastanienbraune Kappe und schwarzer Wangenfleck.'),
  sp('schwanzmeise', 'Schwanzmeise', 'Aegithalos caudatus', 'Long-tailed Tit', 'saenger', 2, 14, 'tit',
    { back: '#2a2a2e', belly: '#f0e6e0', crown: '#f7f5f2', mask: '#1f1f22', face: '#f7f5f2', wing: '#3a2f30', wingBar: '#c98f8f', tail: '#1f1f22', beak: '#1f1f1f', legs: '#3a3030' },
    'Baut ein kugeliges Nest aus Moos, Spinnweben und bis zu 2000 Federn.', { tailL: 1.6, tailW: 0.26, tailStyle: 'long', beakL: 0.15, beakT: 0.08, bodyL: 0.82 }),
  sp('hausrotschwanz', 'Hausrotschwanz', 'Phoenicurus ochruros', 'Black Redstart', 'saenger', 2, 14, 'songbird',
    { back: '#4a4c52', belly: '#5a5c62', breast: '#1f1f22', face: '#1f1f22', crown: '#5a5d64', wing: '#3f4046', wingBar: '#e8e8e8', tail: '#d2562a', beak: '#1f1f1f', legs: '#1f1f1f' },
    'Ursprünglich ein Gebirgsvogel – heute singt er frühmorgens knirschend von Hausdächern.', { beakL: 0.3, beakT: 0.08 }),
  sp('gimpel', 'Gimpel', 'Pyrrhula pyrrhula', 'Eurasian Bullfinch', 'saenger', 2, 16, 'finch',
    { back: '#8f97a0', belly: '#e2506a', crown: BLK, face: '#e2506a', front: BLK, wing: BLK, wingBar: '#f0f0f0', tail: BLK, beak: '#1f1f1f', legs: '#3a3030' },
    'Wegen der schwarzen Kappe und der roten Brust auch „Dompfaff“ genannt.', { bodyH: 0.86, bodyW: 0.82, beakL: 0.24, beakT: 0.2 }),
  sp('goldammer', 'Goldammer', 'Emberiza citrinella', 'Yellowhammer', 'saenger', 2, 16, 'finch',
    { back: '#a8703a', belly: '#f0d840', breast: '#e8c83a', crown: '#f6dc3c', face: '#f6dc3c', wing: '#8a5e34', tail: '#6a4a30', beak: '#8a8f98', legs: '#c8a080', spots: '#a8703a' },
    'Ihr Lied soll Beethoven inspiriert haben. Merkspruch: „Wie, wie, wie hab ich dich lieb“.', { beakT: 0.15, tailL: 1.05 }),
  sp('erlenzeisig', 'Erlenzeisig', 'Spinus spinus', 'Eurasian Siskin', 'saenger', 2, 12, 'finch',
    { back: '#8aa040', belly: '#f0f0d8', breast: '#e8dc40', crown: BLK, face: '#d8d840', throat: BLK, wing: BLK, wingBar: '#f0e040', tail: '#2a2a20', beak: '#c8b8a0', legs: '#5a4a40' },
    'Hängt im Winter akrobatisch kopfüber an Erlen- und Birkenzapfen.', { beakT: 0.13, beakL: 0.3 }),
  sp('turmfalke', 'Turmfalke', 'Falco tinnunculus', 'Common Kestrel', 'greif', 2, 34, 'raptor',
    { back: '#b5673a', belly: '#ecd9b8', crown: '#8a97a6', face: '#8a97a6', throat: '#f0e6d2', wing: '#a85e34', wingTip: '#2a2622', tail: '#8a97a6', beak: '#5a6068', cere: YEL, legs: YEL, spots: '#3a2a20' },
    'Steht im „Rüttelflug“ wie festgenagelt in der Luft. Sieht UV-Licht und findet so Mäusespuren.', { bodyW: 0.68, bodyH: 0.72, tailL: 1.15, beakL: 0.3, beakT: 0.14 }),
  sp('graugans', 'Graugans', 'Anser anser', 'Greylag Goose', 'wasser', 2, 82, 'goose',
    { back: '#8a8278', belly: '#cfc9c0', neck: '#9a9288', wing: '#7a726a', tail: '#f0f0f0', beak: '#f08a3a', legs: '#e88aa0' },
    'Stammform der Hausgans. Die Küken folgen dem ersten Wesen, das sie sehen (Prägung).'),
  sp('reiherente', 'Reiherente', 'Aythya fuligula', 'Tufted Duck', 'wasser', 2, 43, 'duck',
    { back: BLK, belly: '#fafafa', breast: BLK, crown: '#1f1a2e', face: '#1f1a2e', throat: '#1f1a2e', neck: BLK, beak: '#8aa0b8', legs: '#5a6068', iris: '#f0d832' },
    'Tauchente mit keckem Federzopf am Hinterkopf – taucht mehrere Meter tief nach Muscheln.', { crest: 'swept', crestL: 0.4, bodyL: 1.15 }),
  sp('kormoran', 'Kormoran', 'Phalacrocorax carbo', 'Great Cormorant', 'wasser', 2, 90, 'cormorant',
    { back: '#1f2326', belly: '#1c2024', throat: '#f2f0e6', wing: '#3a342c', beak: '#8a8478', legs: '#1a1a1a', iris: '#2fae8a' },
    'Sein Gefieder saugt sich voll Wasser – deshalb trocknet er die Flügel ausgebreitet in der Sonne.'),
  sp('lachmoewe', 'Lachmöwe', 'Chroicocephalus ridibundus', 'Black-headed Gull', 'wasser', 2, 37, 'gull',
    { back: '#c9d0d6', belly: '#fafafa', crown: '#4a3024', face: '#4a3024', throat: '#4a3024', nape: '#fafafa', neck: '#fafafa', wing: '#c0c8ce', wingTip: '#1f1f1f', tail: '#fafafa', beak: '#b0222a', legs: '#b0222a' },
    'Der „schwarze“ Kopf ist eigentlich schokoladenbraun – und im Winter fast weiß.'),
  sp('haubentaucher', 'Haubentaucher', 'Podiceps cristatus', 'Great Crested Grebe', 'wasser', 2, 48, 'grebe',
    { back: '#6a5a4a', belly: '#f6f4ee', crown: '#1f1f1f', face: '#f6f4ee', nape: '#b8562a', neck: '#f2efe8', beak: '#e8a090', legs: '#5a6a50', iris: '#c0222a', crest: '#1f1f1f' },
    'Berühmt für seinen Balztanz: Die Partner richten sich Brust an Brust auf und präsentieren Wasserpflanzen.'),
  sp('dohle', 'Dohle', 'Coloeus monedula', 'Western Jackdaw', 'rabe', 2, 33, 'corvid',
    { back: '#1f2024', belly: '#2a2c32', crown: BLK, nape: '#9aa0a8', face: '#6a6e75', beak: '#18181a', legs: '#18181a', iris: '#dfe8f0' },
    'Hat auffallend helle Augen und bleibt ihrem Partner ein Leben lang treu.', { beakL: 0.36, beakT: 0.14, bodyL: 1.05 }),
  sp('gartenbaumlaeufer', 'Gartenbaumläufer', 'Certhia brachydactyla', 'Short-toed Treecreeper', 'wald', 2, 12, 'songbird',
    { back: '#7a5e44', belly: '#f0ebe0', mask: '#e8dcc8', wing: '#6a5038', wingBar: '#d9c8a8', beak: '#5a4636', legs: '#a08060' },
    'Klettert in Spiralen den Stamm hinauf – immer nur aufwärts – und fliegt dann zum Fuß des nächsten Baums.', { pitch: 1, beakL: 0.6, beakT: 0.06, beakBend: 0.8, tailL: 0.8, tailAngle: -0.2, legL: 0.35 }),
  sp('wintergoldhaehnchen', 'Wintergoldhähnchen', 'Regulus regulus', 'Goldcrest', 'wald', 2, 9, 'tit',
    { back: '#8a9a50', belly: '#dcd8c0', crown: '#f6c81e', nape: '#8a9a50', mask: '#2a2a22', face: '#b5b890', wing: '#4a4a3a', wingBar: '#f0f0e0', beak: '#1f1f1f', legs: '#6a5a40' },
    'Der kleinste Vogel Europas: wiegt mit rund 5 Gramm etwa so viel wie ein Blatt Papier.', { bodyL: 0.82, tailL: 0.6, beakL: 0.2, beakT: 0.06 }),
  sp('tannenmeise', 'Tannenmeise', 'Periparus ater', 'Coal Tit', 'wald', 2, 11, 'tit',
    { back: '#6a7480', belly: '#e6d8c0', crown: BLK, nape: '#fafafa', face: '#fafafa', throat: BLK, wingBar: '#f0f0f0', beak: '#1f1f1f', legs: '#55657a' },
    'Die kleinste heimische Meise – erkennbar am weißen Nackenfleck.'),
  sp('tuerkentaube', 'Türkentaube', 'Streptopelia decaocto', 'Eurasian Collared Dove', 'luft', 2, 32, 'pigeon',
    { back: '#c8b8a8', belly: '#d9cdc4', crown: '#d0c4b8', nape: BLK, wing: '#b8a898', wingTip: '#5a5048', tail: '#a89888', beak: '#2a2a2a', legs: '#a0445a', iris: '#a0222a' },
    'Wanderte erst im 20. Jahrhundert vom Balkan nach Mitteleuropa ein – heute in fast jedem Dorf.', { bodyH: 0.74, bodyW: 0.72, tailL: 1 }),
  sp('fasan', 'Fasan', 'Phasianus colchicus', 'Common Pheasant', 'pracht', 2, 80, 'grouse',
    { back: '#b8703a', belly: '#a85a2a', breast: '#c8622e', crown: '#1f5a4a', face: '#d6262b', throat: '#1f4a5a', nape: '#1f5a4a', neck: '#fafafa', wing: '#c8a878', tail: '#c8a060', beak: '#e8e0c0', legs: '#8a8a80', iris: '#f0e060', spots: '#2a1e14' },
    'Schon die Römer brachten ihn aus Asien mit. Der Hahn schillert kupfern, mit grün glänzendem Kopf.', { tailStyle: 'long', tailL: 2.2, tailW: 0.3, tailAngle: 0.35, bodyH: 0.8, bodyW: 0.78, neck: 0.5 }),
  sp('nilgans', 'Nilgans', 'Alopochen aegyptiaca', 'Egyptian Goose', 'pracht', 2, 68, 'goose',
    { back: '#9a6a44', belly: '#d9c8ae', crown: '#d9cfc0', face: '#d9cfc0', mask: '#7a3e24', neck: '#c9b8a0', wing: '#7a4a2a', wingBar: '#fafafa', tail: '#1f1f1f', beak: '#e88aa0', legs: '#e88aa0', iris: '#e8a030' },
    'Stammt aus Afrika und hat sich von Parks aus entlang von Rhein und Main rasant ausgebreitet.', { neck: 0.75, legL: 0.7 }),
  sp('wellensittich', 'Wellensittich', 'Melopsittacus undulatus', 'Budgerigar', 'pracht', 2, 18, 'parrot',
    { back: '#b8cc3c', belly: '#6fd04a', crown: '#f6e040', face: '#f6e040', throat: '#f6e040', nape: '#c8d040', wing: '#8a9a3a', wingTip: '#2a2a2a', wingBar: '#e8e060', tail: '#1f4f8a', beak: '#c9b060', cere: '#3a7ae0', legs: '#9aa0b0', spots: '#2a2a6a' },
    'Wild lebt er in riesigen Schwärmen im australischen Outback – die Wildform ist immer grün-gelb.'),

  // ───────────── Selten ─────────────
  sp('eisvogel', 'Eisvogel', 'Alcedo atthis', 'Common Kingfisher', 'wasser', 3, 17, 'kingfisher',
    { back: '#1f9ad6', belly: '#e8802a', crown: '#1a6fb8', face: '#e8802a', throat: '#fafafa', nape: '#1a6fb8', wing: '#1a7a9a', tail: '#1a6fb8', beak: '#1f1f1f', legs: '#e8502a' },
    'Der „fliegende Edelstein“ stößt kopfüber ins Wasser und gräbt bis zu einen Meter lange Brutröhren in Steilufer.'),
  sp('gruenspecht', 'Grünspecht', 'Picus viridis', 'European Green Woodpecker', 'wald', 3, 32, 'woodpecker',
    { back: '#7a9a3a', belly: '#c9d0a0', crown: '#d6262b', mask: BLK, face: '#c9d0a0', wing: '#6a8a34', tail: '#4a5a2a', beak: '#5a5a50', legs: '#7a8070', iris: '#f0f0f0' },
    'Sein Ruf klingt wie lautes Lachen. Lieblingsspeise: Ameisen, die er mit zehn Zentimeter langer Zunge angelt.'),
  sp('waldkauz', 'Waldkauz', 'Strix aluco', 'Tawny Owl', 'nacht', 3, 40, 'owl',
    { back: '#8a6a48', belly: '#d9c8a8', crown: '#7a5a3c', face: '#c9b596', wing: '#7a5c3e', beak: '#c9c080', legs: '#d0c0a0', spots: '#5a4028' },
    'Sein schauriges „Huu-hu-huuu“ ist der klassische Eulenruf aus jedem Gruselfilm.'),
  sp('weissstorch', 'Weißstorch', 'Ciconia ciconia', 'White Stork', 'wasser', 3, 105, 'stork',
    { back: '#fafafa', belly: '#f4f4f2', wing: '#fafafa', wingTip: BLK, tail: '#fafafa', beak: '#e0402a', legs: '#e0402a' },
    'Zieht bis nach Südafrika und begrüßt seinen Partner am Nest mit lautem Schnabelklappern.'),
  sp('silberreiher', 'Silberreiher', 'Ardea alba', 'Great Egret', 'wasser', 3, 95, 'heron',
    { back: '#fafafa', belly: '#f6f6f4', beak: '#f0c832', legs: '#2a2a2a', iris: '#f0e060' },
    'Vor wenigen Jahrzehnten noch eine Sensation, heute ein regelmäßiger Gast auf Wiesen und an Seen.', { neck: 1.05 }),
  sp('rotmilan', 'Rotmilan', 'Milvus milvus', 'Red Kite', 'greif', 3, 65, 'raptor',
    { back: '#9a4f2a', belly: '#b8562a', crown: '#d9d4cc', face: '#d9d4cc', wing: '#7a3e22', wingTip: '#1f1f1f', tail: '#c8622e', beak: '#3a3a3a', cere: YEL, legs: YEL, iris: '#f0e8b0', spots: '#5a2e18' },
    'Über die Hälfte aller Rotmilane der Welt brütet in Deutschland – erkennbar am tief gegabelten Schwanz.', { tailStyle: 'fork', tailL: 1.3, tailW: 0.7, wing: 1.15 }),
  sp('sperber', 'Sperber', 'Accipiter nisus', 'Eurasian Sparrowhawk', 'greif', 3, 33, 'raptor',
    { back: '#5f6b78', belly: '#f0e6dc', face: '#c8805a', wing: '#56616d', tail: '#6a7682', beak: '#3a3f48', cere: YEL, legs: YEL, iris: '#f09a1e', spots: '#c8703a' },
    'Jagt Singvögel im rasanten Überraschungsflug dicht über Hecken und durch Gärten.', { bodyW: 0.68, bodyH: 0.72, legL: 0.8, legT: 0.05, tailL: 1.15, beakL: 0.28, beakT: 0.14 }),
  sp('kuckuck', 'Kuckuck', 'Cuculus canorus', 'Common Cuckoo', 'wald', 3, 33, 'songbird',
    { back: '#7a8590', belly: '#f0f0ec', breast: '#8a95a0', wing: '#5f6870', tail: '#3a3f45', beak: '#3a3a3a', legs: YEL, iris: YEL, spots: '#3a3f45' },
    'Legt seine Eier in fremde Nester – jedes Weibchen ist auf eine Wirtsvogelart spezialisiert.', { bodyL: 1.15, bodyH: 0.7, tailL: 1.4, tailW: 0.45, tailStyle: 'long', legL: 0.35, beakBend: 0.4, pitch: 0.35 }),
  sp('kernbeisser', 'Kernbeißer', 'Coccothraustes coccothraustes', 'Hawfinch', 'saenger', 3, 18, 'finch',
    { back: '#6a4a34', belly: '#d9a888', crown: '#c8804a', face: '#c8804a', front: BLK, throat: BLK, nape: '#9aa0a8', wing: '#1f2a4a', wingBar: '#fafafa', tail: '#6a4a34', beak: '#8a9aa8', legs: '#c8a088' },
    'Sein Schnabel knackt Kirschkerne – mit einem Druck von über 50 Kilogramm.', { head: 0.64, beakL: 0.4, beakT: 0.23, tailL: 0.65 }),
  sp('haubenmeise', 'Haubenmeise', 'Lophophanes cristatus', 'Crested Tit', 'wald', 3, 12, 'tit',
    { back: '#8a7458', belly: '#ece4d4', crown: '#4a4a4a', face: '#f4f2ea', mask: BLK, throat: BLK, beak: '#1f1f1f', legs: '#55657a', crest: '#3a3a3a' },
    'Unverwechselbar dank der spitzen Federhaube – lebt fast nur in Nadelwäldern.', { crest: 'tuft', crestL: 0.45 }),
  sp('kiebitz', 'Kiebitz', 'Vanellus vanellus', 'Northern Lapwing', 'wasser', 3, 30, 'wader',
    { back: '#2a5a4a', belly: '#fafafa', breast: BLK, crown: BLK, face: '#fafafa', throat: BLK, wing: '#2a4a5a', tail: BLK, beak: '#1f1f1f', legs: '#b05a5a', crest: BLK },
    'Ruft seinen Namen („kie-wit“) und vollführt in der Balz waghalsige Sturzflüge.', { crest: 'tuft', crestL: 0.75, beakL: 0.26 }),
  sp('austernfischer', 'Austernfischer', 'Haematopus ostralegus', 'Eurasian Oystercatcher', 'wasser', 3, 43, 'wader',
    { back: BLK, belly: '#fafafa', breast: BLK, face: BLK, throat: BLK, wing: BLK, wingBar: '#fafafa', beak: '#f0502a', legs: '#e8808a', iris: '#d6262b' },
    'Der „Halligstorch“ der Nordsee – öffnet Muscheln mit seinem langen, orangeroten Schnabel.', { beakL: 0.9, beakT: 0.09, legL: 0.8, legT: 0.05 }),
  sp('feldlerche', 'Feldlerche', 'Alauda arvensis', 'Eurasian Skylark', 'saenger', 3, 18, 'songbird',
    { back: '#9a8260', belly: '#f0e8d8', breast: '#d9c8a0', wing: '#8a7250', beak: '#9a8a70', legs: '#c8a888', spots: '#5a4630' },
    'Singt minutenlang im Steigflug hoch am Himmel – bis sie kaum noch zu sehen ist.', { crest: 'swept', crestL: 0.2, beakT: 0.1 }),
  sp('nachtigall', 'Nachtigall', 'Luscinia megarhynchos', 'Common Nightingale', 'saenger', 3, 16, 'songbird',
    { back: '#8a6240', belly: '#e8e0d0', tail: '#a8562a', wing: '#7a5636', beak: '#5a4636', legs: '#c8a080' },
    'Unscheinbar, aber stimmgewaltig: beherrscht über 200 Strophentypen und singt auch nachts.', { beakL: 0.32, beakT: 0.08, legL: 0.65 }),
  sp('neuntoeter', 'Neuntöter', 'Lanius collurio', 'Red-backed Shrike', 'saenger', 3, 17, 'songbird',
    { back: '#a8562a', belly: '#f0d9d0', crown: '#9aa3ad', face: '#f0e8e4', mask: BLK, wing: '#8a4a26', tail: BLK, beak: '#2a2a2a', legs: '#2a2a2a' },
    'Spießt Beute als Vorrat auf Dornen – daher der schaurige Name.', { beakL: 0.3, beakT: 0.13, beakBend: 0.6, tailL: 1.05 }),
  sp('schwarzspecht', 'Schwarzspecht', 'Dryocopus martius', 'Black Woodpecker', 'wald', 3, 46, 'woodpecker',
    { back: BLK, belly: '#1c1c20', crown: '#d6262b', nape: BLK, beak: '#d9d4c0', legs: '#4a4a50', iris: '#f0f0e0' },
    'Europas größter Specht – in seinen Höhlen wohnen später Hohltauben, Käuze und Fledermäuse.', { beakL: 0.7, beakT: 0.13 }),
  sp('kranich', 'Kranich', 'Grus grus', 'Common Crane', 'luft', 3, 115, 'crane',
    { back: '#9aa0a8', belly: '#a8aeb5', crown: '#c8322e', face: '#1f1f22', throat: '#1f1f22', nape: '#fafafa', neck: '#55585e', wing: '#8a9098', wingTip: '#1f1f1f', tail: '#3a3a3e', beak: '#c9c0a0', legs: '#2a2a2a', iris: '#d6402a' },
    'Zieht in großen Keilformationen und trompetet dabei kilometerweit hörbar.'),
  sp('kolkrabe', 'Kolkrabe', 'Corvus corax', 'Northern Raven', 'rabe', 3, 64, 'corvid',
    { back: '#141418', belly: '#17171c', wing: '#1a1c28', beak: '#141416', legs: '#141416' },
    'Der größte Singvogel der Welt – spielt, schlägt Purzelbäume in der Luft und plant voraus.', { beakL: 0.62, beakT: 0.21, bodyL: 1.2, tailL: 1.1 }),
  sp('waldohreule', 'Waldohreule', 'Asio otus', 'Long-eared Owl', 'nacht', 3, 36, 'owl',
    { back: '#9a7448', belly: '#e0c898', crown: '#8a6840', face: '#d9a868', beak: '#3a3a3a', legs: '#d9c8a0', iris: '#f08a1e', spots: '#4a3420' },
    'Die „Ohren“ sind nur Federbüschel. Im Winter schlafen oft Dutzende gemeinsam in einem Baum.', { crest: 'ears', crestL: 0.5, bodyW: 0.76, head: 0.68 }),
  sp('pirol', 'Pirol', 'Oriolus oriolus', 'Eurasian Golden Oriole', 'pracht', 3, 24, 'thrush',
    { back: '#f6cf1e', belly: '#f6d530', mask: BLK, wing: BLK, wingBar: '#f6cf1e', tail: BLK, beak: '#c8504a', legs: '#5a6068', iris: '#a0222a' },
    'Leuchtend gelb und trotzdem kaum zu sehen – sein flötendes „Düdlio“ kommt aus den höchsten Baumkronen.', { legL: 0.45 }),
  sp('gartenrotschwanz', 'Gartenrotschwanz', 'Phoenicurus phoenicurus', 'Common Redstart', 'saenger', 3, 14, 'songbird',
    { back: '#7a8590', belly: '#f0d9c0', breast: '#e8702a', front: '#fafafa', face: BLK, throat: BLK, wing: '#6a5a4a', tail: '#d2562a', beak: '#1f1f1f', legs: '#1f1f1f' },
    'Zittert ständig mit dem rostroten Schwanz und überwintert südlich der Sahara.', { beakL: 0.3, beakT: 0.08 }),
  sp('wasseramsel', 'Wasseramsel', 'Cinclus cinclus', 'White-throated Dipper', 'wasser', 3, 18, 'wren',
    { back: '#3a2e28', belly: '#4a3020', breast: '#fafafa', throat: '#fafafa', crown: '#5a4030', face: '#5a4030', beak: '#2a2a2a', legs: '#3a3a40' },
    'Der einzige Singvogel, der taucht – er läuft sogar unter Wasser über den Bachgrund.', { tailAngle: 0.6, legL: 0.55, bodyL: 0.95 }),
  sp('seidenschwanz', 'Seidenschwanz', 'Bombycilla garrulus', 'Bohemian Waxwing', 'pracht', 3, 18, 'songbird',
    { back: '#b89a80', belly: '#c9ad98', crown: '#c8946a', face: '#c8946a', mask: BLK, throat: BLK, wing: '#3a3a40', wingBar: '#f6d32d', tail: '#5a5a60', beak: '#1f1f1f', legs: '#1f1f1f', crest: '#c8946a' },
    'Wintergast aus der Taiga – in manchen Jahren fallen sie zu Tausenden bei uns ein.', { crest: 'swept', crestL: 0.5, tailL: 0.7, bodyH: 0.8 }),
  sp('gebirgsstelze', 'Gebirgsstelze', 'Motacilla cinerea', 'Grey Wagtail', 'saenger', 3, 18, 'wagtail',
    { back: '#8a9098', belly: '#f6e040', mask: '#fafafa', throat: BLK, face: '#8a9098', wing: '#2a2a2e', tail: '#1f1f22', beak: '#1f1f22', legs: '#c8a088' },
    'Trotz des Namens auch an Bächen im Flachland zu Hause – wippt unermüdlich mit dem extralangen Schwanz.', { tailL: 1.75 }),
  sp('halsbandsittich', 'Halsbandsittich', 'Psittacula krameri', 'Rose-ringed Parakeet', 'pracht', 3, 40, 'parrot',
    { back: '#6fc040', belly: '#9ad84a', face: '#7fd04a', throat: BLK, nape: '#e8708a', wing: '#5aa838', tail: '#4aa0a8', beak: '#d6322a', legs: '#8a8a80', iris: '#f0e8b0' },
    'Der Papagei vom Rhein: Wilde Kolonien leben seit Jahrzehnten in Köln, Düsseldorf und Wiesbaden.', { tailL: 1.9, bodyL: 1.1 }),
  sp('mandarinente', 'Mandarinente', 'Aix galericulata', 'Mandarin Duck', 'pracht', 3, 45, 'duck',
    { back: '#6a4a2a', belly: '#fafafa', breast: '#6a2a5a', crown: '#2a5a4a', face: '#f0e0c8', nape: '#c8622e', throat: '#e8802a', neck: '#e8802a', wing: '#e8902a', wingBar: '#1f4f8a', tail: '#4a3a2a', beak: '#d6322a', legs: '#e8a030', crest: '#2a5a4a' },
    'Stammt aus Ostasien und brütet – für eine Ente ungewöhnlich – in Baumhöhlen.', { crest: 'swept', crestL: 0.45, beakL: 0.36, beakT: 0.16, bodyL: 1.1 }),

  // ───────────── Sehr selten ─────────────
  sp('uhu', 'Uhu', 'Bubo bubo', 'Eurasian Eagle-Owl', 'nacht', 4, 68, 'owl',
    { back: '#8a6234', belly: '#d9a85a', crown: '#7a5630', face: '#c8a070', beak: '#2a2a2a', legs: '#d9b888', iris: '#f0781e', spots: '#2a1e14' },
    'Europas größte Eule – mit bis zu 1,70 m Flügelspannweite und orange glühenden Augen.', { crest: 'ears', crestL: 0.62, bodyW: 0.94, eye: 0.26 }),
  sp('wanderfalke', 'Wanderfalke', 'Falco peregrinus', 'Peregrine Falcon', 'greif', 4, 45, 'raptor',
    { back: '#4a5562', belly: '#f2ece0', crown: '#2a2f38', face: '#f2ece0', mask: '#2a2f38', throat: '#fafafa', wing: '#3f4955', tail: '#56606c', beak: '#5a6068', cere: YEL, legs: YEL, spots: '#3a3f48' },
    'Das schnellste Tier der Welt: erreicht im Sturzflug über 300 km/h.', { beakL: 0.3, beakT: 0.15, tailL: 0.85 }),
  sp('wiedehopf', 'Wiedehopf', 'Upupa epops', 'Eurasian Hoopoe', 'pracht', 4, 27, 'songbird',
    { back: '#d99a6a', belly: '#f0d9c0', breast: '#d99a6a', crown: '#e0a070', wing: BLK, wingBar: '#fafafa', tail: BLK, beak: '#3a3a3a', legs: '#5a5a60', crest: '#e8904a' },
    'Stellt bei Aufregung seine Federhaube wie einen Fächer auf. Die Nestlinge wehren Feinde mit übelriechendem Sekret ab.', { beakL: 0.95, beakT: 0.07, beakBend: 1.2, crest: 'fan', crestL: 0.6, tailL: 0.8, legL: 0.4 }),
  sp('bienenfresser', 'Bienenfresser', 'Merops apiaster', 'European Bee-eater', 'pracht', 4, 28, 'songbird',
    { back: '#b85a2a', belly: '#2fb8c8', crown: '#a8502a', face: '#2fb8c8', throat: '#f6d32d', mask: BLK, wing: '#3aa07a', tail: '#2a8a7a', beak: BLK, legs: '#4a4a50', iris: '#c0222a' },
    'Einer der buntesten Vögel Europas. Fängt Bienen und Wespen im Flug und streift vor dem Fressen den Stachel ab.', { bodyL: 1.1, bodyH: 0.68, bodyW: 0.64, beakL: 0.72, beakT: 0.07, beakBend: 0.9, tailL: 1.3, tailW: 0.3, tailStyle: 'long', legL: 0.3, wing: 1.2 }),
  sp('schleiereule', 'Schleiereule', 'Tyto alba', 'Western Barn Owl', 'nacht', 4, 34, 'owl',
    { back: '#d9a85a', belly: '#f7f2e8', crown: '#c8a060', face: '#fafafa', beak: '#e8d8c8', legs: '#e8d8c0', spots: '#8a8a90' },
    'Hört Mäuse in völliger Dunkelheit – ihr herzförmiger Gesichtsschleier bündelt den Schall wie ein Trichter.', { bodyW: 0.74, bodyH: 0.76, legL: 0.55, eye: 0.17, head: 0.7 }),
  sp('seeadler', 'Seeadler', 'Haliaeetus albicilla', 'White-tailed Eagle', 'greif', 4, 85, 'raptor',
    { back: '#6a5238', belly: '#7a6044', crown: '#c9b898', face: '#c9b898', wing: '#5a4630', tail: '#fafafa', beak: '#f0c832', cere: '#f0c832', legs: YEL, iris: '#f0e0a0' },
    'Bis zu 2,40 m Spannweite – wegen seiner breiten Flügel auch „fliegendes Scheunentor“ genannt.', { beakL: 0.52, beakT: 0.22, bodyW: 0.88, bodyH: 0.86, tailL: 0.7, legT: 0.085 }),
  sp('schwarzstorch', 'Schwarzstorch', 'Ciconia nigra', 'Black Stork', 'wald', 4, 97, 'stork',
    { back: '#1f2a2a', belly: '#fafafa', breast: '#1f2a2a', neck: '#1f2626', wing: '#1c2a30', tail: BLK, beak: '#d6322a', legs: '#d6322a' },
    'Der scheue Verwandte des Weißstorchs lebt versteckt in alten, ruhigen Wäldern mit Bächen.'),
  sp('fischadler', 'Fischadler', 'Pandion haliaetus', 'Osprey', 'greif', 4, 58, 'raptor',
    { back: '#4a3a2e', belly: '#fafafa', crown: '#fafafa', face: '#fafafa', nape: '#fafafa', mask: '#3a2e24', wing: '#3f3228', tail: '#6a5a4a', beak: '#2a2a2a', cere: '#6a7a8a', legs: '#c9d0d4', iris: '#f0d832' },
    'Stürzt sich mit vorgestreckten Fängen ins Wasser und trägt den Fisch mit dem Kopf voran davon.', { wing: 1.15 }),
  sp('habicht', 'Habicht', 'Accipiter gentilis', 'Northern Goshawk', 'greif', 4, 55, 'raptor',
    { back: '#5a6068', belly: '#f0f0ec', crown: '#3f444c', mask: '#fafafa', face: '#5a6068', wing: '#50565e', tail: '#6a7078', beak: '#3a3f48', cere: YEL, legs: YEL, iris: '#f0781e', spots: '#4a4f58' },
    'Kräftiger, wendiger Waldjäger – schlägt Beute bis zur Größe einer Krähe oder eines Hasen.', { bodyW: 0.82, tailL: 1.1 }),
  sp('blaukehlchen', 'Blaukehlchen', 'Luscinia svecica', 'Bluethroat', 'saenger', 4, 14, 'songbird',
    { back: '#7a6850', belly: '#f0ebe0', breast: '#1f6fd6', throat: '#1f6fd6', face: '#7a6850', mask: '#f0e8d8', tail: '#a8562a', beak: '#2a2a2a', legs: '#3a3028' },
    'Trägt ein leuchtend blaues Lätzchen und flicht Imitationen anderer Vögel in seinen Gesang ein.', { beakL: 0.3, beakT: 0.08, legL: 0.7 }),
  sp('steinkauz', 'Steinkauz', 'Athene noctua', 'Little Owl', 'nacht', 4, 22, 'owl',
    { back: '#7a6048', belly: '#ece4d0', face: '#c9b8a0', mask: '#f0ebe0', beak: '#d9d080', legs: '#d9d0b8', iris: '#f0e032', spots: '#6a5038' },
    'Die Eule der Göttin Athene – oft schon tagsüber auf Zaunpfählen und in alten Obstbäumen zu sehen.', { legL: 0.5, bodyL: 0.95, head: 0.72 }),
  sp('sperlingskauz', 'Sperlingskauz', 'Glaucidium passerinum', 'Eurasian Pygmy Owl', 'nacht', 4, 17, 'owl',
    { back: '#6a5440', belly: '#f0ebe0', face: '#a89880', mask: '#e8e0d0', beak: '#d9d080', legs: '#d9d0b8', iris: '#f0d832', spots: '#5a4636' },
    'Europas kleinste Eule ist kaum größer als ein Star – jagt aber Vögel fast ihrer eigenen Größe.', { bodyL: 0.9, bodyW: 0.8, head: 0.66, eye: 0.2, tailL: 0.65 }),
  sp('ziegenmelker', 'Ziegenmelker', 'Caprimulgus europaeus', 'European Nightjar', 'nacht', 4, 27, 'swallow',
    { back: '#7a6a58', belly: '#9a8a70', throat: '#e8e0d0', mask: '#4a3e32', wing: '#6a5a48', wingBar: '#d9ccb0', tail: '#5a4c3e', beak: '#2a2a2a', legs: '#6a5a50', spots: '#3a3028' },
    'Dämmerungsjäger mit riesigem Rachen: fängt Nachtfalter im Flug und schnurrt minutenlang wie ein fernes Moped.', { tailStyle: 'fan', tailL: 1.1, tailW: 0.45, head: 0.54, eye: 0.23, beakL: 0.14, beakT: 0.12, legL: 0.18, pitch: 0.2, bodyW: 0.7 }),
  sp('wendehals', 'Wendehals', 'Jynx torquilla', 'Eurasian Wryneck', 'wald', 4, 17, 'songbird',
    { back: '#9a8a70', belly: '#e8dcc0', mask: '#5a4030', nape: '#5a4a38', wing: '#8a7860', beak: '#6a5a48', legs: '#9a8a70', spots: '#5a4a38' },
    'Ein Specht, der nicht hämmert: Bei Gefahr verdreht er schlangenartig den Hals und zischt.', { beakT: 0.1, tailL: 1 }),
  sp('rebhuhn', 'Rebhuhn', 'Perdix perdix', 'Grey Partridge', 'wald', 4, 30, 'grouse',
    { back: '#a88a60', belly: '#c9c8c4', breast: '#a8adb5', face: '#e8904a', throat: '#e8904a', neck: '#a8adb5', wing: '#9a7a50', tail: '#c8622e', beak: '#c9c8b0', legs: '#a8a8a0', spots: '#6a3a20' },
    'Früher Allerweltsvogel der Felder, heute stark gefährdet: Der Bestand ist europaweit um über 90 % eingebrochen.', { tailL: 0.4, tailW: 0.6, tailAngle: 0, neck: 0.25, neckT: 0.3, bodyL: 1.1, head: 0.44, legL: 0.45 }),
  sp('basstoelpel', 'Basstölpel', 'Morus bassanus', 'Northern Gannet', 'wasser', 4, 94, 'gull',
    { back: '#fafafa', belly: '#f6f6f4', crown: '#f0d890', face: '#f0d890', wing: '#fafafa', wingTip: BLK, beak: '#b8c8d0', legs: '#2a2a2a', iris: '#c8d8e8' },
    'Brütet in Deutschland nur auf Helgoland und stürzt sich mit bis zu 100 km/h ins Meer.', { beakL: 0.72, beakT: 0.15, beakBend: 0, neck: 0.35, tailL: 0.8, tailW: 0.3 }),
  sp('flamingo', 'Rosaflamingo', 'Phoenicopterus roseus', 'Greater Flamingo', 'pracht', 4, 130, 'flamingo',
    { back: '#f8c0c8', belly: '#fad4d8', wing: '#f06a80', wingTip: BLK, neck: '#f8c8d0', face: '#fad4d8', front: '#f0a0a8', beak: '#2a2a2a', legs: '#f07a90', iris: '#f0e060' },
    'Im Zwillbrocker Venn im Münsterland brütet eine der nördlichsten Flamingokolonien der Welt.'),

  // ───────────── Legendär ─────────────
  sp('steinadler', 'Steinadler', 'Aquila chrysaetos', 'Golden Eagle', 'greif', 5, 85, 'raptor',
    { back: '#4a3626', belly: '#5a4230', crown: '#c8964a', nape: '#c8964a', face: '#6a4e34', wing: '#3f2e20', tail: '#3a2a1e', beak: '#3a3a40', cere: YEL, legs: YEL, iris: '#8a5a2a' },
    'König der Alpen: erspäht einen Hasen aus über einem Kilometer Entfernung.', { beakL: 0.46, beakT: 0.21, bodyW: 0.88, bodyH: 0.86, legT: 0.085 }),
  sp('bartgeier', 'Bartgeier', 'Gypaetus barbatus', 'Bearded Vulture', 'greif', 5, 110, 'raptor',
    { back: '#2a2c32', belly: '#e8a050', crown: '#f2e6d0', face: '#f2e6d0', mask: BLK, neck: '#e8a050', wing: '#2a2c34', tail: '#2a2c32', beak: '#5a5a58', legs: '#9a9a98', iris: '#f0e8c0' },
    'Ernährt sich fast nur von Knochen, die er aus großer Höhe auf Felsen zerschellen lässt. In den Alpen wieder angesiedelt.', { beakL: 0.48, beakT: 0.2, tailL: 1.3, tailW: 0.45, tailStyle: 'long', wing: 1.2, bodyH: 0.84 }),
  sp('auerhuhn', 'Auerhuhn', 'Tetrao urogallus', 'Western Capercaillie', 'wald', 5, 85, 'grouse',
    { back: '#2a2a30', belly: '#1f1f24', breast: '#1f5a4a', mask: '#d6262b', neck: '#33343c', wing: '#5a3e2a', tail: BLK, beak: '#e8e0c0', legs: '#5a5048' },
    'Der größte Hühnervogel Europas – bei der Balz so vertieft, dass er kurzzeitig nichts hört.', { tailAngle: 1.25, tailW: 1.5, tailL: 1 }),
  sp('grosstrappe', 'Großtrappe', 'Otis tarda', 'Great Bustard', 'pracht', 5, 100, 'grouse',
    { back: '#c8843a', belly: '#fafafa', breast: '#c8743a', crown: '#b8bcc4', face: '#b8bcc4', neck: '#b8bcc4', wing: '#f4f4f2', tail: '#c8843a', beak: '#8a8a80', legs: '#9a9a80', spots: '#2a1e14' },
    'Mit bis zu 16 kg einer der schwersten flugfähigen Vögel der Welt. In Deutschland nur noch in Brandenburg und Sachsen-Anhalt.', { legL: 1, neck: 0.85, tailAngle: 0.5, tailW: 0.9, tailL: 0.6, beakBend: 0.2 }),
  sp('schneeeule', 'Schnee-Eule', 'Bubo scandiacus', 'Snowy Owl', 'nacht', 5, 60, 'owl',
    { back: '#fafafa', belly: '#f6f6f6', face: '#ffffff', beak: '#2a2a2a', legs: '#f4f4f4', iris: '#f0d832', spots: '#3a3a40' },
    'Jägerin der Arktis – verirrt sich nur in seltenen Ausnahmewintern bis nach Deutschland.', { eye: 0.2, bodyW: 0.92 }),
  sp('mauerlaeufer', 'Mauerläufer', 'Tichodroma muraria', 'Wallcreeper', 'pracht', 5, 16, 'songbird',
    { back: '#8a9098', belly: '#5a5f66', throat: BLK, wing: '#c8223a', wingTip: BLK, tail: BLK, beak: '#1f1f1f', legs: '#1f1f1f' },
    'Der „Alpenschmetterling“ klettert an senkrechten Felswänden und zuckt dabei mit karminroten Flügeln.', { pitch: 0.9, beakL: 0.65, beakT: 0.06, beakBend: 0.7, tailL: 0.6, wing: 1.15, legL: 0.4 }),
];

export const SPECIES_BY_ID: Record<string, Species> = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

export function lookOf(s: Species): Look {
  return { ...BASE, ...ARCH[s.arch].look, ...s.s };
}

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function seedOf(s: Species): number {
  return hash(s.id);
}

export interface Stats { hp: number; atk: number; def: number; spd: number }

/** Grundwerte einer Art auf Stufe 1 (ohne Sterne). */
export function baseStats(s: Species): Stats {
  const [hp, atk, def, spd] = ARCH[s.arch].stats;
  const boost = RARITY[s.rarity].boost;
  const h = hash(s.id);
  const jit = (n: number) => 0.94 + (((h >> n) & 0xff) / 255) * 0.12;
  return {
    hp: Math.round(hp * 2 * boost * jit(0)),
    atk: Math.round(atk * boost * jit(8)),
    def: Math.round(def * boost * jit(16)),
    spd: Math.round(spd * boost * jit(24)),
  };
}

/** Größenfaktor für die Darstellung im Kampf (dezent). */
export function displayScale(s: Species): number {
  return Math.min(1.25, Math.max(0.8, 0.8 + Math.log10(s.cm / 10) * 0.35));
}
