import { CheckCircle2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AssetPanel } from './components/AssetPanel';
import { DiaryPhotoModal } from './components/DiaryPhotoModal';
import { EntryWorkbench } from './components/EntryWorkbench';
import { ExcelModal } from './components/ExcelModal';
import { HeaderBar } from './components/HeaderBar';
import { HistoryModal } from './components/HistoryModal';
import { LineTabs } from './components/LineTabs';
import { PointsList } from './components/PointsList';
import { PreviewExportModal } from './components/PreviewExportModal';
import { SetupDrawer } from './components/SetupDrawer';
import { StandardsModal } from './components/StandardsModal';
import { VoiceFab } from './components/VoiceFab';
import { LINE_MAP, MODULE_MAP } from './data/constants';
import { TEMPLATE_BY_ID } from './data/tmsDeficiencies';
import type {
  AssetDatabase,
  AssetRecord,
  DeficiencyTemplate,
  GangCheckState,
  InspectionHeader,
  InspectionPoint,
  LanguageMode,
  LineKey,
  PointPhoto,
  PriorityLevel,
  SavedReport,
  ThemeMode,
} from './types';
import { generateAutoFillPoints } from './utils/autoFill';
import {
  deleteReportFromHistory,
  loadAssetDb,
  loadPref,
  loadReportsHistory,
  loadWorkspaceDraft,
  saveAssetDb,
  savePref,
  saveReportToHistory,
  saveWorkspaceDraft,
} from './utils/storage';
import {
  computeTargetDate,
  extractKmNumeric,
  fillTemplatePlaceholders,
  sanitizeTmsText,
  suggestActionBy,
} from './utils/tmsEngine';
import type { VoiceParseResult } from './utils/voiceParser';

const TODAY = new Date().toISOString().slice(0, 10);

function makeEmptyLines(): Record<LineKey, InspectionPoint[]> {
  return { UP: [], DN: [], '3RD': [], '4TH': [], LOOP: [] };
}

function makeDefaultHeader(): InspectionHeader {
  return {
    date: TODAY,
    time: '08:30',
    official: 'ADEN/TKD',
    sseName: 'SSE/P.Way/FDB',
    jeName: 'JE/P.Way/BVH',
    trolleyman: 'Sh. Ram Kumar',
    fromStation: 'PYLA',
    toStation: 'FDB',
    kmFrom: 1495,
    kmTo: 1505,
    inspectionType: 'push-trolley',
    noteRef: `NR/DLI/TKD/INSP/${TODAY.replace(/-/g, '')}`,
    division: 'Delhi Division (DLI)',
    section: 'MTJ-OKA (Km 1479-1518)',
    weather: 'Clear',
    vehicleOrTrain: 'Push Trolley',
    overallRiding: 'Satisfactory',
    seasonMode: 'General',
    complianceDays: '07',
  };
}

function renumber(pts: InspectionPoint[]): InspectionPoint[] {
  return pts.map((p, i) => ({ ...p, srNo: i + 1 }));
}

