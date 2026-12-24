import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { LINE_MAP, MODULE_MAP } from '../data/constants';
import type { InspectionHeader, InspectionPoint, LineKey } from '../types';
import { sanitizeTmsText } from './tmsEngine';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function exportInspectionPdf(params: {
  header: InspectionHeader;
  linesToInclude: LineKey[];
  allLines: Record<LineKey, InspectionPoint[]>;
  mode: 'active' | 'all';
}): string {
  const { header, linesToInclude, allLines, mode } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const modCfg = MODULE_MAP[header.inspectionType];

  const activeTargets = linesToInclude.filter((lk) => (allLines[lk]?.length || 0) > 0);
  const finalLines = activeTargets.length > 0 ? activeTargets : [linesToInclude[0] || 'UP'];

  finalLines.forEach((lk, pageIdx) => {
    if (pageIdx > 0) doc.addPage();
    const lineCfg = LINE_MAP[lk];
    const lineRgb = hexToRgb(lineCfg.hex);
    const navyRgb: [number, number, number] = [15, 41, 82];
    const pts = allLines[lk] || [];

    // Crisp white background for ink-tank friendliness + vibrant 6-color top strip
    doc.setFillColor(...navyRgb);
    doc.rect(10, 9, pageW - 20, 18, 'F');
    // Multi-color 6-segment accent bar right underneath header
    const segColors: [number, number, number][] = [
      [29, 78, 216],   // Royal Blue
      [4, 120, 87],    // Emerald
      [109, 40, 217],  // Royal Purple
      [217, 119, 6],   // Amber
      [220, 38, 38],   // Crimson
      [15, 118, 110],  // Teal
    ];
    const segW = (pageW - 20) / segColors.length;
    segColors.forEach((c, i) => {
      doc.setFillColor(...c);
      doc.rect(10 + i * segW, 27, segW + 0.2, 2.2, 'F');
    });

    // Header text
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.text('NORTHERN RAILWAY  ·  DELHI DIVISION (DLI)', pageW / 2, 16, { align: 'center' });
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`Office of ${header.official}  |  ${modCfg.title} (${modCfg.irpwmRef})`, pageW / 2, 22.5, { align: 'center' });

    // Line Badge Strip (subtle tinted background to save ink)
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(...lineRgb);
    doc.setLineWidth(0.7);
    doc.roundedRect(10, 32, pageW - 20, 19, 1.5, 1.5, 'FD');

    // Line color pill
    doc.setFillColor(...lineRgb);
    doc.roundedRect(13, 35, 34, 7, 1.2, 1.2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(lineCfg.label.toUpperCase(), 30, 39.7, { align: 'center' });

    // Meta summary
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`Note Ref: ${header.noteRef}`, 51, 39.5);
    doc.text(`Date: ${header.date} (${header.time})`, pageW - 14, 39.5, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `Section: ${header.section} (${header.fromStation} to ${header.toStation})   |   Km Range: ${header.kmFrom} - ${header.kmTo}   |   Staff: ${[header.sseName, header.jeName, header.trolleyman].filter(Boolean).join(', ')}`,
      13,
      46.2
    );

    const extraMeta = [
      header.seasonMode && header.seasonMode !== 'General' ? `Season: ${header.seasonMode}` : '',
      header.railTemp ? `Rail Temp: ${header.railTemp}` : '',
      header.trolleyPermit ? `Permit: ${header.trolleyPermit}` : '',
      header.trainNo ? `Train/Loco: ${header.trainNo}` : '',
      header.cautionOrderNo ? `T/409: ${header.cautionOrderNo}` : '',
      header.lpName ? `LP: ${header.lpName}` : '',
      header.mps ? `MPS: ${header.mps}` : '',
      header.overallRiding ? `Riding: ${header.overallRiding}` : '',
    ].filter(Boolean).join('  |  ');

    if (extraMeta) {
      doc.setFontSize(7);
      doc.setTextColor(15, 41, 82);
      doc.text(extraMeta, 13, 50.1);
    }

    // Quick KPI Pill Row
    const safetyCnt = pts.filter((p) => p.priority === 'Safety').length;
    const urgentCnt = pts.filter((p) => p.priority === 'Urgent').length;
    const normalCnt = pts.filter((p) => p.priority === 'Normal').length;
    const pendCnt = pts.filter((p) => p.status === 'Pending').length;

    const kpis = [
      { label: `Total: ${pts.length}`, color: navyRgb },
      { label: `Safety: ${safetyCnt}`, color: [220, 38, 38] as [number, number, number] },
      { label: `Urgent: ${urgentCnt}`, color: [217, 119, 6] as [number, number, number] },
      { label: `Normal: ${normalCnt}`, color: [37, 99, 235] as [number, number, number] },
      { label: `Pending: ${pendCnt}`, color: [109, 40, 217] as [number, number, number] },
    ];
    let kx = 10;
    kpis.forEach((k) => {
      doc.setDrawColor(...k.color);
      doc.setLineWidth(0.4);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(kx, 54, 35.5, 6.8, 1, 1, 'FD');
      doc.setTextColor(...k.color);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text(k.label, kx + 17.75, 58.6, { align: 'center' });
      kx += 38.6;
    });

    // Observations Table
    const rows = pts.map((p) => [
      String(p.srNo),
      p.isRange && p.locationEnd ? `${p.location}\nto ${p.locationEnd}` : p.location,
      `${p.topicKey}\n(${p.category})`,
      sanitizeTmsText(p.observation),
      p.priority,
      `${p.actionBy}\nDue: ${p.targetDate}`,
      p.status,
    ]);

    autoTable(doc, {
      startY: 64,
      head: [['Sr', 'Location / Km', 'Topic / Category', 'Inspection Observation & Deficiency', 'Priority', 'Action By / Target', 'Status']],
      body: rows.length > 0 ? rows : [['-', '-', '-', 'No deficiencies recorded on this line.', '-', '-', '-']],
      theme: 'grid',
      margin: { left: 10, right: 10, bottom: 26 },
      styles: {
        fontSize: 7.4,
        cellPadding: 2.3,
        textColor: [15, 23, 42],
        lineColor: [203, 213, 225],
        lineWidth: 0.2,
        valign: 'top',
      },
      headStyles: {
        fillColor: lineRgb,
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center', fontStyle: 'bold' },
        1: { cellWidth: 26, fontStyle: 'bold' },
        2: { cellWidth: 28 },
        3: { cellWidth: 'auto' },
        4: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
        5: { cellWidth: 26 },
        6: { cellWidth: 16, halign: 'center' },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 4) {
          const v = String(data.cell.raw);
          if (v === 'Safety') {
            data.cell.styles.textColor = [185, 28, 28];
            data.cell.styles.fillColor = [254, 242, 242];
          } else if (v === 'Urgent') {
            data.cell.styles.textColor = [180, 83, 9];
            data.cell.styles.fillColor = [255, 251, 235];
          } else if (v === 'Normal') {
            data.cell.styles.textColor = [29, 78, 216];
            data.cell.styles.fillColor = [239, 246, 255];
          }
        }
        if (data.section === 'body' && data.column.index === 6) {
          const v = String(data.cell.raw);
          if (v === 'Complied') {
            data.cell.styles.textColor = [4, 120, 87];
            data.cell.styles.fontStyle = 'bold';
          }
        }
      },
    });

    // Site Photos section (if any watermarked photos attached)
    const photosWithPts = pts.flatMap((p) =>
      p.photos.map((ph) => ({ srNo: p.srNo, location: p.location, photo: ph }))
    );

    const lastY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
    let curY = lastY + 7;

    if (photosWithPts.length > 0) {
      if (curY > pageH - 72) {
        doc.addPage();
        curY = 18;
      }
      doc.setFillColor(...navyRgb);
      doc.rect(10, curY, pageW - 20, 6.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.text(`SITE PHOTOGRAPHS (WATERMARKED) - ${lineCfg.label.toUpperCase()}`, 13, curY + 4.5);
      curY += 9;

      const imgW = 90;
      const imgH = 56;
      photosWithPts.forEach((item, i) => {
        const col = i % 2;
        if (col === 0 && curY + imgH + 10 > pageH - 25) {
          doc.addPage();
          curY = 16;
        }
        const x = 10 + col * (imgW + 10);
        try {
          doc.setDrawColor(...lineRgb);
          doc.setLineWidth(0.4);
          doc.rect(x, curY, imgW, imgH + 7);
          doc.addImage(item.photo.dataUrl, 'JPEG', x + 1, curY + 1, imgW - 2, imgH - 1);
          doc.setFontSize(6.8);
          doc.setTextColor(30, 41, 59);
          doc.text(`Pt #${item.srNo} (${item.location})`, x + 2, curY + imgH + 4.5);
        } catch {
          // Skip invalid image safely
        }
        if (col === 1 || i === photosWithPts.length - 1) {
          curY += imgH + 11;
        }
      });
    }

    // Official Compliance Directive + Appreciation + Copy To (from ADEN/TKD model formats)
    const compDays = header.complianceDays || '07';
    if (curY > pageH - 48) {
      doc.addPage();
      curY = 20;
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(15, 23, 42);
    if (header.appreciationNote) {
      doc.text(`Appreciation / Action Remark: ${sanitizeTmsText(header.appreciationNote)}`, 12, curY + 3);
      curY += 5.5;
    }
    doc.text(
      `Compliance Directive: Compliance report of all above observations shall be submitted within ${compDays} days on TMS portal and to the undersigned office.`,
      12,
      curY + 3
    );
    curY += 7;

    // Signature block at bottom
    const sigY = Math.max(curY + 8, pageH - 36);
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    doc.line(12, sigY, 72, sigY);
    doc.line(pageW - 72, sigY, pageW - 12, sigY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    doc.text(header.sseName || 'SSE / P.Way', 42, sigY + 4.5, { align: 'center' });
    doc.text(header.official || 'ADEN / TKD', pageW - 42, sigY + 4.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    doc.text('Acknowledged for Compliance & TMS Entry', 42, sigY + 8.5, { align: 'center' });
    doc.text('Northern Railway · Delhi Division', pageW - 42, sigY + 8.5, { align: 'center' });
    doc.text(
      'C/- 1. Sr. DEN / DEN (Delhi Division) for kind information.   2. Concerned SSE/P.Way & JE/P.Way for compliance.',
      12,
      sigY + 14
    );
  });

  // Footer page numbers on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `ADEN RailInspect Auto · Generated ${new Date().toLocaleDateString('en-IN')} · IRPWM Compliant`,
      10,
      pageH - 7
    );
    doc.text(`Page ${i} of ${totalPages}`, pageW - 10, pageH - 7, { align: 'right' });
  }

  const fileTag = mode === 'all' ? 'AllLines' : finalLines[0];
  const filename = `ADEN_TKD_${header.fromStation}-${header.toStation}_${fileTag}_${header.date}.pdf`;
  doc.save(filename);
  return filename;
}
