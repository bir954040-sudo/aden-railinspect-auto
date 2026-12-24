import type { InspectionModuleId, LineKey, PriorityLevel } from '../types';

export interface LineConfig {
  key: LineKey;
  label: string;
  labelHi: string;
  shortLabel: string;
  hex: string;
  darkHex: string;
  bgClass: string;
  softBgClass: string;
  textClass: string;
  borderClass: string;
  badgeClass: string;
  excelAliases: string[];
}

export const LINES: LineConfig[] = [
  {
    key: 'UP',
    label: 'UP Line',
    labelHi: 'UP लाइन',
    shortLabel: 'UP',
    hex: '#1d4ed8',
    darkHex: '#1e3a8a',
    bgClass: 'bg-blue-700',
    softBgClass: 'bg-blue-50',
    textClass: 'text-blue-700',
    borderClass: 'border-blue-600',
    badgeClass: 'bg-blue-700 text-white',
    excelAliases: ['UP', 'UP LINE', 'UP MAIN', 'UP MAIN LINE'],
  },
  {
    key: 'DN',
    label: 'DN Line',
    labelHi: 'DN लाइन',
    shortLabel: 'DN',
    hex: '#047857',
    darkHex: '#065f46',
    bgClass: 'bg-emerald-700',
    softBgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-600',
    badgeClass: 'bg-emerald-700 text-white',
    excelAliases: ['DN', 'DOWN', 'DN LINE', 'DOWN LINE', 'DN MAIN'],
  },
  {
    key: '3RD',
    label: '3rd Line',
    labelHi: 'तीसरी लाइन (3rd)',
    shortLabel: '3rd',
    hex: '#6d28d9',
    darkHex: '#5b21b6',
    bgClass: 'bg-violet-700',
    softBgClass: 'bg-violet-50',
    textClass: 'text-violet-700',
    borderClass: 'border-violet-600',
    badgeClass: 'bg-violet-700 text-white',
    excelAliases: ['III', 'IIIRD', '3RD', 'IIIRD LINE', 'THIRD LINE'],
  },
  {
    key: '4TH',
    label: '4th Line',
    labelHi: 'चौथी लाइन (4th)',
    shortLabel: '4th',
    hex: '#c2410c',
    darkHex: '#9a3412',
    bgClass: 'bg-amber-600',
    softBgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-600',
    badgeClass: 'bg-amber-600 text-white',
    excelAliases: ['IV', 'IVTH', '4TH', 'IVTH LINE', 'FOURTH LINE'],
  },
  {
    key: 'LOOP',
    label: 'Loop / Yard',
    labelHi: 'लूप / यार्ड',
    shortLabel: 'Yard',
    hex: '#0f766e',
    darkHex: '#115e59',
    bgClass: 'bg-teal-700',
    softBgClass: 'bg-teal-50',
    textClass: 'text-teal-700',
    borderClass: 'border-teal-600',
    badgeClass: 'bg-teal-700 text-white',
    excelAliases: ['LOOP', 'YARD', 'GOODS', 'SIDING', 'LINE NO'],
  },
];

export const LINE_MAP: Record<LineKey, LineConfig> = LINES.reduce((acc, l) => {
  acc[l.key] = l;
  return acc;
}, {} as Record<LineKey, LineConfig>);

export const STATIONS = [
  { code: 'PWL', name: 'Palwal', km: 1479 },
  { code: 'AST', name: 'Asaoti', km: 1490 },
  { code: 'PYLA', name: 'Ballabhgarh (PYLA)', km: 1495 },
  { code: 'BVH', name: 'Ballabgarh Yard', km: 1499 },
  { code: 'FDB', name: 'Faridabad', km: 1503 },
  { code: 'FDN', name: 'Faridabad New Town', km: 1507 },
  { code: 'TKD', name: 'Tuglakabad', km: 1512 },
  { code: 'TKDC', name: 'TKD Cabin', km: 1518 },
  { code: 'OKA', name: 'Okhla', km: 1528 },
  { code: 'JNC', name: 'Junction Cabin (NZM Outer)', km: 1531 },
];

