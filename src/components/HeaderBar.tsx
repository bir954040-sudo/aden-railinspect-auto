import {
  FileScan,
  FileSpreadsheet,
  FileText,
  History,
  Languages,
  Moon,
  Sun,
  SunMedium,
  TrainFront,
} from 'lucide-react';
import { UI_TEXT } from '../data/i18n';
import type { LanguageMode, ThemeMode } from '../types';

interface HeaderBarProps {
  theme: ThemeMode;
  onThemeChange: (t: ThemeMode) => void;
  lang: LanguageMode;
  onLangChange: (l: LanguageMode) => void;
  assetCount: number;
  assetSource: string;
  historyCount: number;
  onOpenDiary: () => void;
  onOpenExcel: () => void;
  onOpenHistory: () => void;
  onOpenExport: () => void;
}

export function HeaderBar({
  theme,
  onThemeChange,
  lang,
  onLangChange,
  assetCount,
  assetSource,
  historyCount,
  onOpenDiary,
  onOpenExcel,
  onOpenHistory,
  onOpenExport,
}: HeaderBarProps) {
  const t = UI_TEXT[lang];

  return (
    <header className="sticky top-0 z-40 no-print">
      <div
        className="text-white"
        style={{
          background:
            theme === 'sunlight'
              ? '#001538'
              : theme === 'night'
                ? '#0b1426'
                : 'linear-gradient(135deg, #0b2247 0%, #0f2952 58%, #163a70 100%)',
        }}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 shadow-sm">
              <TrainFront className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate leading-tight">
                  {t.appTitle}
                </h1>
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                  IRPWM · 100% Offline
                </span>
              </div>
              <p className="text-[11px] text-blue-100/90 truncate">{t.appSub}</p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {/* Theme toggle */}
            <div
              className="flex items-center rounded-lg bg-white/10 p-0.5 border border-white/15"
              role="group"
              aria-label="Theme mode"
            >
              {(
                [
                  { id: 'daylight', label: t.daylight, icon: SunMedium },
                  { id: 'sunlight', label: t.sunlight, icon: Sun },
                  { id: 'night', label: t.night, icon: Moon },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  id={`theme-${id}`}
                  type="button"
                  onClick={() => onThemeChange(id)}
                  title={label}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                    theme === id
                      ? id === 'sunlight'
                        ? 'bg-amber-300 text-black'
                        : id === 'night'
                          ? 'bg-blue-500 text-white'
                          : 'bg-white text-slate-900'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>

            {/* Bilingual Toggle */}
            <button
              id="lang-toggle"
              type="button"
              onClick={() => onLangChange(lang === 'en' ? 'hi' : 'en')}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 transition cursor-pointer shadow-sm"
              title="Toggle English / Hindi"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
            </button>

            {/* Diary Photo / Document Add Button */}
            <button
              id="open-diary-btn"
              type="button"
              onClick={onOpenDiary}
              title={t.diaryScan}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-violet-600 hover:bg-violet-500 text-white transition cursor-pointer shadow-sm"
            >
              <FileScan className="w-3.5 h-3.5 text-amber-200" />
              <span className="hidden md:inline">{t.diaryScan}</span>
            </button>

            {/* Excel Register Button */}
            <button
              id="open-excel-btn"
              type="button"
              onClick={onOpenExcel}
              title={assetSource}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer shadow-sm"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{t.uploadExcel}</span>
              <span className="bg-black/25 px-1.5 py-0.2 rounded text-[10px]">
                {assetCount.toLocaleString()}
              </span>
            </button>

            {/* History */}
            <button
              id="open-history-btn"
              type="button"
              onClick={onOpenHistory}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white/15 hover:bg-white/25 text-white border border-white/20 transition cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{t.history}</span>
              {historyCount > 0 && (
                <span className="bg-amber-400 text-slate-950 px-1.5 rounded text-[10px] font-extrabold">
                  {historyCount}
                </span>
              )}
            </button>

            {/* Export PDF */}
            <button
              id="open-export-btn"
              type="button"
              onClick={onOpenExport}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-rose-600 hover:bg-rose-500 text-white transition cursor-pointer shadow-sm"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.exportPdf}</span>
            </button>
          </div>
        </div>

        {/* 6-Color Indian Railways Accent Ribbon */}
        <div className="grid grid-cols-6 h-1.5">
          <div className="bg-blue-500" />
          <div className="bg-emerald-500" />
          <div className="bg-violet-500" />
          <div className="bg-amber-500" />
          <div className="bg-red-500" />
          <div className="bg-teal-400" />
        </div>
      </div>
    </header>
  );
}
