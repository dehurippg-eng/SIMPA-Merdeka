import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Download, FileText, Loader2, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react';
import {
  ACADEMIC_YEARS,
  buildKktpCriteriaFromCatalog,
  GENERAL_SUBJECTS,
  getSubjectMeta,
} from '../data/curriculumCatalog';
import {
  addKaldikEventDoc,
  autoPopulateKaldikDocs,
  deleteKaldikEventDoc,
  saveKktpDoc,
} from '../lib/firestoreService';
import type {
  GradeLevel,
  KaldikEvent,
  KktpCriterion,
  KktpRecord,
  SchoolSettings,
  SemesterType,
  UserAccount,
} from '../types';
import { apiFetch } from '../utils/api';
import { exportKaldikToDocx, exportKktpToDocx } from '../utils/exportDocx';
import { exportKaldikToPdf, exportKktpToPdf } from '../utils/exportPdf';

interface KktpKaldikSectionProps {
  user: UserAccount;
  kktpList: KktpRecord[];
  kaldikEvents: KaldikEvent[];
  settings: SchoolSettings;
  aiConfigured?: boolean;
  onKktpChange: (next: KktpRecord[]) => void;
  onKaldikChange: (next: KaldikEvent[]) => void;
  onNotify: (msg: string) => void;
}

