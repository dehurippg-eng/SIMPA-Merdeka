import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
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

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 500);
}

const THIN_BORDER = {
  top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
};

const NO_CELL_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const NO_TABLE_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function makeCell(
  text: string,
  opts?: {
    bold?: boolean;
    bg?: string;
    widthPct?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    size?: number;
  }
): TableCell {
  const lines = String(text || '-')
    .split('\n')
    .map((line) => normalizeDocText(line))
    .filter((line) => line.length > 0);
  const safeLines = lines.length > 0 ? lines : ['-'];

  return new TableCell({
    verticalAlign: VerticalAlign.TOP,
    shading: opts?.bg ? { fill: opts.bg } : undefined,
    width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    margins: { top: 60, bottom: 60, left: 95, right: 95 },
    borders: THIN_BORDER,
    children: safeLines.map(
      (line, idx) =>
        new Paragraph({
          alignment: opts?.align || AlignmentType.BOTH,
          spacing: { before: 0, after: idx === safeLines.length - 1 ? 0 : 40, line: 245 },
          children: [
            new TextRun({
              text: line,
              bold: Boolean(opts?.bold),
              size: opts?.size || 19,
              font: 'Times New Roman',
            }),
          ],
        })
    ),
  });
}

function makeParagraph(
  text: string,
  opts?: {
    bold?: boolean;
    italic?: boolean;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceAfter?: number;
    size?: number;
    pageBreakBefore?: boolean;
  }
): Paragraph {
  return new Paragraph({
    pageBreakBefore: Boolean(opts?.pageBreakBefore),
    alignment: opts?.align || AlignmentType.BOTH,
    spacing: { before: 20, after: opts?.spaceAfter ?? 65, line: 252 },
    children: [
      new TextRun({
        text: normalizeDocText(text),
        bold: Boolean(opts?.bold),
        italics: Boolean(opts?.italic),
        size: opts?.size || 21,
        font: 'Times New Roman',
      }),
    ],
  });
}

function makeHeading(text: string, pageBreakBefore = false): Paragraph {
  return new Paragraph({
    pageBreakBefore,
    heading: HeadingLevel.HEADING_2,
    alignment: AlignmentType.BOTH,
    spacing: { before: pageBreakBefore ? 0 : 90, after: 55 },
    children: [
      new TextRun({
        text: normalizeDocText(text),
        bold: true,
        size: 22,
        color: '1E3A8A',
        font: 'Times New Roman',
      }),
    ],
  });
}

function makeKopSurat(schoolName: string, subtitle: string): Paragraph[] {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 20 },
      children: [
        new TextRun({
          text: schoolName.toUpperCase(),
          bold: true,
          size: 26,
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 90 },
      border: {
        bottom: { style: BorderStyle.DOUBLE, size: 12, color: '0F172A' },
      },
      children: [
        new TextRun({
          text: subtitle,
          bold: true,
          size: 20,
          font: 'Times New Roman',
        }),
      ],
    }),
  ];
}

function makeSignatureTable(params: {
  city: string;
  principalName: string;
  principalNip: string;
  teacherName: string;
  teacherNip: string;
}): Table {
  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_TABLE_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.TOP,
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
            borders: NO_CELL_BORDERS,
            children: [
              makeParagraph('Mengetahui,', { align: AlignmentType.LEFT, spaceAfter: 30 }),
              makeParagraph('Kepala Sekolah,', { align: AlignmentType.LEFT, spaceAfter: 30 }),
              makeParagraph(' ', { align: AlignmentType.LEFT, spaceAfter: 420 }),
              makeParagraph(params.principalName || 'Kepala Sekolah', { bold: true, align: AlignmentType.LEFT, spaceAfter: 20 }),
              makeParagraph(`NIP. ${params.principalNip || '-'}`, { align: AlignmentType.LEFT, spaceAfter: 0 }),
            ],
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.TOP,
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
            borders: NO_CELL_BORDERS,
            children: [
              makeParagraph(`${params.city || 'Jakarta'}, ${dateStr}`, { align: AlignmentType.RIGHT, spaceAfter: 30 }),
              makeParagraph('Guru Mata Pelajaran,', { align: AlignmentType.RIGHT, spaceAfter: 30 }),
              makeParagraph(' ', { align: AlignmentType.RIGHT, spaceAfter: 420 }),
              makeParagraph(params.teacherName, { bold: true, align: AlignmentType.RIGHT, spaceAfter: 20 }),
              makeParagraph(`NIP. ${params.teacherNip || '-'}`, { align: AlignmentType.RIGHT, spaceAfter: 0 }),
            ],
          }),
        ],
      }),
    ],
  });
}

