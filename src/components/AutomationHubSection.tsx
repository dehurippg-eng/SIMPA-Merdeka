import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  ACADEMIC_YEARS,
  buildCpAtpRecordFromCatalog,
  buildExamPackageFromCatalog,
  buildExampleModulAjar,
  buildKktpCriteriaFromCatalog,
  GENERAL_SUBJECTS,
  getPhaseFromGrade,
  getSubjectMeta,
} from '../data/curriculumCatalog';
import {
  autoPopulateKaldikDocs,
  saveCpAtpDoc,
  saveExamPackageDoc,
  saveKktpDoc,
  saveModulAjarDoc,
} from '../lib/firestoreService';
import type {
  CpAtpRecord,
  ExamPackageRecord,
  FeaturePermission,
  GradeLevel,
  KaldikEvent,
  KktpCriterion,
  KktpRecord,
  ModulAjarContent,
  ModulAjarRecord,
  SchoolSettings,
  SemesterType,
  UserAccount,
} from '../types';
import { apiFetch } from '../utils/api';
import {
  exportCpAtpToDocx,
  exportExamToDocx,
  exportKktpToDocx,
  exportModulAjarToDocx,
} from '../utils/exportDocx';
import {
  exportCpAtpToPdf,
  exportExamToPdf,
  exportKktpToPdf,
  exportModulAjarToPdf,
} from '../utils/exportPdf';

interface AutomationHubSectionProps {
  user: UserAccount;
  settings: SchoolSettings;
  kaldikEvents: KaldikEvent[];
  aiConfigured?: boolean;
  onModulesAdd: (mod: ModulAjarRecord) => void;
  onCpAtpUpdate: (item: CpAtpRecord) => void;
  onKktpAdd: (item: KktpRecord) => void;
  onKaldikReplace: (events: KaldikEvent[]) => void;
  onExamAdd: (exam: ExamPackageRecord) => void;
  onNavigate: (nav: 'modul_ajar' | 'cp_atp' | 'kktp_kaldik' | 'bank_soal') => void;
  onNotify: (msg: string) => void;
}

