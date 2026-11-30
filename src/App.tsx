import { useEffect, useState } from 'react';
import type { SightingResult } from './game/store';
import { AddSighting, Reveal } from './ui/AddSighting';
import { Arena, type BattleSetup, type SwarmMatch } from './ui/Arena';
import { BattleScreen } from './ui/Battle';
import { BirdDetail } from './ui/BirdDetail';
import { Collection } from './ui/Collection';
import { Icon } from './ui/common';
import { Profile } from './ui/Profile';
import { SwarmScreen } from './ui/Swarm';

type Tab = 'sammlung' | 'arena' | 'profil';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'sammlung', label: 'Sammlung', icon: 'grid' },
  { id: 'arena', label: 'Arena', icon: 'arena' },
  { id: 'profil', label: 'Profil', icon: 'person' },
];

/** Liest einen Duell-Link (#duell=CODE). */
function readChallenge(): string | null {
  const m = location.hash.match(/duell=([^&]+)/);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return m[1];
  }
}

const clearHash = () => history.replaceState(null, '', location.pathname + location.search);

export default function App() {
  const [challenge, setChallenge] = useState<string | null>(readChallenge);
  const [tab, setTab] = useState<Tab>(challenge ? 'arena' : 'sammlung');
  const [detail, setDetail] = useState<string | null>(null);
  const [adding, setAdding] = useState<{ preset?: string } | null>(null);
  const [reveal, setReveal] = useState<SightingResult | null>(null);
  const [battle, setBattle] = useState<BattleSetup | null>(null);
  const [swarm, setSwarm] = useState<SwarmMatch | null>(null);

  useEffect(() => {
    if (location.hash.includes('duell=')) clearHash();
    const onHash = () => {
      const code = readChallenge();
      if (!code) return;
      clearHash();
      setChallenge(code);
      setTab('arena');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  return (
    <div className="app">
      {tab === 'sammlung' && <Collection onOpen={setDetail} onAdd={() => setAdding({})} />}
      {tab === 'arena' && <Arena key={challenge ?? 'arena'} onBattle={setBattle} onSwarm={setSwarm} challenge={challenge} onChallengeUsed={() => setChallenge(null)} />}
      {tab === 'profil' && <Profile />}

      <nav className="tabbar" aria-label="Hauptnavigation">
        <div className="tabs">
          {TABS.map((t) => (
            <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
              <Icon name={t.icon} size={23} />
              {t.label}
            </button>
          ))}
        </div>
        <button className="add-fab" onClick={() => setAdding({})} aria-label="Neue Sichtung hinzufügen">
          <Icon name="camera" size={26} />
        </button>
      </nav>

      {detail && <BirdDetail id={detail} onClose={() => setDetail(null)} onAdd={(id) => setAdding({ preset: id })} />}
      {adding && (
        <AddSighting
          preset={adding.preset}
          onClose={() => setAdding(null)}
          onDone={(r) => {
            setAdding(null);
            setDetail(null);
            setReveal(r);
          }}
        />
      )}
      {reveal && (
        <Reveal
          result={reveal}
          onClose={() => {
            setDetail(reveal.speciesId);
            setReveal(null);
          }}
        />
      )}
      {battle && <BattleScreen setup={battle} onExit={() => setBattle(null)} />}
      {swarm && <SwarmScreen match={swarm} onExit={() => setSwarm(null)} />}
    </div>
  );
}
