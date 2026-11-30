import { useMemo, useState, type CSSProperties } from 'react';
import { SPECIES_BY_ID } from '../data/species';
import { TYPE_INFO, TYPE_ORDER } from '../data/types';
import { wildTeam, type SideSetup } from '../game/battle';
import { starsFor, TEAM_SIZE } from '../game/progression';
import { setTeamSlot, useSave } from '../game/store';
import { avgLevel, MAX_PER_SPECIES, ROLES, rolesOf, strength, swarmOf, unitCount, wildSwarm, type SwarmSetup } from '../game/swarm';
import { challengeLink, decodeChallenge, encodeChallenge, teamOf } from '../game/teamcode';
import { Feathers, Icon, Segmented, Sheet, StarRow, Thumb, TypeBadge } from './common';

export interface BattleSetup {
  you: SideSetup;
  foe: SideSetup;
  /** true = ein Freund spielt am selben Gerät mit */
  foeHuman: boolean;
}

export interface SwarmMatch {
  you: SwarmSetup;
  foe: SwarmSetup;
}

function TeamPreview({ side }: { side: SideSetup }) {
  return (
    <div className="foe-preview">
      {side.team.map((t, i) => {
        const sp = SPECIES_BY_ID[t.id];
        return (
          <div key={i} className="foe-bird">
            <Thumb sp={sp} />
            <b>{sp.de}</b>
            <span>Stufe {t.level}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Kurzüberblick über einen Schwarm: Größe, Stärke und Rollenverteilung. */
export function SwarmSummary({ swarm, title }: { swarm: SwarmSetup; title?: string }) {
  const n = unitCount(swarm);
  return (
    <div className="swarm-summary">
      {title && <b className="swarm-title">{title}</b>}
      <div className="swarm-figures">
        <span><b>{n}</b> {n === 1 ? 'Vogel' : 'Vögel'}</span>
        <span><b>{swarm.birds.length}</b> {swarm.birds.length === 1 ? 'Art' : 'Arten'}</span>
        <span><b>{strength(swarm).toLocaleString('de-DE')}</b> Stärke</span>
      </div>
      <div className="role-chips">
        {rolesOf(swarm).map((r) => (
          <span key={r.type} className="role-chip" style={{ '--c': TYPE_INFO[r.type].color } as CSSProperties} title={ROLES[r.type].desc}>
            <b>{r.count}</b> {ROLES[r.type].name}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Arena({ onBattle, onSwarm, challenge, onChallengeUsed }: {
  onBattle(s: BattleSetup): void;
  onSwarm(m: SwarmMatch): void;
  challenge: string | null;
  onChallengeUsed(): void;
}) {
  const save = useSave();
  const me = teamOf(save);
  const mySwarm = useMemo(() => swarmOf(save), [save]);
  const [slot, setSlot] = useState<number | null>(null);
  const [friendOpen, setFriendOpen] = useState(!!challenge);
  const [rolesOpen, setRolesOpen] = useState(false);
  const [code, setCode] = useState(challenge ?? '');
  const [control, setControl] = useState<'ki' | 'freund'>('ki');
  const [shared, setShared] = useState('');

  const foe = useMemo(() => (code.trim() ? decodeChallenge(code) : null), [code]);
  const ready = me.team.length > 0;
  const swarmSize = unitCount(mySwarm);
  const avg = ready ? me.team.reduce((n, t) => n + t.level, 0) / me.team.length : 1;
  const ownedList = Object.values(save.birds).sort((a, b) => b.level - a.level || a.id.localeCompare(b.id));

  const share = async () => {
    const link = challengeLink(encodeChallenge(save));
    const text = `${save.name || 'Jemand'} fordert dich in Schwarm heraus – Duell oder Schwarmschlacht!`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Schwarm-Herausforderung', text, url: link });
        return;
      }
      await navigator.clipboard.writeText(link);
      setShared('Link kopiert. Schick ihn deinem Freund.');
    } catch {
      setShared(link);
    }
  };

  const closeFriend = () => {
    setFriendOpen(false);
    onChallengeUsed();
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{save.wins + save.swarmWins} Siege · {save.losses + save.swarmLosses} Niederlagen</p>
          <h1>Arena</h1>
        </div>
        <Feathers count={save.feathers} />
      </header>

      <section className="panel">
        <div className="panel-head">
          <h3>Dein Team</h3>
          <span className="hint">{me.team.length}/{TEAM_SIZE}</span>
        </div>
        <div className="team">
          {Array.from({ length: TEAM_SIZE }, (_, i) => {
            const id = save.team[i];
            const bird = id ? save.birds[id] : undefined;
            const sp = id ? SPECIES_BY_ID[id] : undefined;
            const reachable = i <= save.team.length && ownedList.length > 0;
            return (
              <button
                key={i}
                className={`slot ${sp ? 'filled' : ''}`}
                style={sp ? ({ '--tint': TYPE_INFO[sp.type].color } as CSSProperties) : undefined}
                onClick={() => setSlot(i)}
                disabled={!reachable}
              >
                {sp && bird ? (
                  <>
                    <Thumb sp={sp} />
                    <b>{sp.de}</b>
                    <span>Stufe {bird.level}</span>
                    <StarRow stars={starsFor(bird.sightings.length)} size={9} />
                  </>
                ) : (
                  <>
                    <span className="slot-plus"><Icon name="plus" size={22} /></span>
                    <span>Frei</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
        {!ready && <p className="hint">Entdecke zuerst einen Vogel – dann kann er für dich antreten.</p>}
      </section>

      <section className="panel">
        <h3>Duell</h3>
        <p className="lead">Drei gegen drei, Zug um Zug: Tritt gegen einen wilden Trupp an, der zu deiner Stärke passt.</p>
        <button className="btn" disabled={!ready} onClick={() => onBattle({ you: me, foe: wildTeam(me.team.length, avg), foeHuman: false })}>
          <Icon name="arena" size={20} /> Training starten
        </button>
      </section>

      <section className="panel swarm-panel">
        <div className="panel-head">
          <h3>Schwarmschlacht</h3>
          <span className="hint">{save.swarmWins} gewonnen</span>
        </div>
        <p className="lead">
          Deine ganze Sammlung zieht gemeinsam in die Schlacht. Jedes Foto zählt als ein Vogel (höchstens {MAX_PER_SPECIES} je Art) – wer mehr
          sichtet, führt den größeren Schwarm.
        </p>
        {swarmSize > 0 ? <SwarmSummary swarm={mySwarm} /> : <p className="hint">Noch kein Vogel im Schwarm.</p>}
        <button className="btn" disabled={swarmSize === 0} onClick={() => onSwarm({ you: mySwarm, foe: wildSwarm(swarmSize, avgLevel(mySwarm)) })}>
          <Icon name="swarm" size={20} /> Gegen wilden Schwarm
        </button>
        <button className="btn plain small" onClick={() => setRolesOpen(true)}>Wer macht was in der Schlacht?</button>
      </section>

      <section className="panel">
        <h3>Gegen Freunde</h3>
        <p className="lead">
          Ein Link genügt: Dein Freund kann damit gegen dein Team antreten oder seinen Schwarm gegen deinen schicken. Mit seinem Link geht es
          umgekehrt.
        </p>
        <div className="actions">
          <button className="btn secondary" disabled={!ready} onClick={share}>
            <Icon name="share" size={19} /> Link teilen
          </button>
          <button className="btn secondary" disabled={!ready} onClick={() => setFriendOpen(true)}>
            <Icon name="down" size={19} /> Code eingeben
          </button>
        </div>
        {shared && <p className="hint selectable">{shared}</p>}
      </section>

      <section className="panel">
        <h3>Wer schlägt wen?</h3>
        <ul className="chart">
          {TYPE_ORDER.map((t) => (
            <li key={t}>
              <TypeBadge type={t} />
              <Icon name="chevron" size={14} stroke={2.4} />
              <span>{TYPE_INFO[t].strong.map((s) => <TypeBadge key={s} type={s} />)}</span>
            </li>
          ))}
        </ul>
      </section>

      {slot !== null && (
        <Sheet title="Vogel wählen" onClose={() => setSlot(null)}>
          <div className="species-list free">
            {ownedList.map((b) => {
              const sp = SPECIES_BY_ID[b.id];
              const at = save.team.indexOf(b.id);
              return (
                <button key={b.id} className="species-row" onClick={() => { setTeamSlot(slot, b.id); setSlot(null); }}>
                  <Thumb sp={sp} />
                  <span>
                    <b>{sp.de}</b>
                    <em>Stufe {b.level} · {TYPE_INFO[sp.type].name}</em>
                  </span>
                  <span className="row-end">{at >= 0 && <small>{at === slot ? 'Hier' : `Platz ${at + 1}`}</small>}</span>
                </button>
              );
            })}
          </div>
          {save.team[slot] && save.team.length > 1 && (
            <button className="btn plain danger" onClick={() => { setTeamSlot(slot, null); setSlot(null); }}>Platz leeren</button>
          )}
        </Sheet>
      )}

      {rolesOpen && (
        <Sheet title="Rollen in der Schlacht" onClose={() => setRolesOpen(false)}>
          <ul className="moves roles">
            {TYPE_ORDER.map((t) => (
              <li key={t} style={{ '--c': TYPE_INFO[t].color } as CSSProperties}>
                <i />
                <div>
                  <b>{ROLES[t].name} <small>· {TYPE_INFO[t].name}</small></b>
                  <span>{ROLES[t].desc}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="hint">Die Typ-Vorteile aus dem Duell gelten auch hier.</p>
        </Sheet>
      )}

      {friendOpen && (
        <Sheet title="Freund herausfordern" onClose={closeFriend} tall>
          <label className="field">
            <span>Code oder Link deines Freundes</span>
            <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={3} placeholder="SW2-…" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          </label>
          {code.trim() && !foe && <p className="error">Das ist kein gültiger Code.</p>}
          {foe && (
            <>
              <h3 className="field-title">Duell gegen das Team von {foe.name}</h3>
              <TeamPreview side={foe.team} />
              <Segmented<'ki' | 'freund'> value={control} onChange={setControl} options={[{ id: 'ki', label: 'Die App steuert' }, { id: 'freund', label: 'Freund, selbes Gerät' }]} />
              <button
                className="btn"
                disabled={!ready}
                onClick={() => {
                  onBattle({ you: me, foe: foe.team, foeHuman: control === 'freund' });
                  closeFriend();
                }}
              >
                <Icon name="arena" size={20} /> Duell starten
              </button>

              <h3 className="field-title">Schwarmschlacht</h3>
              <div className="panel flat">
                <SwarmSummary swarm={foe.swarm} title={`Schwarm von ${foe.name}`} />
              </div>
              <button
                className="btn secondary"
                disabled={swarmSize === 0}
                onClick={() => {
                  onSwarm({ you: mySwarm, foe: foe.swarm });
                  closeFriend();
                }}
              >
                <Icon name="swarm" size={20} /> Schwarmschlacht starten
              </button>
              {!ready && <p className="hint">Du brauchst mindestens einen Vogel.</p>}
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