function makeStarterPoints(): Record<LineKey, InspectionPoint[]> {
  const now = new Date().toISOString();
  return {
    UP: [
      {
        id: 'seed-up-1',
        line: 'UP',
        srNo: 1,
        category: 'LWR & SEJ',
        topicKey: 'SEJ Oiling/Greasing',
        location: 'Km 1497/8',
        kmNumeric: 1497.08,
        observation: 'SEJ No. 12/UP at Km 1497/8 found dry/rusted. Carry out fortnightly oiling and greasing.',
        priority: 'Urgent',
        targetDate: computeTargetDate(TODAY, 'Urgent'),
        actionBy: 'JE/P.Way',
        status: 'Pending',
        photos: [],
        createdAt: now,
      },
      {
        id: 'seed-up-2',
        line: 'UP',
        srNo: 2,
        category: 'Ballast & Cushion',
        topicKey: 'Ballast Deficiency',
        location: 'Km 1499/4',
        locationEnd: '1499/12',
        isRange: true,
        kmNumeric: 1499.04,
        observation: 'Ballast deficiency observed in shoulder and crib at Km 1499/4 to 1499/12. SSE/P.Way to recoup.',
        priority: 'Normal',
        targetDate: computeTargetDate(TODAY, 'Normal'),
        actionBy: 'SSE/P.Way/FDB',
        status: 'Pending',
        photos: [],
        createdAt: now,
      },
    ],
    DN: [
      {
        id: 'seed-dn-1',
        line: 'DN',
        srNo: 1,
        category: 'Sleepers & Fastenings',
        topicKey: 'ERC Missing/Loose',
        location: 'Km 1496/10',
        kmNumeric: 1496.1,
        observation: 'Loose/missing ERCs observed at Km 1496/10. Recoup and drive properly.',
        priority: 'Safety',
        targetDate: computeTargetDate(TODAY, 'Safety'),
        actionBy: 'JE/P.Way',
        status: 'Pending',
        photos: [],
        createdAt: now,
      },
      {
        id: 'seed-dn-2',
        line: 'DN',
        srNo: 2,
        category: 'Track Geometry & Packing',
        topicKey: 'Loose Packing',
        location: 'Km 1498/4',
        kmNumeric: 1498.04,
        observation: 'Loose packing observed under sleepers at Km 1498/4. Immediate slack picking required.',
        priority: 'Urgent',
        targetDate: computeTargetDate(TODAY, 'Urgent'),
        actionBy: 'JE/P.Way',
        status: 'Pending',
        photos: [],
        createdAt: now,
      },
      {
        id: 'seed-dn-3',
        line: 'DN',
        srNo: 3,
        category: 'Ballast & Cushion',
        topicKey: 'Ballast Deficiency',
        location: 'Km 1501/6',
        kmNumeric: 1501.06,
        observation: 'Ballast deficiency observed in shoulder and crib at Km 1501/6. SSE/P.Way to recoup.',
        priority: 'Normal',
        targetDate: computeTargetDate(TODAY, 'Normal'),
        actionBy: 'SSE/P.Way/FDB',
        status: 'Pending',
        photos: [],
        createdAt: now,
      },
      {
        id: 'seed-dn-4',
        line: 'DN',
        srNo: 4,
        category: 'Ballast & Cushion',
        topicKey: 'Ballast Deficiency',
        location: 'Km 1502/12',
        kmNumeric: 1502.12,
        observation: 'Ballast deficiency observed in shoulder and crib at Km 1502/12. SSE/P.Way to recoup.',
        priority: 'Normal',
        targetDate: computeTargetDate(TODAY, 'Normal'),
        actionBy: 'SSE/P.Way/FDB',
        status: 'Pending',
        photos: [],
        createdAt: now,
      },
    ],
    '3RD': [
      {
        id: 'seed-3rd-1',
        line: '3RD',
        srNo: 1,
        category: 'Drainage, Cess & Vegetation',
        topicKey: 'Drainage Choked',
        location: 'Km 1503/8',
        kmNumeric: 1503.08,
        observation: 'Side drain/catch water drain choked with silt and garbage at Km 1503/8. Clean before monsoon.',
        priority: 'Urgent',
        targetDate: computeTargetDate(TODAY, 'Urgent'),
        actionBy: 'SSE/P.Way/FDB',
        status: 'Pending',
        photos: [],
        createdAt: now,
      },
    ],
    '4TH': [],
    LOOP: [],
  };
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadPref<ThemeMode>('theme', 'daylight'));
  const [lang, setLang] = useState<LanguageMode>(() => loadPref<LanguageMode>('lang', 'en'));

  const [assetDb, setAssetDb] = useState<AssetDatabase>({
    source: 'Loading TKD Asset Register…',
    division: 'DLI / Northern Railway',
    section: 'MTJ-OKA (Km 1479-1518)',
    loadedAt: TODAY,
    sheetCounts: {},
    records: [],
  });

  const [header, setHeader] = useState<InspectionHeader>(makeDefaultHeader);
  const [activeLine, setActiveLine] = useState<LineKey>('DN');
  const [targetLine, setTargetLine] = useState<LineKey>('DN');
  const [allLines, setAllLines] = useState<Record<LineKey, InspectionPoint[]>>(makeEmptyLines);
  const [history, setHistory] = useState<SavedReport[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Entry form state
  const [location, setLocation] = useState('Km 1498/6');
  const [locationEnd, setLocationEnd] = useState('');
  const [isRange, setIsRange] = useState(false);
  const [observation, setObservation] = useState('');
  const [topicKey, setTopicKey] = useState('General Observation');
  const [category, setCategory] = useState('Track Geometry & Packing');
  const [priority, setPriority] = useState<PriorityLevel>('Normal');
  const [targetDate, setTargetDate] = useState(computeTargetDate(TODAY, 'Normal'));
  const [actionBy, setActionBy] = useState('SSE/P.Way/FDB');
  const [photos, setPhotos] = useState<PointPhoto[]>([]);
  const [pendingAssetCode, setPendingAssetCode] = useState<string | undefined>();
  const [pendingAssetType, setPendingAssetType] = useState<string | undefined>();
  const [editingPoint, setEditingPoint] = useState<InspectionPoint | null>(null);

  // Modals & toast
  const [showDiaryModal, setShowDiaryModal] = useState(false);
  const [showStandardsModal, setShowStandardsModal] = useState(false);
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [toast, setToast] = useState('');

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2800);
  }, []);

  // Apply theme attribute & persist
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    savePref('theme', theme);
  }, [theme]);

  useEffect(() => {
    savePref('lang', lang);
  }, [lang]);

  const loadPresetJson = useCallback(async () => {
    try {
      const res = await fetch('./default-asset-register.json');
      if (!res.ok) throw new Error('Preset missing');
      const data = (await res.json()) as AssetDatabase;
      setAssetDb(data);
      await saveAssetDb(data);
      notify(`Loaded ${data.records.length.toLocaleString()} TKD assets (17 sheets)`);
    } catch {
      notify('Ready — upload New AssetRegister TKD.xlsx to populate assets.');
    }
  }, [notify]);

  // Hydrate assets, draft, and history from IndexedDB on boot
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [cachedAssets, draft, reps] = await Promise.all([
        loadAssetDb(),
        loadWorkspaceDraft(),
        loadReportsHistory(),
      ]);
      if (cancelled) return;

      if (cachedAssets && cachedAssets.records?.length > 0) {
        setAssetDb(cachedAssets);
      } else {
        await loadPresetJson();
      }

      if (draft) {
        setHeader(draft.header);
        setAllLines(draft.lines);
        setActiveLine(draft.activeLine);
        setTargetLine(draft.activeLine);
      } else {
        setAllLines(makeStarterPoints());
      }

      setHistory(reps);
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadPresetJson]);

  // Persist workspace draft continuously
  useEffect(() => {
    if (!hydrated) return;
    const t = window.setTimeout(() => {
      saveWorkspaceDraft({
        header,
        lines: allLines,
        activeLine,
        updatedAt: new Date().toISOString(),
      });
    }, 350);
    return () => window.clearTimeout(t);
  }, [header, allLines, activeLine, hydrated]);

  // Unresolved Pending points from past reports matching active line & Km range
  const pendingPrevious = useMemo(() => {
    const curIds = new Set((allLines[activeLine] || []).map((p) => p.id));
    const found: InspectionPoint[] = [];
    for (const rep of history) {
      const pts = rep.lines[activeLine] || [];
      for (const p of pts) {
        if (p.status !== 'Pending') continue;
        if (curIds.has(p.id)) continue;
        if (p.kmNumeric !== undefined) {
          if (p.kmNumeric < header.kmFrom - 1 || p.kmNumeric > header.kmTo + 1) continue;
        }
        found.push(p);
      }
    }
    return found.slice(0, 12);
  }, [history, activeLine, header.kmFrom, header.kmTo, allLines]);

  const handleSelectAsset = (a: AssetRecord) => {
    let loc = `Km ${a.kmLabel}`;
    if (a.type === 'PXING') loc = `Point No. ${a.code} (${a.station})`;
    else if (a.type === 'CURVE') loc = `Curve No. ${a.code} (Km ${a.kmLabel.split(' to ')[0]})`;
    else if (a.type === 'BRIDGE') loc = `Bridge No. ${a.code} (Km ${a.kmLabel})`;
    else if (a.type === 'SEJ') loc = `SEJ No. ${a.code} (Km ${a.kmLabel})`;
    else if (a.type === 'LWR') loc = `LWR No. ${a.code}`;
    else if (a.type === 'LC') loc = `LC No. ${a.code} (Km ${a.kmLabel})`;
    else if (a.type === 'GLUED_JOINT') loc = `GJ No. ${a.code} (Km ${a.kmLabel})`;
    else if (a.type === 'OHE_MAST') loc = `OHE Mast ${a.code}`;
    else if (a.type === 'PRIVATE_SIDING') loc = `${a.code} Siding (${a.station} Yard)`;
    else if (a.type === 'SAND_HUMP') loc = `Sand Hump ${a.code} (${a.station})`;

    setLocation(loc);
    setPendingAssetCode(a.code);
    setPendingAssetType(a.type);
    const kmNum = a.kmFrom ?? extractKmNumeric(loc);
    setActionBy(suggestActionBy(kmNum));
    notify(`Selected ${a.title} — auto-filled Location`);
  };

  const resetFormAfterSave = () => {
    setObservation('');
    setLocationEnd('');
    setPhotos([]);
    setEditingPoint(null);
    setTargetLine(activeLine);
    setPendingAssetCode(undefined);
    setPendingAssetType(undefined);
  };

  const handleSubmitPoint = () => {
    const obsClean = sanitizeTmsText(observation);
    if (!obsClean) {
      notify('Please enter or select an observation first.');
      return;
    }
    const locClean = sanitizeTmsText(location || `Km ${header.kmFrom}`);
    const kmNum = extractKmNumeric(locClean);

    if (editingPoint) {
      setAllLines((prev) => {
        const next = { ...prev };
        // Remove from old line if moved
        next[editingPoint.line] = renumber(next[editingPoint.line].filter((p) => p.id !== editingPoint.id));
        const updated: InspectionPoint = {
          ...editingPoint,
          line: targetLine,
          location: locClean,
          locationEnd: isRange && locationEnd ? sanitizeTmsText(locationEnd) : undefined,
          isRange,
          kmNumeric: kmNum,
          observation: obsClean,
          topicKey,
          category,
          priority,
          targetDate,
          actionBy,
          photos,
        };
        if (editingPoint.line === targetLine) {
          const inserted = [...prev[targetLine]].map((p) => (p.id === editingPoint.id ? updated : p));
          next[targetLine] = renumber(inserted);
        } else {
          next[targetLine] = renumber([...next[targetLine], updated]);
        }
        return next;
      });
      notify(`Updated Point #${editingPoint.srNo} on ${LINE_MAP[targetLine].shortLabel}`);
    } else {
      const newPt: InspectionPoint = {
        id: `pt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        line: targetLine,
        srNo: (allLines[targetLine]?.length || 0) + 1,
        category,
        topicKey,
        location: locClean,
        locationEnd: isRange && locationEnd ? sanitizeTmsText(locationEnd) : undefined,
        isRange,
        kmNumeric: kmNum,
        assetCode: pendingAssetCode,
        assetType: pendingAssetType as InspectionPoint['assetType'],
        observation: obsClean,
        priority,
        targetDate,
        actionBy,
        status: 'Pending',
        photos,
        createdAt: new Date().toISOString(),
        sourceModule: header.inspectionType,
      };
      setAllLines((prev) => ({
        ...prev,
        [targetLine]: renumber([...(prev[targetLine] || []), newPt]),
      }));
      notify(`Added #${newPt.srNo} to ${LINE_MAP[targetLine].label}`);
    }
    resetFormAfterSave();
  };

  const handleQuickKeypadTap = (tpl: DeficiencyTemplate) => {
    const locVal = location || `Km ${header.kmFrom}/2`;
    const locEndVal = isRange && locationEnd ? locationEnd : undefined;
    const filled = fillTemplatePlaceholders(tpl.text, {
      km: locVal.replace(/^Km\s*/i, ''),
      kmEnd: locEndVal?.replace(/^Km\s*/i, ''),
      pointNo: pendingAssetType === 'PXING' ? pendingAssetCode : locVal,
      bridgeNo: pendingAssetType === 'BRIDGE' ? pendingAssetCode : locVal,
      sejNo: pendingAssetType === 'SEJ' ? pendingAssetCode : locVal,
      station: header.fromStation,
      no: pendingAssetCode || locVal,
    });
    const kmNum = extractKmNumeric(locVal);
    const newPt: InspectionPoint = {
      id: `kp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      line: targetLine,
      srNo: (allLines[targetLine]?.length || 0) + 1,
      category: tpl.category,
      topicKey: tpl.topicKey,
      location: locVal,
      locationEnd: locEndVal,
      isRange,
      kmNumeric: kmNum,
      observation: filled,
      priority: tpl.defaultPriority,
      targetDate: computeTargetDate(header.date, tpl.defaultPriority),
      actionBy: suggestActionBy(kmNum, tpl.defaultActionBy),
      status: 'Pending',
      photos: [],
      createdAt: new Date().toISOString(),
      sourceModule: header.inspectionType,
    };
    setAllLines((prev) => ({
      ...prev,
      [targetLine]: renumber([...(prev[targetLine] || []), newPt]),
    }));
    notify(`+1 ${tpl.topicKey} → ${LINE_MAP[targetLine].shortLabel} (#${newPt.srNo})`);
  };

  const handleInjectGangCheck = (gang: GangCheckState) => {
    const checks = [
      gang.attendanceVerified ? 'attendance verified' : 'attendance discrepancy',
      gang.musterSigned ? 'muster sheet signed' : 'muster pending',
      gang.gangChartChecked ? 'gang chart/diary initialled' : 'diary pending',
      gang.keymanBookChecked ? 'keyman book checked' : 'keyman book not produced',
      gang.toolsDetonatorsOk ? 'tools & detonators found OK' : 'tools/detonators incomplete',
    ];
    const obs = sanitizeTmsText(
      `Gang No. ${gang.gangNo} checked at ${gang.km || location}; ${checks.join(', ')}.`
    );
    const newPt: InspectionPoint = {
      id: `gg-${Date.now()}`,
      line: targetLine,
      srNo: (allLines[targetLine]?.length || 0) + 1,
      category: 'Gang, Patrolling, Footplate & Rear Window',
      topicKey: 'Gang Check',
      location: gang.km || location || `Km ${header.kmFrom}`,
      kmNumeric: extractKmNumeric(gang.km || location),
      observation: obs,
      priority: gang.toolsDetonatorsOk && gang.attendanceVerified ? 'Normal' : 'Safety',
      targetDate: computeTargetDate(header.date, gang.toolsDetonatorsOk ? 'Normal' : 'Safety'),
      actionBy: suggestActionBy(extractKmNumeric(gang.km || location), header.sseName),
      status: 'Pending',
      photos: [],
      createdAt: new Date().toISOString(),
      sourceModule: header.inspectionType,
    };
    setAllLines((prev) => ({
      ...prev,
      [targetLine]: renumber([...(prev[targetLine] || []), newPt]),
    }));
    notify(`Injected Gang No. ${gang.gangNo} check into ${LINE_MAP[targetLine].shortLabel}`);
  };

  const handleAutoFill = () => {
    const generated = generateAutoFillPoints({
      line: activeLine,
      header,
      assets: assetDb.records,
      moduleId: header.inspectionType,
      startSrNo: (allLines[activeLine]?.length || 0) + 1,
    });
    setAllLines((prev) => ({
      ...prev,
      [activeLine]: renumber([...(prev[activeLine] || []), ...generated]),
    }));
    notify(
      `Auto-filled ${generated.length} ${MODULE_MAP[header.inspectionType].title} points on ${LINE_MAP[activeLine].shortLabel}`
    );
  };

  const handleCommitVoicePoint = (parsed: VoiceParseResult, line: LineKey) => {
    const tpl = parsed.matchedTemplate || TEMPLATE_BY_ID[11];
    const kmNum = extractKmNumeric(parsed.location);
    const newPt: InspectionPoint = {
      id: `vc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      line,
      srNo: (allLines[line]?.length || 0) + 1,
      category: parsed.matchedTemplate?.category || 'Voice Field Note',
      topicKey: parsed.matchedTemplate?.topicKey || 'Field Observation',
      location: parsed.location,
      kmNumeric: kmNum,
      observation: parsed.observation,
      priority: tpl.defaultPriority,
      targetDate: computeTargetDate(header.date, tpl.defaultPriority),
      actionBy: suggestActionBy(kmNum, tpl.defaultActionBy),
      status: 'Pending',
      photos: [],
      createdAt: new Date().toISOString(),
      sourceModule: header.inspectionType,
    };
    setAllLines((prev) => ({
      ...prev,
      [line]: renumber([...(prev[line] || []), newPt]),
    }));
    setLocation(parsed.location);
    notify(`Voice logged #${newPt.srNo} to ${LINE_MAP[line].shortLabel}`);
  };

  const handleCopyText = async (text: string, label: string, pointIds: string[]) => {
    const clean = sanitizeTmsText(text);
    try {
      await navigator.clipboard.writeText(clean);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = clean;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    const idSet = new Set(pointIds);
    const now = new Date().toISOString();
    setAllLines((prev) => ({
      ...prev,
      [activeLine]: (prev[activeLine] || []).map((p) =>
        idSet.has(p.id) ? { ...p, copiedToTms: true, copiedAt: now } : p
      ),
    }));
    notify(`Copied ${label} (TMS-safe plain text)`);
  };

  const handleResetTicks = () => {
    setAllLines((prev) => ({
      ...prev,
      [activeLine]: (prev[activeLine] || []).map((p) => ({ ...p, copiedToTms: false })),
    }));
    notify(`Reset TMS copy ticks on ${LINE_MAP[activeLine].shortLabel}`);
  };

  const handleToggleStatus = (id: string) => {
    setAllLines((prev) => ({
      ...prev,
      [activeLine]: (prev[activeLine] || []).map((p) =>
        p.id === id ? { ...p, status: p.status === 'Pending' ? 'Complied' : 'Pending' } : p
      ),
    }));
  };

  const handleDeletePoint = (id: string) => {
    setAllLines((prev) => ({
      ...prev,
      [activeLine]: renumber((prev[activeLine] || []).filter((p) => p.id !== id)),
    }));
  };

  const handleEditPoint = (pt: InspectionPoint) => {
    setEditingPoint(pt);
    setTargetLine(pt.line);
    setLocation(pt.location);
    setLocationEnd(pt.locationEnd || '');
    setIsRange(Boolean(pt.isRange));
    setObservation(pt.observation);
    setTopicKey(pt.topicKey);
    setCategory(pt.category);
    setPriority(pt.priority);
    setTargetDate(pt.targetDate);
    setActionBy(pt.actionBy);
    setPhotos(pt.photos || []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCarryForward = (pt: InspectionPoint) => {
    const copy: InspectionPoint = {
      ...pt,
      id: `cf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      srNo: (allLines[activeLine]?.length || 0) + 1,
      copiedToTms: false,
      isCarriedForward: true,
      createdAt: new Date().toISOString(),
    };
    setAllLines((prev) => ({
      ...prev,
      [activeLine]: renumber([...(prev[activeLine] || []), copy]),
    }));
    notify(`Carried forward ${pt.location} to ${LINE_MAP[activeLine].shortLabel}`);
  };

  const handleCarryForwardAll = () => {
    const additions = pendingPrevious.map((pt, i) => ({
      ...pt,
      id: `cf-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      srNo: (allLines[activeLine]?.length || 0) + i + 1,
      copiedToTms: false,
      isCarriedForward: true,
      createdAt: new Date().toISOString(),
    }));
    setAllLines((prev) => ({
      ...prev,
      [activeLine]: renumber([...(prev[activeLine] || []), ...additions]),
    }));
    notify(`Carried forward ${additions.length} pending points!`);
  };

  const handleSaveToHistory = async () => {
    const allPts = Object.values(allLines).flat();
    if (allPts.length === 0) {
      notify('Add at least one observation point before saving.');
      return;
    }
    const report: SavedReport = {
      id: `rep-${Date.now()}`,
      title: `${header.fromStation}–${header.toStation} (${header.date})`,
      header: { ...header },
      lines: JSON.parse(JSON.stringify(allLines)),
      totalPoints: allPts.length,
      pendingCount: allPts.filter((p) => p.status === 'Pending').length,
      compliedCount: allPts.filter((p) => p.status === 'Complied').length,
      savedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await saveReportToHistory(report);
    setHistory(await loadReportsHistory());
    notify(`Saved report (${allPts.length} pts) to offline History!`);
  };

  const handleReplaceAssetDb = async (db: AssetDatabase) => {
    setAssetDb(db);
    await saveAssetDb(db);
    notify(`Indexed ${db.records.length.toLocaleString()} records from ${db.source}`);
  };

  const handleImportDiaryPoints = (incoming: InspectionPoint[]) => {
    setAllLines((prev) => {
      const next = { ...prev };
      for (const pt of incoming) {
        next[pt.line] = renumber([...(next[pt.line] || []), pt]);
      }
      return next;
    });
    const firstLine = incoming[0]?.line;
    if (firstLine) {
      setActiveLine(firstLine);
      setTargetLine(firstLine);
    }
    notify(`Added ${incoming.length} official point(s) from Diary Scan!`);
  };

  return (
    <div className="min-h-screen flex flex-col pb-24">
      <HeaderBar
        theme={theme}
        onThemeChange={setTheme}
        lang={lang}
        onLangChange={setLang}
        assetCount={assetDb.records.length}
        assetSource={assetDb.source}
        historyCount={history.length}
        onOpenDiary={() => setShowDiaryModal(true)}
        onOpenExcel={() => setShowExcelModal(true)}
        onOpenHistory={() => setShowHistoryModal(true)}
        onOpenExport={() => setShowExportModal(true)}
      />

      <LineTabs
        activeLine={activeLine}
        onSelectLine={(lk) => {
          setActiveLine(lk);
          setTargetLine(lk);
        }}
        allLines={allLines}
        lang={lang}
        theme={theme}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-5 pt-3.5 space-y-3.5">
        <SetupDrawer
          header={header}
          onChangeHeader={(patch) => setHeader((h) => ({ ...h, ...patch }))}
          activeLine={activeLine}
          lang={lang}
          theme={theme}
          onAutoFill={handleAutoFill}
          onOpenDiary={() => setShowDiaryModal(true)}
          onOpenStandards={() => setShowStandardsModal(true)}
          pendingPrevious={pendingPrevious}
          onCarryForward={handleCarryForward}
          onCarryForwardAll={handleCarryForwardAll}
        />

        <AssetPanel
          records={assetDb.records}
          activeLine={activeLine}
          kmFrom={header.kmFrom}
          kmTo={header.kmTo}
          lang={lang}
          theme={theme}
          onSelectAsset={handleSelectAsset}
        />

        {/* Responsive 2-column command workspace on desktop, stacked cleanly on mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 space-y-3">
            <EntryWorkbench
              activeLine={activeLine}
              targetLine={targetLine}
              onTargetLineChange={setTargetLine}
              location={location}
              onLocationChange={setLocation}
              locationEnd={locationEnd}
              onLocationEndChange={setLocationEnd}
              isRange={isRange}
              onIsRangeChange={setIsRange}
              observation={observation}
              onObservationChange={setObservation}
              topicKey={topicKey}
              onTopicKeyChange={setTopicKey}
              category={category}
              onCategoryChange={setCategory}
              priority={priority}
              onPriorityChange={setPriority}
              targetDate={targetDate}
              onTargetDateChange={setTargetDate}
              actionBy={actionBy}
              onActionByChange={setActionBy}
              photos={photos}
              onPhotosChange={setPhotos}
              editingPoint={editingPoint}
              onCancelEdit={resetFormAfterSave}
              onSubmitPoint={handleSubmitPoint}
              onQuickKeypadTap={handleQuickKeypadTap}
              onInjectGangCheck={handleInjectGangCheck}
              baseDate={header.date}
              baseTime={header.time}
              lang={lang}
              theme={theme}
              showGangStrip={header.inspectionType === 'push-trolley'}
              pendingAssetCode={pendingAssetCode}
              pendingAssetType={pendingAssetType}
              stationHint={header.fromStation}
            />
          </div>

          <div className="lg:col-span-7">
            <PointsList
              activeLine={activeLine}
              points={allLines[activeLine] || []}
              lang={lang}
              theme={theme}
              onCopyText={handleCopyText}
              onResetTicks={handleResetTicks}
              onToggleStatus={handleToggleStatus}
              onEditPoint={handleEditPoint}
              onDeletePoint={handleDeletePoint}
              onClearLine={() => {
                setAllLines((prev) => ({ ...prev, [activeLine]: [] }));
                notify(`Cleared ${LINE_MAP[activeLine].label}`);
              }}
              onSaveToHistory={handleSaveToHistory}
            />
          </div>
        </div>
      </main>

      {/* Floating Hands-Free Voice Dictation Widget */}
      <VoiceFab
        targetLine={targetLine}
        onTargetLineChange={setTargetLine}
        fallbackKm={location || `Km ${header.kmFrom}/2`}
        lang={lang}
        onCommitVoicePoint={handleCommitVoicePoint}
      />

      {/* Modals */}
      {showDiaryModal && (
        <DiaryPhotoModal
          activeLine={activeLine}
          header={header}
          lang={lang}
          onImportPoints={handleImportDiaryPoints}
          onClose={() => setShowDiaryModal(false)}
          onNotify={notify}
        />
      )}

      {showStandardsModal && (
        <StandardsModal
          lang={lang}
          onSelectLocation={(loc) => {
            setLocation(loc);
            notify(`Selected ${loc}`);
          }}
          onInjectChecklist={(summaryText, topic) => {
            const newPt: InspectionPoint = {
              id: `fpchk-${Date.now()}`,
              line: activeLine,
              srNo: (allLines[activeLine]?.length || 0) + 1,
              category: 'Gang, Patrolling, Footplate & Rear Window',
              topicKey: topic,
              location: `${header.fromStation}–${header.toStation}`,
              observation: sanitizeTmsText(summaryText),
              priority: summaryText.includes('Deficiencies noted') ? 'Safety' : 'Normal',
              targetDate: computeTargetDate(header.date, summaryText.includes('Deficiencies noted') ? 'Safety' : 'Normal'),
              actionBy: header.sseName || 'SSE/P.Way/TKD',
              status: 'Pending',
              photos: [],
              createdAt: new Date().toISOString(),
              sourceModule: header.inspectionType,
            };
            setAllLines((prev) => ({
              ...prev,
              [activeLine]: renumber([...(prev[activeLine] || []), newPt]),
            }));
            notify(`Added ${topic} summary to ${LINE_MAP[activeLine].shortLabel}!`);
          }}
          onClose={() => setShowStandardsModal(false)}
        />
      )}

      {showExcelModal && (
        <ExcelModal
          assetDb={assetDb}
          onReplaceDb={handleReplaceAssetDb}
          onReloadPreset={loadPresetJson}
          onClose={() => setShowExcelModal(false)}
        />
      )}

      {showHistoryModal && (
        <HistoryModal
          reports={history}
          onLoadReport={(r) => {
            setHeader(r.header);
            setAllLines(r.lines);
            setShowHistoryModal(false);
            notify(`Loaded report: ${r.title}`);
          }}
          onDuplicateReport={async (r) => {
            const dup: SavedReport = {
              ...JSON.parse(JSON.stringify(r)),
              id: `rep-${Date.now()}`,
              title: `${r.title} (Copy)`,
              savedAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            await saveReportToHistory(dup);
            setHistory(await loadReportsHistory());
            notify('Duplicated inspection report');
          }}
          onDeleteReport={async (id) => {
            await deleteReportFromHistory(id);
            setHistory(await loadReportsHistory());
            notify('Deleted saved report');
          }}
          onClose={() => setShowHistoryModal(false)}
        />
      )}

      {showExportModal && (
        <PreviewExportModal
          header={header}
          activeLine={activeLine}
          allLines={allLines}
          lang={lang}
          onClose={() => setShowExportModal(false)}
          onNotify={notify}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-950 text-white text-xs font-bold shadow-2xl border border-emerald-500/60 flex items-center gap-2 no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
