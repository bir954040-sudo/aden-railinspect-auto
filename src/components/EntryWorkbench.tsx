import {
  Camera,
  CheckSquare,
  ClipboardPlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  ACTION_BY_OPTIONS,
  CATEGORY_COLORS,
  FIELD_KEYPAD_CHIPS,
  LINE_MAP,
  LINES,
  PRIORITY_META,
} from '../data/constants';
import { UI_TEXT } from '../data/i18n';
import { TEMPLATE_BY_ID, TMS_CATEGORY_NAMES, TMS_DEFICIENCIES } from '../data/tmsDeficiencies';
import type {
  DeficiencyTemplate,
  GangCheckState,
  InspectionPoint,
  LanguageMode,
  LineKey,
  PointPhoto,
  PriorityLevel,
  ThemeMode,
} from '../types';
import {
  computeTargetDate,
  extractKmNumeric,
  fillTemplatePlaceholders,
  sanitizeTmsText,
  stepLocationMast,
  suggestActionBy,
} from '../utils/tmsEngine';
import { stampWatermarkedPhoto } from '../utils/photoWatermark';

interface EntryWorkbenchProps {
  activeLine: LineKey;
  targetLine: LineKey;
  onTargetLineChange: (lk: LineKey) => void;
  location: string;
  onLocationChange: (val: string) => void;
  locationEnd: string;
  onLocationEndChange: (val: string) => void;
  isRange: boolean;
  onIsRangeChange: (val: boolean) => void;
  observation: string;
  onObservationChange: (val: string) => void;
  topicKey: string;
  onTopicKeyChange: (val: string) => void;
  category: string;
  onCategoryChange: (val: string) => void;
  priority: PriorityLevel;
  onPriorityChange: (p: PriorityLevel) => void;
  targetDate: string;
  onTargetDateChange: (val: string) => void;
  actionBy: string;
  onActionByChange: (val: string) => void;
  photos: PointPhoto[];
  onPhotosChange: (ph: PointPhoto[]) => void;
  editingPoint: InspectionPoint | null;
  onCancelEdit: () => void;
  onSubmitPoint: () => void;
  onQuickKeypadTap: (tpl: DeficiencyTemplate) => void;
  onInjectGangCheck: (gang: GangCheckState) => void;
  baseDate: string;
  baseTime: string;
  lang: LanguageMode;
  theme: ThemeMode;
  showGangStrip: boolean;
  pendingAssetCode?: string;
  pendingAssetType?: string;
  stationHint: string;
}

