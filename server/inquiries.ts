import crypto from 'node:crypto';
import type express from 'express';
import nodemailer from 'nodemailer';
import {
  getAuthenticatedNaverSession,
  getDb,
  sanitizeConsentText,
  verifyMutationCsrf,
} from './naverAuth.ts';

const INQUIRY_ADMIN_EMAIL = 'monejo@naver.com';
const FIREBASE_PROJECT_ID = 'waking-gizmo-klj64';
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const VALID_CATEGORIES = new Set(['버그 신고', '계정/로그인', '건의사항', '결제/기타']);
const VALID_STATUSES = new Set(['unread', 'read', 'resolved']);
const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;
const inquiryRateLimitMap = new Map<string, number[]>();

function initInquirySchema(): void {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS inquiries (
      id TEXT PRIMARY KEY,
      sender_nickname TEXT NOT NULL,
      sender_uid TEXT,
      sender_provider TEXT NOT NULL,
      sender_email TEXT,
      category TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      recipient_email TEXT NOT NULL DEFAULT 'monejo@naver.com',
      status TEXT NOT NULL DEFAULT 'unread',
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_inquiries_created_at ON inquiries(created_at DESC);
  `);
}

async function fetchGoogleX509Certs(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && cachedCerts.expiresAt > now) {
    return cachedCerts.certs;
  }
  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    if (cachedCerts) return cachedCerts.certs;
    throw new Error(`Failed to load Google public certs: ${res.status}`);
  }
  const cacheControl = String(res.headers.get('cache-control') || '');
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;
  const certs = (await res.json()) as Record<string, string>;
  cachedCerts = {
    certs,
    expiresAt: now + maxAgeSec * 1000,
  };
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

export async function verifyFirebaseIdToken(
  token: string,
): Promise<{ sub: string; email: string | null; emailVerified: boolean; name: string | null } | null> {
  if (!token || token.length > 8192) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
    name?: string;
  }>(payloadB64);

  if (!header || !payload || header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    payload.aud !== FIREBASE_PROJECT_ID ||
    payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
    typeof payload.sub !== 'string' ||
    payload.sub.length === 0 ||
    payload.sub.length > 128 ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 300
  ) {
    return null;
  }

  try {
    const certs = await fetchGoogleX509Certs();
    let pem = certs[header.kid];
    if (!pem) {
      cachedCerts = null;
      const freshCerts = await fetchGoogleX509Certs();
      pem = freshCerts[header.kid];
    }
    if (!pem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const ok = verifier.verify(pem, Buffer.from(sigB64, 'base64url'));
    if (!ok) return null;

    return {
      sub: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : null,
      emailVerified: payload.email_verified === true,
      name: typeof payload.name === 'string' ? payload.name.trim() : null,
    };
  } catch {
    return null;
  }
}

async function resolveInquiryAdmin(
  req: express.Request,
): Promise<{ provider: 'naver' | 'kakao' | 'discord' | 'firebase'; uid: string; email: string } | null> {
  const socialSess = getAuthenticatedNaverSession(req);
  if (socialSess?.email && socialSess.email.toLowerCase() === INQUIRY_ADMIN_EMAIL) {
    return {
      provider: socialSess.provider,
      uid: socialSess.uid,
      email: INQUIRY_ADMIN_EMAIL,
    };
  }

  const authHeader = String(req.headers.authorization || '');
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (bearerToken) {
    const fbUser = await verifyFirebaseIdToken(bearerToken);
    if (fbUser && fbUser.email === INQUIRY_ADMIN_EMAIL && fbUser.emailVerified) {
      return {
        provider: 'firebase',
        uid: fbUser.sub,
        email: INQUIRY_ADMIN_EMAIL,
      };
    }
  }
  return null;
}

async function relayInquiryEmailBestEffort(record: {
  id: string;
  senderNickname: string;
  senderProvider: string;
  senderEmail: string | null;
  category: string;
  subject: string;
  message: string;
  createdAt: number;
}): Promise<boolean> {
  const subjectText = `[아키포우 2 문의][${record.category}] ${record.subject} (${record.senderNickname})`;
  const textBody = [
    `수신 계정: ${INQUIRY_ADMIN_EMAIL}`,
    `보낸 닉네임: ${record.senderNickname}`,
    `로그인 방식: ${record.senderProvider}`,
    `회신 이메일: ${record.senderEmail || '미입력'}`,
    `분류: ${record.category}`,
    `접수 시각: ${new Date(record.createdAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}`,
    '',
    `제목: ${record.subject}`,
    '----------------------------------------',
    record.message,
  ].join('\n');

  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendApiKey) {
    try {
      const fromAddr = (process.env.MAIL_FROM || 'ArchePaw <onboarding@resend.dev>').trim();
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [INQUIRY_ADMIN_EMAIL],
          subject: subjectText,
          text: textBody,
        }),
      });
      if (res.ok) return true;
    } catch {
      // Best-effort email relay only
    }
  }

  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  if (smtpUser && smtpPass) {
    try {
      let host = (process.env.SMTP_HOST || '').trim();
      if (!host) {
        const domain = smtpUser.split('@')[1]?.toLowerCase() || '';
        host = domain === 'naver.com' ? 'smtp.naver.com' : 'smtp.gmail.com';
      }
      const port = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: (process.env.SMTP_FROM || process.env.MAIL_FROM || smtpUser).trim(),
        to: INQUIRY_ADMIN_EMAIL,
        subject: subjectText,
        text: textBody,
      });
      return true;
    } catch {
      // Best-effort email relay only
    }
  }
  return false;
}

export function registerInquiryRoutes(app: express.Express): void {
  initInquirySchema();
  const db = getDb();

  app.post('/api/inquiries', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }

    const clientIp =
      String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
        .split(',')[0]
        .trim() || 'unknown';
    const now = Date.now();
    const history = (inquiryRateLimitMap.get(clientIp) || []).filter((ts) => now - ts < 10 * 60_000);
    if (history.length >= 6) {
      res.status(429).json({
        success: false,
        error: '문의 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
      });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const nickname = sanitizeConsentText(body.nickname, 24);
    const categoryRaw = typeof body.category === 'string' ? body.category.trim() : '';
    const category = VALID_CATEGORIES.has(categoryRaw) ? categoryRaw : '건의사항';
    const subject = sanitizeConsentText(body.subject, 80);
    const messageRaw = typeof body.message === 'string' ? body.message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, 1500) : '';

    if (!nickname) {
      res.status(400).json({ success: false, error: '보내시는 분의 닉네임을 입력해 주세요.' });
      return;
    }
    if (!subject || subject.length < 2) {
      res.status(400).json({ success: false, error: '문의 제목을 2자 이상 입력해 주세요.' });
      return;
    }
    if (!messageRaw || messageRaw.length < 5) {
      res.status(400).json({ success: false, error: '문의 내용을 5자 이상 자세히 입력해 주세요.' });
      return;
    }

    let senderUid: string | null = null;
    let senderProvider = 'guest';
    let senderEmail: string | null = null;

    const socialSess = getAuthenticatedNaverSession(req);
    if (socialSess) {
      senderUid = socialSess.uid;
      senderProvider = socialSess.provider;
      senderEmail = socialSess.email;
    } else {
      const authHeader = String(req.headers.authorization || '');
      const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (bearerToken) {
        const fbUser = await verifyFirebaseIdToken(bearerToken);
        if (fbUser) {
          senderUid = fbUser.sub;
          senderProvider = 'firebase';
          senderEmail = fbUser.email;
        }
      }
    }

    const customReplyEmail =
      typeof body.replyEmail === 'string' ? body.replyEmail.trim().toLowerCase().slice(0, 120) : '';
    if (customReplyEmail && EMAIL_RE.test(customReplyEmail)) {
      senderEmail = customReplyEmail;
    }

    const id = `inq_${crypto.randomUUID().slice(0, 14)}`;
    db.prepare(
      `INSERT INTO inquiries (
        id, sender_nickname, sender_uid, sender_provider, sender_email,
        category, subject, message, recipient_email, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'unread', ?)`,
    ).run(
      id,
      nickname,
      senderUid,
      senderProvider,
      senderEmail,
      category,
      subject,
      messageRaw,
      INQUIRY_ADMIN_EMAIL,
      now,
    );

    history.push(now);
    inquiryRateLimitMap.set(clientIp, history);

    const emailed = await relayInquiryEmailBestEffort({
      id,
      senderNickname: nickname,
      senderProvider,
      senderEmail,
      category,
      subject,
      message: messageRaw,
      createdAt: now,
    });

    res.json({
      success: true,
      id,
      recipientEmail: INQUIRY_ADMIN_EMAIL,
      emailRelayed: emailed,
    });
  });

  app.get('/api/inquiries/access', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const admin = await resolveInquiryAdmin(req);
    if (!admin) {
      res.json({ allowed: false, unreadCount: 0 });
      return;
    }
    const row = db
      .prepare("SELECT COUNT(*) AS cnt FROM inquiries WHERE status = 'unread'")
      .get() as { cnt: number } | undefined;
    res.json({
      allowed: true,
      email: admin.email,
      unreadCount: Number(row?.cnt || 0),
    });
  });

  app.get('/api/inquiries', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const admin = await resolveInquiryAdmin(req);
    if (!admin) {
      res.status(403).json({
        success: false,
        error: `${INQUIRY_ADMIN_EMAIL} 계정으로 로그인한 상태에서만 문의함을 확인할 수 있습니다.`,
      });
      return;
    }

    const rows = db
      .prepare(
        `SELECT id, sender_nickname, sender_uid, sender_provider, sender_email,
                category, subject, message, recipient_email, status, created_at
         FROM inquiries
         ORDER BY created_at DESC
         LIMIT 200`,
      )
      .all() as Array<{
      id: string;
      sender_nickname: string;
      sender_uid: string | null;
      sender_provider: string;
      sender_email: string | null;
      category: string;
      subject: string;
      message: string;
      recipient_email: string;
      status: string;
      created_at: number;
    }>;

    const unreadCount = rows.filter((r) => r.status === 'unread').length;
    res.json({
      success: true,
      unreadCount,
      inquiries: rows.map((r) => ({
        id: r.id,
        senderNickname: r.sender_nickname,
        senderUid: r.sender_uid,
        senderProvider: r.sender_provider,
        senderEmail: r.sender_email,
        category: r.category,
        subject: r.subject,
        message: r.message,
        recipientEmail: r.recipient_email,
        status: r.status,
        createdAt: r.created_at,
      })),
    });
  });

  app.patch('/api/inquiries/:id', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const admin = await resolveInquiryAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: '권한이 없습니다.' });
      return;
    }
    const id = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    const statusRaw = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    if (!id || !VALID_STATUSES.has(statusRaw)) {
      res.status(400).json({ success: false, error: '올바른 상태 값이 아닙니다.' });
      return;
    }
    db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(statusRaw, id);
    res.json({ success: true, id, status: statusRaw });
  });

  app.delete('/api/inquiries/:id', async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const admin = await resolveInquiryAdmin(req);
    if (!admin) {
      res.status(403).json({ success: false, error: '권한이 없습니다.' });
      return;
    }
    const id = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (!id) {
      res.status(400).json({ success: false });
      return;
    }
    db.prepare('DELETE FROM inquiries WHERE id = ?').run(id);
    res.json({ success: true, id });
  });
}
