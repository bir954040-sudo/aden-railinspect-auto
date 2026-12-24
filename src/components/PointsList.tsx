import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Edit3,
  Layers,
  ListOrdered,
  RotateCcw,
  Save,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { LINE_MAP, PRIORITY_META } from '../data/constants';
import { UI_TEXT } from '../data/i18n';
import type { InspectionPoint, LanguageMode, LineKey, ThemeMode } from '../types';
import {
  formatCompactTmsRemark,
  formatFullPointForTms,
  formatLocationForTms,
  groupPointsByTopic,
  sanitizeTmsText,
} from '../utils/tmsEngine';

interface PointsListProps {
  activeLine: LineKey;
  points: InspectionPoint[];
  lang: LanguageMode;
  theme: ThemeMode;
  onCopyText: (text: string, label: string, pointIds: string[]) => void;
  onResetTicks: () => void;
  onToggleStatus: (id: string) => void;
  onEditPoint: (pt: InspectionPoint) => void;
  onDeletePoint: (id: string) => void;
  onClearLine: () => void;
  onSaveToHistory: () => void;
}

export function PointsList({
  activeLine,
  points,
  lang,
  theme,
  onCopyText,
  onResetTicks,
  onToggleStatus,
  onEditPoint,
  onDeletePoint,
  onClearLine,
  onSaveToHistory,
}: PointsListProps) {
  const t = UI_TEXT[lang];
  const [viewMode, setViewMode] = useState<'chrono' | 'topic'>('chrono');
  const lineCfg = LINE_MAP[activeLine];

  const grouped = useMemo(() => groupPointsByTopic(points, activeLine), [points, activeLine]);

  const copiedCount = points.filter((p) => p.copiedToTms).length;
  const nextUncopied = points.find((p) => !p.copiedToTms);
  const nextUncopiedGroup = grouped.find((g) => !g.allCopied);

  const handleCopyNext = () => {
    if (viewMode === 'topic') {
      if (!nextUncopiedGroup) return;
      onCopyText(
        nextUncopiedGroup.combinedText,
        `Topic: ${nextUncopiedGroup.topicKey}`,
        nextUncopiedGroup.pointIds
      );
    } else {
      if (!nextUncopied) return;
      onCopyText(
        formatCompactTmsRemark(nextUncopied),
        `Point #${nextUncopied.srNo}`,
        [nextUncopied.id]
      );
    }
  };

  return (
    <div className="space-y-3">
      {/* Sticky Sequential TMS Entry Helper Bar */}
      <div
        className="app-card rounded-2xl p-3 space-y-2.5 border-l-4"
        style={{ borderLeftColor: lineCfg.hex }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* View Mode Toggle */}
          <div
            className="inline-flex p-0.5 rounded-xl border"
            style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-color)' }}
          >
            <button
              id="view-mode-chrono"
              type="button"
              onClick={() => setViewMode('chrono')}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer transition"
              style={{
                backgroundColor: viewMode === 'chrono' ? lineCfg.hex : 'transparent',
                color: viewMode === 'chrono' ? '#fff' : 'var(--text-main)',
              }}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>{t.chronological}</span>
            </button>
            <button
              id="view-mode-topic"
              type="button"
              onClick={() => setViewMode('topic')}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer transition"
              style={{
                backgroundColor: viewMode === 'topic' ? '#6d28d9' : 'transparent',
                color: viewMode === 'topic' ? '#fff' : 'var(--text-main)',
              }}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{t.topicGrouped}</span>
            </button>
          </div>

          {/* Right Quick Actions */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              id="save-history-btn"
              type="button"
              onClick={onSaveToHistory}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-emerald-700 hover:bg-emerald-600 text-white flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.saveDraft}</span>
              <span className="sm:hidden">Save</span>
            </button>
            {points.length > 0 && (
              <button
                type="button"
                onClick={onClearLine}
                className="px-2 py-1.5 rounded-lg text-[11px] font-bold border text-red-600 border-red-300 hover:bg-red-50 cursor-pointer"
                title={t.clearLine}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Copy Next Point Sequential Strip */}
        {points.length > 0 && (
          <div
            className="rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2"
            style={{
              backgroundColor: theme === 'night' ? '#172554' : '#eff6ff',
              border: `1px solid ${theme === 'night' ? '#1d4ed8' : '#bfdbfe'}`,
            }}
          >
            <div className="flex items-center gap-2 text-xs font-bold min-w-0">
              <ClipboardCheck className="w-4 h-4 text-blue-700 shrink-0" />
              <span className="truncate">
                TMS Progress: <span className="font-mono-km font-black">{copiedCount}/{points.length}</span> copied
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {copiedCount > 0 && (
                <button
                  id="reset-ticks-btn"
                  type="button"
                  onClick={onResetTicks}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-white text-slate-800 border border-slate-300 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t.resetTicks}</span>
                </button>
              )}
              <button
                id="copy-next-btn"
                type="button"
                disabled={viewMode === 'topic' ? !nextUncopiedGroup : !nextUncopied}
                onClick={handleCopyNext}
                className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-blue-700 hover:bg-blue-800 disabled:bg-emerald-600 text-white flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                {viewMode === 'topic' ? (
                  nextUncopiedGroup ? (
                    <>
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>Copy Next Topic ({nextUncopiedGroup.topicKey})</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>All Topics Copied</span>
                    </>
                  )
                ) : nextUncopied ? (
                  <>
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>
                      {t.copyNext} (#{nextUncopied.srNo})
                    </span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>All Points Copied</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {points.length === 0 ? (
        <div className="app-card rounded-2xl p-8 text-center space-y-2">
          <div
            className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-white font-black text-lg"
            style={{ backgroundColor: lineCfg.hex }}
          >
            {lineCfg.shortLabel}
          </div>
          <h3 className="text-sm font-extrabold">No points logged on {lineCfg.label} yet</h3>
          <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
            Tap <strong>Auto-Fill Inspection</strong> above to generate a realistic IRPWM draft from your Excel register, tap a quick defect chip on the Field Keypad, or dictate by voice.
          </p>
        </div>
      ) : viewMode === 'topic' ? (
        /* Topic-Wise Grouped View ("TMS Box Mode") */
        <div className="space-y-2.5">
          {grouped.map((g, idx) => {
            const chars = g.combinedText.length;
            const pMeta = PRIORITY_META[g.priority];
            return (
              <div
                key={g.topicKey}
                className="app-card rounded-2xl p-3.5 space-y-2 border-2 transition"
                style={{
                  borderColor: g.allCopied ? '#059669' : 'var(--border-color)',
                  backgroundColor: g.allCopied
                    ? theme === 'night'
                      ? '#052e1e'
                      : '#f0fdf4'
                    : 'var(--bg-surface)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-md text-xs font-black text-white bg-violet-700">
                      T{idx + 1} · {g.count} spot{g.count > 1 ? 's' : ''}
                    </span>
                    <span className="text-sm font-extrabold">{g.topicKey}</span>
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                      style={{ backgroundColor: pMeta.hex }}
                    >
                      {g.priority}
                    </span>
                    {g.allCopied && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white flex items-center gap-1">
                        <Check className="w-3 h-3" /> {t.copiedBadge}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10.5px] font-mono-km font-bold px-2 py-0.5 rounded ${
                      chars > 250 ? 'bg-amber-500 text-white' : 'bg-slate-200/80 text-slate-800'
                    }`}
                  >
                    {chars}/250 chars
                  </span>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed font-medium">{g.combinedText}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {g.actionBy} · Due {g.targetDate} · Locations: {g.locations.join(', ')}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onCopyText(g.locations.join(', '), `${g.topicKey} Loc`, g.pointIds)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer hover:opacity-90"
                      style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-color)' }}
                    >
                      {t.copyLoc}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCopyText(g.combinedText, `${g.topicKey} TMS Box`, g.pointIds)}
                      className="px-3 py-1 rounded-lg text-[11px] font-extrabold bg-violet-700 hover:bg-violet-800 text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy TMS Box</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Chronological Km Serialized View */
        <div className="space-y-2.5">
          {points.map((pt) => {
            const pMeta = PRIORITY_META[pt.priority];
            const cleanObs = sanitizeTmsText(pt.observation);
            const chars = cleanObs.length;
            const locDisplay =
              pt.isRange && pt.locationEnd ? `${pt.location} to ${pt.locationEnd}` : pt.location;
            return (
              <div
                key={pt.id}
                id={`point-card-${pt.srNo}`}
                className="app-card rounded-2xl p-3 sm:p-3.5 space-y-2 border-2 transition"
                style={{
                  borderColor: pt.copiedToTms ? '#059669' : 'var(--border-color)',
                  borderLeftWidth: '5px',
                  borderLeftColor: pt.copiedToTms ? '#059669' : pMeta.hex,
                  backgroundColor: pt.copiedToTms
                    ? theme === 'night'
                      ? '#052e1e'
                      : '#f0fdf4'
                    : 'var(--bg-surface)',
                }}
              >
                {/* Top Meta Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className="px-2 py-0.5 rounded-lg text-xs font-black font-mono-km text-white"
                      style={{ backgroundColor: lineCfg.hex }}
                    >
                      #{pt.srNo}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold font-mono-km">
                      {locDisplay}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                      style={{ backgroundColor: pMeta.hex }}
                    >
                      {pt.priority}
                    </span>
                    {pt.isCarriedForward && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-orange-800 border border-orange-300">
                        Carried Forward
                      </span>
                    )}
                    {pt.copiedToTms && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white flex items-center gap-1">
                        <Check className="w-3 h-3" /> {t.copiedBadge}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-mono-km font-bold px-1.5 py-0.5 rounded ${
                        chars > 250
                          ? 'bg-amber-500 text-white'
                          : chars > 200
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-slate-200/80 text-slate-700'
                      }`}
                    >
                      {chars}/250
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleStatus(pt.id)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold cursor-pointer flex items-center gap-1 ${
                        pt.status === 'Complied'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-100 text-amber-900 border border-amber-300'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {pt.status === 'Complied' ? t.complied : t.pending}
                    </button>
                  </div>
                </div>

                {/* Observation Body */}
                <p className="text-xs sm:text-sm leading-snug font-medium">{cleanObs}</p>

                {/* Watermarked Photo Thumbnails */}
                {pt.photos.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {pt.photos.map((ph) => (
                      <img
                        key={ph.id}
                        src={ph.dataUrl}
                        alt={ph.caption}
                        className="h-20 w-auto rounded-lg border-2 border-teal-500 object-cover"
                      />
                    ))}
                  </div>
                )}

                {/* Bottom Action & TMS Copy Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {pt.topicKey} · <strong>{pt.actionBy}</strong> · Due {pt.targetDate}
                  </div>
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onCopyText(formatLocationForTms(pt), `Loc #${pt.srNo}`, [pt.id])}
                      className="px-2 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer hover:opacity-90"
                      style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-color)' }}
                    >
                      {t.copyLoc}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCopyText(formatCompactTmsRemark(pt), `Remark #${pt.srNo}`, [pt.id])}
                      className="px-2 py-1 rounded-lg text-[10.5px] font-bold bg-blue-700 hover:bg-blue-800 text-white cursor-pointer"
                    >
                      {t.copyRemark}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCopyText(formatFullPointForTms(pt), `Full #${pt.srNo}`, [pt.id])}
                      className="px-2 py-1 rounded-lg text-[10.5px] font-extrabold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{t.copyFull}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditPoint(pt)}
                      className="p-1.5 rounded-lg border cursor-pointer hover:bg-blue-50 text-blue-700"
                      style={{ borderColor: 'var(--border-subtle)' }}
                      title="Edit"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePoint(pt.id)}
                      className="p-1.5 rounded-lg border cursor-pointer hover:bg-red-50 text-red-600"
                      style={{ borderColor: 'var(--border-subtle)' }}
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
