import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

interface PasswordRecord {
  uid: string;
  email: string;
  salt: string;
  password_hash: string;
  updated_at: string;
}

interface PasswordStoreFile {
  records: PasswordRecord[];
}

let cachedStorePath: string | null = null;

function resolveStorePath(): string {
  if (cachedStorePath) return cachedStorePath;

  const candidates = [
    path.resolve(process.cwd(), 'data', 'portal_passwords.json'),
    path.join(os.tmpdir(), 'simpa-merdeka', 'portal_passwords.json'),
  ];

  for (const candidate of candidates) {
    try {
      const dir = path.dirname(candidate);
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      cachedStorePath = candidate;
      return candidate;
    } catch {
      // Fallback ke direktori temp jika sistem berkas aplikasi bersifat read-only
    }
  }

  cachedStorePath = candidates[1];
  return cachedStorePath;
}

function readRecords(): PasswordRecord[] {
  const filePath = resolveStorePath();
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw.trim()) return [];
    const parsed = JSON.parse(raw) as Partial<PasswordStoreFile>;
    return Array.isArray(parsed.records) ? parsed.records : [];
  } catch {
    return [];
  }
}

function writeRecords(records: PasswordRecord[]): void {
  const filePath = resolveStorePath();
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify({ records }, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeCompareHex(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getPortalPasswordStatus(uid: string, email: string): {
  configured: boolean;
  updatedAt?: string;
} {
  const cleanEmail = email.trim().toLowerCase();
  const records = readRecords();
  const row = records.find((r) => r.uid === uid || r.email === cleanEmail);

  if (!row) {
    return { configured: false };
  }
  return { configured: true, updatedAt: row.updated_at };
}

export function upsertPortalPassword(params: {
  uid: string;
  email: string;
  newPassword: string;
  currentPassword?: string;
}): { mode: 'linked' | 'updated' } {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Email akun tidak valid.');
  }
  if (params.newPassword.length < 6) {
    throw new Error('Password baru minimal harus 6 karakter.');
  }
  if (params.newPassword.length > 128) {
    throw new Error('Password baru maksimal 128 karakter.');
  }

  const records = readRecords();
  const existing = records.find((r) => r.uid === params.uid || r.email === cleanEmail);

  if (existing && params.currentPassword) {
    const candidateHash = hashPassword(params.currentPassword, existing.salt);
    if (!safeCompareHex(candidateHash, existing.password_hash)) {
      throw new Error('Password saat ini tidak sesuai.');
    }
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(params.newPassword, salt);
  const nowIso = new Date().toISOString();

  const filtered = records.filter((r) => r.uid !== params.uid && r.email !== cleanEmail);
  filtered.push({
    uid: params.uid,
    email: cleanEmail,
    salt,
    password_hash: passwordHash,
    updated_at: nowIso,
  });

  writeRecords(filtered);
  return { mode: existing ? 'updated' : 'linked' };
}

export function syncPortalPasswordEmail(uid: string, newEmail: string): void {
  const cleanEmail = newEmail.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) return;

  const records = readRecords();
  const nowIso = new Date().toISOString();
  let changed = false;

  const next = records
    .filter((r) => !(r.email === cleanEmail && r.uid !== uid))
    .map((r) => {
      if (r.uid === uid) {
        changed = true;
        return { ...r, email: cleanEmail, updated_at: nowIso };
      }
      return r;
    });

  if (changed) {
    writeRecords(next);
  }
}

const attemptMap = new Map<string, { count: number; resetAt: number }>();
const MAX_VERIFY_ATTEMPTS = 10;
const WINDOW_MS = 5 * 60 * 1000;

export function verifyPortalPassword(params: {
  email: string;
  password: string;
  clientIp: string;
}): { ok: true; email: string } | { ok: false; status: number; error: string } {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@') || !params.password) {
    return {
      ok: false,
      status: 400,
      error: 'Masukkan email dan password Anda terlebih dahulu.',
    };
  }

  const rateKey = `${params.clientIp}|${cleanEmail}`;
  const now = Date.now();
  const entry = attemptMap.get(rateKey);
  if (entry && entry.resetAt > now && entry.count >= MAX_VERIFY_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      error: 'Terlalu banyak percobaan login gagal. Silakan tunggu beberapa menit lalu coba lagi.',
    };
  }

  const recordFailure = () => {
    const curr = attemptMap.get(rateKey);
    if (!curr || curr.resetAt <= now) {
      attemptMap.set(rateKey, { count: 1, resetAt: now + WINDOW_MS });
    } else {
      attemptMap.set(rateKey, { count: curr.count + 1, resetAt: curr.resetAt });
    }
  };

  const records = readRecords();
  const row = records.find((r) => r.email === cleanEmail);

  if (!row) {
    recordFailure();
    return {
      ok: false,
      status: 401,
      error:
        'Password untuk email ini belum diatur di portal. Silakan masuk lewat Akun Google terlebih dahulu lalu buat password di menu Profil, Email & Password.',
    };
  }

  const candidateHash = hashPassword(params.password, row.salt);
  if (!safeCompareHex(candidateHash, row.password_hash)) {
    recordFailure();
    return {
      ok: false,
      status: 401,
      error: 'Email atau password tidak sesuai. Silakan periksa kembali password Anda.',
    };
  }

  attemptMap.delete(rateKey);
  return { ok: true, email: row.email };
}
