import { CheckCircle2, Database, FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { AssetDatabase } from '../types';
import { parseAssetExcelFile } from '../utils/excelParser';

interface ExcelModalProps {
  assetDb: AssetDatabase;
  onReplaceDb: (db: AssetDatabase) => void;
  onReloadPreset: () => void;
  onClose: () => void;
}

export function ExcelModal({ assetDb, onReplaceDb, onReloadPreset, onClose }: ExcelModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ msg: string; pct: number } | null>(null);
  const [error, setError] = useState('');

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const parsed = await parseAssetExcelFile(file, (msg, pct) => setProgress({ msg, pct }));
      onReplaceDb(parsed);
      setProgress({ msg: `Successfully parsed ${parsed.records.length.toLocaleString()} records!`, pct: 100 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse Excel workbook.');
      setProgress(null);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const sheetEntries = Object.entries(assetDb.sheetCounts);

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3">
      <div
        className="w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-main)' }}
      >
        <div className="px-4 py-3 bg-emerald-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-200" />
            <div>
              <h3 className="text-sm font-extrabold">Asset Register Excel Engine (17 Sheets)</h3>
              <p className="text-[11px] text-emerald-100">Client-side SheetJS parser · Saved offline in IndexedDB</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-4">
          {/* Active Dataset Summary */}
          <div
            className="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2"
            style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-color)' }}
          >
            <div>
              <div className="text-xs font-extrabold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{assetDb.source}</span>
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {assetDb.division} · {assetDb.section} ·{' '}
                <strong>{assetDb.records.length.toLocaleString()}</strong> indexed records
              </div>
            </div>
            <button
              type="button"
              onClick={onReloadPreset}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer hover:opacity-90"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restore TKD Preset</span>
            </button>
          </div>

          {/* Upload Dropzone */}
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={handleFile}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full p-5 rounded-2xl border-2 border-dashed border-emerald-500 bg-emerald-50/70 hover:bg-emerald-50 text-emerald-950 transition cursor-pointer flex flex-col items-center gap-2"
          >
            <Upload className="w-7 h-7 text-emerald-700" />
            <div className="text-sm font-extrabold">Upload New AssetRegister TKD.xlsx</div>
            <div className="text-[11px] text-emerald-800 text-center">
              Auto-detects column header rows across all 17 sheets (P&C, Curves, Bridges, LWR, SEJ, LC, Rail, Sleepers, GJ, OHE Masts, Private Sidings)
            </div>
          </button>

          {progress && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>{progress.msg}</span>
                <span>{progress.pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all"
                  style={{ width: `${progress.pct}%` }}
                />
              </div>
            </div>
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-300 text-xs font-bold text-red-700">
              {error}
            </div>
          )}

          {/* 17-Sheet Counts Grid */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-extrabold mb-2">
              <Database className="w-4 h-4 text-blue-700" />
              <span>Indexed Sheets ({sheetEntries.length})</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {sheetEntries.map(([name, cnt]) => (
                <div
                  key={name}
                  className="p-2 rounded-xl border flex items-center justify-between gap-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                >
                  <span className="font-bold truncate">{name}</span>
                  <span className="px-1.5 py-0.5 rounded bg-blue-700 text-white font-mono-km text-[10px] font-bold shrink-0">
                    {cnt}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
