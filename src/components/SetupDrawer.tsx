import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  FileScan,
  Sparkles,
  Train,
  Users,
  Wand2,
} from 'lucide-react';
import { useState } from 'react';
import { INSPECTION_MODULES, LINE_MAP, MODULE_MAP, STATIONS } from '../data/constants';
import { UI_TEXT } from '../data/i18n';
import type {
  InspectionHeader,
  InspectionModuleId,
  InspectionPoint,
  LanguageMode,
  LineKey,
  ThemeMode,
} from '../types';

interface SetupDrawerProps {
  header: InspectionHeader;
  onChangeHeader: (patch: Partial<InspectionHeader>) => void;
  activeLine: LineKey;
  lang: LanguageMode;
  theme: ThemeMode;
  onAutoFill: () => void;
  onOpenDiary: () => void;
  onOpenStandards: () => void;
  pendingPrevious: InspectionPoint[];
  onCarryForward: (pt: InspectionPoint) => void;
  onCarryForwardAll: () => void;
}

export function SetupDrawer({
  header,
  onChangeHeader,
  activeLine,
  lang,
  theme,
  onAutoFill,
  onOpenDiary,
  onOpenStandards,
  pendingPrevious,
  onCarryForward,
  onCarryForwardAll,
}: SetupDrawerProps) {
  const t = UI_TEXT[lang];
  const [expanded, setExpanded] = useState(false);
  const [showModules, setShowModules] = useState(false);
  const lineCfg = LINE_MAP[activeLine];
  const activeMod = MODULE_MAP[header.inspectionType];

  const inputStyle = {
    backgroundColor: 'var(--bg-surface-2)',
    color: 'var(--text-main)',
    borderColor: 'var(--border-color)',
  };

  const handleStationChange = (field: 'fromStation' | 'toStation', code: string) => {
    const stn = STATIONS.find((s) => s.code === code);
    if (!stn) {
      onChangeHeader({ [field]: code });
      return;
    }
    if (field === 'fromStation') {
      onChangeHeader({ fromStation: code, kmFrom: stn.km });
    } else {
      onChangeHeader({ toStation: code, kmTo: stn.km });
    }
  };

  return (
    <div className="space-y-3">
      {/* Compact Header Summary + Auto-Fill CTA */}
      <div className="app-card rounded-2xl overflow-hidden">
        <div className="p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
              style={{ backgroundColor: lineCfg.hex }}
            >
              <Train className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase text-white"
                  style={{ backgroundColor: lineCfg.hex }}
                >
                  {lang === 'hi' ? lineCfg.labelHi : lineCfg.label}
                </span>
                <span className="text-sm font-extrabold truncate">
                  {header.fromStation} → {header.toStation}{' '}
                  <span className="font-mono-km text-xs opacity-75">
                    (Km {header.kmFrom}–{header.kmTo})
                  </span>
                </span>
              </div>
              <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                {lang === 'hi' ? activeMod.titleHi : activeMod.title} · {activeMod.irpwmRef} ·{' '}
                {header.date} · {header.official}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              id="toggle-modules-btn"
              type="button"
              onClick={() => setShowModules((v) => !v)}
              className="px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5"
              style={{
                backgroundColor: showModules ? activeMod.hex : 'var(--bg-surface-2)',
                color: showModules ? '#ffffff' : 'var(--text-main)',
                borderColor: showModules ? activeMod.hex : 'var(--border-color)',
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? '8 मॉड्यूल' : 'Modules (8)'}</span>
              {showModules ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              id="toggle-header-btn"
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5"
              style={inputStyle}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'सेक्शन/स्टाफ' : 'Section & Staff'}</span>
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              id="open-standards-btn"
              type="button"
              onClick={onOpenStandards}
              className="px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5"
              style={{
                backgroundColor: theme === 'night' ? '#172554' : '#eff6ff',
                color: theme === 'night' ? '#93c5fd' : '#1d4ed8',
                borderColor: theme === 'night' ? '#1d4ed8' : '#93c5fd',
              }}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'IRPWM मानक' : 'IRPWM Guide'}</span>
            </button>

            <button
              id="setup-diary-btn"
              type="button"
              onClick={onOpenDiary}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white shadow-md hover:brightness-110 active:scale-95 transition cursor-pointer flex items-center gap-1.5"
              style={{
                background: 'linear-gradient(135deg, #5b21b6 0%, #7c3aed 100%)',
              }}
            >
              <FileScan className="w-4 h-4 text-amber-300" />
              <span>{t.diaryScan}</span>
            </button>

            <button
              id="auto-fill-btn"
              type="button"
              onClick={onAutoFill}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white shadow-md hover:brightness-110 active:scale-95 transition cursor-pointer flex items-center gap-1.5"
              style={{
                background: 'linear-gradient(135deg, #0f2952 0%, #1d4ed8 55%, #0f766e 100%)',
              }}
            >
              <Wand2 className="w-4 h-4 text-amber-300" />
              <span>{t.autoFill}</span>
            </button>
          </div>
        </div>

        {/* 8 Colorful IRPWM Inspection Module Cards */}
        {showModules && (
          <div
            className="px-3 sm:px-4 pb-4 pt-2 border-t"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface-2)' }}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider mb-2.5" style={{ color: 'var(--text-muted)' }}>
              {t.inspType}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {INSPECTION_MODULES.map((m) => {
                const selected = header.inspectionType === m.id;
                return (
                  <button
                    key={m.id}
                    id={`module-card-${m.id}`}
                    type="button"
                    onClick={() => {
                      onChangeHeader({ inspectionType: m.id as InspectionModuleId });
                      setShowModules(false);
                    }}
                    className="text-left p-2.5 rounded-xl border-2 transition cursor-pointer active:scale-[0.98]"
                    style={{
                      backgroundColor: selected
                        ? m.hex
                        : theme === 'night'
                          ? '#0f172a'
                          : '#ffffff',
                      color: selected ? '#ffffff' : 'var(--text-main)',
                      borderColor: selected ? m.hex : 'var(--border-color)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-1.5 mb-1">
                      <span className="text-xs font-extrabold leading-tight">
                        {lang === 'hi' ? m.titleHi : m.title}
                      </span>
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0"
                        style={{
                          backgroundColor: selected ? 'rgba(255,255,255,0.22)' : `${m.hex}18`,
                          color: selected ? '#ffffff' : m.hex,
                        }}
                      >
                        {m.irpwmRef.replace('IRPWM ', '')}
                      </span>
                    </div>
                    <p
                      className="text-[10.5px] leading-snug line-clamp-2"
                      style={{ color: selected ? 'rgba(255,255,255,0.9)' : 'var(--text-muted)' }}
                    >
                      {m.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Expanded Section & Staff Fields */}
        {expanded && (
          <div
            className="px-3 sm:px-4 pb-4 pt-3 border-t grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface-2)' }}
          >
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>{t.date}</span>
              <input
                type="date"
                value={header.date}
                onChange={(e) => onChangeHeader({ date: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>{t.time}</span>
              <input
                type="time"
                value={header.time}
                onChange={(e) => onChangeHeader({ time: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>{t.fromStn}</span>
              <select
                value={header.fromStation}
                onChange={(e) => handleStationChange('fromStation', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              >
                {STATIONS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.name} ({s.km})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>{t.toStn}</span>
              <select
                value={header.toStation}
                onChange={(e) => handleStationChange('toStation', e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              >
                {STATIONS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.name} ({s.km})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>{t.kmFrom}</span>
              <input
                type="number"
                value={header.kmFrom}
                onChange={(e) => onChangeHeader({ kmFrom: Number(e.target.value) || 1479 })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono-km font-bold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>{t.kmTo}</span>
              <input
                type="number"
                value={header.kmTo}
                onChange={(e) => onChangeHeader({ kmTo: Number(e.target.value) || 1518 })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono-km font-bold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>{t.official}</span>
              <input
                type="text"
                value={header.official}
                onChange={(e) => onChangeHeader({ official: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>{t.sse}</span>
              <input
                type="text"
                value={header.sseName}
                onChange={(e) => onChangeHeader({ sseName: e.target.value })}
                placeholder="SSE/P.Way/FDB"
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>{t.je}</span>
              <input
                type="text"
                value={header.jeName}
                onChange={(e) => onChangeHeader({ jeName: e.target.value })}
                placeholder="JE/P.Way"
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>{t.trolleyman}</span>
              <input
                type="text"
                value={header.trolleyman}
                onChange={(e) => onChangeHeader({ trolleyman: e.target.value })}
                placeholder="Trolleyman"
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1 col-span-2">
              <span style={{ color: 'var(--text-muted)' }}>Insp. Note Reference No.</span>
              <input
                type="text"
                value={header.noteRef}
                onChange={(e) => onChangeHeader({ noteRef: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono-km font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>Season / Weather</span>
              <select
                value={header.seasonMode || 'General'}
                onChange={(e) => onChangeHeader({ seasonMode: e.target.value as InspectionHeader['seasonMode'] })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              >
                <option value="General">General</option>
                <option value="Hot Weather">Hot Weather (11-17h)</option>
                <option value="Monsoon">Monsoon (Jul-Sep)</option>
                <option value="Cold Weather">Cold Weather (Dec-Feb)</option>
              </select>
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>Rail Temp tₚ (°C)</span>
              <input
                type="text"
                value={header.railTemp || ''}
                onChange={(e) => onChangeHeader({ railTemp: e.target.value })}
                placeholder="e.g. 32°C"
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono-km font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>Trolley Permit (T/1518)</span>
              <input
                type="text"
                value={header.trolleyPermit || ''}
                onChange={(e) => onChangeHeader({ trolleyPermit: e.target.value })}
                placeholder="Permit / Block No."
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono-km font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>Caution Order (T/409)</span>
              <input
                type="text"
                value={header.cautionOrderNo || ''}
                onChange={(e) => onChangeHeader({ cautionOrderNo: e.target.value })}
                placeholder="T/409 No."
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono-km font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>Train / Loco / Car No.</span>
              <input
                type="text"
                value={header.trainNo || ''}
                onChange={(e) => onChangeHeader({ trainNo: e.target.value })}
                placeholder="12002 / WAP-7"
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono-km font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>MPS / Speed (kmph)</span>
              <input
                type="text"
                value={header.mps || ''}
                onChange={(e) => onChangeHeader({ mps: e.target.value })}
                placeholder="110-130 kmph"
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono-km font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>LP / ALP Name</span>
              <input
                type="text"
                value={header.lpName || ''}
                onChange={(e) => onChangeHeader({ lpName: e.target.value })}
                placeholder="LP Name (HQ)"
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>Riding Quality</span>
              <select
                value={header.overallRiding || 'Satisfactory'}
                onChange={(e) => onChangeHeader({ overallRiding: e.target.value as InspectionHeader['overallRiding'] })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              >
                <option value="Excellent">Excellent</option>
                <option value="Satisfactory">Satisfactory</option>
                <option value="Needs Attention">Needs Attention</option>
              </select>
            </label>
            <label className="text-[11px] font-bold space-y-1">
              <span style={{ color: 'var(--text-muted)' }}>Compliance (Days)</span>
              <input
                type="text"
                value={header.complianceDays || '07'}
                onChange={(e) => onChangeHeader({ complianceDays: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono-km font-semibold"
                style={inputStyle}
              />
            </label>
            <label className="text-[11px] font-bold space-y-1 col-span-2 sm:col-span-3">
              <span style={{ color: 'var(--text-muted)' }}>Appreciation / Counseling / D&AR Remark (Optional)</span>
              <input
                type="text"
                value={header.appreciationNote || ''}
                onChange={(e) => onChangeHeader({ appreciationNote: e.target.value })}
                placeholder="e.g. Patrolman/Gateman found alert; recommended for appreciation OR explanation called."
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold"
                style={inputStyle}
              />
            </label>
          </div>
        )}
      </div>

      {/* Pending Points Carry-Forward Compliance Alert */}
      {pendingPrevious.length > 0 && (
        <div
          className="rounded-2xl p-3 border-2 flex flex-col gap-2"
          style={{
            backgroundColor: theme === 'night' ? '#2c1618' : '#fff7ed',
            borderColor: '#ea580c',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-orange-700 dark:text-orange-300">
              <AlertTriangle className="w-4 h-4 shrink-0 text-orange-600" />
              <span>
                {t.pendingAlert} ({pendingPrevious.length} on {lineCfg.shortLabel})
              </span>
            </div>
            <button
              type="button"
              onClick={onCarryForwardAll}
              className="px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <span>{t.carryForward} All</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {pendingPrevious.slice(0, 6).map((pt) => (
              <div
                key={pt.id}
                className="shrink-0 max-w-[260px] p-2 rounded-xl border bg-white/90 text-slate-900 flex flex-col gap-1"
                style={{ borderColor: '#fdba74' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-extrabold font-mono-km text-orange-800 truncate">
                    {pt.location}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-100 text-red-700">
                    {pt.priority}
                  </span>
                </div>
                <p className="text-[11px] text-slate-700 line-clamp-2 leading-tight">{pt.observation}</p>
                <button
                  type="button"
                  onClick={() => onCarryForward(pt)}
                  className="self-start mt-0.5 text-[10px] font-bold text-orange-700 hover:underline cursor-pointer"
                >
                  + {t.carryForward}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
