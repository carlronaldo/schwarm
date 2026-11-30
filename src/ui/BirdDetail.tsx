import { useState, type CSSProperties } from 'react';
import { SPECIES_BY_ID } from '../data/species';
import { MOVE_UNLOCK, movesFor, RARITY, TYPE_INFO, TYPE_ORDER } from '../data/types';
import { usePhotoUrl } from '../game/photos';
import { MAX_LEVEL, nextStarAt, starsFor, statsOf, TEAM_SIZE, TRAIN_COST, TRAIN_PER_SIGHTING, xpForNext } from '../game/progression';
import { getSave, removeSighting, toggleTeam, train, useSave, type Sighting } from '../game/store';
import { BirdView } from './BirdView';
import { formatDate, Icon, RarityBadge, StarRow, TypeBadge } from './common';

function Photo({ sighting, onDelete }: { sighting: Sighting; onDelete(): void }) {
  const url = usePhotoUrl(sighting.photoId);
  const [confirm, setConfirm] = useState(false);
  return (
    <figure className="photo">
      <div className="photo-img">{url && <img src={url} alt={`Sichtung vom ${formatDate(sighting.date)}`} />}</div>
      <figcaption>
        <span>
          <b>{formatDate(sighting.date)}</b>
          {sighting.place && <em>{sighting.place}</em>}
        </span>
        {confirm ? (
          <button className="link danger" onClick={onDelete}>Wirklich löschen?</button>
        ) : (
          <button className="icon-btn" onClick={() => setConfirm(true)} aria-label="Sichtung löschen">
            <Icon name="trash" size={17} />
          </button>
        )}
      </figcaption>
    </figure>
  );
}

function StatBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <div className="bar"><i style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} /></div>
      <b>{value}</b>
    </div>
  );
}