export function EntryWorkbench({
  activeLine,
  targetLine,
  onTargetLineChange,
  location,
  onLocationChange,
  locationEnd,
  onLocationEndChange,
  isRange,
  onIsRangeChange,
  observation,
  onObservationChange,
  topicKey,
  onTopicKeyChange,
  category,
  onCategoryChange,
  priority,
  onPriorityChange,
  targetDate,
  onTargetDateChange,
  actionBy,
  onActionByChange,
  photos,
  onPhotosChange,
  editingPoint,
  onCancelEdit,
  onSubmitPoint,
  onQuickKeypadTap,
  onInjectGangCheck,
  baseDate,
  baseTime,
  lang,
  theme,
  showGangStrip,
  pendingAssetCode,
  pendingAssetType,
  stationHint,
}: EntryWorkbenchProps) {
  const t = UI_TEXT[lang];
  const fileRef = useRef<HTMLInputElement>(null);
  const [stampingPhoto, setStampingPhoto] = useState(false);
  const [showTplModal, setShowTplModal] = useState(false);
  const [tplTab, setTplTab] = useState<'core120' | 'bank500'>('core120');
  const [tplSearch, setTplSearch] = useState('');
  const [tplCat, setTplCat] = useState<number>(0);
  const [bankCat, setBankCat] = useState<string>('ALL');
  const [bank500, setBank500] = useState<
    { id: number; category: string; text: string; priority: PriorityLevel; actionBy: string }[]
  >([]);
  const [bankLoaded, setBankLoaded] = useState(false);

  const openTemplatesModal = () => {
    setShowTplModal(true);
    if (!bankLoaded) {
      fetch('./tms-500-notes.json')
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setBank500(data);
            setBankLoaded(true);
          }
        })
        .catch(() => {});
    }
  };

  const [gang, setGang] = useState<GangCheckState>({
    gangNo: '14',
    km: location || 'Km 1498/4',
    attendanceVerified: true,
    musterSigned: true,
    gangChartChecked: true,
    keymanBookChecked: true,
    toolsDetonatorsOk: true,
  });

  const targetCfg = LINE_MAP[targetLine];
  const charCount = sanitizeTmsText(observation).length;

  const filteredTemplates = useMemo(() => {
    const q = tplSearch.trim().toLowerCase();
    return TMS_DEFICIENCIES.filter((tpl) => (tplCat === 0 ? true : tpl.categoryId === tplCat)).filter(
      (tpl) =>
        q
          ? tpl.text.toLowerCase().includes(q) ||
            tpl.topicKey.toLowerCase().includes(q) ||
            tpl.hintHi.toLowerCase().includes(q) ||
            String(tpl.id) === q
          : true
    );
  }, [tplSearch, tplCat]);

  const bankCategories = useMemo(
    () => Array.from(new Set(bank500.map((x) => x.category))),
    [bank500]
  );

  const filteredBank500 = useMemo(() => {
    const q = tplSearch.trim().toLowerCase();
    return bank500
      .filter((x) => (bankCat === 'ALL' ? true : x.category === bankCat))
      .filter((x) =>
        q ? x.text.toLowerCase().includes(q) || x.category.toLowerCase().includes(q) || String(x.id) === q : true
      )
      .slice(0, 120);
  }, [bank500, bankCat, tplSearch]);

  const inputStyle = {
    backgroundColor: 'var(--bg-surface-2)',
    color: 'var(--text-main)',
    borderColor: 'var(--border-color)',
  };

  const applyTemplateToForm = (tpl: DeficiencyTemplate) => {
    const locClean = (location || '1498/4').replace(/^Km\s*/i, '');
    const filled = fillTemplatePlaceholders(tpl.text, {
      km: locClean,
      kmEnd: isRange && locationEnd ? locationEnd.replace(/^Km\s*/i, '') : undefined,
      pointNo: pendingAssetType === 'PXING' ? pendingAssetCode : locClean,
      curveNo: pendingAssetType === 'CURVE' ? pendingAssetCode : locClean,
      bridgeNo: pendingAssetType === 'BRIDGE' ? pendingAssetCode : locClean,
      sejNo: pendingAssetType === 'SEJ' ? pendingAssetCode : locClean,
      lwrNo: pendingAssetType === 'LWR' ? pendingAssetCode : locClean,
      lcNo: pendingAssetType === 'LC' ? pendingAssetCode : locClean,
      mast: pendingAssetType === 'OHE_MAST' ? pendingAssetCode : locClean,
      no: pendingAssetCode || locClean,
      station: stationHint,
    });
    onObservationChange(filled);
    onTopicKeyChange(tpl.topicKey);
    onCategoryChange(tpl.category);
    onPriorityChange(tpl.defaultPriority);
    onTargetDateChange(computeTargetDate(baseDate, tpl.defaultPriority));
    onActionByChange(suggestActionBy(extractKmNumeric(location), tpl.defaultActionBy));
    setShowTplModal(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setStampingPhoto(true);
    try {
      const added: PointPhoto[] = [];
      for (const f of files) {
        const stamped = await stampWatermarkedPhoto(f, {
          line: targetLine,
          location: location || 'Section',
          title: observation || topicKey || 'Track Inspection Defect',
          date: baseDate,
          time: baseTime,
        });
        added.push(stamped);
      }
      onPhotosChange([...photos, ...added]);
    } catch {
      // ignore invalid image
    } finally {
      setStampingPhoto(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleStep = (delta: number) => {
    const next = stepLocationMast(location || 'Km 1498/0', delta);
    onLocationChange(next);
  };

  return (
    <div className="space-y-3">
      {/* Main Entry Card */}
      <div
        className="app-card rounded-2xl overflow-hidden border-t-4"
        style={{ borderTopColor: targetCfg.hex }}
      >
        <div className="p-3 sm:p-4 space-y-3">
          {/* Header Row + Save-To Adjacent Line Quick Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <ClipboardPlus className="w-4 h-4" style={{ color: targetCfg.hex }} />
              <h2 className="text-sm font-extrabold">
                {editingPoint ? `${t.editPoint} #${editingPoint.srNo}` : t.addPoint}
              </h2>
              {category && (
                <span
                  className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border"
                  style={{
                    backgroundColor: 'var(--bg-surface-2)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {category}
                </span>
              )}
              {editingPoint && (
                <button
                  type="button"
                  onClick={onCancelEdit}
                  className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-200 text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            {/* Adjacent Line Quick Selector */}
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-[10.5px] font-bold uppercase opacity-70 mr-0.5">
                {t.saveTo}:
              </span>
              {LINES.map((ln) => {
                const isTarget = targetLine === ln.key;
                const isCurrent = ln.key === activeLine;
                return (
                  <button
                    key={ln.key}
                    id={`save-to-${ln.key}`}
                    type="button"
                    onClick={() => onTargetLineChange(ln.key)}
                    className="px-2 py-1 rounded-lg text-[10.5px] font-extrabold cursor-pointer transition border"
                    style={{
                      backgroundColor: isTarget ? ln.hex : 'var(--bg-surface-2)',
                      color: isTarget ? '#fff' : 'var(--text-main)',
                      borderColor: isTarget ? ln.darkHex : 'var(--border-subtle)',
                    }}
                  >
                    {ln.shortLabel}
                    {isCurrent ? ' •' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Location + OHE Mast Stepper + Range Clubbing */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                {t.location}
              </label>
              <button
                id="range-club-toggle"
                type="button"
                onClick={() => onIsRangeChange(!isRange)}
                className="text-[10.5px] font-bold px-2 py-0.5 rounded-md border cursor-pointer transition"
                style={{
                  backgroundColor: isRange ? '#0f766e' : 'var(--bg-surface-2)',
                  color: isRange ? '#fff' : 'var(--text-main)',
                  borderColor: isRange ? '#0f766e' : 'var(--border-color)',
                }}
              >
                {t.rangeClub}: {isRange ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 flex gap-1.5">
                <input
                  id="entry-location"
                  type="text"
                  value={location}
                  onChange={(e) => onLocationChange(e.target.value)}
                  placeholder="Km 1498/4 or Point No. PWL/156B"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border text-sm font-mono-km font-bold"
                  style={inputStyle}
                />
                {isRange && (
                  <input
                    id="entry-location-end"
                    type="text"
                    value={locationEnd}
                    onChange={(e) => onLocationEndChange(e.target.value)}
                    placeholder="To 1498/14"
                    className="w-32 sm:w-36 px-2.5 py-2 rounded-xl border text-sm font-mono-km font-bold"
                    style={inputStyle}
                  />
                )}
              </div>

              {/* Quick Thumb Stepper Buttons */}
              <div className="flex items-center gap-1 shrink-0">
                {[-2, -1, 1, 2].map((delta) => (
                  <button
                    key={delta}
                    id={`mast-step-${delta > 0 ? 'plus' : 'minus'}${Math.abs(delta)}`}
                    type="button"
                    onClick={() => handleStep(delta)}
                    className="flex-1 sm:flex-none px-2.5 py-2 rounded-xl text-xs font-extrabold font-mono-km border cursor-pointer active:scale-95 transition"
                    style={{
                      backgroundColor:
                        delta > 0
                          ? theme === 'night'
                            ? '#172554'
                            : '#eff6ff'
                          : theme === 'night'
                            ? '#1e293b'
                            : '#f1f5f9',
                      color: delta > 0 ? (theme === 'night' ? '#93c5fd' : '#1d4ed8') : 'var(--text-main)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Observation Textarea + Live 250-char Counter */}
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                {t.observation}
              </label>
              <div className="flex items-center gap-2">
                <button
                  id="open-120-templates-btn"
                  type="button"
                  onClick={openTemplatesModal}
                  className="px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold bg-violet-700 hover:bg-violet-800 text-white flex items-center gap-1 cursor-pointer"
                >
                  <Search className="w-3 h-3" />
                  <span>{lang === 'hi' ? '620 TMS नोट्स' : '620 TMS Notes'}</span>
                </button>
                <span
                  className={`text-[10.5px] font-mono-km font-bold px-2 py-0.5 rounded-md ${
                    charCount > 250
                      ? 'bg-amber-500 text-white'
                      : charCount > 200
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-200/80 text-slate-700'
                  }`}
                >
                  {charCount}/250 chars
                </span>
              </div>
            </div>
            <textarea
              id="entry-observation"
              rows={2}
              value={observation}
              onChange={(e) => onObservationChange(e.target.value)}
              placeholder="Tap a Field Keypad defect below, speak via Mic, or pick from 120 official TMS templates..."
              className="w-full px-3 py-2 rounded-xl border text-sm font-medium leading-snug resize-y"
              style={inputStyle}
            />
            {charCount > 250 && (
              <div className="text-[10.5px] font-bold text-amber-600">
                Warning: Exceeds 250 characters — TMS input boxes may truncate this text.
              </div>
            )}
          </div>

          {/* Priority, Target Date, Action By */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="space-y-1">
              <span className="text-[10.5px] font-bold" style={{ color: 'var(--text-muted)' }}>
                {t.priority}
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(['Safety', 'Urgent', 'Normal'] as PriorityLevel[]).map((p) => {
                  const meta = PRIORITY_META[p];
                  const active = priority === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        onPriorityChange(p);
                        onTargetDateChange(computeTargetDate(baseDate, p));
                      }}
                      className="py-1.5 px-1 rounded-lg text-[11px] font-extrabold border cursor-pointer transition"
                      style={{
                        backgroundColor: active ? meta.hex : 'var(--bg-surface-2)',
                        color: active ? '#fff' : 'var(--text-main)',
                        borderColor: active ? meta.hex : 'var(--border-color)',
                      }}
                    >
                      {lang === 'hi' ? (p === 'Safety' ? 'सुरक्षा' : p === 'Urgent' ? 'तत्काल' : 'सामान्य') : p}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="space-y-1 block">
              <span className="text-[10.5px] font-bold" style={{ color: 'var(--text-muted)' }}>
                {t.targetDate}
              </span>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => onTargetDateChange(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold font-mono-km"
                style={inputStyle}
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-[10.5px] font-bold" style={{ color: 'var(--text-muted)' }}>
                {t.actionBy}
              </span>
              <select
                value={actionBy}
                onChange={(e) => onActionByChange(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold"
                style={inputStyle}
              >
                {ACTION_BY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Photo Attach + Submit Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2 flex-wrap">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                className="hidden"
                onChange={handlePhotoUpload}
              />
              <button
                type="button"
                disabled={stampingPhoto}
                onClick={() => fileRef.current?.click()}
                className="px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer hover:opacity-90"
                style={{
                  backgroundColor: 'var(--bg-surface-2)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-main)',
                }}
              >
                <Camera className="w-4 h-4 text-teal-600" />
                <span>{stampingPhoto ? 'Watermarking…' : t.attachPhoto}</span>
                {photos.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-teal-600 text-white">
                    {photos.length}
                  </span>
                )}
              </button>

              {photos.map((ph) => (
                <div key={ph.id} className="relative group">
                  <img
                    src={ph.dataUrl}
                    alt={ph.caption}
                    className="w-10 h-10 object-cover rounded-lg border-2 border-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => onPhotosChange(photos.filter((x) => x.id !== ph.id))}
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center cursor-pointer"
                    title="Remove photo"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>

            <button
              id="submit-point-btn"
              type="button"
              onClick={onSubmitPoint}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-extrabold text-white shadow-md hover:brightness-110 active:scale-95 transition cursor-pointer flex items-center justify-center gap-1.5"
              style={{ backgroundColor: targetCfg.hex }}
            >
              <Plus className="w-4 h-4" />
              <span>
                {editingPoint ? t.editPoint : `${t.addPoint} → ${targetCfg.shortLabel}`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* One-Tap Color-Coded Field Keypad */}
      <div className="app-card rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{t.fieldKeypad}</span>
          </div>
          <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
            1 tap = Instant point at {location || 'Km 1498/4'}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-1.5">
          {FIELD_KEYPAD_CHIPS.map((chip) => (
            <button
              key={chip.id}
              id={`keypad-${chip.id}`}
              type="button"
              onClick={() => {
                const tpl = TEMPLATE_BY_ID[chip.templateId];
                if (tpl) onQuickKeypadTap(tpl);
              }}
              className={`px-2.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold text-white text-left shadow-sm active:scale-95 transition cursor-pointer flex items-center justify-between gap-1 ${chip.bgClass}`}
            >
              <span className="leading-tight">{lang === 'hi' ? chip.labelHi : chip.label}</span>
              <Plus className="w-3.5 h-3.5 shrink-0 opacity-85" />
            </button>
          ))}
        </div>
      </div>

      {/* Push Trolley Special: One-Tap Gang & Register Check Strip */}
      {showGangStrip && (
        <div
          className="app-card rounded-2xl p-3 space-y-2.5 border-l-4"
          style={{ borderLeftColor: '#0f2952' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold">
              <CheckSquare className="w-4 h-4 text-blue-700" />
              <span>{t.gangStrip}</span>
            </div>
            <button
              id="inject-gang-btn"
              type="button"
              onClick={() => onInjectGangCheck({ ...gang, km: location || gang.km })}
              className="px-3 py-1.5 rounded-lg text-[11px] font-extrabold bg-blue-900 hover:bg-blue-800 text-white cursor-pointer"
            >
              + {t.injectGang}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs font-bold">
              <span style={{ color: 'var(--text-muted)' }}>Gang No.</span>
              <input
                type="text"
                value={gang.gangNo}
                onChange={(e) => setGang((g) => ({ ...g, gangNo: e.target.value }))}
                className="w-16 px-2 py-1 rounded-lg border text-xs font-mono-km font-bold"
                style={inputStyle}
              />
            </label>
            {(
              [
                ['attendanceVerified', 'Attendance Verified'],
                ['musterSigned', 'Muster Signed'],
                ['gangChartChecked', 'Gang Chart/Diary'],
                ['keymanBookChecked', 'Keyman Book'],
                ['toolsDetonatorsOk', 'Tools & Detonators OK'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer select-none"
                style={{
                  backgroundColor: gang[key] ? '#ecfdf5' : 'var(--bg-surface-2)',
                  borderColor: gang[key] ? '#059669' : 'var(--border-color)',
                  color: gang[key] ? '#065f46' : 'var(--text-main)',
                }}
              >
                <input
                  type="checkbox"
                  checked={gang[key]}
                  onChange={(e) => setGang((g) => ({ ...g, [key]: e.target.checked }))}
                  className="accent-emerald-600"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 620 Official TMS Templates Modal (120 Core + 500 PDF Bank) */}
      {showTplModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="w-full sm:max-w-3xl max-h-[88vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-main)' }}
          >
            <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--border-color)' }}>
              <div>
                <h3 className="text-sm font-extrabold">620 Official TMS-Ready Notes (120 Core + 500 CRIS TMS Bank)</h3>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Tap any note to auto-fill placeholders with {location || 'selected location'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTplModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-200/40 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 border-b space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
              {/* Core 120 vs 500 PDF Bank Switch */}
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setTplTab('core120')}
                  className="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer border"
                  style={{
                    backgroundColor: tplTab === 'core120' ? '#0f2952' : 'var(--bg-surface-2)',
                    color: tplTab === 'core120' ? '#fff' : 'var(--text-main)',
                    borderColor: tplTab === 'core120' ? '#0f2952' : 'var(--border-subtle)',
                  }}
                >
                  120 Core Templates (EN+HI)
                </button>
                <button
                  type="button"
                  onClick={() => setTplTab('bank500')}
                  className="px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer border"
                  style={{
                    backgroundColor: tplTab === 'bank500' ? '#6d28d9' : 'var(--bg-surface-2)',
                    color: tplTab === 'bank500' ? '#fff' : 'var(--text-main)',
                    borderColor: tplTab === 'bank500' ? '#6d28d9' : 'var(--border-subtle)',
                  }}
                >
                  500 TMS Bank (PDF) {bank500.length > 0 ? `· ${bank500.length}` : ''}
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  autoFocus
                  value={tplSearch}
                  onChange={(e) => setTplSearch(e.target.value)}
                  placeholder={tplTab === 'core120' ? 'Search #1–120, keyword, or Hindi hint...' : 'Search 500 CRIS TMS notes & closure remarks...'}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border text-xs font-semibold"
                  style={inputStyle}
                />
              </div>

              {tplTab === 'core120' ? (
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => setTplCat(0)}
                    className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap cursor-pointer border"
                    style={{
                      backgroundColor: tplCat === 0 ? '#0f2952' : 'var(--bg-surface-2)',
                      color: tplCat === 0 ? '#fff' : 'var(--text-main)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    All (120)
                  </button>
                  {Object.entries(TMS_CATEGORY_NAMES).map(([cid, cname]) => {
                    const id = Number(cid);
                    const cMeta = CATEGORY_COLORS[id];
                    const active = tplCat === id;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => setTplCat(id)}
                        className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap cursor-pointer border"
                        style={{
                          backgroundColor: active ? cMeta.hex : 'var(--bg-surface-2)',
                          color: active ? '#fff' : 'var(--text-main)',
                          borderColor: active ? cMeta.hex : 'var(--border-subtle)',
                        }}
                      >
                        {id}. {cname.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => setBankCat('ALL')}
                    className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap cursor-pointer border"
                    style={{
                      backgroundColor: bankCat === 'ALL' ? '#6d28d9' : 'var(--bg-surface-2)',
                      color: bankCat === 'ALL' ? '#fff' : 'var(--text-main)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    All ({bank500.length})
                  </button>
                  {bankCategories.map((cname) => (
                    <button
                      key={cname}
                      type="button"
                      onClick={() => setBankCat(cname)}
                      className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap cursor-pointer border"
                      style={{
                        backgroundColor: bankCat === cname ? '#6d28d9' : 'var(--bg-surface-2)',
                        color: bankCat === cname ? '#fff' : 'var(--text-main)',
                        borderColor: bankCat === cname ? '#6d28d9' : 'var(--border-subtle)',
                      }}
                    >
                      {cname}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {tplTab === 'core120'
                ? filteredTemplates.map((tpl) => {
                    const cMeta = CATEGORY_COLORS[tpl.categoryId];
                    const pMeta = PRIORITY_META[tpl.defaultPriority];
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplateToForm(tpl)}
                        className="w-full text-left p-2.5 rounded-xl border hover:border-blue-500 transition cursor-pointer flex flex-col gap-1"
                        style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="px-1.5 py-0.5 rounded text-[9.5px] font-black text-white"
                              style={{ backgroundColor: cMeta.hex }}
                            >
                              #{tpl.id}
                            </span>
                            <span className="text-xs font-extrabold">{tpl.topicKey}</span>
                            <span className="text-[10.5px] opacity-70">· {tpl.hintHi}</span>
                          </div>
                          <span
                            className="px-1.5 py-0.5 rounded text-[9.5px] font-bold text-white"
                            style={{ backgroundColor: pMeta.hex }}
                          >
                            {tpl.defaultPriority}
                          </span>
                        </div>
                        <p className="text-xs leading-snug" style={{ color: 'var(--text-muted)' }}>
                          {tpl.text}
                        </p>
                      </button>
                    );
                  })
                : filteredBank500.map((item) => {
                    const pMeta = PRIORITY_META[item.priority];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          const locClean = (location || '1498/4').replace(/^Km\s*/i, '');
                          const filled = sanitizeTmsText(
                            fillTemplatePlaceholders(item.text, { km: locClean, station: stationHint })
                              .replace(/\[X\]/g, pendingAssetCode || locClean)
                              .replace(/\[XX\]/g, pendingAssetCode || locClean)
                              .replace(/\[Y\]/g, '16')
                          );
                          onObservationChange(filled);
                          onTopicKeyChange(item.category.split(',')[0]);
                          onCategoryChange(item.category);
                          onPriorityChange(item.priority);
                          onTargetDateChange(computeTargetDate(baseDate, item.priority));
                          onActionByChange(suggestActionBy(extractKmNumeric(location), item.actionBy));
                          setShowTplModal(false);
                        }}
                        className="w-full text-left p-2.5 rounded-xl border hover:border-violet-500 transition cursor-pointer flex flex-col gap-1"
                        style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-subtle)' }}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded text-[9.5px] font-black text-white bg-violet-700">
                              TMS #{String(item.id).padStart(3, '0')}
                            </span>
                            <span className="text-[11px] font-extrabold">{item.category}</span>
                          </div>
                          <span
                            className="px-1.5 py-0.5 rounded text-[9.5px] font-bold text-white"
                            style={{ backgroundColor: pMeta.hex }}
                          >
                            {item.priority}
                          </span>
                        </div>
                        <p className="text-xs leading-snug" style={{ color: 'var(--text-muted)' }}>
                          {item.text}
                        </p>
                      </button>
                    );
                  })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
