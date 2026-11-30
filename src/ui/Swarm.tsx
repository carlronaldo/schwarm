import { useEffect, useMemo, useRef, useState } from 'react';
import { displayScale, type Species } from '../data/species';
import { applySwarm, type BattleReward } from '../game/store';
import { FIELD_D, FIELD_W, pickTactic, SwarmBattle, TACTICS, unitCount, type Tactic } from '../game/swarm';
import { flightFrames, preloadFlight, releaseFlightStage, type View } from '../three/sprites';
import { SwarmSummary, type SwarmMatch } from './Arena';
import { Icon, Thumb } from './common';

const MINE = '#ff5f33';
const THEIRS = '#3b82f6';
const STEP = 1 / 30;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Zeichnet das Schlachtfeld: schräg von oben, hinten der Gegner, vorn der eigene Schwarm. */
function drawField(ctx: CanvasRenderingContext2D, w: number, h: number, b: SwarmBattle, t: number, dark: boolean) {
  ctx.clearRect(0, 0, w, h);
  const top = h * 0.2;
  const bottom = h * 0.84;
  const unitPx = (w * 0.86) / FIELD_W / 1.12;
  const project = (x: number, y: number) => {
    const p = y / FIELD_D;
    const s = 0.7 + 0.42 * p;
    return { sx: w / 2 + (x - FIELD_W / 2) * unitPx * s, sy: top + (bottom - top) * p * (0.82 + 0.18 * p), s };
  };
  const base = clamp(w * 0.128, 40, 78);

  // Boden
  const c = [project(-2, -4), project(FIELD_W + 2, -4), project(FIELD_W + 2, FIELD_D + 4), project(-2, FIELD_D + 4)];
  ctx.beginPath();
  ctx.moveTo(c[0].sx, c[0].sy);
  c.slice(1).forEach((p) => ctx.lineTo(p.sx, p.sy));
  ctx.closePath();
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.42)';
  ctx.fill();
  const mid = [project(0, FIELD_D / 2), project(FIELD_W, FIELD_D / 2)];
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.14)' : 'rgba(60,70,90,0.16)';
  ctx.beginPath();
  ctx.moveTo(mid[0].sx, mid[0].sy);
  ctx.lineTo(mid[1].sx, mid[1].sy);
  ctx.stroke();
  ctx.setLineDash([]);

  const units = [...b.units].sort((p, q) => p.y - q.y);

  // Schatten zeigen die Seite an: Orange = du, Blau = Gegner
  for (const u of units) {
    const { sx, sy, s } = project(u.x, u.y);
    const size = base * s * displayScale(u.sp);
    const fade = u.dead >= 0 ? Math.max(0, 1 - u.dead / 0.9) : 1;
    ctx.globalAlpha = (b.rally[u.side] > 0 ? 0.6 : 0.34) * fade;
    ctx.fillStyle = u.side === 0 ? MINE : THEIRS;
    ctx.beginPath();
    ctx.ellipse(sx, sy, size * (b.rally[u.side] > 0 ? 0.32 : 0.26), size * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const u of units) {
    const { sx, sy, s } = project(u.x, u.y);
    const size = base * s * displayScale(u.sp);
    const alt = (u.alt + Math.sin(t * 3 + u.phase) * 0.5) * unitPx * s * 1.25;
    let cx = sx;
    let cy = sy - alt - size * 0.3;
    const tx = u.target ? u.target.x - u.x : 0;
    const ty = u.target ? u.target.y - u.y : u.side === 0 ? -1 : 1;
    if (u.lunge > 0) {
      const d = Math.hypot(tx, ty) || 1;
      const k = Math.sin((u.lunge / 0.2) * Math.PI) * size * 0.28;
      cx += (tx / d) * k;
      cy += (ty / d) * k * 0.6;
    }
    if (u.dodge > 0) cx += Math.sin((u.dodge / 0.35) * Math.PI) * size * 0.45 * (u.uid % 2 ? 1 : -1);
    let alpha = 1;
    if (u.dead >= 0) {
      alpha = Math.max(0, 1 - u.dead / 0.9);
      cy += u.dead * u.dead * 90;
    } else if (u.stealth > 0) alpha = u.side === 0 ? 0.5 : 0.22;

    if (u.hit > 0) {
      ctx.globalAlpha = (u.hit / 0.16) * 0.85;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = alpha;
    const view: View = u.side === 0 ? 'back' : 'front';
    const frames = flightFrames(u.sp.id, view);
    if (frames) {
      const img = frames[Math.floor(t * 9 + u.phase) % 2];
      if (tx > 1.5) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(-1, 1);
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
        ctx.restore();
      } else ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
    } else {
      ctx.fillStyle = u.sp.c.back;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    if (u.dead < 0 && u.hp < u.maxHp * 0.8) {
      const bw = size * 0.4;
      const by = cy - size * 0.36;
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(cx - bw / 2, by, bw, 3);
      ctx.fillStyle = u.side === 0 ? MINE : THEIRS;
      ctx.fillRect(cx - bw / 2, by, bw * (u.hp / u.maxHp), 3);
    }
  }
  ctx.globalAlpha = 1;

  // Fernangriffe: Töne der Sänger, Funken der Blender
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const sh of b.shots) {
    const { sx, sy, s } = project(sh.x, sh.y);
    ctx.font = `700 ${Math.round(15 * s)}px system-ui`;
    ctx.fillStyle = sh.from.side === 0 ? MINE : THEIRS;
    ctx.fillText(sh.from.type === 'pracht' ? '✦' : '♪', sx, sy - 5 * unitPx * s);
  }

  // Federn
  for (const p of b.puffs) {
    const { sx, sy, s } = project(p.x, p.y);
    ctx.globalAlpha = Math.min(1, p.life * 1.4);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(sx, sy - p.alt * unitPx * s * 1.25, 4 * s, 2 * s, p.life * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

interface Hud { mine: number; theirs: number; hpMine: number; hpTheirs: number; left: number; rallyUsed: boolean; rally: number; foeRally: number }
interface Result { won: boolean; survivors: number; total: number; foeLeft: number; seconds: number; hero: { sp: Species; dealt: number } | null }

export function SwarmScreen({ match, onExit }: { match: SwarmMatch; onExit(): void }) {
  const [tactic, setTactic] = useState<Tactic>('sturm');
  const [loaded, setLoaded] = useState(0);
  const [started, setStarted] = useState(false);
  const [fast, setFast] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [reward, setReward] = useState<BattleReward | null>(null);
  const [hud, setHud] = useState<Hud>(() => ({
    mine: unitCount(match.you), theirs: unitCount(match.foe), hpMine: 1, hpTheirs: 1, left: 80, rallyUsed: false, rally: 0, foeRally: 0,
  }));
  const foeTactic = useMemo(() => pickTactic(match.foe), [match]);
  const battle = useRef<SwarmBattle | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fastRef = useRef(false);
  fastRef.current = fast;

  // Flug-Bilder aller beteiligten Arten vorbereiten
  useEffect(() => {
    let cancelled = false;
    const list = [
      ...match.you.birds.map((b) => ({ id: b.id, view: 'back' as View })),
      ...match.foe.birds.map((b) => ({ id: b.id, view: 'front' as View })),
    ];
    void preloadFlight(list, (p) => !cancelled && setLoaded(p), () => cancelled).then(() => {
      if (!cancelled) releaseFlightStage();
    });
    return () => {
      cancelled = true;
    };
  }, [match]);

  useEffect(() => {
    if (!started) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const b = new SwarmBattle(match.you, match.foe, [tactic, foeTactic]);
    battle.current = b;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let hudAt = 0;
    let endTimer: ReturnType<typeof setTimeout> | undefined;

    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      acc += dt * (fastRef.current ? 2.5 : 1);
      let guard = 0;
      while (acc >= STEP && guard++ < 8) {
        b.step(STEP);
        acc -= STEP;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawField(ctx, w, h, b, now / 1000, dark);

      if (now - hudAt > 150) {
        hudAt = now;
        setHud({
          mine: b.alive(0), theirs: b.alive(1), hpMine: b.hpShare(0), hpTheirs: b.hpShare(1), left: Math.ceil(b.timeLeft),
          rallyUsed: b.rallyUsed[0], rally: b.rally[0], foeRally: b.rally[1],
        });
      }
      if (b.winner !== null && endTimer === undefined) {
        endTimer = setTimeout(() => {
          const won = b.winner === 0;
          setResult({ won, survivors: b.alive(0), total: b.started[0], foeLeft: b.alive(1), seconds: Math.round(b.time), hero: b.hero(0) });
          setReward(applySwarm(won));
        }, 1300);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(endTimer);
    };
    // Taktik und Gegner stehen beim Start fest, deshalb hängt die Schlacht nur von `started` ab.
  }, [started]);

  if (!started) {
    return (
      <div className="fullscreen swarm-setup">
        <div className="detail-scroll">
          <div className="page">
            <header className="page-head">
              <div>
                <p className="eyebrow">Schwarmschlacht</p>
                <h1>Aufstellung</h1>
              </div>
              <button className="round-btn" onClick={onExit} aria-label="Schließen">
                <Icon name="close" size={18} stroke={2.4} />
              </button>
            </header>

            <section className="panel side theirs">
              <SwarmSummary swarm={match.foe} title={match.foe.name} />
            </section>
            <p className="versus">gegen</p>
            <section className="panel side mine">
              <SwarmSummary swarm={match.you} title="Dein Schwarm" />
            </section>

            <h3 className="field-title">Deine Taktik</h3>
            <div className="tactics">
              {(Object.keys(TACTICS) as Tactic[]).map((t) => (
                <button key={t} className={`tactic ${t === tactic ? 'on' : ''}`} onClick={() => setTactic(t)} aria-pressed={t === tactic}>
                  <b>{TACTICS[t].name}</b>
                  <span>{TACTICS[t].desc}</span>
                </button>
              ))}
            </div>
            <p className="hint">Die Schlacht läuft von selbst. Einmal darfst du den Schlachtruf einsetzen: Dein Schwarm greift dann sechs Sekunden lang schneller an.</p>

            <button className="btn start" disabled={loaded < 1} onClick={() => setStarted(true)}>
              {loaded < 1 ? `Schwärme sammeln sich … ${Math.round(loaded * 100)} %` : <><Icon name="swarm" size={20} /> Schlacht beginnen</>}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fullscreen battle swarm">
      <canvas ref={canvasRef} className="swarm-canvas" />

      <div className={`swarm-hud top ${hud.foeRally > 0 ? 'rallying' : ''}`}>
        <div className="swarm-side">
          <div className="hud-top">
            <b>{match.foe.name}</b>
            <span>{hud.theirs} {hud.theirs === 1 ? 'Vogel' : 'Vögel'}</span>
          </div>
          <div className="hp"><i style={{ width: `${hud.hpTheirs * 100}%`, background: THEIRS }} /></div>
          <small>Taktik: {TACTICS[foeTactic].name}{hud.foeRally > 0 ? ' · Schlachtruf!' : ''}</small>
        </div>
        <span className="swarm-clock">{hud.left}</span>
      </div>

      <div className="swarm-hud bottom">
        <div className={`swarm-side ${hud.rally > 0 ? 'rallying' : ''}`}>
          <div className="hud-top">
            <b>Dein Schwarm</b>
            <span>{hud.mine} {hud.mine === 1 ? 'Vogel' : 'Vögel'}</span>
          </div>
          <div className="hp"><i style={{ width: `${hud.hpMine * 100}%`, background: MINE }} /></div>
          <small>Taktik: {TACTICS[tactic].name}{hud.rally > 0 ? ' · Schlachtruf!' : ''}</small>
        </div>
        {!result && (
          <div className="swarm-controls">
            <button className="btn rally" disabled={hud.rallyUsed} onClick={() => battle.current?.useRally(0)}>
              <Icon name="bolt" size={18} /> {hud.rallyUsed ? 'Eingesetzt' : 'Schlachtruf'}
            </button>
            <button className="btn secondary small" onClick={() => setFast((f) => !f)} aria-pressed={fast}>{fast ? 'Normal' : 'Schneller'}</button>
            {confirmQuit ? (
              <button className="btn plain danger small" onClick={() => { if (battle.current && battle.current.winner === null) battle.current.winner = 1; }}>Sicher?</button>
            ) : (
              <button className="btn plain small" onClick={() => setConfirmQuit(true)} aria-label="Aufgeben"><Icon name="flag" size={17} /></button>
            )}
          </div>
        )}
      </div>

      {result && reward && (
        <div className="overlay">
          <div className={`overlay-card result ${result.won ? 'won' : 'lost'}`}>
            <Icon name="trophy" size={40} stroke={1.6} />
            <h2>{result.won ? 'Schlacht gewonnen!' : 'Schlacht verloren'}</h2>
            <p>
              {result.won
                ? `${result.survivors} von ${result.total} Vögeln fliegen noch – nach ${result.seconds} Sekunden.`
                : `${match.foe.name} behält ${result.foeLeft} ${result.foeLeft === 1 ? 'Vogel' : 'Vögel'} in der Luft.`}
            </p>
            {result.hero && (
              <div className="hero-bird">
                <Thumb sp={result.hero.sp} />
                <span>
                  <small>Held deines Schwarms</small>
                  <b>{result.hero.sp.de}</b>
                  <em>{result.hero.dealt.toLocaleString('de-DE')} Schaden</em>
                </span>
              </div>
            )}
            <ul className="rewards">
              <li><b>+{reward.feathers}</b> Federn</li>
              <li><b>+{reward.xp}</b> Erfahrung je Art</li>
              {reward.ups.length > 0 && <li className="up">{reward.ups.length} {reward.ups.length === 1 ? 'Art steigt' : 'Arten steigen'} auf</li>}
            </ul>
            <button className="btn" onClick={onExit}>Fertig</button>
          </div>
        </div>
      )}
    </div>
  );
}
