import { Copy, FolderOpen, History, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LINE_MAP, LINES, MODULE_MAP } from '../data/constants';
import type { LineKey, SavedReport } from '../types';

interface HistoryModalProps {
  reports: SavedReport[];
  onLoadReport: (r: SavedReport) => void;
  onDuplicateReport: (r: SavedReport) => void;
  onDeleteReport: (id: string) => void;
  onClose: () => void;
}

export function HistoryModal({
  reports,
  onLoadReport,
  onDuplicateReport,
  onDeleteReport,
  onClose,
}: HistoryModalProps) {
  const [query, setQuery] = useState('');
  const [lineFilter, setLineFilter] = useState<LineKey | 'ALL'>('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((r) => {
      if (lineFilter !== 'ALL' && (r.lines[lineFilter]?.length || 0) === 0) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.header.fromStation.toLowerCase().includes(q) ||
        r.header.toStation.toLowerCase().includes(q) ||
        r.header.date.includes(q) ||
        r.header.noteRef.toLowerCase().includes(q)
      );
    });
  }, [reports, query, lineFilter]);

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3">
      <div
        className="w-full max-w-2xl max-h-[88vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-main)' }}
      >
        <div className="px-4 py-3 bg-[#0f2952] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="text-sm font-extrabold">Offline Inspection History ({reports.length})</h3>
              <p className="text-[11px] text-blue-100">Stored locally in IndexedDB · Search, edit, duplicate & track pending points</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 border-b space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by station, date, or note reference..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface-2)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-main)',
              }}
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setLineFilter('ALL')}
              className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer"
              style={{
                backgroundColor: lineFilter === 'ALL' ? '#0f2952' : 'var(--bg-surface-2)',
                color: lineFilter === 'ALL' ? '#fff' : 'var(--text-main)',
              }}
            >
              All Lines
            </button>
            {LINES.map((ln) => (
              <button
                key={ln.key}
                type="button"
                onClick={() => setLineFilter(ln.key)}
                className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer"
                style={{
                  backgroundColor: lineFilter === ln.key ? ln.hex : 'var(--bg-surface-2)',
                  color: lineFilter === ln.key ? '#fff' : 'var(--text-main)',
                }}
              >
                {ln.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {filtered.length === 0 ? (
            <div className="text-center py-10 text-xs opacity-70">
              No saved inspection reports yet. Click <strong>Save Report to History</strong> on the workspace to archive your current multi-line note.
            </div>
          ) : (
            filtered.map((r) => {
              const mod = MODULE_MAP[r.header.inspectionType];
              return (
                <div
                  key={r.id}
                  className="p-3 rounded-xl border space-y-2"
                  style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-color)' }}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold">{r.title}</div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {mod?.title} · {r.header.date} · Ref: {r.header.noteRef}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] font-extrabold">
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                        Pending: {r.pendingCount}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900">
                        Complied: {r.compliedCount}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1 flex-wrap">
                      {LINES.filter((ln) => (r.lines[ln.key]?.length || 0) > 0).map((ln) => (
                        <span
                          key={ln.key}
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                          style={{ backgroundColor: LINE_MAP[ln.key].hex }}
                        >
                          {ln.shortLabel}: {r.lines[ln.key].length}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onLoadReport(r)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-700 text-white flex items-center gap-1 cursor-pointer"
                      >
                        <FolderOpen className="w-3 h-3" /> Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateReport(r)}
                        className="px-2 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer"
                        style={{ borderColor: 'var(--border-color)' }}
                      >
                        <Copy className="w-3 h-3" /> Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReport(r.id)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
