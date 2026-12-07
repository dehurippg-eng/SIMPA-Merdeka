import React, { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Copy,
  Link2,
  RefreshCw,
  Shield,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { GENERAL_SUBJECTS } from '../data/curriculumCatalog';
import {
  activateModulAjarForAllTeachers,
  createTeacherInviteDoc,
  deleteManagedUserDoc,
  isBootstrappedAdminEmail,
  listManagedUsers,
  updateManagedUserDoc,
  type ManagedTeacherEntry,
} from '../lib/firestoreService';
import type { FeaturePermission, UserAccount, UserRole } from '../types';
import { apiFetch } from '../utils/api';

interface AdminUsersSectionProps {
  currentUser: UserAccount;
  onNotify: (msg: string) => void;
}

const PERMISSION_LABELS: { id: FeaturePermission; label: string }[] = [
  { id: 'modul_ajar', label: 'Modul Ajar & 8 Lampiran' },
  { id: 'cp_atp', label: 'CP & ATP Terbaru' },
  { id: 'kktp_kaldik', label: 'KKTP, Kaldik & Minggu Efektif' },
  { id: 'absen_nilai', label: 'Absen & Rekap Nilai Siswa' },
  { id: 'bank_soal', label: 'Kisi-Kisi & Bank Soal' },
];

export const AdminUsersSection: React.FC<AdminUsersSectionProps> = ({
  currentUser,
  onNotify,
}) => {
  const [users, setUsers] = useState<ManagedTeacherEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [appLinkInfo, setAppLinkInfo] = useState<{
    permanentUrl: string;
    shortUrl?: string;
    lastSyncDate: string;
    curriculumStandard: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Create Teacher Invite Form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [nip, setNip] = useState('');
  const [subject, setSubject] = useState(GENERAL_SUBJECTS[0].name);
  const [teacherSchoolName, setTeacherSchoolName] = useState('');
  const [teacherSchoolCity, setTeacherSchoolCity] = useState('');
  const [teacherPrincipalName, setTeacherPrincipalName] = useState('');
  const [teacherPrincipalNip, setTeacherPrincipalNip] = useState('');
  const [role, setRole] = useState<UserRole>('guru');
  const [permissions, setPermissions] = useState<FeaturePermission[]>([
    'modul_ajar',
    'cp_atp',
    'kktp_kaldik',
    'absen_nilai',
    'bank_soal',
  ]);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [managedList, linkRes] = await Promise.all([
        listManagedUsers(),
        apiFetch<{
          permanentUrl: string;
          shortUrl?: string;
          lastSyncDate: string;
          curriculumStandard: string;
        }>('/api/app-link').catch(() => ({
          permanentUrl: window.location.origin.replace('https://ais-dev-', 'https://ais-pre-'),
          shortUrl: '',
          lastSyncDate: new Date().toISOString(),
          curriculumStandard: 'Kurikulum Merdeka BSKAP Terbaru (Cloud Sync)',
        })),
      ]);
      setUsers(managedList);
      setAppLinkInfo(linkRes);
    } catch (err: any) {
      onNotify(err?.message || 'Gagal memuat daftar akun guru.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const copyText = async (text: string, key: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(msg);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      onNotify('Silakan salin tautan secara manual dari kotak teks.');
    }
  };

  const togglePerm = (perm: FeaturePermission) => {
    if (perm === 'modul_ajar') {
      onNotify('Menu Modul Ajar & 8 Lampiran (+ Download PDF & Word) aktif otomatis untuk semua akun guru.');
      return;
    }
    if (role === 'admin') {
      onNotify('Peran Admin Sekolah otomatis memiliki akses penuh seluruh fitur.');
      return;
    }
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const guaranteedPerms: FeaturePermission[] = Array.from(
        new Set<FeaturePermission>(
          role === 'admin'
            ? ['modul_ajar', 'cp_atp', 'kktp_kaldik', 'absen_nilai', 'bank_soal']
            : ['modul_ajar', ...permissions]
        )
      );
      const created = await createTeacherInviteDoc({
        adminUid: currentUser.id,
        name,
        email,
        nip,
        subject,
        schoolName: teacherSchoolName,
        schoolCity: teacherSchoolCity,
        principalName: teacherPrincipalName,
        principalNip: teacherPrincipalNip,
        role,
        permissions: guaranteedPerms,
      });
      setUsers((prev) => [created, ...prev]);
      onNotify(
        `Akun Google ${created.name} (${created.email}) berhasil didaftarkan dengan menu Modul Ajar & 8 Lampiran aktif.`
      );
      setName('');
      setEmail('');
      setNip('');
      setTeacherSchoolName('');
      setTeacherSchoolCity('');
      setTeacherPrincipalName('');
      setTeacherPrincipalNip('');
      setRole('guru');
      setPermissions(['modul_ajar', 'cp_atp', 'kktp_kaldik', 'absen_nilai', 'bank_soal']);
    } catch (err: any) {
      onNotify(err?.message || 'Gagal mendaftarkan akun guru.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (u: ManagedTeacherEntry) => {
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    try {
      const updated = await updateManagedUserDoc(u, { status: nextStatus });
      setUsers((prev) => prev.map((x) => (x.id === u.id ? updated : x)));
      onNotify(
        nextStatus === 'suspended'
          ? `Akun ${u.name} dinonaktifkan.`
          : `Akun ${u.name} diaktifkan kembali.`
      );
    } catch (err: any) {
      onNotify(err?.message || 'Gagal mengubah status akun.');
    }
  };

  const handleToggleUserPermission = async (u: ManagedTeacherEntry, perm: FeaturePermission) => {
    if (perm === 'modul_ajar') {
      onNotify('Fitur Modul Ajar + Download PDF & Word aktif permanen untuk semua akun guru.');
      return;
    }
    const nextPerms = u.permissions.includes(perm)
      ? u.permissions.filter((p) => p !== perm)
      : [...u.permissions, perm];
    try {
      const updated = await updateManagedUserDoc(u, { permissions: nextPerms });
      setUsers((prev) => prev.map((x) => (x.id === u.id ? updated : x)));
      onNotify(`Hak akses ${u.name} diperbarui.`);
    } catch (err: any) {
      onNotify(err?.message || 'Gagal memperbarui hak akses.');
    }
  };

  const handleDeleteUser = async (u: ManagedTeacherEntry) => {
    try {
      await deleteManagedUserDoc(u);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      onNotify(`Akun ${u.name} dihapus permanen dari daftar Cloud.`);
    } catch (err: any) {
      onNotify(err?.message || 'Gagal menghapus akun.');
    }
  };

  const handleBulkActivateModulAjar = async () => {
    try {
      const updatedCount = await activateModulAjarForAllTeachers();
      await loadData();
      onNotify(
        updatedCount > 0
          ? `Menu Modul Ajar & 8 Lampiran (+ Download PDF & Word) berhasil diaktifkan pada ${updatedCount} data akun guru di Cloud.`
          : 'Menu Modul Ajar & 8 Lampiran (+ Download PDF & Word) sudah aktif di seluruh akun guru.'
      );
    } catch (err: any) {
      onNotify(err?.message || 'Gagal mengaktifkan Modul Ajar pada seluruh akun guru.');
    }
  };

  const permanentUrl = (appLinkInfo?.permanentUrl || window.location.origin).replace(
    'https://ais-dev-',
    'https://ais-pre-'
  );
  const shortUrl =
    appLinkInfo?.shortUrl ||
    (permanentUrl === 'https://ais-pre-hjhthjligvxet56hkndmxf-895760181565.asia-northeast1.run.app'
      ? 'https://is.gd/x7sNUj'
      : '');
  const shareUrl = shortUrl || permanentUrl;

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h2 className="text-xl font-bold text-slate-900">
          Manajemen Akun Guru, Hak Akses &amp; Bagikan Link Aplikasi Permanen
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Daftarkan email Google (Gmail / Belajar.id) guru tanpa batas akun. Guru bisa langsung masuk
          menggunakan tombol Google Sign-In dari laptop maupun HP di mana saja.
        </p>
      </div>

      {/* PANEL BAGIKAN LINK APLIKASI PERMANEN + UPDATE OTOMATIS */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-blue-50 text-blue-900 rounded-lg shrink-0">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Link Aplikasi Permanen untuk Semua Guru &amp; Admin (Cloud Sync)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Satu tautan ini terhubung ke database Cloud terpusat. Data akun dan perangkat ajar langsung
                tersinkron di semua perangkat.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 self-start whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sinkronkan Status
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 px-3.5 py-2.5 text-xs font-mono-num font-semibold bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
          />
          <button
            type="button"
            onClick={() =>
              copyText(
                shareUrl,
                'link',
                'Link permanen untuk guru berhasil disalin! Silakan bagikan ke grup guru.'
              )
            }
            className="px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            {copiedKey === 'link' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            Salin Link Permanen
          </button>
          <button
            type="button"
            onClick={() =>
              copyText(
                `Assalamu'alaikum / Salam Sejahtera Bapak/Ibu Guru,\n\nBerikut tautan resmi & permanen Aplikasi Perangkat Ajar Kurikulum Merdeka SMA/SMK (SIMPA Merdeka · Cloud Sync):\n${shareUrl}${shortUrl ? `\n(Tautan utama: ${permanentUrl})` : ''}\n\nCara Masuk:\n1. Buka tautan di atas lewat HP atau Laptop.\n2. Klik "Masuk dengan Akun Google" memakai email yang sudah didaftarkan Admin (atau masuk via tab Email & Password setelah membuat password).\n\nAdmin Sekolah: ${currentUser.name}\nWA Bantuan Admin: 085753674003`,
                'invite_all',
                'Pesan undangan guru lengkap beserta link permanen berhasil disalin!'
              )
            }
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            {copiedKey === 'invite_all' ? (
              <Check className="w-4 h-4" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            Salin Undangan WA Guru
          </button>
        </div>

        {shortUrl && (
          <p className="text-[11px] text-slate-500 font-mono-num break-all">
            Tautan lengkap Cloud: {permanentUrl}
          </p>
        )}

        {appLinkInfo && (
          <div className="text-xs text-slate-500 space-y-1">
            <p>
              Standar Aktif:{' '}
              <span className="font-medium text-slate-700">{appLinkInfo.curriculumStandard}</span> ·
              Pembaruan Terakhir:{' '}
              <span className="font-mono-num">
                {new Date(appLinkInfo.lastSyncDate).toLocaleString('id-ID')}
              </span>
            </p>
            <p className="text-[11px] text-slate-500">
              Catatan akses: Pastikan pengaturan <strong>Share</strong> di AI Studio aktif untuk pengguna yang memiliki tautan agar guru dapat langsung membuka link di atas tanpa perlu login AI Studio.
            </p>
          </div>
        )}
      </div>

      {/* FORM DAFTARKAN EMAIL GOOGLE GURU BARU */}
      <form
        onSubmit={handleCreateTeacher}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <UserPlus className="w-4 h-4 text-blue-900" />
          <h3 className="text-sm font-bold text-slate-900">
            Daftarkan Email Google Guru / Admin Pendamping (Tanpa Batas Akun)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap &amp; Gelar
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Siti Aminah, S.Pd."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Google (Gmail / Belajar.id)
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@gmail.com"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">NIP (Opsional)</label>
            <input
              type="text"
              value={nip}
              onChange={(e) => setNip(e.target.value)}
              placeholder="1989..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Peran Akun</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="guru">Guru Mapel</option>
              <option value="admin">Admin Sekolah</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sekolah Guru (Opsional)
            </label>
            <input
              type="text"
              value={teacherSchoolName}
              onChange={(e) => setTeacherSchoolName(e.target.value)}
              placeholder="Contoh: SMAN 1 Kubu Raya"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kota / Kab Sekolah (Opsional)
            </label>
            <input
              type="text"
              value={teacherSchoolCity}
              onChange={(e) => setTeacherSchoolCity(e.target.value)}
              placeholder="Contoh: Sungai Ambawang"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kepala Sekolah Guru (Opsional)
            </label>
            <input
              type="text"
              value={teacherPrincipalName}
              onChange={(e) => setTeacherPrincipalName(e.target.value)}
              placeholder="Nama & gelar Kepsek"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              NIP Kepala Sekolah (Opsional)
            </label>
            <input
              type="text"
              value={teacherPrincipalNip}
              onChange={(e) => setTeacherPrincipalNip(e.target.value)}
              placeholder="NIP Kepsek"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono-num"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mata Pelajaran Utama
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {GENERAL_SUBJECTS.map((s) => (
                <option key={s.shortCode} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Hak Akses Fitur Guru
            </label>
            <div className="flex flex-wrap gap-2">
              {PERMISSION_LABELS.map((p) => {
                const isModul = p.id === 'modul_ajar';
                const isChecked = role === 'admin' || isModul || permissions.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="checkbox"
                    aria-checked={isChecked}
                    onClick={() => togglePerm(p.id)}
                    className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition-colors text-left ${
                      isModul
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold hover:bg-emerald-100/80'
                        : isChecked
                          ? 'bg-blue-50 border-blue-300 text-blue-950 font-medium hover:bg-blue-100/80'
                          : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                        isModul
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : isChecked
                            ? 'bg-blue-900 border-blue-900 text-white'
                            : 'bg-white border-slate-300 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                    <span>
                      {p.label}
                      {isModul ? ' (Aktif Wajib)' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-emerald-800 mt-1.5 font-medium">
              Menu Modul Ajar &amp; 8 Lampiran (+ PDF &amp; Word) serta hak Ubah Email &amp; Password Mandiri otomatis aktif pada setiap akun guru yang dibuat maupun saat terjadi perubahan akun.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 disabled:opacity-60"
          >
            <UserPlus className="w-3.5 h-3.5" />
            {submitting ? 'Menyimpan ke Cloud...' : 'Daftarkan Akun Google Permanen'}
          </button>
        </div>
      </form>

      {/* TABEL DAFTAR AKUN ADMIN & GURU */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            Daftar Akun Terdaftar di Cloud ({users.length} Akun)
          </h3>
          <button
            type="button"
            onClick={handleBulkActivateModulAjar}
            className="px-3 py-1.5 text-xs font-semibold bg-blue-900 hover:bg-blue-800 text-white rounded-lg flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            Aktifkan Modul Ajar &amp; 8 Lampiran Semua Guru
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-semibold text-slate-600 bg-slate-50/50">
                <th className="py-2.5 px-4">Nama &amp; Email Google</th>
                <th className="py-2.5 px-4">Peran &amp; Mapel</th>
                <th className="py-2.5 px-4">Hak Akses Fitur</th>
                <th className="py-2.5 px-4">Status &amp; Aktivasi</th>
                <th className="py-2.5 px-4 text-right">Tindakan Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    Memuat data akun dari Cloud...
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isPrimaryAdmin = isBootstrappedAdminEmail(u.email);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 align-top">
                        <p className="font-bold text-slate-900">{u.name}</p>
                        <p className="text-slate-500 font-mono-num">{u.email}</p>
                        {u.nip && <p className="font-mono-num text-slate-400">NIP. {u.nip}</p>}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <p className="font-semibold text-blue-900">
                          {u.role === 'admin' ? 'Admin + Guru' : 'Guru Mapel'}
                        </p>
                        <p className="text-slate-600">{u.subject}</p>
                        {u.schoolName && (
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {u.schoolName}
                            {u.schoolCity ? ` (${u.schoolCity})` : ''}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top">
                        {u.role === 'admin' ? (
                          <span className="text-slate-600 inline-flex items-center gap-1">
                            <Shield className="w-3.5 h-3.5 text-blue-900" /> Akses Penuh Permanen
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {PERMISSION_LABELS.map((p) => {
                              const isModulLocked = p.id === 'modul_ajar';
                              const active = isModulLocked || u.permissions.includes(p.id);
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => handleToggleUserPermission(u, p.id)}
                                  title={
                                    isModulLocked
                                      ? 'Modul Ajar + Download PDF & Word aktif permanen untuk semua guru'
                                      : undefined
                                  }
                                  className={`px-2 py-0.5 rounded text-[11px] border inline-flex items-center gap-1 transition-colors ${
                                    isModulLocked
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                                      : active
                                        ? 'bg-blue-50 border-blue-200 text-blue-900 font-medium'
                                        : 'bg-slate-50 border-slate-200 text-slate-400 line-through'
                                  }`}
                                >
                                  {active && (
                                    <Check
                                      className={`w-3 h-3 shrink-0 ${
                                        isModulLocked ? 'text-emerald-700' : 'text-blue-800'
                                      }`}
                                    />
                                  )}
                                  {isModulLocked ? 'Modul Ajar & 8 Lampiran (Aktif)' : p.label.split(' ')[0]}
                                </button>
                              );
                            })}
                            <span className="px-2 py-0.5 rounded text-[11px] border bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold inline-flex items-center gap-1">
                              <Check className="w-3 h-3 shrink-0 text-emerald-700" />
                              Ubah Email &amp; Password (Aktif)
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <p
                          className={`font-semibold ${
                            u.status === 'active' ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {u.status === 'active' ? 'Aktif' : 'Dinonaktifkan'}
                        </p>
                        <p className="text-slate-500 mt-0.5">
                          {u.claimed ? 'Sudah login Google' : 'Menunggu login pertama'}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right align-top">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            title="Salin Link & Info Login Guru"
                            onClick={() =>
                              copyText(
                                `Link Aplikasi SIMPA Merdeka: ${shareUrl}\nNama: ${u.name}\nEmail Google Terdaftar: ${u.email}\n(Silakan klik "Masuk dengan Akun Google" memakai email di atas)`,
                                u.id,
                                `Undangan login untuk ${u.name} disalin!`
                              )
                            }
                            className="p-1.5 text-slate-600 hover:text-blue-900 hover:bg-slate-100 rounded"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          {!isPrimaryAdmin && (
                            <>
                              <button
                                type="button"
                                title={
                                  u.status === 'active' ? 'Nonaktifkan Akun' : 'Aktifkan Akun'
                                }
                                onClick={() => handleToggleStatus(u)}
                                className="p-1.5 text-slate-600 hover:text-orange-700 hover:bg-orange-50 rounded"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Hapus Akun Guru"
                                onClick={() => handleDeleteUser(u)}
                                className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
