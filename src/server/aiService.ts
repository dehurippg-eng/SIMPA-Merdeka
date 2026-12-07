import { GoogleGenAI, Type } from '@google/genai';
import {
  buildExampleModulAjar,
  getPhaseFromGrade,
  getSubjectMeta,
} from '../data/curriculumCatalog.ts';
import type {
  CpAtpRecord,
  ExamPackageRecord,
  GradeLevel,
  KktpCriterion,
  ModulAjarContent,
  SemesterType,
} from '../types.ts';

export class AiServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'AI_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new AiServiceError(
      'GEMINI_API_KEY belum dikonfigurasi pada Secrets server. Silakan atur kunci API di Settings > Secrets.',
      503,
      'API_KEY_MISSING'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseUpstreamAiError(err: unknown): {
  status: number;
  code: string;
  rawMessage: string;
} {
  const msg = err instanceof Error ? err.message : String(err || '');
  const numericStatus =
    typeof (err as any)?.status === 'number'
      ? Number((err as any).status)
      : msg.includes('"code":429') || msg.includes('RESOURCE_EXHAUSTED')
        ? 429
        : msg.includes('"code":503') || msg.includes('UNAVAILABLE')
          ? 503
          : msg.includes('"code":403') || msg.includes('PERMISSION_DENIED')
            ? 403
            : msg.includes('"code":400') || msg.includes('API_KEY_INVALID')
              ? 400
              : 500;

  if (numericStatus === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, code: 'RESOURCE_EXHAUSTED', rawMessage: msg };
  }
  if (numericStatus === 503 || msg.includes('UNAVAILABLE')) {
    return { status: 503, code: 'UNAVAILABLE', rawMessage: msg };
  }
  if (numericStatus === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return { status: 403, code: 'API_KEY_INVALID', rawMessage: msg };
  }
  return { status: 500, code: 'AI_UPSTREAM_ERROR', rawMessage: msg };
}

async function generateWithFallbackModels(
  ai: GoogleGenAI,
  request: {
    contents: string;
    systemInstruction?: string;
    responseSchema: Record<string, any>;
  }
): Promise<string> {
  const candidateModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
  let lastInfo = { status: 500, code: 'AI_UPSTREAM_ERROR', rawMessage: '' };

  for (const model of candidateModels) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: request.contents,
          config: {
            ...(request.systemInstruction ? { systemInstruction: request.systemInstruction } : {}),
            responseMimeType: 'application/json',
            responseSchema: request.responseSchema,
          },
        });
        return (response.text || '{}').trim();
      } catch (err) {
        lastInfo = parseUpstreamAiError(err);
        if (lastInfo.status === 403) {
          throw new AiServiceError(
            'Kunci API Gemini tidak valid atau tidak memiliki izin. Silakan periksa Settings > Secrets.',
            403,
            lastInfo.code
          );
        }
        // Only retry same model if it's a transient 503 high-demand spike
        if (lastInfo.status === 503 && attempt === 0) {
          await sleep(800);
          continue;
        }
        // Move to secondary model ('gemini-3.1-flash-lite') on 429 quota or persistent 503
        break;
      }
    }
  }

  if (lastInfo.status === 429) {
    throw new AiServiceError(
      'Kuota harian layanan AI Gemini sedang penuh. Gunakan mode Katalog BSKAP Otomatis (tanpa kuota AI) atau coba lagi nanti.',
      429,
      'RESOURCE_EXHAUSTED'
    );
  }
  if (lastInfo.status === 503) {
    throw new AiServiceError(
      'Server AI Gemini sedang mengalami lonjakan trafik tinggi (sibuk). Gunakan mode Katalog BSKAP Otomatis agar perangkat tetap langsung jadi tanpa menunggu.',
      503,
      'UNAVAILABLE'
    );
  }
  throw new AiServiceError(
    lastInfo.rawMessage || 'Gagal menyusun konten dari layanan AI Gemini.',
    lastInfo.status,
    lastInfo.code
  );
}

