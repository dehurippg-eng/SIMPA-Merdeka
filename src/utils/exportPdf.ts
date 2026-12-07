import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  CpAtpRecord,
  ExamPackageRecord,
  GradeSheetRecord,
  KaldikEvent,
  KktpRecord,
  ModulAjarRecord,
  SchoolSettings,
} from '../types';
import {
  getProportionalColWidths,
  normalizeDocText,
  resolveModulAjarParts,
  stripRedundantListMarker,
} from './modulAjarHelpers';

const PDF_MARGIN_X = 14;
const PDF_CONTENT_W = 182; // 210mm - 14mm*2 = 182mm (right edge at 196mm)
const PDF_RIGHT_X = 196;

function drawSingleJustifiedLine(
  doc: jsPDF,
  line: string,
  x: number,
  y: number,
  maxWidth: number
): void {
  const words = line.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) {
    doc.text(words[0] || '', x, y);
    return;
  }
  const joinedWidth = words.reduce((acc, w) => acc + doc.getTextWidth(w), 0);
  const totalGap = maxWidth - joinedWidth;
  if (totalGap <= 0 || totalGap > maxWidth * 0.45) {
    doc.text(words.join(' '), x, y);
    return;
  }
  const gap = totalGap / (words.length - 1);
  let cx = x;
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (i === words.length - 1) {
      // Pin the final word strictly against the exact right edge
      const wWidth = doc.getTextWidth(word);
      doc.text(word, x + maxWidth - wWidth, y);
    } else {
      doc.text(word, cx, y);
      cx += doc.getTextWidth(word) + gap;
    }
  }
}

function buildAutoTableJustifyHooks(doc: jsPDF) {
  const rawCellText = new WeakMap<object, string>();
  return {
    willDrawCell: (data: any) => {
      if (data.section === 'body' && data.cell.styles.halign === 'justify') {
        rawCellText.set(data.cell, String(data.cell.raw ?? ''));
        data.cell.text = [];
      }
    },
    didDrawCell: (data: any) => {
      if (data.section !== 'body' || data.cell.styles.halign !== 'justify') return;
      const raw = rawCellText.get(data.cell);
      if (raw == null) return;
      const padL = data.cell.padding('left');
      const padR = data.cell.padding('right');
      const startX = data.cell.x + padL;
      const maxW = Math.max(10, data.cell.width - padL - padR);
      const fontSize = data.cell.styles.fontSize || 9;
      const fontName = data.cell.styles.font || 'times';
      const fontStyle = data.cell.styles.fontStyle || 'normal';
      doc.setFont(fontName, fontStyle);
      doc.setFontSize(fontSize);
      doc.setTextColor(15, 23, 42);

      const lineH = (fontSize / doc.internal.scaleFactor) * (doc.getLineHeightFactor ? doc.getLineHeightFactor() : 1.15);
      const pos = data.cell.getTextPos();
      let curY = pos.y;
      const paragraphs = raw.split('\n');
      for (const para of paragraphs) {
        const cleanPara = normalizeDocText(para);
        const lines = doc.splitTextToSize(cleanPara, maxW) as string[];
        lines.forEach((ln, idx) => {
          const isLastLine = idx === lines.length - 1;
          if (isLastLine) {
            doc.text(ln.trim(), startX, curY);
          } else {
            drawSingleJustifiedLine(doc, ln, startX, curY, maxW);
          }
          curY += lineH;
        });
      }
    },
  };
}

function addHeaderBanner(doc: jsPDF, schoolName: string, docTitle: string, subtitle?: string): number {
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  const schoolLines = doc.splitTextToSize(normalizeDocText(schoolName).toUpperCase(), PDF_CONTENT_W) as string[];
  let curY = 11.5;
  schoolLines.forEach((ln) => {
    doc.text(ln, 105, curY, { align: 'center' });
    curY += 4.8;
  });
  doc.setFontSize(10);
  const titleLines = doc.splitTextToSize(normalizeDocText(docTitle).toUpperCase(), PDF_CONTENT_W) as string[];
  titleLines.forEach((ln) => {
    doc.text(ln, 105, curY, { align: 'center' });
    curY += 4.3;
  });
  if (subtitle) {
    doc.setFont('times', 'normal');
    doc.setFontSize(9);
    const subLines = doc.splitTextToSize(normalizeDocText(subtitle), PDF_CONTENT_W) as string[];
    subLines.forEach((ln) => {
      doc.text(ln, 105, curY, { align: 'center' });
      curY += 3.8;
    });
  }
  const lineY = curY - 1.2;
  doc.setLineWidth(0.6);
  doc.line(PDF_MARGIN_X, lineY, PDF_RIGHT_X, lineY);
  doc.setLineWidth(0.2);
  doc.line(PDF_MARGIN_X, lineY + 1, PDF_RIGHT_X, lineY + 1);
  return lineY + 5.2;
}