export function BirdDetail({ id, onClose, onAdd }: { id: string; onClose(): void; onAdd(id: string): void }) {
  const save = useSave();
  const sp = SPECIES_BY_ID[id];
  const owned = save.birds[id];
  const type = TYPE_INFO[sp.type];
  const [levelFlash, setLevelFlash] = useState(false);

  const stars = owned ? starsFor(owned.sightings.length) : 1;
  const level = owned?.level ?? 1;
  const st = statsOf(sp, level, stars);
  const scale = 1 + 0.07 * (level - 1);
  const moves = movesFor(sp.type);
  const inTeam = save.team.includes(id);
  const nextStar = owned ? nextStarAt(owned.sightings.length) : null;
  const weakTo = TYPE_ORDER.filter((t) => TYPE_INFO[t].strong.includes(sp.type));

  const doTrain = () => {
    const before = owned?.level;
    if (train(id) && getSave().birds[id]?.level !== before) {
      setLevelFlash(true);
      setTimeout(() => setLevelFlash(false), 900);
    }
  };

  return (
    <div className="fullscreen detail" style={{ '--tint': type.color, '--rc': RARITY[sp.rarity].color } as CSSProperties}>
      <div className="detail-scroll">
        <div className={`detail-stage ${owned ? '' : 'locked'}`}>
          <BirdView id={id} />
          {!owned && <span className="stage-note">Noch nicht entdeckt</span>}
          <span className="stage-hint">Ziehen zum Drehen</span>
        </div>

        <div className="detail-body">
          <div className="title-block">
            <h1>{sp.de}</h1>
            <p className="sci">{sp.sci} · {sp.en}</p>
            <div className="badges">
              <RarityBadge rarity={sp.rarity} />
              <TypeBadge type={sp.type} />
              <span className="badge plain">{sp.cm} cm</span>
            </div>
          </div>

          {owned ? (
            <>
              <section className="panel">
                <div className="level-row">
                  <div className={`level-num ${levelFlash ? 'flash' : ''}`}>
                    <small>Stufe</small>
                    {owned.level}
                  </div>
                  <div className="level-xp">
                    <div className="bar big"><i style={{ width: `${owned.level >= MAX_LEVEL ? 100 : (owned.xp / xpForNext(owned.level)) * 100}%` }} /></div>
                    <span>{owned.level >= MAX_LEVEL ? 'Höchststufe erreicht' : `${owned.xp} / ${xpForNext(owned.level)} Erfahrung`}</span>
                  </div>
                </div>
                <div className="star-row">
                  <StarRow stars={stars} size={18} />
                  <span>
                    {owned.sightings.length} {owned.sightings.length === 1 ? 'Sichtung' : 'Sichtungen'}
                    {nextStar ? ` · nächster Stern bei ${nextStar}` : ' · alle Sterne'}
                  </span>
                </div>
                <div className="actions">
                  <button className="btn" onClick={doTrain} disabled={owned.trainings <= 0 || save.feathers < TRAIN_COST || owned.level >= MAX_LEVEL}>
                    <Icon name="bolt" size={18} /> Trainieren
                    <span className="cost"><Icon name="feather" size={14} stroke={2.2} />{TRAIN_COST}</span>
                  </button>
                  <button className={`btn ${inTeam ? 'tinted' : 'secondary'}`} onClick={() => toggleTeam(id)} disabled={!inTeam && save.team.length >= TEAM_SIZE}>
                    {inTeam ? <><Icon name="check" size={18} stroke={2.4} /> Im Team</> : 'Ins Team'}
                  </button>
                </div>
                {owned.level < MAX_LEVEL && (
                  <div className={`train-note ${owned.trainings > 0 ? 'ready' : ''}`}>
                    {owned.trainings > 0 ? (
                      <span>
                        <b>{owned.trainings}</b> {owned.trainings === 1 ? 'Trainingseinheit' : 'Trainingseinheiten'} frei – verdient durch deine Sichtungen.
                        {save.feathers < TRAIN_COST && ` Dir fehlen aber Federn (${TRAIN_COST} je Training).`}
                      </span>
                    ) : (
                      <>
                        <span>
                          Trainieren kannst du erst, wenn du diese Art wieder gesehen hast. Jedes neue Foto als Beleg schaltet {TRAIN_PER_SIGHTING}{' '}
                          Trainingseinheiten frei.
                        </span>
                        <button className="link" onClick={() => onAdd(id)}>
                          <Icon name="camera" size={16} /> Sichtung belegen
                        </button>
                      </>
                    )}
                  </div>
                )}
                {!inTeam && save.team.length >= TEAM_SIZE && <p className="hint">Dein Team ist voll. Tausche in der Arena einen Platz.</p>}
              </section>

              <section className="panel">
                <h3>Werte</h3>
                <StatBar label="Ausdauer" value={st.hp} max={260 * scale} color="#34c759" />
                <StatBar label="Kraft" value={st.atk} max={115 * scale} color="#ff6a3d" />
                <StatBar label="Schutz" value={st.def} max={115 * scale} color="#0a84ff" />
                <StatBar label="Tempo" value={st.spd} max={130 * scale} color="#ffcc00" />
                <p className="matchup">
                  Schnelle Vögel greifen zuerst an, weichen öfter aus und landen häufiger Volltreffer. Im Vorteil gegen <b>{type.strong.map((t) => TYPE_INFO[t].name).join(' und ')}</b>, im Nachteil gegen{' '}
                  <b>{weakTo.map((t) => TYPE_INFO[t].name).join(' und ')}</b>.
                </p>
              </section>

              <section className="panel">
                <h3>Aktionen</h3>
                <ul className="moves">
                  {moves.map((m, i) => {
                    const locked = owned.level < MOVE_UNLOCK[i];
                    return (
                      <li key={m.id} className={locked ? 'locked' : ''} style={{ '--c': m.type === 'neutral' ? '#8e8e93' : TYPE_INFO[m.type].color } as CSSProperties}>
                        <i />
                        <div>
                          <b>{m.name}</b>
                          <span>{locked ? `Ab Stufe ${MOVE_UNLOCK[i]}` : m.desc}</span>
                        </div>
                        {locked ? <Icon name="lock" size={16} /> : m.power > 0 && <em>{m.power}</em>}
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h3>Deine Sichtungen</h3>
                  <button className="link" onClick={() => onAdd(id)}>
                    <Icon name="plus" size={16} stroke={2.4} /> Neue Sichtung
                  </button>
                </div>
                <div className="photos">
                  {[...owned.sightings].reverse().map((s) => (
                    <Photo key={s.id} sighting={s} onDelete={() => { if (owned.sightings.length === 1) onClose(); void removeSighting(id, s.id); }} />
                  ))}
                </div>
              </section>
            </>
          ) : (
            <section className="panel">
              <p className="lead">Du hast diese Art noch nicht gesehen. Sobald du ein Foto hinzufügst, gehört sie zu deiner Sammlung.</p>
              <button className="btn" onClick={() => onAdd(id)}>
                <Icon name="camera" size={20} /> Sichtung hinzufügen
              </button>
            </section>
          )}

          <section className="panel">
            <h3>Wissenswert</h3>
            <p className="fact">{sp.fact}</p>
          </section>
        </div>
      </div>

      <button className="round-btn glass close-fab" onClick={onClose} aria-label="Schließen">
        <Icon name="close" size={20} stroke={2.4} />
      </button>
    </div>
  );
}