export interface InspectionModuleConfig {
  id: InspectionModuleId;
  title: string;
  titleHi: string;
  irpwmRef: string;
  summary: string;
  hex: string;
  bgClass: string;
  softBg: string;
  borderClass: string;
  textClass: string;
  defaultTemplateIds: number[];
}

export const INSPECTION_MODULES: InspectionModuleConfig[] = [
  {
    id: 'push-trolley',
    title: 'Push Trolley Inspection',
    titleHi: 'पुश ट्रॉली निरीक्षण',
    irpwmRef: 'IRPWM Para 106, 107(1)',
    summary: 'Gang, Muster, Diary, Keyman Book, track geometry, fittings, ballast, cess, drainage, LWR/SEJ, bridges & registers',
    hex: '#0f2952',
    bgClass: 'bg-blue-900',
    softBg: 'bg-blue-50',
    borderClass: 'border-blue-700',
    textClass: 'text-blue-900',
    defaultTemplateIds: [109, 111, 1, 11, 21, 94, 96, 67, 75, 44, 118],
  },
  {
    id: 'on-foot',
    title: 'On-Foot Inspection',
    titleHi: 'पैदल (ऑन-फुट) निरीक्षण',
    irpwmRef: 'IRPWM Para 107(2)',
    summary: 'Intensive sleeper & fitting check, ERC/liner/GRSP, glued joints, welds, ballast cushion, drainage & encroachment',
    hex: '#047857',
    bgClass: 'bg-emerald-700',
    softBg: 'bg-emerald-50',
    borderClass: 'border-emerald-600',
    textClass: 'text-emerald-800',
    defaultTemplateIds: [21, 22, 23, 24, 41, 39, 2, 5, 97, 105],
  },
  {
    id: 'rear-window',
    title: 'Rear Window Inspection',
    titleHi: 'रियर विंडो निरीक्षण',
    irpwmRef: 'IRPWM Para 106(2)',
    summary: 'Last vehicle riding quality, lateral jerks, vertical lurches/humps, bridge approaches, curves, P&C jolts & vegetation',
    hex: '#6d28d9',
    bgClass: 'bg-violet-700',
    softBg: 'bg-violet-50',
    borderClass: 'border-violet-600',
    textClass: 'text-violet-800',
    defaultTemplateIds: [114, 115, 16, 17, 18, 75, 59, 98, 101],
  },
  {
    id: 'footplate',
    title: 'Footplate (Day & Night)',
    titleHi: 'फुटप्लेट (दिन/रात) निरीक्षण',
    irpwmRef: 'IRPWM Para 106(3), 111',
    summary: 'Engine cab riding, night patrolling check, signal visibility, whistle boards, OHE/tree clearance & driver feedback',
    hex: '#b91c1c',
    bgClass: 'bg-red-700',
    softBg: 'bg-red-50',
    borderClass: 'border-red-600',
    textClass: 'text-red-800',
    defaultTemplateIds: [112, 114, 115, 116, 88, 98, 103, 104],
  },
  {
    id: 'points-crossings',
    title: 'Points & Crossings',
    titleHi: 'पॉइंट्स एवं क्रॉसिंग',
    irpwmRef: 'IRPWM Para 237 & Ann. 2/6',
    summary: 'Tongue/stock/CMS wear, gauge/cross-level at ATS/Heel/ANC, check rail clearance, housing & packing',
    hex: '#c2410c',
    bgClass: 'bg-amber-600',
    softBg: 'bg-amber-50',
    borderClass: 'border-amber-600',
    textClass: 'text-amber-800',
    defaultTemplateIds: [44, 45, 48, 49, 50, 51, 52, 53, 55, 58],
  },
  {
    id: 'curve',
    title: 'Curve Inspection',
    titleHi: 'कर्व (वक्र) निरीक्षण',
    irpwmRef: 'IRPWM Para 107(4) & Ch. IV',
    summary: 'Versine, super elevation/cant, gauge tolerance, transition boards, lubrication & rail side wear',
    hex: '#0f766e',
    bgClass: 'bg-teal-700',
    softBg: 'bg-teal-50',
    borderClass: 'border-teal-600',
    textClass: 'text-teal-800',
    defaultTemplateIds: [59, 60, 61, 62, 63, 64, 65, 8],
  },
  {
    id: 'level-crossing',
    title: 'Level Crossing (LC Gate)',
    titleHi: 'समपार फाटक (LC गेट)',
    irpwmRef: 'IRPWM Para 107(3) & Ch. IX',
    summary: 'Gateman rules/equipment, detonators, lifting barriers, check rails, road surface, whistle boards & visibility',
    hex: '#be123c',
    bgClass: 'bg-rose-700',
    softBg: 'bg-rose-50',
    borderClass: 'border-rose-600',
    textClass: 'text-rose-800',
    defaultTemplateIds: [85, 86, 87, 88, 89, 90, 91, 92, 93],
  },
  {
    id: 'lwr-bridge-siding',
    title: 'LWR / SEJ, Bridge, Siding & OMS',
    titleHi: 'LWR/SEJ, पुल, साइडिंग व OMS',
    irpwmRef: 'IRPWM Ch. II, VII & OMS',
    summary: 'SEJ gap & oiling, creep check, bridge guard rails/approaches, private siding fitness & OMS peaks >0.15g/>0.20g',
    hex: '#1e40af',
    bgClass: 'bg-indigo-700',
    softBg: 'bg-indigo-50',
    borderClass: 'border-indigo-600',
    textClass: 'text-indigo-800',
    defaultTemplateIds: [67, 68, 69, 71, 74, 75, 76, 80, 117, 119, 120],
  },
];

