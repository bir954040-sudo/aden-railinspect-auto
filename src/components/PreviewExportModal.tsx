import { Check, Download, Share2, X } from 'lucide-react';
import { useState } from 'react';
import { LINE_MAP, LINES, MODULE_MAP, PRIORITY_META } from '../data/constants';
import { UI_TEXT } from '../data/i18n';
import type { InspectionHeader, InspectionPoint, LanguageMode, LineKey } from '../types';
import { exportInspectionPdf } from '../utils/pdfExport';
import { formatWhatsAppNote } from '../utils/tmsEngine';

interface PreviewExportModalProps {
  header: InspectionHeader;
  activeLine: LineKey;
  allLines: Record<LineKey, InspectionPoint[]>;
  lang: LanguageMode;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function PreviewExportModal({
  header,
  activeLine,
  allLines,
  lang,
  onClose,
  onNotify,
}: PreviewExportModalProps) {
  const t = UI_TEXT[lang];
  const [scope, setScope] = useState<'active' | 'all'>('all');
  const [waCopied, setWaCopied] = useState(false);

  const linesWithPoints = LINES.filter((l) => (allLines[l.key]?.length || 0) > 0).map((l) => l.key);
  const selectedLines: LineKey[] =
    scope === 'active' ? [activeLine] : linesWithPoints.length > 0 ? linesWithPoints : [activeLine];
  const modCfg = MODULE_MAP[header.inspectionType];

  const handleDownloadPdf = () => {
    const filename = exportInspectionPdf({
      header,
      linesToInclude: selectedLines,
      allLines,
      mode: scope,
    });
    onNotify(`Downloaded 6-Color A4 PDF: ${filename}`);
  };

  const handleCopyWhatsApp = async () => {
    const txt = formatWhatsAppNote(header, selectedLines, allLines);
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setWaCopied(true);
    onNotify('WhatsApp formatted inspection note copied!');
    window.setTimeout(() => setWaCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-slate-100 text-slate-900 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Top Toolbar */}
        <div className="px-4 py-3 bg-[#0f2952] text-white flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold">Official IRPWM Print Preview & 6-Color A4 PDF Export</h3>
            <p className="text-[11px] text-blue-100">Crisp white ink-tank-friendly layout with watermarked site photos</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex bg-white/15 rounded-lg p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setScope('active')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  scope === 'active' ? 'bg-white text-slate-900' : 'text-white'
                }`}
              >
                {t.activeLineOnly}
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  scope === 'all' ? 'bg-white text-slate-900' : 'text-white'
                }`}
              >
                {t.allLinesPack} ({linesWithPoints.length})
              </button>
            </div>
            <button
              id="copy-whatsapp-btn"
              type="button"
              onClick={handleCopyWhatsApp}
              className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 cursor-pointer"
            >
              {waCopied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{waCopied ? 'Copied!' : t.whatsappShare}</span>
            </button>
            <button
              id="download-pdf-btn"
              type="button"
              onClick={handleDownloadPdf}
              className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.downloadPdf}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Crisp White A4 Pages Preview */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-6">
          {selectedLines.map((lk) => {
            const lineCfg = LINE_MAP[lk];
            const pts = allLines[lk] || [];
            const photos = pts.flatMap((p) => p.photos.map((ph) => ({ srNo: p.srNo, loc: p.location, ph })));
            return (
              <div
                key={lk}
                className="bg-white rounded-xl shadow-lg border border-slate-300 max-w-[780px] mx-auto p-5 sm:p-7 space-y-4"
              >
                {/* Official Header */}
                <div className="rounded-lg overflow-hidden">
                  <div className="bg-[#0f2952] text-white text-center py-3 px-4">
                    <div className="text-sm sm:text-base font-extrabold tracking-wide">
                      NORTHERN RAILWAY · DELHI DIVISION (DLI)
                    </div>
                    <div className="text-[11px] text-blue-100">
                      Office of {header.official} · {modCfg.title} ({modCfg.irpwmRef})
                    </div>
                  </div>
                  <div className="grid grid-cols-6 h-1.5">
                    <div className="bg-blue-700" />
                    <div className="bg-emerald-700" />
                    <div className="bg-violet-700" />
                    <div className="bg-amber-600" />
                    <div className="bg-red-600" />
                    <div className="bg-teal-600" />
                  </div>
                </div>

                {/* Line Strip */}
                <div
                  className="rounded-lg p-3 bg-slate-50 border-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                  style={{ borderColor: lineCfg.hex }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="px-2.5 py-1 rounded-md text-white font-black uppercase text-[11px]"
                      style={{ backgroundColor: lineCfg.hex }}
                    >
                      {lineCfg.label}
                    </span>
                    <span className="font-bold">
                      {header.fromStation} → {header.toStation} (Km {header.kmFrom}–{header.kmTo})
                    </span>
                  </div>
                  <div className="text-slate-600 font-mono-km text-[11px]">
                    {header.date} · Ref: {header.noteRef}
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] border-collapse border border-slate-300">
                    <thead>
                      <tr className="text-white" style={{ backgroundColor: lineCfg.hex }}>
                        <th className="p-1.5 border border-slate-300 w-8">Sr</th>
                        <th className="p-1.5 border border-slate-300 w-28 text-left">Location</th>
                        <th className="p-1.5 border border-slate-300 text-left">Observation</th>
                        <th className="p-1.5 border border-slate-300 w-16">Priority</th>
                        <th className="p-1.5 border border-slate-300 w-24 text-left">Action / Due</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pts.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-4 text-center text-slate-500">
                            No observations logged on {lineCfg.label}.
                          </td>
                        </tr>
                      ) : (
                        pts.map((p) => (
                          <tr key={p.id} className="odd:bg-white even:bg-slate-50/70">
                            <td className="p-1.5 border border-slate-300 text-center font-bold">{p.srNo}</td>
                            <td className="p-1.5 border border-slate-300 font-mono-km font-bold">
                              {p.isRange && p.locationEnd ? `${p.location} - ${p.locationEnd}` : p.location}
                            </td>
                            <td className="p-1.5 border border-slate-300">{p.observation}</td>
                            <td className="p-1.5 border border-slate-300 text-center">
                              <span
                                className="px-1.5 py-0.5 rounded text-[9.5px] font-bold text-white"
                                style={{ backgroundColor: PRIORITY_META[p.priority].hex }}
                              >
                                {p.priority}
                              </span>
                            </td>
                            <td className="p-1.5 border border-slate-300 text-[10px]">
                              <div className="font-bold">{p.actionBy}</div>
                              <div className="text-slate-500">{p.targetDate}</div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Watermarked Site Photos */}
                {photos.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-black uppercase bg-[#0f2952] text-white px-2.5 py-1 rounded">
                      Watermarked Site Photographs ({photos.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {photos.map(({ srNo, loc, ph }) => (
                        <div key={ph.id} className="border rounded-lg p-1.5" style={{ borderColor: lineCfg.hex }}>
                          <img src={ph.dataUrl} alt={ph.caption} className="w-full h-36 object-cover rounded" />
                          <div className="text-[10px] font-bold mt-1 text-slate-700">
                            Pt #{srNo} · {loc}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Official Compliance Directive */}
                <div className="text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 space-y-1">
                  {header.appreciationNote && (
                    <div>
                      <strong>Appreciation / Action Remark:</strong> {header.appreciationNote}
                    </div>
                  )}
                  <div>
                    <strong>Compliance Directive:</strong> Compliance report of all above observations shall be submitted within{' '}
                    <strong>{header.complianceDays || '07'} days</strong> on the TMS portal and to the undersigned office.
                  </div>
                  <div className="text-[10px] text-slate-600">
                    <strong>C/-</strong> 1. Sr. DEN / DEN (Delhi Division) for kind information. · 2. Concerned SSE/P.Way & JE/P.Way for compliance.
                  </div>
                </div>

                {/* Signature Blocks */}
                <div className="pt-6 grid grid-cols-2 gap-8 text-center text-xs">
                  <div>
                    <div className="border-t border-slate-400 pt-1.5 font-bold">
                      {header.sseName || 'SSE / P.Way'}
                    </div>
                    <div className="text-[10px] text-slate-500">Acknowledged for Compliance & TMS Entry</div>
                  </div>
                  <div>
                    <div className="border-t border-slate-400 pt-1.5 font-bold">
                      {header.official || 'ADEN / TKD'}
                    </div>
                    <div className="text-[10px] text-slate-500">Northern Railway · Delhi Division</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
