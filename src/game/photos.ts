import { del, get, keys, set } from 'idb-keyval';
import { useEffect, useState } from 'react';

// Fotos liegen als Blobs in der Browser-Datenbank (IndexedDB) – sie verlassen das Gerät nicht.

const key = (id: string) => `photo:${id}`;

export async function savePhoto(id: string, blob: Blob) {
  await set(key(id), blob);
}

export async function loadPhoto(id: string): Promise<Blob | undefined> {
  return get<Blob>(key(id));
}

export async function deletePhoto(id: string) {
  await del(key(id));
}

export async function clearPhotos() {
  const all = await keys();
  await Promise.all(all.filter((k) => typeof k === 'string' && k.startsWith('photo:')).map((k) => del(k)));
}

/** Liest ein Bild so, dass es auf jedem Browser klappt (ältere Safari-Versionen kennen nicht alle Wege). */
async function decodeImage(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; done(): void }> {
  if ('createImageBitmap' in window) {
    try {
      let bitmap: ImageBitmap;
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      } catch {
        bitmap = await createImageBitmap(file);
      }
      return { source: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
    } catch {
      /* weiter mit dem klassischen Weg */
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
}

/** Verkleinert ein Foto auf höchstens `max` Pixel Kantenlänge und speichert es als JPEG. */
export async function shrinkImage(file: Blob, max = 1280, quality = 0.82): Promise<Blob> {
  const image = await decodeImage(file);
  const scale = Math.min(1, max / Math.max(image.width, image.height));
  const w = Math.max(1, Math.round(image.width * scale));
  const h = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(image.source, 0, 0, w, h);
  image.done();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Bild konnte nicht verarbeitet werden'))), 'image/jpeg', quality),
  );
}

/** Fingerabdruck eines Fotos – damit dasselbe Bild nicht zweimal als Beleg dient. */
export async function photoFingerprint(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (globalThis.crypto?.subtle) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return Array.from(digest.slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Ohne sichere Verbindung (z. B. Test im WLAN über http) steht SHA-256 nicht bereit
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 16777619);
  return `f${(h >>> 0).toString(16)}-${bytes.length}`;
}

export function usePhotoUrl(id: string | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!id) return;
    let alive = true;
    let made: string | undefined;
    loadPhoto(id).then((blob) => {
      if (!alive || !blob) return;
      made = URL.createObjectURL(blob);
      setUrl(made);
    });
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
      setUrl(undefined);
    };
  }, [id]);
  return url;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(url: string): Promise<Blob> {
  return (await fetch(url)).blob();
}
