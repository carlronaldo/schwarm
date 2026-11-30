import { useEffect, useState } from 'react';
import { SPECIES_BY_ID } from '../data/species';
import { buildBird } from './bird';
import { createStage, type Stage } from './stage';

// Kartenbilder: Jede Art wird einmal mit einer gemeinsamen, unsichtbaren Bühne
// gerendert und als Bild zwischengespeichert. So braucht die Sammlung nur einen
// einzigen 3D-Kontext statt hundert.

const SIZE = 360;
const cache = new Map<string, string>();
const waiting = new Map<string, ((url: string) => void)[]>();
const queue: string[] = [];
let stage: Stage | null = null;
let busy = false;
let idleTimer: ReturnType<typeof setTimeout> | undefined;

function renderOne(id: string): string {
  if (!stage) {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    stage = createStage(canvas, { pixelRatio: 1, distance: 6.1, target: [0, 1, 0] });
    stage.resize(SIZE, SIZE);
  }
  const rig = buildBird(SPECIES_BY_ID[id]);
  rig.root.rotation.y = -0.62;
  rig.update(0.4, 0);
  stage.scene.add(rig.root);
  stage.render();
  const url = stage.renderer.domElement.toDataURL('image/webp', 0.9);
  stage.scene.remove(rig.root);
  rig.dispose();
  return url;
}

function pump() {
  if (busy) return;
  const id = queue.shift();
  if (!id) {
    // Bühne nach kurzer Ruhe freigeben
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (queue.length === 0 && stage) {
        stage.dispose();
        stage = null;
      }
    }, 4000);
    return;
  }
  busy = true;
  clearTimeout(idleTimer);
  setTimeout(() => {
    let url = '';
    try {
      url = renderOne(id);
      cache.set(id, url);
    } catch (err) {
      console.error('Kartenbild fehlgeschlagen', id, err);
    }
    waiting.get(id)?.forEach((fn) => fn(url));
    waiting.delete(id);
    busy = false;
    pump();
  }, 0);
}

export function getThumb(id: string): Promise<string> {
  const hit = cache.get(id);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    const list = waiting.get(id);
    if (list) list.push(resolve);
    else {
      waiting.set(id, [resolve]);
      queue.push(id);
      pump();
    }
  });
}

export function useThumb(id: string): string | undefined {
  const [url, setUrl] = useState(() => cache.get(id));
  useEffect(() => {
    let alive = true;
    const hit = cache.get(id);
    setUrl(hit);
    if (!hit) getThumb(id).then((u) => alive && u && setUrl(u));
    return () => {
      alive = false;
    };
  }, [id]);
  return url;
}
