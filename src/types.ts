export type UserRole = 'admin' | 'guru';
export type UserStatus = 'active' | 'suspended';

export type FeaturePermission =
  | 'modul_ajar'
  | 'cp_atp'
  | 'kktp_kaldik'
  | 'absen_nilai'
  | 'bank_soal';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  nip: string;
  subject: string;
  schoolName?: string;
  schoolAddress?: string;
  schoolCity?: string;
  principalName?: string;
  principalNip?: string;
  role: UserRole;
  permissions: FeaturePermission[];
  mustChangePassword: boolean;
  status: UserStatus;
  isPermanent: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SchoolSettings {
  schoolName: string;
  schoolAddress: string;
  schoolCity: string;
  principalName: string;
  principalNip: string;
  defaultAcademicYear: string;
  defaultSemester: 'Ganjil' | 'Genap';
  lastSyncDate: string;
  adminDisplayName?: string;
  adminPhotoDataUrl?: string;
}

export type GradeLevel = 'X' | 'XI' | 'XII';
export type PhaseType = 'E' | 'F';
export type SemesterType = 'Ganjil' | 'Genap';

export interface MeetingStep {
  pertemuanKe: number;
  topikPertemuan: string;
  pendahuluan: string[];
  kegiatanInti: string[];
  penutup: string[];
  alokasiWaktu: string;
}

export interface ModulAttachment {
  nomor: number;
  judul: string;
  subjudul: string;
  pengantar: string;
  bagianUtama: {
    judulBagian: string;
    isi: string[];
    tabel?: {
      header: string[];
      rows: string[][];
    };
  }[];
  catatanPenutup: string;
}

export interface ModulAjarContent {
  informasiUmum: {
    namaPenyusun: string;
    nipPenyusun: string;
    institusi: string;
    kota?: string;
    tahunPelajaran: string;
    jenjang: string;
    kelas: GradeLevel;
    fase: PhaseType;
    semester: SemesterType;
    mataPelajaran: string;
    babMateri: string;
    jumlahPertemuan: 1 | 2 | 3;
    alokasiWaktu: string;
    kompetensiAwal: string;
    profilPelajarPancasila: string[];
    saranaPrasarana: string[];
    mediaPembelajaran: string[];
    targetPesertaDidik: string;
    modelPembelajaran: string;
  };
  kompetensiInti: {
    capaianPembelajaran: string;
    tujuanPembelajaran: string[];
    alurTujuanPembelajaran: string[];
    pemahamanBermakna: string;
    pertanyaanPemantik: string[];
    persiapanPembelajaran: string[];
    kegiatanPembelajaran: MeetingStep[];
    asesmenRingkas: {
      diagnostik: string;
      formatif: string;
      sumatif: string;
    };
    pengayaanRemedialRingkas: string;
    refleksiSingkat: string;
    glosarium?: { istilah: string; definisi: string }[];
    daftarPustaka?: string[];
    panduanSumberRujukan?: string;
  };
  lampiran: ModulAttachment[]; // Selalu tepat 8 Lampiran penuh 1 halaman masing-masing (Glosarium & Daftar Pustaka di Modul Inti Bagian E)
}

export interface ModulAjarRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  subject: string;
  gradeLevel: GradeLevel;
  phase: PhaseType;
  chapter: string;
  meetingsCount: 1 | 2 | 3;
  academicYear: string;
  semester: SemesterType;
  schoolName: string;
  schoolCity?: string;
  principalName: string;
  principalNip: string;
  isExample: boolean;
  content: ModulAjarContent;
  createdAt: string;
  updatedAt: string;
}

export interface AtpItem {
  kode: string;
  elemen: string;
  tujuanPembelajaran: string;
  materiPokok: string;
  jp: number;
  semester: SemesterType;
  profilPancasila: string;
}

export interface CpAtpRecord {
  id: string;
  subject: string;
  phase: PhaseType;
  gradeLevel: GradeLevel;
  bskapVersion: string;
  cpUtama: string;
  elemenList: {
    namaElemen: string;
    capaianElemen: string;
  }[];
  atpItems: AtpItem[];
  updatedBy: string;
  updatedAt: string;
}