export async function generateModulAjarWithAI(params: {
  subject: string;
  gradeLevel: GradeLevel;
  chapter: string;
  meetingsCount: 1 | 2 | 3;
  academicYear: string;
  semester: SemesterType;
  schoolName: string;
  schoolCity?: string;
  principalName: string;
  principalNip: string;
  teacherName: string;
  teacherNip: string;
  mediaList: string[];
}): Promise<ModulAjarContent> {
  const ai = getAiClient();
  const phase = getPhaseFromGrade(params.gradeLevel);
  const subjectMeta = getSubjectMeta(params.subject);

  const prompt = `Anda adalah pakar perancang perangkat ajar Kurikulum Merdeka Kemendikbudristek Indonesia untuk jenjang SMA/SMK.
Buatlah MODUL AJAR LENGKAP (Bagian A sampai Bagian E Glosarium & Daftar Pustaka) BESERTA TEPAT 8 LAMPIRAN (Lampiran 1 sampai Lampiran 8) dalam bahasa Indonesia baku dan rapi untuk:
- Mata Pelajaran: ${params.subject}
- Kelas / Fase: Kelas ${params.gradeLevel} (Fase ${phase})
- Bab / Materi Pokok: ${params.chapter}
- Jumlah Pertemuan: ${params.meetingsCount} x Pertemuan (masing-masing ${subjectMeta.jpPerWeek[params.gradeLevel]} JP @ 45 menit)
- Sekolah: ${params.schoolName}
- Tahun Pelajaran / Semester: ${params.academicYear} / ${params.semester}
- Nama Guru Penyusun: ${params.teacherName} (NIP: ${params.teacherNip || '-'})
- Kepala Sekolah: ${params.principalName} (NIP: ${params.principalNip || '-'})
- Media Pembelajaran Pilihan: ${params.mediaList.join(', ')}

ATURAN PENTING:
1. Modul Inti (Kompetensi Awal, Capaian Pembelajaran, Tujuan Pembelajaran minimal 4 butir, Alur Tujuan Pembelajaran minimal 4 tahap, Pemahaman Bermakna, Pertanyaan Pemantik, Persiapan Pembelajaran, Skenario Kegiatan Pembelajaran, Asesmen, Pengayaan-Remedial, Refleksi, serta Bagian E: glosarium minimal 10 istilah kunci, daftarPustaka minimal 5 rujukan resmi, dan panduanSumberRujukan) harus ditulis dengan penjelasan akademis yang utuh, operasional, jelas, dan kaya konteks.
2. Kegiatan Pembelajaran harus terinci sesuai jumlah pertemuan (${params.meetingsCount} pertemuan), masing-masing memiliki pendahuluan (3 langkah operasional lengkap dengan estimasi menit), kegiatanInti (4 langkah terstruktur dengan integrasi media & diferensiasi), dan penutup (3 langkah reflektif).
3. Lampiran WAJIB berjumlah TEPAT 8 buah dengan urutan:
   - Lampiran 1: LEMBAR KERJA PESERTA DIDIK (LKPD)
   - Lampiran 2: BAHAN BACAAN GURU DAN PESERTA DIDIK (uraian materi mendalam, kontekstual, tabel aplikasi, & rangkuman agar penuh 1 halaman A4)
   - Lampiran 3: INSTRUMEN ASESMEN DIAGNOSTIK (AWAL PEMBELAJARAN)
   - Lampiran 4: INSTRUMEN ASESMEN FORMATIF (SELAMA PROSES PEMBELAJARAN)
   - Lampiran 5: INSTRUMEN ASESMEN SUMATIF LINGKUP MATERI & PEDOMAN PENSKORAN
   - Lampiran 6: RUBRIK PENILAIAN PRODUK / PROYEK DAN UNJUK KERJA
   - Lampiran 7: PROGRAM PENGAYAAN DAN REMEDIAL
   - Lampiran 8: LEMBAR REFLEKSI GURU DAN PESERTA DIDIK
4. Setiap Lampiran WAJIB berisi pengantar 3–4 kalimat penuh, minimal 2–3 sub-bagian utama dengan penjelasan paragraf lengkap serta tabel terstruktur (3–5 baris), dan catatan penutup yang substantif sehingga tiap lampiran penuh menjadi 1 halaman A4 utuh saat dicetak dan rapi diratakan kanan-kiri. Hindari garis titik-titik terlalu panjang tanpa spasi.`;

  const responseText = await generateWithFallbackModels(ai, {
    contents: prompt,
    systemInstruction:
      'Kembalikan JSON valid sesuai schema. Pastikan seluruh narasi mendalam, akademis, operasional, padat penjelasan (tidak terlalu singkat), dan 100% relevan dengan Kurikulum Merdeka SMA/SMK terbaru.',
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        kompetensiAwal: { type: Type.STRING },
        modelPembelajaran: { type: Type.STRING },
        capaianPembelajaran: { type: Type.STRING },
        tujuanPembelajaran: { type: Type.ARRAY, items: { type: Type.STRING } },
        alurTujuanPembelajaran: { type: Type.ARRAY, items: { type: Type.STRING } },
        pemahamanBermakna: { type: Type.STRING },
        pertanyaanPemantik: { type: Type.ARRAY, items: { type: Type.STRING } },
        persiapanPembelajaran: { type: Type.ARRAY, items: { type: Type.STRING } },
        kegiatanPembelajaran: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              pertemuanKe: { type: Type.INTEGER },
              topikPertemuan: { type: Type.STRING },
              alokasiWaktu: { type: Type.STRING },
              pendahuluan: { type: Type.ARRAY, items: { type: Type.STRING } },
              kegiatanInti: { type: Type.ARRAY, items: { type: Type.STRING } },
              penutup: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['pertemuanKe', 'topikPertemuan', 'alokasiWaktu', 'pendahuluan', 'kegiatanInti', 'penutup'],
          },
        },
        asesmenRingkas: {
          type: Type.OBJECT,
          properties: {
            diagnostik: { type: Type.STRING },
            formatif: { type: Type.STRING },
            sumatif: { type: Type.STRING },
          },
          required: ['diagnostik', 'formatif', 'sumatif'],
        },
        pengayaanRemedialRingkas: { type: Type.STRING },
        refleksiSingkat: { type: Type.STRING },
        glosarium: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              istilah: { type: Type.STRING },
              definisi: { type: Type.STRING },
            },
            required: ['istilah', 'definisi'],
          },
        },
        daftarPustaka: { type: Type.ARRAY, items: { type: Type.STRING } },
        panduanSumberRujukan: { type: Type.STRING },
        lampiran: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              nomor: { type: Type.INTEGER },
              judul: { type: Type.STRING },
              subjudul: { type: Type.STRING },
              pengantar: { type: Type.STRING },
              bagianUtama: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    judulBagian: { type: Type.STRING },
                    isi: { type: Type.ARRAY, items: { type: Type.STRING } },
                    tabelHeader: { type: Type.ARRAY, items: { type: Type.STRING } },
                    tabelRows: {
                      type: Type.ARRAY,
                      items: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                  },
                  required: ['judulBagian', 'isi'],
                },
              },
              catatanPenutup: { type: Type.STRING },
            },
            required: ['nomor', 'judul', 'subjudul', 'pengantar', 'bagianUtama', 'catatanPenutup'],
          },
        },
      },
      required: [
        'kompetensiAwal',
        'modelPembelajaran',
        'capaianPembelajaran',
        'tujuanPembelajaran',
        'alurTujuanPembelajaran',
        'pemahamanBermakna',
        'pertanyaanPemantik',
        'persiapanPembelajaran',
        'kegiatanPembelajaran',
        'asesmenRingkas',
        'pengayaanRemedialRingkas',
        'refleksiSingkat',
        'glosarium',
        'daftarPustaka',
        'panduanSumberRujukan',
        'lampiran',
      ],
    },
  });

  const parsed = JSON.parse(responseText || '{}');
  const base = buildExampleModulAjar({
    subjectName: params.subject,
    gradeLevel: params.gradeLevel,
    chapter: params.chapter,
    meetingsCount: params.meetingsCount,
    academicYear: params.academicYear,
    semester: params.semester,
    schoolName: params.schoolName,
    schoolCity: params.schoolCity,
    principalName: params.principalName,
    principalNip: params.principalNip,
    teacherName: params.teacherName,
    teacherNip: params.teacherNip,
    mediaList: params.mediaList,
  });

  const normalizedLampiran =
    Array.isArray(parsed.lampiran) && parsed.lampiran.length >= 8
      ? parsed.lampiran.slice(0, 8).map((att: any, idx: number) => ({
          nomor: idx + 1,
          judul: att.judul || base.lampiran[idx].judul,
          subjudul: att.subjudul || base.lampiran[idx].subjudul,
          pengantar: att.pengantar || base.lampiran[idx].pengantar,
          bagianUtama:
            Array.isArray(att.bagianUtama) && att.bagianUtama.length > 0
              ? att.bagianUtama.map((b: any) => ({
                  judulBagian: b.judulBagian || 'Bagian Materi',
                  isi: Array.isArray(b.isi) ? b.isi : [],
                  tabel:
                    Array.isArray(b.tabelHeader) &&
                    b.tabelHeader.length > 0 &&
                    Array.isArray(b.tabelRows)
                      ? { header: b.tabelHeader, rows: b.tabelRows }
                      : undefined,
                }))
              : base.lampiran[idx].bagianUtama,
          catatanPenutup: att.catatanPenutup || base.lampiran[idx].catatanPenutup,
        }))
      : base.lampiran;

  return {
    informasiUmum: {
      ...base.informasiUmum,
      kompetensiAwal: parsed.kompetensiAwal || base.informasiUmum.kompetensiAwal,
      modelPembelajaran: parsed.modelPembelajaran || base.informasiUmum.modelPembelajaran,
    },
    kompetensiInti: {
      capaianPembelajaran: parsed.capaianPembelajaran || base.kompetensiInti.capaianPembelajaran,
      tujuanPembelajaran:
        Array.isArray(parsed.tujuanPembelajaran) && parsed.tujuanPembelajaran.length > 0
          ? parsed.tujuanPembelajaran
          : base.kompetensiInti.tujuanPembelajaran,
      alurTujuanPembelajaran:
        Array.isArray(parsed.alurTujuanPembelajaran) && parsed.alurTujuanPembelajaran.length > 0
          ? parsed.alurTujuanPembelajaran
          : base.kompetensiInti.alurTujuanPembelajaran,
      pemahamanBermakna: parsed.pemahamanBermakna || base.kompetensiInti.pemahamanBermakna,
      pertanyaanPemantik:
        Array.isArray(parsed.pertanyaanPemantik) && parsed.pertanyaanPemantik.length > 0
          ? parsed.pertanyaanPemantik
          : base.kompetensiInti.pertanyaanPemantik,
      persiapanPembelajaran:
        Array.isArray(parsed.persiapanPembelajaran) && parsed.persiapanPembelajaran.length > 0
          ? parsed.persiapanPembelajaran
          : base.kompetensiInti.persiapanPembelajaran,
      kegiatanPembelajaran:
        Array.isArray(parsed.kegiatanPembelajaran) &&
        parsed.kegiatanPembelajaran.length === params.meetingsCount
          ? parsed.kegiatanPembelajaran
          : base.kompetensiInti.kegiatanPembelajaran,
      asesmenRingkas: parsed.asesmenRingkas || base.kompetensiInti.asesmenRingkas,
      pengayaanRemedialRingkas:
        parsed.pengayaanRemedialRingkas || base.kompetensiInti.pengayaanRemedialRingkas,
      refleksiSingkat: parsed.refleksiSingkat || base.kompetensiInti.refleksiSingkat,
      glosarium:
        Array.isArray(parsed.glosarium) && parsed.glosarium.length > 0
          ? parsed.glosarium
          : base.kompetensiInti.glosarium,
      daftarPustaka:
        Array.isArray(parsed.daftarPustaka) && parsed.daftarPustaka.length > 0
          ? parsed.daftarPustaka
          : base.kompetensiInti.daftarPustaka,
      panduanSumberRujukan:
        parsed.panduanSumberRujukan || base.kompetensiInti.panduanSumberRujukan,
    },
    lampiran: normalizedLampiran,
  };
}

