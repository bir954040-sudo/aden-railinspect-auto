import { MODULE_MAP } from '../data/constants';
import { TEMPLATE_BY_ID } from '../data/tmsDeficiencies';
import type {
  AssetRecord,
  InspectionHeader,
  InspectionModuleId,
  InspectionPoint,
  LineKey,
} from '../types';
import {
  computeTargetDate,
  extractKmNumeric,
  fillTemplatePlaceholders,
  filterAssetsByLineAndRange,
  suggestActionBy,
} from './tmsEngine';

function pickFirst<T>(arr: T[], idx = 0): T | undefined {
  if (!arr.length) return undefined;
  return arr[idx % arr.length];
}

export function generateAutoFillPoints(params: {
  line: LineKey;
  header: InspectionHeader;
  assets: AssetRecord[];
  moduleId: InspectionModuleId;
  startSrNo: number;
}): InspectionPoint[] {
  const { line, header, assets, moduleId, startSrNo } = params;
  const mod = MODULE_MAP[moduleId];
  const matched = filterAssetsByLineAndRange(assets, line, header.kmFrom, header.kmTo);

  const byType = (t: AssetRecord['type']) => matched.filter((a) => a.type === t);
  const pxings = byType('PXING');
  const curves = byType('CURVE');
  const bridges = byType('BRIDGE');
  const sejs = byType('SEJ');
  const lwrs = byType('LWR');
  const lcs = byType('LC');
  const gjs = byType('GLUED_JOINT');
  const masts = byType('OHE_MAST');
  const sidings = byType('PRIVATE_SIDING');
  const sandHumps = byType('SAND_HUMP');

  const nowIso = new Date().toISOString();
  const points: InspectionPoint[] = [];

  const mastAt = (i: number) => {
    const m = pickFirst(masts, i * 3 + 1);
    if (m) return `Km ${m.code}`;
    const km = Math.min(header.kmTo, header.kmFrom + i);
    return `Km ${km}/${(i * 2 + 2) % 24}`;
  };

  mod.defaultTemplateIds.forEach((tplId, idx) => {
    const tpl = TEMPLATE_BY_ID[tplId];
    if (!tpl) return;

    let location = mastAt(idx);
    let rawKm = location.replace(/^Km\s*/i, '');
    let assetCode: string | undefined;
    let assetType: AssetRecord['type'] | undefined;
    let station = header.fromStation;
    let pNo = '';
    let cNo = '';
    let bNo = '';
    let sNo = '';
    let lNo = '';
    let lcNo = '';
    let sidingName = '';
    let yard = '';
    let noStr = String(14 + (idx % 12));

    if (tpl.assetTypes?.includes('PXING') && pxings.length) {
      const a = pickFirst(pxings, idx)!;
      location = `Point No. ${a.code} (${a.station})`;
      rawKm = a.kmLabel || `${header.kmFrom}`;
      pNo = a.code;
      station = a.station;
      assetCode = a.code;
      assetType = 'PXING';
    } else if (tpl.assetTypes?.includes('CURVE') && curves.length) {
      const a = pickFirst(curves, idx)!;
      rawKm = a.kmLabel.split(' to ')[0].replace(/^Km\s*/i, '');
      location = `Curve No. ${a.code} (Km ${rawKm})`;
      cNo = a.code;
      station = a.station;
      assetCode = a.code;
      assetType = 'CURVE';
    } else if (tpl.assetTypes?.includes('BRIDGE') && bridges.length) {
      const a = pickFirst(bridges, idx)!;
      rawKm = a.kmLabel.replace(/^Km\s*/i, '');
      location = `Bridge No. ${a.code} (Km ${rawKm})`;
      bNo = a.code;
      station = a.station;
      assetCode = a.code;
      assetType = 'BRIDGE';
    } else if (tpl.assetTypes?.includes('SEJ') && sejs.length) {
      const a = pickFirst(sejs, idx)!;
      rawKm = a.kmLabel.replace(/^Km\s*/i, '');
      location = `SEJ No. ${a.code} (Km ${rawKm})`;
      sNo = a.code;
      station = a.station;
      assetCode = a.code;
      assetType = 'SEJ';
    } else if (tpl.assetTypes?.includes('LWR') && lwrs.length) {
      const a = pickFirst(lwrs, idx)!;
      rawKm = a.kmLabel.split(' to ')[0].replace(/^Km\s*/i, '');
      location = `LWR No. ${a.code} (Km ${rawKm})`;
      lNo = a.code;
      station = a.station;
      assetCode = a.code;
      assetType = 'LWR';
    } else if (tpl.assetTypes?.includes('LC') && lcs.length) {
      const a = pickFirst(lcs, idx)!;
      rawKm = a.kmLabel.replace(/^Km\s*/i, '');
      location = `LC No. ${a.code} (Km ${rawKm})`;
      lcNo = a.code;
      station = a.station;
      assetCode = a.code;
      assetType = 'LC';
    } else if (tpl.assetTypes?.includes('GLUED_JOINT') && gjs.length) {
      const a = pickFirst(gjs, idx)!;
      rawKm = a.kmLabel.replace(/^Km\s*/i, '');
      location = `GJ No. ${a.code} (Km ${rawKm})`;
      noStr = a.code;
      station = a.station;
      assetCode = a.code;
      assetType = 'GLUED_JOINT';
    } else if (tpl.assetTypes?.includes('OHE_MAST') && masts.length) {
      const a = pickFirst(masts, idx * 4)!;
      location = `OHE Mast ${a.code}`;
      rawKm = a.code;
      assetCode = a.code;
      assetType = 'OHE_MAST';
    } else if (tpl.assetTypes?.includes('PRIVATE_SIDING') && sidings.length) {
      const a = pickFirst(sidings, idx)!;
      location = `${a.code} Siding (${a.station} Yard)`;
      rawKm = `${a.station} Yard`;
      sidingName = a.code;
      yard = a.station;
      station = a.station;
      assetCode = a.code;
      assetType = 'PRIVATE_SIDING';
    } else if (tpl.assetTypes?.includes('SAND_HUMP') && sandHumps.length) {
      const a = pickFirst(sandHumps, 0)!;
      location = `Sand Hump ${a.code} (${a.station})`;
      rawKm = a.station;
      station = a.station;
      assetCode = a.code;
      assetType = 'SAND_HUMP';
    } else if (tpl.id === 118) {
      location = `${header.sseName || 'SSE/P.Way'} Office (${header.fromStation})`;
      rawKm = `${header.fromStation}`;
    }

    const obs = fillTemplatePlaceholders(tpl.text, {
      km: rawKm,
      kmEnd: tpl.id === 18 ? `${Math.min(header.kmTo, header.kmFrom + idx + 1)}/12` : undefined,
      pointNo: pNo || `${header.fromStation}/101`,
      curveNo: cNo || '1/UP',
      bridgeNo: bNo || `${header.kmFrom}/1`,
      sejNo: sNo || `SEJ-${idx + 1}`,
      lwrNo: lNo || `LWR-${idx + 1}`,
      lcNo: lcNo || '571',
      station,
      mast: assetCode || rawKm,
      no: noStr,
      sidingName: sidingName || 'CONCOR',
      yard: yard || header.fromStation,
    });

    const kmNum = extractKmNumeric(location);
    points.push({
      id: `auto-${Date.now()}-${line}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      line,
      srNo: startSrNo + points.length,
      category: tpl.category,
      topicKey: tpl.topicKey,
      location,
      kmNumeric: kmNum,
      assetCode,
      assetType,
      observation: obs,
      priority: tpl.defaultPriority,
      targetDate: computeTargetDate(header.date, tpl.defaultPriority),
      actionBy: suggestActionBy(kmNum, tpl.defaultActionBy),
      status: 'Pending',
      photos: [],
      createdAt: nowIso,
      sourceModule: moduleId,
    });
  });

  return points;
}
