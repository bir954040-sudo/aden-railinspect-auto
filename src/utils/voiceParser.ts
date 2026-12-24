import { TMS_DEFICIENCIES } from '../data/tmsDeficiencies';
import type { DeficiencyTemplate } from '../types';
import { fillTemplatePlaceholders, sanitizeTmsText } from './tmsEngine';

export interface VoiceParseResult {
  location: string;
  observation: string;
  matchedTemplate?: DeficiencyTemplate;
  rawTranscript: string;
}

const KEYWORD_MAP: { keywords: string[]; templateId: number }[] = [
  { keywords: ['ballast', 'gitti', 'shoulder', 'crib', 'shortage', 'कम गिट्टी', 'गिट्टी'], templateId: 1 },
  { keywords: ['mud pump', 'mud pumping', 'keechad', 'कीचड़', 'मड'], templateId: 5 },
  { keywords: ['cushion', 'deep screen', 'कुशन'], templateId: 2 },
  { keywords: ['loose pack', 'slack', 'packing', 'पैकिंग', 'ढीली पैकिंग'], templateId: 11 },
  { keywords: ['cross level', 'cross-level', 'क्रॉस लेवल'], templateId: 12 },
  { keywords: ['twist', 'ट्विस्ट'], templateId: 13 },
  { keywords: ['alignment', 'kink', 'slew', 'एलाइनमेंट'], templateId: 14 },
  { keywords: ['gauge', 'wide', 'tight', 'गेज'], templateId: 15 },
  { keywords: ['dip', 'low spot', 'डिप'], templateId: 16 },
  { keywords: ['hump', 'उभार', 'हंप'], templateId: 17 },
  { keywords: ['erc', 'clip', 'pandrol', 'क्लिप'], templateId: 21 },
  { keywords: ['liner', 'gfn', 'लाइनर'], templateId: 22 },
  { keywords: ['grsp', 'rubber pad', 'pad', 'पैड'], templateId: 23 },
  { keywords: ['sleeper crack', 'broken sleeper', 'prc', 'स्लीपर टूट'], templateId: 24 },
  { keywords: ['fish bolt', 'bolt loose', 'फिश बोल्ट'], templateId: 31 },
  { keywords: ['fish plate', 'broken plate', 'फिश प्लेट'], templateId: 32 },
  { keywords: ['weld', 'cupped', 'वेल्ड'], templateId: 39 },
  { keywords: ['glued joint', 'glued', 'gj', 'ग्लूड'], templateId: 41 },
  { keywords: ['point packing', 'switch', 'पॉइंट पैकिंग'], templateId: 44 },
  { keywords: ['tongue rail', 'housing', 'टंग रेल'], templateId: 45 },
  { keywords: ['cms', 'crossing wear', 'क्रॉसिंग'], templateId: 48 },
  { keywords: ['check rail', 'clearance', 'चेक रेल'], templateId: 49 },
  { keywords: ['slide chair', 'स्लाइड चेयर'], templateId: 52 },
  { keywords: ['versine', 'वर्साइन'], templateId: 59 },
  { keywords: ['cant', 'superelevation', 'कैंट'], templateId: 60 },
  { keywords: ['sej oil', 'sej dry', 'grease sej', 'ऑइलिंग', 'sej'], templateId: 67 },
  { keywords: ['sej gap', 'gap abnormal', 'गैप'], templateId: 68 },
  { keywords: ['creep', 'क्रीप'], templateId: 71 },
  { keywords: ['bridge approach', 'approach dip', 'पुल एप्रोच', 'एप्रोच'], templateId: 75 },
  { keywords: ['guard rail', 'गार्ड रेल'], templateId: 76 },
  { keywords: ['hook bolt', 'हुक बोल्ट'], templateId: 77 },
  { keywords: ['waterway', 'vent', 'वॉटरवे'], templateId: 80 },
  { keywords: ['road surface', 'lc road', 'सड़क'], templateId: 85 },
  { keywords: ['barrier', 'boom', 'bell', 'बैरियर'], templateId: 87 },
  { keywords: ['whistle board', 'w/l', 'सीटी बोर्ड'], templateId: 88 },
  { keywords: ['gateman', 'detonator', 'गेटमैन'], templateId: 90 },
  { keywords: ['high cess', 'ऊँचा सेस', 'सेस ऊंचा'], templateId: 94 },
  { keywords: ['low cess', 'eroded cess', 'नीचा सेस'], templateId: 95 },
  { keywords: ['drain', 'choked', 'नाली', 'ड्रेन'], templateId: 96 },
  { keywords: ['vegetation', 'grass', 'bush', 'herbicide', 'झाड़ी', 'घास'], templateId: 97 },
  { keywords: ['tree', 'signal visibility', 'branch', 'पेड़'], templateId: 98 },
  { keywords: ['waterlog', 'stagnation', 'जलभराव'], templateId: 99 },
  { keywords: ['bond', 'structure bond', 'बॉन्ड'], templateId: 104 },
  { keywords: ['encroach', 'अतिक्रमण'], templateId: 105 },
  { keywords: ['gang', 'muster', 'attendance', 'गैंग', 'मस्टर'], templateId: 109 },
  { keywords: ['keyman', 'कीमैन'], templateId: 111 },
  { keywords: ['patrol', 'पेट्रोलमैन'], templateId: 112 },
  { keywords: ['lateral jerk', 'jerk', 'झटका', 'जर्क'], templateId: 114 },
  { keywords: ['lurch', 'jolt', 'लर्च'], templateId: 115 },
  { keywords: ['oms', 'peak', '0.15', '0.20'], templateId: 117 },
];