export async function syncCpAtpWithAI(params: {
  subject: string;
  gradeLevel: GradeLevel;
  updatedBy: string;
}): Promise<CpAtpRecord> {
  const ai = getAiClient();
  const phase = getPhaseFromGrade(params.gradeLevel);
  const meta = getSubjectMeta(params.subject);

  const prompt = `Perbarui dan sinkronkan Capaian Pembelajaran (CP) dan Alur Tujuan Pembelajaran (ATP) Kurikulum Merdeka terbaru (mengacu Keputusan Kepala BSKAP Kemendikbudristek terkini) untuk:
- Mata Pelajaran: ${params.subject}
- Jenjang: SMA/SMK Kelas ${params.gradeLevel} (Fase ${phase})
- Alokasi JP per minggu: ${meta.jpPerWeek[params.gradeLevel]} JP

Buatlah minimal 6 sampai 8 butir Alur Tujuan Pembelajaran (ATP) yang runtut untuk Semester Ganjil dan Genap beserta elemen dan Profil Pelajar Pancasila.`;

  const responseText = await generateWithFallbackModels(ai, {
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        bskapVersion: { type: Type.STRING },
        cpUtama: { type: Type.STRING },
        elemenList: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              namaElemen: { type: Type.STRING },
              capaianElemen: { type: Type.STRING },
            },
            required: ['namaElemen', 'capaianElemen'],
          },
        },
        atpItems: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              kode: { type: Type.STRING },
              elemen: { type: Type.STRING },
              tujuanPembelajaran: { type: Type.STRING },
              materiPokok: { type: Type.STRING },
              jp: { type: Type.INTEGER },
              semester: { type: Type.STRING },
              profilPancasila: { type: Type.STRING },
            },
            required: ['kode', 'elemen', 'tujuanPembelajaran', 'materiPokok', 'jp', 'semester', 'profilPancasila'],
          },
        },
      },
      required: ['bskapVersion', 'cpUtama', 'elemenList', 'atpItems'],
    },
  });

  const parsed = JSON.parse(responseText || '{}');
  const now = new Date().toISOString();
  return {
    id: `cpatp_${meta.shortCode}_${params.gradeLevel}`,
    subject: params.subject,
    phase,
    gradeLevel: params.gradeLevel,
    bskapVersion: parsed.bskapVersion || 'BSKAP Terkini (Tersinkronisasi Otomatis)',
    cpUtama: parsed.cpUtama || meta.cpByPhase[phase].cpUtama,
    elemenList:
      Array.isArray(parsed.elemenList) && parsed.elemenList.length > 0
        ? parsed.elemenList
        : meta.cpByPhase[phase].elemen,
    atpItems: (Array.isArray(parsed.atpItems) ? parsed.atpItems : []).map((item: any, idx: number) => ({
      kode: item.kode || `${meta.shortCode}.${params.gradeLevel}.${idx + 1}`,
      elemen: item.elemen || 'Pemahaman Konsep',
      tujuanPembelajaran: item.tujuanPembelajaran || '',
      materiPokok: item.materiPokok || '',
      jp: Number(item.jp) || meta.jpPerWeek[params.gradeLevel] * 3,
      semester: item.semester === 'Genap' ? 'Genap' : 'Ganjil',
      profilPancasila: item.profilPancasila || 'Bernalar Kritis, Mandiri',
    })),
    updatedBy: params.updatedBy,
    updatedAt: now,
  };
}

