import React, { useMemo, useState } from 'react';
import { Download, Eye, EyeOff, FileText, Sparkles, Trash2 } from 'lucide-react';
import {
  buildExamPackageFromCatalog,
  GENERAL_SUBJECTS,
  getSubjectMeta,
} from '../data/curriculumCatalog';
import { deleteExamPackageDoc, saveExamPackageDoc } from '../lib/firestoreService';
import type {
  ExamPackageRecord,
  GradeLevel,
  SchoolSettings,
  SemesterType,
  UserAccount,
} from '../types';
import { apiFetch } from '../utils/api';
import { exportExamToDocx } from '../utils/exportDocx';
import { exportExamToPdf } from '../utils/exportPdf';

interface BankSoalSectionProps {
  user: UserAccount;
  exams: ExamPackageRecord[];
  settings: SchoolSettings;
  aiConfigured?: boolean;
  onExamsChange: (next: ExamPackageRecord[]) => void;
  onNotify: (msg: string) => void;
}

export const BankSoalSection: React.FC<BankSoalSectionProps> = ({
  user,
  exams,
  settings,
  aiConfigured = false,
  onExamsChange,
  onNotify,
}) => {
  const [selectedExam, setSelectedExam] = useState<ExamPackageRecord | null>(exams[0] || null);
  const [showAnswers, setShowAnswers] = useState(true);
  const [activePart, setActivePart] = useState<'kisi' | 'literasi' | 'bs' | 'jodoh' | 'esai'>('kisi');

  // Form Generator
  const [subject, setSubject] = useState(GENERAL_SUBJECTS[2].name);
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('X');
  const subjectMeta = useMemo(() => getSubjectMeta(subject), [subject]);
  const [chapter, setChapter] = useState(subjectMeta.chapters.X[0]);
  const [examType, setExamType] = useState<'harian' | 'sumatif'>('sumatif');
  const [passagesCount, setPassagesCount] = useState(2);
  const [useAi, setUseAi] = useState(false);
  const [generating, setGenerating] = useState(false);

  const handleSubjectChange = (val: string) => {
    setSubject(val);
    const m = getSubjectMeta(val);
    setChapter(m.chapters[gradeLevel][0]);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const academicYear = settings.defaultAcademicYear || '2025/2026';
      const semester = (settings.defaultSemester || 'Ganjil') as SemesterType;
      const examPayload =
        useAi && aiConfigured
        ? (
            await apiFetch<{ exam: ExamPackageRecord }>('/api/ai/exam', {
              method: 'POST',
              body: JSON.stringify({
                subject,
                gradeLevel,
                academicYear,
                semester,
                examType,
                chapter,
                literacyPassagesCount: passagesCount,
              }),
            })
          ).exam
        : buildExamPackageFromCatalog({
            subject,
            gradeLevel,
            academicYear,
            semester,
            examType,
            chapter,
            literacyPassagesCount: passagesCount,
            ownerId: user.id,
          });
      const saved = await saveExamPackageDoc(user.id, examPayload);
      const updated = [saved, ...exams];
      onExamsChange(updated);
      setSelectedExam(saved);
      setActivePart('kisi');
      onNotify('Kisi-Kisi & Paket Soal lengkap berhasil disusun otomatis dan disimpan di Cloud.');
    } catch (err: any) {
      onNotify(err?.message || 'Gagal menyusun soal otomatis.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteExam = async (id: string) => {
    try {
      await deleteExamPackageDoc(id);
      const next = exams.filter((x) => x.id !== id);
      onExamsChange(next);
      if (selectedExam?.id === id) setSelectedExam(next[0] || null);
      onNotify('Paket soal dihapus.');
    } catch (err: any) {
      onNotify(err?.message || 'Gagal menghapus paket soal.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Kisi-Kisi, Soal Harian &amp; Soal Sumatif Berbasis Literasi
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Paket lengkap otomatis: Kisi-kisi, Soal Literasi (1 teks bacaan untuk 3 PG A–E), 10 Benar/Salah,
            10 Menjodohkan, dan 5 Esai + Pedoman Penskoran.
          </p>
        </div>
      </div>

      {/* Form Generator Soal Otomatis */}
      <form
        onSubmit={handleGenerate}
        className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
      >
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Mata Pelajaran</label>
          <select
            value={subject}
            onChange={(e) => handleSubjectChange(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            {GENERAL_SUBJECTS.map((s) => (
              <option key={s.shortCode} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
          <select
            value={gradeLevel}
            onChange={(e) => {
              const g = e.target.value as GradeLevel;
              setGradeLevel(g);
              setChapter(subjectMeta.chapters[g][0]);
            }}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="X">Kelas X</option>
            <option value="XI">Kelas XI</option>
            <option value="XII">Kelas XII</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Asesmen</label>
          <select
            value={examType}
            onChange={(e) => setExamType(e.target.value as 'harian' | 'sumatif')}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="sumatif">Soal Sumatif Lengkap</option>
            <option value="harian">Soal Harian / Formatif</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Paket Teks Literasi
          </label>
          <select
            value={passagesCount}
            onChange={(e) => setPassagesCount(Number(e.target.value))}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value={1}>1 Teks (3 PG A–E)</option>
            <option value={2}>2 Teks (6 PG A–E)</option>
            <option value={3}>3 Teks (9 PG A–E)</option>
          </select>
        </div>
        <div>
          <button
            type="submit"
            disabled={generating}
            className="w-full py-2 px-3 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generating ? 'Menyusun...' : 'Buat Paket Soal'}
          </button>
        </div>
        <div className="md:col-span-6 space-y-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bab / Materi Uji</label>
            <select
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {subjectMeta.chapters[gradeLevel].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          {aiConfigured && (
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={useAi}
                onChange={(e) => setUseAi(e.target.checked)}
              />
              <span>Gunakan AI Gemini untuk variasi teks soal baru (Opsional — nonaktifkan agar cepat &amp; bebas kuota)</span>
            </label>
          )}
        </div>
      </form>

      {/* Daftar Paket Soal Tersimpan */}
      <div className="flex flex-wrap gap-2">
        {exams.map((ex) => (
          <div
            key={ex.id}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${
              selectedExam?.id === ex.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <button type="button" onClick={() => setSelectedExam(ex)} className="font-medium">
              {ex.subject} (Kls {ex.gradeLevel} · {ex.examType.toUpperCase()})
            </button>
            {exams.length > 1 && (
              <button
                type="button"
                onClick={() => handleDeleteExam(ex.id)}
                className="opacity-60 hover:opacity-100"
                title="Hapus paket soal"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Viewer Paket Soal Terpilih */}
      {selectedExam && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">{selectedExam.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedExam.subject} · Kelas {selectedExam.gradeLevel} · {selectedExam.chapter}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAnswers(!showAnswers)}
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
              >
                {showAnswers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showAnswers ? 'Sembunyikan Kunci' : 'Tampilkan Kunci'}
              </button>
              <button
                type="button"
                onClick={() => exportExamToDocx(selectedExam, settings)}
                className="px-3 py-1.5 text-xs font-semibold bg-blue-900 text-white rounded-lg hover:bg-blue-800 flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" /> Word (.docx)
              </button>
              <button
                type="button"
                onClick={() => exportExamToPdf(selectedExam, settings)}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> PDF (.pdf)
              </button>
            </div>
          </div>

          {/* Tabs Bagian Soal */}
          <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5">
            {[
              { id: 'kisi', label: `Kisi-Kisi (${selectedExam.kisiKisi.length})` },
              {
                id: 'literasi',
                label: `Soal Literasi PG A–E (${selectedExam.literacyPassages.reduce(
                  (a, g) => a + g.soal.length,
                  0
                )})`,
              },
              { id: 'bs', label: `Benar / Salah (${selectedExam.trueFalseItems.length})` },
              { id: 'jodoh', label: `Menjodohkan (${selectedExam.matchingItems.length})` },
              { id: 'esai', label: `Esai / Uraian (${selectedExam.essayItems.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActivePart(tab.id as any)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  activePart === tab.id
                    ? 'bg-blue-900 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {activePart === 'kisi' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                      <th className="py-2.5 px-3">No</th>
                      <th className="py-2.5 px-3">Tujuan Pembelajaran</th>
                      <th className="py-2.5 px-3">Materi</th>
                      <th className="py-2.5 px-3">Indikator Soal</th>
                      <th className="py-2.5 px-3">Level</th>
                      <th className="py-2.5 px-3">Bentuk Soal</th>
                      <th className="py-2.5 px-3">No. Soal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedExam.kisiKisi.map((k) => (
                      <tr key={k.no}>
                        <td className="py-2.5 px-3 font-mono-num">{k.no}</td>
                        <td className="py-2.5 px-3">{k.tujuanPembelajaran}</td>
                        <td className="py-2.5 px-3">{k.materi}</td>
                        <td className="py-2.5 px-3">{k.indikatorSoal}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap font-mono-num">{k.levelKognitif}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">{k.bentukSoal}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap font-mono-num">{k.nomorSoal}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activePart === 'literasi' && (
              <div className="space-y-8">
                {selectedExam.literacyPassages.map((grp, gIdx) => (
                  <div key={gIdx} className="space-y-4 pb-6 border-b border-slate-200 last:border-0">
                    <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                      <p className="text-xs font-semibold text-blue-900 mb-1">
                        Stimulus Teks Bacaan {gIdx + 1} (Untuk 3 Soal Pilihan Ganda A–E)
                      </p>
                      <h4 className="text-base font-bold text-slate-900 mb-2">{grp.judulTeks}</h4>
                      <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-line doc-justify">
                        {grp.teksBacaan}
                      </p>
                      <p className="text-xs italic text-slate-500 mt-2 text-right">{grp.sumber}</p>
                    </div>

                    <div className="space-y-4">
                      {grp.soal.map((q) => (
                        <div key={q.nomor} className="p-4 border border-slate-200 rounded-lg space-y-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {q.nomor}. {q.pertanyaan}
                          </p>
                          <div className="space-y-1 pl-4 text-xs text-slate-700">
                            {(['A', 'B', 'C', 'D', 'E'] as const).map((opt) => (
                              <p
                                key={opt}
                                className={
                                  showAnswers && q.kunci === opt
                                    ? 'font-bold text-emerald-700'
                                    : ''
                                }
                              >
                                {opt}. {q.opsi[opt]}
                              </p>
                            ))}
                          </div>
                          {showAnswers && (
                            <p className="text-xs text-blue-900 bg-blue-50 p-2.5 rounded-md mt-2">
                              <strong>Kunci: {q.kunci}</strong> — {q.pembahasan}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activePart === 'bs' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                      <th className="py-2.5 px-3">No</th>
                      <th className="py-2.5 px-3">Pernyataan Evaluatif</th>
                      <th className="py-2.5 px-3">Pilihan</th>
                      {showAnswers && <th className="py-2.5 px-3">Kunci &amp; Alasan</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedExam.trueFalseItems.map((tf) => (
                      <tr key={tf.nomor}>
                        <td className="py-2.5 px-3 font-mono-num">{tf.nomor}</td>
                        <td className="py-2.5 px-3">{tf.pernyataan}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">Benar / Salah</td>
                        {showAnswers && (
                          <td className="py-2.5 px-3">
                            <span
                              className={`font-bold ${
                                tf.kunci === 'Benar' ? 'text-emerald-700' : 'text-red-700'
                              }`}
                            >
                              {tf.kunci}
                            </span>{' '}
                            — {tf.alasan}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activePart === 'jodoh' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                      <th className="py-2.5 px-3">No</th>
                      <th className="py-2.5 px-3">Premis / Pernyataan (Kolom Kiri)</th>
                      <th className="py-2.5 px-3">Pilihan Jawaban (Kolom Kanan)</th>
                      {showAnswers && <th className="py-2.5 px-3">Kunci</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedExam.matchingItems.map((m, idx) => (
                      <tr key={m.nomor}>
                        <td className="py-2.5 px-3 font-mono-num">{m.nomor}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-900">{m.premisKiri}</td>
                        <td className="py-2.5 px-3">
                          {String.fromCharCode(65 + idx)}. {m.pilihanKanan}
                        </td>
                        {showAnswers && (
                          <td className="py-2.5 px-3 font-mono-num font-bold text-blue-900">
                            {m.hurufKunci}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activePart === 'esai' && (
              <div className="space-y-4">
                {selectedExam.essayItems.map((es) => (
                  <div key={es.nomor} className="p-4 border border-slate-200 rounded-lg space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <p className="text-sm font-semibold text-slate-900">
                        {es.nomor}. {es.pertanyaan}
                      </p>
                      <span className="text-xs font-mono-num text-slate-500 shrink-0">
                        Skor Maks: {es.skorMaksimal}
                      </span>
                    </div>
                    {showAnswers && (
                      <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-md border border-slate-200">
                        <strong>Pedoman Jawaban:</strong> {es.pedomanJawaban}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