export const AutomationHubSection: React.FC<AutomationHubSectionProps> = ({
  user,
  settings,
  kaldikEvents,
  aiConfigured = false,
  onModulesAdd,
  onCpAtpUpdate,
  onKktpAdd,
  onKaldikReplace,
  onExamAdd,
  onNavigate,
  onNotify,
}) => {
  const [jenjang, setJenjang] = useState<'SMA' | 'SMK'>('SMA');
  const [subject, setSubject] = useState(
    user.subject && GENERAL_SUBJECTS.some((s) => s.name === user.subject)
      ? user.subject
      : GENERAL_SUBJECTS[0].name
  );
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('X');
  const subjectMeta = useMemo(() => getSubjectMeta(subject), [subject]);
  const [chapter, setChapter] = useState(subjectMeta.chapters.X[0]);
  const [meetingsCount, setMeetingsCount] = useState<1 | 2 | 3>(2);
  const [academicYear, setAcademicYear] = useState(settings.defaultAcademicYear || '2025/2026');
  const [semester, setSemester] = useState<SemesterType>(settings.defaultSemester || 'Ganjil');
  const [useAi, setUseAi] = useState(false);

  const can = (p: FeaturePermission) =>
    user.role === 'admin' || p === 'modul_ajar' || user.permissions.includes(p);

  const [genModul, setGenModul] = useState(true);
  const [genCpAtp, setGenCpAtp] = useState(can('cp_atp'));
  const [genKktpKaldik, setGenKktpKaldik] = useState(can('kktp_kaldik'));
  const [genExam, setGenExam] = useState(can('bank_soal'));

  const [running, setRunning] = useState(false);
  const [stepLogs, setStepLogs] = useState<
    { label: string; status: 'pending' | 'done' | 'error'; detail?: string }[]
  >([]);

  const [createdModul, setCreatedModul] = useState<ModulAjarRecord | null>(null);
  const [syncedCpAtp, setSyncedCpAtp] = useState<CpAtpRecord | null>(null);
  const [createdKktp, setCreatedKktp] = useState<KktpRecord | null>(null);
  const [createdExam, setCreatedExam] = useState<ExamPackageRecord | null>(null);

  const handleSubjectChange = (nextSubj: string) => {
    setSubject(nextSubj);
    const meta = getSubjectMeta(nextSubj);
    setChapter(meta.chapters[gradeLevel][0]);
  };

  const handleGradeChange = (nextGrade: GradeLevel) => {
    setGradeLevel(nextGrade);
    setChapter(subjectMeta.chapters[nextGrade][0]);
  };

  const runAutomation = async (useAiMode: boolean) => {
    setRunning(true);
    setStepLogs([]);
    setCreatedModul(null);
    setSyncedCpAtp(null);
    setCreatedKktp(null);
    setCreatedExam(null);

    const pushLog = (label: string, status: 'pending' | 'done' | 'error', detail?: string) => {
      setStepLogs((prev) => {
        const idx = prev.findIndex((p) => p.label === label);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { label, status, detail };
          return copy;
        }
        return [...prev, { label, status, detail }];
      });
    };

    let errorCount = 0;

    try {
      if (genModul) {
        const label = '1. Modul Ajar Lengkap + 8 Lampiran';
        pushLog(label, 'pending', 'Menyusun skenario pertemuan, glosarium & 8 halaman lampiran...');
        try {
          const cleanSchoolName = settings.schoolName.trim() || 'SMA / SMK Negeri Nusantara';
          const cleanSchoolCity = settings.schoolCity.trim() || 'Jakarta';
          let generatedContent: ModulAjarContent;
          if (useAiMode && aiConfigured) {
            const res = await apiFetch<{ content: ModulAjarContent }>('/api/ai/modul-ajar', {
              method: 'POST',
              body: JSON.stringify({
                subject,
                gradeLevel,
                chapter,
                meetingsCount,
                academicYear,
                semester,
                schoolName: cleanSchoolName,
                schoolCity: cleanSchoolCity,
                principalName: settings.principalName,
                principalNip: settings.principalNip,
                teacherName: user.name,
                teacherNip: user.nip,
                mediaList: subjectMeta.recommendedMedia,
              }),
            });
            generatedContent = res.content;
          } else {
            generatedContent = buildExampleModulAjar({
              subjectName: subject,
              gradeLevel,
              chapter,
              meetingsCount,
              academicYear,
              semester,
              schoolName: cleanSchoolName,
              schoolCity: cleanSchoolCity,
              principalName: settings.principalName,
              principalNip: settings.principalNip,
              teacherName: user.name,
              teacherNip: user.nip,
              mediaList: subjectMeta.recommendedMedia,
            });
          }

          const content: ModulAjarContent = {
            ...generatedContent,
            informasiUmum: {
              ...generatedContent.informasiUmum,
              jenjang,
              institusi: cleanSchoolName,
              kota: cleanSchoolCity,
              namaPenyusun: user.name,
              nipPenyusun: user.nip || '',
              tahunPelajaran: academicYear,
              semester,
            },
          };

          const savedMod = await saveModulAjarDoc({
            ownerId: user.id,
            ownerName: user.name,
            subject,
            gradeLevel,
            chapter,
            meetingsCount,
            academicYear,
            semester,
            schoolName: cleanSchoolName,
            schoolCity: cleanSchoolCity,
            principalName: settings.principalName,
            principalNip: settings.principalNip,
            content,
          });
          setCreatedModul(savedMod);
          onModulesAdd(savedMod);
          pushLog(label, 'done', `${savedMod.meetingsCount}× Pertemuan + 8 Lampiran siap unduh.`);
        } catch (err: any) {
          errorCount += 1;
          pushLog(label, 'error', err?.message || 'Gagal membuat modul ajar.');
        }
      }

      if (genCpAtp) {
        const label = '2. Sinkronisasi CP & ATP Terbaru';
        pushLog(label, 'pending', 'Memperbarui capaian pembelajaran & alur JP...');
        try {
          const cpItem =
            useAiMode && aiConfigured
              ? (
                  await apiFetch<{ item: CpAtpRecord }>('/api/ai/cp-atp', {
                    method: 'POST',
                    body: JSON.stringify({
                      subject,
                      gradeLevel,
                      updatedBy: `${user.name} (Auto-Update AI)`,
                    }),
                  })
                ).item
              : buildCpAtpRecordFromCatalog(
                  subject,
                  gradeLevel,
                  `${user.name} (Sinkronisasi Katalog BSKAP)`
                );
          const savedCp = await saveCpAtpDoc(user.id, cpItem, user.role === 'admin');
          setSyncedCpAtp(savedCp);
          onCpAtpUpdate(savedCp);
          pushLog(label, 'done', `Tersinkronisasi (${savedCp.atpItems.length} butir ATP).`);
        } catch (err: any) {
          errorCount += 1;
          pushLog(label, 'error', err?.message || 'Gagal memperbarui CP & ATP.');
        }
      }

      if (genKktpKaldik) {
        const label = '3. KKTP, Kaldik & Minggu Efektif Otomatis';
        pushLog(label, 'pending', 'Menghitung minggu efektif & rubrik KKTP...');
        try {
          const batasTuntas = 75;
          const kriteria: KktpCriterion[] =
            useAiMode && aiConfigured
              ? (
                  await apiFetch<{ kriteria: KktpCriterion[] }>('/api/ai/kktp', {
                    method: 'POST',
                    body: JSON.stringify({ subject, gradeLevel, batasTuntas }),
                  })
                ).kriteria
              : buildKktpCriteriaFromCatalog(subject, gradeLevel, batasTuntas);

          const [savedKktp, nextKaldik] = await Promise.all([
            saveKktpDoc({
              ownerId: user.id,
              subject,
              gradeLevel,
              academicYear,
              semester,
              pendekatan: 'Rubrik',
              batasTuntas,
              kriteria,
            }),
            autoPopulateKaldikDocs(
              user.id,
              academicYear,
              kaldikEvents,
              user.role === 'admin'
            ),
          ]);
          setCreatedKktp(savedKktp);
          onKktpAdd(savedKktp);
          onKaldikReplace(nextKaldik);
          pushLog(label, 'done', `KKTP & Kaldik Tahun ${academicYear} otomatis tersusun.`);
        } catch (err: any) {
          errorCount += 1;
          pushLog(label, 'error', err?.message || 'Gagal membuat KKTP & Kaldik.');
        }
      }

      if (genExam) {
        const label = '4. Kisi-Kisi & Paket Soal Sumatif Literasi';
        pushLog(label, 'pending', 'Menyusun teks literasi, 10 B/S, 10 menjodohkan, dan 5 esai...');
        try {
          const examPayload =
            useAiMode && aiConfigured
              ? (
                  await apiFetch<{ exam: ExamPackageRecord }>('/api/ai/exam', {
                    method: 'POST',
                    body: JSON.stringify({
                      subject,
                      gradeLevel,
                      academicYear,
                      semester,
                      examType: 'sumatif',
                      chapter,
                      literacyPassagesCount: 2,
                    }),
                  })
                ).exam
              : buildExamPackageFromCatalog({
                  subject,
                  gradeLevel,
                  academicYear,
                  semester,
                  examType: 'sumatif',
                  chapter,
                  literacyPassagesCount: 2,
                  ownerId: user.id,
                });
          const savedExam = await saveExamPackageDoc(user.id, examPayload);
          setCreatedExam(savedExam);
          onExamAdd(savedExam);
          pushLog(label, 'done', 'Paket Kisi-Kisi & Soal Sumatif lengkap siap unduh.');
        } catch (err: any) {
          errorCount += 1;
          pushLog(label, 'error', err?.message || 'Gagal menyusun soal.');
        }
      }

      if (errorCount === 0) {
        onNotify('Seluruh perangkat ajar otomatis berhasil dibuat dan disimpan di Cloud.');
      } else {
        onNotify('Sebagian langkah AI mengalami kendala kuota/server. Klik tombol Susun dengan Katalog BSKAP.');
      }
    } finally {
      setRunning(false);
    }
  };

  const handleRunAutomation = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAutomation(useAi);
  };

  const hasStepErrors = stepLogs.some((l) => l.status === 'error');

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h2 className="text-xl font-bold text-slate-900">
          Menu Pilihan Otomasi Perangkat Ajar (1-Klik Terpadu)
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Pilih jenjang, kelas, mata pelajaran, bab otomatis, jumlah pertemuan, dan tahun pelajaran — sistem
          akan menyusun seluruh perangkat ajar Kurikulum Merdeka secara otomatis sekaligus.
        </p>
      </div>

      <form
        onSubmit={handleRunAutomation}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              1. Pilihan Jenjang
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['SMA', 'SMK'] as const).map((j) => (
                <button
                  key={j}
                  type="button"
                  onClick={() => setJenjang(j)}
                  className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                    jenjang === j
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {j}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              2. Pilihan Kelas &amp; Fase Otomatis
            </label>
            <select
              value={gradeLevel}
              onChange={(e) => handleGradeChange(e.target.value as GradeLevel)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="X">Kelas X (Fase E)</option>
              <option value="XI">Kelas XI (Fase F)</option>
              <option value="XII">Kelas XII (Fase F)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              3. Tahun Pelajaran
            </label>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {ACADEMIC_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              4. Semester
            </label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value as SemesterType)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Ganjil">Semester Ganjil</option>
              <option value="Genap">Semester Genap</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              5. Mata Pelajaran Umum (Otomatis)
            </label>
            <select
              value={subject}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {GENERAL_SUBJECTS.map((s) => (
                <option key={s.shortCode} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              6. Bab / Materi Pokok (Otomatis)
            </label>
            <select
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {subjectMeta.chapters[gradeLevel].map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              7. Jumlah Pertemuan
            </label>
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 3] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setMeetingsCount(cnt)}
                  className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                    meetingsCount === cnt
                      ? 'bg-blue-900 text-white border-blue-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {cnt}× Pertemuan
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Info Ringkas Otomatis (Sekolah, Kepsek, Media Ajar, Alokasi JP) */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-700">
          <div>
            <p className="font-semibold text-slate-900">Sekolah &amp; Kepala Sekolah (Otomatis)</p>
            <p className="mt-0.5">
              {settings.schoolName} · {settings.schoolCity}
            </p>
            <p className="text-slate-500">Kepsek: {settings.principalName}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-900">Alokasi &amp; Model Otomatis</p>
            <p className="mt-0.5">
              Fase {getPhaseFromGrade(gradeLevel)} · {subjectMeta.jpPerWeek[gradeLevel] * meetingsCount} JP
              Total
            </p>
            <p className="text-slate-500">{subjectMeta.modelPembelajaranDefault}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-900">Media Ajar Terpilih Otomatis</p>
            <p className="mt-0.5 truncate">{subjectMeta.recommendedMedia.slice(0, 2).join(', ')}</p>
            <p className="text-slate-500">
              +{Math.max(0, subjectMeta.recommendedMedia.length - 2)} media pendukung lainnya
            </p>
          </div>
        </div>

        {/* Pilihan Paket Otomasi */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            8. Pilih Perangkat yang Ingin Dibuat Otomatis Sekaligus:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 text-xs">
              <input
                type="checkbox"
                checked={genModul}
                onChange={(e) => setGenModul(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                <strong className="block text-slate-900">Modul Ajar + 8 Lampiran</strong>
                <span className="text-slate-500">Lengkap 1 halaman per lampiran</span>
              </span>
            </label>
            {can('cp_atp') && (
              <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 text-xs">
                <input
                  type="checkbox"
                  checked={genCpAtp}
                  onChange={(e) => setGenCpAtp(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <strong className="block text-slate-900">Update CP &amp; ATP Terbaru</strong>
                  <span className="text-slate-500">Sinkronisasi BSKAP otomatis</span>
                </span>
              </label>
            )}
            {can('kktp_kaldik') && (
              <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 text-xs">
                <input
                  type="checkbox"
                  checked={genKktpKaldik}
                  onChange={(e) => setGenKktpKaldik(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <strong className="block text-slate-900">KKTP &amp; Kaldik Efektif</strong>
                  <span className="text-slate-500">Rubrik + hitung minggu efektif</span>
                </span>
              </label>
            )}
            {can('bank_soal') && (
              <label className="flex items-start gap-2.5 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 text-xs">
                <input
                  type="checkbox"
                  checked={genExam}
                  onChange={(e) => setGenExam(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <strong className="block text-slate-900">Kisi-Kisi &amp; Soal Sumatif</strong>
                  <span className="text-slate-500">Literasi A–E, 10 B/S, 10 Jodoh, 5 Esai</span>
                </span>
              </label>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-100">
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={useAi}
              disabled={!aiConfigured}
              onChange={(e) => setUseAi(e.target.checked)}
            />
            <span>
              {aiConfigured
                ? 'Gunakan AI Gemini (Opsional — biarkan nonaktif agar cepat & bebas kuota harian via Katalog BSKAP)'
                : 'Penyusunan otomatis menggunakan Katalog Kurikulum Merdeka BSKAP terpadu (siap unduh Word & PDF)'}
            </span>
          </label>

          <button
            type="submit"
            disabled={running}
            className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap"
          >
            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            {running ? 'Menjalankan Otomasi Perangkat...' : 'Jalankan Otomasi Lengkap Sekarang'}
          </button>
        </div>
      </form>

      {/* Progress & Hasil Unduhan Langsung */}
      {stepLogs.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-900" />
            Status &amp; Hasil Otomasi Perangkat Ajar
          </h3>
          {hasStepErrors && !running && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
              <p>
                Layanan AI Gemini sedang sibuk atau mencapai batas kuota harian. Klik tombol di kanan agar seluruh perangkat tetap langsung tersusun menggunakan <strong>Katalog BSKAP Resmi</strong>.
              </p>
              <button
                type="button"
                onClick={() => {
                  setUseAi(false);
                  void runAutomation(false);
                }}
                className="px-3.5 py-2 bg-amber-900 hover:bg-amber-800 text-white font-semibold rounded-lg whitespace-nowrap shrink-0"
              >
                Susun Ulang dengan Katalog BSKAP
              </button>
            </div>
          )}
          <div className="space-y-2.5">
            {stepLogs.map((log) => (
              <div
                key={log.label}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 border border-slate-200 rounded-lg text-xs"
              >
                <div className="flex items-center gap-2.5">
                  {log.status === 'pending' && (
                    <Loader2 className="w-4 h-4 text-blue-800 animate-spin shrink-0" />
                  )}
                  {log.status === 'done' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  )}
                  {log.status === 'error' && (
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <div>
                    <p className="font-semibold text-slate-900">{log.label}</p>
                    {log.detail && (
                      <p className={log.status === 'error' ? 'text-red-700' : 'text-slate-500'}>
                        {log.detail}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {(createdModul || syncedCpAtp || createdKktp || createdExam) && (
            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-3">
              {createdModul && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigate('modul_ajar')}
                    className="font-semibold text-blue-900 hover:underline text-left"
                  >
                    Modul Ajar + 8 Lampiran →
                  </button>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => exportModulAjarToDocx(createdModul, settings)}
                      className="px-2.5 py-1 bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 rounded font-semibold flex items-center gap-1 whitespace-nowrap"
                    >
                      <FileText className="w-3 h-3" /> Download Word
                    </button>
                    <button
                      type="button"
                      onClick={() => exportModulAjarToPdf(createdModul, settings)}
                      className="px-2.5 py-1 bg-slate-900 text-white border border-slate-900 hover:bg-slate-800 rounded font-semibold flex items-center gap-1 whitespace-nowrap"
                    >
                      <Download className="w-3 h-3" /> Download PDF
                    </button>
                  </div>
                </div>
              )}

              {syncedCpAtp && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigate('cp_atp')}
                    className="font-semibold text-blue-900 hover:underline text-left"
                  >
                    CP &amp; ATP Terbaru →
                  </button>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => exportCpAtpToDocx(syncedCpAtp, settings)}
                      className="px-2.5 py-1 bg-white border border-slate-300 rounded font-medium flex items-center gap-1"
                    >
                      <FileText className="w-3 h-3" /> Word
                    </button>
                    <button
                      type="button"
                      onClick={() => exportCpAtpToPdf(syncedCpAtp, settings)}
                      className="px-2.5 py-1 bg-white border border-slate-300 rounded font-medium flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> PDF
                    </button>
                  </div>
                </div>
              )}

              {createdKktp && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigate('kktp_kaldik')}
                    className="font-semibold text-blue-900 hover:underline text-left"
                  >
                    KKTP &amp; Kaldik Efektif →
                  </button>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => exportKktpToDocx(createdKktp, settings)}
                      className="px-2.5 py-1 bg-white border border-slate-300 rounded font-medium flex items-center gap-1"
                    >
                      <FileText className="w-3 h-3" /> Word
                    </button>
                    <button
                      type="button"
                      onClick={() => exportKktpToPdf(createdKktp, settings)}
                      className="px-2.5 py-1 bg-white border border-slate-300 rounded font-medium flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> PDF
                    </button>
                  </div>
                </div>
              )}

              {createdExam && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigate('bank_soal')}
                    className="font-semibold text-blue-900 hover:underline text-left"
                  >
                    Kisi-Kisi &amp; Soal Sumatif →
                  </button>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => exportExamToDocx(createdExam, settings)}
                      className="px-2.5 py-1 bg-white border border-slate-300 rounded font-medium flex items-center gap-1"
                    >
                      <FileText className="w-3 h-3" /> Word
                    </button>
                    <button
                      type="button"
                      onClick={() => exportExamToPdf(createdExam, settings)}
                      className="px-2.5 py-1 bg-white border border-slate-300 rounded font-medium flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> PDF
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
