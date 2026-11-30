import { useEffect, type CSSProperties, type ReactNode } from 'react';
import type { Species } from '../data/species';
import { RARITY, TYPE_INFO, type BirdType, type Rarity } from '../data/types';
import { useThumb } from '../three/thumbs';

// ───────── Symbole (schlichte Linien-Icons) ─────────

const PATHS: Record<string, ReactNode> = {
  grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" /><rect x="3.5" y="13.5" width="7" height="7" rx="2" /><rect x="13.5" y="13.5" width="7" height="7" rx="2" /></>,
  arena: <><path d="M5 4l9.5 9.5M5 4v3.2M5 4h3.2" /><path d="M19 4l-9.5 9.5M19 4v3.2M19 4h-3.2" /><path d="M6.5 15.5l2 2M4.5 19.5l2.5-2.5M17.5 15.5l-2 2M19.5 19.5L17 17" /></>,
  person: <><circle cx="12" cy="8.2" r="3.8" /><path d="M4.5 20c.8-3.8 3.8-5.8 7.5-5.8s6.700 2 7.500 5.800" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  camera: <><path d="M4 8.500A2 2 0 0 1 6 6.500h1.600l1.200-1.800h6.400l1.200 1.800H18a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><circle cx="12" cy="12.600" r="3.400" /></>,
  photo: <><rect x="3.500" y="4.500" width="17" height="15" rx="3" /><circle cx="9" cy="10" r="1.700" /><path d="M4 17l4.500-4.500 3.500 3.500 3-3 5 5" /></>,
  close: <path d="M6.500 6.500l11 11M17.500 6.500l-11 11" />,
  check: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  chevron: <path d="M9 5.500l6.500 6.500L9 18.500" />,
  share: <><path d="M12 15V4M8 7.500L12 3.500l4 4" /><path d="M6 11.500H5a1.500 1.500 0 0 0-1.500 1.500v6A1.500 1.500 0 0 0 5 20.500h14a1.500 1.500 0 0 0 1.500-1.500v-6a1.500 1.500 0 0 0-1.500-1.500h-1" /></>,
  trash: <><path d="M4.500 7h15M9.500 7V5h5v2M6.500 7l.8 12h9.400l.8-12" /></>,
  lock: <><rect x="5.500" y="10.500" width="13" height="9.500" rx="2.500" /><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500" /></>,
  search: <><circle cx="11" cy="11" r="6" /><path d="M15.500 15.500L20 20" /></>,
  feather: <><path d="M19.500 4.500c-6-1-12 3-13 10l-2 5" /><path d="M19.500 4.500c1 6-3 11.500-10 12.500" /><path d="M6.500 14.500l8-8" /></>,
  swarm: <><path d="M3 9q2.2-3 4.5 0q2.3-3 4.5 0" /><path d="M12.5 15q2-2.6 4 0q2-2.6 4 0" /><path d="M4.5 18q1.6-2.2 3.2 0q1.6-2.2 3.2 0" /><path d="M14.5 7.5q1.5-2 3 0q1.5-2 3 0" /></>,
  bolt: <path d="M13 3L5 13.500h6L10 21l8.500-11H12.500z" />,
  swap: <><path d="M4 8.500h13M13.500 5l3.500 3.500-3.500 3.500" /><path d="M20 15.500H7M10.500 12l-3.500 3.500 3.500 3.500" /></>,
  flag: <><path d="M6 21V4" /><path d="M6 5h11l-2.500 4 2.500 4H6" /></>,
  trophy: <><path d="M8 4.500h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5.500v1.500A2.500 2.500 0 0 0 8 10M16 6h2.500v1.500A2.500 2.500 0 0 1 16 10" /><path d="M12 13.500V17M8.500 19.500h7M9.500 17h5" /></>,
  down: <><path d="M12 4v11M8 11.500l4 4 4-4" /><path d="M5 19.500h14" /></>,
  up: <><path d="M12 16V5M8 8.500l4-4 4 4" /><path d="M5 19.500h14" /></>,
};

export function Icon({ name, size = 22, stroke = 1.9 }: { name: keyof typeof PATHS | string; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

export function StarRow({ stars, size = 12 }: { stars: number; size?: number }) {
  return (
    <span className="stars" aria-label={`${stars} von 5 Sternen`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} width={size} height={size} viewBox="0 0 24 24" className={n <= stars ? 'on' : ''} aria-hidden="true">
          <path d="M12 2.800l2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.300l-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8z" />
        </svg>
      ))}
    </span>
  );
}

// ───────── Kleine Bausteine ─────────

export function RarityBadge({ rarity }: { rarity: Rarity }) {
  return (
    <span className={`badge rarity r${rarity}`} style={{ '--c': RARITY[rarity].color } as CSSProperties}>
      <i />
      {RARITY[rarity].name}
    </span>
  );
}

export function TypeBadge({ type }: { type: BirdType }) {
  return (
    <span className="badge type" style={{ '--c': TYPE_INFO[type].color } as CSSProperties}>
      {TYPE_INFO[type].name}
    </span>
  );
}

export function Feathers({ count }: { count: number }) {
  return (
    <span className="feathers">
      <Icon name="feather" size={16} stroke={2.1} />
      {count.toLocaleString('de-DE')}
    </span>
  );
}

export function Thumb({ sp, silhouette = false, className = '' }: { sp: Species; silhouette?: boolean; className?: string }) {
  const url = useThumb(sp.id);
  return (
    <span className={`thumb ${silhouette ? 'silhouette' : ''} ${className}`}>
      {url && <img src={url} alt="" draggable={false} />}
    </span>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange(v: T): void }) {
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={o.id === value} className={o.id === value ? 'on' : ''} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Von unten einfahrendes Blatt, wie man es von iOS kennt. */
export function Sheet({ title, onClose, children, tall = false }: { title?: string; onClose(): void; children: ReactNode; tall?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className={`sheet ${tall ? 'tall' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <span className="grabber" />
          {title && <h2>{title}</h2>}
          <button className="round-btn" onClick={onClose} aria-label="Schließen">
            <Icon name="close" size={18} stroke={2.4} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
}