function addWrappedParagraph(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth = PDF_CONTENT_W,
  lineHeight = 4.6,
  bold = false,
  fontSize = 10,
  justify = true,
  italic = false
): number {
  const style = bold && italic ? 'bolditalic' : bold ? 'bold' : italic ? 'italic' : 'normal';
  doc.setFont('times', style);
  doc.setFontSize(fontSize);
  const content = normalizeDocText(text);
  const lines = doc.splitTextToSize(content, maxWidth) as string[];
  const neededH = lines.length * lineHeight;

  if (y + neededH > 285 && lines.length <= 14) {
    doc.addPage();
    y = 13;
  }

  for (let i = 0; i < lines.length; i++) {
    if (y > 285) {
      doc.addPage();
      y = 13;
    }
    const ln = lines[i];
    const isLastLine = i === lines.length - 1;
    if (justify && !isLastLine) {
      drawSingleJustifiedLine(doc, ln, x, y, maxWidth);
    } else {
      doc.text(ln.trim(), x, y);
    }
    y += lineHeight;
  }
  return y + 1.3;
}

export function exportModulAjarToPdf(mod: ModulAjarRecord, settings: SchoolSettings): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const info = mod.content.informasiUmum;
  const inti = mod.content.kompetensiInti;
  const { glosarium, daftarPustaka, panduanSumberRujukan, lampiran } = resolveModulAjarParts(mod.content);
  const tableHooks = buildAutoTableJustifyHooks(doc);

  let y = addHeaderBanner(
    doc,
    info.institusi || mod.schoolName,
    `MODUL AJAR KURIKULUM MERDEKA — ${info.mataPelajaran}`,
    `Tahun Pelajaran ${info.tahunPelajaran} · Semester ${info.semester} · Kelas ${info.kelas} (Fase ${info.fase})`
  );

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text('A. INFORMASI UMUM', PDF_MARGIN_X, y);
  y += 2.5;

  autoTable(doc, {
    startY: y,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X },
    theme: 'grid',
    rowPageBreak: 'avoid',
    styles: { font: 'times', fontSize: 9.2, valign: 'top', cellPadding: 1.8, halign: 'justify' },
    columnStyles: {
      0: { cellWidth: 54, fontStyle: 'bold', fillColor: [241, 245, 249], halign: 'left' },
      1: { cellWidth: 128, halign: 'justify' },
    },
    ...tableHooks,
    body: [
      ['Nama Penyusun / NIP', `${normalizeDocText(info.namaPenyusun)} / NIP. ${normalizeDocText(info.nipPenyusun || '-')}`],
      ['Satuan Pendidikan', normalizeDocText(info.institusi)],
      ['Tahun Pelajaran / Semester', `${info.tahunPelajaran} / Semester ${info.semester}`],
      ['Jenjang / Kelas / Fase', `${info.jenjang || 'SMA / SMK'} / Kelas ${info.kelas} (Fase ${info.fase})`],
      ['Mata Pelajaran', normalizeDocText(info.mataPelajaran)],
      ['Bab / Materi Pokok', normalizeDocText(info.babMateri)],
      ['Alokasi Waktu', normalizeDocText(info.alokasiWaktu)],
      ['Model Pembelajaran', normalizeDocText(info.modelPembelajaran)],
      ['Sarana & Prasarana', normalizeDocText((info.saranaPrasarana || []).join('; ') || '-')],
      ['Media Pembelajaran', normalizeDocText(info.mediaPembelajaran.join('; '))],
      ['Target Peserta Didik', normalizeDocText(info.targetPesertaDidik || '-')],
      ['Profil Pelajar Pancasila', normalizeDocText(info.profilPelajarPancasila.join(', '))],
      ['Kompetensi Awal', normalizeDocText(info.kompetensiAwal)],
    ],
  });

  y = (doc as any).lastAutoTable.finalY + 5;
  if (y > 268) {
    doc.addPage();
    y = 13;
  }
  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.text('B. KOMPONEN INTI', PDF_MARGIN_X, y);
  y += 4.5;

  y = addWrappedParagraph(doc, `1. Capaian Pembelajaran (CP): ${normalizeDocText(inti.capaianPembelajaran)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.5, false, 9.8, true);
  y = addWrappedParagraph(doc, '2. Tujuan Pembelajaran (TP):', PDF_MARGIN_X, y, PDF_CONTENT_W, 4.5, true, 9.8, true);
  for (const [idx, tp] of inti.tujuanPembelajaran.entries()) {
    y = addWrappedParagraph(doc, `${idx + 1}. ${stripRedundantListMarker(tp)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.4, false, 9.8, true);
  }
  if (inti.alurTujuanPembelajaran?.length) {
    y = addWrappedParagraph(doc, '3. Alur Tujuan Pembelajaran (ATP):', PDF_MARGIN_X, y, PDF_CONTENT_W, 4.5, true, 9.8, true);
    for (const [idx, atp] of inti.alurTujuanPembelajaran.entries()) {
      y = addWrappedParagraph(doc, `${idx + 1}. ${stripRedundantListMarker(atp)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.4, false, 9.8, true);
    }
  }
  y = addWrappedParagraph(doc, `4. Pemahaman Bermakna: ${normalizeDocText(inti.pemahamanBermakna)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.5, false, 9.8, true);
  if (inti.pertanyaanPemantik?.length) {
    y = addWrappedParagraph(doc, '5. Pertanyaan Pemantik:', PDF_MARGIN_X, y, PDF_CONTENT_W, 4.5, true, 9.8, true);
    for (const [idx, q] of inti.pertanyaanPemantik.entries()) {
      y = addWrappedParagraph(doc, `${idx + 1}. ${stripRedundantListMarker(q)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.4, false, 9.8, true);
    }
  }
  if (inti.persiapanPembelajaran?.length) {
    y = addWrappedParagraph(doc, '6. Persiapan Pembelajaran Guru:', PDF_MARGIN_X, y, PDF_CONTENT_W, 4.5, true, 9.8, true);
    for (const [idx, prep] of inti.persiapanPembelajaran.entries()) {
      y = addWrappedParagraph(doc, `${idx + 1}. ${stripRedundantListMarker(prep)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.4, false, 9.8, true);
    }
  }

  if (y > 260) {
    doc.addPage();
    y = 13;
  }
  y = addWrappedParagraph(doc, `C. SKENARIO KEGIATAN PEMBELAJARAN (${mod.meetingsCount}x PERTEMUAN)`, PDF_MARGIN_X, y + 1.5, PDF_CONTENT_W, 5, true, 10.5, true);
  for (const step of inti.kegiatanPembelajaran) {
    if (y > 245) {
      doc.addPage();
      y = 13;
    }
    y = addWrappedParagraph(
      doc,
      `Pertemuan Ke-${step.pertemuanKe}: ${normalizeDocText(step.topikPertemuan)} (${step.alokasiWaktu})`,
      PDF_MARGIN_X,
      y,
      PDF_CONTENT_W,
      4.6,
      true,
      9.8,
      true
    );
    autoTable(doc, {
      startY: y,
      margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X },
      theme: 'grid',
      rowPageBreak: 'avoid',
      styles: { font: 'times', fontSize: 9, valign: 'top', cellPadding: 1.8, halign: 'justify' },
      headStyles: { fillColor: [226, 232, 240], textColor: 15, fontStyle: 'bold', halign: 'left' },
      columnStyles: {
        0: { cellWidth: 32, fontStyle: 'bold', fillColor: [248, 250, 252], halign: 'left' },
        1: { cellWidth: 150, halign: 'justify' },
      },
      ...tableHooks,
      head: [['Tahapan', 'Langkah Pembelajaran Operasional Guru dan Peserta Didik']],
      body: [
        ['Pendahuluan', step.pendahuluan.map((p, i) => `${i + 1}. ${stripRedundantListMarker(p)}`).join('\n')],
        ['Kegiatan Inti', step.kegiatanInti.map((p, i) => `${i + 1}. ${stripRedundantListMarker(p)}`).join('\n')],
        ['Penutup', step.penutup.map((p, i) => `${i + 1}. ${stripRedundantListMarker(p)}`).join('\n')],
      ],
    });
    y = (doc as any).lastAutoTable.finalY + 4;
  }

  if (y > 238) {
    doc.addPage();
    y = 13;
  }
  y = addWrappedParagraph(doc, 'D. ASESMEN, PENGAYAAN, REMEDIAL & REFLEKSI', PDF_MARGIN_X, y + 1, PDF_CONTENT_W, 5, true, 10.5, true);
  if (inti.asesmenRingkas) {
    y = addWrappedParagraph(doc, `1. Asesmen Diagnostik: ${normalizeDocText(inti.asesmenRingkas.diagnostik)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.4, false, 9.6, true);
    y = addWrappedParagraph(doc, `2. Asesmen Formatif: ${normalizeDocText(inti.asesmenRingkas.formatif)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.4, false, 9.6, true);
    y = addWrappedParagraph(doc, `3. Asesmen Sumatif: ${normalizeDocText(inti.asesmenRingkas.sumatif)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.4, false, 9.6, true);
  }
  y = addWrappedParagraph(doc, `4. Pengayaan & Remedial: ${normalizeDocText(inti.pengayaanRemedialRingkas)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.4, false, 9.6, true);
  y = addWrappedParagraph(doc, `5. Refleksi Pembelajaran: ${normalizeDocText(inti.refleksiSingkat)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.4, false, 9.6, true);

  // E. Glosarium dan Daftar Pustaka (dipindahkan dari Lampiran 9 ke dalam Modul Ajar sebelum TTD)
  if (y > 240) {
    doc.addPage();
    y = 13;
  }
  y = addWrappedParagraph(doc, 'E. GLOSARIUM DAN DAFTAR PUSTAKA', PDF_MARGIN_X, y + 1.5, PDF_CONTENT_W, 5, true, 10.5, true);
  y = addWrappedParagraph(doc, '1. Glosarium (Daftar Istilah Penting Mata Pelajaran):', PDF_MARGIN_X, y, PDF_CONTENT_W, 4.4, true, 9.6, true);
  autoTable(doc, {
    startY: y,
    margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X },
    theme: 'grid',
    rowPageBreak: 'avoid',
    styles: { font: 'times', fontSize: 8.6, valign: 'top', cellPadding: 1.5, halign: 'justify' },
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: 'bold', halign: 'left' },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 42, fontStyle: 'bold', halign: 'left' },
      2: { cellWidth: 130, halign: 'justify' },
    },
    ...tableHooks,
    head: [['No', 'Istilah Kunci', 'Definisi Operasional dalam Pembelajaran']],
    body: glosarium.map((g, idx) => [String(idx + 1), normalizeDocText(g.istilah), normalizeDocText(g.definisi)]),
  });
  y = (doc as any).lastAutoTable.finalY + 3.5;

  if (y > 250) {
    doc.addPage();
    y = 13;
  }
  y = addWrappedParagraph(doc, '2. Daftar Pustaka & Sumber Rujukan Kurikulum Merdeka:', PDF_MARGIN_X, y, PDF_CONTENT_W, 4.4, true, 9.6, true);
  for (const [idx, ref] of daftarPustaka.entries()) {
    y = addWrappedParagraph(doc, `${idx + 1}. ${stripRedundantListMarker(ref)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.2, false, 9.2, true);
  }
  y = addWrappedParagraph(doc, `3. Panduan Pemanfaatan Sumber Rujukan: ${normalizeDocText(panduanSumberRujukan)}`, PDF_MARGIN_X, y, PDF_CONTENT_W, 4.2, false, 9.2, true);

  if (y > 256) {
    doc.addPage();
    y = 14;
  }
  const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  doc.setFont('times', 'normal');
  doc.setFontSize(9.8);
  doc.text('Mengetahui,', PDF_MARGIN_X, y + 2.5);
  doc.text('Kepala Sekolah,', PDF_MARGIN_X, y + 6.8);
  doc.text(`${info.kota || mod.schoolCity || settings.schoolCity || 'Jakarta'}, ${dateStr}`, PDF_RIGHT_X, y + 2.5, { align: 'right' });
  doc.text('Guru Mata Pelajaran,', PDF_RIGHT_X, y + 6.8, { align: 'right' });
  doc.setFont('times', 'bold');
  doc.text(mod.principalName || settings.principalName, PDF_MARGIN_X, y + 22);
  doc.text(info.namaPenyusun, PDF_RIGHT_X, y + 22, { align: 'right' });
  doc.setFont('times', 'normal');
  doc.text(`NIP. ${mod.principalNip || settings.principalNip || '-'}`, PDF_MARGIN_X, y + 26.5);
  doc.text(`NIP. ${info.nipPenyusun || '-'}`, PDF_RIGHT_X, y + 26.5, { align: 'right' });

  // Lampiran 1-8: setiap lampiran dimulai rapat di atas & diratakan kanan-kiri lurus penuh 1 halaman A4
  for (const att of lampiran) {
    doc.addPage();
    let ay = 11.5;
    doc.setFont('times', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    ay = addWrappedParagraph(
      doc,
      `${normalizeDocText(info.institusi || mod.schoolName).toUpperCase()} · ${info.mataPelajaran.toUpperCase()} · KELAS ${info.kelas} (FASE ${info.fase})`,
      PDF_MARGIN_X,
      ay,
      PDF_CONTENT_W,
      3.8,
      false,
      8.5,
      true
    );
    doc.setTextColor(30, 58, 138);
    ay = addWrappedParagraph(doc, normalizeDocText(att.judul), PDF_MARGIN_X, ay - 0.5, PDF_CONTENT_W, 4.4, true, 10.2, true);
    doc.setTextColor(51, 65, 85);
    ay = addWrappedParagraph(doc, normalizeDocText(att.subjudul), PDF_MARGIN_X, ay - 0.6, PDF_CONTENT_W, 4.1, false, 9.2, true, true);
    doc.setTextColor(15, 23, 42);
    doc.setLineWidth(0.45);
    doc.line(PDF_MARGIN_X, ay - 0.3, PDF_RIGHT_X, ay - 0.3);
    ay += 3.2;

    ay = addWrappedParagraph(doc, normalizeDocText(att.pengantar), PDF_MARGIN_X, ay, PDF_CONTENT_W, 4.15, false, 9.3, true);

    for (const sec of att.bagianUtama) {
      ay = addWrappedParagraph(doc, normalizeDocText(sec.judulBagian), PDF_MARGIN_X, ay + 0.3, PDF_CONTENT_W, 4.3, true, 9.6, true);
      for (const line of sec.isi) {
        ay = addWrappedParagraph(doc, normalizeDocText(line), PDF_MARGIN_X, ay, PDF_CONTENT_W, 4.15, false, 9.3, true);
      }
      if (sec.tabel && sec.tabel.header.length > 0) {
        const colCount = sec.tabel.header.length;
        const firstIsNo = sec.tabel.header[0]?.toLowerCase().trim().replace(/\.$/, '') === 'no';
        const colPcts = getProportionalColWidths(sec.tabel.header);
        const colStyles: Record<number, any> = {};
        for (let ci = 0; ci < colCount; ci++) {
          const wMm = (colPcts[ci] / 100) * PDF_CONTENT_W;
          colStyles[ci] =
            firstIsNo && ci === 0
              ? { cellWidth: wMm, halign: 'center' }
              : { cellWidth: wMm, halign: 'justify' };
        }
        autoTable(doc, {
          startY: ay,
          margin: { left: PDF_MARGIN_X, right: PDF_MARGIN_X },
          theme: 'grid',
          rowPageBreak: 'avoid',
          styles: { font: 'times', fontSize: 8.4, valign: 'top', cellPadding: 1.5, halign: 'justify' },
          headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: 'bold', halign: 'left' },
          columnStyles: colStyles,
          ...tableHooks,
          head: [sec.tabel.header.map((h) => normalizeDocText(h))],
          body: sec.tabel.rows.map((r) => r.map((c) => normalizeDocText(c))),
        });
        ay = (doc as any).lastAutoTable.finalY + 2.8;
      }
    }
    addWrappedParagraph(doc, normalizeDocText(att.catatanPenutup), PDF_MARGIN_X, ay + 0.6, PDF_CONTENT_W, 4.1, false, 9.0, true, true);
  }

  const safeName = `${mod.subject}_Kelas_${mod.gradeLevel}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Modul_Ajar_${safeName}.pdf`);
}

export function exportCpAtpToPdf(item: CpAtpRecord, settings: SchoolSettings): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addHeaderBanner(doc, settings.schoolName, `CP & ATP KURIKULUM MERDEKA — ${item.subject}`);
  y = addWrappedParagraph(doc, `Kelas ${item.gradeLevel} (Fase ${item.phase}) | ${item.bskapVersion}`, 16, y, 176, 5, true);
  y = addWrappedParagraph(doc, `Capaian Pembelajaran: ${item.cpUtama}`, 16, y);

  autoTable(doc, {
    startY: y + 2,
    margin: { left: 16, right: 16 },
    theme: 'grid',
    styles: { font: 'times', fontSize: 9, valign: 'top' },
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    head: [['Kode', 'Elemen', 'Tujuan Pembelajaran', 'Materi Pokok', 'JP', 'Sem']],
    body: item.atpItems.map((a) => [a.kode, a.elemen, a.tujuanPembelajaran, a.materiPokok, String(a.jp), a.semester]),
  });
  doc.save(`CP_ATP_${item.subject.replace(/\s+/g, '_')}_Kelas_${item.gradeLevel}.pdf`);
}

export function exportKktpToPdf(item: KktpRecord, settings: SchoolSettings): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.text(`${settings.schoolName.toUpperCase()} — KKTP ${item.subject.toUpperCase()} KELAS ${item.gradeLevel}`, 148, 15, { align: 'center' });
  autoTable(doc, {
    startY: 22,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    styles: { font: 'times', fontSize: 8.5, valign: 'top' },
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    head: [['Kode TP', 'Tujuan Pembelajaran', 'Perlu Bimbingan', 'Cukup', 'Baik', 'Sangat Baik', 'Ketuntasan']],
    body: item.kriteria.map((k) => [
      k.kodeTp,
      k.tujuanPembelajaran,
      k.perluBimbingan,
      k.cukup,
      k.baik,
      k.sangatBaik,
      k.intervalKetuntasan,
    ]),
  });
  doc.save(`KKTP_${item.subject.replace(/\s+/g, '_')}_Kelas_${item.gradeLevel}.pdf`);
}

export function exportKaldikToPdf(
  events: KaldikEvent[],
  summary: { semester: string; totalWeeks: number; nonEffectiveWeeks: number; effectiveWeeks: number; effectiveJp: number },
  settings: SchoolSettings
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addHeaderBanner(doc, settings.schoolName, `KALDIK & MINGGU EFEKTIF (${summary.semester})`);
  y = addWrappedParagraph(
    doc,
    `Total Minggu: ${summary.totalWeeks} | Tidak Efektif: ${summary.nonEffectiveWeeks} | Efektif: ${summary.effectiveWeeks} Minggu | Estimasi JP Efektif: ${summary.effectiveJp} JP`,
    16,
    y,
    176,
    5,
    true
  );
  autoTable(doc, {
    startY: y + 2,
    margin: { left: 16, right: 16 },
    theme: 'grid',
    styles: { font: 'times', fontSize: 9, valign: 'top' },
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    head: [['Semester', 'Tanggal', 'Agenda Pendidikan', 'Kategori', 'Minggu Tdk Efektif']],
    body: events.map((e) => [e.semester, `${e.startDate} s.d. ${e.endDate}`, e.title, e.category, String(e.nonEffectiveWeeks)]),
  });
  doc.save(`Kaldik_Minggu_Efektif_${summary.semester}.pdf`);
}

export function exportGradeSheetToPdf(sheet: GradeSheetRecord, settings: SchoolSettings): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.text(`${settings.schoolName.toUpperCase()} — REKAP NILAI KELAS ${sheet.className} (${sheet.subject})`, 148, 15, { align: 'center' });
  autoTable(doc, {
    startY: 22,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    styles: { font: 'times', fontSize: 9 },
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    head: [['No', 'NISN', 'Nama Siswa', 'F1', 'F2', 'F3', 'Sumatif', 'STS', 'SAS', 'Akhir', 'Status KKTP']],
    body: sheet.rows.map((r, i) => {
      const avg = Math.round((r.formatif1 + r.formatif2 + r.formatif3 + r.sumatifMateri + r.sts + r.sas) / 6);
      return [
        String(i + 1),
        r.nisn,
        r.studentName,
        String(r.formatif1),
        String(r.formatif2),
        String(r.formatif3),
        String(r.sumatifMateri),
        String(r.sts),
        String(r.sas),
        String(avg),
        avg >= sheet.kktpThreshold ? 'Tuntas' : 'Remedial',
      ];
    }),
  });
  doc.save(`Rekap_Nilai_${sheet.className}_${sheet.subject.replace(/\s+/g, '_')}.pdf`);
}

export function exportExamToPdf(exam: ExamPackageRecord, settings: SchoolSettings): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = addHeaderBanner(doc, settings.schoolName, exam.title);
  y = addWrappedParagraph(doc, `Mapel: ${exam.subject} | Kelas ${exam.gradeLevel} | ${exam.academicYear} (${exam.semester})`, 16, y, 176, 5, true);

  y = addWrappedParagraph(doc, '1. KISI-KISI SOAL', 16, y + 1, 176, 5, true);
  autoTable(doc, {
    startY: y,
    margin: { left: 16, right: 16 },
    theme: 'grid',
    styles: { font: 'times', fontSize: 8.5, valign: 'top' },
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    head: [['No', 'Tujuan Pembelajaran', 'Materi', 'Indikator Soal', 'Level', 'Bentuk', 'No']],
    body: exam.kisiKisi.map((k) => [String(k.no), k.tujuanPembelajaran, k.materi, k.indikatorSoal, k.levelKognitif, k.bentukSoal, k.nomorSoal]),
  });

  doc.addPage();
  y = addHeaderBanner(doc, settings.schoolName, 'BAGIAN A: SOAL LITERASI PILIHAN GANDA (A–E)');
  for (const grp of exam.literacyPassages) {
    y = addWrappedParagraph(doc, grp.judulTeks, 16, y, 176, 5, true);
    y = addWrappedParagraph(doc, grp.teksBacaan, 16, y);
    y = addWrappedParagraph(doc, `(${grp.sumber})`, 16, y, 176, 4.5);
    for (const q of grp.soal) {
      y = addWrappedParagraph(doc, `${q.nomor}. ${q.pertanyaan}`, 16, y, 176, 5, true);
      (['A', 'B', 'C', 'D', 'E'] as const).forEach((o) => {
        y = addWrappedParagraph(doc, `${o}. ${q.opsi[o]}`, 20, y, 172, 4.7);
      });
    }
  }

  doc.addPage();
  y = addHeaderBanner(doc, settings.schoolName, 'BAGIAN B: BENAR/SALAH & BAGIAN C: MENJODOHKAN');
  autoTable(doc, {
    startY: y,
    margin: { left: 16, right: 16 },
    theme: 'grid',
    styles: { font: 'times', fontSize: 8.8 },
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    head: [['No', 'Pernyataan Benar / Salah', 'B / S']],
    body: exam.trueFalseItems.map((t) => [String(t.nomor), t.pernyataan, 'B / S']),
  });

  y = (doc as any).lastAutoTable.finalY + 8;
  autoTable(doc, {
    startY: y,
    margin: { left: 16, right: 16 },
    theme: 'grid',
    styles: { font: 'times', fontSize: 8.8 },
    headStyles: { fillColor: [30, 58, 138], textColor: 255 },
    head: [['No', 'Premis Kiri', 'Jodoh', 'Pilihan Jawaban (A–J)']],
    body: exam.matchingItems.map((m, i) => [String(m.nomor), m.premisKiri, '(...)', `${String.fromCharCode(65 + i)}. ${m.pilihanKanan}`]),
  });

  doc.addPage();
  y = addHeaderBanner(doc, settings.schoolName, 'BAGIAN D: SOAL ESAI & KUNCI JAWABAN');
  for (const es of exam.essayItems) {
    y = addWrappedParagraph(doc, `${es.nomor}. ${es.pertanyaan} (Skor Maks: ${es.skorMaksimal})`, 16, y);
  }
  y = addWrappedParagraph(doc, 'KUNCI JAWABAN:', 16, y + 4, 176, 5, true);
  y = addWrappedParagraph(doc, `PG: ${exam.literacyPassages.flatMap((g) => g.soal.map((s) => `${s.nomor}.${s.kunci}`)).join(', ')}`, 16, y);
  y = addWrappedParagraph(doc, `Benar/Salah: ${exam.trueFalseItems.map((t) => `${t.nomor}.${t.kunci}`).join(', ')}`, 16, y);
  y = addWrappedParagraph(doc, `Menjodohkan: ${exam.matchingItems.map((m) => `${m.nomor}.${m.hurufKunci}`).join(', ')}`, 16, y);

  doc.save(`Paket_Soal_${exam.examType}_${exam.subject.replace(/\s+/g, '_')}.pdf`);
}
