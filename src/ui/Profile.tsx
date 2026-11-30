import { useRef, useState, type CSSProperties } from 'react';
import { SPECIES } from '../data/species';
import { RARITY, RARITY_ORDER } from '../data/types';
import { blobToDataUrl, clearPhotos, dataUrlToBlob, loadPhoto, savePhoto } from '../game/photos';
import { rankFor } from '../game/progression';
import { getSave, replaceSave, resetSave, scoreOf, setName, totalSightings, trophies, useSave } from '../game/store';
import { Feathers, Icon } from './common';

async function exportBackup(): Promise<void> {
  const save = getSave();
  const photos: Record<string, string> = {};
  for (const bird of Object.values(save.birds)) {
    for (const s of bird.sightings) {
      const blob = await loadPhoto(s.photoId);
      if (blob) photos[s.photoId] = await blobToDataUrl(blob);
    }
  }
  const json = JSON.stringify({ app: 'schwarm', version: 1, save, photos });
  const name = `schwarm-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([json], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Schwarm-Sicherung' });
      return;
    } catch {
      /* Teilen abgebrochen – dann eben als Download */
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function importBackup(file: File): Promise<void> {
  const data = JSON.parse(await file.text());
  if (data?.app !== 'schwarm' || !data.save) throw new Error('Keine Schwarm-Sicherung');
  await clearPhotos();
  for (const [id, url] of Object.entries(data.photos ?? {})) {
    if (typeof url === 'string' && url.startsWith('data:image/')) await savePhoto(id, await dataUrlToBlob(url));
  }
  replaceSave(data.save);
}

export function Profile() {
  const save = useSave();
  const [note, setNote] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const score = scoreOf(save);
  const rank = rankFor(score);
  const owned = Object.values(save.birds);
  const list = trophies(save);
  const done = list.filter((t) => t.done).length;
  const maxLevel = owned.reduce((m, b) => Math.max(m, b.level), 0);

  const run = async (job: () => Promise<void>, ok: string, fail: string) => {
    setNote('Einen Moment …');
    try {
      await job();
      setNote(ok);
    } catch {
      setNote(fail);
    }
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{rank.name}</p>
          <h1>Profil</h1>
        </div>
        <Feathers count={save.feathers} />
      </header>

      <section className="panel">
        <label className="field">
          <span>Dein Name (für Duelle)</span>
          <input type="text" value={save.name} maxLength={20} placeholder="z. B. Alex" onChange={(e) => setName(e.target.value)} />
        </label>
      </section>

      <section className="panel">
        <div className="tiles">
          <div><b>{owned.length}</b><span>Arten</span></div>
          <div><b>{totalSightings(save)}</b><span>Sichtungen</span></div>
          <div><b>{score.toLocaleString('de-DE')}</b><span>Punkte</span></div>
          <div><b>{save.wins}</b><span>Siege</span></div>
          <div><b>{maxLevel || '–'}</b><span>Höchste Stufe</span></div>
          <div><b>{done}</b><span>Trophäen</span></div>
        </div>
      </section>

      <section className="panel">
        <h3>Sammlung nach Seltenheit</h3>
        {RARITY_ORDER.map((r) => {
          const total = SPECIES.filter((s) => s.rarity === r).length;
          const have = SPECIES.filter((s) => s.rarity === r && save.birds[s.id]).length;
          return (
            <div key={r} className="stat wide">
              <span>{RARITY[r].name}</span>
              <div className="bar"><i style={{ width: `${(have / total) * 100}%`, background: RARITY[r].color }} /></div>
              <b>{have}/{total}</b>
            </div>
          );
        })}
      </section>

      <section className="panel">
        <div className="panel-head">
          <h3>Trophäen</h3>
          <span className="hint">{done}/{list.length}</span>
        </div>
        <div className="trophies">
          {list.map((t) => (
            <div key={t.id} className={`trophy ${t.done ? 'done' : ''}`} style={{ '--c': '#ff9f0a' } as CSSProperties}>
              <span className="trophy-icon"><Icon name="trophy" size={24} stroke={1.7} /></span>
              <b>{t.name}</b>
              <span>{t.desc}</span>
              {!t.done && <em>{t.progress}</em>}
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h3>Deine Daten</h3>
        <p className="lead">Sammlung und Fotos liegen nur auf diesem Gerät. Sichere sie regelmäßig – besonders vor einem Gerätewechsel.</p>
        <div className="actions">
          <button className="btn secondary" onClick={() => run(exportBackup, 'Sicherung erstellt.', 'Sicherung fehlgeschlagen.')}>
            <Icon name="up" size={19} /> Sichern
          </button>
          <button className="btn secondary" onClick={() => fileInput.current?.click()}>
            <Icon name="down" size={19} /> Wiederherstellen
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void run(() => importBackup(f), 'Sammlung wiederhergestellt.', 'Diese Datei ist keine gültige Sicherung.');
          }}
        />
        {note && <p className="hint">{note}</p>}
        {confirmReset ? (
          <div className="actions">
            <button className="btn plain" onClick={() => setConfirmReset(false)}>Abbrechen</button>
            <button
              className="btn danger-fill"
              onClick={() => {
                setConfirmReset(false);
                void run(async () => { await clearPhotos(); resetSave(); }, 'Alles gelöscht.', 'Löschen fehlgeschlagen.');
              }}
            >
              Endgültig löschen
            </button>
          </div>
        ) : (
          <button className="btn plain danger" onClick={() => setConfirmReset(true)}>Sammlung zurücksetzen</button>
        )}
      </section>

      <p className="footnote">Schwarm 0.1 · {SPECIES.length} Arten · Seltenheit bezogen auf Deutschland</p>
    </div>
  );
}