export const MODULE_MAP: Record<InspectionModuleId, InspectionModuleConfig> =
  INSPECTION_MODULES.reduce((acc, m) => {
    acc[m.id] = m;
    return acc;
  }, {} as Record<InspectionModuleId, InspectionModuleConfig>);

export interface FieldKeypadChip {
  id: string;
  label: string;
  labelHi: string;
  templateId: number;
  hex: string;
  bgClass: string;
  priority: PriorityLevel;
}

export const FIELD_KEYPAD_CHIPS: FieldKeypadChip[] = [
  { id: 'loose-packing', label: 'Loose Packing', labelHi: 'ढीली पैकिंग', templateId: 11, hex: '#c2410c', bgClass: 'bg-orange-600 hover:bg-orange-700', priority: 'Urgent' },
  { id: 'erc-missing', label: 'ERC Missing/Loose', labelHi: 'ERC ढीला/गायब', templateId: 21, hex: '#dc2626', bgClass: 'bg-red-600 hover:bg-red-700', priority: 'Safety' },
  { id: 'liner-grsp', label: 'Liner/GRSP Damaged', labelHi: 'लाइनर/GRSP क्षतिग्रस्त', templateId: 22, hex: '#b91c1c', bgClass: 'bg-rose-600 hover:bg-rose-700', priority: 'Urgent' },
  { id: 'ballast-def', label: 'Ballast Deficiency', labelHi: 'गिट्टी की कमी', templateId: 1, hex: '#d97706', bgClass: 'bg-amber-600 hover:bg-amber-700', priority: 'Normal' },
  { id: 'mud-pumping', label: 'Mud Pumping', labelHi: 'कीचड़/मड पंपिंग', templateId: 5, hex: '#92400e', bgClass: 'bg-amber-800 hover:bg-amber-900', priority: 'Urgent' },
  { id: 'high-low-cess', label: 'High/Low Cess', labelHi: 'ऊँचा/नीचा सेस', templateId: 94, hex: '#0f766e', bgClass: 'bg-teal-600 hover:bg-teal-700', priority: 'Normal' },
  { id: 'vegetation', label: 'Vegetation/Herbicide', labelHi: 'झाड़ी/घास सफाई', templateId: 97, hex: '#047857', bgClass: 'bg-emerald-600 hover:bg-emerald-700', priority: 'Normal' },
  { id: 'drainage', label: 'Drainage Choked', labelHi: 'नाली जाम', templateId: 96, hex: '#0369a1', bgClass: 'bg-sky-700 hover:bg-sky-800', priority: 'Urgent' },
  { id: 'sej-oiling', label: 'SEJ Oiling/Gap', labelHi: 'SEJ ऑइलिंग/गैप', templateId: 67, hex: '#6d28d9', bgClass: 'bg-violet-600 hover:bg-violet-700', priority: 'Urgent' },
  { id: 'point-packing', label: 'Point Packing Loose', labelHi: 'पॉइंट पैकिंग ढीली', templateId: 44, hex: '#1d4ed8', bgClass: 'bg-blue-700 hover:bg-blue-800', priority: 'Safety' },
  { id: 'guard-rail', label: 'Guard Rail Loose', labelHi: 'गार्ड रेल ढीली', templateId: 76, hex: '#be123c', bgClass: 'bg-rose-700 hover:bg-rose-800', priority: 'Safety' },
  { id: 'glued-joint', label: 'Glued Joint Defect', labelHi: 'ग्लूड जॉइंट दोष', templateId: 41, hex: '#4338ca', bgClass: 'bg-indigo-700 hover:bg-indigo-800', priority: 'Safety' },
];

