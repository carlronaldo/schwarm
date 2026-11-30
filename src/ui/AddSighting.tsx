import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { SPECIES, SPECIES_BY_ID } from '../data/species';
import { RARITY } from '../data/types';
import { shrinkImage } from '../game/photos';
import { RESIGHT_XP, starsFor, TRAIN_PER_SIGHTING } from '../game/progression';
import { addSighting, DuplicatePhotoError, today, useSave, type SightingResult } from '../game/store';
import { BirdView } from './BirdView';
import { Icon, RarityBadge, Sheet, StarRow, Thumb, TypeBadge } from './common';

export function AddSighting({ preset, onClose, onDone }: { preset?: string; onClose(): void; onDone(r: SightingResult): void }) {
  const save = useSave();
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string>();
  const [species, setSpecies] = useState<string | null>(preset ?? null);
  const [query, setQuery] = useState('');
  const [date, setDate] = useState(today());
  const [place, setPlace] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const cameraInput = useRef<HTMLInputElement>(null);
  const libraryInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      setPhoto(await shrinkImage(file));
    } catch {
      setError('Dieses Bild konnte nicht gelesen werden. Versuche ein anderes Foto.');
    } finally {
      setBusy(false);
    }
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SPECIES.filter((s) => !q || `${s.de} ${s.sci} ${s.en}`.toLowerCase().includes(q)).sort((a, b) => a.de.localeCompare(b.de, 'de'));
  }, [query]);

  const submit = async () => {
    if (!photo || !species || busy) return;
    setBusy(true);
    try {
      onDone(await addSighting(species, photo, date || today(), place));
    } catch (err) {
      setError(
        err instanceof DuplicatePhotoError
          ? 'Dieses Foto hast du für diese Art schon verwendet. Als Beleg zählt nur ein neues Bild.'
          : 'Speichern fehlgeschlagen. Ist der Gerätespeicher voll?',
      );
      setBusy(false);
    }
  };

  const chosen = species ? SPECIES_BY_ID[species] : null;

  return (
    <Sheet title="Neue Sichtung" onClose={onClose} tall>
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0])} />
      <input ref={libraryInput} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />

      {!photo ? (
        <div className="add-start">
          <div className="add-art"><Icon name="camera" size={44} stroke={1.5} /></div>
          <h3>Welchen Vogel hast du gesehen?</h3>
          <p>Dein Foto bleibt auf diesem Gerät. Es dient als Beleg deiner Sichtung und erscheint in deiner Sammlung.</p>
          <button className="btn" onClick={() => cameraInput.current?.click()} disabled={busy}>
            <Icon name="camera" size={20} /> Foto aufnehmen
          </button>
          <button className="btn secondary" onClick={() => libraryInput.current?.click()} disabled={busy}>
            <Icon name="photo" size={20} /> Aus Mediathek wählen
          </button>
          {error && <p className="error">{error}</p>}
        </div>
      ) : (
        <div className="add-form">
          <div className="add-photo">
            {preview && <img src={preview} alt="Dein Foto" />}
            <button className="round-btn glass" onClick={() => libraryInput.current?.click()} aria-label="Anderes Foto wählen">
              <Icon name="swap" size={18} />
            </button>
          </div>

          <h3 className="field-title">Art</h3>
          {chosen ? (
            <button className="species-row chosen" onClick={() => setSpecies(null)}>
              <Thumb sp={chosen} />
              <span>
                <b>{chosen.de}</b>
                <em>{chosen.sci}</em>
              </span>
              <span className="link">Ändern</span>
            </button>
          ) : (
            <>
              <label className="search">
                <Icon name="search" size={17} stroke={2.2} />
                <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name eingeben, z. B. Eichelhäher" aria-label="Art suchen" />
              </label>
              <div className="species-list">
                {results.map((s) => {
                  const n = save.birds[s.id]?.sightings.length ?? 0;
                  return (
                    <button key={s.id} className="species-row" onClick={() => setSpecies(s.id)}>
                      <Thumb sp={s} />
                      <span>
                        <b>{s.de}</b>
                        <em>{s.sci}</em>
                      </span>
                      <span className="row-end">
                        {n > 0 && <small>{n}× gesehen</small>}
                        <i className="dot" style={{ background: RARITY[s.rarity].color }} />
                      </span>
                    </button>
                  );
                })}
                {results.length === 0 && <p className="hint center">Diese Art ist noch nicht im Verzeichnis.</p>}
              </div>
            </>
          )}

          {chosen && (
            <>
              <div className="fields">
                <label>
                  <span>Datum</span>
                  <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
                </label>
                <label>
                  <span>Ort (freiwillig)</span>
                  <input type="text" value={place} maxLength={40} placeholder="z. B. Stadtpark" onChange={(e) => setPlace(e.target.value)} />
                </label>
              </div>
              {error && <p className="error">{error}</p>}
              <button className="btn" onClick={submit} disabled={busy}>
                {save.birds[chosen.id] ? 'Sichtung eintragen' : 'Zur Sammlung hinzufügen'}
              </button>
              {save.birds[chosen.id] && (
                <p className="hint center">Bringt +{RESIGHT_XP} Erfahrung und {TRAIN_PER_SIGHTING} Trainingseinheiten für diese Art.</p>
              )}
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}

/** Der große Moment nach dem Hinzufügen. */
export function Reveal({ result, onClose }: { result: SightingResult; onClose(): void }) {
  const save = useSave();
  const sp = SPECIES_BY_ID[result.speciesId];
  const owned = save.birds[sp.id];
  return (
    <div className={`fullscreen reveal r${sp.rarity}`} style={{ '--rc': RARITY[sp.rarity].color } as CSSProperties}>
      <div className="reveal-glow" />
      <div className="reveal-top">
        <p className="eyebrow">{result.isNew ? 'Neu entdeckt' : `Sichtung Nr. ${result.count}`}</p>
        <h1>{sp.de}</h1>
        <p className="sci">{sp.sci}</p>
      </div>
      <div className="reveal-stage"><BirdView id={sp.id} enter /></div>
      <div className="reveal-bottom">
        <div className="badges center">
          <RarityBadge rarity={sp.rarity} />
          <TypeBadge type={sp.type} />
        </div>
        <ul className="rewards">
          {result.isNew && <li><b>+{RARITY[sp.rarity].points}</b> Sammelpunkte</li>}
          <li><b>+{result.feathers}</b> Federn</li>
          {result.xp > 0 && <li><b>+{result.xp}</b> Erfahrung</li>}
          {result.trainings > 0 && <li><b>+{result.trainings}</b> Training</li>}
          {result.levelUps > 0 && owned && <li className="up">Stufe {owned.level} erreicht</li>}
          {result.starUp && <li className="up"><StarRow stars={starsFor(result.count)} size={14} /> Neuer Stern</li>}
        </ul>
        <button className="btn" onClick={onClose}>Weiter</button>
      </div>
    </div>
  );
}