export const KktpKaldikSection: React.FC<KktpKaldikSectionProps> = ({
  user,
  kktpList,
  kaldikEvents,
  settings,
  aiConfigured = false,
  onKktpChange,
  onKaldikChange,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'kktp' | 'kaldik'>('kktp');

  // KKTP State
  const [subject, setSubject] = useState(GENERAL_SUBJECTS[0].name);
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('X');
  const [semester, setSemester] = useState<SemesterType>('Ganjil');
  const [pendekatan, setPendekatan] = useState<'Rubrik' | 'Interval Nilai' | 'Deskripsi Kriteria'>('Rubrik');
  const [batasTuntas, setBatasTuntas] = useState(75);
  const [useAiKktp, setUseAiKktp] = useState(false);
  const [creatingKktp, setCreatingKktp] = useState(false);

  // Kaldik & Minggu Efektif State
  const [kaldikYear, setKaldikYear] = useState(settings.defaultAcademicYear || ACADEMIC_YEARS[1]);
  const [kaldikSemester, setKaldikSemester] = useState<SemesterType>('Ganjil');
  const [kaldikSubject, setKaldikSubject] = useState(GENERAL_SUBJECTS[0].name);
  const [kaldikGrade, setKaldikGrade] = useState<GradeLevel>('X');
  const [autoPopulating, setAutoPopulating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newStart, setNewStart] = useState('2025-10-01');
  const [newEnd, setNewEnd] = useState('2025-10-03');
  const [newCat, setNewCat] = useState<KaldikEvent['category']>('kegiatan_sekolah');
  const [newNonEffWeeks, setNewNonEffWeeks] = useState(0);

  const selectedKktp = kktpList[0] || null;

  const filteredEvents = useMemo(
    () =>
      kaldikEvents.filter(
        (e) => e.semester === kaldikSemester && (!e.academicYear || e.academicYear === kaldikYear)
      ),
    [kaldikEvents, kaldikSemester, kaldikYear]
  );

  // Perhitungan Minggu Efektif Otomatis berdasarkan Kalender Pendidikan
  const effectiveSummary = useMemo(() => {
    const totalWeeks = kaldikSemester === 'Ganjil' ? 26 : 26;
    const nonEffectiveWeeks = filteredEvents.reduce((sum, e) => sum + (e.nonEffectiveWeeks || 0), 0);
    const effectiveWeeks = Math.max(0, totalWeeks - nonEffectiveWeeks);
    const jpPerWeek = getSubjectMeta(kaldikSubject).jpPerWeek[kaldikGrade];
    const effectiveJp = effectiveWeeks * jpPerWeek;
    return {
      semester: kaldikSemester,
      totalWeeks,
      nonEffectiveWeeks,
      effectiveWeeks,
      jpPerWeek,
      effectiveJp,
    };
  }, [filteredEvents, kaldikSemester, kaldikSubject, kaldikGrade]);

  const handleGenerateKktp = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingKktp(true);
    try {
      const kriteria: KktpCriterion[] =
        useAiKktp && aiConfigured
          ? (
              await apiFetch<{ kriteria: KktpCriterion[] }>('/api/ai/kktp', {
                method: 'POST',
                body: JSON.stringify({ subject, gradeLevel, batasTuntas }),
              })
            ).kriteria
          : buildKktpCriteriaFromCatalog(subject, gradeLevel, batasTuntas);

      const saved = await saveKktpDoc({
        ownerId: user.id,
        subject,
        gradeLevel,
        academicYear: settings.defaultAcademicYear || ACADEMIC_YEARS[1],
        semester,
        pendekatan,
        batasTuntas,
        kriteria,
      });

      onKktpChange([saved, ...kktpList]);
      onNotify(`KKTP ${subject} Kelas ${gradeLevel} berhasil dibuat otomatis dan disimpan di Cloud.`);
    } catch (err: any) {
      onNotify(err?.message || 'Gagal menyusun KKTP.');
    } finally {
      setCreatingKktp(false);
    }
  };

  const handleAddKaldikEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const saved = await addKaldikEventDoc(user.id, {
        academicYear: kaldikYear,
        semester: kaldikSemester,
        title: newTitle,
        category: newCat,
        startDate: newStart,
        endDate: newEnd,
        nonEffectiveWeeks: newNonEffWeeks,
      });
      onKaldikChange([...kaldikEvents, saved]);
      setNewTitle('');
      onNotify('Agenda kalender pendidikan ditambahkan. Minggu efektif diperbarui otomatis.');
    } catch (err: any) {
      onNotify(err?.message || 'Gagal menambah agenda kaldik.');
    }
  };

  const handleAutoPopulateKaldik = async () => {
    setAutoPopulating(true);
    try {
      const events = await autoPopulateKaldikDocs(
        user.id,
        kaldikYear,
        kaldikEvents,
        user.role === 'admin'
      );
      onKaldikChange(events);
      onNotify(`Kaldik & Minggu Efektif Tahun Pelajaran ${kaldikYear} berhasil dimuat otomatis.`);
    } catch (err: any) {
      onNotify(err?.message || 'Gagal memuat kaldik otomatis.');
    } finally {
      setAutoPopulating(false);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      if (!/^kal_\d+$/.test(id)) {
        await deleteKaldikEventDoc(id);
      }
      onKaldikChange(kaldikEvents.filter((e) => e.id !== id));
      onNotify('Agenda kalender dihapus dan minggu efektif dihitung ulang.');
    } catch (err: any) {
      onNotify(err?.message || 'Gagal menghapus agenda kaldik.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            KKTP, Kalender Pendidikan (Kaldik) &amp; Minggu Efektif Otomatis
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Susun rubrik KKTP otomatis dan hitung rincian minggu efektif serta JP efektif per semester.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('kktp')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'kktp' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            KKTP Otomatis
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kaldik')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'kaldik' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Kaldik &amp; Minggu Efektif
          </button>
        </div>
      </div>

      {activeTab === 'kktp' && (
        <div className="space-y-6">
          <form
            onSubmit={handleGenerateKktp}
            className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-5 gap-4 items-end"
          >
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mata Pelajaran
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value as GradeLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="X">Kelas X</option>
                <option value="XI">Kelas XI</option>
                <option value="XII">Kelas XII</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Batas Tuntas (KKTP)
              </label>
              <input
                type="number"
                min={60}
                max={90}
                value={batasTuntas}
                onChange={(e) => setBatasTuntas(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <button
                type="submit"
                disabled={creatingKktp}
                className="w-full py-2 px-4 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {creatingKktp ? 'Menyusun...' : 'Buat KKTP Otomatis'}
              </button>
            </div>
            <div className="md:col-span-5 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <span>Pendekatan:</span>
                  <select
                    value={pendekatan}
                    onChange={(e) => setPendekatan(e.target.value as any)}
                    className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                  >
                    <option value="Rubrik">Rubrik Penilaian</option>
                    <option value="Interval Nilai">Interval Nilai</option>
                    <option value="Deskripsi Kriteria">Deskripsi Kriteria</option>
                  </select>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <span>Semester:</span>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value as SemesterType)}
                    className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </label>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useAiKktp}
                  disabled={!aiConfigured}
                  onChange={(e) => setUseAiKktp(e.target.checked)}
                />
                <span>
                  {aiConfigured
                    ? 'Generate deskriptor menggunakan AI Gemini (Opsional — nonaktifkan agar bebas kuota)'
                    : 'Susun deskriptor rubrik menggunakan Katalog Kurikulum Merdeka otomatis'}
                </span>
              </label>
            </div>
          </form>

          {selectedKktp && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    KKTP {selectedKktp.subject} — Kelas {selectedKktp.gradeLevel} ({selectedKktp.semester})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pendekatan: {selectedKktp.pendekatan} · Batas Ketuntasan: ≥ {selectedKktp.batasTuntas}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exportKktpToDocx(selectedKktp, settings)}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" /> Word
                  </button>
                  <button
                    type="button"
                    onClick={() => exportKktpToPdf(selectedKktp, settings)}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> PDF
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                      <th className="py-2.5 px-3">Kode</th>
                      <th className="py-2.5 px-3">Tujuan Pembelajaran</th>
                      <th className="py-2.5 px-3">Perlu Bimbingan</th>
                      <th className="py-2.5 px-3">Cukup</th>
                      <th className="py-2.5 px-3">Baik</th>
                      <th className="py-2.5 px-3">Sangat Baik</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {selectedKktp.kriteria.map((k, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-mono-num font-semibold text-blue-900 align-top whitespace-nowrap">
                          {k.kodeTp}
                        </td>
                        <td className="py-3 px-3 align-top">{k.tujuanPembelajaran}</td>
                        <td className="py-3 px-3 align-top text-red-700">{k.perluBimbingan}</td>
                        <td className="py-3 px-3 align-top text-amber-700">{k.cukup}</td>
                        <td className="py-3 px-3 align-top text-emerald-700">{k.baik}</td>
                        <td className="py-3 px-3 align-top text-blue-900">{k.sangatBaik}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'kaldik' && (
        <div className="space-y-6">
          {/* Ringkasan Minggu Efektif Otomatis */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Total Minggu Semester {kaldikSemester}</p>
              <p className="text-2xl font-bold text-slate-900 font-mono-num mt-1">
                {effectiveSummary.totalWeeks} Minggu
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Minggu Tidak Efektif</p>
              <p className="text-2xl font-bold text-amber-700 font-mono-num mt-1">
                {effectiveSummary.nonEffectiveWeeks} Minggu
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Minggu Efektif Pembelajaran</p>
              <p className="text-2xl font-bold text-emerald-700 font-mono-num mt-1">
                {effectiveSummary.effectiveWeeks} Minggu
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">
                Total JP Efektif ({effectiveSummary.jpPerWeek} JP/Minggu)
              </p>
              <p className="text-2xl font-bold text-blue-900 font-mono-num mt-1">
                {effectiveSummary.effectiveJp} JP
              </p>
            </div>
          </div>

          {/* Kontrol Tahun Pelajaran, Semester & Mapel untuk kalkulasi JP + Otomasi Kaldik */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={kaldikYear}
                onChange={(e) => setKaldikYear(e.target.value)}
                className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
              >
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>
                    TA {y}
                  </option>
                ))}
              </select>
              <select
                value={kaldikSemester}
                onChange={(e) => setKaldikSemester(e.target.value as SemesterType)}
                className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
              >
                <option value="Ganjil">Semester Ganjil (Juli–Desember)</option>
                <option value="Genap">Semester Genap (Januari–Juni)</option>
              </select>
              <select
                value={kaldikSubject}
                onChange={(e) => setKaldikSubject(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                {GENERAL_SUBJECTS.map((s) => (
                  <option key={s.shortCode} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={kaldikGrade}
                onChange={(e) => setKaldikGrade(e.target.value as GradeLevel)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="X">Kelas X</option>
                <option value="XI">Kelas XI</option>
                <option value="XII">Kelas XII</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={autoPopulating}
                onClick={handleAutoPopulateKaldik}
                className="px-3 py-2 text-xs font-semibold bg-blue-900 text-white rounded-lg hover:bg-blue-800 flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
              >
                {autoPopulating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Wand2 className="w-3.5 h-3.5" />
                )}
                Muat Kaldik Otomatis
              </button>
              <button
                type="button"
                onClick={() => exportKaldikToDocx(filteredEvents, effectiveSummary, settings)}
                className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" /> Word
              </button>
              <button
                type="button"
                onClick={() => exportKaldikToPdf(filteredEvents, effectiveSummary, settings)}
                className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> PDF
              </button>
            </div>
          </div>

          {/* Tambah Agenda Kalender */}
          <form
            onSubmit={handleAddKaldikEvent}
            className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
          >
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Agenda / Hari Libur / Ujian
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Misal: Penilaian Sumatif Akhir Semester"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mulai</label>
              <input
                type="date"
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Selesai</label>
              <input
                type="date"
                value={newEnd}
                onChange={(e) => setNewEnd(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Minggu Tdk Efektif
              </label>
              <input
                type="number"
                min={0}
                max={6}
                value={newNonEffWeeks}
                onChange={(e) => setNewNonEffWeeks(Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <button
                type="submit"
                className="w-full py-2 px-3 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah
              </button>
            </div>
          </form>

          {/* Tabel Kalender Pendidikan */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                    <th className="py-2.5 px-4">Tanggal</th>
                    <th className="py-2.5 px-4">Nama Agenda Pendidikan</th>
                    <th className="py-2.5 px-4">Kategori</th>
                    <th className="py-2.5 px-4 text-right">Minggu Tidak Efektif</th>
                    <th className="py-2.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono-num whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {ev.startDate} s.d. {ev.endDate}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{ev.title}</td>
                      <td className="py-3 px-4 capitalize">{ev.category.replace('_', ' ')}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold">
                        {ev.nonEffectiveWeeks}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev.id)}
                          className="p-1 text-slate-400 hover:text-red-600"
                          title="Hapus agenda"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
