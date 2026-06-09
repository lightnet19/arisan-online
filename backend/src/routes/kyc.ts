import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import pool from '../db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { writeAuditLog } from '../services/auditLog';
import { success, error, unauthorized } from '../utils/response';
import { required } from '../utils/validate';

const uploadDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.pdf'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only .jpg, .jpeg, .png, and .pdf files are allowed'));
    }
  },
});

const router = Router();

// POST /api/kyc/upload — file upload endpoint
router.post('/upload', authenticate, upload.fields([
  { name: 'ktp', maxCount: 1 },
  { name: 'selfie', maxCount: 1 },
]), async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  if (!userId) return unauthorized(res);

  const files = req.files as { [fieldname: string]: Express.Multer.File[] };
  const result: Record<string, string> = {};

  if (files?.ktp?.[0]) {
    result.ktpUrl = `/uploads/${files.ktp[0].filename}`;
  }
  if (files?.selfie?.[0]) {
    result.selfieUrl = `/uploads/${files.selfie[0].filename}`;
  }

  return success(res, result);
});

router.get('/', authenticate, async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  if (!userId) return unauthorized(res);

  const result = await pool.query(
    'SELECT kyc_status, bank_account, bank_name, account_holder FROM users WHERE id = $1',
    [userId]
  );
  const user = result.rows[0];

  // Get KYC document URLs
  const docResult = await pool.query(
    'SELECT ktp_url, selfie_url FROM kyc_documents WHERE user_id = $1',
    [userId]
  );
  const docs = docResult.rows[0] || {};

  return success(res, {
    kyc_status: user?.kyc_status || 'pending',
    bank_account: user?.bank_account || null,
    bank_name: user?.bank_name || null,
    account_holder: user?.account_holder || null,
    ktp_url: docs.ktp_url || null,
    selfie_url: docs.selfie_url || null,
  });
});

router.post('/', authenticate, async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  const { ktpUrl, selfieUrl, bankAccount, bankName, accountHolder } = req.body;

  if (!userId) {
    return unauthorized(res);
  }

  required(ktpUrl, 'ktpUrl');
  required(selfieUrl, 'selfieUrl');
  required(bankAccount, 'bankAccount');

  await pool.query(
    `INSERT INTO kyc_documents (user_id, ktp_url, selfie_url, created_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (user_id) DO UPDATE SET ktp_url = EXCLUDED.ktp_url, selfie_url = EXCLUDED.selfie_url, created_at = NOW()`,
    [userId, ktpUrl, selfieUrl]
  );

  await pool.query(
    `UPDATE users SET bank_account = $1, bank_name = $2, account_holder = $3, kyc_status = $4, updated_at = NOW() WHERE id = $5`,
    [bankAccount, bankName || null, accountHolder || null, 'pending', userId]
  );

  writeAuditLog({
    userId,
    action: 'kyc.submit',
    entityType: 'kyc_document',
    entityId: userId,
    metadata: { bankAccount, bankName },
  });

  return success(res, { message: 'KYC submitted and pending review' }, 201);
});

export default router;
