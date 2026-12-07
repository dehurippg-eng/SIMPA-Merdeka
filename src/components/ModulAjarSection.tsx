import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Download,
  FileText,
  Layers,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  ACADEMIC_YEARS,
  buildExampleModulAjar,
  GENERAL_SUBJECTS,
  getSubjectMeta,
} from '../data/curriculumCatalog';
import { deleteModulAjarDoc, saveModulAjarDoc } from '../lib/firestoreService';
import type {
  GradeLevel,
  ModulAjarContent,
  ModulAjarRecord,
  SchoolSettings,
  SemesterType,
  UserAccount,
} from '../types';
import { apiFetch } from '../utils/api';
import { exportModulAjarToDocx } from '../utils/exportDocx';
import { exportModulAjarToPdf } from '../utils/exportPdf';
import {
  getProportionalColWidths,
  normalizeDocText,
  resolveModulAjarParts,
  stripRedundantListMarker,
} from '../utils/modulAjarHelpers';

interface ModulAjarSectionProps {
  modules: ModulAjarRecord[];
  user: UserAccount;
  settings: SchoolSettings;
  aiConfigured?: boolean;
  onModulesChange: (next: ModulAjarRecord[]) => void;
  onSaveSchoolIdentity?: (patch: Partial<SchoolSettings>) => Promise<void> | void;
  onNotify: (msg: string) => void;
}

