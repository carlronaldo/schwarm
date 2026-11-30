import { SPECIES_BY_ID } from '../data/species';
import { buildBird } from './bird';
import { createStage, type Stage } from './stage';

// Flug-Bilder für die Schwarmschlacht. Dort fliegen bis zu 240 Vögel gleichzeitig –
// zu viele für echte 3D-Figuren auf dem Handy. Deshalb wird jede Art einmal als
// kleine 3D-Aufnahme mit zwei Flügelstellungen gerendert und danach als Bild gezeichnet.

export type View = 'front' | 'back';
export type FlightFrames = [HTMLCanvasElement, HTMLCanvasElement];

export const SPRITE = 128;
const cache = new Map<string, FlightFrames>();
let stage: Stage | null = null;

function render(id: string, view: View): FlightFrames {
  if (!stage) {
    const canvas = document.createElement('canvas');
    canvas.width = SPRITE;
    canvas.height = SPRITE;
    stage = createStage(canvas, { pixelRatio: 1, distance: 6.2, target: [0, 1.1, 0], height: 3, ground: false });
    stage.resize(SPRITE, SPRITE);
  }
  const rig = buildBird(SPECIES_BY_ID[id]);
  // Gegner fliegen auf die Kamera zu, die eigenen Vögel sieht man von hinten
  rig.root.rotation.y = view === 'front' ? -0.4 : Math.PI + 0.4;
  stage.scene.add(rig.root);
  const frames = [0.35, 1.25].map((flap) => {
    rig.pose(flap, true);
    stage!.render();
    const copy = document.createElement('canvas');
    copy.width = SPRITE;
    copy.height = SPRITE;
    copy.getContext('2d')!.drawImage(stage!.renderer.domElement, 0, 0);
    return copy;
  }) as FlightFrames;
  stage.scene.remove(rig.root);
  rig.dispose();
  return frames;
}

export function flightFrames(id: string, view: View): FlightFrames | undefined {
  return cache.get(`${id}:${view}`);
}

/** Rendert alle benötigten Flug-Bilder in kleinen Portionen, damit die Oberfläche flüssig bleibt. */
export async function preloadFlight(list: { id: string; view: View }[], onProgress: (share: number) => void, isCancelled: () => boolean) {
  const todo = list.filter((x) => !cache.has(`${x.id}:${x.view}`));
  let done = 0;
  for (const item of todo) {
    if (isCancelled()) break;
    try {
      cache.set(`${item.id}:${item.view}`, render(item.id, item.view));
    } catch (err) {
      console.error('Flug-Bild fehlgeschlagen', item.id, err);
    }
    done++;
    if (done % 3 === 0) {
      onProgress(done / todo.length);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  onProgress(1);
}

export function releaseFlightStage() {
  stage?.dispose();
  stage = null;
}