export async function generateKktpWithAI(params: {
  subject: string;
  gradeLevel: GradeLevel;
  batasTuntas: number;
}): Promise<KktpCriterion[]> {
  const ai = getAiClient();
  const phase = getPhaseFromGrade(params.gradeLevel);
  const prompt = `Susunlah tabel KKTP (Kriteria Ketercapaian Tujuan Pembelajaran) Kurikulum Merdeka SMA/SMK untuk:
- Mata Pelajaran: ${params.subject}
- Kelas ${params.gradeLevel} (Fase ${phase})
- Batas Ketuntasan: ${params.batasTuntas}
Buatlah 5 baris kriteria TP lengkap dengan deskriptor Perlu Bimbingan, Cukup, Baik, Sangat Baik, dan Interval Ketuntasan.`;

  const responseText = await generateWithFallbackModels(ai, {
    contents: prompt,
    responseSchema: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          kodeTp: { type: Type.STRING },
          tujuanPembelajaran: { type: Type.STRING },
          perluBimbingan: { type: Type.STRING },
          cukup: { type: Type.STRING },
          baik: { type: Type.STRING },
          sangatBaik: { type: Type.STRING },
          intervalKetuntasan: { type: Type.STRING },
        },
        required: [
          'kodeTp',
          'tujuanPembelajaran',
          'perluBimbingan',
          'cukup',
          'baik',
          'sangatBaik',
          'intervalKetuntasan',
        ],
      },
    },
  });

  return JSON.parse(responseText || '[]');
}

