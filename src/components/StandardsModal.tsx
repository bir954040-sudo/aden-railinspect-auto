import { BookOpen, Building2, CheckSquare, Plus, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import {
  FOOTPLATE_CAB_CHECKLIST,
  IRPWM_TOLERANCES,
  ROB_FOB_CORRIDOR,
} from '../data/irpwmStandards';
import type { LanguageMode } from '../types';

interface StandardsModalProps {
  lang: LanguageMode;
  onSelectLocation: (loc: string) => void;
  onInjectChecklist: (summaryText: string, topic: string) => void;
  onClose: () => void;
}

export function StandardsModal({
  lang,
  onSelectLocation,
  onInjectChecklist,
  onClose,
}: StandardsModalProps) {
  const [tab, setTab] = useState<'tolerances' | 'footplate' | 'robfob'>('tolerances');
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(FOOTPLATE_CAB_CHECKLIST.map((c) => [c.id, true]))
  );

  const handleInject = () => {
    const failed = FOOTPLATE_CAB_CHECKLIST.filter((c) => !checked[c.id]);
    const passedCnt = FOOTPLATE_CAB_CHECKLIST.length - failed.length;
    const text =
      failed.length === 0
        ? `Footplate cab, crew & station safety check completed (${passedCnt}/${FOOTPLATE_CAB_CHECKLIST.length} items OK: tricolor torch, 10 detonators, 4 fire extinguishers, retro wooden wedges, SPM, brake feel test, signal/T-409 call-out, SM/panel/relay room verified).`
        : `Footplate cab/crew/station check (${passedCnt}/${FOOTPLATE_CAB_CHECKLIST.length} OK). Deficiencies noted: ${failed.map((f) => f.label).join('; ')}.`;
    onInjectChecklist(text.slice(0, 250), 'Footplate Safety Check');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="w-full sm:max-w-3xl max-h-[90vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-main)' }}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#0f2952] text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold truncate">
                {lang === 'hi'
                  ? 'IRPWM-2024 मानक, फुटप्लेट चेकलिस्ट व JNC–PWL ROB/FOB'
                  : 'IRPWM-2024 Standards, Footplate Checklist & JNC–PWL Assets'}
              </h3>
              <p className="text-[11px] text-blue-100 truncate">
                Extracted from official ADEN/TKD Push Trolley, Footplate, Night FP & Rear Window PDFs
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div
          className="px-3 py-2 flex gap-1.5 border-b overflow-x-auto no-scrollbar"
          style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
        >
          {(
            [
              { id: 'tolerances', label: lang === 'hi' ? 'IRPWM टॉलरेंस' : 'IRPWM Tolerances (12)', icon: ShieldCheck, color: '#1d4ed8' },
              { id: 'footplate', label: lang === 'hi' ? 'फुटप्लेट चेकलिस्ट' : 'Footplate & Station Check', icon: CheckSquare, color: '#b91c1c' },
              { id: 'robfob', label: lang === 'hi' ? 'ROB / FOB सूची' : 'JNC–PWL ROB / FOB (14)', icon: Building2, color: '#0f766e' },
            ] as const
          ).map(({ id, label, icon: Icon, color }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="px-3 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap flex items-center gap-1.5 cursor-pointer border"
              style={{
                backgroundColor: tab === id ? color : 'var(--bg-surface)',
                color: tab === id ? '#fff' : 'var(--text-main)',
                borderColor: tab === id ? color : 'var(--border-color)',
              }}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
          {tab === 'tolerances' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {IRPWM_TOLERANCES.map((item) => (
                <div
                  key={item.parameter}
                  className="p-2.5 rounded-xl border space-y-1"
                  style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-extrabold leading-tight">{item.parameter}</span>
                    <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-900 text-[9.5px] font-bold shrink-0">
                      {item.irpwmRef}
                    </span>
                  </div>
                  <div className="text-xs font-mono-km font-black text-emerald-700">
                    {item.standard}
                  </div>
                  <div className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    {item.checkNote}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'footplate' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {FOOTPLATE_CAB_CHECKLIST.map((item) => {
                  const isOk = Boolean(checked[item.id]);
                  return (
                    <label
                      key={item.id}
                      className="flex items-start gap-2 p-2 rounded-xl border text-xs font-semibold cursor-pointer select-none"
                      style={{
                        backgroundColor: isOk ? '#ecfdf5' : '#fef2f2',
                        borderColor: isOk ? '#059669' : '#dc2626',
                        color: isOk ? '#065f46' : '#991b1b',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isOk}
                        onChange={(e) => setChecked((prev) => ({ ...prev, [item.id]: e.target.checked }))}
                        className="mt-0.5 accent-emerald-600"
                      />
                      <div className="min-w-0">
                        <div className="leading-snug">{item.label}</div>
                        <div className="text-[9.5px] opacity-75">{item.cat}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleInject}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-red-700 hover:bg-red-600 text-white flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Inject Footplate Checklist Summary to Note</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'robfob' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ROB_FOB_CORRIDOR.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectLocation(`${item.id} ${item.name} (Km ${item.km})`);
                    onClose();
                  }}
                  className="text-left p-2.5 rounded-xl border hover:border-teal-600 transition cursor-pointer flex items-start justify-between gap-2"
                  style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="px-1.5 py-0.5 rounded text-[9.5px] font-black text-white"
                        style={{ backgroundColor: item.type === 'ROB' ? '#0f766e' : '#4338ca' }}
                      >
                        {item.id}
                      </span>
                      <span className="text-xs font-extrabold truncate">{item.name}</span>
                    </div>
                    <div className="text-[10.5px] font-mono-km mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      Km {item.km} · {item.section}
                    </div>
                  </div>
                  <Plus className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
