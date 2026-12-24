import * as XLSX from 'xlsx';
import type { AssetDatabase, AssetRecord, AssetType, LineKey } from '../types';

function excelDateToStr(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const dd = String(val.getDate()).padStart(2, '0');
    const mm = String(val.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${val.getFullYear()}`;
  }
  const n = Number(val);
  if (Number.isFinite(n) && n > 20000 && n < 60000) {
    const epoch = new Date(Date.UTC(1899, 11, 30));
    epoch.setUTCDate(epoch.getUTCDate() + Math.floor(n));
    const dd = String(epoch.getUTCDate()).padStart(2, '0');
    const mm = String(epoch.getUTCMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${epoch.getUTCFullYear()}`;
  }
  return String(val).trim();
}

function excelAngleToStr(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  const n = Number(val);
  if (Number.isFinite(n) && n > 20000 && n < 60000) {
    const epoch = new Date(Date.UTC(1899, 11, 30));
    epoch.setUTCDate(epoch.getUTCDate() + Math.floor(n));
    const m = epoch.getUTCMonth() + 1;
    const d = epoch.getUTCDate();
    return m === 1 ? `1/${d}` : `${m}/${d}`;
  }
  return String(val).trim();
}

function numStr(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  const n = Number(val);
  if (Number.isFinite(n)) {
    return Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
  }
  return String(val).trim();
}

function numVal(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(String(val).trim());
  return Number.isFinite(n) ? n : null;
}

export function normalizeLineCode(raw: string): LineKey {
  if (!raw) return 'LOOP';
  const u = raw.toUpperCase().trim();
  if (u === 'UP' || u === 'UP LINE' || u === 'UP MAIN' || u === 'UP MAIN LINE') return 'UP';
  if (u === 'DN' || u === 'DOWN' || u === 'DN LINE' || u === 'DOWN LINE' || u === 'DN MAIN') return 'DN';
  if (u.includes('III') || u.includes('3RD') || u === '3' || u.includes('THIRD')) return '3RD';
  if (u.includes('IV') || u.includes('4TH') || u === '4' || u.includes('FOURTH')) return '4TH';
  return 'LOOP';
}

function inferStationFromKm(km: number | null): string {
  if (km === null) return '';
  if (km < 1485) return 'PWL';
  if (km < 1492) return 'AST';
  if (km < 1498) return 'PYLA';
  if (km < 1502) return 'BVH';
  if (km < 1506) return 'FDB';
  if (km < 1510) return 'FDN';
  if (km < 1515) return 'TKD';
  return 'TKDC';
}

function getChainage(km: unknown, m?: unknown): number | null {
  const kv = numVal(km);
  if (kv === null) return null;
  const mv = numVal(m) ?? 0;
  return Math.round((kv + mv / 1000) * 10000) / 10000;
}

function fmtKm(km: unknown, m?: unknown): string {
  const ks = numStr(km);
  if (!ks) return '';
  const ms = numStr(m);
  return ms && ms !== '0' ? `${ks}/${ms}m` : ks;
}

const HEADER_KEYWORDS = [
  'S.NO', 'SN', 'SNO', 'STATION', 'LINE', 'KM', 'BRIDGE NO', 'CURVE NO',
  'PXING NO', 'SEJ NO', 'LWR NO', 'LEVEL CROSSING', 'OHE MAST', 'SIDING NAME',
  'GLUED JOINT', 'RAIL SECTION', 'SLEEPER TYPE', 'CROSS OVER', 'FASTENING',
];

