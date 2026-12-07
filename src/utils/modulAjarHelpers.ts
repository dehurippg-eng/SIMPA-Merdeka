import { getSubjectMeta } from '../data/curriculumCatalog';
import type { ModulAjarContent, ModulAttachment } from '../types';

export interface ResolvedModulAjarParts {
  glosarium: { istilah: string; definisi: string }[];
  daftarPustaka: string[];
  panduanSumberRujukan: string;
  lampiran: ModulAttachment[];
}

export function resolveModulAjarParts(content: ModulAjarContent): ResolvedModulAjarParts {
  const inti = content.kompetensiInti;
  const info = content.informasiUmum;
  const subjectMeta = getSubjectMeta(info.mataPelajaran);
  const cleanChapter = (info.babMateri || '').replace(/^Bab \d+:\s*|^Unit \d+:\s*/i, '');

  const rawLampiran = Array.isArray(content.lampiran) ? content.lampiran : [];
  const legacyL9 = rawLampiran.find(
    (att) => att.nomor === 9 || /glosarium.*daftar pustaka/i.test(att.judul || '')
  );

  // Extract glosarium from kompetensiInti first, then legacy Lampiran 9 table, then catalog seed
  let glosarium: { istilah: string; definisi: string }[] = [];
  if (Array.isArray(inti.glosarium) && inti.glosarium.length > 0) {
    glosarium = inti.glosarium;
  } else if (legacyL9) {
    const glosSec = legacyL9.bagianUtama?.find((s) => s.tabel && s.tabel.rows.length > 0);
    if (glosSec?.tabel?.rows) {
      glosarium = glosSec.tabel.rows.map((r) => ({
        istilah: String(r[1] || r[0] || ''),
        definisi: String(r[2] || r[1] || ''),
      }));
    }
  }
  if (glosarium.length === 0) {
    glosarium = subjectMeta.glossarySeed;
  }

  // Extract daftar pustaka
  let daftarPustaka: string[] = [];
  if (Array.isArray(inti.daftarPustaka) && inti.daftarPustaka.length > 0) {
    daftarPustaka = inti.daftarPustaka;
  } else if (legacyL9) {
    const pustakaSec = legacyL9.bagianUtama?.find((s) =>
      /daftar pustaka|sumber rujukan/i.test(s.judulBagian || '')
    );
    if (pustakaSec?.isi?.length) {
      daftarPustaka = pustakaSec.isi.map((item) => item.replace(/^\d+\.\s*/, '').trim());
    }
  }
  if (daftarPustaka.length === 0) {
    daftarPustaka = [
      ...subjectMeta.bibliographySeed,
      'Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi. 2024. Panduan Pembelajaran dan Asesmen Pendidikan Anak Usia Dini, Pendidikan Dasar, dan Menengah (Edisi Revisi). Jakarta: BSKAP Kemendikbudristek.',
      'Peraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi Republik Indonesia tentang Standar Proses dan Standar Penilaian Pendidikan pada Kurikulum Merdeka.',
    ];
  }

  // Extract panduan sumber rujukan
  let panduanSumberRujukan = inti.panduanSumberRujukan || '';
  if (!panduanSumberRujukan && legacyL9) {
    const panduanSec = legacyL9.bagianUtama?.find((s) =>
      /panduan pemanfaatan/i.test(s.judulBagian || '')
    );
    panduanSumberRujukan = panduanSec?.isi?.join(' ') || '';
  }
  if (!panduanSumberRujukan) {
    panduanSumberRujukan = `Peserta didik dianjurkan menelusuri buku teks utama serta sumber bacaan digital terkait materi "${cleanChapter || info.mataPelajaran}" secara bertanggung jawab dengan selalu mencantumkan sitasi apabila mengutip data atau pendapat ahli ke dalam laporan kelompok maupun tugas proyek.`;
  }

  // Filter out Lampiran 9 so only Lampiran 1-8 remain as attachments, and normalize table rows
  const lampiran = rawLampiran
    .filter((att) => att.nomor !== 9 && !/glosarium.*daftar pustaka/i.test(att.judul || ''))
    .map((att) => ({
      ...att,
      bagianUtama: Array.isArray(att.bagianUtama)
        ? att.bagianUtama.map((sec: any) => {
            if (!sec?.tabel) return sec;
            const rawTabel = sec.tabel;
            let rows: string[][] = [];
            if (Array.isArray(rawTabel.rows)) {
              rows = rawTabel.rows.map((r: any) =>
                Array.isArray(r) ? r.map(String) : Array.isArray(r?.cells) ? r.cells.map(String) : []
              );
            } else if (Array.isArray(rawTabel.rowItems)) {
              rows = rawTabel.rowItems.map((r: any) =>
                Array.isArray(r?.cells) ? r.cells.map(String) : Array.isArray(r) ? r.map(String) : []
              );
            }
            return {
              ...sec,
              tabel: {
                header: Array.isArray(rawTabel.header) ? rawTabel.header.map(String) : [],
                rows,
              },
            };
          })
        : [],
    }));

  return {
    glosarium,
    daftarPustaka,
    panduanSumberRujukan,
    lampiran,
  };
}