export function parseVoiceTranscript(raw: string, fallbackKm = '1498/2'): VoiceParseResult {
  const cleaned = raw.trim();
  const lower = cleaned.toLowerCase();

  let location = '';
  let pointNo = '';
  let bridgeNo = '';
  let lcNo = '';
  let sejNo = '';
  let curveNo = '';
  let mastNo = '';

  // Extract Km / Pole / Mast like "km 1498 slash 4", "1498/12", "1498 pole 6", "1498 बटा 4"
  const kmMastMatch = cleaned.match(
    /(?:km|किमी|kilometer|kilometre)?\s*(\d{3,4})\s*(?:\/|slash|pole|mast|बटा|पोल|मास्ट|-|by)\s*(\d{1,4})/i
  );
  if (kmMastMatch) {
    location = `Km ${kmMastMatch[1]}/${kmMastMatch[2]}`;
    mastNo = `${kmMastMatch[1]}/${kmMastMatch[2]}`;
  } else {
    const ptMatch = cleaned.match(/(?:point|पॉइंट|pt\.?)\s*(?:no\.?|number|नंबर)?\s*([A-Z0-9/-]+)/i);
    const brMatch = cleaned.match(/(?:bridge|ब्रिज|पुल|br\.?)\s*(?:no\.?|number|नंबर)?\s*([A-Z0-9/-]+)/i);
    const lcMatch = cleaned.match(/(?:lc|gate|गेट|फाटक)\s*(?:no\.?|number|नंबर)?\s*(\d+[A-Z]?)/i);
    const sejMatch = cleaned.match(/(?:sej)\s*(?:no\.?|number|नंबर)?\s*([A-Z0-9/-]+)/i);
    const cvMatch = cleaned.match(/(?:curve|कर्व)\s*(?:no\.?|number|नंबर)?\s*([A-Z0-9/-]+)/i);
    const kmOnly = cleaned.match(/(?:km|किमी)\s*(\d{3,4})/i);

    if (ptMatch) {
      pointNo = ptMatch[1];
      location = `Point No. ${pointNo}`;
    } else if (brMatch) {
      bridgeNo = brMatch[1];
      location = `Bridge No. ${bridgeNo}`;
    } else if (lcMatch) {
      lcNo = lcMatch[1];
      location = `LC No. ${lcNo}`;
    } else if (sejMatch) {
      sejNo = sejMatch[1];
      location = `SEJ No. ${sejNo}`;
    } else if (cvMatch) {
      curveNo = cvMatch[1];
      location = `Curve No. ${curveNo}`;
    } else if (kmOnly) {
      location = `Km ${kmOnly[1]}`;
    } else {
      location = fallbackKm.startsWith('Km') ? fallbackKm : `Km ${fallbackKm}`;
    }
  }

  // Match to known TMS deficiency template
  let matchedTemplate: DeficiencyTemplate | undefined;
  if (pointNo && (lower.includes('packing') || lower.includes('loose') || lower.includes('पैकिंग'))) {
    matchedTemplate = TMS_DEFICIENCIES.find((t) => t.id === 44);
  }
  if (!matchedTemplate) {
    for (const rule of KEYWORD_MAP) {
      if (rule.keywords.some((kw) => lower.includes(kw))) {
        matchedTemplate = TMS_DEFICIENCIES.find((t) => t.id === rule.templateId);
        if (matchedTemplate) break;
      }
    }
  }

  if (matchedTemplate) {
    const obs = fillTemplatePlaceholders(matchedTemplate.text, {
      km: location,
      pointNo: pointNo || location,
      bridgeNo: bridgeNo || location,
      lcNo: lcNo || location,
      sejNo: sejNo || location,
      curveNo: curveNo || location,
      mast: mastNo || location,
    });
    return { location, observation: obs, matchedTemplate, rawTranscript: cleaned };
  }

  // Remove extracted location phrase from free-text observation
  let freeText = cleaned
    .replace(/(?:km|किमी)\s*\d{3,4}\s*(?:\/|slash|pole|mast|बटा|पोल|मास्ट|-|by)?\s*\d{0,4}/i, '')
    .trim();
  if (!freeText) freeText = cleaned;
  const obs = sanitizeTmsText(
    `${freeText.charAt(0).toUpperCase() + freeText.slice(1)} observed at ${location}. SSE/P.Way to attend.`
  );

  return { location, observation: obs, rawTranscript: cleaned };
}
