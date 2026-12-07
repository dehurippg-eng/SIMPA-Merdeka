import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, FileText, Loader2, Plus, Save, Trash2, Wand2 } from 'lucide-react';
import { GENERAL_SUBJECTS } from '../data/curriculumCatalog';
import {
  addStudentDoc,
  autoSeedClassStudentsDocs,
  deleteStudentDoc,
  saveAttendanceSessionDoc,
  saveGradeSheetDoc,
} from '../lib/firestoreService';
import type {
  AttendanceSession,
  AttendanceStatus,
  GradeSheetRecord,
  SchoolSettings,
  SemesterType,
  StudentRecord,
  StudentScoreRow,
  UserAccount,
} from '../types';
import { exportGradeSheetToDocx } from '../utils/exportDocx';
import { exportGradeSheetToPdf } from '../utils/exportPdf';

interface AbsenNilaiSectionProps {
  user: UserAccount;
  students: StudentRecord[];
  attendanceSessions: AttendanceSession[];
  gradeSheets: GradeSheetRecord[];
  settings: SchoolSettings;
  onStudentsChange: (next: StudentRecord[]) => void;
  onAttendanceChange: (next: AttendanceSession[]) => void;
  onGradeSheetsChange: (next: GradeSheetRecord[]) => void;
  onNotify: (msg: string) => void;
}

