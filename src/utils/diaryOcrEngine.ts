import { TMS_DEFICIENCIES } from '../data/tmsDeficiencies';
import type { AssetType, LineKey, PriorityLevel } from '../types';
import {
  computeTargetDate,
  extractKmNumeric,
  sanitizeTmsText,
  suggestActionBy,
} from './tmsEngine';
import { parseVoiceTranscript } from './voiceParser';

export interface DiaryDraftPoint {
  id: string;
  selected: boolean;
  line: LineKey;
  location: string;
  locationEnd?: string;
  isRange?: boolean;
  observation: string;
  topicKey: string;
  category: string;
  priority: PriorityLevel;
  targetDate: string;
  actionBy: string;
  assetCode?: string;
  assetType?: AssetType;
}

export interface DiaryExtractionResult {
  engine: 'gemini' | 'tesseract' | 'text';
  rawText: string;
  points: DiaryDraftPoint[];
  summary?: string;
}

/**
 * Resizes an image file and optionally applies crisp grayscale + contrast enhancement
 * so handwritten ink on ruled diary pages becomes significantly easier to read.
 */
export async function preprocessDiaryImage(
  file: File,
  enhanceContrast: boolean
): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  const srcUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not load selected image'));
    el.src = srcUrl;
  });

  const maxDim = 1600;
  let w = img.width;
  let h = img.height;
  if (w > maxDim || h > maxDim) {
    const scale = maxDim / Math.max(w, h);
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  if (enhanceContrast) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    // Simple high-contrast luminance boost to fade faint ruled lines & sharpen dark ink
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      let val = (lum - 128) * 1.45 + 138;
      if (val > 222) val = 255;
      else if (val < 65) val = 0;
      val = Math.max(0, Math.min(255, val));
      d[i] = val;
      d[i + 1] = val;
      d[i + 2] = val;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const mimeType = 'image/jpeg';
  const dataUrl = canvas.toDataURL(mimeType, 0.88);
  const base64 = dataUrl.split(',')[1] || '';
  return { dataUrl, base64, mimeType };
}

/**
 * Expands common Indian Railways P-Way diary shorthand & Hinglish abbreviations
 * before feeding lines into the template matcher.
 */