export async function exportModulAjarToDocx(
  mod: ModulAjarRecord,
  settings: SchoolSettings
): Promise<void> {
  const info = mod.content.informasiUmum;
  const inti = mod.content.kompetensiInti;
  const { glosarium, daftarPustaka, panduanSumberRujukan, lampiran } = resolveModulAjarParts(mod.content);

  const children: (Paragraph | Table)[] = [
    ...makeKopSurat(
      info.institusi || mod.schoolName,
      `MODUL AJAR KURIKULUM MERDEKA — ${info.mataPelajaran.toUpperCase()} (KELAS ${info.kelas} / FASE ${info.fase})`
    ),
    makeHeading('A. INFORMASI UMUM'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        ['Nama Penyusun / NIP', `${normalizeDocText(info.namaPenyusun)} / NIP. ${normalizeDocText(info.nipPenyusun || '-')}`],
        ['Satuan Pendidikan', normalizeDocText(info.institusi)],
        ['Tahun Pelajaran / Semester', `${info.tahunPelajaran} / Semester ${info.semester}`],
        ['Jenjang / Kelas / Fase', `${info.jenjang || 'SMA / SMK'} / Kelas ${info.kelas} / Fase ${info.fase}`],
        ['Mata Pelajaran', normalizeDocText(info.mataPelajaran)],
        ['Bab / Materi Pokok', normalizeDocText(info.babMateri)],
        ['Alokasi Waktu', normalizeDocText(info.alokasiWaktu)],
        ['Model Pembelajaran', normalizeDocText(info.modelPembelajaran)],
        ['Sarana & Prasarana', normalizeDocText((info.saranaPrasarana || []).join('; ') || '-')],
        ['Media Pembelajaran', normalizeDocText(info.mediaPembelajaran.join('; '))],
        ['Target Peserta Didik', normalizeDocText(info.targetPesertaDidik)],
        ['Profil Pelajar Pancasila', normalizeDocText(info.profilPelajarPancasila.join(', '))],
        ['Kompetensi Awal', normalizeDocText(info.kompetensiAwal)],
      ].map(
        ([k, v]) =>
          new TableRow({
            children: [
              makeCell(k, { bold: true, bg: 'F1F5F9', widthPct: 31, align: AlignmentType.LEFT }),
              makeCell(v, { widthPct: 69, align: AlignmentType.BOTH }),
            ],
          })
      ),
    }),
    makeHeading('B. KOMPONEN INTI'),
    makeParagraph('1. Capaian Pembelajaran (CP):', { bold: true, spaceAfter: 30 }),
    makeParagraph(inti.capaianPembelajaran, { spaceAfter: 50 }),
    makeParagraph('2. Tujuan Pembelajaran (TP):', { bold: true, spaceAfter: 30 }),
    ...inti.tujuanPembelajaran.map((tp, i) => makeParagraph(`${i + 1}. ${stripRedundantListMarker(tp)}`, { spaceAfter: 35 })),
    makeParagraph('3. Alur Tujuan Pembelajaran (ATP):', { bold: true, spaceAfter: 30 }),
    ...inti.alurTujuanPembelajaran.map((atp, i) => makeParagraph(`${i + 1}. ${stripRedundantListMarker(atp)}`, { spaceAfter: 35 })),
    makeParagraph('4. Pemahaman Bermakna:', { bold: true, spaceAfter: 30 }),
    makeParagraph(inti.pemahamanBermakna, { spaceAfter: 50 }),
    makeParagraph('5. Pertanyaan Pemantik:', { bold: true, spaceAfter: 30 }),
    ...inti.pertanyaanPemantik.map((q, i) => makeParagraph(`${i + 1}. ${stripRedundantListMarker(q)}`, { spaceAfter: 35 })),
    ...(inti.persiapanPembelajaran?.length
      ? [
          makeParagraph('6. Persiapan Pembelajaran Guru:', { bold: true, spaceAfter: 30 }),
          ...inti.persiapanPembelajaran.map((prep, i) =>
            makeParagraph(`${i + 1}. ${stripRedundantListMarker(prep)}`, { spaceAfter: 35 })
          ),
        ]
      : []),
    makeHeading(`C. SKENARIO KEGIATAN PEMBELAJARAN (${mod.meetingsCount}× PERTEMUAN)`),
  ];

  for (const step of inti.kegiatanPembelajaran) {
    children.push(
      makeParagraph(
        `Pertemuan Ke-${step.pertemuanKe}: ${normalizeDocText(step.topikPertemuan)} (${step.alokasiWaktu})`,
        { bold: true, spaceAfter: 45 }
      )
    );
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              makeCell('Tahap', { bold: true, bg: 'E2E8F0', widthPct: 20, align: AlignmentType.LEFT }),
              makeCell('Deskripsi Aktivitas Guru dan Peserta Didik', { bold: true, bg: 'E2E8F0', widthPct: 80, align: AlignmentType.LEFT }),
            ],
          }),
          new TableRow({
            children: [
              makeCell('Pendahuluan', { bold: true, bg: 'F8FAFC', widthPct: 20, align: AlignmentType.LEFT }),
              makeCell(step.pendahuluan.map((p, i) => `${i + 1}. ${stripRedundantListMarker(p)}`).join('\n'), { widthPct: 80, align: AlignmentType.BOTH }),
            ],
          }),
          new TableRow({
            children: [
              makeCell('Kegiatan Inti', { bold: true, bg: 'F8FAFC', widthPct: 20, align: AlignmentType.LEFT }),
              makeCell(step.kegiatanInti.map((p, i) => `${i + 1}. ${stripRedundantListMarker(p)}`).join('\n'), { widthPct: 80, align: AlignmentType.BOTH }),
            ],
          }),
          new TableRow({
            children: [
              makeCell('Penutup', { bold: true, bg: 'F8FAFC', widthPct: 20, align: AlignmentType.LEFT }),
              makeCell(step.penutup.map((p, i) => `${i + 1}. ${stripRedundantListMarker(p)}`).join('\n'), { widthPct: 80, align: AlignmentType.BOTH }),
            ],
          }),
        ],
      })
    );
  }

  children.push(
    makeHeading('D. ASESMEN, PENGAYAAN, REMEDIAL & REFLEKSI'),
    makeParagraph(`1. Asesmen Diagnostik: ${inti.asesmenRingkas.diagnostik}`, { spaceAfter: 35 }),
    makeParagraph(`2. Asesmen Formatif: ${inti.asesmenRingkas.formatif}`, { spaceAfter: 35 }),
    makeParagraph(`3. Asesmen Sumatif: ${inti.asesmenRingkas.sumatif}`, { spaceAfter: 35 }),
    makeParagraph(`4. Pengayaan & Remedial: ${inti.pengayaanRemedialRingkas}`, { spaceAfter: 35 }),
    makeParagraph(`5. Refleksi Pembelajaran: ${inti.refleksiSingkat}`, { spaceAfter: 90 }),
    makeHeading('E. GLOSARIUM DAN DAFTAR PUSTAKA'),
    makeParagraph('1. Glosarium (Daftar Istilah Penting Mata Pelajaran):', { bold: true, spaceAfter: 35 }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            makeCell('No', { bold: true, bg: 'E2E8F0', widthPct: 7, align: AlignmentType.CENTER, size: 18 }),
            makeCell('Istilah Kunci', { bold: true, bg: 'E2E8F0', widthPct: 25, align: AlignmentType.LEFT, size: 18 }),
            makeCell('Definisi Operasional dalam Pembelajaran', { bold: true, bg: 'E2E8F0', widthPct: 68, align: AlignmentType.LEFT, size: 18 }),
          ],
        }),
        ...glosarium.map(
          (g, idx) =>
            new TableRow({
              children: [
                makeCell(String(idx + 1), { widthPct: 7, align: AlignmentType.CENTER, size: 18 }),
                makeCell(g.istilah, { bold: true, widthPct: 25, align: AlignmentType.LEFT, size: 18 }),
                makeCell(g.definisi, { widthPct: 68, align: AlignmentType.BOTH, size: 18 }),
              ],
            })
        ),
      ],
    }),
    makeParagraph('2. Daftar Pustaka & Sumber Rujukan Kurikulum Merdeka:', { bold: true, spaceAfter: 30 }),
    ...daftarPustaka.map((ref, idx) => makeParagraph(`${idx + 1}. ${stripRedundantListMarker(ref)}`, { spaceAfter: 35, size: 19 })),
    makeParagraph(`3. Panduan Pemanfaatan Sumber Rujukan: ${panduanSumberRujukan}`, { spaceAfter: 110, size: 19 }),
    makeSignatureTable({
      city: info.kota || mod.schoolCity || settings.schoolCity || 'Jakarta',
      principalName: mod.principalName || settings.principalName,
      principalNip: mod.principalNip || settings.principalNip,
      teacherName: info.namaPenyusun,
      teacherNip: info.nipPenyusun,
    })
  );

  // Setiap Lampiran (1-8) memulai tepat di atas halaman baru agar penuh 1 halaman A4 per lampiran
  for (const att of lampiran) {
    children.push(
      new Paragraph({
        pageBreakBefore: true,
        alignment: AlignmentType.BOTH,
        spacing: { before: 0, after: 20 },
        children: [
          new TextRun({
            text: `${(info.institusi || mod.schoolName).toUpperCase()} · ${info.mataPelajaran.toUpperCase()} · KELAS ${info.kelas} (FASE ${info.fase})`,
            size: 18,
            color: '475569',
            font: 'Times New Roman',
          }),
        ],
      })
    );
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        alignment: AlignmentType.BOTH,
        spacing: { before: 0, after: 40 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 8, color: '0F172A' },
        },
        children: [
          new TextRun({
            text: normalizeDocText(att.judul),
            bold: true,
            size: 22,
            color: '1E3A8A',
            font: 'Times New Roman',
          }),
        ],
      })
    );
    children.push(makeParagraph(att.subjudul, { bold: true, italic: true, spaceAfter: 50, size: 20 }));
    children.push(makeParagraph(att.pengantar, { spaceAfter: 70, size: 20 }));

    for (const sec of att.bagianUtama) {
      children.push(makeParagraph(sec.judulBagian, { bold: true, spaceAfter: 40, size: 20 }));
      for (const line of sec.isi) {
        children.push(makeParagraph(line, { spaceAfter: 40, size: 19 }));
      }
      if (sec.tabel && sec.tabel.header.length > 0) {
        const colPcts = getProportionalColWidths(sec.tabel.header);
        const firstIsNo = sec.tabel.header[0]?.toLowerCase().trim().replace(/\.$/, '') === 'no';
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: sec.tabel.header.map((h, hIdx) =>
                  makeCell(h, {
                    bold: true,
                    bg: 'E2E8F0',
                    align: firstIsNo && hIdx === 0 ? AlignmentType.CENTER : AlignmentType.LEFT,
                    widthPct: colPcts[hIdx],
                    size: 18,
                  })
                ),
              }),
              ...sec.tabel.rows.map(
                (r) =>
                  new TableRow({
                    children: r.map((cell, cIdx) =>
                      makeCell(cell, {
                        align: firstIsNo && cIdx === 0 ? AlignmentType.CENTER : AlignmentType.BOTH,
                        widthPct: colPcts[cIdx],
                        size: 18,
                      })
                    ),
                  })
              ),
            ],
          })
        );
      }
    }
    children.push(makeParagraph(att.catatanPenutup, { italic: true, spaceAfter: 40, size: 18 }));
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 620, bottom: 620, left: 840, right: 840 },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeName = `${mod.subject}_Kelas_${mod.gradeLevel}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerDownload(blob, `Modul_Ajar_${safeName}.docx`);
}

export async function exportCpAtpToDocx(item: CpAtpRecord, settings: SchoolSettings): Promise<void> {
  const doc = new Document({
    sections: [
      {
        children: [
          ...makeKopSurat(
            settings.schoolName,
            `CAPAIAN PEMBELAJARAN (CP) & ALUR TUJUAN PEMBELAJARAN (ATP)`
          ),
          makeParagraph(`Mata Pelajaran: ${item.subject} | Kelas ${item.gradeLevel} (Fase ${item.phase}) | Versi: ${item.bskapVersion}`, { bold: true }),
          makeHeading('1. Capaian Pembelajaran Utama'),
          makeParagraph(item.cpUtama),
          makeHeading('2. Capaian per Elemen'),
          ...item.elemenList.map((e) => makeParagraph(`• ${e.namaElemen}: ${e.capaianElemen}`)),
          makeHeading('3. Tabel Alur Tujuan Pembelajaran (ATP)'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: ['Kode', 'Elemen', 'Tujuan Pembelajaran', 'Materi Pokok', 'JP', 'Semester'].map((h) =>
                  makeCell(h, { bold: true, bg: 'E2E8F0', align: AlignmentType.LEFT })
                ),
              }),
              ...item.atpItems.map(
                (atp) =>
                  new TableRow({
                    children: [
                      makeCell(atp.kode, { bold: true }),
                      makeCell(atp.elemen),
                      makeCell(atp.tujuanPembelajaran),
                      makeCell(atp.materiPokok),
                      makeCell(String(atp.jp), { align: AlignmentType.CENTER }),
                      makeCell(atp.semester, { align: AlignmentType.CENTER }),
                    ],
                  })
              ),
            ],
          }),
        ],
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `CP_ATP_${item.subject.replace(/\s+/g, '_')}_Kelas_${item.gradeLevel}.docx`);
}

export async function exportKktpToDocx(item: KktpRecord, settings: SchoolSettings): Promise<void> {
  const doc = new Document({
    sections: [
      {
        children: [
          ...makeKopSurat(settings.schoolName, 'KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP)'),
          makeParagraph(
            `Mata Pelajaran: ${item.subject} | Kelas ${item.gradeLevel} | Tahun Pelajaran ${item.academicYear} (${item.semester}) | Pendekatan: ${item.pendekatan} | Batas Tuntas: ≥ ${item.batasTuntas}`,
            { bold: true }
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: ['Kode TP', 'Tujuan Pembelajaran', 'Perlu Bimbingan', 'Cukup', 'Baik', 'Sangat Baik'].map((h) =>
                  makeCell(h, { bold: true, bg: 'E2E8F0', align: AlignmentType.LEFT })
                ),
              }),
              ...item.kriteria.map(
                (k) =>
                  new TableRow({
                    children: [
                      makeCell(k.kodeTp, { bold: true }),
                      makeCell(k.tujuanPembelajaran),
                      makeCell(k.perluBimbingan),
                      makeCell(k.cukup),
                      makeCell(k.baik),
                      makeCell(k.sangatBaik),
                    ],
                  })
              ),
            ],
          }),
        ],
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `KKTP_${item.subject.replace(/\s+/g, '_')}_Kelas_${item.gradeLevel}.docx`);
}

export async function exportKaldikToDocx(
  events: KaldikEvent[],
  summary: { semester: string; totalWeeks: number; nonEffectiveWeeks: number; effectiveWeeks: number; effectiveJp: number },
  settings: SchoolSettings
): Promise<void> {
  const doc = new Document({
    sections: [
      {
        children: [
          ...makeKopSurat(settings.schoolName, `KALENDER PENDIDIKAN & ANALISIS MINGGU EFEKTIF (${summary.semester.toUpperCase()})`),
          makeParagraph(
            `Total Minggu Semester: ${summary.totalWeeks} Minggu | Minggu Tidak Efektif: ${summary.nonEffectiveWeeks} Minggu | Minggu Efektif Pembelajaran: ${summary.effectiveWeeks} Minggu | Estimasi Jam Efektif: ${summary.effectiveJp} JP`,
            { bold: true }
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: ['Semester', 'Tanggal', 'Agenda / Kegiatan Pendidikan', 'Kategori', 'Minggu Tdk Efektif'].map((h) =>
                  makeCell(h, { bold: true, bg: 'E2E8F0', align: AlignmentType.LEFT })
                ),
              }),
              ...events.map(
                (ev) =>
                  new TableRow({
                    children: [
                      makeCell(ev.semester),
                      makeCell(`${ev.startDate} s.d. ${ev.endDate}`),
                      makeCell(ev.title),
                      makeCell(ev.category),
                      makeCell(String(ev.nonEffectiveWeeks), { align: AlignmentType.CENTER }),
                    ],
                  })
              ),
            ],
          }),
        ],
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `Kaldik_Minggu_Efektif_${summary.semester}.docx`);
}

export async function exportGradeSheetToDocx(sheet: GradeSheetRecord, settings: SchoolSettings): Promise<void> {
  const doc = new Document({
    sections: [
      {
        children: [
          ...makeKopSurat(settings.schoolName, 'REKAPITULASI NILAI HASIL BELAJAR PESERTA DIDIK'),
          makeParagraph(
            `Kelas: ${sheet.className} | Mata Pelajaran: ${sheet.subject} | Tahun Pelajaran: ${sheet.academicYear} (${sheet.semester}) | KKTP: ≥ ${sheet.kktpThreshold}`,
            { bold: true }
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: ['No', 'NISN', 'Nama Siswa', 'F1', 'F2', 'F3', 'Sumatif', 'STS', 'SAS', 'Nilai Akhir', 'Status KKTP'].map((h) =>
                  makeCell(h, { bold: true, bg: 'E2E8F0', align: AlignmentType.CENTER })
                ),
              }),
              ...sheet.rows.map((r, idx) => {
                const avg = Math.round((r.formatif1 + r.formatif2 + r.formatif3 + r.sumatifMateri + r.sts + r.sas) / 6);
                return new TableRow({
                  children: [
                    makeCell(String(idx + 1), { align: AlignmentType.CENTER }),
                    makeCell(r.nisn),
                    makeCell(r.studentName),
                    makeCell(String(r.formatif1), { align: AlignmentType.CENTER }),
                    makeCell(String(r.formatif2), { align: AlignmentType.CENTER }),
                    makeCell(String(r.formatif3), { align: AlignmentType.CENTER }),
                    makeCell(String(r.sumatifMateri), { align: AlignmentType.CENTER }),
                    makeCell(String(r.sts), { align: AlignmentType.CENTER }),
                    makeCell(String(r.sas), { align: AlignmentType.CENTER }),
                    makeCell(String(avg), { bold: true, align: AlignmentType.CENTER }),
                    makeCell(avg >= sheet.kktpThreshold ? 'Tuntas' : 'Remedial', { align: AlignmentType.CENTER }),
                  ],
                });
              }),
            ],
          }),
        ],
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `Rekap_Nilai_${sheet.className}_${sheet.subject.replace(/\s+/g, '_')}.docx`);
}

export async function exportExamToDocx(exam: ExamPackageRecord, settings: SchoolSettings): Promise<void> {
  const children: (Paragraph | Table)[] = [
    ...makeKopSurat(settings.schoolName, exam.title.toUpperCase()),
    makeParagraph(
      `Mata Pelajaran: ${exam.subject} | Kelas ${exam.gradeLevel} | Tahun Pelajaran ${exam.academicYear} (${exam.semester}) | Bab: ${exam.chapter}`,
      { bold: true }
    ),
    makeHeading('BAGIAN 1: KISI-KISI PENULISAN SOAL'),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: ['No', 'Tujuan Pembelajaran', 'Materi', 'Indikator Soal', 'Level', 'Bentuk', 'No. Soal'].map((h) =>
            makeCell(h, { bold: true, bg: 'E2E8F0', align: AlignmentType.LEFT })
          ),
        }),
        ...exam.kisiKisi.map(
          (k) =>
            new TableRow({
              children: [
                makeCell(String(k.no), { align: AlignmentType.CENTER }),
                makeCell(k.tujuanPembelajaran),
                makeCell(k.materi),
                makeCell(k.indikatorSoal),
                makeCell(k.levelKognitif),
                makeCell(k.bentukSoal),
                makeCell(k.nomorSoal, { align: AlignmentType.CENTER }),
              ],
            })
        ),
      ],
    }),
    makeHeading('BAGIAN A: SOAL LITERASI PILIHAN GANDA (A–E)', true),
  ];

  for (const grp of exam.literacyPassages) {
    children.push(makeParagraph(`Bacalah teks berikut dengan saksama untuk menjawab soal nomor ${grp.soal[0]?.nomor}–${grp.soal[grp.soal.length - 1]?.nomor}!`, { italic: true, spaceAfter: 60 }));
    children.push(makeParagraph(grp.judulTeks, { bold: true, align: AlignmentType.CENTER, spaceAfter: 60 }));
    children.push(makeParagraph(grp.teksBacaan, { spaceAfter: 60 }));
    children.push(makeParagraph(`(${grp.sumber})`, { italic: true, size: 18, align: AlignmentType.RIGHT, spaceAfter: 120 }));
    for (const q of grp.soal) {
      children.push(makeParagraph(`${q.nomor}. ${q.pertanyaan}`, { bold: true, spaceAfter: 40 }));
      (['A', 'B', 'C', 'D', 'E'] as const).forEach((opt) => {
        children.push(makeParagraph(`   ${opt}. ${q.opsi[opt]}`, { spaceAfter: 20 }));
      });
    }
  }

  children.push(makeHeading('BAGIAN B: SOAL BENAR / SALAH (10 BUTIR)', true));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: ['No', 'Pernyataan', 'Pilihan (B / S)'].map((h) =>
            makeCell(h, { bold: true, bg: 'E2E8F0', align: AlignmentType.LEFT })
          ),
        }),
        ...exam.trueFalseItems.map(
          (tf) =>
            new TableRow({
              children: [
                makeCell(String(tf.nomor), { widthPct: 8, align: AlignmentType.CENTER }),
                makeCell(tf.pernyataan, { widthPct: 74 }),
                makeCell('Benar  /  Salah', { widthPct: 18, align: AlignmentType.CENTER }),
              ],
            })
        ),
      ],
    })
  );

  children.push(makeHeading('BAGIAN C: SOAL MENJODOHKAN (10 BUTIR)'));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: ['No', 'Premis / Pernyataan (Kolom Kiri)', 'Jodoh', 'Pilihan Jawaban (Kolom Kanan)'].map((h) =>
            makeCell(h, { bold: true, bg: 'E2E8F0', align: AlignmentType.LEFT })
          ),
        }),
        ...exam.matchingItems.map((m, idx) => {
          const letter = String.fromCharCode(65 + idx);
          return new TableRow({
            children: [
              makeCell(String(m.nomor), { widthPct: 7, align: AlignmentType.CENTER }),
              makeCell(m.premisKiri, { widthPct: 38 }),
              makeCell('(...)', { widthPct: 10, align: AlignmentType.CENTER }),
              makeCell(`${letter}. ${m.pilihanKanan}`, { widthPct: 45 }),
            ],
          });
        }),
      ],
    })
  );

  children.push(makeHeading('BAGIAN D: SOAL ESAI / URAIAN (5 BUTIR)', true));
  for (const es of exam.essayItems) {
    children.push(makeParagraph(`${es.nomor}. ${es.pertanyaan} (Skor Maks: ${es.skorMaksimal})`, { spaceAfter: 120 }));
  }

  children.push(makeHeading('KUNCI JAWABAN & PEDOMAN PENSKORAN', true));
  children.push(
    makeParagraph(
      `Kunci PG Literasi: ${exam.literacyPassages.flatMap((g) => g.soal.map((s) => `${s.nomor}.${s.kunci}`)).join(', ')}`,
      { spaceAfter: 60 }
    )
  );
  children.push(
    makeParagraph(
      `Kunci Benar/Salah: ${exam.trueFalseItems.map((t) => `${t.nomor}.${t.kunci}`).join(', ')}`,
      { spaceAfter: 60 }
    )
  );
  children.push(
    makeParagraph(
      `Kunci Menjodohkan: ${exam.matchingItems.map((m) => `${m.nomor}.${m.hurufKunci}`).join(', ')}`,
      { spaceAfter: 100 }
    )
  );
  for (const es of exam.essayItems) {
    children.push(makeParagraph(`Esai No. ${es.nomor}: ${es.pedomanJawaban}`, { spaceAfter: 60 }));
  }

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `Paket_Soal_${exam.examType}_${exam.subject.replace(/\s+/g, '_')}.docx`);
}