export function normalizeDocText(text: string | undefined | null): string {
  if (!text) return '-';
  return String(text)
    .replace(/\r\n?/g, ' ')
    .replace(/\t+/g, ' ')
    .replace(/\.{8,}/g, (m) => {
      const chunks = Math.max(1, Math.min(4, Math.round(m.length / 8)));
      return Array.from({ length: chunks }, () => '.......').join(' ');
    })
    .replace(/_{8,}/g, (m) => {
      const chunks = Math.max(1, Math.min(4, Math.round(m.length / 8)));
      return Array.from({ length: chunks }, () => '_______').join(' ');
    })
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function stripRedundantListMarker(text: string | undefined | null): string {
  const clean = normalizeDocText(text);
  return clean.replace(/^(?:[-•*]\s+|\d{1,2}[.)]\s+)/, '').trim();
}

export function getProportionalColWidths(headers: string[]): number[] {
  if (!headers || headers.length === 0) return [];
  if (headers.length === 1) return [100];

  const weights = headers.map((rawH, idx) => {
    const h = rawH.toLowerCase().trim();
    if (idx === 0 && /^no\.?$/.test(h)) return 6;
    if (/^(nilai awal|nilai akhir|bobot|skor)$/.test(h) || /^nilai /.test(h) || /^bobot /.test(h)) return 11;
    if (/^(beriman|bernalar|gotong royong|kreatif|keterangan|status)$/.test(h) || h.includes('berakhlak') || h.includes('kritis') || h.includes('mandiri')) return 13;
    if (/^(nama|aspek|dimensi|kriteria|kategori)/.test(h)) return 18;
    if (h.includes('pertanyaan') || h.includes('penjelasan') || h.includes('analisis') || h.includes('solusi') || h.includes('definisi') || h.includes('catatan') || h.includes('rencana') || h.includes('jawaban') || h.includes('indikator') || h.includes('strategi') || h.includes('formula')) return 26;
    return 18;
  });

  const hasNoCol = /^no\.?$/.test(headers[0].toLowerCase().trim());
  if (hasNoCol) {
    const restSum = weights.slice(1).reduce((a, b) => a + b, 0) || 1;
    const restWidths = weights.slice(1).map((w) => Math.max(8, Math.floor((w / restSum) * 94)));
    const used = 6 + restWidths.reduce((a, b) => a + b, 0);
    restWidths[restWidths.length - 1] += 100 - used;
    return [6, ...restWidths];
  }

  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const pcts = weights.map((w) => Math.max(8, Math.floor((w / total) * 100)));
  const used = pcts.reduce((a, b) => a + b, 0);
  pcts[pcts.length - 1] += 100 - used;
  return pcts;
}