export const AbsenNilaiSection: React.FC<AbsenNilaiSectionProps> = ({
  user,
  students,
  attendanceSessions,
  gradeSheets,
  settings,
  onStudentsChange,
  onAttendanceChange,
  onGradeSheetsChange,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'absen' | 'nilai'>('absen');
  const [selectedClass, setSelectedClass] = useState('X-1');
  const [selectedSubject, setSelectedSubject] = useState(GENERAL_SUBJECTS[0].name);

  // Add Student State
  const [newStuName, setNewStuName] = useState('');
  const [newStuNisn, setNewStuNisn] = useState('');
  const [newStuGender, setNewStuGender] = useState<'L' | 'P'>('L');

  // Attendance State
  const [meetingDate, setMeetingDate] = useState(new Date().toISOString().slice(0, 10));
  const [meetingNo, setMeetingNo] = useState(attendanceSessions.length + 1);
  const [topic, setTopic] = useState('Pembelajaran Tatap Muka');
  const [attMap, setAttMap] = useState<Record<string, AttendanceStatus>>(() => {
    const initial: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      initial[s.id] = 'H';
    });
    return initial;
  });

  // Gradebook State
  const activeSheet = gradeSheets[0];
  const [kktpThreshold, setKktpThreshold] = useState(activeSheet?.kktpThreshold || 75);
  const [scoreRows, setScoreRows] = useState<StudentScoreRow[]>(
    activeSheet?.rows ||
      students.map((s) => ({
        studentId: s.id,
        studentName: s.name,
        nisn: s.nisn,
        formatif1: 80,
        formatif2: 82,
        formatif3: 80,
        sumatifMateri: 78,
        sts: 78,
        sas: 80,
      }))
  );

  const classStudents = useMemo(
    () => students.filter((s) => s.className === selectedClass),
    [students, selectedClass]
  );

  const [seedingClass, setSeedingClass] = useState(false);

  // Sinkronisasi otomatis baris nilai saat ganti kelas / mapel / daftar siswa
  useEffect(() => {
    const matchedSheet = gradeSheets.find(
      (g) => g.className === selectedClass && g.subject === selectedSubject
    );
    if (matchedSheet) {
      setKktpThreshold(matchedSheet.kktpThreshold || 75);
      const existingMap = new Map(matchedSheet.rows.map((r) => [r.studentId, r]));
      setScoreRows(
        classStudents.map((s) => {
          const prev = existingMap.get(s.id);
          return (
            prev || {
              studentId: s.id,
              studentName: s.name,
              nisn: s.nisn,
              formatif1: 80,
              formatif2: 82,
              formatif3: 80,
              sumatifMateri: 78,
              sts: 78,
              sas: 80,
            }
          );
        })
      );
    } else {
      setScoreRows((prev) => {
        const prevMap = new Map(prev.map((r) => [r.studentId, r]));
        return classStudents.map((s) => {
          const old = prevMap.get(s.id);
          return (
            old || {
              studentId: s.id,
              studentName: s.name,
              nisn: s.nisn,
              formatif1: 80,
              formatif2: 82,
              formatif3: 80,
              sumatifMateri: 78,
              sts: 78,
              sas: 80,
            }
          );
        });
      });
    }
  }, [selectedClass, selectedSubject, classStudents, gradeSheets]);

  const handleAutoSeedClass = async () => {
    setSeedingClass(true);
    try {
      const created = await autoSeedClassStudentsDocs(user.id, selectedClass);
      const nextAll = [...students, ...created].sort(
        (a, b) => a.className.localeCompare(b.className) || a.name.localeCompare(b.name)
      );
      onStudentsChange(nextAll);
      const nextAtt = { ...attMap };
      created.forEach((s) => {
        if (!nextAtt[s.id]) nextAtt[s.id] = 'H';
      });
      setAttMap(nextAtt);
      onNotify(`Daftar siswa kelas ${selectedClass} berhasil dibuat otomatis dan disimpan di Cloud.`);
    } catch (err: any) {
      onNotify(err?.message || 'Gagal membuat daftar siswa otomatis.');
    } finally {
      setSeedingClass(false);
    }
  };

  const handleMarkAllPresent = () => {
    const next = { ...attMap };
    classStudents.forEach((s) => {
      next[s.id] = 'H';
    });
    setAttMap(next);
    onNotify(`Seluruh siswa kelas ${selectedClass} ditandai Hadir (H) otomatis.`);
  };

  const handleSyncStudentsToGrades = () => {
    const prevMap = new Map(scoreRows.map((r) => [r.studentId, r]));
    setScoreRows(
      classStudents.map((s) => {
        const old = prevMap.get(s.id);
        return (
          old || {
            studentId: s.id,
            studentName: s.name,
            nisn: s.nisn,
            formatif1: 80,
            formatif2: 82,
            formatif3: 80,
            sumatifMateri: 78,
            sts: 78,
            sas: 80,
          }
        );
      })
    );
    onNotify(`Daftar siswa kelas ${selectedClass} tersinkron ke tabel rekap nilai.`);
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStuName.trim()) return;
    try {
      const student = await addStudentDoc({
        ownerId: user.id,
        name: newStuName,
        nisn: newStuNisn,
        className: selectedClass,
        gender: newStuGender,
      });
      onStudentsChange([...students, student]);
      setAttMap((prev) => ({ ...prev, [student.id]: 'H' }));
      setScoreRows((prev) => [
        ...prev,
        {
          studentId: student.id,
          studentName: student.name,
          nisn: student.nisn,
          formatif1: 75,
          formatif2: 75,
          formatif3: 75,
          sumatifMateri: 75,
          sts: 75,
          sas: 75,
        },
      ]);
      setNewStuName('');
      setNewStuNisn('');
      onNotify(`Siswa ${student.name} berhasil ditambahkan ke kelas ${selectedClass}.`);
    } catch (err: any) {
      onNotify(err?.message || 'Gagal menambah siswa.');
    }
  };

  const handleRemoveStudent = async (id: string) => {
    try {
      await deleteStudentDoc(id);
      onStudentsChange(students.filter((s) => s.id !== id));
      setScoreRows((prev) => prev.filter((r) => r.studentId !== id));
      onNotify('Data siswa dihapus.');
    } catch (err: any) {
      onNotify(err?.message || 'Gagal menghapus siswa.');
    }
  };

  const handleSaveAttendance = async () => {
    try {
      const session = await saveAttendanceSessionDoc({
        ownerId: user.id,
        className: selectedClass,
        subject: selectedSubject,
        meetingDate,
        meetingNo,
        topic,
        records: attMap,
      });
      onAttendanceChange([session, ...attendanceSessions]);
      onNotify(`Presensi pertemuan ke-${meetingNo} berhasil disimpan di Cloud.`);
    } catch (err: any) {
      onNotify(err?.message || 'Gagal menyimpan presensi.');
    }
  };

  const updateScoreCell = (
    studentId: string,
    field: keyof Omit<StudentScoreRow, 'studentId' | 'studentName' | 'nisn'>,
    val: number
  ) => {
    const clamped = Math.max(0, Math.min(100, val || 0));
    setScoreRows((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, [field]: clamped } : row))
    );
  };

  const buildCurrentSheet = (): GradeSheetRecord => {
    const matched = gradeSheets.find(
      (g) => g.className === selectedClass && g.subject === selectedSubject
    );
    return {
      id: matched?.id || `grd_${selectedClass.replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}`,
      ownerId: matched?.ownerId || user.id,
      className: selectedClass,
      subject: selectedSubject,
      academicYear: settings.defaultAcademicYear || '2025/2026',
      semester: (settings.defaultSemester || 'Ganjil') as SemesterType,
      kktpThreshold,
      rows: scoreRows,
      updatedAt: new Date().toISOString(),
    };
  };

  const handleSaveGrades = async () => {
    try {
      const saved = await saveGradeSheetDoc(user.id, buildCurrentSheet());
      onGradeSheetsChange([saved, ...gradeSheets.filter((g) => g.id !== saved.id)]);
      onNotify('Rekap nilai siswa berhasil disimpan di Cloud.');
    } catch (err: any) {
      onNotify(err?.message || 'Gagal menyimpan nilai.');
    }
  };

  const attendanceSummary = useMemo(() => {
    const counts = { H: 0, S: 0, I: 0, A: 0 };
    classStudents.forEach((s) => {
      const st = attMap[s.id] || 'H';
      counts[st] = (counts[st] || 0) + 1;
    });
    const total = classStudents.length || 1;
    return {
      ...counts,
      pctHadir: Math.round((counts.H / total) * 100),
    };
  }, [classStudents, attMap]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Absensi Siswa &amp; Rekap Nilai Otomatis
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Kelola daftar hadir (H/S/I/A), kalkulasi rata-rata nilai formatif &amp; sumatif, serta status tuntas KKTP otomatis.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('absen')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'absen' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Absensi Siswa
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('nilai')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'nilai' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Rekap Nilai Siswa
          </button>
        </div>
      </div>

      {/* Filter Kelas & Mapel + Tambah Siswa */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            {['X-1', 'X-2', 'XI-1', 'XI-2', 'XII-1', 'XII-2'].map((c) => (
              <option key={c} value={c}>
                Kelas {c}
              </option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-3">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Mata Pelajaran</label>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            {GENERAL_SUBJECTS.map((s) => (
              <option key={s.shortCode} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleAddStudent} className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tambah Siswa Baru ke {selectedClass}
            </label>
            <input
              type="text"
              value={newStuName}
              onChange={(e) => setNewStuName(e.target.value)}
              placeholder="Nama lengkap siswa"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">NISN / L-P</label>
            <div className="flex gap-1">
              <input
                type="text"
                value={newStuNisn}
                onChange={(e) => setNewStuNisn(e.target.value)}
                placeholder="NISN"
                className="w-full px-2 py-2 text-xs border border-slate-300 rounded-lg font-mono-num"
              />
              <select
                value={newStuGender}
                onChange={(e) => setNewStuGender(e.target.value as 'L' | 'P')}
                className="px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="L">L</option>
                <option value="P">P</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Siswa
          </button>
        </form>
      </div>

      {activeTab === 'absen' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pertemuan Ke-</label>
              <input
                type="number"
                min={1}
                value={meetingNo}
                onChange={(e) => setMeetingNo(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono-num"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Materi / Topik</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={handleMarkAllPresent}
              className="py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Wand2 className="w-3.5 h-3.5" /> Hadir Semua (H)
            </button>
            <button
              type="button"
              onClick={handleSaveAttendance}
              className="py-2 px-4 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" /> Simpan Absensi
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <span className="text-slate-500">Hadir (H)</span>
              <p className="text-lg font-bold text-emerald-700 font-mono-num">{attendanceSummary.H}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <span className="text-slate-500">Sakit (S)</span>
              <p className="text-lg font-bold text-amber-700 font-mono-num">{attendanceSummary.S}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <span className="text-slate-500">Izin (I)</span>
              <p className="text-lg font-bold text-blue-800 font-mono-num">{attendanceSummary.I}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <span className="text-slate-500">Alpa (A)</span>
              <p className="text-lg font-bold text-red-700 font-mono-num">{attendanceSummary.A}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-3">
              <span className="text-slate-500">Persentase Hadir</span>
              <p className="text-lg font-bold text-slate-900 font-mono-num">
                {attendanceSummary.pctHadir}%
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                  <th className="py-2.5 px-4">No</th>
                  <th className="py-2.5 px-4">NISN</th>
                  <th className="py-2.5 px-4">Nama Siswa</th>
                  <th className="py-2.5 px-4">L/P</th>
                  <th className="py-2.5 px-4">Status Kehadiran</th>
                  <th className="py-2.5 px-4 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500 space-y-3">
                      <p>Belum ada siswa di kelas {selectedClass}. Tambahkan manual atau buat otomatis:</p>
                      <button
                        type="button"
                        disabled={seedingClass}
                        onClick={handleAutoSeedClass}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg disabled:opacity-60"
                      >
                        {seedingClass ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="w-3.5 h-3.5" />
                        )}
                        Buat Daftar Siswa Otomatis ({selectedClass})
                      </button>
                    </td>
                  </tr>
                ) : (
                  classStudents.map((stu, idx) => (
                    <tr key={stu.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono-num">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-mono-num text-slate-600">{stu.nisn}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{stu.name}</td>
                      <td className="py-2.5 px-4">{stu.gender}</td>
                      <td className="py-2.5 px-4">
                        <div className="inline-flex gap-1">
                          {(['H', 'S', 'I', 'A'] as AttendanceStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setAttMap((prev) => ({ ...prev, [stu.id]: st }))}
                              className={`px-2.5 py-1 rounded text-xs font-semibold border transition-colors ${
                                (attMap[stu.id] || 'H') === st
                                  ? st === 'H'
                                    ? 'bg-emerald-700 text-white border-emerald-700'
                                    : st === 'A'
                                    ? 'bg-red-700 text-white border-red-700'
                                    : 'bg-amber-600 text-white border-amber-600'
                                  : 'bg-white text-slate-600 border-slate-300'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveStudent(stu.id)}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'nilai' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-semibold text-slate-700">Batas Ketuntasan KKTP:</span>
              <input
                type="number"
                min={50}
                max={95}
                value={kktpThreshold}
                onChange={(e) => setKktpThreshold(Number(e.target.value))}
                className="w-20 px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono-num"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {classStudents.length === 0 && (
                <button
                  type="button"
                  disabled={seedingClass}
                  onClick={handleAutoSeedClass}
                  className="px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 flex items-center gap-1.5 disabled:opacity-60"
                >
                  {seedingClass ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  Buat Siswa Otomatis ({selectedClass})
                </button>
              )}
              <button
                type="button"
                onClick={handleSyncStudentsToGrades}
                className="px-3.5 py-2 text-xs font-semibold border border-blue-200 bg-blue-50 text-blue-950 rounded-lg hover:bg-blue-100 flex items-center gap-1.5"
              >
                <Wand2 className="w-3.5 h-3.5" /> Sinkronkan Siswa ({selectedClass})
              </button>
              <button
                type="button"
                onClick={handleSaveGrades}
                className="px-3.5 py-2 text-xs font-semibold bg-blue-900 text-white rounded-lg hover:bg-blue-800 flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Simpan Rekap Nilai
              </button>
              <button
                type="button"
                onClick={() => exportGradeSheetToDocx(buildCurrentSheet(), settings)}
                className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" /> Word
              </button>
              <button
                type="button"
                onClick={() => exportGradeSheetToPdf(buildCurrentSheet(), settings)}
                className="px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> PDF
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                  <th className="py-2.5 px-3">No</th>
                  <th className="py-2.5 px-3">Nama Siswa</th>
                  <th className="py-2.5 px-2 text-center">F1</th>
                  <th className="py-2.5 px-2 text-center">F2</th>
                  <th className="py-2.5 px-2 text-center">F3</th>
                  <th className="py-2.5 px-2 text-center">Sumatif</th>
                  <th className="py-2.5 px-2 text-center">STS</th>
                  <th className="py-2.5 px-2 text-center">SAS</th>
                  <th className="py-2.5 px-3 text-right">Nilai Akhir</th>
                  <th className="py-2.5 px-3">Keterangan KKTP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scoreRows.map((row, idx) => {
                  const avg = Math.round(
                    (row.formatif1 +
                      row.formatif2 +
                      row.formatif3 +
                      row.sumatifMateri +
                      row.sts +
                      row.sas) /
                      6
                  );
                  const tuntas = avg >= kktpThreshold;
                  return (
                    <tr key={row.studentId} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono-num">{idx + 1}</td>
                      <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                        {row.studentName}
                      </td>
                      {(['formatif1', 'formatif2', 'formatif3', 'sumatifMateri', 'sts', 'sas'] as const).map(
                        (field) => (
                          <td key={field} className="py-2 px-1.5 text-center">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={row[field]}
                              onChange={(e) => updateScoreCell(row.studentId, field, Number(e.target.value))}
                              className="w-14 px-1.5 py-1 text-center border border-slate-300 rounded font-mono-num"
                            />
                          </td>
                        )
                      )}
                      <td className="py-2 px-3 text-right font-mono-num font-bold text-slate-900">
                        {avg}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            tuntas ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {tuntas ? 'Tuntas' : 'Perlu Remedial'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
