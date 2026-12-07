import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import { getSubjectMeta } from './src/data/curriculumCatalog.ts';
import {
  AiServiceError,
  generateExamPackageWithAI,
  generateKktpWithAI,
  generateModulAjarWithAI,
  syncCpAtpWithAI,
} from './src/server/aiService.ts';
import {
  getPortalPasswordStatus,
  syncPortalPasswordEmail,
  upsertPortalPassword,
  verifyPortalPassword,
} from './src/server/portalAuthStore.ts';
import type { GradeLevel, SemesterType } from './src/types.ts';

if (getApps().length === 0) {
  initializeApp({ projectId: firebaseConfig.projectId });
}
const adminAuth = getAuth();

interface AuthenticatedRequest extends Request {
  firebaseUser?: DecodedIdToken;
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({
      error: 'Sesi login tidak ditemukan. Silakan masuk kembali dengan akun Google Anda.',
    });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email || decoded.email_verified !== true) {
      res.status(403).json({ error: 'Email akun Google belum terverifikasi.' });
      return;
    }
    req.firebaseUser = decoded;
    next();
  } catch {
    res.status(401).json({
      error: 'Token sesi tidak valid atau telah kedaluwarsa. Silakan muat ulang atau masuk kembali.',
    });
  }
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // ========== PERMANENT APP LINK & CLOUD METADATA ==========
  app.get('/api/app-link', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
    const envUrl =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL' ? process.env.APP_URL : '';
    const forwardedProto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
    const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || 'localhost:3000';
    const liveOrigin = `${forwardedProto}://${host}`;
    const rawUrl = (liveOrigin.includes('ais-pre-') ? liveOrigin : envUrl || liveOrigin).replace(
      /\/$/,
      ''
    );
    const permanentUrl = rawUrl.startsWith('https://ais-dev-')
      ? rawUrl.replace('https://ais-dev-', 'https://ais-pre-')
      : rawUrl;
    const shortUrl =
      permanentUrl === 'https://ais-pre-hjhthjligvxet56hkndmxf-895760181565.asia-northeast1.run.app'
        ? 'https://is.gd/x7sNUj'
        : process.env.SHORT_APP_URL || '';

    res.json({
      permanentUrl,
      shortUrl,
      liveOrigin,
      autoUpdateEnabled: true,
      lastSyncDate: new Date().toISOString(),
      curriculumStandard: 'Kurikulum Merdeka BSKAP Terbaru (Cloud Sync Firebase)',
    });
  });

  // ========== PORTAL PASSWORD AUTH ROUTES (ACTIVE WITHOUT CONSOLE PROVIDER) ==========
  app.get(
    '/api/auth/password-status',
    requireFirebaseAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const uid = req.firebaseUser!.uid;
      const email = req.firebaseUser!.email || '';
      const status = getPortalPasswordStatus(uid, email);
      res.json(status);
    }
  );

  app.post(
    '/api/auth/portal-password',
    requireFirebaseAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const uid = req.firebaseUser!.uid;
      const email = req.firebaseUser!.email || '';
      const newPassword = String(req.body?.newPassword || '');
      const currentPassword =
        typeof req.body?.currentPassword === 'string' && req.body.currentPassword.length > 0
          ? req.body.currentPassword
          : undefined;

      try {
        const result = upsertPortalPassword({
          uid,
          email,
          newPassword,
          currentPassword,
        });
        res.json({ ok: true, mode: result.mode });
      } catch (err: any) {
        res.status(400).json({ error: err?.message || 'Gagal menyimpan password akun.' });
      }
    }
  );

  app.post(
    '/api/auth/sync-email',
    requireFirebaseAuth,
    (req: AuthenticatedRequest, res: Response) => {
      const uid = req.firebaseUser!.uid;
      const newEmail = String(req.body?.newEmail || '').trim().toLowerCase();
      if (!newEmail || !newEmail.includes('@')) {
        res.status(400).json({ error: 'Format email tidak valid.' });
        return;
      }
      syncPortalPasswordEmail(uid, newEmail);
      res.json({ ok: true });
    }
  );

  app.post('/api/auth/verify-portal-password', (req: Request, res: Response) => {
    const email = String(req.body?.email || '');
    const password = String(req.body?.password || '');
    const result = verifyPortalPassword({
      email,
      password,
      clientIp: getClientIp(req),
    });
    if (result.ok === false) {
      res.status(result.status).json({ verified: false, error: result.error });
      return;
    }
    res.json({ verified: true, email: result.email });
  });

  // ========== AI CAPABILITY & GENERATION ROUTES (PROTECTED BY FIREBASE ID TOKEN) ==========
  app.get('/api/ai/status', requireFirebaseAuth, (_req: AuthenticatedRequest, res: Response) => {
    const aiConfigured =
      Boolean(process.env.GEMINI_API_KEY) && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY';
    res.json({ aiConfigured });
  });

  app.post(
    '/api/ai/modul-ajar',
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const subject = String(req.body?.subject || 'Bahasa Indonesia');
      const gradeLevel = (['X', 'XI', 'XII'].includes(req.body?.gradeLevel)
        ? req.body.gradeLevel
        : 'X') as GradeLevel;
      const meta = getSubjectMeta(subject);
      const chapter = String(req.body?.chapter || meta.chapters[gradeLevel][0]);
      const meetingsCount = ([1, 2, 3].includes(Number(req.body?.meetingsCount))
        ? Number(req.body.meetingsCount)
        : 2) as 1 | 2 | 3;
      const academicYear = String(req.body?.academicYear || '2025/2026');
      const semester = (req.body?.semester === 'Genap' ? 'Genap' : 'Ganjil') as SemesterType;
      const schoolName = String(req.body?.schoolName || 'SMA / SMK Negeri Nusantara');
      const schoolCity = String(req.body?.schoolCity || 'Jakarta');
      const principalName = String(req.body?.principalName || 'Drs. H. Ahmad Fauzi, M.Pd.');
      const principalNip = String(req.body?.principalNip || '');
      const teacherName = String(
        req.body?.teacherName || req.firebaseUser?.name || req.firebaseUser?.email || 'Guru Mapel'
      );
      const teacherNip = String(req.body?.teacherNip || '');
      const mediaList =
        Array.isArray(req.body?.mediaList) && req.body.mediaList.length > 0
          ? req.body.mediaList.map(String)
          : meta.recommendedMedia;

      try {
        const content = await generateModulAjarWithAI({
          subject,
          gradeLevel,
          chapter,
          meetingsCount,
          academicYear,
          semester,
          schoolName,
          schoolCity,
          principalName,
          principalNip,
          teacherName,
          teacherNip,
          mediaList,
        });
        res.json({ content });
      } catch (err: any) {
        const status = err instanceof AiServiceError ? err.status : 500;
        res.status(status).json({
          error: err?.message || 'Gagal menyusun modul ajar dengan AI.',
          code: err instanceof AiServiceError ? err.code : 'AI_ERROR',
        });
      }
    }
  );

  app.post(
    '/api/ai/cp-atp',
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const subject = String(req.body?.subject || 'Bahasa Indonesia');
      const gradeLevel = (['X', 'XI', 'XII'].includes(req.body?.gradeLevel)
        ? req.body.gradeLevel
        : 'X') as GradeLevel;
      const updatedBy = String(
        req.body?.updatedBy ||
          `${req.firebaseUser?.name || req.firebaseUser?.email || 'Guru'} (Auto-Update AI)`
      );

      try {
        const item = await syncCpAtpWithAI({
          subject,
          gradeLevel,
          updatedBy,
        });
        res.json({ item });
      } catch (err: any) {
        const status = err instanceof AiServiceError ? err.status : 500;
        res.status(status).json({
          error: err?.message || 'Gagal memperbarui CP & ATP secara otomatis.',
          code: err instanceof AiServiceError ? err.code : 'AI_ERROR',
        });
      }
    }
  );

  app.post(
    '/api/ai/kktp',
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const subject = String(req.body?.subject || 'Matematika');
      const gradeLevel = (['X', 'XI', 'XII'].includes(req.body?.gradeLevel)
        ? req.body.gradeLevel
        : 'X') as GradeLevel;
      const batasTuntas = Math.max(40, Math.min(100, Number(req.body?.batasTuntas) || 75));

      try {
        const kriteria = await generateKktpWithAI({ subject, gradeLevel, batasTuntas });
        res.json({ kriteria });
      } catch (err: any) {
        const status = err instanceof AiServiceError ? err.status : 500;
        res.status(status).json({
          error: err?.message || 'Gagal menyusun kriteria KKTP dengan AI.',
          code: err instanceof AiServiceError ? err.code : 'AI_ERROR',
        });
      }
    }
  );

  app.post(
    '/api/ai/exam',
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const subject = String(req.body?.subject || 'Bahasa Indonesia');
      const gradeLevel = (['X', 'XI', 'XII'].includes(req.body?.gradeLevel)
        ? req.body.gradeLevel
        : 'X') as GradeLevel;
      const academicYear = String(req.body?.academicYear || '2025/2026');
      const semester = (req.body?.semester === 'Genap' ? 'Genap' : 'Ganjil') as SemesterType;
      const examType = req.body?.examType === 'harian' ? 'harian' : 'sumatif';
      const meta = getSubjectMeta(subject);
      const chapter = String(req.body?.chapter || meta.chapters[gradeLevel][0]);
      const literacyPassagesCount = Number(req.body?.literacyPassagesCount) || 2;

      try {
        const exam = await generateExamPackageWithAI({
          subject,
          gradeLevel,
          academicYear,
          semester,
          examType,
          chapter,
          literacyPassagesCount,
          ownerId: req.firebaseUser!.uid,
        });
        res.json({ exam });
      } catch (err: any) {
        const status = err instanceof AiServiceError ? err.status : 500;
        res.status(status).json({
          error: err?.message || 'Gagal menyusun Kisi-Kisi & Soal otomatis.',
          code: err instanceof AiServiceError ? err.code : 'AI_ERROR',
        });
      }
    }
  );

  // ========== VITE / STATIC SERVING ==========
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIMPA Merdeka server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
