import {
  EmailAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  updatePassword,
  verifyBeforeUpdateEmail,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  buildDefaultCpAtpList,
  buildDefaultKaldikEvents,
  buildExampleModulAjar,
  GENERAL_SUBJECTS,
  getPhaseFromGrade,
  getSubjectMeta,
} from '../data/curriculumCatalog';
import { apiFetch } from '../utils/api';
import type {
  AttendanceSession,
  CpAtpRecord,
  ExamPackageRecord,
  FeaturePermission,
  GradeLevel,
  GradeSheetRecord,
  KaldikEvent,
  KktpCriterion,
  KktpRecord,
  ModulAjarContent,
  ModulAjarRecord,
  SchoolSettings,
  SemesterType,
  StudentRecord,
  UserAccount,
  UserRole,
  UserStatus,
} from '../types';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'ppgyahya2025@gmail.com';
export const BOOTSTRAPPED_ADMIN_EMAILS = [
  'ppgyahya2025@gmail.com',
  'dehurippg@gmail.com',
] as const;

export function isBootstrappedAdminEmail(email: string | null | undefined): boolean {
  return Boolean(
    email && BOOTSTRAPPED_ADMIN_EMAILS.includes(email.trim().toLowerCase() as any)
  );
}
export const ALL_PERMISSIONS: FeaturePermission[] = [
  'modul_ajar',
  'cp_atp',
  'kktp_kaldik',
  'absen_nilai',
  'bank_soal',
];

export const DEFAULT_ADMIN_PHOTO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-11-06_at_14.02.52_13a10164.jpeg';

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  schoolName: 'SMA / SMK Negeri Nusantara',
  schoolAddress: 'Jl. Pendidikan Merdeka No. 17',
  schoolCity: 'Jakarta',
  principalName: 'Drs. H. Ahmad Fauzi, M.Pd.',
  principalNip: '197003151996011003',
  defaultAcademicYear: '2025/2026',
  defaultSemester: 'Ganjil',
  lastSyncDate: new Date().toISOString(),
  adminDisplayName: 'Yahya, S.Pd.I',
  adminPhotoDataUrl: DEFAULT_ADMIN_PHOTO_URL,
};

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

function stripUndefined<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (obj && typeof obj === 'object' && !(obj instanceof Date) && !(obj instanceof Timestamp)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return obj;
}

/**
 * Cloud Firestore does not allow nested arrays (e.g. string[][] inside tabel.rows).
 * Convert tabel.rows: string[][] -> tabel.rowItems: { cells: string[] }[] before writing,
 * and restore tabel.rows: string[][] when reading from Firestore.
 */
function encodeModulContentForFirestore(content: ModulAjarContent): Record<string, any> {
  const cleaned = stripUndefined(content) as Record<string, any>;
  if (!Array.isArray(cleaned.lampiran)) return cleaned;
  return {
    ...cleaned,
    lampiran: cleaned.lampiran.map((att: any) => ({
      ...att,
      bagianUtama: Array.isArray(att?.bagianUtama)
        ? att.bagianUtama.map((sec: any) => {
            if (!sec?.tabel) return sec;
            const header = Array.isArray(sec.tabel.header)
              ? sec.tabel.header.map((h: any) => String(h ?? ''))
              : [];
            const rawRows = Array.isArray(sec.tabel.rows)
              ? sec.tabel.rows
              : Array.isArray(sec.tabel.rowItems)
                ? sec.tabel.rowItems
                : [];
            const rowItems = rawRows.map((r: any) => ({
              cells: Array.isArray(r)
                ? r.map((c: any) => String(c ?? ''))
                : Array.isArray(r?.cells)
                  ? r.cells.map((c: any) => String(c ?? ''))
                  : [],
            }));
            return {
              ...sec,
              tabel: {
                header,
                rowItems,
              },
            };
          })
        : [],
    })),
  };
}

function decodeModulContentFromFirestore(raw: any): ModulAjarContent {
  const content = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
  if (!Array.isArray(content.lampiran)) return content as ModulAjarContent;
  return {
    ...content,
    lampiran: content.lampiran.map((att: any) => ({
      ...att,
      bagianUtama: Array.isArray(att?.bagianUtama)
        ? att.bagianUtama.map((sec: any) => {
            if (!sec?.tabel) return sec;
            const header = Array.isArray(sec.tabel.header)
              ? sec.tabel.header.map((h: any) => String(h ?? ''))
              : [];
            const rawRows = Array.isArray(sec.tabel.rows)
              ? sec.tabel.rows
              : Array.isArray(sec.tabel.rowItems)
                ? sec.tabel.rowItems
                : [];
            const rows: string[][] = rawRows.map((r: any) =>
              Array.isArray(r)
                ? r.map((c: any) => String(c ?? ''))
                : Array.isArray(r?.cells)
                  ? r.cells.map((c: any) => String(c ?? ''))
                  : []
            );
            return {
              ...sec,
              tabel: {
                header,
                rows,
              },
            };
          })
        : [],
    })),
  } as ModulAjarContent;
}

function safeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function emailToInviteId(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const data = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface InviteRecord {
  id: string;
  email: string;
  name: string;
  nip: string;
  subject: string;
  schoolName?: string;
  schoolAddress?: string;
  schoolCity?: string;
  principalName?: string;
  principalNip?: string;
  role: UserRole;
  permissions: FeaturePermission[];
  status: UserStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

function normalizePermissions(raw: unknown): FeaturePermission[] {
  const base: FeaturePermission[] = Array.isArray(raw)
    ? (raw.filter((p): p is FeaturePermission =>
        ALL_PERMISSIONS.includes(p as FeaturePermission)
      ) as FeaturePermission[])
    : [...ALL_PERMISSIONS];
  if (!base.includes('modul_ajar')) {
    return ['modul_ajar', ...base];
  }
  return base;
}

function mapUserDoc(id: string, data: Record<string, any>): UserAccount {
  return {
    id,
    name: String(data.name || 'Pengguna'),
    email: String(data.email || ''),
    nip: String(data.nip || ''),
    subject: String(data.subject || 'Umum'),
    schoolName: typeof data.schoolName === 'string' && data.schoolName.trim() ? data.schoolName.trim() : undefined,
    schoolAddress: typeof data.schoolAddress === 'string' && data.schoolAddress.trim() ? data.schoolAddress.trim() : undefined,
    schoolCity: typeof data.schoolCity === 'string' && data.schoolCity.trim() ? data.schoolCity.trim() : undefined,
    principalName: typeof data.principalName === 'string' && data.principalName.trim() ? data.principalName.trim() : undefined,
    principalNip: typeof data.principalNip === 'string' ? data.principalNip.trim() : undefined,
    role: data.role === 'admin' ? 'admin' : 'guru',
    permissions: normalizePermissions(data.permissions),
    mustChangePassword: false,
    status: data.status === 'suspended' ? 'suspended' : 'active',
    isPermanent: true,
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

export async function resolveOrCreateUserProfile(
  fbUser: FirebaseUser
): Promise<UserAccount> {
  const uid = fbUser.uid;
  const email = (fbUser.email || '').trim().toLowerCase();
  if (!email || !fbUser.emailVerified) {
    if (fbUser.email && !fbUser.emailVerified) {
      try {
        await sendEmailVerification(fbUser);
      } catch {
        // ignore rate limiting
      }
      throw new Error(
        `Email ${fbUser.email} belum terverifikasi. Tautan verifikasi sudah dikirim ke inbox email Anda — silakan klik tautan tersebut lalu masuk kembali.`
      );
    }
    throw new Error('Akun Anda tidak memiliki email terverifikasi.');
  }

  const userPath = `users/${uid}`;
  let userSnap;
  try {
    userSnap = await getDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (userSnap.exists()) {
    const mapped = mapUserDoc(uid, userSnap.data());
    if (mapped.status === 'suspended') {
      throw new Error(
        'Akun Anda sedang dinonaktifkan oleh Admin. Silakan hubungi Admin sekolah.'
      );
    }
    return mapped;
  }

  // First-time sign-in: check if bootstrapped admin or invited user
  const isBootAdmin = isBootstrappedAdminEmail(email);
  if (isBootAdmin) {
    const profilePayload = {
      uid,
      email,
      name: (fbUser.displayName || 'Yahya, S.Pd.I').slice(0, 150),
      nip: '198605122014021002',
      subject: 'Pendidikan Agama Islam dan Budi Pekerti',
      role: 'admin' as const,
      permissions: ALL_PERMISSIONS,
      status: 'active' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', uid), profilePayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }

    // Seed initial school settings & companion admin email invite if missing
    await ensureInitialCloudSeed(uid, profilePayload.name, email);

    const createdSnap = await getDoc(doc(db, 'users', uid));
    return mapUserDoc(uid, createdSnap.data() || profilePayload);
  }

  // Invited teacher / co-admin
  const inviteId = await emailToInviteId(email);
  const invitePath = `teacher_invites/${inviteId}`;
  let inviteSnap;
  try {
    inviteSnap = await getDoc(doc(db, 'teacher_invites', inviteId));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, invitePath);
  }

  if (!inviteSnap.exists()) {
    throw new Error(`UNREGISTERED:${email}`);
  }

  const inviteData = inviteSnap.data();
  if (inviteData.status === 'suspended') {
    throw new Error(
      'Akun Anda telah dinonaktifkan oleh Admin sekolah karena pelanggaran ketentuan.'
    );
  }

  const rawInvitePermissions = Array.isArray(inviteData.permissions)
    ? inviteData.permissions
    : ALL_PERMISSIONS;

  const teacherPayload: Record<string, any> = {
    uid,
    email,
    name: String(inviteData.name || fbUser.displayName || email).slice(0, 150),
    nip: String(inviteData.nip || '').slice(0, 40),
    subject: String(inviteData.subject || GENERAL_SUBJECTS[0].name).slice(0, 150),
    role: inviteData.role === 'admin' ? ('admin' as const) : ('guru' as const),
    permissions: rawInvitePermissions,
    status: 'active' as const,
    inviteId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof inviteData.schoolName === 'string' && inviteData.schoolName.trim()) {
    teacherPayload.schoolName = inviteData.schoolName.trim().slice(0, 200);
  }
  if (typeof inviteData.schoolAddress === 'string' && inviteData.schoolAddress.trim()) {
    teacherPayload.schoolAddress = inviteData.schoolAddress.trim().slice(0, 300);
  }
  if (typeof inviteData.schoolCity === 'string' && inviteData.schoolCity.trim()) {
    teacherPayload.schoolCity = inviteData.schoolCity.trim().slice(0, 100);
  }
  if (typeof inviteData.principalName === 'string' && inviteData.principalName.trim()) {
    teacherPayload.principalName = inviteData.principalName.trim().slice(0, 150);
  }
  if (typeof inviteData.principalNip === 'string' && inviteData.principalNip.trim()) {
    teacherPayload.principalNip = inviteData.principalNip.trim().slice(0, 40);
  }

  try {
    await setDoc(doc(db, 'users', uid), teacherPayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, userPath);
  }

  const createdSnap = await getDoc(doc(db, 'users', uid));
  return mapUserDoc(uid, createdSnap.data() || teacherPayload);
}

async function ensureInitialCloudSeed(
  adminUid: string,
  adminName: string,
  currentAdminEmail: string
): Promise<void> {
  // 1. Seed school settings if missing
  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'school'));
    if (!settingsSnap.exists()) {
      await setDoc(doc(db, 'settings', 'school'), {
        ...DEFAULT_SCHOOL_SETTINGS,
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-fatal if already exists
  }

  // 2. Seed companion admin invites so both ppgyahya2025@gmail.com and dehurippg@gmail.com are visible & active
  for (const companionEmail of BOOTSTRAPPED_ADMIN_EMAILS) {
    if (companionEmail === currentAdminEmail.toLowerCase()) continue;
    try {
      const invId = await emailToInviteId(companionEmail);
      const invSnap = await getDoc(doc(db, 'teacher_invites', invId));
      if (!invSnap.exists()) {
        await setDoc(doc(db, 'teacher_invites', invId), {
          email: companionEmail,
          name: 'Yahya, S.Pd.I',
          nip: '198605122014021002',
          subject: 'Pendidikan Agama Islam dan Budi Pekerti',
          role: 'admin',
          permissions: ALL_PERMISSIONS,
          status: 'active',
          createdBy: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // ignore
    }
  }

  // 3. Seed default Kaldik events if empty
  try {
    const kalSnap = await getDocs(
      query(collection(db, 'kaldik_events'), where('scope', '==', 'school'))
    );
    if (kalSnap.empty) {
      const defaults = buildDefaultKaldikEvents(DEFAULT_SCHOOL_SETTINGS.defaultAcademicYear);
      const batch = writeBatch(db);
      defaults.forEach((ev, idx) => {
        const id = `kal_2025_2026_${idx + 1}`;
        batch.set(doc(db, 'kaldik_events', id), {
          id,
          ownerId: adminUid,
          scope: 'school',
          academicYear: ev.academicYear,
          semester: ev.semester,
          monthIndex: ev.monthIndex,
          yearNum: ev.yearNum,
          title: ev.title,
          category: ev.category,
          startDate: ev.startDate,
          endDate: ev.endDate,
          nonEffectiveWeeks: ev.nonEffectiveWeeks,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch {
    // ignore
  }

  // 4. Seed sample Modul Ajar examples for all general subjects if empty
  try {
    const modSnap = await getDocs(
      query(collection(db, 'modules'), where('isExample', '==', true))
    );
    if (modSnap.empty) {
      const batch = writeBatch(db);
      GENERAL_SUBJECTS.forEach((subj, idx) => {
        const grade: GradeLevel = idx % 3 === 0 ? 'X' : idx % 3 === 1 ? 'XI' : 'XII';
        const phase = getPhaseFromGrade(grade);
        const chapter = subj.chapters[grade][0];
        const modId = `mod_example_${subj.shortCode.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
        const content = encodeModulContentForFirestore(
          buildExampleModulAjar({
            subjectName: subj.name,
            gradeLevel: grade,
            chapter,
            meetingsCount: 2,
            academicYear: DEFAULT_SCHOOL_SETTINGS.defaultAcademicYear,
            semester: DEFAULT_SCHOOL_SETTINGS.defaultSemester,
            schoolName: DEFAULT_SCHOOL_SETTINGS.schoolName,
            schoolCity: DEFAULT_SCHOOL_SETTINGS.schoolCity,
            principalName: DEFAULT_SCHOOL_SETTINGS.principalName,
            principalNip: DEFAULT_SCHOOL_SETTINGS.principalNip,
            teacherName: adminName,
            teacherNip: '198605122014021002',
          })
        );
        batch.set(doc(db, 'modules', modId), {
          id: modId,
          ownerId: adminUid,
          ownerName: adminName,
          subject: subj.name,
          gradeLevel: grade,
          phase,
          chapter: chapter.slice(0, 300),
          meetingsCount: 2,
          academicYear: DEFAULT_SCHOOL_SETTINGS.defaultAcademicYear,
          semester: DEFAULT_SCHOOL_SETTINGS.defaultSemester,
          schoolName: DEFAULT_SCHOOL_SETTINGS.schoolName,
          schoolCity: DEFAULT_SCHOOL_SETTINGS.schoolCity,
          principalName: DEFAULT_SCHOOL_SETTINGS.principalName,
          principalNip: DEFAULT_SCHOOL_SETTINGS.principalNip,
          isExample: true,
          content,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch {
    // ignore
  }
}

export function buildStaticExampleModules(
  ownerName: string,
  ownerNip = '',
  effectiveSettings: SchoolSettings = DEFAULT_SCHOOL_SETTINGS
): ModulAjarRecord[] {
  const now = new Date().toISOString();
  return GENERAL_SUBJECTS.map((subj, idx) => {
    const grade: GradeLevel = idx % 3 === 0 ? 'X' : idx % 3 === 1 ? 'XI' : 'XII';
    const phase = getPhaseFromGrade(grade);
    const chapter = subj.chapters[grade][0];
    return {
      id: `mod_example_${subj.shortCode.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
      ownerId: 'system_example',
      ownerName,
      subject: subj.name,
      gradeLevel: grade,
      phase,
      chapter,
      meetingsCount: 2,
      academicYear: effectiveSettings.defaultAcademicYear || DEFAULT_SCHOOL_SETTINGS.defaultAcademicYear,
      semester: effectiveSettings.defaultSemester || DEFAULT_SCHOOL_SETTINGS.defaultSemester,
      schoolName: effectiveSettings.schoolName || DEFAULT_SCHOOL_SETTINGS.schoolName,
      schoolCity: effectiveSettings.schoolCity || DEFAULT_SCHOOL_SETTINGS.schoolCity,
      principalName: effectiveSettings.principalName || DEFAULT_SCHOOL_SETTINGS.principalName,
      principalNip: effectiveSettings.principalNip ?? DEFAULT_SCHOOL_SETTINGS.principalNip,
      isExample: true,
      content: buildExampleModulAjar({
        subjectName: subj.name,
        gradeLevel: grade,
        chapter,
        meetingsCount: 2,
        academicYear: effectiveSettings.defaultAcademicYear || DEFAULT_SCHOOL_SETTINGS.defaultAcademicYear,
        semester: effectiveSettings.defaultSemester || DEFAULT_SCHOOL_SETTINGS.defaultSemester,
        schoolName: effectiveSettings.schoolName || DEFAULT_SCHOOL_SETTINGS.schoolName,
        schoolCity: effectiveSettings.schoolCity || DEFAULT_SCHOOL_SETTINGS.schoolCity,
        principalName: effectiveSettings.principalName || DEFAULT_SCHOOL_SETTINGS.principalName,
        principalNip: effectiveSettings.principalNip ?? DEFAULT_SCHOOL_SETTINGS.principalNip,
        teacherName: ownerName,
        teacherNip: ownerNip,
      }),
      createdAt: now,
      updatedAt: now,
    };
  });
}

export interface WorkspacePayload {
  settings: SchoolSettings;
  modules: ModulAjarRecord[];
  cpAtpItems: CpAtpRecord[];
  kktpList: KktpRecord[];
  kaldikEvents: KaldikEvent[];
  students: StudentRecord[];
  attendanceSessions: AttendanceSession[];
  gradeSheets: GradeSheetRecord[];
  exams: ExamPackageRecord[];
}

export async function fetchWorkspaceData(user: UserAccount): Promise<WorkspacePayload> {
  const isBootAdmin = isBootstrappedAdminEmail(user.email);
  const can = (p: FeaturePermission) =>
    user.role === 'admin' || p === 'modul_ajar' || user.permissions.includes(p);

  // 1. Settings (merge shared school defaults with current teacher's own school identity)
  let settings: SchoolSettings = { ...DEFAULT_SCHOOL_SETTINGS };
  try {
    const sSnap = await getDoc(doc(db, 'settings', 'school'));
    if (sSnap.exists()) {
      const d = sSnap.data();
      settings = {
        schoolName: String(d.schoolName || DEFAULT_SCHOOL_SETTINGS.schoolName),
        schoolAddress: String(d.schoolAddress || DEFAULT_SCHOOL_SETTINGS.schoolAddress),
        schoolCity: String(d.schoolCity || DEFAULT_SCHOOL_SETTINGS.schoolCity),
        principalName: String(d.principalName || DEFAULT_SCHOOL_SETTINGS.principalName),
        principalNip: String(d.principalNip || DEFAULT_SCHOOL_SETTINGS.principalNip),
        defaultAcademicYear: String(
          d.defaultAcademicYear || DEFAULT_SCHOOL_SETTINGS.defaultAcademicYear
        ),
        defaultSemester: d.defaultSemester === 'Genap' ? 'Genap' : 'Ganjil',
        lastSyncDate: String(d.lastSyncDate || new Date().toISOString()),
        adminDisplayName: String(d.adminDisplayName || 'Yahya, S.Pd.I'),
        adminPhotoDataUrl:
          typeof d.adminPhotoDataUrl === 'string' && d.adminPhotoDataUrl.trim().length > 0
            ? d.adminPhotoDataUrl
            : DEFAULT_ADMIN_PHOTO_URL,
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'settings/school');
  }

  // Override with the signed-in teacher's personal school identity if configured
  settings = {
    ...settings,
    schoolName: user.schoolName || settings.schoolName,
    schoolAddress: user.schoolAddress !== undefined ? user.schoolAddress : settings.schoolAddress,
    schoolCity: user.schoolCity || settings.schoolCity,
    principalName: user.principalName || settings.principalName,
    principalNip: user.principalNip !== undefined ? user.principalNip : settings.principalNip,
  };

  // 2. Kaldik Events (shared school calendar)
  let kaldikEvents: KaldikEvent[] = [];
  try {
    const kSnap = await getDocs(
      query(collection(db, 'kaldik_events'), where('scope', '==', 'school'))
    );
    kaldikEvents = kSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        academicYear: String(d.academicYear),
        semester: d.semester === 'Genap' ? 'Genap' : 'Ganjil',
        monthIndex: Number(d.monthIndex) || 1,
        yearNum: Number(d.yearNum) || 2025,
        title: String(d.title),
        category: d.category || 'kegiatan_sekolah',
        startDate: String(d.startDate),
        endDate: String(d.endDate),
        nonEffectiveWeeks: Number(d.nonEffectiveWeeks) || 0,
      };
    });
    if (kaldikEvents.length === 0) {
      kaldikEvents = buildDefaultKaldikEvents(settings.defaultAcademicYear);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'kaldik_events');
  }

  // 3. Modules (Selalu aktif & dimuat untuk semua akun Admin dan Guru)
  let modules: ModulAjarRecord[] = [];
  try {
    const mapMod = (id: string, d: Record<string, any>): ModulAjarRecord => {
      const isExample = Boolean(d.isExample);
      const subject = String(d.subject);
      const gradeLevel = d.gradeLevel;
      const chapter = String(d.chapter);
      const meetingsCount = (Number(d.meetingsCount) || 2) as 1 | 2 | 3;
      const academicYear = isExample
        ? settings.defaultAcademicYear || String(d.academicYear)
        : String(d.academicYear);
      const semester = isExample
        ? settings.defaultSemester
        : d.semester === 'Genap'
          ? ('Genap' as const)
          : ('Ganjil' as const);
      const schoolName = isExample ? settings.schoolName : String(d.schoolName);
      const schoolCity = isExample
        ? settings.schoolCity
        : typeof d.schoolCity === 'string' && d.schoolCity.trim()
          ? d.schoolCity.trim()
          : d.content?.informasiUmum?.kota || settings.schoolCity;
      const principalName = isExample ? settings.principalName : String(d.principalName);
      const principalNip = isExample ? settings.principalNip : String(d.principalNip || '');
      const ownerName = isExample ? user.name : String(d.ownerName);

      return {
        id,
        ownerId: String(d.ownerId),
        ownerName,
        subject,
        gradeLevel,
        phase: d.phase,
        chapter,
        meetingsCount,
        academicYear,
        semester,
        schoolName,
        schoolCity,
        principalName,
        principalNip,
        isExample,
        content: isExample
          ? buildExampleModulAjar({
              subjectName: subject,
              gradeLevel,
              chapter,
              meetingsCount,
              academicYear,
              semester,
              schoolName,
              schoolCity,
              principalName,
              principalNip,
              teacherName: user.name,
              teacherNip: user.nip,
              mediaList: d.content?.informasiUmum?.mediaPembelajaran,
            })
          : decodeModulContentFromFirestore(d.content),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    };

    if (isBootAdmin) {
      const snap = await getDocs(collection(db, 'modules'));
      modules = snap.docs.map((x) => mapMod(x.id, x.data()));
    } else {
      const [ownSnap, exSnap] = await Promise.all([
        getDocs(query(collection(db, 'modules'), where('ownerId', '==', user.id))),
        getDocs(query(collection(db, 'modules'), where('isExample', '==', true))),
      ]);
      const seen = new Map<string, ModulAjarRecord>();
      ownSnap.docs.forEach((x) => seen.set(x.id, mapMod(x.id, x.data())));
      exSnap.docs.forEach((x) => {
        if (!seen.has(x.id)) seen.set(x.id, mapMod(x.id, x.data()));
      });
      modules = Array.from(seen.values());
    }

    const staticExamples = buildStaticExampleModules(user.name, user.nip, settings);
    const existingIds = new Set(modules.map((m) => m.id));
    staticExamples.forEach((ex) => {
      if (!existingIds.has(ex.id)) {
        modules.push(ex);
      }
    });

    modules.sort((a, b) => {
      if (a.isExample !== b.isExample) return a.isExample ? 1 : -1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  } catch {
    modules = buildStaticExampleModules(user.name, user.nip, settings);
  }

  // 4. CP & ATP (merge cloud synced items with baseline catalog)
  let cpAtpItems: CpAtpRecord[] = buildDefaultCpAtpList();
  if (can('cp_atp')) {
    try {
      const cpSnap = await getDocs(
        query(collection(db, 'cp_atp'), where('scope', '==', 'school'))
      );
      if (!cpSnap.empty) {
        const syncedMap = new Map<string, CpAtpRecord>();
        cpAtpItems.forEach((item) => syncedMap.set(item.id, item));
        cpSnap.docs.forEach((x) => {
          const d = x.data();
          syncedMap.set(x.id, {
            id: x.id,
            subject: String(d.subject),
            phase: d.phase,
            gradeLevel: d.gradeLevel,
            bskapVersion: String(d.bskapVersion),
            cpUtama: String(d.cpUtama),
            elemenList: Array.isArray(d.elemenList) ? d.elemenList : [],
            atpItems: Array.isArray(d.atpItems) ? d.atpItems : [],
            updatedBy: String(d.updatedBy),
            updatedAt: tsToIso(d.updatedAt),
          });
        });
        cpAtpItems = Array.from(syncedMap.values());
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'cp_atp');
    }
  }

  // 5. KKTP
  let kktpList: KktpRecord[] = [];
  if (can('kktp_kaldik')) {
    try {
      const kktpQuery = isBootAdmin
        ? collection(db, 'kktp_records')
        : query(collection(db, 'kktp_records'), where('ownerId', '==', user.id));
      const snap = await getDocs(kktpQuery);
      kktpList = snap.docs.map((x) => {
        const d = x.data();
        return {
          id: x.id,
          ownerId: String(d.ownerId),
          subject: String(d.subject),
          gradeLevel: d.gradeLevel,
          academicYear: String(d.academicYear),
          semester: d.semester === 'Genap' ? 'Genap' : 'Ganjil',
          pendekatan: d.pendekatan,
          batasTuntas: Number(d.batasTuntas) || 75,
          kriteria: Array.isArray(d.kriteria) ? d.kriteria : [],
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      kktpList.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'kktp_records');
    }
  }

  // 6. Students, Attendance & Grade Sheets
  let students: StudentRecord[] = [];
  let attendanceSessions: AttendanceSession[] = [];
  let gradeSheets: GradeSheetRecord[] = [];
  if (can('absen_nilai')) {
    try {
      const stuQuery = isBootAdmin
        ? collection(db, 'students')
        : query(collection(db, 'students'), where('ownerId', '==', user.id));
      const attQuery = isBootAdmin
        ? collection(db, 'attendance_sessions')
        : query(collection(db, 'attendance_sessions'), where('ownerId', '==', user.id));
      const grdQuery = isBootAdmin
        ? collection(db, 'grade_sheets')
        : query(collection(db, 'grade_sheets'), where('ownerId', '==', user.id));

      const [stuSnap, attSnap, grdSnap] = await Promise.all([
        getDocs(stuQuery),
        getDocs(attQuery),
        getDocs(grdQuery),
      ]);

      students = stuSnap.docs
        .map((x) => {
          const d = x.data();
          return {
            id: x.id,
            ownerId: String(d.ownerId),
            nisn: String(d.nisn),
            name: String(d.name),
            className: String(d.className),
            gender: d.gender === 'P' ? ('P' as const) : ('L' as const),
          };
        })
        .sort((a, b) => a.className.localeCompare(b.className) || a.name.localeCompare(b.name));

      attendanceSessions = attSnap.docs
        .map((x) => {
          const d = x.data();
          return {
            id: x.id,
            ownerId: String(d.ownerId),
            className: String(d.className),
            subject: String(d.subject),
            meetingDate: String(d.meetingDate),
            meetingNo: Number(d.meetingNo) || 1,
            topic: String(d.topic),
            records: d.records || {},
            updatedAt: tsToIso(d.updatedAt),
          };
        })
        .sort((a, b) => b.meetingDate.localeCompare(a.meetingDate));

      gradeSheets = grdSnap.docs
        .map((x) => {
          const d = x.data();
          return {
            id: x.id,
            ownerId: String(d.ownerId),
            className: String(d.className),
            subject: String(d.subject),
            academicYear: String(d.academicYear),
            semester: d.semester === 'Genap' ? ('Genap' as const) : ('Ganjil' as const),
            kktpThreshold: Number(d.kktpThreshold) || 75,
            rows: Array.isArray(d.rows) ? d.rows : [],
            updatedAt: tsToIso(d.updatedAt),
          };
        })
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'students/attendance/grades');
    }
  }

  // 7. Exam Packages
  let exams: ExamPackageRecord[] = [];
  if (can('bank_soal')) {
    try {
      const exQuery = isBootAdmin
        ? collection(db, 'exam_packages')
        : query(collection(db, 'exam_packages'), where('ownerId', '==', user.id));
      const snap = await getDocs(exQuery);
      exams = snap.docs
        .map((x) => {
          const d = x.data();
          return {
            id: x.id,
            ownerId: String(d.ownerId),
            subject: String(d.subject),
            gradeLevel: d.gradeLevel,
            academicYear: String(d.academicYear),
            semester: d.semester === 'Genap' ? ('Genap' as const) : ('Ganjil' as const),
            examType: d.examType === 'harian' ? ('harian' as const) : ('sumatif' as const),
            title: String(d.title),
            chapter: String(d.chapter),
            kisiKisi: Array.isArray(d.kisiKisi) ? d.kisiKisi : [],
            literacyPassages: Array.isArray(d.literacyPassages) ? d.literacyPassages : [],
            trueFalseItems: Array.isArray(d.trueFalseItems) ? d.trueFalseItems : [],
            matchingItems: Array.isArray(d.matchingItems) ? d.matchingItems : [],
            essayItems: Array.isArray(d.essayItems) ? d.essayItems : [],
            createdAt: tsToIso(d.createdAt),
            updatedAt: tsToIso(d.updatedAt),
          };
        })
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'exam_packages');
    }
  }

  return {
    settings,
    modules,
    cpAtpItems,
    kktpList,
    kaldikEvents,
    students,
    attendanceSessions,
    gradeSheets,
    exams,
  };
}

// ========== WRITE OPERATIONS ==========

export async function saveSchoolSettingsDoc(
  uid: string,
  settings: SchoolSettings
): Promise<SchoolSettings> {
  const nowIso = new Date().toISOString();
  const payload = {
    schoolName: settings.schoolName.trim().slice(0, 200) || DEFAULT_SCHOOL_SETTINGS.schoolName,
    schoolAddress: settings.schoolAddress.trim().slice(0, 300),
    schoolCity: settings.schoolCity.trim().slice(0, 100),
    principalName:
      settings.principalName.trim().slice(0, 150) || DEFAULT_SCHOOL_SETTINGS.principalName,
    principalNip: settings.principalNip.trim().slice(0, 40),
    defaultAcademicYear: settings.defaultAcademicYear.trim().slice(0, 20) || '2025/2026',
    defaultSemester: settings.defaultSemester === 'Genap' ? ('Genap' as const) : ('Ganjil' as const),
    lastSyncDate: nowIso,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(doc(db, 'settings', 'school'));
    if (existing.exists()) {
      await updateDoc(doc(db, 'settings', 'school'), payload);
    } else {
      await setDoc(doc(db, 'settings', 'school'), payload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/school');
  }

  return {
    ...settings,
    lastSyncDate: nowIso,
  };
}

export async function saveAdminProfilePhotoDoc(
  uid: string,
  settings: SchoolSettings,
  adminDisplayName: string,
  adminPhotoDataUrl: string
): Promise<SchoolSettings> {
  const nowIso = new Date().toISOString();
  const cleanName = adminDisplayName.trim().slice(0, 150) || 'Yahya, S.Pd.I';
  const cleanPhoto = adminPhotoDataUrl.slice(0, 450000);
  const payload = {
    schoolName: settings.schoolName.trim().slice(0, 200) || DEFAULT_SCHOOL_SETTINGS.schoolName,
    schoolAddress: settings.schoolAddress.trim().slice(0, 300),
    schoolCity: settings.schoolCity.trim().slice(0, 100),
    principalName:
      settings.principalName.trim().slice(0, 150) || DEFAULT_SCHOOL_SETTINGS.principalName,
    principalNip: settings.principalNip.trim().slice(0, 40),
    defaultAcademicYear: settings.defaultAcademicYear.trim().slice(0, 20) || '2025/2026',
    defaultSemester: settings.defaultSemester === 'Genap' ? ('Genap' as const) : ('Ganjil' as const),
    lastSyncDate: nowIso,
    adminDisplayName: cleanName,
    adminPhotoDataUrl: cleanPhoto,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(doc(db, 'settings', 'school'));
    if (existing.exists()) {
      await updateDoc(doc(db, 'settings', 'school'), {
        adminDisplayName: cleanName,
        adminPhotoDataUrl: cleanPhoto,
        lastSyncDate: nowIso,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'settings', 'school'), payload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/school');
  }

  return {
    ...settings,
    adminDisplayName: cleanName,
    adminPhotoDataUrl: cleanPhoto,
    lastSyncDate: nowIso,
  };
}

export async function saveOwnSchoolIdentityDoc(
  uid: string,
  updates: {
    schoolName: string;
    schoolAddress?: string;
    schoolCity: string;
    principalName: string;
    principalNip: string;
  }
): Promise<void> {
  const payload: Record<string, any> = {
    schoolName: updates.schoolName.trim().slice(0, 200) || DEFAULT_SCHOOL_SETTINGS.schoolName,
    schoolCity: updates.schoolCity.trim().slice(0, 100) || DEFAULT_SCHOOL_SETTINGS.schoolCity,
    principalName:
      updates.principalName.trim().slice(0, 150) || DEFAULT_SCHOOL_SETTINGS.principalName,
    principalNip: updates.principalNip.trim().slice(0, 40),
    updatedAt: serverTimestamp(),
  };
  if (updates.schoolAddress !== undefined) {
    payload.schoolAddress = updates.schoolAddress.trim().slice(0, 300);
  }
  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateOwnProfileDoc(
  uid: string,
  updates: {
    name: string;
    nip: string;
    subject: string;
    schoolName?: string;
    schoolAddress?: string;
    schoolCity?: string;
    principalName?: string;
    principalNip?: string;
  }
): Promise<void> {
  const payload: Record<string, any> = {
    name: updates.name.trim().slice(0, 150) || 'Guru',
    nip: updates.nip.trim().slice(0, 40),
    subject: updates.subject.trim().slice(0, 150) || GENERAL_SUBJECTS[0].name,
    updatedAt: serverTimestamp(),
  };
  if (updates.schoolName !== undefined) {
    payload.schoolName = updates.schoolName.trim().slice(0, 200);
  }
  if (updates.schoolAddress !== undefined) {
    payload.schoolAddress = updates.schoolAddress.trim().slice(0, 300);
  }
  if (updates.schoolCity !== undefined) {
    payload.schoolCity = updates.schoolCity.trim().slice(0, 100);
  }
  if (updates.principalName !== undefined) {
    payload.principalName = updates.principalName.trim().slice(0, 150);
  }
  if (updates.principalNip !== undefined) {
    payload.principalNip = updates.principalNip.trim().slice(0, 40);
  }
  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateOwnEmailDoc(params: {
  uid: string;
  currentUser: UserAccount;
  newEmail: string;
}): Promise<{ email: string; authVerificationSent: boolean }> {
  const cleanEmail = params.newEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 150) {
    throw new Error('Format email baru tidak valid.');
  }
  if (cleanEmail === params.currentUser.email.trim().toLowerCase()) {
    throw new Error('Email baru sama dengan email saat ini.');
  }
  if (isBootstrappedAdminEmail(params.currentUser.email) || isBootstrappedAdminEmail(cleanEmail)) {
    throw new Error('Email Admin Utama sistem dilindungi agar akses sekolah tidak terkunci.');
  }

  const userRef = doc(db, 'users', params.uid);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) {
    throw new Error('Profil pengguna tidak ditemukan di Cloud.');
  }
  const userData = userSnap.data();
  const rawPerms = Array.isArray(userData.permissions)
    ? userData.permissions
    : params.currentUser.permissions;

  const newInviteId = await emailToInviteId(cleanEmail);
  const oldInviteIds = new Set<string>();
  if (typeof userData.inviteId === 'string' && userData.inviteId) {
    oldInviteIds.add(userData.inviteId);
  }
  oldInviteIds.add(await emailToInviteId(params.currentUser.email));
  oldInviteIds.delete(newInviteId);

  const batch = writeBatch(db);
  for (const oldId of oldInviteIds) {
    try {
      const oldSnap = await getDoc(doc(db, 'teacher_invites', oldId));
      if (oldSnap.exists()) {
        batch.delete(doc(db, 'teacher_invites', oldId));
      }
    } catch {
      // Old invite may belong to another record or not exist
    }
  }

  const nextInvitePayload: Record<string, any> = {
    email: cleanEmail,
    name: String(userData.name || params.currentUser.name).trim().slice(0, 150),
    nip: String(userData.nip || params.currentUser.nip || '').trim().slice(0, 40),
    subject: String(userData.subject || params.currentUser.subject || GENERAL_SUBJECTS[0].name)
      .trim()
      .slice(0, 150),
    role: userData.role === 'admin' ? 'admin' : 'guru',
    permissions: rawPerms,
    status: 'active',
    createdBy: params.uid,
    migratedFromUid: params.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof userData.schoolName === 'string' && userData.schoolName.trim()) {
    nextInvitePayload.schoolName = userData.schoolName.trim().slice(0, 200);
  }
  if (typeof userData.schoolAddress === 'string' && userData.schoolAddress.trim()) {
    nextInvitePayload.schoolAddress = userData.schoolAddress.trim().slice(0, 300);
  }
  if (typeof userData.schoolCity === 'string' && userData.schoolCity.trim()) {
    nextInvitePayload.schoolCity = userData.schoolCity.trim().slice(0, 100);
  }
  if (typeof userData.principalName === 'string' && userData.principalName.trim()) {
    nextInvitePayload.principalName = userData.principalName.trim().slice(0, 150);
  }
  if (typeof userData.principalNip === 'string' && userData.principalNip.trim()) {
    nextInvitePayload.principalNip = userData.principalNip.trim().slice(0, 40);
  }

  batch.set(doc(db, 'teacher_invites', newInviteId), nextInvitePayload);

  batch.update(userRef, {
    email: cleanEmail,
    inviteId: newInviteId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes('permission-denied') || msg.includes('already-exists')) {
      throw new Error(
        'Email baru tersebut sudah digunakan pada akun lain atau tidak diizinkan oleh sistem.'
      );
    }
    handleFirestoreError(err, OperationType.WRITE, `users/${params.uid}`);
  }

  let authVerificationSent = false;
  const fbUser = auth.currentUser;
  if (fbUser && fbUser.providerData.some((p) => p.providerId === 'password')) {
    try {
      await verifyBeforeUpdateEmail(fbUser, cleanEmail);
      authVerificationSent = true;
    } catch (err: any) {
      if (err?.code === 'auth/requires-recent-login') {
        try {
          await reauthenticateWithPopup(fbUser, googleProvider);
          await verifyBeforeUpdateEmail(fbUser, cleanEmail);
          authVerificationSent = true;
        } catch {
          // Firestore invite migration already succeeded for Google login
        }
      }
    }
  }

  await apiFetch('/api/auth/sync-email', {
    method: 'POST',
    body: JSON.stringify({ newEmail: cleanEmail }),
  }).catch(() => {});

  return { email: cleanEmail, authVerificationSent };
}

export async function getOwnPasswordStatus(): Promise<boolean> {
  const fbUser = auth.currentUser;
  const hasNative = Boolean(fbUser?.providerData?.some((p) => p.providerId === 'password'));
  if (hasNative) return true;
  try {
    const res = await apiFetch<{ configured: boolean }>('/api/auth/password-status');
    return Boolean(res?.configured);
  } catch {
    return false;
  }
}

export async function updateOwnPasswordAuth(params: {
  currentPassword?: string;
  newPassword: string;
}): Promise<{ mode: 'linked' | 'updated' }> {
  const newPass = params.newPassword;
  if (newPass.length < 6) {
    throw new Error('Password baru minimal harus 6 karakter.');
  }
  if (newPass.length > 128) {
    throw new Error('Password baru maksimal 128 karakter.');
  }

  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.email) {
    throw new Error('Sesi login tidak ditemukan. Silakan masuk kembali.');
  }

  // Simpan langsung ke layanan keamanan portal agar langsung aktif tanpa menunggu Admin/Firebase Console
  const portalRes = await apiFetch<{ ok: boolean; mode: 'linked' | 'updated' }>(
    '/api/auth/portal-password',
    {
      method: 'POST',
      body: JSON.stringify({
        currentPassword: params.currentPassword,
        newPassword: newPass,
      }),
    }
  );

  // Opsional: sinkronkan juga ke penyedia password Firebase jika diaktifkan di proyek
  const hasPasswordProvider = fbUser.providerData.some((p) => p.providerId === 'password');
  try {
    if (hasPasswordProvider) {
      if (params.currentPassword) {
        const cred = EmailAuthProvider.credential(fbUser.email, params.currentPassword);
        await reauthenticateWithCredential(fbUser, cred);
      }
      await updatePassword(fbUser, newPass);
    } else {
      const cred = EmailAuthProvider.credential(fbUser.email, newPass);
      await linkWithCredential(fbUser, cred);
    }
  } catch {
    // Password portal sudah tersimpan & aktif secara penuh di server aplikasi
  }

  return { mode: portalRes.mode };
}

export async function saveModulAjarDoc(params: {
  ownerId: string;
  ownerName: string;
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
  content: ModulAjarContent;
}): Promise<ModulAjarRecord> {
  const id = safeId('mod');
  const ownerId = auth.currentUser?.uid || params.ownerId;
  const phase = getPhaseFromGrade(params.gradeLevel);
  const cleanOwnerName = params.ownerName.trim().slice(0, 150) || 'Guru';
  const cleanSubject = params.subject.trim().slice(0, 150) || 'Umum';
  const cleanChapter = params.chapter.trim().slice(0, 300) || 'Materi Pokok';
  const cleanAcademicYear =
    params.academicYear.trim().length >= 4 ? params.academicYear.trim().slice(0, 20) : '2025/2026';
  const cleanSchoolName = params.schoolName.trim().slice(0, 200) || DEFAULT_SCHOOL_SETTINGS.schoolName;
  const cleanSchoolCity = (params.schoolCity || DEFAULT_SCHOOL_SETTINGS.schoolCity).trim().slice(0, 100);
  const cleanPrincipalName =
    params.principalName.trim().slice(0, 150) || DEFAULT_SCHOOL_SETTINGS.principalName;
  const cleanPrincipalNip = params.principalNip.trim().slice(0, 40);

  const normalizedContent: ModulAjarContent = stripUndefined({
    ...params.content,
    informasiUmum: {
      ...params.content.informasiUmum,
      namaPenyusun: params.content.informasiUmum?.namaPenyusun?.trim() || cleanOwnerName,
      institusi: cleanSchoolName,
      kota: cleanSchoolCity,
    },
  });

  const firestoreSafeContent = encodeModulContentForFirestore(normalizedContent);
  const nowIso = new Date().toISOString();

  const docData = {
    id,
    ownerId,
    ownerName: cleanOwnerName,
    subject: cleanSubject,
    gradeLevel: params.gradeLevel,
    phase,
    chapter: cleanChapter,
    meetingsCount: Math.max(1, Math.min(3, Math.round(params.meetingsCount))) as 1 | 2 | 3,
    academicYear: cleanAcademicYear,
    semester: params.semester,
    schoolName: cleanSchoolName,
    schoolCity: cleanSchoolCity,
    principalName: cleanPrincipalName,
    principalNip: cleanPrincipalNip,
    isExample: false,
    content: firestoreSafeContent,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'modules', id), docData);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `modules/${id}`);
  }

  return {
    id,
    ownerId: docData.ownerId,
    ownerName: docData.ownerName,
    subject: docData.subject,
    gradeLevel: docData.gradeLevel,
    phase: docData.phase,
    chapter: docData.chapter,
    meetingsCount: docData.meetingsCount,
    academicYear: docData.academicYear,
    semester: docData.semester,
    schoolName: docData.schoolName,
    schoolCity: docData.schoolCity,
    principalName: docData.principalName,
    principalNip: docData.principalNip,
    isExample: false,
    content: normalizedContent,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function deleteModulAjarDoc(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'modules', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `modules/${id}`);
  }
}

export async function saveCpAtpDoc(
  ownerId: string,
  item: CpAtpRecord,
  isAdminUser = false
): Promise<CpAtpRecord> {
  const effectiveOwnerId = auth.currentUser?.uid || ownerId;
  const baseDocId = item.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  let targetDocId = baseDocId;
  const nowIso = new Date().toISOString();

  try {
    let existing = await getDoc(doc(db, 'cp_atp', targetDocId));
    if (existing.exists() && existing.data()?.ownerId !== effectiveOwnerId && !isAdminUser) {
      targetDocId = `${baseDocId}_${effectiveOwnerId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 16)}`;
      existing = await getDoc(doc(db, 'cp_atp', targetDocId));
    }

    if (existing.exists()) {
      await updateDoc(doc(db, 'cp_atp', targetDocId), {
        bskapVersion: item.bskapVersion.slice(0, 200),
        cpUtama: item.cpUtama.slice(0, 5000),
        elemenList: stripUndefined(item.elemenList).slice(0, 20),
        atpItems: stripUndefined(item.atpItems).slice(0, 30),
        updatedBy: item.updatedBy.slice(0, 150),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'cp_atp', targetDocId), {
        id: targetDocId,
        ownerId: effectiveOwnerId,
        scope: 'school',
        subject: item.subject.slice(0, 150),
        phase: item.phase,
        gradeLevel: item.gradeLevel,
        bskapVersion: item.bskapVersion.slice(0, 200),
        cpUtama: item.cpUtama.slice(0, 5000),
        elemenList: stripUndefined(item.elemenList).slice(0, 20),
        atpItems: stripUndefined(item.atpItems).slice(0, 30),
        updatedBy: item.updatedBy.slice(0, 150),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `cp_atp/${targetDocId}`);
  }

  return { ...item, id: targetDocId, updatedAt: nowIso };
}

export async function saveKktpDoc(params: {
  ownerId: string;
  subject: string;
  gradeLevel: GradeLevel;
  academicYear: string;
  semester: SemesterType;
  pendekatan: 'Interval Nilai' | 'Deskripsi Kriteria' | 'Rubrik';
  batasTuntas: number;
  kriteria: KktpCriterion[];
}): Promise<KktpRecord> {
  const id = safeId('kktp');
  const effectiveOwnerId = auth.currentUser?.uid || params.ownerId;
  const nowIso = new Date().toISOString();
  const batasTuntas = Math.max(40, Math.min(100, Math.round(params.batasTuntas || 75)));
  const kriteria = stripUndefined(params.kriteria).slice(0, 30);

  try {
    await setDoc(doc(db, 'kktp_records', id), {
      id,
      ownerId: effectiveOwnerId,
      subject: params.subject.slice(0, 150),
      gradeLevel: params.gradeLevel,
      academicYear: params.academicYear.slice(0, 20),
      semester: params.semester,
      pendekatan: params.pendekatan,
      batasTuntas,
      kriteria,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `kktp_records/${id}`);
  }

  return {
    id,
    ownerId: effectiveOwnerId,
    subject: params.subject,
    gradeLevel: params.gradeLevel,
    academicYear: params.academicYear,
    semester: params.semester,
    pendekatan: params.pendekatan,
    batasTuntas,
    kriteria,
    updatedAt: nowIso,
  };
}

export async function addKaldikEventDoc(
  ownerId: string,
  ev: Omit<KaldikEvent, 'id' | 'monthIndex' | 'yearNum'> & {
    monthIndex?: number;
    yearNum?: number;
  }
): Promise<KaldikEvent> {
  const id = safeId('kal');
  const parsedDate = new Date(ev.startDate);
  const monthIndex = Math.max(
    1,
    Math.min(12, Math.round(ev.monthIndex || parsedDate.getMonth() + 1 || 7))
  );
  const yearNum = Math.max(
    2020,
    Math.min(2100, Math.round(ev.yearNum || parsedDate.getFullYear() || 2025))
  );
  const nonEffectiveWeeks = Math.max(0, Math.min(10, Math.round(ev.nonEffectiveWeeks || 0)));

  try {
    await setDoc(doc(db, 'kaldik_events', id), {
      id,
      ownerId,
      scope: 'school',
      academicYear: ev.academicYear.slice(0, 20),
      semester: ev.semester,
      monthIndex,
      yearNum,
      title: ev.title.trim().slice(0, 200),
      category: ev.category,
      startDate: ev.startDate.slice(0, 20),
      endDate: ev.endDate.slice(0, 20),
      nonEffectiveWeeks,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `kaldik_events/${id}`);
  }

  return {
    id,
    academicYear: ev.academicYear,
    semester: ev.semester,
    monthIndex,
    yearNum,
    title: ev.title.trim(),
    category: ev.category,
    startDate: ev.startDate,
    endDate: ev.endDate,
    nonEffectiveWeeks,
  };
}

export async function autoPopulateKaldikDocs(
  ownerId: string,
  academicYear: string,
  currentEvents: KaldikEvent[],
  isAdminUser = false
): Promise<KaldikEvent[]> {
  const yearSlug = academicYear.replace(/[^a-zA-Z0-9]/g, '_');
  const idScope = isAdminUser ? yearSlug : `${yearSlug}_${ownerId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 12)}`;
  const generated = buildDefaultKaldikEvents(academicYear).map((ev, idx) => ({
    ...ev,
    id: `kal_${idScope}_${idx + 1}`,
  }));

  try {
    const existingSnap = await getDocs(
      query(collection(db, 'kaldik_events'), where('scope', '==', 'school'))
    );
    const batch = writeBatch(db);
    const deletedIds = new Set<string>();
    existingSnap.docs.forEach((docSnap) => {
      const d = docSnap.data();
      if (d.academicYear === academicYear && (isAdminUser || d.ownerId === ownerId)) {
        batch.delete(docSnap.ref);
        deletedIds.add(docSnap.id);
      }
    });

    for (const ev of generated) {
      batch.set(doc(db, 'kaldik_events', ev.id), {
        id: ev.id,
        ownerId,
        scope: 'school',
        academicYear: ev.academicYear,
        semester: ev.semester,
        monthIndex: ev.monthIndex,
        yearNum: ev.yearNum,
        title: ev.title,
        category: ev.category,
        startDate: ev.startDate,
        endDate: ev.endDate,
        nonEffectiveWeeks: ev.nonEffectiveWeeks,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    const remaining = existingSnap.docs
      .filter((docSnap) => !deletedIds.has(docSnap.id))
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          academicYear: String(d.academicYear),
          semester: (d.semester === 'Genap' ? 'Genap' : 'Ganjil') as SemesterType,
          monthIndex: Number(d.monthIndex) || 1,
          yearNum: Number(d.yearNum) || 2025,
          title: String(d.title),
          category: d.category || 'kegiatan_sekolah',
          startDate: String(d.startDate),
          endDate: String(d.endDate),
          nonEffectiveWeeks: Number(d.nonEffectiveWeeks) || 0,
        } as KaldikEvent;
      });
    return [...remaining, ...generated];
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'kaldik_events');
  }

  return [
    ...currentEvents.filter((e) => e.academicYear !== academicYear),
    ...generated,
  ];
}

export async function deleteKaldikEventDoc(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'kaldik_events', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `kaldik_events/${id}`);
  }
}

export async function addStudentDoc(params: {
  ownerId: string;
  name: string;
  nisn: string;
  className: string;
  gender: 'L' | 'P';
}): Promise<StudentRecord> {
  const id = safeId('stu');
  const nisn =
    params.nisn.trim().slice(0, 30) ||
    String(Math.floor(1000000000 + Math.random() * 8999999999));
  const name = params.name.trim().slice(0, 150);
  const className = params.className.trim().slice(0, 30) || 'X-1';

  try {
    await setDoc(doc(db, 'students', id), {
      id,
      ownerId: params.ownerId,
      nisn,
      name,
      className,
      gender: params.gender,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `students/${id}`);
  }

  return {
    id,
    ownerId: params.ownerId,
    nisn,
    name,
    className,
    gender: params.gender,
  };
}

export async function autoSeedClassStudentsDocs(
  ownerId: string,
  className: string
): Promise<StudentRecord[]> {
  const names: [string, 'L' | 'P'][] = [
    ['Aditya Pratama', 'L'],
    ['Bella Saphira Putri', 'P'],
    ['Cahyo Nugroho', 'L'],
    ['Dinda Ayu Lestari', 'P'],
    ['Erlangga Putra', 'L'],
    ['Fitriani Rahmawati', 'P'],
    ['Gilang Ramadhan', 'L'],
    ['Hana Safira', 'P'],
  ];

  const batch = writeBatch(db);
  const created: StudentRecord[] = [];
  names.forEach(([nm, gender], idx) => {
    const stuId = safeId(`stu_${className.replace(/[^a-zA-Z0-9]/g, '')}_${idx}`);
    const nisn = `009${Math.floor(1000000 + Math.random() * 8999999)}`;
    batch.set(doc(db, 'students', stuId), {
      id: stuId,
      ownerId,
      nisn,
      name: nm,
      className,
      gender,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    created.push({ id: stuId, ownerId, nisn, name: nm, className, gender });
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'students');
  }
  return created;
}

export async function deleteStudentDoc(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'students', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `students/${id}`);
  }
}

export async function saveAttendanceSessionDoc(params: {
  ownerId: string;
  id?: string;
  className: string;
  subject: string;
  meetingDate: string;
  meetingNo: number;
  topic: string;
  records: Record<string, 'H' | 'S' | 'I' | 'A'>;
}): Promise<AttendanceSession> {
  const id = (params.id || safeId('att')).replace(/[^a-zA-Z0-9_-]/g, '_');
  const nowIso = new Date().toISOString();
  const meetingNo = Math.max(1, Math.min(200, Math.round(params.meetingNo || 1)));

  try {
    const existing = await getDoc(doc(db, 'attendance_sessions', id));
    if (existing.exists()) {
      await updateDoc(doc(db, 'attendance_sessions', id), {
        className: params.className.slice(0, 30),
        subject: params.subject.slice(0, 150),
        meetingDate: params.meetingDate.slice(0, 20),
        meetingNo,
        topic: params.topic.slice(0, 250),
        records: params.records,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'attendance_sessions', id), {
        id,
        ownerId: params.ownerId,
        className: params.className.slice(0, 30),
        subject: params.subject.slice(0, 150),
        meetingDate: params.meetingDate.slice(0, 20),
        meetingNo,
        topic: params.topic.slice(0, 250),
        records: params.records,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `attendance_sessions/${id}`);
  }

  return {
    id,
    ownerId: params.ownerId,
    className: params.className,
    subject: params.subject,
    meetingDate: params.meetingDate,
    meetingNo,
    topic: params.topic,
    records: params.records,
    updatedAt: nowIso,
  };
}

export async function saveGradeSheetDoc(
  ownerId: string,
  sheet: GradeSheetRecord
): Promise<GradeSheetRecord> {
  const id = (sheet.id || safeId('grd')).replace(/[^a-zA-Z0-9_-]/g, '_');
  const nowIso = new Date().toISOString();
  const kktpThreshold = Math.max(40, Math.min(100, Math.round(sheet.kktpThreshold || 75)));
  const rows = stripUndefined(sheet.rows).slice(0, 100);

  try {
    const existing = await getDoc(doc(db, 'grade_sheets', id));
    if (existing.exists()) {
      await updateDoc(doc(db, 'grade_sheets', id), {
        className: sheet.className.slice(0, 30),
        subject: sheet.subject.slice(0, 150),
        academicYear: sheet.academicYear.slice(0, 20),
        semester: sheet.semester,
        kktpThreshold,
        rows,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'grade_sheets', id), {
        id,
        ownerId,
        className: sheet.className.slice(0, 30),
        subject: sheet.subject.slice(0, 150),
        academicYear: sheet.academicYear.slice(0, 20),
        semester: sheet.semester,
        kktpThreshold,
        rows,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `grade_sheets/${id}`);
  }

  return {
    ...sheet,
    id,
    ownerId,
    kktpThreshold,
    rows,
    updatedAt: nowIso,
  };
}

export async function saveExamPackageDoc(
  ownerId: string,
  exam: ExamPackageRecord
): Promise<ExamPackageRecord> {
  const id = (exam.id || safeId('exam')).replace(/[^a-zA-Z0-9_-]/g, '_');
  const effectiveOwnerId = auth.currentUser?.uid || ownerId;
  const nowIso = new Date().toISOString();

  try {
    await setDoc(doc(db, 'exam_packages', id), {
      id,
      ownerId: effectiveOwnerId,
      subject: exam.subject.slice(0, 150),
      gradeLevel: exam.gradeLevel,
      academicYear: exam.academicYear.slice(0, 20),
      semester: exam.semester,
      examType: exam.examType,
      title: exam.title.slice(0, 300),
      chapter: exam.chapter.slice(0, 300),
      kisiKisi: stripUndefined(exam.kisiKisi).slice(0, 30),
      literacyPassages: stripUndefined(exam.literacyPassages).slice(0, 10),
      trueFalseItems: stripUndefined(exam.trueFalseItems).slice(0, 30),
      matchingItems: stripUndefined(exam.matchingItems).slice(0, 30),
      essayItems: stripUndefined(exam.essayItems).slice(0, 20),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `exam_packages/${id}`);
  }

  return {
    ...exam,
    id,
    ownerId: effectiveOwnerId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function deleteExamPackageDoc(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'exam_packages', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `exam_packages/${id}`);
  }
}

// ========== ADMIN: USER & TEACHER INVITE MANAGEMENT ==========

export interface ManagedTeacherEntry {
  id: string; // uid if claimed, or inviteId if pending
  uid?: string;
  inviteId?: string;
  name: string;
  email: string;
  nip: string;
  subject: string;
  schoolName?: string;
  schoolCity?: string;
  principalName?: string;
  principalNip?: string;
  role: UserRole;
  permissions: FeaturePermission[];
  status: UserStatus;
  claimed: boolean;
  createdAt: string;
}

export async function activateModulAjarForAllTeachers(): Promise<number> {
  let updatedCount = 0;
  try {
    const [usersSnap, invitesSnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'teacher_invites')),
    ]);

    const updates: Promise<void>[] = [];

    usersSnap.docs.forEach((docSnap) => {
      const d = docSnap.data();
      const rawPerms = Array.isArray(d.permissions) ? d.permissions : [];
      if (!rawPerms.includes('modul_ajar')) {
        updatedCount += 1;
        updates.push(
          updateDoc(doc(db, 'users', docSnap.id), {
            permissions: normalizePermissions(rawPerms),
            updatedAt: serverTimestamp(),
          })
        );
      }
    });

    invitesSnap.docs.forEach((docSnap) => {
      const d = docSnap.data();
      const rawPerms = Array.isArray(d.permissions) ? d.permissions : [];
      if (!rawPerms.includes('modul_ajar')) {
        updatedCount += 1;
        updates.push(
          updateDoc(doc(db, 'teacher_invites', docSnap.id), {
            permissions: normalizePermissions(rawPerms),
            updatedAt: serverTimestamp(),
          })
        );
      }
    });

    if (updates.length > 0) {
      await Promise.all(updates);
    }
    return updatedCount;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'users/teacher_invites');
  }
}

export async function listManagedUsers(): Promise<ManagedTeacherEntry[]> {
  try {
    await activateModulAjarForAllTeachers().catch(() => 0);

    const [usersSnap, invitesSnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'teacher_invites')),
    ]);

    const byEmail = new Map<string, ManagedTeacherEntry>();

    invitesSnap.docs.forEach((docSnap) => {
      const d = docSnap.data();
      const email = String(d.email || '').toLowerCase();
      byEmail.set(email, {
        id: docSnap.id,
        inviteId: docSnap.id,
        name: String(d.name || ''),
        email,
        nip: String(d.nip || ''),
        subject: String(d.subject || ''),
        schoolName: typeof d.schoolName === 'string' && d.schoolName.trim() ? d.schoolName.trim() : undefined,
        schoolCity: typeof d.schoolCity === 'string' && d.schoolCity.trim() ? d.schoolCity.trim() : undefined,
        principalName: typeof d.principalName === 'string' && d.principalName.trim() ? d.principalName.trim() : undefined,
        principalNip: typeof d.principalNip === 'string' ? d.principalNip.trim() : undefined,
        role: d.role === 'admin' ? 'admin' : 'guru',
        permissions: normalizePermissions(d.permissions),
        status: d.status === 'suspended' ? 'suspended' : 'active',
        claimed: false,
        createdAt: tsToIso(d.createdAt),
      });
    });

    usersSnap.docs.forEach((docSnap) => {
      const d = docSnap.data();
      const email = String(d.email || '').toLowerCase();
      const existing = byEmail.get(email);
      byEmail.set(email, {
        id: docSnap.id,
        uid: docSnap.id,
        inviteId: d.inviteId || existing?.inviteId,
        name: String(d.name || ''),
        email,
        nip: String(d.nip || ''),
        subject: String(d.subject || ''),
        schoolName:
          typeof d.schoolName === 'string' && d.schoolName.trim()
            ? d.schoolName.trim()
            : existing?.schoolName,
        schoolCity:
          typeof d.schoolCity === 'string' && d.schoolCity.trim()
            ? d.schoolCity.trim()
            : existing?.schoolCity,
        principalName:
          typeof d.principalName === 'string' && d.principalName.trim()
            ? d.principalName.trim()
            : existing?.principalName,
        principalNip:
          typeof d.principalNip === 'string' ? d.principalNip.trim() : existing?.principalNip,
        role: d.role === 'admin' ? 'admin' : 'guru',
        permissions: normalizePermissions(d.permissions),
        status: d.status === 'suspended' ? 'suspended' : 'active',
        claimed: true,
        createdAt: tsToIso(d.createdAt),
      });
    });

    return Array.from(byEmail.values()).sort((a, b) => {
      if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users/teacher_invites');
  }
}

export async function createTeacherInviteDoc(params: {
  adminUid: string;
  name: string;
  email: string;
  nip: string;
  subject: string;
  schoolName?: string;
  schoolCity?: string;
  principalName?: string;
  principalNip?: string;
  role: UserRole;
  permissions: FeaturePermission[];
}): Promise<ManagedTeacherEntry> {
  const email = params.email.trim().toLowerCase();
  const inviteId = await emailToInviteId(email);
  const nowIso = new Date().toISOString();

  const normalizedPerms = normalizePermissions(params.permissions);
  const payload: Record<string, any> = {
    email,
    name: params.name.trim().slice(0, 150),
    nip: params.nip.trim().slice(0, 40),
    subject: params.subject.trim().slice(0, 150) || GENERAL_SUBJECTS[0].name,
    role: params.role,
    permissions: normalizedPerms.slice(0, 5),
    status: 'active',
    createdBy: params.adminUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.schoolName?.trim()) {
    payload.schoolName = params.schoolName.trim().slice(0, 200);
  }
  if (params.schoolCity?.trim()) {
    payload.schoolCity = params.schoolCity.trim().slice(0, 100);
  }
  if (params.principalName?.trim()) {
    payload.principalName = params.principalName.trim().slice(0, 150);
  }
  if (params.principalNip?.trim()) {
    payload.principalNip = params.principalNip.trim().slice(0, 40);
  }

  try {
    const existing = await getDoc(doc(db, 'teacher_invites', inviteId));
    if (existing.exists()) {
      throw new Error('Email Google tersebut sudah terdaftar pada daftar akun.');
    }

    await setDoc(doc(db, 'teacher_invites', inviteId), payload);
  } catch (err) {
    if (err instanceof Error && err.message.includes('sudah terdaftar')) throw err;
    handleFirestoreError(err, OperationType.CREATE, `teacher_invites/${inviteId}`);
  }

  return {
    id: inviteId,
    inviteId,
    name: params.name.trim(),
    email,
    nip: params.nip.trim(),
    subject: params.subject.trim(),
    schoolName: params.schoolName?.trim() || undefined,
    schoolCity: params.schoolCity?.trim() || undefined,
    principalName: params.principalName?.trim() || undefined,
    principalNip: params.principalNip?.trim() || undefined,
    role: params.role,
    permissions: normalizedPerms,
    status: 'active',
    claimed: false,
    createdAt: nowIso,
  };
}

export async function updateManagedUserDoc(
  entry: ManagedTeacherEntry,
  updates: {
    status?: UserStatus;
    permissions?: FeaturePermission[];
    role?: UserRole;
  }
): Promise<ManagedTeacherEntry> {
  const nextStatus = updates.status || entry.status;
  const nextPermissions = normalizePermissions(updates.permissions || entry.permissions);
  const nextRole = updates.role || entry.role;

  try {
    if (entry.uid) {
      await updateDoc(doc(db, 'users', entry.uid), {
        status: nextStatus,
        permissions: nextPermissions,
        role: nextRole,
        updatedAt: serverTimestamp(),
      });
    }
    const invId = entry.inviteId || (await emailToInviteId(entry.email));
    const invSnap = await getDoc(doc(db, 'teacher_invites', invId));
    if (invSnap.exists()) {
      await updateDoc(doc(db, 'teacher_invites', invId), {
        status: nextStatus,
        permissions: nextPermissions,
        role: nextRole,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${entry.uid || entry.id}`);
  }

  return {
    ...entry,
    status: nextStatus,
    permissions: nextPermissions,
    role: nextRole,
  };
}

export async function deleteManagedUserDoc(entry: ManagedTeacherEntry): Promise<void> {
  if (isBootstrappedAdminEmail(entry.email)) {
    throw new Error('Akun Admin Utama tidak dapat dihapus.');
  }
  try {
    if (entry.uid) {
      await deleteDoc(doc(db, 'users', entry.uid));
    }
    const invId = entry.inviteId || (await emailToInviteId(entry.email));
    const invSnap = await getDoc(doc(db, 'teacher_invites', invId));
    if (invSnap.exists()) {
      await deleteDoc(doc(db, 'teacher_invites', invId));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${entry.uid || entry.id}`);
  }
}

// Re-export helpers for non-AI fallback generation
export { buildExampleModulAjar, getPhaseFromGrade, getSubjectMeta };