function detectHeaderRowIndex(rows: unknown[][]): number {
  let bestIdx = 0;
  let bestScore = -1;
  const limit = Math.min(rows.length, 10);
  for (let i = 0; i < limit; i++) {
    const row = rows[i] || [];
    const nonEmpty = row.filter((c) => String(c ?? '').trim().length > 0);
    if (nonEmpty.length < 3) continue;
    let kwHits = 0;
    for (const cell of nonEmpty) {
      const up = String(cell).toUpperCase().trim();
      if (HEADER_KEYWORDS.some((kw) => up.includes(kw))) kwHits++;
    }
    const score = kwHits * 4 + nonEmpty.length;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function colMap(row: unknown[], headers: string[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (let i = 0; i < headers.length; i++) {
    const h = headers[i];
    if (h) obj[h] = row[i] ?? '';
  }
  return obj;
}

function pick(obj: Record<string, unknown>, ...keys: string[]): unknown {
  for (const k of keys) {
    if (obj[k] !== undefined && String(obj[k]).trim() !== '') return obj[k];
  }
  const objKeys = Object.keys(obj);
  for (const k of keys) {
    const match = objKeys.find((ok) => ok.includes(k));
    if (match && String(obj[match]).trim() !== '') return obj[match];
  }
  return '';
}

function classifySheet(name: string): { key: string; type: AssetType | null } {
  const u = name.toUpperCase();
  if (u.includes('1 PXING') || (u.includes('PXING') && !u.includes('DIAMOND'))) return { key: '1 PXING', type: 'PXING' };
  if (u.includes('DIAMOND')) return { key: '2 DIAMOND REGIS', type: 'DIAMOND' };
  if (u.includes('CROSS OVER') || u.includes('XOVER')) return { key: '3 CROSS OVER', type: 'CROSSOVER' };
  if (u.includes('CURVE')) return { key: '4 CURVE', type: 'CURVE' };
  if (u.includes('BRIDGE')) return { key: '5 BRIDGE', type: 'BRIDGE' };
  if (u.includes('LWR')) return { key: '6 LWR', type: 'LWR' };
  if (u.includes('SEJ')) return { key: '7 SEJ', type: 'SEJ' };
  if (u.includes('LVL XING') || u.includes('LEVEL CROSSING')) return { key: '8 LVL XING', type: 'LC' };
  if (u.includes('RAIL PAD')) return { key: '10 RAIL PAD', type: 'RAIL_PAD' };
  if (u.includes('9 RAIL') || u === 'RAIL') return { key: '9 RAIL', type: 'RAIL' };
  if (u.includes('LINER')) return { key: '11 LINER', type: 'LINER' };
  if (u.includes('FASTENING')) return { key: '12 FASTENING', type: 'FASTENING' };
  if (u.includes('SLEEPER')) return { key: '13 SLEEPER', type: 'SLEEPER' };
  if (u.includes('GLUED JOINT')) return { key: '14 GLUED JOINT', type: 'GLUED_JOINT' };
  if (u.includes('SAND HUMP')) return { key: '15 SAND HUMP', type: 'SAND_HUMP' };
  if (u.includes('OHE MAST') || u.includes('OHE')) return { key: '16 OHE MAST', type: 'OHE_MAST' };
  if (u.includes('PRIVATE SIDING') || u.includes('SIDING')) return { key: 'Private Siding', type: 'PRIVATE_SIDING' };
  return { key: name, type: null };
}

export async function parseAssetExcelFile(
  file: File,
  onProgress?: (msg: string, pct: number) => void
): Promise<AssetDatabase> {
  onProgress?.('Reading Excel workbook…', 10);
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array', cellDates: false });

  const records: AssetRecord[] = [];
  const sheetCounts: Record<string, number> = {};
  const totalSheets = wb.SheetNames.length;

  for (let sIdx = 0; sIdx < totalSheets; sIdx++) {
    const sheetName = wb.SheetNames[sIdx];
    const { key: sheetKey, type } = classifySheet(sheetName);
    if (!type) continue;
    onProgress?.(`Parsing ${sheetName}…`, 15 + Math.round((sIdx / totalSheets) * 80));

    const ws = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
    if (rows.length < 3) continue;

    const hdrIdx = detectHeaderRowIndex(rows);
    const headers = (rows[hdrIdx] || []).map((h) => String(h ?? '').toUpperCase().trim());

    // Special case: OHE MAST has a sub-header row (km / m) right below header row
    const startIdx =
      type === 'OHE_MAST' &&
      rows[hdrIdx + 1] &&
      String(rows[hdrIdx + 1]?.[4] ?? '').toLowerCase() === 'km'
        ? hdrIdx + 2
        : hdrIdx + 1;

    let count = 0;
    let lastSse = 'TKD';

    for (let r = startIdx; r < rows.length; r++) {
      const row = rows[r];
      if (!row || row.filter((c) => String(c ?? '').trim() !== '').length < 2) continue;

      if (type === 'OHE_MAST') {
        const lineRaw = String(row[2] ?? '').trim();
        const mastNo = numStr(row[3]);
        const km = numVal(row[4]);
        const m = numVal(row[5]) ?? 0;
        if (!mastNo || km === null) continue;
        const ch = getChainage(km, m);
        records.push({
          id: `ohe-${r}`,
          sheet: sheetKey,
          type: 'OHE_MAST',
          code: `${numStr(km)}/${mastNo}`,
          line: normalizeLineCode(lineRaw),
          lineRaw,
          station: inferStationFromKm(ch),
          kmFrom: ch,
          kmTo: ch,
          kmLabel: `${numStr(km)}/${mastNo} (${numStr(m)}m)`,
          title: `Mast ${numStr(km)}/${mastNo}`,
          detail: `Chainage Km ${numStr(km)} + ${numStr(m)}m | ${lineRaw}`,
          meta: { mastNo, km: numStr(km), m: numStr(m) },
        });
        count++;
        continue;
      }

      const d = colMap(row, headers);

      if (type === 'PXING') {
        const pno = String(pick(d, 'PXING NO.', 'PXING NO')).trim();
        if (!pno) continue;
        const km = pick(d, 'KM');
        const m = pick(d, 'M');
        const ch = getChainage(km, m);
        const lineRaw = String(pick(d, 'LINE', 'LINE TYPE')).trim();
        const stn = String(pick(d, 'OPERATING STATION', 'STATION')).trim() || inferStationFromKm(ch);
        const angle = excelAngleToStr(pick(d, 'ANGLE'));
        const layout = String(pick(d, 'LAYOUT')).trim();
        const gmt = numStr(pick(d, 'GMT CARRIED', 'GMT'));
        const xgrade = String(pick(d, 'CROSSING GRADE')).trim();
        records.push({
          id: `px-${r}`, sheet: sheetKey, type, code: pno,
          line: normalizeLineCode(lineRaw), lineRaw, station: stn,
          kmFrom: ch, kmTo: ch, kmLabel: fmtKm(km, m),
          title: `Pt ${pno}`,
          detail: [layout, angle, xgrade, gmt ? `GMT ${gmt}` : ''].filter(Boolean).join(' | '),
          meta: { layout, angle, gmt, radius: numStr(pick(d, 'RADIUS OF TURN-OUT')), speed: numStr(pick(d, 'SPEED OVER PXING')) },
        });
        count++;
      } else if (type === 'DIAMOND') {
        const pno = String(pick(d, 'PXING NO.', 'PXING NO')).trim();
        if (!pno) continue;
        const km = pick(d, 'LINE 1: KM');
        const m = pick(d, 'LINE 1: MET');
        const ch = getChainage(km, m);
        const lineRaw = String(pick(d, 'LINE 1: LINE/LOOPLINE')).trim();
        records.push({
          id: `dm-${r}`, sheet: sheetKey, type, code: pno,
          line: normalizeLineCode(lineRaw), lineRaw,
          station: String(pick(d, 'LINE 1: SECTION/STATION')).trim() || 'TKD',
          kmFrom: ch, kmTo: ch, kmLabel: fmtKm(km, m),
          title: `Diamond ${pno}`,
          detail: [lineRaw, String(pick(d, 'ACUTE XING 1')).trim()].filter(Boolean).join(' | '),
          meta: {},
        });
        count++;
      } else if (type === 'CROSSOVER') {
        const name = String(pick(d, 'CROSS OVER NAME', 'CROSS OVER NO.')).trim();
        if (!name) continue;
        const stn = String(pick(d, 'OPT. STATION', 'STATION')).trim();
        records.push({
          id: `xo-${r}`, sheet: sheetKey, type, code: name,
          line: 'ALL', lineRaw: String(pick(d, 'DIRECTION')).trim(), station: stn,
          kmFrom: null, kmTo: null, kmLabel: `${stn} Yard`,
          title: `X-Over ${name}`,
          detail: `${pick(d, 'FIRST TURNOUT')} - ${pick(d, 'SECOND TURNOUT')} | ${pick(d, 'DIRECTION')} | ${numStr(pick(d, 'LENGTH'))}m`,
          meta: { t1: String(pick(d, 'FIRST TURNOUT')), t2: String(pick(d, 'SECOND TURNOUT')) },
        });
        count++;
      } else if (type === 'CURVE') {
        const cno = String(pick(d, 'CURVE NO')).trim();
        if (!cno) continue;
        const ch1 = getChainage(pick(d, 'KM FROM'), pick(d, 'MET FROM'));
        const ch2 = getChainage(pick(d, 'KM TO'), pick(d, 'MET TO')) ?? ch1;
        const lineRaw = String(pick(d, 'LINE')).trim();
        records.push({
          id: `cv-${r}`, sheet: sheetKey, type, code: cno,
          line: normalizeLineCode(lineRaw), lineRaw,
          station: String(pick(d, 'STATION')).trim() || inferStationFromKm(ch1),
          kmFrom: ch1, kmTo: ch2,
          kmLabel: `${fmtKm(pick(d, 'KM FROM'), pick(d, 'MET FROM'))} to ${fmtKm(pick(d, 'KM TO'), pick(d, 'MET TO'))}`,
          title: `Curve ${cno}`,
          detail: `Deg ${numStr(pick(d, 'DEGREE'))}° | R=${numStr(pick(d, 'RADIUS OF CURVE'))}m | V=${numStr(pick(d, 'DESIGN VERSINE'))}mm | SE=${numStr(pick(d, 'SUPER ELEVATION'))}mm`,
          meta: { degree: numStr(pick(d, 'DEGREE')), radius: numStr(pick(d, 'RADIUS OF CURVE')), versine: numStr(pick(d, 'DESIGN VERSINE')), se: numStr(pick(d, 'SUPER ELEVATION')) },
        });
        count++;
      } else if (type === 'BRIDGE') {
        const bno = String(pick(d, 'BRIDGE NO.')).trim();
        if (!bno) continue;
        const ch1 = getChainage(pick(d, 'KM FROM'), pick(d, 'MET FROM'));
        const ch2 = getChainage(pick(d, 'KM TO'), pick(d, 'MET TO')) ?? ch1;
        const bu = bno.toUpperCase();
        const ln: LineKey | 'ALL' =
          bu.includes('UP') ? 'UP' : bu.includes('DN') ? 'DN' : bu.includes('III') || bu.includes('3RD') ? '3RD' : bu.includes('IV') || bu.includes('4TH') ? '4TH' : 'ALL';
        const cat = String(pick(d, 'BRIDGE CATEGORY')).trim();
        const btype = String(pick(d, 'BRIDGE TYPE')).trim();
        const spans = numStr(pick(d, 'NO OF SPANS'));
        records.push({
          id: `br-${r}`, sheet: sheetKey, type, code: bno,
          line: ln, lineRaw: ln === 'ALL' ? `${numStr(pick(d, 'NO OF LINES'))} Lines` : ln,
          station: String(pick(d, 'STATION')).trim() || inferStationFromKm(ch1),
          kmFrom: ch1, kmTo: ch2, kmLabel: fmtKm(pick(d, 'KM FROM'), pick(d, 'MET FROM')),
          title: `Br. ${bno}`,
          detail: `${cat} | ${btype} | ${spans} Span(s) | HFL: ${numStr(pick(d, 'HFL')) || 'N/A'}`,
          meta: { category: cat, bridgeType: btype, spans, dangerLevel: numStr(pick(d, 'DANGER LEVEL')), hfl: numStr(pick(d, 'HFL')) },
        });
        count++;
      } else if (type === 'LWR') {
        const lno = String(pick(d, 'LWR NO.')).trim();
        if (!lno) continue;
        const ch1 = getChainage(pick(d, 'KM FROM'), pick(d, 'MET FROM'));
        const ch2 = getChainage(pick(d, 'KM TO'), pick(d, 'MET TO')) ?? ch1;
        const lineRaw = String(pick(d, 'LINE')).trim();
        records.push({
          id: `lwr-${r}`, sheet: sheetKey, type, code: lno,
          line: normalizeLineCode(lineRaw), lineRaw,
          station: String(pick(d, 'STATION')).trim() || inferStationFromKm(ch1),
          kmFrom: ch1, kmTo: ch2,
          kmLabel: `${fmtKm(pick(d, 'KM FROM'), pick(d, 'MET FROM'))} to ${fmtKm(pick(d, 'KM TO'), pick(d, 'MET TO'))}`,
          title: `LWR ${lno}`,
          detail: `${pick(d, 'RAIL SECTION')} | ${pick(d, 'SLEEPER TYPE')} ${numStr(pick(d, 'SLEEPER DENSITY'))} | Td=${numStr(pick(d, 'DESTRESSING TEMP'))}°C`,
          meta: { railSection: String(pick(d, 'RAIL SECTION')), density: numStr(pick(d, 'SLEEPER DENSITY')), td: numStr(pick(d, 'DESTRESSING TEMP')) },
        });
        count++;
      } else if (type === 'SEJ') {
        const sno = numStr(pick(d, 'SEJ NO.'));
        if (!sno) continue;
        const ch = getChainage(pick(d, 'KM FROM'), pick(d, 'MET FROM'));
        const lineRaw = String(pick(d, 'LINE')).trim();
        records.push({
          id: `sej-${r}`, sheet: sheetKey, type, code: sno,
          line: normalizeLineCode(lineRaw), lineRaw,
          station: String(pick(d, 'STATION')).trim() || inferStationFromKm(ch),
          kmFrom: ch, kmTo: ch, kmLabel: fmtKm(pick(d, 'KM FROM'), pick(d, 'MET FROM')),
          title: `SEJ ${sno}`,
          detail: `${pick(d, 'RAIL SECTION')} | ${pick(d, 'DRAWING NO')} | T0=${numStr(pick(d, 'LAYING RAIL TEMP'))}°C | Gap=${numStr(pick(d, 'INITIAL GAP AT LAYING'))}mm`,
          meta: { drawing: String(pick(d, 'DRAWING NO')), temp: numStr(pick(d, 'LAYING RAIL TEMP')), gap: numStr(pick(d, 'INITIAL GAP AT LAYING')) },
        });
        count++;
      } else if (type === 'LC') {
        const lno = numStr(pick(d, 'LEVEL CROSSING NO.'));
        if (!lno) continue;
        const loc = String(pick(d, 'LOCATION')).trim();
        const match = loc.match(/(\d{4})\s*km\s*(\d+)\s*m/i);
        const ch = match ? getChainage(match[1], match[2]) : null;
        records.push({
          id: `lc-${r}`, sheet: sheetKey, type, code: lno,
          line: 'ALL', lineRaw: 'All 4 Lines',
          station: String(pick(d, 'CONNECTED STATION', 'STATION')).trim() || inferStationFromKm(ch),
          kmFrom: ch, kmTo: ch, kmLabel: match ? `${match[1]}/${match[2]}m` : loc.slice(0, 30),
          title: `LC No. ${lno}`,
          detail: `Class ${pick(d, 'CLASS')} | TVU ${numStr(pick(d, 'TVU'))} | Int:${pick(d, 'IS INTERLOCKED')} | ${pick(d, 'ROAD SURFACE')} | Gatemen: ${numStr(pick(d, 'GATEMAN COUNT'))}`,
          meta: { class: String(pick(d, 'CLASS')), tvu: numStr(pick(d, 'TVU')), interlocked: String(pick(d, 'IS INTERLOCKED')), road: String(pick(d, 'ROAD SURFACE')), gatemen: numStr(pick(d, 'GATEMAN COUNT')) },
        });
        count++;
      } else if (type === 'GLUED_JOINT') {
        const ch = getChainage(pick(d, 'KM FROM'), pick(d, 'MET FROM'));
        if (ch === null) continue;
        const gjno = numStr(pick(d, 'GLUED JOINT NO')) || `GJ-${r}`;
        const lineRaw = String(pick(d, 'LINE')).trim();
        records.push({
          id: `gj-${r}`, sheet: sheetKey, type, code: gjno,
          line: normalizeLineCode(lineRaw), lineRaw,
          station: String(pick(d, 'STATION')).trim() || inferStationFromKm(ch),
          kmFrom: ch, kmTo: ch, kmLabel: fmtKm(pick(d, 'KM FROM'), pick(d, 'MET FROM')),
          title: `GJ ${gjno} (${pick(d, 'LR/RR')})`,
          detail: `${pick(d, 'RAIL SECTION')} | ${pick(d, 'MANUFACTURED BY')} | GMT ${numStr(pick(d, 'GMT CARRIED'))}`,
          meta: { rail: String(pick(d, 'LR/RR')), mfg: String(pick(d, 'MANUFACTURED BY')) },
        });
        count++;
      } else if (type === 'SAND_HUMP') {
        const stn = String(pick(d, 'STATION')).trim();
        if (!stn) continue;
        const lineRaw = String(pick(d, 'LINE')).trim();
        const code = String(pick(d, 'SAND HUMP ON TURN OUT')).trim() || stn;
        records.push({
          id: `sh-${r}`, sheet: sheetKey, type, code,
          line: 'LOOP', lineRaw, station: stn, kmFrom: null, kmTo: null,
          kmLabel: `${stn} (${lineRaw})`,
          title: `Sand Hump ${code}`,
          detail: `${pick(d, 'RAIL SECTION')} | ${pick(d, 'SLEEPER TYPE')} (${numStr(pick(d, 'SLEEPER DENSITY'))})`,
          meta: {},
        });
        count++;
      } else if (type === 'PRIVATE_SIDING') {
        const name = String(pick(d, 'SIDING NAME')).trim();
        if (!name) continue;
        const sse = String(pick(d, 'SSES')).trim();
        if (sse) lastSse = sse;
        const yard = String(pick(d, 'YARD')).trim();
        const fit = String(pick(d, 'FIT')).trim() || 'Fit';
        const lastAden = excelDateToStr(pick(d, 'LAST DATE OF INSP. ADEN'));
        records.push({
          id: `ps-${r}`, sheet: sheetKey, type, code: name,
          line: 'LOOP', lineRaw: `${yard} Yard`, station: yard, kmFrom: null, kmTo: null,
          kmLabel: `${yard} Yard`,
          title: `Siding: ${name}`,
          detail: `${yard} | ${numStr(pick(d, 'NO. OF LINES'))} Line(s) | ${fit} | Last ADEN: ${lastAden} | ${pick(d, 'REMARKS')}`,
          meta: { yard, sse: lastSse, fit, lastAden },
        });
        count++;
      } else {
        // RAIL, RAIL_PAD, LINER, FASTENING, SLEEPER
        const ch1 = getChainage(pick(d, 'FROM KM', 'KM FROM'), pick(d, 'FROM MET', 'MET FROM'));
        const ch2 = getChainage(pick(d, 'TO KM', 'KM TO'), pick(d, 'TO MET', 'MET TO')) ?? ch1;
        if (ch1 === null) continue;
        const lineRaw = String(pick(d, 'LINE')).trim();
        const label =
          type === 'RAIL' ? `${pick(d, 'RAIL SECTION')} (${pick(d, 'GRADE OF STEEL')})` :
          type === 'RAIL_PAD' ? String(pick(d, 'RAILPAD TYPE')) :
          type === 'LINER' ? String(pick(d, 'LINER TYPE')) :
          type === 'FASTENING' ? String(pick(d, 'FASTENING TYPE')) :
          String(pick(d, 'SLEEPER TYPE'));
        records.push({
          id: `${type}-${r}`, sheet: sheetKey, type, code: label || type,
          line: normalizeLineCode(lineRaw), lineRaw,
          station: String(pick(d, 'STATION')).trim() || inferStationFromKm(ch1),
          kmFrom: ch1, kmTo: ch2,
          kmLabel: `${fmtKm(pick(d, 'FROM KM', 'KM FROM'), pick(d, 'FROM MET', 'MET FROM'))}`,
          title: `${type.replace('_', ' ')} ${label}`.trim(),
          detail: `${lineRaw} | ${numStr(pick(d, 'LENGTH'))} km`,
          meta: {},
        });
        count++;
      }
    }

    sheetCounts[sheetKey] = count;
  }

  onProgress?.('Done! Saving offline…', 100);
  return {
    source: file.name,
    division: 'DLI / Northern Railway',
    section: 'MTJ-OKA (Km 1479 - 1518)',
    loadedAt: new Date().toISOString().slice(0, 10),
    sheetCounts,
    records,
  };
}
