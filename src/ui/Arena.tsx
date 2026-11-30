import { useMemo, useState, type CSSProperties } from 'react';
import { SPECIES_BY_ID } from '../data/species';
import { TYPE_INFO, TYPE_ORDER } from '../data/types';
import { wildTeam, type SideSetup } from '../game/battle';
import { starsFor, TEAM_SIZE } from '../game/progression';
import { setTeamSlot, useSave } from '../game/store';
import { challengeLink, decodeTeam, encodeTeam, teamOf } from '../game/teamcode';
import { Feathers, Icon, Segmented, Sheet, StarRow, Thumb, TypeBadge } from './common';

export interface BattleSetup {
  you: SideSetup;
  foe: SideSetup;
  /** true = ein Freund spielt am selben Gerät mit */
  foeHuman: boolean;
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

export function Arena({ onBattle, challenge, onChallengeUsed }: { onBattle(s: BattleSetup): void; challenge: string | null; onChallengeUsed(): void }) {
  const save = useSave();
  const me = teamOf(save);
  const [slot, setSlot] = useState<number | null>(null);
  const [friendOpen, setFriendOpen] = useState(!!challenge);
  const [code, setCode] = useState(challenge ?? '');
  const [control, setControl] = useState<'ki' | 'freund'>('ki');
  const [shared, setShared] = useState('');

  const foe = useMemo(() => (code.trim() ? decodeTeam(code) : null), [code]);
  const ready = me.team.length > 0;
  const avg = ready ? me.team.reduce((n, t) => n + t.level, 0) / me.team.length : 1;
  const ownedList = Object.values(save.birds).sort((a, b) => b.level - a.level || a.id.localeCompare(b.id));

  const share = async () => {
    const link = challengeLink(encodeTeam(me));
    const text = `${save.name || 'Jemand'} fordert dich zu einem Vogel-Duell in Schwarm heraus!`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Schwarm-Duell', text, url: link });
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
          <p className="eyebrow">{save.wins} Siege · {save.losses} Niederlagen</p>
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
        <h3>Training</h3>
        <p className="lead">Tritt gegen einen wilden Schwarm an, der zu deiner Stärke passt. Jeder Kampf bringt Erfahrung und Federn.</p>
        <button className="btn" disabled={!ready} onClick={() => onBattle({ you: me, foe: wildTeam(me.team.length, avg), foeHuman: false })}>
          <Icon name="arena" size={20} /> Training starten
        </button>
      </section>

      <section className="panel">
        <h3>Gegen Freunde</h3>
        <p className="lead">Schick deinem Freund einen Link mit deinem Team – oder gib seinen Code ein und tritt gegen seine Vögel an.</p>
        <div className="actions">
          <button className="btn secondary" disabled={!ready} onClick={share}>
            <Icon name="share" size={19} /> Team teilen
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

      {friendOpen && (
        <Sheet title="Freund herausfordern" onClose={closeFriend}>
          <label className="field">
            <span>Code oder Link deines Freundes</span>
            <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={2} placeholder="SW1-…" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          </label>
          {code.trim() && !foe && <p className="error">Das ist kein gültiger Team-Code.</p>}
          {foe && (
            <>
              <h3 className="field-title">Team von {foe.name}</h3>
              <TeamPreview side={foe} />
              <h3 className="field-title">Wer steuert das gegnerische Team?</h3>
              <Segmented<'ki' | 'freund'> value={control} onChange={setControl} options={[{ id: 'ki', label: 'Die App' }, { id: 'freund', label: 'Freund, selbes Gerät' }]} />
              <button
                className="btn"
                disabled={!ready}
                onClick={() => {
                  onBattle({ you: me, foe, foeHuman: control === 'freund' });
                  closeFriend();
                }}
              >
                <Icon name="arena" size={20} /> Duell starten
              </button>
              {!ready && <p className="hint">Du brauchst mindestens einen Vogel im Team.</p>}
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
