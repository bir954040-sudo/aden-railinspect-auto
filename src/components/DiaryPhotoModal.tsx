import {
  Camera,
  CheckSquare,
  FileImage,
  FileScan,
  KeyRound,
  Plus,
  RefreshCw,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ACTION_BY_OPTIONS, LINE_MAP, LINES, PRIORITY_META } from '../data/constants';
import type {
  InspectionHeader,
  InspectionPoint,
  LanguageMode,
  LineKey,
  PointPhoto,
  PriorityLevel,
} from '../types';
import {
  extractDiaryWithGemini,
  extractDiaryWithTesseract,
  parseDiaryTextToPoints,
  preprocessDiaryImage,
  type DiaryDraftPoint,
} from '../utils/diaryOcrEngine';
import { loadPref, savePref } from '../utils/storage';
import { computeTargetDate, extractKmNumeric, sanitizeTmsText } from '../utils/tmsEngine';

interface DiaryPhotoModalProps {
  activeLine: LineKey;
  header: InspectionHeader;
  lang: LanguageMode;
  onImportPoints: (points: InspectionPoint[]) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function DiaryPhotoModal({
  activeLine,
  header,
  lang,
  onImportPoints,
  onClose,
  onNotify,
}: DiaryPhotoModalProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [base64Data, setBase64Data] = useState<string>('');
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [enhanceContrast, setEnhanceContrast] = useState<boolean>(true);
  const [attachDiaryPhoto, setAttachDiaryPhoto] = useState<boolean>(true);

  const [engineMode, setEngineMode] = useState<'gemini' | 'tesseract'>(() => {
    const k = loadPref<string>('gemini_api_key', '');
    return k.trim() ? 'gemini' : 'tesseract';
  });
  const [ocrLang, setOcrLang] = useState<'eng' | 'hin+eng'>('eng');
  const [apiKey, setApiKey] = useState<string>(() => loadPref<string>('gemini_api_key', ''));
  const [showKeyBox, setShowKeyBox] = useState<boolean>(false);

  const [progress, setProgress] = useState<{ msg: string; pct: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [rawText, setRawText] = useState('');
  const [summary, setSummary] = useState('');
  const [draftPoints, setDraftPoints] = useState<DiaryDraftPoint[]>([]);

  // Re-render preview whenever enhanceContrast or sourceFile changes
  useEffect(() => {
    if (!sourceFile) return;
    let cancelled = false;
    preprocessDiaryImage(sourceFile, enhanceContrast)
      .then((res) => {
        if (cancelled) return;
        setPreviewUrl(res.dataUrl);
        setBase64Data(res.base64);
        setMimeType(res.mimeType);
      })
      .catch(() => {
        if (!cancelled) setError('Could not read the selected image file.');
      });
    return () => {
      cancelled = true;
    };
  }, [sourceFile, enhanceContrast]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setError('');
    setSourceFile(f);
    setDraftPoints([]);
    setSummary('');
    e.target.value = '';
  };

  const handleSaveApiKey = (val: string) => {
    setApiKey(val);
    savePref('gemini_api_key', val.trim());
    if (val.trim()) setEngineMode('gemini');
  };

  const handleReadAndDraft = async () => {
    if (!previewUrl) {
      setError(
        lang === 'hi'
          ? 'पहले कैमरा से फोटो खींचें या फाइल अपलोड करें।'
          : 'Please take a photo with the camera or upload a diary image first.'
      );
      return;
    }

    setBusy(true);
    setError('');
    setSummary('');
    try {
      if (engineMode === 'gemini') {
        if (!apiKey.trim()) {
          setShowKeyBox(true);
          throw new Error(
            lang === 'hi'
              ? 'Gemini AI के लिए अपनी API Key डालें, या Built-in OCR चुनें।'
              : 'Enter your Gemini API Key for AI handwriting reading, or switch to Built-in OCR.'
          );
        }
        const res = await extractDiaryWithGemini({
          apiKey: apiKey.trim(),
          base64: base64Data,
          mimeType,
          defaultLine: activeLine,
          baseDate: header.date,
          fromStation: header.fromStation,
          toStation: header.toStation,
          kmFrom: header.kmFrom,
          kmTo: header.kmTo,
          onProgress: (msg, pct) => setProgress({ msg, pct }),
        });
        setRawText(res.rawText);
        setSummary(res.summary || '');
        setDraftPoints(res.points);
        if (res.points.length === 0) {
          setError('No inspection points detected. Check image clarity or edit the transcribed text below.');
        }
      } else {
        const res = await extractDiaryWithTesseract({
          imageDataUrl: previewUrl,
          ocrLang,
          defaultLine: activeLine,
          baseDate: header.date,
          fallbackKm: `Km ${header.kmFrom}/2`,
          onProgress: (msg, pct) => setProgress({ msg, pct }),
        });
        setRawText(res.rawText);
        setDraftPoints(res.points);
        if (!res.rawText.trim()) {
          setError(
            lang === 'hi'
              ? 'हैंडराइटिंग साफ नहीं पढ़ी जा सकी। Scan Enhance चालू करें, Gemini AI इस्तेमाल करें, या नीचे टेक्स्ट टाइप करें।'
              : 'Could not read handwriting clearly. Try toggling Scan Enhance, switching to Gemini AI Vision, or typing/correcting text below.'
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process diary photo.');
    } finally {
      setBusy(false);
    }
  };

  const handleConvertRawText = () => {
    if (!rawText.trim()) {
      setError(
        lang === 'hi' ? 'पहले कच्चा डायरी टेक्स्ट लिखें या स्कैन करें।' : 'Enter or scan diary text first.'
      );
      return;
    }
    setError('');
    const pts = parseDiaryTextToPoints({
      rawText,
      defaultLine: activeLine,
      baseDate: header.date,
      fallbackKm: `Km ${header.kmFrom}/2`,
    });
    setDraftPoints(pts);
    onNotify(`Converted ${pts.length} diary line(s) into official TMS English!`);
  };

  const updateDraft = (id: string, patch: Partial<DiaryDraftPoint>) => {
    setDraftPoints((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removeDraft = (id: string) => {
    setDraftPoints((prev) => prev.filter((p) => p.id !== id));
  };

  const selectedCount = draftPoints.filter((p) => p.selected).length;

  const handleAddSelected = () => {
    const chosen = draftPoints.filter((p) => p.selected && p.observation.trim());
    if (chosen.length === 0) {
      setError('Select at least one drafted point to add.');
      return;
    }

    const diaryPhoto: PointPhoto | null =
      attachDiaryPhoto && previewUrl
        ? {
            id: `diary-ph-${Date.now()}`,
            dataUrl: previewUrl,
            caption: `Scanned Diary Page (${header.date})`,
            timestamp: `${header.date} ${header.time}`,
          }
        : null;

    const nowIso = new Date().toISOString();
    const finalPoints: InspectionPoint[] = chosen.map((d, idx) => ({
      id: `dy-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      line: d.line,
      srNo: idx + 1, // App.tsx renumbers accurately per line
      category: d.category,
      topicKey: d.topicKey,
      location: sanitizeTmsText(d.location || `Km ${header.kmFrom}`),
      locationEnd: d.isRange && d.locationEnd ? sanitizeTmsText(d.locationEnd) : undefined,
      isRange: Boolean(d.isRange && d.locationEnd),
      kmNumeric: extractKmNumeric(d.location),
      observation: sanitizeTmsText(d.observation),
      priority: d.priority,
      targetDate: d.targetDate,
      actionBy: d.actionBy,
      status: 'Pending',
      photos: idx === 0 && diaryPhoto ? [diaryPhoto] : [],
      createdAt: nowIso,
      sourceModule: header.inspectionType,
    }));

    onImportPoints(finalPoints);
    onClose();
  };

  const inputStyle = {
    backgroundColor: 'var(--bg-surface-2)',
    color: 'var(--text-main)',
    borderColor: 'var(--border-color)',
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-3">
      <div
        className="w-full sm:max-w-4xl max-h-[94vh] rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-main)' }}
      >
        {/* Header */}
        <div
          className="px-4 py-3 text-white flex items-center justify-between gap-2"
          style={{ background: 'linear-gradient(135deg, #5b21b6 0%, #6d28d9 55%, #0f2952 100%)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <FileScan className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold truncate">
                {lang === 'hi'
                  ? 'डायरी फोटो → AI इंग्लिश इंस्पेक्शन नोट'
                  : 'Diary Photo → AI English Inspection Note'}
              </h3>
              <p className="text-[11px] text-violet-100 truncate">
                {lang === 'hi'
                  ? 'कैमरा या फाइल से हस्तलिखित डायरी जोड़ें → इंग्लिश TMS नोट तैयार करें'
                  : 'Capture or upload handwritten diary notes → auto-transcribe & draft IRPWM English'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {/* Hidden File Inputs: Camera & File/Gallery */}
          <input
            ref={cameraRef}
            id="diary-camera-input"
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFilePick}
          />
          <input
            ref={fileRef}
            id="diary-file-input"
            type="file"
            accept="image/*,.jpg,.jpeg,.png,.webp,.heic"
            className="hidden"
            onChange={handleFilePick}
          />

          {/* Capture / Upload Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              id="diary-camera-btn"
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="p-3.5 rounded-2xl border-2 border-violet-600 bg-violet-50 hover:bg-violet-100 text-violet-950 transition cursor-pointer flex items-center gap-3 active:scale-[0.99]"
            >
              <div className="w-11 h-11 rounded-xl bg-violet-700 text-white flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5" />
              </div>
              <div className="text-left min-w-0">
                <div className="text-sm font-extrabold">
                  {lang === 'hi' ? 'कैमरा से फोटो खींचें' : 'Take Diary Photo'}
                </div>
                <div className="text-[11px] text-violet-800">
                  {lang === 'hi' ? 'सीधे मोबाइल कैमरा खोलें' : 'Open rear camera directly'}
                </div>
              </div>
            </button>

            <button
              id="diary-upload-btn"
              type="button"
              onClick={() => fileRef.current?.click()}
              className="p-3.5 rounded-2xl border-2 border-blue-600 bg-blue-50 hover:bg-blue-100 text-blue-950 transition cursor-pointer flex items-center gap-3 active:scale-[0.99]"
            >
              <div className="w-11 h-11 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div className="text-left min-w-0">
                <div className="text-sm font-extrabold">
                  {lang === 'hi' ? 'फाइल / गैलरी से अपलोड' : 'Upload Photo / Document'}
                </div>
                <div className="text-[11px] text-blue-800">
                  {lang === 'hi' ? 'JPG, PNG, WebP चुनें' : 'Select JPG, PNG, WebP image'}
                </div>
              </div>
            </button>
          </div>

          {/* Engine Selector + API Key Settings */}
          <div
            className="p-3 rounded-2xl border space-y-2.5"
            style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-color)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-extrabold opacity-75">
                  {lang === 'hi' ? 'इंजन:' : 'Reader Engine:'}
                </span>
                <button
                  id="engine-tesseract-btn"
                  type="button"
                  onClick={() => setEngineMode('tesseract')}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer flex items-center gap-1"
                  style={{
                    backgroundColor: engineMode === 'tesseract' ? '#0f766e' : 'var(--bg-surface)',
                    color: engineMode === 'tesseract' ? '#fff' : 'var(--text-main)',
                    borderColor: engineMode === 'tesseract' ? '#0f766e' : 'var(--border-color)',
                  }}
                >
                  <FileImage className="w-3.5 h-3.5" />
                  <span>Built-in OCR (No Key)</span>
                </button>
                <button
                  id="engine-gemini-btn"
                  type="button"
                  onClick={() => {
                    setEngineMode('gemini');
                    if (!apiKey.trim()) setShowKeyBox(true);
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer flex items-center gap-1"
                  style={{
                    backgroundColor: engineMode === 'gemini' ? '#6d28d9' : 'var(--bg-surface)',
                    color: engineMode === 'gemini' ? '#fff' : 'var(--text-main)',
                    borderColor: engineMode === 'gemini' ? '#6d28d9' : 'var(--border-color)',
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Gemini AI Vision (Best for Handwriting)</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {engineMode === 'tesseract' && (
                  <select
                    value={ocrLang}
                    onChange={(e) => setOcrLang(e.target.value as 'eng' | 'hin+eng')}
                    className="px-2 py-1 rounded-lg border text-[11px] font-bold"
                    style={inputStyle}
                  >
                    <option value="eng">OCR: English</option>
                    <option value="hin+eng">OCR: Hindi + Eng</option>
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => setShowKeyBox((v) => !v)}
                  className="px-2 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer"
                  style={inputStyle}
                >
                  <KeyRound className="w-3 h-3" />
                  <span>{apiKey.trim() ? 'AI Key ✓' : 'AI Key'}</span>
                </button>
              </div>
            </div>

            {showKeyBox && (
              <div className="p-2.5 rounded-xl bg-violet-50 border border-violet-200 text-slate-900 space-y-1.5">
                <div className="text-[11px] font-bold text-violet-900">
                  {lang === 'hi'
                    ? 'अपनी Gemini API Key डालें (केवल आपके फोन में सेव रहेगी, कहीं शेयर नहीं होती):'
                    : 'Paste your Gemini API Key (stored ONLY locally in your device browser):'}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => handleSaveApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-violet-300 bg-white text-xs font-mono-km"
                  />
                  {apiKey && (
                    <button
                      type="button"
                      onClick={() => handleSaveApiKey('')}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-red-100 text-red-700 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-3 flex-wrap">
                <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enhanceContrast}
                    onChange={(e) => setEnhanceContrast(e.target.checked)}
                    className="accent-violet-600"
                  />
                  <span>{lang === 'hi' ? 'हाई-कॉन्ट्रास्ट स्कैन (साफ लिखावट)' : 'Scan Enhance (B&W Contrast)'}</span>
                </label>
                <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={attachDiaryPhoto}
                    onChange={(e) => setAttachDiaryPhoto(e.target.checked)}
                    className="accent-teal-600"
                  />
                  <span>{lang === 'hi' ? 'डायरी फोटो पॉइंट के साथ जोड़ें' : 'Attach Diary Photo as Proof'}</span>
                </label>
              </div>
              <button
                id="diary-read-ai-btn"
                type="button"
                disabled={busy || !previewUrl}
                onClick={handleReadAndDraft}
                className="px-4 py-2 rounded-xl text-xs font-extrabold text-white shadow-md disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                style={{
                  background: 'linear-gradient(135deg, #6d28d9 0%, #1d4ed8 100%)',
                }}
              >
                <Wand2 className={`w-4 h-4 ${busy ? 'animate-spin' : 'text-amber-300'}`} />
                <span>
                  {busy
                    ? lang === 'hi'
                      ? 'पढ़ा जा रहा है…'
                      : 'Reading…'
                    : lang === 'hi'
                      ? 'हैंडराइटिंग पढ़ें व AI नोट बनाएं'
                      : 'Read & Draft English Note'}
                </span>
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          {progress && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>{progress.msg}</span>
                <span className="font-mono-km">{progress.pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${progress.pct}%`,
                    background: 'linear-gradient(90deg, #6d28d9, #1d4ed8, #059669)',
                  }}
                />
              </div>
            </div>
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-300 text-xs font-bold text-red-700">
              {error}
            </div>
          )}

          {/* Image Preview + Raw Text Editor */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div
              className="rounded-2xl border p-2.5 flex flex-col gap-2"
              style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-color)' }}
            >
              <div className="text-[11px] font-extrabold flex items-center justify-between">
                <span>{lang === 'hi' ? 'अपलोड की गई डायरी फोटो' : 'Uploaded Diary Photo'}</span>
                {sourceFile && (
                  <span className="text-[10px] opacity-70 truncate max-w-[170px]">{sourceFile.name}</span>
                )}
              </div>
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Diary scan preview"
                  className="w-full max-h-64 object-contain rounded-xl border bg-white"
                  style={{ borderColor: 'var(--border-subtle)' }}
                />
              ) : (
                <div className="h-44 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5 text-xs opacity-65">
                  <FileImage className="w-8 h-8" />
                  <span>
                    {lang === 'hi' ? 'यहाँ डायरी का फोटो दिखेगा' : 'Your diary photo preview appears here'}
                  </span>
                </div>
              )}
            </div>

            <div
              className="rounded-2xl border p-2.5 flex flex-col gap-2"
              style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-color)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold">
                  {lang === 'hi' ? 'पढ़ा गया टेक्स्ट (संपादित करें)' : 'Extracted / Rough Diary Text'}
                </span>
                <button
                  id="diary-convert-text-btn"
                  type="button"
                  onClick={handleConvertRawText}
                  className="px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold bg-emerald-700 hover:bg-emerald-600 text-white flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{lang === 'hi' ? 'TMS इंग्लिश में बदलें' : 'Convert → TMS English'}</span>
                </button>
              </div>
              <textarea
                id="diary-raw-text"
                rows={8}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={
                  'Scan a photo above, OR paste/type rough diary notes here (1 point per line):\nKm 1498/4-10 blst short DN\nKm 1499/6 LP & 2 ERC missing\nPt BVH/101B packing loose'
                }
                className="w-full flex-1 px-2.5 py-2 rounded-xl border text-xs font-medium leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-main)',
                  borderColor: 'var(--border-color)',
                }}
              />
            </div>
          </div>

          {summary && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-950 font-semibold">
              <strong>AI Summary:</strong> {summary}
            </div>
          )}

          {/* Structured AI Drafted Inspection Points */}
          {draftPoints.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold">
                  {lang === 'hi'
                    ? `तैयार आधिकारिक इंग्लिश पॉइंट्स (${selectedCount}/${draftPoints.length} चयनित)`
                    : `Drafted Official English Points (${selectedCount}/${draftPoints.length} selected)`}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const allSelected = draftPoints.every((p) => p.selected);
                    setDraftPoints((prev) => prev.map((p) => ({ ...p, selected: !allSelected })));
                  }}
                  className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                >
                  {draftPoints.every((p) => p.selected) ? 'Deselect All' : 'Select All'}
                </button>
              </div>

              <div className="space-y-2">
                {draftPoints.map((pt, idx) => {
                  const lnCfg = LINE_MAP[pt.line];
                  const chars = sanitizeTmsText(pt.observation).length;
                  return (
                    <div
                      key={pt.id}
                      className="rounded-xl border-2 p-2.5 space-y-2"
                      style={{
                        borderColor: pt.selected ? lnCfg.hex : 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface-2)',
                        opacity: pt.selected ? 1 : 0.6,
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => updateDraft(pt.id, { selected: !pt.selected })}
                            className="cursor-pointer text-blue-700"
                          >
                            {pt.selected ? (
                              <CheckSquare className="w-4 h-4" />
                            ) : (
                              <Square className="w-4 h-4 opacity-50" />
                            )}
                          </button>
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-black text-white"
                            style={{ backgroundColor: lnCfg.hex }}
                          >
                            #{idx + 1}
                          </span>
                          <select
                            value={pt.line}
                            onChange={(e) => updateDraft(pt.id, { line: e.target.value as LineKey })}
                            className="px-1.5 py-0.5 rounded border text-[10.5px] font-extrabold"
                            style={inputStyle}
                          >
                            {LINES.map((ln) => (
                              <option key={ln.key} value={ln.key}>
                                {ln.shortLabel}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={pt.location}
                            onChange={(e) => updateDraft(pt.id, { location: e.target.value })}
                            className="w-36 px-2 py-0.5 rounded border text-[11px] font-mono-km font-bold"
                            style={inputStyle}
                          />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-mono-km font-bold px-1.5 py-0.5 rounded ${
                              chars > 250 ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-800'
                            }`}
                          >
                            {chars}/250
                          </span>
                          <select
                            value={pt.priority}
                            onChange={(e) => {
                              const p = e.target.value as PriorityLevel;
                              updateDraft(pt.id, {
                                priority: p,
                                targetDate: computeTargetDate(header.date, p),
                              });
                            }}
                            className="px-1.5 py-0.5 rounded text-[10.5px] font-extrabold text-white"
                            style={{ backgroundColor: PRIORITY_META[pt.priority].hex }}
                          >
                            <option value="Safety">Safety</option>
                            <option value="Urgent">Urgent</option>
                            <option value="Normal">Normal</option>
                          </select>
                          <select
                            value={pt.actionBy}
                            onChange={(e) => updateDraft(pt.id, { actionBy: e.target.value })}
                            className="px-1.5 py-0.5 rounded border text-[10.5px] font-bold max-w-[125px]"
                            style={inputStyle}
                          >
                            {ACTION_BY_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => removeDraft(pt.id)}
                            className="p-1 rounded text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        value={pt.observation}
                        onChange={(e) => updateDraft(pt.id, { observation: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border text-xs font-medium leading-snug"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-main)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div
          className="px-4 py-3 border-t flex flex-wrap items-center justify-between gap-2"
          style={{ backgroundColor: 'var(--bg-surface-2)', borderColor: 'var(--border-color)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer"
            style={inputStyle}
          >
            {lang === 'hi' ? 'बंद करें' : 'Close'}
          </button>

          <button
            id="diary-import-btn"
            type="button"
            disabled={selectedCount === 0}
            onClick={handleAddSelected}
            className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold text-white bg-emerald-700 hover:bg-emerald-600 disabled:opacity-45 cursor-pointer flex items-center gap-1.5 shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>
              {lang === 'hi'
                ? `${selectedCount} पॉइंट्स नोट में जोड़ें`
                : `Add ${selectedCount} Point(s) to Inspection Note`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