export const ACTION_BY_OPTIONS = [
  'SSE/P.Way/PWL',
  'SSE/P.Way/FDB',
  'SSE/P.Way/TKD',
  'JE/P.Way',
  'Joint with S&T',
  'Inform TRD',
  'SSE/Bridge',
  'SSE/Works',
  'Private Siding Party',
];

export const PRIORITY_META: Record<
  PriorityLevel,
  { label: string; labelHi: string; days: number; badgeClass: string; hex: string; borderLeft: string }
> = {
  Safety: {
    label: 'Safety',
    labelHi: 'सुरक्षा (अत्यावश्यक)',
    days: 0,
    badgeClass: 'bg-red-600 text-white',
    hex: '#dc2626',
    borderLeft: 'border-l-red-600',
  },
  Urgent: {
    label: 'Urgent',
    labelHi: 'तत्काल (3 दिन)',
    days: 3,
    badgeClass: 'bg-amber-500 text-white',
    hex: '#d97706',
    borderLeft: 'border-l-amber-500',
  },
  Normal: {
    label: 'Normal',
    labelHi: 'सामान्य (15 दिन)',
    days: 15,
    badgeClass: 'bg-blue-600 text-white',
    hex: '#2563eb',
    borderLeft: 'border-l-blue-600',
  },
};

export const CATEGORY_COLORS: Record<number, { hex: string; pillClass: string }> = {
  1: { hex: '#d97706', pillClass: 'bg-amber-100 text-amber-900 border-amber-300' },
  2: { hex: '#c2410c', pillClass: 'bg-orange-100 text-orange-900 border-orange-300' },
  3: { hex: '#dc2626', pillClass: 'bg-red-100 text-red-900 border-red-300' },
  4: { hex: '#be123c', pillClass: 'bg-rose-100 text-rose-900 border-rose-300' },
  5: { hex: '#1d4ed8', pillClass: 'bg-blue-100 text-blue-900 border-blue-300' },
  6: { hex: '#0f766e', pillClass: 'bg-teal-100 text-teal-900 border-teal-300' },
  7: { hex: '#6d28d9', pillClass: 'bg-violet-100 text-violet-900 border-violet-300' },
  8: { hex: '#0369a1', pillClass: 'bg-sky-100 text-sky-900 border-sky-300' },
  9: { hex: '#9f1239', pillClass: 'bg-pink-100 text-pink-900 border-pink-300' },
  10: { hex: '#047857', pillClass: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  11: { hex: '#4338ca', pillClass: 'bg-indigo-100 text-indigo-900 border-indigo-300' },
  12: { hex: '#0f2952', pillClass: 'bg-slate-200 text-slate-900 border-slate-400' },
};
