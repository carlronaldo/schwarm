import { useMemo, useState, type CSSProperties } from 'react';
import { SPECIES, type Species } from '../data/species';
import { RARITY, RARITY_ORDER, TYPE_INFO, type Rarity } from '../data/types';
import { rankFor, starsFor } from '../game/progression';
import { scoreOf, useSave, type OwnedBird } from '../game/store';
import { Feathers, Icon, Segmented, StarRow, Thumb } from './common';

type Filter = 'alle' | 'entdeckt' | 'fehlt';
type Sort = 'rarity' | 'name' | 'recent' | 'level';

function Card({ sp, owned, onOpen }: { sp: Species; owned?: OwnedBird; onOpen(id: string): void }) {
  return (
    <button
      className={`card r${sp.rarity} ${owned ? 'owned' : 'missing'}`}
      style={{ '--tint': TYPE_INFO[sp.type].color, '--rc': RARITY[sp.rarity].color } as CSSProperties}
      onClick={() => onOpen(sp.id)}
    >
      <Thumb sp={sp} silhouette={!owned} className="card-art" />
      {owned && <span className="card-level">Stufe {owned.level}</span>}
      {owned && sp.rarity >= 4 && <span className="card-foil" />}
      <span className="card-meta">
        <span className="card-name">{sp.de}</span>
        {owned ? <StarRow stars={starsFor(owned.sightings.length)} size={10} /> : <span className="card-sub">Unentdeckt</span>}
      </span>
    </button>
  );
}

function Ring({ value, total }: { value: number; total: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg className="ring" viewBox="0 0 84 84" width="84" height="84" aria-hidden="true">
      <circle cx="42" cy="42" r={r} className="ring-track" />
      <circle cx="42" cy="42" r={r} className="ring-fill" strokeDasharray={c} strokeDashoffset={c * (1 - value / total)} transform="rotate(-90 42 42)" />
      <text x="42" y="40" textAnchor="middle" className="ring-num">{value}</text>
      <text x="42" y="54" textAnchor="middle" className="ring-sub">von {total}</text>
    </svg>
  );
}

export function Collection({ onOpen, onAdd }: { onOpen(id: string): void; onAdd(): void }) {
  const save = useSave();
  const [filter, setFilter] = useState<Filter>('alle');
  const [sort, setSort] = useState<Sort>('rarity');
  const [query, setQuery] = useState('');

  const ownedCount = Object.keys(save.birds).length;
  const score = scoreOf(save);
  const rank = rankFor(score);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    let items = SPECIES.filter((s) => {
      const has = !!save.birds[s.id];
      if (filter === 'entdeckt' && !has) return false;
      if (filter === 'fehlt' && has) return false;
      if (q && !`${s.de} ${s.sci} ${s.en}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const latest = (s: Species) => save.birds[s.id]?.sightings.reduce((m, x) => (x.date > m ? x.date : m), '') ?? '';
    if (sort === 'name') items = [...items].sort((a, b) => a.de.localeCompare(b.de, 'de'));
    if (sort === 'recent') items = items.filter((s) => save.birds[s.id]).sort((a, b) => latest(b).localeCompare(latest(a)));
    if (sort === 'level') items = items.filter((s) => save.birds[s.id]).sort((a, b) => save.birds[b.id].level - save.birds[a.id].level || b.rarity - a.rarity);
    return items;
  }, [save.birds, filter, sort, query]);

  const groups: { rarity: Rarity | null; items: Species[] }[] =
    sort === 'rarity'
      ? RARITY_ORDER.map((r) => ({ rarity: r, items: list.filter((s) => s.rarity === r) })).filter((g) => g.items.length > 0)
      : [{ rarity: null, items: list }];

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{save.name ? `Hallo, ${save.name}` : 'Deine Vogelwelt'}</p>
          <h1>Sammlung</h1>
        </div>
        <Feathers count={save.feathers} />
      </header>

      <section className="hero">
        <Ring value={ownedCount} total={SPECIES.length} />
        <div className="hero-text">
          <span className="hero-rank">{rank.name}</span>
          <span className="hero-score">{score.toLocaleString('de-DE')} Sammelpunkte</span>
          <div className="bar">
            <i style={{ width: `${rank.next ? Math.min(100, ((score - rank.prev) / (rank.next - rank.prev)) * 100) : 100}%` }} />
          </div>
          <span className="hero-next">
            {rank.next ? `Noch ${(rank.next - score).toLocaleString('de-DE')} Punkte bis zum nächsten Rang` : 'Höchster Rang erreicht'}
          </span>
        </div>
      </section>

      {ownedCount === 0 && (
        <section className="empty">
          <h3>Dein erster Vogel wartet</h3>
          <p>Fotografiere einen Vogel oder wähle ein Bild aus deiner Mediathek. Daraus entsteht deine erste Sammelfigur.</p>
          <button className="btn" onClick={onAdd}>
            <Icon name="camera" size={20} /> Erste Sichtung hinzufügen
          </button>
        </section>
      )}

      <div className="toolbar">
        <label className="search">
          <Icon name="search" size={17} stroke={2.2} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Art suchen" aria-label="Art suchen" enterKeyHint="search" />
        </label>
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          options={[{ id: 'alle', label: 'Alle' }, { id: 'entdeckt', label: 'Entdeckt' }, { id: 'fehlt', label: 'Fehlt' }]}
        />
        <div className="chips" role="group" aria-label="Sortierung">
          {([['rarity', 'Seltenheit'], ['name', 'Name'], ['recent', 'Zuletzt gesehen'], ['level', 'Stufe']] as [Sort, string][]).map(([id, label]) => (
            <button key={id} className={`chip ${sort === id ? 'on' : ''}`} onClick={() => setSort(id)}>{label}</button>
          ))}
        </div>
      </div>

      {groups.map((g) => (
        <section key={g.rarity ?? 'all'} className="group">
          {g.rarity && (
            <h2 className="group-head" style={{ '--rc': RARITY[g.rarity].color } as CSSProperties}>
              <i />
              {RARITY[g.rarity].name}
              <span>
                {g.items.filter((s) => save.birds[s.id]).length}/{SPECIES.filter((s) => s.rarity === g.rarity).length}
              </span>
            </h2>
          )}
          <div className="grid">
            {g.items.map((s) => <Card key={s.id} sp={s} owned={save.birds[s.id]} onOpen={onOpen} />)}
          </div>
        </section>
      ))}
      {list.length === 0 && <p className="hint center">Nichts gefunden. Ändere Suche oder Filter.</p>}
    </div>
  );
}
