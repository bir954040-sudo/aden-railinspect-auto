import { ChevronDown, ChevronUp, Database, Search, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LINE_MAP } from '../data/constants';
import { UI_TEXT } from '../data/i18n';
import type { AssetRecord, AssetType, LanguageMode, LineKey, ThemeMode } from '../types';
import { filterAssetsByLineAndRange } from '../utils/tmsEngine';

interface AssetPanelProps {
  records: AssetRecord[];
  activeLine: LineKey;
  kmFrom: number;
  kmTo: number;
  lang: LanguageMode;
  theme: ThemeMode;
  onSelectAsset: (asset: AssetRecord) => void;
}

const ASSET_FILTERS: { key: AssetType | 'ALL'; label: string; color: string }[] = [
  { key: 'ALL', label: 'All', color: '#0f2952' },
  { key: 'PXING', label: 'P&C', color: '#1d4ed8' },
  { key: 'CURVE', label: 'Curve', color: '#0f766e' },
  { key: 'BRIDGE', label: 'Bridge', color: '#0369a1' },
  { key: 'SEJ', label: 'SEJ', color: '#6d28d9' },
  { key: 'LWR', label: 'LWR', color: '#7e22ce' },
  { key: 'LC', label: 'LC Gate', color: '#be123c' },
  { key: 'GLUED_JOINT', label: 'GJ', color: '#4338ca' },
  { key: 'OHE_MAST', label: 'OHE Mast', color: '#c2410c' },
  { key: 'PRIVATE_SIDING', label: 'Siding', color: '#047857' },
  { key: 'CROSSOVER', label: 'X-Over', color: '#334155' },
];

const TYPE_BADGE_COLORS: Record<string, string> = {
  PXING: '#1d4ed8',
  DIAMOND: '#1e3a8a',
  CROSSOVER: '#334155',
  CURVE: '#0f766e',
  BRIDGE: '#0369a1',
  LWR: '#7e22ce',
  SEJ: '#6d28d9',
  LC: '#be123c',
  GLUED_JOINT: '#4338ca',
  OHE_MAST: '#c2410c',
  PRIVATE_SIDING: '#047857',
  SAND_HUMP: '#b45309',
  RAIL: '#475569',
  RAIL_PAD: '#52525b',
  LINER: '#64748b',
  FASTENING: '#dc2626',
  SLEEPER: '#0d9488',
};

export function AssetPanel({
  records,
  activeLine,
  kmFrom,
  kmTo,
  lang,
  theme,
  onSelectAsset,
}: AssetPanelProps) {
  const t = UI_TEXT[lang];
  const [open, setOpen] = useState(true);
  const [typeFilter, setTypeFilter] = useState<AssetType | 'ALL'>('ALL');
  const [query, setQuery] = useState('');

  const lineAssets = useMemo(
    () => filterAssetsByLineAndRange(records, activeLine, kmFrom, kmTo),
    [records, activeLine, kmFrom, kmTo]
  );

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: lineAssets.length };
    for (const a of lineAssets) {
      map[a.type] = (map[a.type] || 0) + 1;
    }
    return map;
  }, [lineAssets]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lineAssets
      .filter((a) => (typeFilter === 'ALL' ? true : a.type === typeFilter))
      .filter((a) =>
        q
          ? a.title.toLowerCase().includes(q) ||
            a.code.toLowerCase().includes(q) ||
            a.detail.toLowerCase().includes(q) ||
            a.station.toLowerCase().includes(q)
          : true
      )
      .slice(0, 60);
  }, [lineAssets, typeFilter, query]);

  const lineCfg = LINE_MAP[activeLine];

  return (
    <div className="app-card rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer"
        style={{ backgroundColor: 'var(--bg-surface-2)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Database className="w-4 h-4 shrink-0" style={{ color: lineCfg.hex }} />
          <span className="text-xs sm:text-sm font-extrabold truncate">{t.autoAssets}</span>
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white shrink-0"
            style={{ backgroundColor: lineCfg.hex }}
          >
            {lineAssets.length} · {lineCfg.shortLabel}
          </span>
          <span className="hidden sm:inline text-[11px] font-mono-km" style={{ color: 'var(--text-muted)' }}>
            Km {kmFrom}–{kmTo}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
          <span className="hidden sm:inline">Tap to auto-fill</span>
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {open && (
        <div className="p-3 space-y-2.5 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          {/* Search + Type Pills */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative sm:w-56 shrink-0">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Pt, Br, LC, Mast..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border text-xs font-medium"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-main)',
                }}
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {ASSET_FILTERS.filter((f) => f.key === 'ALL' || (counts[f.key] || 0) > 0).map((f) => {
                const active = typeFilter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setTypeFilter(f.key)}
                    className="px-2 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap cursor-pointer border transition"
                    style={{
                      backgroundColor: active ? f.color : 'var(--bg-surface-2)',
                      color: active ? '#fff' : 'var(--text-main)',
                      borderColor: active ? f.color : 'var(--border-subtle)',
                    }}
                  >
                    {f.label} <span className="opacity-80">({counts[f.key] || 0})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Horizontal/Grid Chip List */}
          {filtered.length === 0 ? (
            <div className="text-xs text-center py-4 opacity-70">{t.noAssets}</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-52 overflow-y-auto pr-1">
              {filtered.map((a) => {
                const col = TYPE_BADGE_COLORS[a.type] || '#334155';
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onSelectAsset(a)}
                    className="text-left p-2 rounded-xl border hover:scale-[1.01] active:scale-[0.99] transition cursor-pointer flex items-start justify-between gap-2"
                    style={{
                      backgroundColor: theme === 'night' ? '#162238' : '#f8fafc',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-black text-white uppercase shrink-0"
                          style={{ backgroundColor: col }}
                        >
                          {a.type.replace('_', ' ')}
                        </span>
                        <span className="text-xs font-extrabold truncate">{a.title}</span>
                      </div>
                      <div className="text-[10.5px] font-mono-km truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {a.kmLabel} · {a.station}
                      </div>
                      <div className="text-[10px] truncate" style={{ color: 'var(--text-subtle)' }}>
                        {a.detail}
                      </div>
                    </div>
                    <Sparkles className="w-3.5 h-3.5 shrink-0 mt-1 opacity-60" style={{ color: col }} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
