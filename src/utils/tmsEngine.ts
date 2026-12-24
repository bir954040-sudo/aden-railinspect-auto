import { LINE_MAP, PRIORITY_META } from '../data/constants';
import type { AssetRecord, InspectionHeader, InspectionPoint, LineKey, PriorityLevel } from '../types';

/**
 * Strips emojis, markdown tokens, curly quotes, and unsupported TMS symbols
 * so text pastes 100% cleanly into Indian Railways TMS input boxes.
 */
export function sanitizeTmsText(input: string): string {
  return input
    // Remove emojis, pictographs, and variation selectors cleanly
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[\uFE00-\uFE0F\u200D]/g, '')
    // Normalize smart quotes / dashes
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    // Remove markdown formatting chars (*, _, `, #, ~)
    .replace(/[*_`#~|<>]/g, '')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    .trim();
}

export function computeTargetDate(baseDateStr: string, priority: PriorityLevel): string {
  const days = PRIORITY_META[priority].days;
  const base = baseDateStr ? new Date(baseDateStr + 'T00:00:00') : new Date();
  if (Number.isNaN(base.getTime())) return baseDateStr;
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

export function suggestActionBy(kmNumeric?: number, defaultVal?: string): string {
  if (defaultVal && (defaultVal.includes('S&T') || defaultVal.includes('TRD') || defaultVal.includes('Bridge') || defaultVal.includes('Works') || defaultVal.includes('Private'))) {
    return defaultVal;
  }
  if (kmNumeric !== undefined && Number.isFinite(kmNumeric)) {
    if (kmNumeric < 1495) return 'SSE/P.Way/PWL';
    if (kmNumeric < 1509) return 'SSE/P.Way/FDB';
    return 'SSE/P.Way/TKD';
  }
  return defaultVal || 'SSE/P.Way/FDB';
}

export function extractKmNumeric(loc: string): number | undefined {
  const m = loc.match(/(\d{4})(?:[/.](\d{1,4}))?/);
  if (!m) return undefined;
  const km = Number(m[1]);
  const sub = m[2] ? Number(m[2]) / (m[2].length <= 2 ? 100 : 1000) : 0;
  return Number.isFinite(km) ? km + sub : undefined;
}

export function stepLocationMast(location: string, delta: number): string {
  // Pattern: 1498/4 or Km 1498/12 or 1498/4m
  const match = location.match(/(.*?)(\d{3,4})([/-])(\d+)(m?)(.*)/i);
  if (match) {
    const [, prefix, km, sep, mastStr, mSuffix, rest] = match;
    const stepBase = parseInt(mastStr, 10);
    if (Number.isFinite(stepBase)) {
      const next = Math.max(0, stepBase + delta);
      return `${prefix}${km}${sep}${next}${mSuffix}${rest}`;
    }
  }
  // If just a Km number like "1498" -> append "/2"
  const kmOnly = location.match(/(.*?)(\d{3,4})(\s*)$/);
  if (kmOnly) {
    const nextMast = Math.max(0, delta > 0 ? delta : 0);
    return `${kmOnly[1]}${kmOnly[2]}/${nextMast}`;
  }
  return location;
}

export function fillTemplatePlaceholders(
  templateText: string,
  params: {
    km?: string;
    kmEnd?: string;
    pointNo?: string;
    curveNo?: string;
    bridgeNo?: string;
    sejNo?: string;
    lwrNo?: string;
    lcNo?: string;
    station?: string;
    mast?: string;
    no?: string;
    sidingName?: string;
    yard?: string;
  }
): string {
  let out = templateText;
  const kmClean = (params.km || '____').replace(/^Km\s*/i, '').trim();
  const kmEndClean = params.kmEnd ? params.kmEnd.replace(/^Km\s*/i, '').trim() : '';
  const hasAssetPrefix = /^(Point|Bridge|LC|SEJ|LWR|Curve|GJ|OHE|Sand Hump)/i.test(kmClean);

  if (out.includes('Km [Km] to [Km]')) {
    out = out.replace('Km [Km] to [Km]', hasAssetPrefix ? `${kmClean} to ${kmEndClean || kmClean}` : `Km ${kmClean} to ${kmEndClean || kmClean}`);
  } else if (kmEndClean && out.includes('Km [Km]')) {
    out = out.replace('Km [Km]', hasAssetPrefix ? `${kmClean} to ${kmEndClean}` : `Km ${kmClean} to ${kmEndClean}`);
  } else if (hasAssetPrefix && out.includes('Km [Km]')) {
    out = out.replace('Km [Km]', kmClean);
  }

  out = out
    .replace(/\[Km\]/g, kmClean)
    .replace(/\[Point No\.\]/g, params.pointNo || kmClean)
    .replace(/\[Curve No\.\]/g, params.curveNo || kmClean)
    .replace(/\[Bridge No\.\]/g, params.bridgeNo || kmClean)
    .replace(/\[SEJ No\.\]/g, params.sejNo || kmClean)
    .replace(/\[LWR No\.\]/g, params.lwrNo || kmClean)
    .replace(/\[LC No\.\]/g, params.lcNo || kmClean)
    .replace(/\[Station\]/g, params.station || 'section')
    .replace(/\[Mast\]/g, params.mast || kmClean)
    .replace(/\[No\.\]/g, params.no || kmClean)
    .replace(/\[Siding Name\]/g, params.sidingName || 'Private Siding')
    .replace(/\[Yard\]/g, params.yard || params.station || 'Yard');

  return sanitizeTmsText(out);
}

export function formatFullPointForTms(pt: InspectionPoint): string {
  const lineShort = LINE_MAP[pt.line].shortLabel;
  const loc = pt.isRange && pt.locationEnd ? `${pt.location} to ${pt.locationEnd}` : pt.location;
  return sanitizeTmsText(
    `${pt.srNo}. [${lineShort} Line | ${loc}] ${pt.observation} (Priority: ${pt.priority}, Target: ${pt.targetDate}, Action: ${pt.actionBy})`
  );
}

export function formatCompactTmsRemark(pt: InspectionPoint): string {
  return sanitizeTmsText(pt.observation);
}

export function formatLocationForTms(pt: InspectionPoint): string {
  const loc = pt.isRange && pt.locationEnd ? `${pt.location} to ${pt.locationEnd}` : pt.location;
  return sanitizeTmsText(loc);
}

export interface TopicGroup {
  topicKey: string;
  category: string;
  priority: PriorityLevel;
  actionBy: string;
  targetDate: string;
  pointIds: string[];
  locations: string[];
  count: number;
  combinedText: string;
  allCopied: boolean;
}

export function groupPointsByTopic(points: InspectionPoint[], line: LineKey): TopicGroup[] {
  const map = new Map<string, InspectionPoint[]>();
  for (const pt of points) {
    const key = pt.topicKey || pt.category || 'General';
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(pt);
  }

  const lineLabel = LINE_MAP[line].label;
  const groups: TopicGroup[] = [];

  for (const [topicKey, list] of map.entries()) {
    const locs = list.map((p) => (p.isRange && p.locationEnd ? `${p.location}-${p.locationEnd}` : p.location));
    const highestPriority: PriorityLevel =
      list.some((p) => p.priority === 'Safety') ? 'Safety' :
      list.some((p) => p.priority === 'Urgent') ? 'Urgent' : 'Normal';
    const actionBy = list[0].actionBy;
    const earliestTarget = list.map((p) => p.targetDate).sort()[0] || list[0].targetDate;

    const combinedText =
      list.length === 1
        ? sanitizeTmsText(`${list[0].observation} (${lineLabel})`)
        : sanitizeTmsText(
            `${topicKey} observed at ${locs.join(', ')} (${lineLabel}). ${actionBy} to attend and report compliance.`
          );

    groups.push({
      topicKey,
      category: list[0].category,
      priority: highestPriority,
      actionBy,
      targetDate: earliestTarget,
      pointIds: list.map((p) => p.id),
      locations: locs,
      count: list.length,
      combinedText,
      allCopied: list.every((p) => p.copiedToTms),
    });
  }

  return groups;
}

export function filterAssetsByLineAndRange(
  records: AssetRecord[],
  activeLine: LineKey,
  kmFrom: number,
  kmTo: number
): AssetRecord[] {
  const minKm = Math.min(kmFrom, kmTo) - 0.1;
  const maxKm = Math.max(kmFrom, kmTo) + 0.999;

  return records.filter((rec) => {
    // Strict line isolation!
    if (activeLine === 'LOOP') {
      if (rec.line !== 'LOOP' && rec.line !== 'ALL') return false;
    } else {
      if (rec.line !== activeLine && rec.line !== 'ALL') return false;
    }

    // Km range filter (keep non-km assets like crossovers/sidings/sand humps when LOOP active or matching stations)
    if (rec.kmFrom === null) {
      return activeLine === 'LOOP' || rec.type === 'PRIVATE_SIDING' || rec.type === 'SAND_HUMP';
    }
    const rStart = rec.kmFrom;
    const rEnd = rec.kmTo ?? rec.kmFrom;
    return rEnd >= minKm && rStart <= maxKm;
  });
}

export function formatWhatsAppNote(
  header: InspectionHeader,
  linesToInclude: LineKey[],
  allLines: Record<LineKey, InspectionPoint[]>
): string {
  const blocks: string[] = [];
  blocks.push('NORTHERN RAILWAY - DELHI DIVISION');
  blocks.push(`Office of ${header.official} | Insp. Note: ${header.noteRef}`);
  blocks.push(`Date: ${header.date} ${header.time} | Section: ${header.fromStation}-${header.toStation} (Km ${header.kmFrom}-${header.kmTo})`);
  blocks.push(`Accompanied by: ${[header.sseName, header.jeName].filter(Boolean).join(', ')}`);
  const extra = [
    header.seasonMode && header.seasonMode !== 'General' ? `Season: ${header.seasonMode}` : '',
    header.railTemp ? `Rail Temp: ${header.railTemp}` : '',
    header.trolleyPermit ? `Permit: ${header.trolleyPermit}` : '',
    header.trainNo ? `Train/Loco: ${header.trainNo}` : '',
    header.cautionOrderNo ? `T/409: ${header.cautionOrderNo}` : '',
    header.mps ? `MPS: ${header.mps}` : '',
    header.overallRiding ? `Riding: ${header.overallRiding}` : '',
  ].filter(Boolean).join(' | ');
  if (extra) blocks.push(extra);
  blocks.push('--------------------------------');

  for (const lk of linesToInclude) {
    const pts = allLines[lk] || [];
    if (pts.length === 0) continue;
    blocks.push('');
    blocks.push(`[${LINE_MAP[lk].label.toUpperCase()} - ${pts.length} Point(s)]`);
    for (const pt of pts) {
      const loc = pt.isRange && pt.locationEnd ? `${pt.location} to ${pt.locationEnd}` : pt.location;
      blocks.push(`${pt.srNo}. (${loc}) ${sanitizeTmsText(pt.observation)} [${pt.priority} | ${pt.actionBy} | Due: ${pt.targetDate}]`);
    }
  }

  blocks.push('');
  blocks.push('--------------------------------');
  if (header.appreciationNote) blocks.push(`Remark: ${sanitizeTmsText(header.appreciationNote)}`);
  blocks.push(`Compliance report of above points to be submitted within ${header.complianceDays || '07'} days on TMS portal.`);
  blocks.push('C/- 1. Sr. DEN/DEN (DLI) for info  2. SSE/JE P.Way for compliance');

  return blocks.join('\n');
}
