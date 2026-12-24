export type LineKey = 'UP' | 'DN' | '3RD' | '4TH' | 'LOOP';

export type ThemeMode = 'daylight' | 'sunlight' | 'night';

export type LanguageMode = 'en' | 'hi';

export type PriorityLevel = 'Safety' | 'Urgent' | 'Normal';

export type ComplianceStatus = 'Pending' | 'Complied';

export type InspectionModuleId =
  | 'push-trolley'
  | 'on-foot'
  | 'rear-window'
  | 'footplate'
  | 'points-crossings'
  | 'curve'
  | 'level-crossing'
  | 'lwr-bridge-siding';

export type AssetType =
  | 'PXING'
  | 'DIAMOND'
  | 'CROSSOVER'
  | 'CURVE'
  | 'BRIDGE'
  | 'LWR'
  | 'SEJ'
  | 'LC'
  | 'RAIL'
  | 'RAIL_PAD'
  | 'LINER'
  | 'FASTENING'
  | 'SLEEPER'
  | 'GLUED_JOINT'
  | 'SAND_HUMP'
  | 'OHE_MAST'
  | 'PRIVATE_SIDING';

export interface AssetRecord {
  id: string;
  sheet: string;
  type: AssetType;
  code: string;
  line: LineKey | 'ALL';
  lineRaw: string;
  station: string;
  kmFrom: number | null;
  kmTo: number | null;
  kmLabel: string;
  title: string;
  detail: string;
  meta: Record<string, string>;
}

export interface AssetDatabase {
  source: string;
  division: string;
  section: string;
  loadedAt: string;
  sheetCounts: Record<string, number>;
  records: AssetRecord[];
}

export interface InspectionHeader {
  date: string;
  time: string;
  official: string;
  sseName: string;
  jeName: string;
  trolleyman: string;
  fromStation: string;
  toStation: string;
  kmFrom: number;
  kmTo: number;
  inspectionType: InspectionModuleId;
  noteRef: string;
  division: string;
  section: string;
  weather: string;
  vehicleOrTrain: string;
  railTemp?: string;
  trolleyPermit?: string;
  cautionOrderNo?: string;
  trainNo?: string;
  locoNo?: string;
  lpName?: string;
  alpName?: string;
  guardName?: string;
  mps?: string;
  overallRiding?: 'Excellent' | 'Satisfactory' | 'Needs Attention';
  seasonMode?: 'General' | 'Hot Weather' | 'Monsoon' | 'Cold Weather';
  complianceDays?: string;
  appreciationNote?: string;
}

export interface PointPhoto {
  id: string;
  dataUrl: string;
  caption: string;
  timestamp: string;
  coords?: string;
}

export interface InspectionPoint {
  id: string;
  line: LineKey;
  srNo: number;
  category: string;
  topicKey: string;
  location: string;
  locationEnd?: string;
  isRange?: boolean;
  kmNumeric?: number;
  assetCode?: string;
  assetType?: AssetType;
  observation: string;
  priority: PriorityLevel;
  targetDate: string;
  actionBy: string;
  status: ComplianceStatus;
  copiedToTms?: boolean;
  copiedAt?: string;
  photos: PointPhoto[];
  createdAt: string;
  sourceModule?: InspectionModuleId;
  isCarriedForward?: boolean;
}

export interface LineDraft {
  line: LineKey;
  points: InspectionPoint[];
  lastUpdated: string;
}

export interface SavedReport {
  id: string;
  title: string;
  header: InspectionHeader;
  lines: Record<LineKey, InspectionPoint[]>;
  totalPoints: number;
  pendingCount: number;
  compliedCount: number;
  savedAt: string;
  updatedAt: string;
}

export interface DeficiencyTemplate {
  id: number;
  category: string;
  categoryId: number;
  topicKey: string;
  text: string;
  hintHi: string;
  defaultPriority: PriorityLevel;
  defaultActionBy: string;
  assetTypes?: AssetType[];
}

export interface GangCheckState {
  gangNo: string;
  km: string;
  attendanceVerified: boolean;
  musterSigned: boolean;
  gangChartChecked: boolean;
  keymanBookChecked: boolean;
  toolsDetonatorsOk: boolean;
}
