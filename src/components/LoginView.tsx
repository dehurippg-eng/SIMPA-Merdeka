import React, { useState } from 'react';
import {
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  AlertCircle,
  Cloud,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import emblemCrestImg from '../assets/images/emblem_tut_wuri_crest_1795387071306.jpg';
import adminYahyaPhoto from '../assets/images/admin_yahya_profile.jpg';

const SCHOOL_BACKDROP_URL =
  '/assets/aistudio/WhatsApp_Image_2026-11-24_at_11.34.48_457c8768.jpeg';

interface LoginViewProps {
  authError: string | null;
  unregisteredEmail: string | null;
  signedInEmail: string | null;
  authenticating: boolean;
  onClearError: () => void;
  onRetryProfile: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  authError,
  unregisteredEmail,
  signedInEmail,
  authenticating,
  onClearError,
  onRetryProfile,
}) => {
  const [loginMode, setLoginMode] = useState<'google' | 'password'>('google');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [popupLoading, setPopupLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localInfo, setLocalInfo] = useState<string | null>(null);
  const [heroImgError, setHeroImgError] = useState(false);
  const [backdropImgError, setBackdropImgError] = useState(false);
  const [crestImgError, setCrestImgError] = useState(false);

  const handleGoogleLogin = async () => {
    setLocalError(null);
    setLocalInfo(null);
    onClearError();
    setPopupLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setLocalError('Jendela login Google ditutup sebelum selesai. Silakan coba lagi.');
      } else if (code === 'auth/popup-blocked') {
        setLocalError('Pop-up diblokir oleh browser. Izinkan pop-up untuk situs ini lalu coba lagi.');
      } else {
        setLocalError(err?.message || 'Gagal masuk menggunakan akun Google.');
      }
    } finally {
      setPopupLoading(false);
    }
  };

  const handleEmailPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setLocalInfo(null);
    onClearError();
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !loginPassword) {
      setLocalError('Masukkan email dan password Anda terlebih dahulu.');
      return;
    }
    setPopupLoading(true);
    try {
      await signInWithEmailAndPassword(auth, cleanEmail, loginPassword);
    } catch (err: any) {
      const code = String(err?.code || '');
      const msg = String(err?.message || '');
      if (
        code === 'auth/operation-not-allowed' ||
        msg.includes('OPERATION_NOT_ALLOWED') ||
        msg.includes('PASSWORD_LOGIN_DISABLED')
      ) {
        try {
          const verifyRes = await fetch('/api/auth/verify-portal-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: cleanEmail, password: loginPassword }),
          });
          const verifyData = await verifyRes.json().catch(() => ({}));
          if (!verifyRes.ok || !verifyData?.verified) {
            setLocalError(
              verifyData?.error ||
                'Email atau password tidak sesuai. Jika belum pernah membuat password, masuk lewat Akun Google terlebih dahulu lalu buat password di menu Profil, Email & Password.'
            );
            return;
          }

          setLocalInfo('Password terverifikasi! Menyelesaikan masuk aman melalui akun Google Anda...');
          const hintedProvider = new GoogleAuthProvider();
          hintedProvider.setCustomParameters({
            login_hint: cleanEmail,
            prompt: 'select_account',
          });
          await signInWithPopup(auth, hintedProvider);
        } catch (popupErr: any) {
          const pCode = String(popupErr?.code || '');
          setLocalInfo(null);
          if (pCode === 'auth/popup-closed-by-user' || pCode === 'auth/cancelled-popup-request') {
            setLocalError('Verifikasi akun Google dibatalkan sebelum selesai. Silakan coba lagi.');
          } else if (pCode === 'auth/popup-blocked') {
            setLocalError('Pop-up diblokir oleh browser. Izinkan pop-up lalu coba lagi.');
          } else {
            setLocalError(popupErr?.message || 'Gagal menyelesaikan login.');
          }
        }
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setLocalError(
          'Email atau password tidak sesuai. Jika baru pertama kali menggunakan portal, masuk lewat Akun Google terlebih dahulu lalu atur password di menu Profil, Email & Password.'
        );
      } else if (code === 'auth/too-many-requests') {
        setLocalError('Terlalu banyak percobaan gagal. Silakan tunggu beberapa saat lalu coba lagi.');
      } else {
        setLocalError(err?.message || 'Gagal masuk dengan Email & Password.');
      }
    } finally {
      setPopupLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setLocalError(null);
    setLocalInfo(null);
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setLocalError('Ketik alamat email Anda pada kolom Email untuk bantuan reset password.');
      return;
    }
    setPopupLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setLocalInfo(
        `Tautan reset password telah dikirim ke ${cleanEmail}. Periksa inbox atau folder spam email Anda.`
      );
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/operation-not-allowed') {
        setLocalInfo(
          'Untuk mengganti password secara langsung, silakan masuk menggunakan tab "Akun Google" lalu atur password baru di menu Profil, Email & Password.'
        );
      } else if (code === 'auth/user-not-found') {
        setLocalError('Email tersebut belum pernah membuat password di portal. Silakan masuk via Akun Google terlebih dahulu.');
      } else {
        setLocalError(err?.message || 'Gagal memproses reset password.');
      }
    } finally {
      setPopupLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    setLocalError(null);
    setLocalInfo(null);
    onClearError();
    await signOut(auth);
  };

  const isLoading = popupLoading || authenticating;
  const displayedError = localError || authError;

  return (
    <div className="min-h-screen bg-slate-100 flex items-stretch">
      {/* Kolom Kiri: Spanduk Sekolah & Ringkasan Editorial */}
      <div className="hidden lg:flex lg:w-1/2 flex-col bg-slate-950 overflow-hidden">
        {!heroImgError ? (
          <img
            src={SCHOOL_BACKDROP_URL}
            alt="Spanduk Selamat Datang SMA Negeri 2 Kuala Mandor B"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="w-full aspect-[3/1] object-cover object-center border-b border-white/15 shadow-md shrink-0"
          />
        ) : (
          <div className="w-full aspect-[3/1] bg-gradient-to-br from-slate-900 via-blue-950 to-slate-800 border-b border-white/15 shrink-0" />
        )}
        <div className="flex-1 bg-gradient-to-b from-slate-900 via-slate-950 to-blue-950 flex flex-col justify-between p-10 text-white">
          <div className="flex items-center gap-3">
            {!crestImgError && (
              <img
                src={emblemCrestImg}
                alt="Lambang Pendidikan"
                referrerPolicy="no-referrer"
                onError={() => setCrestImgError(true)}
                className="w-11 h-11 rounded-lg object-cover border border-white/25 shadow-sm"
              />
            )}
            <div>
              <p className="text-lg font-bold tracking-tight">SIMPA Merdeka</p>
              <p className="text-xs text-slate-200">Sistem Perangkat Ajar SMA/SMK Terpadu</p>
            </div>
          </div>

          <div className="max-w-xl">
            <h1 className="text-3xl font-bold tracking-tight leading-snug text-balance mb-4">
              Perangkat Ajar Kurikulum Merdeka Otomatis untuk Guru Mata Pelajaran Umum SMA/SMK
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed mb-6">
              Kelola Modul Ajar lengkap dengan 8 Lampiran siap cetak, sinkronisasi CP &amp; ATP terbaru, KKTP,
              Kalender Pendidikan &amp; Minggu Efektif otomatis, Absensi, Rekap Nilai, serta Kisi-Kisi &amp; Soal Sumatif Literasi tersinkronisasi di Cloud.
            </p>
            <div className="grid grid-cols-3 gap-4 border-t border-white/20 pt-5 text-xs text-slate-200">
              <div>
                <p className="font-semibold text-white">16 Mapel Umum</p>
                <p className="text-slate-300 mt-0.5">Kelas X, XI, XII (Fase E &amp; F)</p>
              </div>
              <div>
                <p className="font-semibold text-white">Word &amp; PDF A4</p>
                <p className="text-slate-300 mt-0.5">Simpan di Komputer &amp; HP</p>
              </div>
              <div>
                <p className="font-semibold text-white">Cloud Terpusat</p>
                <p className="text-slate-300 mt-0.5">Login dari Mana Saja</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Kolom Kanan: Panel Login Google Cloud dengan Background Sekolah */}
      <div className="w-full lg:w-1/2 relative flex items-center justify-center p-6 sm:p-12 overflow-hidden">
        {!backdropImgError ? (
          <img
            src={SCHOOL_BACKDROP_URL}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setBackdropImgError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-100 via-blue-50/70 to-amber-50/40" />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-slate-100/75 via-white/60 to-blue-50/70 backdrop-blur-[1.5px]"
        />

        <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl p-8 shadow-lg space-y-5">
          <div className="flex items-center gap-3 mb-2 lg:hidden">
            {!crestImgError && (
              <img
                src={emblemCrestImg}
                alt="Lambang Pendidikan"
                referrerPolicy="no-referrer"
                onError={() => setCrestImgError(true)}
                className="w-10 h-10 rounded-lg object-cover border border-slate-200"
              />
            )}
            <div>
              <h2 className="text-lg font-bold text-slate-900">SIMPA Merdeka</h2>
              <p className="text-xs text-slate-500">Perangkat Ajar SMA/SMK Kurikulum Merdeka</p>
            </div>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-900 text-[11px] font-semibold mb-3">
              <Cloud className="w-3.5 h-3.5" />
              Sinkronisasi Cloud Lintas Perangkat
            </div>
            <h2 className="text-xl font-bold text-slate-900">Masuk Portal Perangkat Ajar</h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Masuk menggunakan akun Google terdaftar untuk mengakses seluruh perangkat ajar Anda dari komputer,
              laptop, maupun HP di mana saja.
            </p>
          </div>

          {unregisteredEmail ? (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 space-y-1.5">
                  <p className="font-bold">Email Google Belum Terdaftar di Portal</p>
                  <p>
                    Akun <span className="font-mono-num font-semibold">{unregisteredEmail}</span> belum
                    didaftarkan oleh Admin sekolah.
                  </p>
                  <p className="text-amber-800 leading-relaxed">
                    Minta Admin Utama untuk menambahkan email Google Anda melalui menu{' '}
                    <strong>Akun Guru &amp; Bagikan Link</strong>, lalu klik tombol muat ulang di bawah atau masuk dengan akun Google lain.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={onRetryProfile}
                  disabled={isLoading}
                  className="px-3 py-1.5 bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold rounded-lg disabled:opacity-60"
                >
                  Coba Cek Lagi
                </button>
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="px-3 py-1.5 bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 text-xs font-semibold rounded-lg flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Ganti Akun Google
                </button>
              </div>
            </div>
          ) : displayedError ? (
            <div className="p-3.5 text-xs bg-red-50 border border-red-200 text-red-700 rounded-lg space-y-2">
              <p>{displayedError}</p>
              {signedInEmail && (
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="inline-flex items-center gap-1 font-semibold underline text-red-800"
                >
                  <LogOut className="w-3 h-3" /> Keluar dari {signedInEmail}
                </button>
              )}
            </div>
          ) : localInfo ? (
            <div className="p-3.5 text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg">
              {localInfo}
            </div>
          ) : null}

          {/* Pemilih Metode Masuk: Akun Google atau Email & Password */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 border border-slate-200 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => {
                setLoginMode('google');
                setLocalError(null);
                setLocalInfo(null);
              }}
              className={`py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                loginMode === 'google'
                  ? 'bg-white text-blue-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Akun Google
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMode('password');
                setLocalError(null);
                setLocalInfo(null);
              }}
              className={`py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                loginMode === 'password'
                  ? 'bg-white text-blue-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Email &amp; Password
            </button>
          </div>

          {loginMode === 'google' ? (
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full py-3 px-4 bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 flex items-center justify-center gap-2.5 shadow-sm"
            >
              <UserCheck className="w-4 h-4" />
              {isLoading ? 'Memverifikasi Akun Google...' : 'Masuk dengan Akun Google'}
            </button>
          ) : (
            <form onSubmit={handleEmailPasswordLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Terdaftar
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="nama@gmail.com"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    disabled={isLoading}
                    className="text-[11px] font-semibold text-blue-900 hover:underline"
                  >
                    Lupa Password?
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Masukkan password akun..."
                    className="w-full pl-9 pr-9 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 flex items-center justify-center gap-2 shadow-sm"
              >
                <KeyRound className="w-4 h-4" />
                {isLoading ? 'Memverifikasi Login...' : 'Masuk dengan Email & Password'}
              </button>
            </form>
          )}

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5 text-xs text-slate-600">
            <div className="flex items-center gap-3">
              <img
                src={adminYahyaPhoto}
                alt="Foto Profil Admin Yahya, S.Pd.I"
                className="w-11 h-14 rounded-lg object-cover object-top border border-slate-300 shadow-xs shrink-0"
              />
              <div>
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-blue-900 shrink-0" />
                  <span>Admin Portal: Yahya, S.Pd.I</span>
                </div>
                <p className="text-[11px] font-semibold text-blue-900 mt-0.5">
                  GURU SMAN 2 Kuala Mandor B
                </p>
              </div>
            </div>
            <p className="leading-relaxed font-medium text-slate-700 pt-1 border-t border-slate-200/80">
              Jika bpk ibu gagal saat login silakan hubungi no admin{' '}
              <span className="font-mono-num font-semibold text-emerald-800">085753674003</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