export const ModulAjarSection: React.FC<ModulAjarSectionProps> = ({
  modules,
  user,
  settings,
  aiConfigured = false,
  onModulesChange,
  onSaveSchoolIdentity,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'create' | 'preview'>('list');
  const [selectedModule, setSelectedModule] = useState<ModulAjarRecord | null>(
    modules[0] || null
  );
  const [activeDocSection, setActiveDocSection] = useState<'inti' | number>('inti');
  const [filterSubject, setFilterSubject] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Form Buat Modul Ajar Baru
  const [subject, setSubject] = useState(
    user.subject && GENERAL_SUBJECTS.some((s) => s.name === user.subject)
      ? user.subject
      : GENERAL_SUBJECTS[0].name
  );
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('X');
  const subjectMeta = useMemo(() => getSubjectMeta(subject), [subject]);
  const [chapter, setChapter] = useState(subjectMeta.chapters.X[0]);
  const [customChapter, setCustomChapter] = useState('');
  const [meetingsCount, setMeetingsCount] = useState<1 | 2 | 3>(2);
  const [academicYear, setAcademicYear] = useState(settings.defaultAcademicYear || '2025/2026');
  const [semester, setSemester] = useState<SemesterType>(settings.defaultSemester || 'Ganjil');
  const [schoolName, setSchoolName] = useState(
    user.schoolName || settings.schoolName || 'SMA / SMK Negeri Nusantara'
  );
  const [schoolCity, setSchoolCity] = useState(
    user.schoolCity || settings.schoolCity || 'Jakarta'
  );
  const [principalName, setPrincipalName] = useState(
    user.principalName || settings.principalName || 'Drs. H. Ahmad Fauzi, M.Pd.'
  );
  const [principalNip, setPrincipalNip] = useState(
    user.principalNip ?? settings.principalNip ?? ''
  );
  const [teacherName, setTeacherName] = useState(user.name);
  const [teacherNip, setTeacherNip] = useState(user.nip || '');
  const [saveAsDefaultSchool, setSaveAsDefaultSchool] = useState(true);
  const [selectedMedia, setSelectedMedia] = useState<string[]>(subjectMeta.recommendedMedia);
  const [useAi, setUseAi] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    setSchoolName(user.schoolName || settings.schoolName || 'SMA / SMK Negeri Nusantara');
    setSchoolCity(user.schoolCity || settings.schoolCity || 'Jakarta');
    setPrincipalName(
      user.principalName || settings.principalName || 'Drs. H. Ahmad Fauzi, M.Pd.'
    );
    setPrincipalNip(user.principalNip ?? settings.principalNip ?? '');
    setAcademicYear(settings.defaultAcademicYear || '2025/2026');
    setSemester(settings.defaultSemester || 'Ganjil');
  }, [
    user.schoolName,
    user.schoolCity,
    user.principalName,
    user.principalNip,
    settings.schoolName,
    settings.schoolCity,
    settings.principalName,
    settings.principalNip,
    settings.defaultAcademicYear,
    settings.defaultSemester,
  ]);

  useEffect(() => {
    setTeacherName(user.name);
    setTeacherNip(user.nip || '');
  }, [user.name, user.nip]);

  useEffect(() => {
    if (modules.length === 0) return;
    setSelectedModule((curr) => {
      if (!curr) return modules[0];
      const match = modules.find((m) => m.id === curr.id);
      return match || curr;
    });
  }, [modules]);

  const handleSubjectChange = (nextSubj: string) => {
    setSubject(nextSubj);
    const m = getSubjectMeta(nextSubj);
    setChapter(m.chapters[gradeLevel][0]);
    setSelectedMedia(m.recommendedMedia);
  };

  const handleGradeChange = (nextGrade: GradeLevel) => {
    setGradeLevel(nextGrade);
    setChapter(subjectMeta.chapters[nextGrade][0]);
  };

  const toggleMedia = (item: string) => {
    setSelectedMedia((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const applyQuickPreset = (preset: 'sma_2x' | 'smk_3x' | 'cepat_1x') => {
    setSelectedMedia(subjectMeta.recommendedMedia);
    setUseAi(false);
    setSchoolName(user.schoolName || settings.schoolName || 'SMA / SMK Negeri Nusantara');
    setSchoolCity(user.schoolCity || settings.schoolCity || 'Jakarta');
    setPrincipalName(
      user.principalName || settings.principalName || 'Drs. H. Ahmad Fauzi, M.Pd.'
    );
    setPrincipalNip(user.principalNip ?? settings.principalNip ?? '');
    setTeacherName(user.name);
    setTeacherNip(user.nip || '');
    setAcademicYear(settings.defaultAcademicYear || '2025/2026');
    setSemester(settings.defaultSemester || 'Ganjil');

    if (preset === 'sma_2x') {
      setMeetingsCount(2);
      onNotify('Preset Otomasi Standar SMA (2× Pertemuan + AI + Media Penuh) diterapkan.');
    } else if (preset === 'smk_3x') {
      setMeetingsCount(3);
      onNotify('Preset Otomasi SMK Kontekstual (3× Pertemuan + AI + Media Penuh) diterapkan.');
    } else {
      setMeetingsCount(1);
      onNotify('Preset Otomasi Cepat (1× Pertemuan + AI + Media Penuh) diterapkan.');
    }
  };

  const resolvedParts = useMemo(
    () => (selectedModule ? resolveModulAjarParts(selectedModule.content) : null),
    [selectedModule]
  );

  const filteredModules = useMemo(() => {
    return modules.filter((m) => {
      const matchSubj = filterSubject === 'ALL' || m.subject === filterSubject;
      const q = searchQuery.toLowerCase();
      const matchQ =
        !q ||
        m.subject.toLowerCase().includes(q) ||
        m.chapter.toLowerCase().includes(q) ||
        m.ownerName.toLowerCase().includes(q);
      return matchSubj && matchQ;
    });
  }, [modules, filterSubject, searchQuery]);

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const finalChapter = customChapter.trim() || chapter;
      const mediaList = selectedMedia.length > 0 ? selectedMedia : subjectMeta.recommendedMedia;
      const cleanSchoolName = schoolName.trim() || settings.schoolName || 'SMA / SMK Negeri Nusantara';
      const cleanSchoolCity = schoolCity.trim() || settings.schoolCity || 'Jakarta';
      const cleanPrincipalName =
        principalName.trim() || settings.principalName || 'Drs. H. Ahmad Fauzi, M.Pd.';
      const cleanPrincipalNip = principalNip.trim();
      const cleanTeacherName = teacherName.trim() || user.name;
      const cleanTeacherNip = teacherNip.trim();

      let generatedContent: ModulAjarContent;
      if (useAi && aiConfigured) {
        const res = await apiFetch<{ content: ModulAjarContent }>('/api/ai/modul-ajar', {
          method: 'POST',
          body: JSON.stringify({
            subject,
            gradeLevel,
            chapter: finalChapter,
            meetingsCount,
            academicYear,
            semester,
            schoolName: cleanSchoolName,
            schoolCity: cleanSchoolCity,
            principalName: cleanPrincipalName,
            principalNip: cleanPrincipalNip,
            teacherName: cleanTeacherName,
            teacherNip: cleanTeacherNip,
            mediaList,
          }),
        });
        generatedContent = res.content;
      } else {
        generatedContent = buildExampleModulAjar({
          subjectName: subject,
          gradeLevel,
          chapter: finalChapter,
          meetingsCount,
          academicYear,
          semester,
          schoolName: cleanSchoolName,
          schoolCity: cleanSchoolCity,
          principalName: cleanPrincipalName,
          principalNip: cleanPrincipalNip,
          teacherName: cleanTeacherName,
          teacherNip: cleanTeacherNip,
          mediaList,
        });
      }

      const content: ModulAjarContent = {
        ...generatedContent,
        informasiUmum: {
          ...generatedContent.informasiUmum,
          institusi: cleanSchoolName,
          kota: cleanSchoolCity,
          namaPenyusun: cleanTeacherName,
          nipPenyusun: cleanTeacherNip,
          tahunPelajaran: academicYear,
          semester,
        },
      };

      const saved = await saveModulAjarDoc({
        ownerId: user.id,
        ownerName: cleanTeacherName,
        subject,
        gradeLevel,
        chapter: finalChapter,
        meetingsCount,
        academicYear,
        semester,
        schoolName: cleanSchoolName,
        schoolCity: cleanSchoolCity,
        principalName: cleanPrincipalName,
        principalNip: cleanPrincipalNip,
        content,
      });

      if (saveAsDefaultSchool && onSaveSchoolIdentity) {
        try {
          await onSaveSchoolIdentity({
            schoolName: cleanSchoolName,
            schoolCity: cleanSchoolCity,
            principalName: cleanPrincipalName,
            principalNip: cleanPrincipalNip,
          });
        } catch {
          // Non-fatal: modul sudah tersimpan ke Cloud
        }
      }

      const updated = [saved, ...modules];
      onModulesChange(updated);
      setSelectedModule(saved);
      setActiveDocSection('inti');
      setViewMode('preview');
      onNotify(
        `Modul Ajar lengkap untuk ${cleanSchoolName} beserta Glosarium, Daftar Pustaka & 8 Lampiran berhasil dibuat dan disimpan di Cloud.`
      );
    } catch (err: any) {
      setCreateError(err?.message || 'Gagal menyusun modul ajar.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteModule = async (id: string) => {
    try {
      await deleteModulAjarDoc(id);
      const next = modules.filter((m) => m.id !== id);
      onModulesChange(next);
      if (selectedModule?.id === id) {
        setSelectedModule(next[0] || null);
        setViewMode('list');
      }
      onNotify('Modul ajar berhasil dihapus.');
    } catch (err: any) {
      onNotify(err?.message || 'Gagal menghapus modul ajar.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-header Toolbar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Modul Ajar Lengkap &amp; 8 Lampiran Kurikulum Merdeka
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Tersedia contoh lengkap seluruh mata pelajaran umum SMA/SMK serta generator otomatis 1, 2, atau 3x pertemuan.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              viewMode === 'list'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Pustaka Contoh &amp; Modul ({modules.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('create')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-900 text-white hover:bg-blue-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Buat Modul Ajar Baru
          </button>
        </div>
      </div>

      {/* MODE: DAFTAR CONTOH SEMUA MAPEL & MODUL TERSIMPAN */}
      {viewMode === 'list' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari mata pelajaran, bab materi, atau nama penyusun..."
              className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            >
              <option value="ALL">Semua Mata Pelajaran Umum ({GENERAL_SUBJECTS.length})</option>
              {GENERAL_SUBJECTS.map((s) => (
                <option key={s.shortCode} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredModules.map((mod) => (
              <div
                key={mod.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-blue-300 transition-colors"
              >
                <div>
                  <div className="text-xs text-slate-500 mb-1.5 flex items-center gap-1.5">
                    <span className="font-semibold text-blue-900">{mod.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Kelas {mod.gradeLevel} (Fase {mod.phase})</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug mb-2">
                    {mod.chapter}
                  </h3>
                  <p className="text-xs text-slate-600 mb-3">
                    {mod.meetingsCount}× Pertemuan · Tahun {mod.academicYear} ({mod.semester}) ·{' '}
                    {mod.isExample ? 'Contoh Kurikulum Merdeka' : `Oleh ${mod.ownerName}`}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedModule(mod);
                        setActiveDocSection('inti');
                        setViewMode('preview');
                      }}
                      className="flex-1 px-3 py-2 text-xs font-semibold bg-blue-900 text-white rounded-lg hover:bg-blue-800 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Buka Modul + 8 Lampiran
                    </button>
                    {(user.role === 'admin' || mod.ownerId === user.id) && !mod.isExample && (
                      <button
                        type="button"
                        title="Hapus Modul"
                        onClick={() => handleDeleteModule(mod.id)}
                        className="p-2 text-xs text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg border border-slate-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      title="Download Word (.docx)"
                      onClick={() => exportModulAjarToDocx(mod, settings)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      Download Word
                    </button>
                    <button
                      type="button"
                      title="Download PDF (.pdf)"
                      onClick={() => exportModulAjarToPdf(mod, settings)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      Download PDF
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODE: BUAT MODUL AJAR BARU OTOMATIS */}
      {viewMode === 'create' && (
        <form
          onSubmit={handleCreateModule}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
        >
          <div className="border-b border-slate-100 pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Generator Modul Ajar Baru + 8 Lampiran Otomatis
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Pilih kelas, mata pelajaran, bab materi otomatis Kurikulum Merdeka, jumlah pertemuan (1x, 2x, atau 3x),
                serta media pembelajaran relevan.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                <Wand2 className="w-3.5 h-3.5 text-blue-900" /> Pilihan Otomasi Cepat:
              </span>
              <select
                defaultValue=""
                onChange={(e) => {
                  const val = e.target.value as 'sma_2x' | 'smk_3x' | 'cepat_1x' | '';
                  if (val) applyQuickPreset(val);
                }}
                className="px-3 py-1.5 text-xs font-semibold border border-blue-200 bg-blue-50 text-blue-950 rounded-lg"
              >
                <option value="" disabled>
                  Pilih Paket Otomasi Cepat...
                </option>
                <option value="sma_2x">Otomasi Standar SMA (2× Pertemuan + AI)</option>
                <option value="smk_3x">Otomasi SMK Kontekstual (3× Pertemuan + AI)</option>
                <option value="cepat_1x">Otomasi Cepat (1× Pertemuan + Media Lengkap)</option>
              </select>
            </div>
          </div>

          {createError && (
            <div className="p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-lg space-y-2">
              <p>{createError}</p>
              {useAi && (
                <button
                  type="button"
                  onClick={() => {
                    setUseAi(false);
                    setCreateError(null);
                  }}
                  className="px-3 py-1.5 bg-red-800 text-white font-semibold rounded-md hover:bg-red-900"
                >
                  Matikan AI &amp; Gunakan Katalog BSKAP Standar
                </button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mata Pelajaran Umum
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
                Kelas &amp; Fase Otomatis
              </label>
              <select
                value={gradeLevel}
                onChange={(e) => handleGradeChange(e.target.value as GradeLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="X">Kelas X (Fase E — SMA/SMK)</option>
                <option value="XI">Kelas XI (Fase F — SMA/SMK)</option>
                <option value="XII">Kelas XII (Fase F — SMA/SMK)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jumlah Pertemuan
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Bab / Materi Otomatis (Kurikulum Merdeka Terkini)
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
                Atau Tulis Judul Bab / Topik Khusus (Opsional)
              </label>
              <input
                type="text"
                value={customChapter}
                onChange={(e) => setCustomChapter(e.target.value)}
                placeholder="Kosongkan jika menggunakan bab otomatis di sebelah kiri"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tahun Pelajaran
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
                Semester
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
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Sekolah Anda
              </label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Contoh: SMAN 1 Contoh"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kota / Kabupaten (TTD)
              </label>
              <input
                type="text"
                required
                value={schoolCity}
                onChange={(e) => setSchoolCity(e.target.value)}
                placeholder="Contoh: Pontianak"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Kepala Sekolah
              </label>
              <input
                type="text"
                required
                value={principalName}
                onChange={(e) => setPrincipalName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                NIP Kepala Sekolah
              </label>
              <input
                type="text"
                value={principalNip}
                onChange={(e) => setPrincipalNip(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Guru Penyusun
              </label>
              <input
                type="text"
                required
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                NIP Guru Penyusun
              </label>
              <input
                type="text"
                value={teacherNip}
                onChange={(e) => setTeacherNip(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-num"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer bg-blue-50/70 border border-blue-200 rounded-lg px-3 py-2">
            <input
              type="checkbox"
              checked={saveAsDefaultSchool}
              onChange={(e) => setSaveAsDefaultSchool(e.target.checked)}
              className="rounded border-slate-300 text-blue-900"
            />
            <span>
              Simpan Nama Sekolah, Kota/Kabupaten, dan Kepala Sekolah ini sebagai{' '}
              <strong>identitas sekolah tetap pada akun saya</strong> (otomatis terisi di modul ajar berikutnya, Word &amp; PDF).
            </span>
          </label>

          {/* Rekomendasi Media Ajar Otomatis */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Media Ajar Otomatis &amp; Relevan untuk {subject}
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {subjectMeta.recommendedMedia.map((med) => (
                <label
                  key={med}
                  className="flex items-start gap-2.5 p-2.5 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 text-xs text-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={selectedMedia.includes(med)}
                    onChange={() => toggleMedia(med)}
                    className="mt-0.5 rounded border-slate-300 text-blue-900"
                  />
                  <span>{med}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={useAi}
                disabled={!aiConfigured}
                onChange={(e) => setUseAi(e.target.checked)}
                className="rounded border-slate-300 text-blue-900 disabled:opacity-50"
              />
              <span>
                {aiConfigured
                  ? 'Gunakan AI Gemini (Opsional — nonaktifkan agar cepat & bebas batas kuota harian)'
                  : 'Penyusunan otomatis menggunakan Katalog Kurikulum Merdeka BSKAP lengkap (Skenario, Glosarium, Pustaka & 8 Lampiran siap cetak)'}
              </span>
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg flex items-center gap-2 disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                {creating ? 'Menyusun Modul & 8 Lampiran...' : 'Buat Modul Ajar + 8 Lampiran'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* MODE: PRATINJAU MODUL AJAR LENGKAP + MENU 9 LAMPIRAN (SATU HALAMAN PER LAMPIRAN) */}
      {viewMode === 'preview' && selectedModule && (
        <div className="space-y-4">
          {/* Action Bar Cetak & Download */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500">
                {selectedModule.subject} · Kelas {selectedModule.gradeLevel} (Fase {selectedModule.phase}) ·{' '}
                {selectedModule.meetingsCount}× Pertemuan
              </p>
              <h3 className="text-sm font-bold text-slate-900 mt-0.5">{selectedModule.chapter}</h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => exportModulAjarToDocx(selectedModule, settings)}
                className="px-3.5 py-2 text-xs font-semibold bg-blue-900 text-white rounded-lg hover:bg-blue-800 flex items-center gap-1.5 whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                Download Word (.docx)
              </button>
              <button
                type="button"
                onClick={() => exportModulAjarToPdf(selectedModule, settings)}
                className="px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF (.pdf)
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 text-xs font-semibold bg-white text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak A4
              </button>
            </div>
          </div>

          {/* Menu Navigasi: Modul Utama (A-E) + 8 Lampiran */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-3">
            <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-slate-700">
              <Layers className="w-3.5 h-3.5 text-blue-900" />
              <span>Navigasi Bagian Modul (A–E) &amp; 8 Lampiran (1 Halaman Penuh per Lampiran)</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveDocSection('inti')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeDocSection === 'inti'
                    ? 'bg-blue-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Modul Inti (A–E + TTD)
              </button>
              {(resolvedParts?.lampiran || []).map((att) => (
                <button
                  key={att.nomor}
                  type="button"
                  onClick={() => setActiveDocSection(att.nomor)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    activeDocSection === att.nomor
                      ? 'bg-blue-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Lampiran {att.nomor}
                </button>
              ))}
            </div>
          </div>

          {/* RENDER DOKUMEN A4 RESMI (Teks dinaikkan ke atas, penuh 1 halaman, & rata kanan-kiri lurus) */}
          <div className="print-only-container">
            {/* Halaman Modul Inti */}
            <div
              className={`a4-page font-serif-doc text-[10pt] leading-[1.45] ${
                activeDocSection === 'inti' ? 'block' : 'hidden print:block'
              }`}
            >
              {/* Kop Surat rapat di bagian paling atas */}
              <div className="text-center border-b-4 border-double border-slate-900 pb-1.5 mb-2.5">
                <h1 className="text-[13pt] font-bold uppercase tracking-wide leading-tight">
                  {selectedModule.content.informasiUmum.institusi}
                </h1>
                <p className="text-[10pt] font-bold uppercase mt-0.5 leading-tight">
                  MODUL AJAR KURIKULUM MERDEKA — {selectedModule.content.informasiUmum.mataPelajaran}
                </p>
                <p className="text-[9.5pt] text-slate-700 leading-tight mt-0.5">
                  Tahun Pelajaran {selectedModule.content.informasiUmum.tahunPelajaran} · Semester{' '}
                  {selectedModule.content.informasiUmum.semester} · Kelas{' '}
                  {selectedModule.content.informasiUmum.kelas} (Fase{' '}
                  {selectedModule.content.informasiUmum.fase})
                </p>
              </div>

              <h2 className="text-[10.5pt] font-bold uppercase text-blue-950 mb-1.5 doc-justify">
                A. INFORMASI UMUM
              </h2>
              <table className="w-full border-collapse doc-table text-[9.5pt] mb-3">
                <colgroup>
                  <col className="w-[31%]" />
                  <col className="w-[69%]" />
                </colgroup>
                <tbody>
                  {[
                    [
                      'Nama Penyusun / NIP',
                      `${normalizeDocText(selectedModule.content.informasiUmum.namaPenyusun)} / NIP. ${
                        normalizeDocText(selectedModule.content.informasiUmum.nipPenyusun || '-')
                      }`,
                    ],
                    ['Satuan Pendidikan', normalizeDocText(selectedModule.content.informasiUmum.institusi)],
                    [
                      'Tahun Pelajaran / Semester',
                      `${selectedModule.content.informasiUmum.tahunPelajaran} / Semester ${selectedModule.content.informasiUmum.semester}`,
                    ],
                    [
                      'Jenjang / Kelas / Fase',
                      `${selectedModule.content.informasiUmum.jenjang || 'SMA / SMK'} / Kelas ${
                        selectedModule.content.informasiUmum.kelas
                      } (Fase ${selectedModule.content.informasiUmum.fase})`,
                    ],
                    ['Mata Pelajaran', normalizeDocText(selectedModule.content.informasiUmum.mataPelajaran)],
                    ['Bab / Materi Pokok', normalizeDocText(selectedModule.content.informasiUmum.babMateri)],
                    ['Alokasi Waktu', normalizeDocText(selectedModule.content.informasiUmum.alokasiWaktu)],
                    ['Model Pembelajaran', normalizeDocText(selectedModule.content.informasiUmum.modelPembelajaran)],
                    [
                      'Sarana & Prasarana',
                      normalizeDocText(
                        (selectedModule.content.informasiUmum.saranaPrasarana || []).join('; ') ||
                          'Ruang kelas kondusif, proyektor, buku paket, dan LKPD.'
                      ),
                    ],
                    [
                      'Media Pembelajaran',
                      normalizeDocText(selectedModule.content.informasiUmum.mediaPembelajaran.join('; ')),
                    ],
                    [
                      'Target Peserta Didik',
                      normalizeDocText(
                        selectedModule.content.informasiUmum.targetPesertaDidik ||
                          `Peserta didik reguler/tipikal Kelas ${selectedModule.content.informasiUmum.kelas} dengan layanan pembelajaran berdiferensiasi.`
                      ),
                    ],
                    [
                      'Profil Pelajar Pancasila',
                      normalizeDocText(
                        selectedModule.content.informasiUmum.profilPelajarPancasila.join(', ')
                      ),
                    ],
                    ['Kompetensi Awal', normalizeDocText(selectedModule.content.informasiUmum.kompetensiAwal)],
                  ].map(([k, v]) => (
                    <tr key={k} className="border border-slate-400">
                      <td className="bg-slate-100 px-2.5 py-1 font-semibold align-top border-r border-slate-400 text-left">
                        {k}
                      </td>
                      <td className="px-2.5 py-1 align-top doc-justify">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h2 className="text-[10.5pt] font-bold uppercase text-blue-950 mb-1 doc-justify">
                B. KOMPONEN INTI
              </h2>
              <div className="space-y-1.5 text-[9.8pt] doc-justify mb-3">
                <p className="doc-justify">
                  <strong>1. Capaian Pembelajaran (CP):</strong>{' '}
                  {normalizeDocText(selectedModule.content.kompetensiInti.capaianPembelajaran)}
                </p>
                <div>
                  <p className="font-bold text-left">2. Tujuan Pembelajaran (TP):</p>
                  <div className="space-y-0.5 doc-justify">
                    {selectedModule.content.kompetensiInti.tujuanPembelajaran.map((tp, i) => (
                      <p key={i} className="doc-justify">
                        {i + 1}. {stripRedundantListMarker(tp)}
                      </p>
                    ))}
                  </div>
                </div>
                {selectedModule.content.kompetensiInti.alurTujuanPembelajaran?.length > 0 && (
                  <div>
                    <p className="font-bold text-left">3. Alur Tujuan Pembelajaran (ATP):</p>
                    <div className="space-y-0.5 doc-justify">
                      {selectedModule.content.kompetensiInti.alurTujuanPembelajaran.map((atp, i) => (
                        <p key={i} className="doc-justify">
                          {i + 1}. {stripRedundantListMarker(atp)}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
                <p className="doc-justify">
                  <strong>4. Pemahaman Bermakna:</strong>{' '}
                  {normalizeDocText(selectedModule.content.kompetensiInti.pemahamanBermakna)}
                </p>
                <div>
                  <p className="font-bold text-left">5. Pertanyaan Pemantik:</p>
                  <div className="space-y-0.5 doc-justify">
                    {selectedModule.content.kompetensiInti.pertanyaanPemantik.map((q, i) => (
                      <p key={i} className="doc-justify">
                        {i + 1}. {stripRedundantListMarker(q)}
                      </p>
                    ))}
                  </div>
                </div>
                {selectedModule.content.kompetensiInti.persiapanPembelajaran?.length > 0 && (
                  <div>
                    <p className="font-bold text-left">6. Persiapan Pembelajaran Guru:</p>
                    <div className="space-y-0.5 doc-justify">
                      {selectedModule.content.kompetensiInti.persiapanPembelajaran.map((prep, i) => (
                        <p key={i} className="doc-justify">
                          {i + 1}. {stripRedundantListMarker(prep)}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <h2 className="text-[10.5pt] font-bold uppercase text-blue-950 mb-1.5 doc-justify">
                C. SKENARIO KEGIATAN PEMBELAJARAN ({selectedModule.meetingsCount}× PERTEMUAN)
              </h2>
              <div className="space-y-2.5 mb-3">
                {selectedModule.content.kompetensiInti.kegiatanPembelajaran.map((step) => (
                  <div key={step.pertemuanKe}>
                    <p className="text-[9.8pt] font-bold mb-1 doc-justify">
                      Pertemuan Ke-{step.pertemuanKe}: {normalizeDocText(step.topikPertemuan)} ({step.alokasiWaktu})
                    </p>
                    <table className="w-full border-collapse doc-table text-[9.3pt]">
                      <colgroup>
                        <col className="w-[20%]" />
                        <col className="w-[80%]" />
                      </colgroup>
                      <thead>
                        <tr className="bg-slate-200 border border-slate-400">
                          <th className="px-2.5 py-1 text-left border-r border-slate-400">Tahapan</th>
                          <th className="px-2.5 py-1 text-left">
                            Langkah Pembelajaran Operasional Guru dan Peserta Didik
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border border-slate-400">
                          <td className="px-2.5 py-1 font-semibold align-top bg-slate-50 border-r border-slate-400 text-left">
                            Pendahuluan
                          </td>
                          <td className="px-2.5 py-1 align-top space-y-0.5 doc-justify">
                            {step.pendahuluan.map((p, i) => (
                              <p key={i} className="doc-justify">
                                {i + 1}. {stripRedundantListMarker(p)}
                              </p>
                            ))}
                          </td>
                        </tr>
                        <tr className="border border-slate-400">
                          <td className="px-2.5 py-1 font-semibold align-top bg-slate-50 border-r border-slate-400 text-left">
                            Kegiatan Inti
                          </td>
                          <td className="px-2.5 py-1 align-top space-y-0.5 doc-justify">
                            {step.kegiatanInti.map((p, i) => (
                              <p key={i} className="doc-justify">
                                {i + 1}. {stripRedundantListMarker(p)}
                              </p>
                            ))}
                          </td>
                        </tr>
                        <tr className="border border-slate-400">
                          <td className="px-2.5 py-1 font-semibold align-top bg-slate-50 border-r border-slate-400 text-left">
                            Penutup
                          </td>
                          <td className="px-2.5 py-1 align-top space-y-0.5 doc-justify">
                            {step.penutup.map((p, i) => (
                              <p key={i} className="doc-justify">
                                {i + 1}. {stripRedundantListMarker(p)}
                              </p>
                            ))}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>

              <h2 className="text-[10.5pt] font-bold uppercase text-blue-950 mb-1 doc-justify">
                D. ASESMEN, PENGAYAAN, REMEDIAL &amp; REFLEKSI
              </h2>
              <div className="space-y-1 text-[9.6pt] doc-justify mb-3">
                <p className="doc-justify">
                  <strong>1. Asesmen Diagnostik:</strong>{' '}
                  {normalizeDocText(selectedModule.content.kompetensiInti.asesmenRingkas?.diagnostik)}
                </p>
                <p className="doc-justify">
                  <strong>2. Asesmen Formatif:</strong>{' '}
                  {normalizeDocText(selectedModule.content.kompetensiInti.asesmenRingkas?.formatif)}
                </p>
                <p className="doc-justify">
                  <strong>3. Asesmen Sumatif:</strong>{' '}
                  {normalizeDocText(selectedModule.content.kompetensiInti.asesmenRingkas?.sumatif)}
                </p>
                <p className="doc-justify">
                  <strong>4. Pengayaan &amp; Remedial:</strong>{' '}
                  {normalizeDocText(selectedModule.content.kompetensiInti.pengayaanRemedialRingkas)}
                </p>
                <p className="doc-justify">
                  <strong>5. Refleksi Pembelajaran:</strong>{' '}
                  {normalizeDocText(selectedModule.content.kompetensiInti.refleksiSingkat)}
                </p>
              </div>

              <h2 className="text-[10.5pt] font-bold uppercase text-blue-950 mb-1 doc-justify">
                E. GLOSARIUM DAN DAFTAR PUSTAKA
              </h2>
              <div className="space-y-2 text-[9.5pt] doc-justify mb-3">
                <div>
                  <p className="font-bold mb-1 text-left">1. Glosarium (Daftar Istilah Penting Mata Pelajaran):</p>
                  <table className="w-full border-collapse doc-table text-[8.8pt]">
                    <colgroup>
                      <col className="w-[7%]" />
                      <col className="w-[26%]" />
                      <col className="w-[67%]" />
                    </colgroup>
                    <thead>
                      <tr className="bg-slate-100 border border-slate-400">
                        <th className="px-2 py-1 text-center border border-slate-400">No</th>
                        <th className="px-2 py-1 text-left border border-slate-400">Istilah Kunci</th>
                        <th className="px-2 py-1 text-left border border-slate-400">
                          Definisi Operasional dalam Pembelajaran
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {(resolvedParts?.glosarium || []).map((g, idx) => (
                        <tr key={idx} className="border border-slate-400">
                          <td className="px-2 py-0.5 text-center border border-slate-400 align-top">
                            {idx + 1}
                          </td>
                          <td className="px-2 py-0.5 font-semibold border border-slate-400 align-top text-left">
                            {normalizeDocText(g.istilah)}
                          </td>
                          <td className="px-2 py-0.5 border border-slate-400 align-top doc-justify">
                            {normalizeDocText(g.definisi)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <p className="font-bold mb-0.5 text-left">2. Daftar Pustaka &amp; Sumber Rujukan Kurikulum Merdeka:</p>
                  <div className="space-y-0.5 doc-justify">
                    {(resolvedParts?.daftarPustaka || []).map((ref, idx) => (
                      <p key={idx} className="doc-justify">
                        {idx + 1}. {stripRedundantListMarker(ref)}
                      </p>
                    ))}
                  </div>
                </div>
                <p className="doc-justify">
                  <strong>3. Panduan Pemanfaatan Sumber Rujukan:</strong>{' '}
                  {normalizeDocText(resolvedParts?.panduanSumberRujukan)}
                </p>
              </div>

              {/* Blok Tanda Tangan Rapi Rata Kiri & Rata Kanan Sejajar Margin (Tepat di Bawah Glosarium & Daftar Pustaka) */}
              <div className="grid grid-cols-2 gap-8 pt-2 text-[9.8pt]">
                <div className="text-left">
                  <p>Mengetahui,</p>
                  <p>Kepala Sekolah</p>
                  <div className="h-14" />
                  <p className="font-bold underline">
                    {selectedModule.principalName || settings.principalName}
                  </p>
                  <p className="font-mono-num text-[9pt]">
                    NIP. {selectedModule.principalNip || settings.principalNip || '-'}
                  </p>
                </div>
                <div className="text-right">
                  <p>
                    {selectedModule.content.informasiUmum.kota ||
                      selectedModule.schoolCity ||
                      settings.schoolCity ||
                      'Jakarta'}
                    ,{' '}
                    {new Date().toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                  <p>Guru Mata Pelajaran</p>
                  <div className="h-14" />
                  <p className="font-bold underline">
                    {selectedModule.content.informasiUmum.namaPenyusun}
                  </p>
                  <p className="font-mono-num text-[9pt]">
                    NIP. {selectedModule.content.informasiUmum.nipPenyusun || '-'}
                  </p>
                </div>
              </div>
            </div>

            {/* 8 Halaman Lampiran Penuh (1 Lampiran = 1 Halaman A4 Penuh dari atas ke bawah & lurus kanan-kiri) */}
            {(resolvedParts?.lampiran || []).map((att) => (
              <div
                key={att.nomor}
                className={`a4-page font-serif-doc text-[9.4pt] leading-[1.42] ${
                  activeDocSection === att.nomor ? 'block' : 'hidden print:block'
                }`}
              >
                <div className="border-b-2 border-slate-900 pb-1.5 mb-2">
                  <p className="text-[8.8pt] uppercase text-slate-600 leading-tight doc-justify">
                    {selectedModule.content.informasiUmum.institusi} ·{' '}
                    {selectedModule.content.informasiUmum.mataPelajaran} · Kelas{' '}
                    {selectedModule.content.informasiUmum.kelas} (Fase{' '}
                    {selectedModule.content.informasiUmum.fase})
                  </p>
                  <h2 className="text-[10.8pt] font-bold uppercase text-blue-950 mt-0.5 leading-snug doc-justify">
                    {normalizeDocText(att.judul)}
                  </h2>
                  <p className="text-[9.2pt] italic text-slate-700 doc-justify">
                    {normalizeDocText(att.subjudul)}
                  </p>
                </div>

                <p className="doc-justify mb-2">{normalizeDocText(att.pengantar)}</p>

                <div className="space-y-2">
                  {att.bagianUtama.map((sec, sIdx) => {
                    const colWidths = sec.tabel?.header
                      ? getProportionalColWidths(sec.tabel.header)
                      : [];
                    const firstIsNo =
                      sec.tabel?.header?.[0]?.toLowerCase().trim().replace(/\.$/, '') === 'no';
                    return (
                      <div key={sIdx}>
                        <h3 className="text-[9.6pt] font-bold text-slate-900 mb-0.5 doc-justify">
                          {normalizeDocText(sec.judulBagian)}
                        </h3>
                        <div className="space-y-0.5 doc-justify">
                          {sec.isi.map((line, lIdx) => (
                            <p key={lIdx} className="doc-justify">
                              {normalizeDocText(line)}
                            </p>
                          ))}
                        </div>
                        {sec.tabel && sec.tabel.header.length > 0 && (
                          <table className="w-full border-collapse doc-table text-[8.8pt] mt-1.5">
                            <colgroup>
                              {colWidths.map((pct, cIdx) => (
                                <col key={cIdx} style={{ width: `${pct}%` }} />
                              ))}
                            </colgroup>
                            <thead>
                              <tr className="bg-slate-100 border border-slate-400">
                                {sec.tabel.header.map((h, hIdx) => (
                                  <th
                                    key={hIdx}
                                    className={`px-2 py-1 border border-slate-400 ${
                                      firstIsNo && hIdx === 0 ? 'text-center' : 'text-left'
                                    }`}
                                  >
                                    {normalizeDocText(h)}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {sec.tabel.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="border border-slate-400">
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className={`px-2 py-0.5 border border-slate-400 align-top ${
                                        firstIsNo && cIdx === 0 ? 'text-center' : 'doc-justify'
                                      }`}
                                    >
                                      {normalizeDocText(cell)}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-2.5 pt-1.5 border-t border-slate-300 text-[9pt] doc-justify italic text-slate-700">
                  {normalizeDocText(att.catatanPenutup)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
