import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { SPECIES_BY_ID } from '../data/species';
import { effectiveness, TYPE_INFO } from '../data/types';
import { Battle, type Action, type Ev, type Fighter, type SideId } from '../game/battle';
import { applyBattle, type BattleReward } from '../game/store';
import type { BattleSetup } from './Arena';
import { BattleScene, type BattleSceneHandle } from './BirdView';
import { Icon, Thumb, TypeBadge } from './common';

type Phase = 'intro' | 'choose' | 'handoff' | 'busy' | 'replace' | 'end';
interface View { active: [number, number]; hp: [number[], number[]] }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Hud({ fighter, hp, team, hpTeam, mine }: { fighter: Fighter; hp: number; team: Fighter[]; hpTeam: number[]; mine: boolean }) {
  const ratio = hp / fighter.maxHp;
  return (
    <div className={`hud ${mine ? 'mine' : 'theirs'}`}>
      <div className="hud-top">
        <b>{fighter.sp.de}</b>
        <span>Stufe {fighter.level}</span>
      </div>
      <div className="hp">
        <i style={{ width: `${Math.max(0, ratio * 100)}%` }} className={ratio > 0.5 ? 'ok' : ratio > 0.2 ? 'mid' : 'low'} />
      </div>
      <div className="hud-bottom">
        <TypeBadge type={fighter.sp.type} />
        <span className="pips">{team.map((_, i) => <i key={i} className={hpTeam[i] > 0 ? 'on' : ''} />)}</span>
        {mine && <span className="hp-num">{hp}/{fighter.maxHp}</span>}
      </div>
    </div>
  );
}