export async function generateExamPackageWithAI(params: {
  subject: string;
  gradeLevel: GradeLevel;
  academicYear: string;
  semester: SemesterType;
  examType: 'harian' | 'sumatif';
  chapter: string;
  literacyPassagesCount: number;
  ownerId: string;
}): Promise<ExamPackageRecord> {
  const ai = getAiClient();
  const passagesCount = Math.max(1, Math.min(4, params.literacyPassagesCount || 2));

  const prompt = `Anda adalah tim penyusun soal asesmen Kurikulum Merdeka SMA/SMK berbasis AKM Literasi dan HOTS.
Susunlah paket lengkap KISI-KISI dan SOAL ${params.examType === 'sumatif' ? 'SUMATIF AKHIR LINGKUP MATERI' : 'ASESMEN HARIAN'} untuk:
- Mata Pelajaran: ${params.subject}
- Kelas: ${params.gradeLevel}
- Bab / Materi: ${params.chapter}
- Tahun Pelajaran / Semester: ${params.academicYear} / ${params.semester}

SPESIFIKASI WAJIB:
1. Kisi-Kisi Soal: Minimal 6 baris kisi-kisi mencakup seluruh bentuk soal di bawah.
2. Soal Literasi Pilihan Ganda (A sampai E): Buat TEPAT ${passagesCount} teks bacaan stimulus literasi yang kaya dan kontekstual (panjang 2-3 paragraf per teks). Setiap 1 teks bacaan WAJIB diikuti TEPAT 3 soal Pilihan Ganda opsi A, B, C, D, dan E lengkap dengan kunci dan pembahasan!
3. Soal Benar / Salah: Buat TEPAT 10 butir pernyataan evaluatif dengan kunci "Benar" atau "Salah" dan alasan singkat.
4. Soal Menjodohkan: Buat TEPAT 10 butir pasangan premis kolom kiri dan pilihan kolom kanan beserta huruf kunci A-J.
5. Soal Esai / Uraian: Buat TEPAT 5 butir soal uraian HOTS (C4-C6) lengkap dengan pedoman jawaban dan skor maksimal (masing-masing 20).`;

  const responseText = await generateWithFallbackModels(ai, {
    contents: prompt,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        kisiKisi: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              no: { type: Type.INTEGER },
              tujuanPembelajaran: { type: Type.STRING },
              materi: { type: Type.STRING },
              indikatorSoal: { type: Type.STRING },
              levelKognitif: { type: Type.STRING },
              bentukSoal: { type: Type.STRING },
              nomorSoal: { type: Type.STRING },
            },
            required: ['no', 'tujuanPembelajaran', 'materi', 'indikatorSoal', 'levelKognitif', 'bentukSoal', 'nomorSoal'],
          },
        },
        literacyPassages: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              judulTeks: { type: Type.STRING },
              sumber: { type: Type.STRING },
              teksBacaan: { type: Type.STRING },
              soal: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    nomor: { type: Type.INTEGER },
                    pertanyaan: { type: Type.STRING },
                    opsiA: { type: Type.STRING },
                    opsiB: { type: Type.STRING },
                    opsiC: { type: Type.STRING },
                    opsiD: { type: Type.STRING },
                    opsiE: { type: Type.STRING },
                    kunci: { type: Type.STRING },
                    pembahasan: { type: Type.STRING },
                  },
                  required: ['nomor', 'pertanyaan', 'opsiA', 'opsiB', 'opsiC', 'opsiD', 'opsiE', 'kunci', 'pembahasan'],
                },
              },
            },
            required: ['judulTeks', 'sumber', 'teksBacaan', 'soal'],
          },
        },
        trueFalseItems: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              nomor: { type: Type.INTEGER },
              pernyataan: { type: Type.STRING },
              kunci: { type: Type.STRING },
              alasan: { type: Type.STRING },
            },
            required: ['nomor', 'pernyataan', 'kunci', 'alasan'],
          },
        },
        matchingItems: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              nomor: { type: Type.INTEGER },
              premisKiri: { type: Type.STRING },
              pilihanKanan: { type: Type.STRING },
              hurufKunci: { type: Type.STRING },
            },
            required: ['nomor', 'premisKiri', 'pilihanKanan', 'hurufKunci'],
          },
        },
        essayItems: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              nomor: { type: Type.INTEGER },
              pertanyaan: { type: Type.STRING },
              pedomanJawaban: { type: Type.STRING },
              skorMaksimal: { type: Type.INTEGER },
            },
            required: ['nomor', 'pertanyaan', 'pedomanJawaban', 'skorMaksimal'],
          },
        },
      },
      required: ['title', 'kisiKisi', 'literacyPassages', 'trueFalseItems', 'matchingItems', 'essayItems'],
    },
  });

  const parsed = JSON.parse(responseText || '{}');
  const now = new Date().toISOString();
  let runningMcqNo = 1;
  const literacyPassages = (Array.isArray(parsed.literacyPassages) ? parsed.literacyPassages : []).map(
    (grp: any) => ({
      judulTeks: grp.judulTeks || 'Teks Bacaan Literasi',
      sumber: grp.sumber || 'Sumber Adaptasi Kurikulum Merdeka',
      teksBacaan: grp.teksBacaan || '',
      soal: (Array.isArray(grp.soal) ? grp.soal.slice(0, 3) : []).map((q: any) => ({
        nomor: runningMcqNo++,
        pertanyaan: q.pertanyaan || '',
        opsi: {
          A: q.opsiA || '',
          B: q.opsiB || '',
          C: q.opsiC || '',
          D: q.opsiD || '',
          E: q.opsiE || '',
        },
        kunci: (['A', 'B', 'C', 'D', 'E'].includes(q.kunci) ? q.kunci : 'A') as 'A' | 'B' | 'C' | 'D' | 'E',
        pembahasan: q.pembahasan || '',
      })),
    })
  );

  return {
    id: `exam_${Date.now()}`,
    ownerId: params.ownerId,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    academicYear: params.academicYear,
    semester: params.semester,
    examType: params.examType,
    title: parsed.title || `Asesmen ${params.examType === 'sumatif' ? 'Sumatif' : 'Harian'} — ${params.subject}`,
    chapter: params.chapter,
    kisiKisi: Array.isArray(parsed.kisiKisi) ? parsed.kisiKisi : [],
    literacyPassages,
    trueFalseItems: (Array.isArray(parsed.trueFalseItems) ? parsed.trueFalseItems.slice(0, 10) : []).map(
      (tf: any, idx: number) => ({
        nomor: idx + 1,
        pernyataan: tf.pernyataan || '',
        kunci: tf.kunci === 'Salah' ? 'Salah' : 'Benar',
        alasan: tf.alasan || '',
      })
    ),
    matchingItems: (Array.isArray(parsed.matchingItems) ? parsed.matchingItems.slice(0, 10) : []).map(
      (m: any, idx: number) => ({
        nomor: idx + 1,
        premisKiri: m.premisKiri || '',
        pilihanKanan: m.pilihanKanan || '',
        hurufKunci: m.hurufKunci || String.fromCharCode(65 + idx),
      })
    ),
    essayItems: (Array.isArray(parsed.essayItems) ? parsed.essayItems.slice(0, 5) : []).map(
      (e: any, idx: number) => ({
        nomor: idx + 1,
        pertanyaan: e.pertanyaan || '',
        pedomanJawaban: e.pedomanJawaban || '',
        skorMaksimal: Number(e.skorMaksimal) || 20,
      })
    ),
    createdAt: now,
    updatedAt: now,
  };
}
