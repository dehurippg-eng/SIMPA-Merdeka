import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User as FirebaseUser } from 'firebase/auth';
import {
  BookOpen,
  CalendarDays,
  Check,
  ClipboardCheck,
  Compass,
  Copy,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  Link2,
  LogOut,
  Mail,
  Menu,
  Save,
  ShieldCheck,
  UserCog,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { AbsenNilaiSection } from './components/AbsenNilaiSection';
import { AdminUsersSection } from './components/AdminUsersSection';
import { AutomationHubSection } from './components/AutomationHubSection';
import { BankSoalSection } from './components/BankSoalSection';
import { CpAtpSection } from './components/CpAtpSection';
import { KktpKaldikSection } from './components/KktpKaldikSection';
import { LoginView } from './components/LoginView';
import { ModulAjarSection } from './components/ModulAjarSection';
import { ACADEMIC_YEARS, GENERAL_SUBJECTS } from './data/curriculumCatalog';
import { auth } from './lib/firebase';
import {
  buildStaticExampleModules,
  DEFAULT_SCHOOL_SETTINGS,
  fetchWorkspaceData,
  getOwnPasswordStatus,
  isBootstrappedAdminEmail,
  resolveOrCreateUserProfile,
  saveOwnSchoolIdentityDoc,
  saveSchoolSettingsDoc,
  updateOwnEmailDoc,
  updateOwnPasswordAuth,
  updateOwnProfileDoc,
} from './lib/firestoreService';
import type {
  AttendanceSession,
  CpAtpRecord,
  ExamPackageRecord,
  FeaturePermission,
  GradeSheetRecord,
  KaldikEvent,
  KktpRecord,
  ModulAjarRecord,
  SchoolSettings,
  SemesterType,
  StudentRecord,
  UserAccount,
} from './types';
import { apiFetch } from './utils/api';
import adminYahyaPhoto from './assets/images/admin_yahya_profile.jpg';

const SCHOOL_BACKDROP_URL =
  '/assets/aistudio/WhatsApp_Image_2026-11-24_at_11.34.48_457c8768.jpeg';

type NavKey =
  | 'dashboard'
  | 'automation'
  | 'modul_ajar'
  | 'cp_atp'
  | 'kktp_kaldik'
  | 'absen_nilai'
  | 'bank_soal'
  | 'admin_users';

export default function App() {
  const [bootLoading, setBootLoading] = useState(true);
  const [authenticating, setAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unregisteredEmail, setUnregisteredEmail] = useState<string | null>(null);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  const [user, setUser] = useState<UserAccount | null>(null);
  const [adminMode, setAdminMode] = useState<'admin' | 'guru'>('admin');
  const [activeNav, setActiveNav] = useState<NavKey>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Centralized Cloud Data
  const [settings, setSettings] = useState<SchoolSettings>({ ...DEFAULT_SCHOOL_SETTINGS });
  const [modules, setModules] = useState<ModulAjarRecord[]>([]);
  const [cpAtpItems, setCpAtpItems] = useState<CpAtpRecord[]>([]);
  const [kktpList, setKktpList] = useState<KktpRecord[]>([]);
  const [kaldikEvents, setKaldikEvents] = useState<KaldikEvent[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [attendanceSessions, setAttendanceSessions] = useState<AttendanceSession[]>([]);
  const [gradeSheets, setGradeSheets] = useState<GradeSheetRecord[]>([]);
  const [exams, setExams] = useState<ExamPackageRecord[]>([]);
  const [permanentUrl, setPermanentUrl] = useState('');
  const [shortUrl, setShortUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);

  // Edit Own Profile, Email & Password Modal
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileTab, setProfileTab] = useState<'profile' | 'security'>('profile');
  const [profileName, setProfileName] = useState('');
  const [profileNip, setProfileNip] = useState('');
  const [profileSubject, setProfileSubject] = useState(GENERAL_SUBJECTS[0].name);
  const [profileSchoolName, setProfileSchoolName] = useState('');
  const [profileSchoolCity, setProfileSchoolCity] = useState('');
  const [profilePrincipalName, setProfilePrincipalName] = useState('');
  const [profilePrincipalNip, setProfilePrincipalNip] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  const [newEmailInput, setNewEmailInput] = useState('');
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);

  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [hasPasswordProvider, setHasPasswordProvider] = useState(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  }, []);

  const loadWorkspaceData = useCallback(
    async (loggedUser: UserAccount) => {
      setDataLoading(true);
      try {
        const [workspace, linkRes, aiStatusRes] = await Promise.all([
          fetchWorkspaceData(loggedUser),
          apiFetch<{ permanentUrl: string; shortUrl?: string }>('/api/app-link').catch(() => ({
            permanentUrl: window.location.origin.startsWith('https://ais-dev-')
              ? window.location.origin.replace('https://ais-dev-', 'https://ais-pre-')
              : window.location.origin,
            shortUrl: '',
          })),
          apiFetch<{ aiConfigured: boolean }>('/api/ai/status').catch(() => ({
            aiConfigured: false,
          })),
        ]);
        setSettings(workspace.settings);
        setModules(workspace.modules);
        setCpAtpItems(workspace.cpAtpItems);
        setKktpList(workspace.kktpList);
        setKaldikEvents(workspace.kaldikEvents);
        setStudents(workspace.students);
        setAttendanceSessions(workspace.attendanceSessions);
        setGradeSheets(workspace.gradeSheets);
        setExams(workspace.exams);
        const normalizedUrl = (linkRes.permanentUrl || window.location.origin).replace(
          'https://ais-dev-',
          'https://ais-pre-'
        );
        const resolvedShort =
          linkRes.shortUrl ||
          (normalizedUrl ===
          'https://ais-pre-hjhthjligvxet56hkndmxf-895760181565.asia-northeast1.run.app'
            ? 'https://is.gd/x7sNUj'
            : '');
        setPermanentUrl(normalizedUrl);
        setShortUrl(resolvedShort);
        setAiConfigured(Boolean(aiStatusRes?.aiConfigured));
      } catch (err: any) {
        notify(err?.message || 'Sebagian data cloud gagal dimuat.');
      } finally {
        setDataLoading(false);
      }
    },
    [notify]
  );

  const authenticateFirebaseUser = useCallback(
    async (fbUser: FirebaseUser) => {
      setAuthenticating(true);
      setAuthError(null);
      setUnregisteredEmail(null);
      setSignedInEmail(fbUser.email || null);

      try {
        const profile = await resolveOrCreateUserProfile(fbUser);
        setUser(profile);
        setAdminMode(profile.role === 'admin' ? 'admin' : 'guru');
        setActiveNav('dashboard');
        await loadWorkspaceData(profile);
      } catch (err: any) {
        const msg = String(err?.message || 'Gagal memverifikasi akun.');
        if (msg.startsWith('UNREGISTERED:')) {
          setUnregisteredEmail(msg.slice('UNREGISTERED:'.length));
        } else {
          setAuthError(msg);
        }
        setUser(null);
      } finally {
        setAuthenticating(false);
        setBootLoading(false);
      }
    },
    [loadWorkspaceData]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setSignedInEmail(null);
        setUnregisteredEmail(null);
        setBootLoading(false);
        setAuthenticating(false);
        return;
      }
      void authenticateFirebaseUser(fbUser);
    });
    return () => unsub();
  }, [authenticateFirebaseUser]);

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setModules([]);
    setCpAtpItems([]);
    setKktpList([]);
    setKaldikEvents([]);
    setStudents([]);
    setAttendanceSessions([]);
    setGradeSheets([]);
    setExams([]);
    setAuthError(null);
    setUnregisteredEmail(null);
  };

  const syncSchoolIdentityInState = useCallback(
    (nextSettings: SchoolSettings, ownerNameOverride?: string, ownerNipOverride?: string) => {
      setSettings(nextSettings);
      const effectiveName = ownerNameOverride ?? user?.name ?? 'Guru Penyusun';
      const effectiveNip = ownerNipOverride ?? user?.nip ?? '';
      setUser((prev) =>
        prev
          ? {
              ...prev,
              name: effectiveName,
              nip: effectiveNip,
              schoolName: nextSettings.schoolName,
              schoolAddress: nextSettings.schoolAddress,
              schoolCity: nextSettings.schoolCity,
              principalName: nextSettings.principalName,
              principalNip: nextSettings.principalNip,
            }
          : prev
      );
      setModules((prev) => {
        const customMods = prev.filter((m) => !m.isExample);
        const refreshedExamples = buildStaticExampleModules(
          effectiveName,
          effectiveNip,
          nextSettings
        );
        return [...customMods, ...refreshedExamples];
      });
    },
    [user?.name, user?.nip]
  );

  const persistSchoolIdentityPatch = useCallback(
    async (patch: Partial<SchoolSettings>) => {
      if (!user) return;
      const merged: SchoolSettings = {
        ...settings,
        ...patch,
        schoolName:
          (patch.schoolName ?? settings.schoolName).trim() || DEFAULT_SCHOOL_SETTINGS.schoolName,
        schoolCity:
          (patch.schoolCity ?? settings.schoolCity).trim() || DEFAULT_SCHOOL_SETTINGS.schoolCity,
        principalName:
          (patch.principalName ?? settings.principalName).trim() ||
          DEFAULT_SCHOOL_SETTINGS.principalName,
        principalNip: (patch.principalNip ?? settings.principalNip).trim(),
        lastSyncDate: new Date().toISOString(),
      };

      await saveOwnSchoolIdentityDoc(user.id, {
        schoolName: merged.schoolName,
        schoolAddress: merged.schoolAddress,
        schoolCity: merged.schoolCity,
        principalName: merged.principalName,
        principalNip: merged.principalNip,
      });

      let finalSettings = merged;
      if (user.role === 'admin') {
        finalSettings = await saveSchoolSettingsDoc(user.id, merged);
      }

      syncSchoolIdentityInState(finalSettings);
    },
    [settings, syncSchoolIdentityInState, user]
  );

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await persistSchoolIdentityPatch(settings);
      notify(
        user.role === 'admin'
          ? 'Identitas sekolah utama, Kepala Sekolah, dan Tahun Pelajaran berhasil disimpan di Cloud.'
          : 'Identitas sekolah & Kepala Sekolah Anda berhasil disimpan khusus untuk akun Anda dan otomatis dipakai di Modul Ajar, Word, dan PDF.'
      );
    } catch (err: any) {
      notify(err?.message || 'Gagal menyimpan pengaturan.');
    }
  };

  const handleCopyPermanentLink = async () => {
    const link = shortUrl || permanentUrl || window.location.origin;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      notify('Link permanen untuk guru berhasil disalin!');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      notify('Salin tautan dari kotak link.');
    }
  };

  const openProfileModal = (initialTab: 'profile' | 'security' = 'profile') => {
    if (!user) return;
    setProfileTab(initialTab);
    setProfileName(user.name);
    setProfileNip(user.nip);
    setProfileSubject(user.subject || GENERAL_SUBJECTS[0].name);
    setProfileSchoolName(user.schoolName || settings.schoolName);
    setProfileSchoolCity(user.schoolCity || settings.schoolCity);
    setProfilePrincipalName(user.principalName || settings.principalName);
    setProfilePrincipalNip(user.principalNip ?? settings.principalNip);
    setNewEmailInput('');
    setEmailError(null);
    setEmailSuccess(null);
    setCurrentPasswordInput('');
    setNewPasswordInput('');
    setConfirmPasswordInput('');
    setPasswordError(null);
    setPasswordSuccess(null);
    setHasPasswordProvider(
      Boolean(auth.currentUser?.providerData?.some((p) => p.providerId === 'password'))
    );
    setShowProfileModal(true);
    void getOwnPasswordStatus().then((active) => setHasPasswordProvider(active));
  };

  const handleSaveOwnProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileSaving(true);
    try {
      const cleanName = profileName.trim() || user.name;
      const cleanNip = profileNip.trim();
      const cleanSubject = profileSubject.trim() || user.subject;
      const cleanSchoolName = profileSchoolName.trim() || settings.schoolName;
      const cleanSchoolCity = profileSchoolCity.trim() || settings.schoolCity;
      const cleanPrincipalName = profilePrincipalName.trim() || settings.principalName;
      const cleanPrincipalNip = profilePrincipalNip.trim();

      await updateOwnProfileDoc(user.id, {
        name: cleanName,
        nip: cleanNip,
        subject: cleanSubject,
        schoolName: cleanSchoolName,
        schoolCity: cleanSchoolCity,
        principalName: cleanPrincipalName,
        principalNip: cleanPrincipalNip,
      });

      const nextSettings: SchoolSettings = {
        ...settings,
        schoolName: cleanSchoolName,
        schoolCity: cleanSchoolCity,
        principalName: cleanPrincipalName,
        principalNip: cleanPrincipalNip,
        lastSyncDate: new Date().toISOString(),
      };
      if (user.role === 'admin') {
        await saveSchoolSettingsDoc(user.id, nextSettings);
      }

      setUser((prev) =>
        prev
          ? {
              ...prev,
              name: cleanName,
              nip: cleanNip,
              subject: cleanSubject,
              schoolName: cleanSchoolName,
              schoolCity: cleanSchoolCity,
              principalName: cleanPrincipalName,
              principalNip: cleanPrincipalNip,
            }
          : prev
      );
      syncSchoolIdentityInState(nextSettings, cleanName, cleanNip);
      setShowProfileModal(false);
      notify('Profil penyusun & identitas sekolah akun Anda berhasil diperbarui.');
    } catch (err: any) {
      notify(err?.message || 'Gagal memperbarui profil.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSaveOwnEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setEmailError(null);
    setEmailSuccess(null);
    setEmailSaving(true);
    try {
      const res = await updateOwnEmailDoc({
        uid: user.id,
        currentUser: user,
        newEmail: newEmailInput,
      });
      setUser((prev) => (prev ? { ...prev, email: res.email } : prev));
      setNewEmailInput('');
      const msg = res.authVerificationSent
        ? `Email akun diperbarui ke ${res.email}. Tautan verifikasi juga dikirim ke inbox email baru Anda.`
        : `Email akun berhasil diperbarui ke ${res.email} di Cloud. Saat login berikutnya, silakan masuk memakai email Google baru tersebut.`;
      setEmailSuccess(msg);
      notify(msg);
    } catch (err: any) {
      setEmailError(err?.message || 'Gagal memperbarui email akun.');
    } finally {
      setEmailSaving(false);
    }
  };

  const handleSaveOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPasswordInput.length < 6) {
      setPasswordError('Password baru minimal harus 6 karakter.');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordError('Konfirmasi password baru tidak sama.');
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await updateOwnPasswordAuth({
        currentPassword: currentPasswordInput || undefined,
        newPassword: newPasswordInput,
      });
      setHasPasswordProvider(true);
      setCurrentPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      const msg =
        res.mode === 'linked'
          ? 'Password akun berhasil dibuat dan ditautkan! Kini Anda juga bisa login memakai Email & Password.'
          : 'Password akun Anda berhasil diperbarui!';
      setPasswordSuccess(msg);
      notify(msg);
    } catch (err: any) {
      setPasswordError(String(err?.message || 'Gagal memperbarui password.'));
    } finally {
      setPasswordSaving(false);
    }
  };

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/50 to-stone-100 flex items-center justify-center text-sm text-slate-700">
        Memuat Portal Perangkat Ajar Kurikulum Merdeka...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        authError={authError}
        unregisteredEmail={unregisteredEmail}
        signedInEmail={signedInEmail}
        authenticating={authenticating}
        onClearError={() => {
          setAuthError(null);
          setUnregisteredEmail(null);
        }}
        onRetryProfile={() => {
          if (auth.currentUser) {
            void authenticateFirebaseUser(auth.currentUser);
          }
        }}
      />
    );
  }

  const canAccess = (perm: FeaturePermission) =>
    user.role === 'admin' || perm === 'modul_ajar' || user.permissions.includes(perm);

  const navItems: { id: NavKey; label: string; icon: React.ReactNode; visible: boolean }[] = [
    {
      id: 'dashboard',
      label: 'Ringkasan & Sekolah',
      icon: <LayoutDashboard className="w-4 h-4" />,
      visible: true,
    },
    {
      id: 'automation',
      label: 'Menu Pilihan Otomasi',
      icon: <Wand2 className="w-4 h-4" />,
      visible: true,
    },
    {
      id: 'modul_ajar',
      label: 'Modul Ajar & 8 Lampiran',
      icon: <BookOpen className="w-4 h-4" />,
      visible: true,
    },
    {
      id: 'cp_atp',
      label: 'CP & ATP Terbaru',
      icon: <Compass className="w-4 h-4" />,
      visible: canAccess('cp_atp'),
    },
    {
      id: 'kktp_kaldik',
      label: 'KKTP, Kaldik & Minggu',
      icon: <CalendarDays className="w-4 h-4" />,
      visible: canAccess('kktp_kaldik'),
    },
    {
      id: 'absen_nilai',
      label: 'Absen & Rekap Nilai',
      icon: <FileSpreadsheet className="w-4 h-4" />,
      visible: canAccess('absen_nilai'),
    },
    {
      id: 'bank_soal',
      label: 'Kisi-Kisi & Bank Soal',
      icon: <ClipboardCheck className="w-4 h-4" />,
      visible: canAccess('bank_soal'),
    },
    {
      id: 'admin_users',
      label: 'Akun Guru & Bagikan Link',
      icon: <Users className="w-4 h-4" />,
      visible: user.role === 'admin' && adminMode === 'admin',
    },
  ];

  const activeNavTitle =
    navItems.find((n) => n.id === activeNav)?.label || 'Ringkasan & Sekolah';

  return (
    <div className="min-h-screen relative bg-gradient-to-br from-slate-100 via-blue-50/40 to-stone-100 flex flex-col">
      {/* Lapisan Background Ruang Kerja Sekolah (Tidak ikut tercetak saat Print A4) */}
      <div
        aria-hidden="true"
        className="no-print fixed inset-0 pointer-events-none z-0 overflow-hidden"
      >
        <img
          src={SCHOOL_BACKDROP_URL}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-100/75 via-white/55 to-blue-50/70" />
      </div>

      {/* Top Bar Contract (3 Zona Bersih, 1 Baris) */}
      <header className="no-print sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg"
            aria-label="Menu Navigasi"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            SIMPA Merdeka
          </span>
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 truncate">
          <span className="truncate">{settings.schoolName}</span>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-slate-900 whitespace-nowrap">{activeNavTitle}</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {user.role === 'admin' && (
            <div className="hidden sm:flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setAdminMode('admin')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  adminMode === 'admin' ? 'bg-white text-blue-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Mode Admin
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminMode('guru');
                  if (activeNav === 'admin_users') setActiveNav('modul_ajar');
                }}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  adminMode === 'guru' ? 'bg-white text-blue-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Mode Guru
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 max-w-md bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Modal Edit Profil, Email & Password Akun */}
      {showProfileModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Profil, Email &amp; Keamanan Akun
              </h3>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg border border-slate-200 gap-1">
              <button
                type="button"
                onClick={() => setProfileTab('profile')}
                className={`py-1.5 px-3 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors ${
                  profileTab === 'profile'
                    ? 'bg-white text-blue-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCog className="w-3.5 h-3.5" />
                Profil Penyusun
              </button>
              <button
                type="button"
                onClick={() => setProfileTab('security')}
                className={`py-1.5 px-3 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 transition-colors ${
                  profileTab === 'security'
                    ? 'bg-white text-blue-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                Ubah Email &amp; Password
              </button>
            </div>

            {profileTab === 'profile' ? (
              <form onSubmit={handleSaveOwnProfile} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Email Terdaftar
                    </label>
                    <button
                      type="button"
                      onClick={() => setProfileTab('security')}
                      className="text-[11px] font-semibold text-blue-900 hover:underline"
                    >
                      Ubah Email / Password →
                    </button>
                  </div>
                  <input
                    type="text"
                    readOnly
                    value={user.email}
                    className="w-full px-3 py-2 text-xs bg-slate-50 text-slate-600 border border-slate-200 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Lengkap &amp; Gelar
                  </label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NIP (Opsional)
                  </label>
                  <input
                    type="text"
                    value={profileNip}
                    onChange={(e) => setProfileNip(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mata Pelajaran Utama
                  </label>
                  <select
                    value={profileSubject}
                    onChange={(e) => setProfileSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {GENERAL_SUBJECTS.map((s) => (
                      <option key={s.shortCode} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="pt-2 border-t border-slate-200 space-y-3">
                  <p className="text-[11px] font-bold text-blue-900">
                    Identitas Sekolah Saya (Khusus Akun Ini)
                  </p>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Sekolah Asal
                    </label>
                    <input
                      type="text"
                      required
                      value={profileSchoolName}
                      onChange={(e) => setProfileSchoolName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Kota / Kabupaten
                      </label>
                      <input
                        type="text"
                        required
                        value={profileSchoolCity}
                        onChange={(e) => setProfileSchoolCity(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Nama Kepala Sekolah
                      </label>
                      <input
                        type="text"
                        required
                        value={profilePrincipalName}
                        onChange={(e) => setProfilePrincipalName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      NIP Kepala Sekolah (Opsional)
                    </label>
                    <input
                      type="text"
                      value={profilePrincipalNip}
                      onChange={(e) => setProfilePrincipalNip(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-num"
                    />
                  </div>
                </div>
                {user.role === 'admin' && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3">
                    <img
                      src={adminYahyaPhoto}
                      alt={settings.adminDisplayName || 'Yahya, S.Pd.I'}
                      className="w-10 h-12 rounded-lg object-cover object-top border border-slate-300 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {settings.adminDisplayName || 'Yahya, S.Pd.I'}
                      </p>
                      <p className="text-[11px] font-semibold text-blue-900 truncate">
                        GURU SMAN 2 Kuala Mandor B
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-800 font-mono-num truncate">
                        No. WA: 085753674003
                      </p>
                    </div>
                  </div>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowProfileModal(false)}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-60"
                  >
                    {profileSaving ? 'Menyimpan...' : 'Simpan Profil'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-emerald-950">
                      Hak Ubah Email &amp; Password Mandiri Aktif
                    </p>
                    <p className="text-[11px] text-emerald-800 mt-0.5">
                      Setiap perubahan email atau password langsung mengaktifkan akun Anda secara otomatis di Cloud.
                    </p>
                  </div>
                  <span className="px-2 py-1 rounded-md bg-emerald-600 text-white text-[10px] font-bold whitespace-nowrap">
                    Aktif Otomatis
                  </span>
                </div>

                {/* Bagian 1: Ubah Email Login Akun */}
                <form
                  onSubmit={handleSaveOwnEmail}
                  className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-blue-900" />
                    <h4 className="text-xs font-bold text-slate-900">Ubah Email Login Akun</h4>
                  </div>

                  <div>
                    <p className="text-[11px] text-slate-500">Email Aktif Saat Ini:</p>
                    <p className="text-xs font-semibold text-slate-800 font-mono-num">
                      {user.email}
                    </p>
                  </div>

                  {isBootstrappedAdminEmail(user.email) ? (
                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5 leading-relaxed">
                      Anda sedang masuk sebagai Admin Utama (email pemulihan utama dilindungi sistem agar akses admin sekolah tidak terkunci). Untuk <strong>seluruh akun Guru Mapel</strong>, kolom Ubah Email di sini terbuka penuh dan langsung aktif otomatis saat disimpan.
                    </p>
                  ) : (
                    <>
                      {emailError && (
                        <div className="p-2.5 text-[11px] bg-red-50 border border-red-200 text-red-700 rounded-lg">
                          {emailError}
                        </div>
                      )}
                      {emailSuccess && (
                        <div className="p-2.5 text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg">
                          {emailSuccess}
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Email Baru (Gmail / Belajar.id)
                        </label>
                        <input
                          type="email"
                          required
                          value={newEmailInput}
                          onChange={(e) => setNewEmailInput(e.target.value)}
                          placeholder="emailbaru@gmail.com"
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                        <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                          Mengganti email otomatis memindahkan izin login akun Anda ke email baru di Cloud dengan peran dan hak akses tetap sama.
                        </p>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={emailSaving}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg disabled:opacity-60"
                        >
                          {emailSaving ? 'Memindahkan Email...' : 'Simpan Email Baru'}
                        </button>
                      </div>
                    </>
                  )}
                </form>

                {/* Bagian 2: Atur / Ubah Password Akun */}
                <form
                  onSubmit={handleSaveOwnPassword}
                  className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-blue-900" />
                      <h4 className="text-xs font-bold text-slate-900">
                        {hasPasswordProvider ? 'Ubah Password Login' : 'Buat / Atur Password Login'}
                      </h4>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-900 border border-blue-200">
                      {hasPasswordProvider ? 'Password Aktif' : 'Google Terhubung'}
                    </span>
                  </div>

                  {passwordError && (
                    <div className="p-2.5 text-[11px] bg-red-50 border border-red-200 text-red-700 rounded-lg leading-relaxed">
                      {passwordError}
                    </div>
                  )}
                  {passwordSuccess && (
                    <div className="p-2.5 text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg leading-relaxed">
                      {passwordSuccess}
                    </div>
                  )}

                  {hasPasswordProvider && (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Password Saat Ini
                      </label>
                      <div className="relative">
                        <input
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={currentPasswordInput}
                          onChange={(e) => setCurrentPasswordInput(e.target.value)}
                          placeholder="Masukkan password lama..."
                          className="w-full px-3 pr-9 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword((v) => !v)}
                          aria-label={showCurrentPassword ? 'Sembunyikan' : 'Lihat'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        >
                          {showCurrentPassword ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Password Baru (Minimal 6 Karakter)
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newPasswordInput}
                        onChange={(e) => setNewPasswordInput(e.target.value)}
                        placeholder="Minimal 6 karakter..."
                        className="w-full px-3 pr-9 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((v) => !v)}
                        aria-label={showNewPassword ? 'Sembunyikan' : 'Lihat'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Konfirmasi Password Baru
                    </label>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Ketik ulang password baru..."
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setShowProfileModal(false)}
                      className="px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg bg-white"
                    >
                      Tutup
                    </button>
                    <button
                      type="submit"
                      disabled={passwordSaving}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-60"
                    >
                      {passwordSaving ? 'Menyimpan Password...' : 'Simpan Password'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="relative z-10 flex-1 flex">
        {/* Sidebar Desktop & Drawer Mobile */}
        <aside
          className={`no-print fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white/90 backdrop-blur-md border-r border-slate-200/80 flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0 top-14' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="p-4 space-y-1">
            {navItems
              .filter((n) => n.visible)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveNav(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors text-left whitespace-nowrap ${
                    activeNav === item.id
                      ? 'bg-blue-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
          </div>

          <div className="p-4 border-t border-slate-200 space-y-3">
            {/* Kartu Profil Admin Sekolah Permanen (Tampil di Admin & Seluruh Akun Guru) */}
            <div className="p-2.5 bg-slate-50/90 border border-slate-200 rounded-xl flex items-center gap-2.5">
              <img
                src={adminYahyaPhoto}
                alt={`Foto Profil Admin ${settings.adminDisplayName || 'Yahya, S.Pd.I'}`}
                className="w-11 h-14 rounded-lg object-cover object-top border border-slate-300 shadow-xs shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold text-blue-900">Admin Portal Sekolah</p>
                <p className="text-xs font-bold text-slate-900 truncate">
                  {settings.adminDisplayName || 'Yahya, S.Pd.I'}
                </p>
                <p className="text-[11px] font-medium text-slate-700 truncate">
                  GURU SMAN 2 Kuala Mandor B
                </p>
                <p className="text-[11px] font-semibold text-emerald-800 font-mono-num truncate">
                  No. WA: 085753674003
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
              <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {user.role === 'admin'
                  ? adminMode === 'admin'
                    ? 'Admin Utama · Akses Penuh'
                    : 'Mode Guru · Semua Mapel'
                  : `Guru · ${user.subject}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openProfileModal('profile')}
              className="w-full py-1.5 px-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center justify-center gap-1.5"
            >
              <UserCog className="w-3.5 h-3.5" />
              Profil, Email &amp; Password
            </button>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {dataLoading && modules.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              Menyinkronkan data perangkat ajar dari Cloud...
            </div>
          ) : (
            <>
              {activeNav === 'dashboard' && (
                <div className="space-y-6">
                  {/* Kartu Identitas Admin Utama & Akses Akun Guru */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="lg:col-span-2 bg-white/95 border border-slate-200 rounded-xl p-4 sm:p-5 flex items-center gap-4">
                      <img
                        src={adminYahyaPhoto}
                        alt={`Foto Profil Admin ${settings.adminDisplayName || 'Yahya, S.Pd.I'}`}
                        className="w-16 h-20 rounded-xl object-cover object-top border border-slate-300 shadow-sm shrink-0"
                      />
                      <div>
                        <p className="text-xs font-semibold text-blue-900">
                          Admin Portal &amp; Koordinator Perangkat Ajar Sekolah
                        </p>
                        <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                          {settings.adminDisplayName || 'Yahya, S.Pd.I'}
                        </h2>
                        <p className="text-xs font-semibold text-slate-700 mt-0.5">
                          GURU SMAN 2 Kuala Mandor B
                        </p>
                        <p className="text-xs font-semibold text-emerald-800 font-mono-num mt-0.5">
                          No. WA: 085753674003
                        </p>
                      </div>
                    </div>

                    <div className="bg-white/95 border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-500">Akun Login Saya</p>
                          <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                            Aktif Otomatis
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 truncate mt-1">{user.name}</p>
                        <p className="text-xs text-slate-600 font-mono-num truncate">{user.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openProfileModal('security')}
                        className="w-full py-2 px-3 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        Ubah Email &amp; Password
                      </button>
                    </div>
                  </div>

                  {/* Ringkasan Statistik */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white/95 border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-slate-500">Total Modul Ajar (+ 8 Lampiran)</p>
                        <p className="text-2xl font-bold text-slate-900 font-mono-num mt-1">
                          {modules.length} Modul
                        </p>
                        <p className="text-xs text-blue-900 mt-1">
                          Mencakup {GENERAL_SUBJECTS.length} Mapel Umum
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveNav('modul_ajar')}
                        className="mt-3 text-left text-xs font-semibold text-blue-900 hover:text-blue-700 hover:underline flex items-center gap-1"
                      >
                        Buka Modul Ajar &amp; Download PDF/Word →
                      </button>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <p className="text-xs text-slate-500">CP &amp; ATP Terdaftar</p>
                      <p className="text-2xl font-bold text-slate-900 font-mono-num mt-1">
                        {cpAtpItems.length} Paket
                      </p>
                      <p className="text-xs text-slate-600 mt-1">Fase E &amp; Fase F (Auto-Sync)</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Data Siswa &amp; Rekap Nilai</p>
                      <p className="text-2xl font-bold text-slate-900 font-mono-num mt-1">
                        {students.length} Siswa
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        {attendanceSessions.length} Catatan Pertemuan
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Kisi-Kisi &amp; Paket Soal</p>
                      <p className="text-2xl font-bold text-slate-900 font-mono-num mt-1">
                        {exams.length} Paket
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        Literasi A–E, B/S, Jodoh, Esai
                      </p>
                    </div>
                  </div>

                  {/* Link Aplikasi Permanen & Bagikan ke Guru */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 bg-blue-50 text-blue-900 rounded-lg shrink-0">
                        <Link2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Link Aplikasi Permanen untuk Guru &amp; Admin (Cloud Sync)
                        </h3>
                        <p className="text-sm font-bold text-blue-900 mt-1 font-mono-num break-all">
                          {shortUrl || permanentUrl || window.location.origin}
                        </p>
                        {shortUrl && permanentUrl && (
                          <p className="text-[11px] text-slate-500 mt-0.5 font-mono-num break-all">
                            Tautan utama: {permanentUrl}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-500 mt-1">
                          Data tersimpan otomatis di Cloud dan bisa langsung dibuka guru dari HP atau laptop. Pastikan
                          akses <strong>Share</strong> di AI Studio aktif untuk siapa saja yang memiliki tautan.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleCopyPermanentLink}
                        className="px-3.5 py-2 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        Salin Link Guru
                      </button>
                      {user.role === 'admin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAdminMode('admin');
                            setActiveNav('admin_users');
                          }}
                          className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Kelola Akun Guru
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Shortcut Menu Pilihan Otomasi 1-Klik */}
                  <div className="bg-blue-950 text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 bg-white/10 rounded-lg shrink-0">
                        <Wand2 className="w-5 h-5 text-blue-200" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold">
                          Menu Pilihan Otomasi Perangkat Ajar (1-Klik Terpadu)
                        </h3>
                        <p className="text-xs text-blue-100 mt-0.5">
                          Pilih jenjang, kelas, mapel, bab, dan jumlah pertemuan untuk membuat Modul Ajar + 8 Lampiran,
                          Update CP/ATP, KKTP/Kaldik, dan Soal Sumatif Literasi sekaligus.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveNav('automation')}
                      className="px-4 py-2 bg-white text-blue-950 hover:bg-blue-50 text-xs font-bold rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      Buka Menu Pilihan Otomasi
                    </button>
                  </div>

                  {/* Identitas Sekolah & Kepala Sekolah Terpusat */}
                  <form
                    onSubmit={handleSaveSettings}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                  >
                    <div className="border-b border-slate-100 pb-3">
                      <h3 className="text-base font-bold text-slate-900">
                        Identitas Satuan Pendidikan &amp; Kepala Sekolah ({user.role === 'admin' ? 'Default Sekolah' : 'Khusus Akun Saya'})
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {user.role === 'admin'
                          ? 'Pengaturan ini otomatis muncul pada Kop Surat dan kolom pengesahan Modul Ajar, Word, serta PDF.'
                          : 'Tersimpan mandiri untuk akun Anda dan otomatis mengisi Kop Surat, Pustaka Contoh, Word, dan PDF tanpa mengubah sekolah guru lain.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Sekolah (SMA/SMK)
                        </label>
                        <input
                          type="text"
                          value={settings.schoolName}
                          onChange={(e) =>
                            setSettings((s) => ({ ...s, schoolName: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Kepala Sekolah
                        </label>
                        <input
                          type="text"
                          value={settings.principalName}
                          onChange={(e) =>
                            setSettings((s) => ({ ...s, principalName: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          NIP Kepala Sekolah
                        </label>
                        <input
                          type="text"
                          value={settings.principalNip}
                          onChange={(e) =>
                            setSettings((s) => ({ ...s, principalNip: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Kota / Kabupaten
                        </label>
                        <input
                          type="text"
                          value={settings.schoolCity}
                          onChange={(e) =>
                            setSettings((s) => ({ ...s, schoolCity: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Tahun Pelajaran Aktif
                        </label>
                        <select
                          value={settings.defaultAcademicYear}
                          onChange={(e) =>
                            setSettings((s) => ({ ...s, defaultAcademicYear: e.target.value }))
                          }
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
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Semester Aktif
                        </label>
                        <select
                          value={settings.defaultSemester}
                          onChange={(e) =>
                            setSettings((s) => ({
                              ...s,
                              defaultSemester: e.target.value as SemesterType,
                            }))
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                        >
                          <option value="Ganjil">Ganjil</option>
                          <option value="Genap">Genap</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Simpan Pengaturan Sekolah
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {activeNav === 'automation' && (
                <AutomationHubSection
                  user={user}
                  settings={settings}
                  kaldikEvents={kaldikEvents}
                  aiConfigured={aiConfigured}
                  onModulesAdd={(mod) => setModules((prev) => [mod, ...prev])}
                  onCpAtpUpdate={(item) =>
                    setCpAtpItems((prev) => [item, ...prev.filter((x) => x.id !== item.id)])
                  }
                  onKktpAdd={(item) => setKktpList((prev) => [item, ...prev])}
                  onKaldikReplace={setKaldikEvents}
                  onExamAdd={(exam) => setExams((prev) => [exam, ...prev])}
                  onNavigate={(nav) => setActiveNav(nav)}
                  onNotify={notify}
                />
              )}

              {activeNav === 'modul_ajar' && (
                <ModulAjarSection
                  modules={modules}
                  user={user}
                  settings={settings}
                  aiConfigured={aiConfigured}
                  onModulesChange={setModules}
                  onSaveSchoolIdentity={persistSchoolIdentityPatch}
                  onNotify={notify}
                />
              )}

              {activeNav === 'cp_atp' && (
                <CpAtpSection
                  user={user}
                  items={cpAtpItems}
                  settings={settings}
                  aiConfigured={aiConfigured}
                  onItemsChange={setCpAtpItems}
                  onNotify={notify}
                />
              )}

              {activeNav === 'kktp_kaldik' && (
                <KktpKaldikSection
                  user={user}
                  kktpList={kktpList}
                  kaldikEvents={kaldikEvents}
                  settings={settings}
                  aiConfigured={aiConfigured}
                  onKktpChange={setKktpList}
                  onKaldikChange={setKaldikEvents}
                  onNotify={notify}
                />
              )}

              {activeNav === 'absen_nilai' && (
                <AbsenNilaiSection
                  user={user}
                  students={students}
                  attendanceSessions={attendanceSessions}
                  gradeSheets={gradeSheets}
                  settings={settings}
                  onStudentsChange={setStudents}
                  onAttendanceChange={setAttendanceSessions}
                  onGradeSheetsChange={setGradeSheets}
                  onNotify={notify}
                />
              )}

              {activeNav === 'bank_soal' && (
                <BankSoalSection
                  user={user}
                  exams={exams}
                  settings={settings}
                  aiConfigured={aiConfigured}
                  onExamsChange={setExams}
                  onNotify={notify}
                />
              )}

              {activeNav === 'admin_users' && user.role === 'admin' && (
                <AdminUsersSection currentUser={user} onNotify={notify} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
