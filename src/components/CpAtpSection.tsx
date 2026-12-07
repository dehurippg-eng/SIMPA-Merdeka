import React, { useMemo, useState } from 'react';
import { Download, FileText, RefreshCw } from 'lucide-react';
import { buildCpAtpRecordFromCatalog, GENERAL_SUBJECTS } from '../data/curriculumCatalog';
import { saveCpAtpDoc } from '../lib/firestoreService';
import type { CpAtpRecord, GradeLevel, SchoolSettings, UserAccount } from '../types';
import { apiFetch } from '../utils/api';
import { exportCpAtpToDocx } from '../utils/exportDocx';
import { exportCpAtpToPdf } from '../utils/exportPdf';

interface CpAtpSectionProps {
  user: UserAccount;
  items: CpAtpRecord[];
  settings: SchoolSettings;
  aiConfigured?: boolean;
  onItemsChange: (next: CpAtpRecord[]) => void;
  onNotify: (msg: string) => void;
}

export const CpAtpSection: React.FC<CpAtpSectionProps> = ({
  user,
  items,
  settings,
  aiConfigured = false,
  onItemsChange,
  onNotify,
}) => {
  const [selectedSubject, setSelectedSubject] = useState(GENERAL_SUBJECTS[0].name);
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>('X');
  const [useAi, setUseAi] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const currentItem = useMemo(() => {
    return (
      items.find((x) => x.subject === selectedSubject && x.gradeLevel === selectedGrade) ||
      items[0] ||
      null
    );
  }, [items, selectedSubject, selectedGrade]);

  const handleAutoSync = async () => {
    setSyncing(true);
    try {
      const nextItem =
        useAi && aiConfigured
          ? (
              await apiFetch<{ item: CpAtpRecord }>('/api/ai/cp-atp', {
                method: 'POST',
                body: JSON.stringify({
                  subject: selectedSubject,
                  gradeLevel: selectedGrade,
                  updatedBy: `${user.name} (Auto-Update AI)`,
                }),
              })
            ).item
          : buildCpAtpRecordFromCatalog(
              selectedSubject,
              selectedGrade,
              `${user.name} (Sinkronisasi Katalog BSKAP)`
            );
      const saved = await saveCpAtpDoc(user.id, nextItem, user.role === 'admin');
      const updated = items.some((i) => i.id === saved.id)
        ? items.map((i) => (i.id === saved.id ? saved : i))
        : [saved, ...items];
      onItemsChange(updated);
      onNotify(`CP & ATP ${selectedSubject} Kelas ${selectedGrade} berhasil diperbarui otomatis.`);
    } catch (err: any) {
      onNotify(err?.message || 'Gagal memperbarui CP & ATP.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Capaian Pembelajaran (CP) &amp; Alur Tujuan Pembelajaran (ATP) Terbaru
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Mengacu standar BSKAP Kurikulum Merdeka terkini dengan fitur pembaruan otomatis.
          </p>
          {aiConfigured && (
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 mt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={useAi}
                onChange={(e) => setUseAi(e.target.checked)}
              />
              <span>Gunakan AI Gemini (Opsional — nonaktifkan untuk pembaruan instan Katalog BSKAP)</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncing}
            onClick={handleAutoSync}
            className="px-3.5 py-2 text-xs font-semibold bg-blue-900 text-white rounded-lg hover:bg-blue-800 flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Memperbarui Otomatis...' : 'Perbarui CP & ATP Otomatis'}
          </button>
          {currentItem && (
            <>
              <button
                type="button"
                onClick={() => exportCpAtpToDocx(currentItem, settings)}
                className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                Word
              </button>
              <button
                type="button"
                onClick={() => exportCpAtpToPdf(currentItem, settings)}
                className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                PDF
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white border border-slate-200 rounded-xl p-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Pilih Mata Pelajaran Umum
          </label>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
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
            Pilih Kelas / Fase
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['X', 'XI', 'XII'] as GradeLevel[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGrade(g)}
                className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                  selectedGrade === g
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                Kelas {g} (Fase {g === 'X' ? 'E' : 'F'})
              </button>
            ))}
          </div>
        </div>
      </div>

      {currentItem && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500 mb-2 flex flex-wrap items-center gap-2">
              <span className="font-semibold text-blue-900">{currentItem.bskapVersion}</span>
              <span aria-hidden="true">·</span>
              <span>Diperbarui oleh: {currentItem.updatedBy}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {new Date(currentItem.updatedAt).toLocaleDateString('id-ID')}
              </span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Capaian Pembelajaran Utama</h3>
            <p className="text-sm text-slate-700 leading-relaxed doc-justify">
              {currentItem.cpUtama}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100">
              {currentItem.elemenList.map((el, idx) => (
                <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <p className="text-xs font-bold text-slate-900">{el.namaElemen}</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{el.capaianElemen}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Alur Tujuan Pembelajaran (ATP) — Kelas {currentItem.gradeLevel}
              </h3>
              <span className="text-xs text-slate-600 font-mono-num">
                Total JP: {currentItem.atpItems.reduce((sum, a) => sum + a.jp, 0)} JP
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600 bg-slate-50/60">
                    <th className="py-2.5 px-4">Kode</th>
                    <th className="py-2.5 px-4">Elemen</th>
                    <th className="py-2.5 px-4">Tujuan Pembelajaran</th>
                    <th className="py-2.5 px-4">Materi Pokok</th>
                    <th className="py-2.5 px-4 text-right">JP</th>
                    <th className="py-2.5 px-4">Sem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {currentItem.atpItems.map((row) => (
                    <tr key={row.kode} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono-num font-semibold text-blue-900 whitespace-nowrap align-top">
                        {row.kode}
                      </td>
                      <td className="py-3 px-4 font-medium align-top">{row.elemen}</td>
                      <td className="py-3 px-4 leading-relaxed align-top">{row.tujuanPembelajaran}</td>
                      <td className="py-3 px-4 align-top">{row.materiPokok}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold align-top">
                        {row.jp}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap align-top">{row.semester}</td>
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