export interface KktpCriterion {
  kodeTp: string;
  tujuanPembelajaran: string;
  perluBimbingan: string;
  cukup: string;
  baik: string;
  sangatBaik: string;
  intervalKetuntasan: string;
}

export interface KktpRecord {
  id: string;
  ownerId: string;
  subject: string;
  gradeLevel: GradeLevel;
  academicYear: string;
  semester: SemesterType;
  pendekatan: 'Interval Nilai' | 'Deskripsi Kriteria' | 'Rubrik';
  batasTuntas: number;
  kriteria: KktpCriterion[];
  updatedAt: string;
}

export interface KaldikEvent {
  id: string;
  academicYear: string;
  semester: SemesterType;
  monthIndex: number; // 1-12
  yearNum: number;
  title: string;
  category: 'efektif' | 'libur_nasional' | 'ujian' | 'kegiatan_sekolah' | 'libur_semester';
  startDate: string;
  endDate: string;
  nonEffectiveWeeks: number;
}

export interface StudentRecord {
  id: string;
  ownerId: string;
  nisn: string;
  name: string;
  className: string;
  gender: 'L' | 'P';
}

export type AttendanceStatus = 'H' | 'S' | 'I' | 'A';

export interface AttendanceSession {
  id: string;
  ownerId: string;
  className: string;
  subject: string;
  meetingDate: string;
  meetingNo: number;
  topic: string;
  records: Record<string, AttendanceStatus>;
  updatedAt: string;
}

export interface StudentScoreRow {
  studentId: string;
  studentName: string;
  nisn: string;
  formatif1: number;
  formatif2: number;
  formatif3: number;
  sumatifMateri: number;
  sts: number;
  sas: number;
}

export interface GradeSheetRecord {
  id: string;
  ownerId: string;
  className: string;
  subject: string;
  academicYear: string;
  semester: SemesterType;
  kktpThreshold: number;
  rows: StudentScoreRow[];
  updatedAt: string;
}

export interface KisiKisiRow {
  no: number;
  tujuanPembelajaran: string;
  materi: string;
  indikatorSoal: string;
  levelKognitif: 'L1 (C1-C2)' | 'L2 (C3)' | 'L3 (C4-C6)';
  bentukSoal: 'Pilihan Ganda Literasi' | 'Benar / Salah' | 'Menjodohkan' | 'Esai / Uraian';
  nomorSoal: string;
}

export interface LiteracyQuestionItem {
  nomor: number;
  pertanyaan: string;
  opsi: {
    A: string;
    B: string;
    C: string;
    D: string;
    E: string;
  };
  kunci: 'A' | 'B' | 'C' | 'D' | 'E';
  pembahasan: string;
}

export interface LiteracyPassageGroup {
  judulTeks: string;
  teksBacaan: string;
  sumber: string;
  soal: LiteracyQuestionItem[]; // Tepat 3 soal PG A-E per teks bacaan
}

export interface TrueFalseItem {
  nomor: number;
  pernyataan: string;
  kunci: 'Benar' | 'Salah';
  alasan: string;
}

export interface MatchingItem {
  nomor: number;
  premisKiri: string;
  pilihanKanan: string;
  hurufKunci: string;
}

export interface EssayItem {
  nomor: number;
  pertanyaan: string;
  pedomanJawaban: string;
  skorMaksimal: number;
}

export interface ExamPackageRecord {
  id: string;
  ownerId: string;
  subject: string;
  gradeLevel: GradeLevel;
  academicYear: string;
  semester: SemesterType;
  examType: 'harian' | 'sumatif';
  title: string;
  chapter: string;
  kisiKisi: KisiKisiRow[];
  literacyPassages: LiteracyPassageGroup[];
  trueFalseItems: TrueFalseItem[]; // 10 soal B/S
  matchingItems: MatchingItem[]; // 10 soal menjodohkan
  essayItems: EssayItem[]; // 5 soal esai
  createdAt: string;
  updatedAt: string;
}