function expandPwayShorthand(line: string): string {
  return line
    .replace(/\bLP\b/gi, 'loose packing')
    .replace(/\bblst\b/gi, 'ballast deficiency')
    .replace(/\bshldr\b/gi, 'shoulder ballast')
    .replace(/\bveg\b/gi, 'vegetation')
    .replace(/\bdrn\b/gi, 'drainage choked')
    .replace(/\bbr\.?\b/gi, 'Bridge')
    .replace(/\bpt\.?\b/gi, 'Point')
    .replace(/\bcv\.?\b/gi, 'Curve')
    .replace(/\bgj\.?\b/gi, 'glued joint')
    .replace(/\bwl\b/gi, 'whistle board')
    .replace(/\bck\b/gi, 'check rail')
    .replace(/\bdef\.?\b/gi, 'deficiency')
    .replace(/\bmiss\.?\b/gi, 'missing')
    .replace(/\bdmg\.?\b/gi, 'damaged')
    .replace(/\bchkd\b/gi, 'checked')
    .replace(/\bf\/b\b/gi, 'fish bolt')
    .replace(/\bf\/p\b/gi, 'fish plate')
    .replace(/\bcln\b/gi, 'clean')
    .replace(/\boil\b/gi, 'oiling')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectLineFromText(text: string, fallback: LineKey): LineKey {
  const u = text.toUpperCase();
  if (/\b(3RD|III|IIIRD|THIRD)\s*(LINE|LN)?\b/.test(u)) return '3RD';
  if (/\b(4TH|IV|IVTH|FOURTH)\s*(LINE|LN)?\b/.test(u)) return '4TH';
  if (/\b(LOOP|YARD|SIDING)\b/.test(u)) return 'LOOP';
  if (/\b(DN|DOWN)\s*(LINE|LN)?\b/.test(u)) return 'DN';
  if (/\b(UP)\s*(LINE|LN)?\b/.test(u)) return 'UP';
  return fallback;
}

/**
 * Converts raw handwritten/OCR/typed diary text (Hindi, Hinglish, or English)
 * into clean, numbered, official TMS-ready English inspection points.
 */
export function parseDiaryTextToPoints(params: {
  rawText: string;
  defaultLine: LineKey;
  baseDate: string;
  fallbackKm: string;
}): DiaryDraftPoint[] {
  const { rawText, defaultLine, baseDate, fallbackKm } = params;
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter((l) => l.length >= 4);

  const out: DiaryDraftPoint[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const original = rawLines[i];
    const lineKey = detectLineFromText(original, defaultLine);
    const expanded = expandPwayShorthand(original);

    // Detect stretch range like "1498/4 to 1498/12" or "1498/4-1498/12" or "1498/4-12"
    let locationEnd: string | undefined;
    let isRange = false;
    const rangeMatch = expanded.match(
      /(?:km|किमी)?\s*(\d{3,4}\/\d{1,4})\s*(?:to|-|–|से)\s*(\d{3,4}\/\d{1,4}|\d{1,4})/i
    );

    const parsed = parseVoiceTranscript(expanded, fallbackKm);
    let loc = parsed.location;
    if (rangeMatch) {
      loc = `Km ${rangeMatch[1]}`;
      const kmPrefix = rangeMatch[1].split('/')[0];
      locationEnd = rangeMatch[2].includes('/') ? rangeMatch[2] : `${kmPrefix}/${rangeMatch[2]}`;
      isRange = true;
    }

    const tpl = parsed.matchedTemplate;
    const priority: PriorityLevel = tpl?.defaultPriority || 'Normal';
    const kmNum = extractKmNumeric(loc);
    const actionBy = suggestActionBy(kmNum, tpl?.defaultActionBy);
    let obs = sanitizeTmsText(parsed.observation);
    if (isRange && locationEnd && !obs.includes(locationEnd)) {
      obs = sanitizeTmsText(
        obs.replace(new RegExp(loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), `${loc} to ${locationEnd}`)
      );
    }

    out.push({
      id: `dr-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      selected: true,
      line: lineKey,
      location: loc,
      locationEnd,
      isRange,
      observation: obs.slice(0, 250),
      topicKey: tpl?.topicKey || 'Diary Note Observation',
      category: tpl?.category || 'Track Geometry & Packing',
      priority,
      targetDate: computeTargetDate(baseDate, priority),
      actionBy,
    });
  }

  return out;
}

/**
 * Runs on-device OCR using Tesseract.js (dynamic import keeps main bundle tiny).
 */
export async function extractDiaryWithTesseract(params: {
  imageDataUrl: string;
  ocrLang: 'eng' | 'hin+eng';
  defaultLine: LineKey;
  baseDate: string;
  fallbackKm: string;
  onProgress?: (msg: string, pct: number) => void;
}): Promise<DiaryExtractionResult> {
  const { imageDataUrl, ocrLang, defaultLine, baseDate, fallbackKm, onProgress } = params;
  onProgress?.('Loading offline OCR engine…', 8);

  const Tesseract = await import('tesseract.js');
  const worker = await Tesseract.createWorker(ocrLang, 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        const pct = 25 + Math.round((m.progress || 0) * 65);
        onProgress?.(`Reading handwritten diary text… ${Math.round((m.progress || 0) * 100)}%`, pct);
      } else if (m.status) {
        onProgress?.(m.status.replace(/^\w/, (c) => c.toUpperCase()) + '…', 18);
      }
    },
  });

  try {
    const res = await worker.recognize(imageDataUrl);
    const rawText = (res.data.text || '').trim();
    onProgress?.('Drafting official TMS English note…', 95);
    const points = parseDiaryTextToPoints({ rawText, defaultLine, baseDate, fallbackKm });
    onProgress?.('Done!', 100);
    return { engine: 'tesseract', rawText, points };
  } finally {
    await worker.terminate();
  }
}

/**
 * Uses user's Gemini Vision API key (stored locally on their device) to read messy
 * Hindi/Hinglish/English handwritten diary photos and rewrite them into crisp IRPWM/TMS English!
 */
export async function extractDiaryWithGemini(params: {
  apiKey: string;
  base64: string;
  mimeType: string;
  defaultLine: LineKey;
  baseDate: string;
  fromStation: string;
  toStation: string;
  kmFrom: number;
  kmTo: number;
  onProgress?: (msg: string, pct: number) => void;
}): Promise<DiaryExtractionResult> {
  const { apiKey, base64, mimeType, defaultLine, baseDate, fromStation, toStation, kmFrom, kmTo, onProgress } = params;
  onProgress?.('Sending diary photo to Gemini Vision AI…', 25);

  const sampleCategories = Array.from(new Set(TMS_DEFICIENCIES.map((t) => t.category))).join('; ');

  const prompt = `You are an expert Indian Railways Senior Section Engineer / ADEN (P-Way) assistant for Delhi Division, Northern Railway (Section ${fromStation}-${toStation}, Km ${kmFrom}-${kmTo}, default line: ${defaultLine}).

Carefully read ALL handwritten text (it may be in English, Hindi Devanagari, Hinglish, or P-Way shorthand like LP = loose packing, blst = ballast, pt = point, br = bridge, gj = glued joint, erc = elastic rail clip, grsp = rubber pad, sej = switch expansion joint, lc = level crossing, ohe = overhead equipment, veg = vegetation, drn = drain).

Tasks:
1. Transcribe the handwritten diary page faithfully into "rawText".
2. Rewrite every inspection observation into crisp, formal, IRPWM-2024 compliant, TMS-safe OFFICIAL ENGLISH (max 220 characters per point, zero emojis, zero markdown). Apply exact tolerances when mentioned: Gauge 1676 mm (-3/+6 mm), LWR/160 kmph ballast shoulder 500x150 mm, P&C check rail 41-45 mm, switch toe 0 mm, CMS crossing wear max 10 mm, LC check rail 51-57 mm, W/L board 600 m, Bridge guard rail 250±50 mm, P.Way stacking SOD min 1905 mm, OMS peak >0.15g/>0.20g, Dust Blowing / pumping sleepers, W-beam crash barrier fencing breach, T/409 retro-reflective TSR boards.
3. Expand abbreviations, fix grammar/spelling, infer the exact Line ("UP", "DN", "3RD", "4TH", or "LOOP"), extract exact Location (e.g. "Km 1498/4", "Point No. BVH/101B", "Bridge No. 1502/2DN", "LC No. 571"), detect stretches ("isRange": true + "locationEnd"), assign Priority ("Safety", "Urgent", or "Normal"), Action By ("SSE/P.Way/PWL", "SSE/P.Way/FDB", "SSE/P.Way/TKD", "JE/P.Way", "Joint with S&T", "Inform TRD", "SSE/Bridge", or "SSE/Works"), and pick a concise category from: ${sampleCategories}.
4. Include a 1-sentence "summary" of the diary note.

Respond ONLY with valid JSON matching this exact schema (no markdown fences):
{
  "rawText": "full transcribed diary text",
  "summary": "one line summary",
  "points": [
    {
      "line": "UP | DN | 3RD | 4TH | LOOP",
      "location": "Km 1498/4",
      "locationEnd": "",
      "isRange": false,
      "topicKey": "Short 2-3 word topic",
      "category": "Category name",
      "observation": "Official TMS-ready English sentence.",
      "priority": "Safety | Urgent | Normal",
      "actionBy": "SSE/P.Way/FDB"
    }
  ]
}`;

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastErr = '';

  for (const model of models) {
    try {
      onProgress?.(`AI reading handwriting (${model})…`, 55);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: base64 } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        lastErr = `API ${res.status}: ${errText.slice(0, 140)}`;
        continue;
      }

      onProgress?.('Structuring official English inspection note…', 88);
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const textPayload = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = textPayload.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
      const parsed = JSON.parse(cleaned) as {
        rawText?: string;
        summary?: string;
        points?: Partial<DiaryDraftPoint>[];
      };

      const validLines: LineKey[] = ['UP', 'DN', '3RD', '4TH', 'LOOP'];
      const validPrio: PriorityLevel[] = ['Safety', 'Urgent', 'Normal'];

      const points: DiaryDraftPoint[] = (parsed.points || []).map((p, i) => {
        const line: LineKey = validLines.includes(p.line as LineKey) ? (p.line as LineKey) : defaultLine;
        const prio: PriorityLevel = validPrio.includes(p.priority as PriorityLevel) ? (p.priority as PriorityLevel) : 'Normal';
        const loc = sanitizeTmsText(p.location || `Km ${kmFrom}`);
        const kmNum = extractKmNumeric(loc);
        return {
          id: `ai-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          selected: true,
          line,
          location: loc,
          locationEnd: p.locationEnd ? sanitizeTmsText(p.locationEnd) : undefined,
          isRange: Boolean(p.isRange && p.locationEnd),
          observation: sanitizeTmsText(p.observation || '').slice(0, 250),
          topicKey: sanitizeTmsText(p.topicKey || 'Diary Observation'),
          category: sanitizeTmsText(p.category || 'Track Geometry & Packing'),
          priority: prio,
          targetDate: computeTargetDate(baseDate, prio),
          actionBy: sanitizeTmsText(p.actionBy || suggestActionBy(kmNum)),
        };
      }).filter((p) => p.observation.length > 0);

      onProgress?.('AI draft ready!', 100);
      return {
        engine: 'gemini',
        rawText: parsed.rawText || '',
        summary: parsed.summary,
        points,
      };
    } catch (e) {
      lastErr = e instanceof Error ? e.message : 'AI parsing error';
    }
  }

  throw new Error(lastErr || 'Gemini Vision request failed. Check your API key or internet connection.');
}
