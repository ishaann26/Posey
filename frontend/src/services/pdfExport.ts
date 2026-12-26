import { jsPDF } from 'jspdf';
import type { AnalysisSession } from '../types';
import { SPORT_META } from '../types';

export function exportSessionPdf(session: AnalysisSession, athleteName?: string) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  // Top cobalt accent rule
  doc.setFillColor(0, 102, 245);
  doc.rect(0, 0, pageWidth, 6, 'F');

  // Header brand block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(10, 13, 18);
  doc.text('POSEY', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(74, 85, 104);
  doc.text('SPORTS BIOMECHANICS & MOVEMENT REPORT', margin, y + 14);

  doc.setFontSize(9);
  doc.text(`Session ID: ${session.id.slice(0, 12)}`, pageWidth - margin, y, { align: 'right' });
  doc.text(new Date(session.created_at).toLocaleString(), pageWidth - margin, y + 14, { align: 'right' });

  y += 30;
  doc.setDrawColor(218, 224, 233);
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);
  y += 24;

  // Report title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(10, 13, 18);
  doc.text(session.title, margin, y);
  y += 20;

  // Metadata grid
  const sportLabel = SPORT_META[session.sport]?.name || session.sport;
  const metaItems = [
    ['Athlete', athleteName || 'Athlete'],
    ['Analysis Mode', session.session_type.toUpperCase()],
    ['Sport Context', sportLabel],
    ['Input Source', session.source_type.replace('_', ' ').toUpperCase()],
    ['Duration', `${session.duration_sec.toFixed(1)} s`],
    ['Tracking Confidence', `${Math.round(session.avg_confidence * 100)}%`],
    ['Recorded Samples', String(session.sample_count)],
    ['Consistency Index', session.summary.overallConsistency !== null ? `${session.summary.overallConsistency}/100` : 'N/A'],
  ];

  const colW = (pageWidth - margin * 2) / 4;
  metaItems.forEach(([label, val], idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = margin + col * colW;
    const ry = y + row * 36;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(107, 118, 136);
    doc.text(label.toUpperCase(), x, ry);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(10, 13, 18);
    doc.text(val, x, ry + 14);
  });
  y += 86;

  // Measured Joint-Angle Summary Table
  const jointRows = Object.values(session.summary.joints || {}).filter(Boolean);
  if (jointRows.length > 0) {
    ensureSpace(40 + jointRows.length * 18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0, 102, 245);
    doc.text('MEASURED JOINT-ANGLE SUMMARY (2D IMAGE PLANE)', margin, y);
    y += 14;

    doc.setFillColor(246, 248, 251);
    doc.rect(margin, y, pageWidth - margin * 2, 20, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(74, 85, 104);
    const cols = [margin + 8, margin + 170, margin + 230, margin + 290, margin + 350, margin + 415, margin + 470];
    ['Joint', 'Min', 'Max', 'Avg', 'ROM', 'Std Dev', 'Samples'].forEach((h, i) => {
      doc.text(h, cols[i], y + 13);
    });
    y += 22;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    jointRows.forEach((j, i) => {
      if (!j) return;
      ensureSpace(20);
      if (i % 2 === 1) {
        doc.setFillColor(251, 252, 254);
        doc.rect(margin, y - 3, pageWidth - margin * 2, 18, 'F');
      }
      doc.setTextColor(10, 13, 18);
      doc.text(j.label, cols[0], y + 10);
      doc.text(`${j.min.toFixed(1)}°`, cols[1], y + 10);
      doc.text(`${j.max.toFixed(1)}°`, cols[2], y + 10);
      doc.text(`${j.avg.toFixed(1)}°`, cols[3], y + 10);
      doc.text(`${j.rom.toFixed(1)}°`, cols[4], y + 10);
      doc.text(`${j.consistencyStd.toFixed(1)}°`, cols[5], y + 10);
      doc.text(String(j.samples), cols[6], y + 10);
      y += 18;
    });
    y += 16;
  }

  // Posture / Alignment Observations
  if (session.observations && session.observations.length > 0) {
    ensureSpace(48);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0, 102, 245);
    doc.text('ALIGNMENT & POSTURE OBSERVATIONS', margin, y);
    y += 16;

    session.observations.forEach((obs) => {
      const lines = doc.splitTextToSize(`${obs.metric} (${obs.valueText}): ${obs.observation}`, pageWidth - margin * 2 - 12);
      ensureSpace(lines.length * 13 + 10);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(obs.status === 'balanced' ? 21 : obs.status === 'notice' ? 180 : 107, obs.status === 'balanced' ? 128 : obs.status === 'notice' ? 83 : 118, obs.status === 'balanced' ? 61 : obs.status === 'notice' ? 9 : 136);
      doc.text('•', margin + 2, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(10, 13, 18);
      doc.text(lines, margin + 12, y);
      y += lines.length * 13 + 6;
    });
    y += 10;
  }

  // Rule-based AI Insights
  if (session.insights && session.insights.length > 0) {
    ensureSpace(48);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(0, 102, 245);
    doc.text('RULE-BASED INSIGHTS & NEXT CHECKS', margin, y);
    y += 16;

    session.insights.forEach((ins) => {
      const text = `${ins.measurement} — ${ins.interpretation} Next step: ${ins.recommendation}`;
      const lines = doc.splitTextToSize(text, pageWidth - margin * 2 - 14);
      ensureSpace(lines.length * 12.5 + 12);
      doc.setDrawColor(0, 102, 245);
      doc.setLineWidth(2);
      doc.line(margin, y - 7, margin, y + (lines.length - 1) * 12.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(10, 13, 18);
      doc.text(lines, margin + 10, y);
      y += lines.length * 12.5 + 10;
    });
    y += 8;
  }

  // Data Quality Limitations
  if (session.limitations && session.limitations.length > 0) {
    ensureSpace(48);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(74, 85, 104);
    doc.text('METHODOLOGY & DATA QUALITY LIMITATIONS', margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(107, 118, 136);
    session.limitations.forEach((lim) => {
      const lines = doc.splitTextToSize(`- ${lim}`, pageWidth - margin * 2);
      ensureSpace(lines.length * 11 + 4);
      doc.text(lines, margin, y);
      y += lines.length * 11 + 4;
    });
  }

  // Footer disclaimer
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(230, 234, 240);
    doc.setLineWidth(0.75);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(107, 118, 136);
    doc.text(
      'Generated by POSEY • Preliminary 2D camera-based observations only • Not a medical diagnosis or injury prediction.',
      margin,
      pageHeight - 22,
    );
    doc.text(`Page ${p} of ${pages}`, pageWidth - margin, pageHeight - 22, { align: 'right' });
  }

  const slug = session.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 36);
  doc.save(`posey-report-${slug || 'session'}.pdf`);
}