export function BattleScreen({ setup, onExit }: { setup: BattleSetup; onExit(): void }) {
  const battleRef = useRef<Battle | null>(null);
  if (!battleRef.current) battleRef.current = new Battle(setup.you, setup.foe);
  const battle = battleRef.current;

  const scene = useRef<BattleSceneHandle>(null);
  const alive = useRef(true);
  const pending = useRef<Action | null>(null);
  const [view, setView] = useState<View>(() => ({ active: [0, 0], hp: [battle.sides[0].team.map((f) => f.hp), battle.sides[1].team.map((f) => f.hp)] }));
  const [msg, setMsg] = useState('');
  const [phase, setPhase] = useState<Phase>('intro');
  const [chooser, setChooser] = useState<SideId>(0);
  const [menu, setMenu] = useState<'main' | 'switch'>('main');
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [winner, setWinner] = useState<SideId | null>(null);
  const [reward, setReward] = useState<BattleReward | null>(null);

  const ask = useCallback((side: SideId) => {
    setChooser(side);
    setMenu('main');
    setPhase('choose');
    setMsg(`Was soll ${battle.active(side).sp.de} tun?`);
  }, [battle]);

  useEffect(() => {
    alive.current = true;
    scene.current?.setBird(0, battle.active(0).sp.id, 'enter');
    scene.current?.setBird(1, battle.active(1).sp.id, 'enter');
    setMsg(`${setup.foe.name} stellt sich dir in den Weg!`);
    const t = setTimeout(() => alive.current && ask(0), 1500);
    return () => {
      alive.current = false;
      clearTimeout(t);
    };
  }, [battle, setup.foe.name, ask]);

  const play = async (events: Ev[]) => {
    for (const ev of events) {
      if (!alive.current) return;
      if (ev.text) setMsg(ev.text);
      switch (ev.k) {
        case 'use':
          scene.current?.play(ev.side, ev.attack ? 'attack' : 'hop');
          await sleep(ev.attack ? 620 : 850);
          break;
        case 'hp':
          if (ev.hurt) scene.current?.play(ev.side, 'hit');
          setView((v) => {
            const hp: View['hp'] = [[...v.hp[0]], [...v.hp[1]]];
            hp[ev.side][ev.idx] = ev.hp;
            return { ...v, hp };
          });
          await sleep(ev.text ? 1000 : 600);
          break;
        case 'faint':
          scene.current?.play(ev.side, 'faint');
          await sleep(1150);
          break;
        case 'switch':
          setView((v) => {
            const active: View['active'] = [...v.active];
            active[ev.side] = ev.to;
            return { ...v, active };
          });
          scene.current?.setBird(ev.side, battle.sides[ev.side].team[ev.to].sp.id, 'enter');
          await sleep(950);
          break;
        default:
          await sleep(900);
      }
    }
  };

  const finish = (w: SideId) => {
    setWinner(w);
    setPhase('end');
    scene.current?.play(w, 'cheer');
    const foeAvg = setup.foe.team.reduce((n, t) => n + t.level, 0) / setup.foe.team.length;
    setReward(applyBattle(w === 0, setup.you.team.map((t) => t.id), foeAvg));
  };

  /** Nach jeder Runde: Sieger prüfen, erschöpfte Vögel ersetzen, weiter. */
  const settle = async () => {
    if (!alive.current) return;
    const w = battle.winner();
    if (w !== null) return finish(w);
    for (const side of [1, 0] as SideId[]) {
      if (!battle.needsReplace(side)) continue;
      if (side === 1 && !setup.foeHuman) {
        await play(battle.replace(1, battle.aiReplace(1)));
      } else {
        setChooser(side);
        setPhase('replace');
        setMsg(side === 0 ? 'Wer fliegt als Nächstes ein?' : `${setup.foe.name} wählt den nächsten Vogel.`);
        return;
      }
    }
    ask(0);
  };

  const run = async (a0: Action, a1: Action) => {
    setPhase('busy');
    await play(battle.turn(a0, a1));
    await settle();
  };

  const choose = (action: Action) => {
    if (phase === 'replace') {
      if (action.kind !== 'switch') return;
      setPhase('busy');
      void play(battle.replace(chooser, action.to)).then(settle);
      return;
    }
    if (phase !== 'choose') return;
    if (chooser === 0) {
      if (setup.foeHuman) {
        pending.current = action;
        setPhase('handoff');
      } else void run(action, battle.aiAction(1));
    } else if (pending.current) {
      void run(pending.current, action);
    }
  };

  const me = battle.sides[0].team[view.active[0]];
  const foe = battle.sides[1].team[view.active[1]];
  const actor = battle.sides[chooser].team[view.active[chooser]];
  const target = battle.sides[1 - chooser].team[view.active[1 - chooser]];
  const picking = phase === 'choose' || phase === 'replace';
  const showSwitch = phase === 'replace' || (phase === 'choose' && menu === 'switch');

  return (
    <div className="fullscreen battle">
      <div className="battle-field">
        <BattleScene ref={scene} />
        <Hud fighter={foe} hp={view.hp[1][view.active[1]]} team={battle.sides[1].team} hpTeam={view.hp[1]} mine={false} />
        <Hud fighter={me} hp={view.hp[0][view.active[0]]} team={battle.sides[0].team} hpTeam={view.hp[0]} mine />
        <span className="battle-foe-name">{setup.foe.name}</span>
      </div>

      <div className="battle-panel">
        <p className="battle-msg" aria-live="polite">
          {setup.foeHuman && picking && <em>{chooser === 0 ? setup.you.name : setup.foe.name}: </em>}
          {msg}
        </p>

        {picking && !showSwitch && (
          <>
            <div className="move-grid">
              {actor.moves.map((m, i) => {
                const eff = m.type === 'neutral' || m.effect ? 1 : effectiveness(m.type, target.sp.type);
                const healsOut = m.effect?.kind === 'heal' && actor.heals <= 0;
                return (
                  <button
                    key={m.id}
                    className="move"
                    style={{ '--c': m.type === 'neutral' ? '#8e8e93' : TYPE_INFO[m.type].color } as CSSProperties}
                    disabled={healsOut}
                    onClick={() => choose({ kind: 'move', move: i })}
                  >
                    <b>{m.name}</b>
                    <span>
                      {m.effect ? (m.effect.kind === 'heal' ? `Erholung · noch ${actor.heals}×` : 'Taktik') : `Stärke ${m.power}`}
                      {eff > 1 && <i className="adv">Vorteil</i>}
                      {eff < 1 && <i className="dis">Nachteil</i>}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="battle-row">
              <button className="btn secondary small" disabled={!battle.canSwitch(chooser)} onClick={() => setMenu('switch')}>
                <Icon name="swap" size={17} /> Wechseln
              </button>
              {confirmQuit ? (
                <button className="btn plain danger small" onClick={() => finish((1 - chooser) as SideId)}>Wirklich aufgeben?</button>
              ) : (
                <button className="btn plain small" onClick={() => setConfirmQuit(true)}>
                  <Icon name="flag" size={17} /> Aufgeben
                </button>
              )}
            </div>
          </>
        )}

        {picking && showSwitch && (
          <>
            <div className="switch-list">
              {battle.sides[chooser].team.map((f, i) => {
                const hp = view.hp[chooser][i];
                const isActive = i === view.active[chooser];
                return (
                  <button key={i} className="switch-row" disabled={hp <= 0 || isActive} onClick={() => choose({ kind: 'switch', to: i })}>
                    <Thumb sp={SPECIES_BY_ID[f.sp.id]} />
                    <span>
                      <b>{f.sp.de}</b>
                      <em>{hp <= 0 ? 'Erschöpft' : isActive ? 'Im Ring' : `Stufe ${f.level} · ${TYPE_INFO[f.sp.type].name}`}</em>
                    </span>
                    <span className="hp mini"><i style={{ width: `${(hp / f.maxHp) * 100}%` }} className={hp / f.maxHp > 0.5 ? 'ok' : hp / f.maxHp > 0.2 ? 'mid' : 'low'} /></span>
                  </button>
                );
              })}
            </div>
            {phase === 'choose' && <button className="btn plain small" onClick={() => setMenu('main')}>Zurück</button>}
          </>
        )}
      </div>

      {phase === 'handoff' && (
        <div className="overlay">
          <div className="overlay-card">
            <Icon name="swap" size={34} />
            <h2>Gerät weitergeben</h2>
            <p>{setup.foe.name} ist am Zug. Nicht spicken!</p>
            <button className="btn" onClick={() => ask(1)}>Ich bin {setup.foe.name}</button>
          </div>
        </div>
      )}

      {phase === 'end' && reward && (
        <div className="overlay">
          <div className={`overlay-card result ${winner === 0 ? 'won' : 'lost'}`}>
            <Icon name="trophy" size={40} stroke={1.6} />
            <h2>{winner === 0 ? 'Sieg!' : 'Niederlage'}</h2>
            <p>{winner === 0 ? `Du hast ${setup.foe.name} geschlagen.` : 'Kopf hoch – dein Schwarm wird stärker.'}</p>
            <ul className="rewards">
              <li><b>+{reward.feathers}</b> Federn</li>
              <li><b>+{reward.xp}</b> Erfahrung je Vogel</li>
              {reward.ups.map((u) => (
                <li key={u.id} className="up">{SPECIES_BY_ID[u.id].de}: Stufe {u.from} → {u.to}</li>
              ))}
            </ul>
            <button className="btn" onClick={onExit}>Fertig</button>
          </div>
        </div>
      )}
    </div>
  );
}
