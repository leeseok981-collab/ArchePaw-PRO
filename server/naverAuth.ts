import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type express from 'express';

const SESSION_COOKIE_NAME = 'archepaw_sid';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OAUTH_EXCHANGE_TTL_MS = 90 * 1000; // 90 seconds
const TURNSTILE_GRANT_TTL_MS = 5 * 60 * 1000; // 5 minutes

// Session / token signing secret (reads env var with cryptographically random in-memory fallback)
const SERVER_SIGNING_SECRET =
  (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_CIPHER_KEY = crypto.createHash('sha256').update(SERVER_SIGNING_SECRET).digest();

export interface PublicNaverUser {
  uid: string;
  provider: 'naver' | 'kakao' | 'discord';
  naverId: string;
  email: string | null;
  nickname: string | null;
  profileImage: string | null;
  createdAt: number;
  lastLoginAt: number;
}

export interface StoredNaverProfile {
  nickname: string;
  avatarData: string;
  avatarKind: 'none' | 'preset' | 'naver' | 'upload';
}

export interface StoredServerItem {
  id: string;
  name: string;
  code: string;
  lastPlayedAt: number;
}

export interface StoredHistoryItem {
  id: string;
  code: string;
  serverName: string;
  directConnect: boolean;
  playedAt: number;
}

interface NaverUserRow {
  uid: string;
  naver_id: string;
  email: string | null;
  nickname: string | null;
  profile_image: string | null;
  access_token_enc: string;
  refresh_token_enc: string | null;
  token_expires_at: number | null;
  game_nickname: string | null;
  game_avatar_data: string | null;
  game_avatar_kind: string | null;
  created_at: number;
  last_login_at: number;
}

function initDatabase(): DatabaseSync {
  const dataDir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'archepaw.db');
  const db = new DatabaseSync(dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS naver_users (
      uid TEXT PRIMARY KEY,
      naver_id TEXT UNIQUE NOT NULL,
      email TEXT,
      nickname TEXT,
      profile_image TEXT,
      access_token_enc TEXT NOT NULL,
      refresh_token_enc TEXT,
      token_expires_at INTEGER,
      game_nickname TEXT,
      game_avatar_data TEXT,
      game_avatar_kind TEXT,
      created_at INTEGER NOT NULL,
      last_login_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS oauth_states (
      state TEXT PRIMARY KEY,
      redirect_uri TEXT NOT NULL,
      poll_id TEXT,
      keep_logged_in INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS oauth_polls (
      poll_id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      exchange_code TEXT,
      error_code TEXT,
      message TEXT,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS oauth_exchanges (
      code TEXT PRIMARY KEY,
      session_token TEXT NOT NULL,
      uid TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_sessions (
      token_hash TEXT PRIMARY KEY,
      uid TEXT NOT NULL,
      provider TEXT NOT NULL,
      keep_logged_in INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL,
      FOREIGN KEY (uid) REFERENCES naver_users(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS naver_saved_servers (
      uid TEXT NOT NULL,
      id TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT NOT NULL,
      last_played_at INTEGER NOT NULL,
      PRIMARY KEY (uid, id),
      FOREIGN KEY (uid) REFERENCES naver_users(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS naver_play_history (
      uid TEXT NOT NULL,
      id TEXT NOT NULL,
      code TEXT NOT NULL,
      server_name TEXT NOT NULL,
      direct_connect INTEGER NOT NULL,
      played_at INTEGER NOT NULL,
      PRIMARY KEY (uid, id),
      FOREIGN KEY (uid) REFERENCES naver_users(uid) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires ON auth_sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_oauth_states_expires ON oauth_states(expires_at);
    CREATE INDEX IF NOT EXISTS idx_oauth_polls_expires ON oauth_polls(expires_at);
    CREATE INDEX IF NOT EXISTS idx_oauth_exchanges_expires ON oauth_exchanges(expires_at);
  `);

  try {
    db.exec('ALTER TABLE oauth_states ADD COLUMN poll_id TEXT');
  } catch {
    // Column already exists
  }
  try {
    db.exec('ALTER TABLE oauth_states ADD COLUMN keep_logged_in INTEGER NOT NULL DEFAULT 1');
  } catch {
    // Column already exists
  }
  try {
    db.exec('ALTER TABLE auth_sessions ADD COLUMN keep_logged_in INTEGER NOT NULL DEFAULT 1');
  } catch {
    // Column already exists
  }

  return db;
}

const db = initDatabase();

export function getDb(): DatabaseSync {
  return db;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', TOKEN_CIPHER_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

function decryptSecret(encoded: string | null | undefined): string | null {
  if (!encoded || typeof encoded !== 'string') return null;
  try {
    const parts = encoded.split('.');
    if (parts.length !== 3) return null;
    const iv = Buffer.from(parts[0], 'base64url');
    const tag = Buffer.from(parts[1], 'base64url');
    const data = Buffer.from(parts[2], 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', TOKEN_CIPHER_KEY, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

export function issueTurnstileGrant(): string {
  const payload = Buffer.from(
    JSON.stringify({
      purpose: 'login_turnstile',
      exp: Date.now() + TURNSTILE_GRANT_TTL_MS,
      nonce: crypto.randomBytes(12).toString('base64url'),
    }),
    'utf8',
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SERVER_SIGNING_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyTurnstileGrant(grant: unknown): boolean {
  if (typeof grant !== 'string' || !grant.includes('.')) return false;
  const [payload, sig] = grant.split('.');
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', SERVER_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      purpose?: string;
      exp?: number;
    };
    return parsed.purpose === 'login_turnstile' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function sanitizeSafeHttpsImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeConsentText(raw: unknown, maxLen: number): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : null;
}

export function isTrustedOriginUrl(origin: string | undefined, req: express.Request): boolean {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    const reqHosts = new Set<string>();
    const headerHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0].toLowerCase();
    if (headerHost) reqHosts.add(headerHost);
    for (const envUrl of [process.env.APP_URL, process.env.SHARED_APP_URL]) {
      if (envUrl) {
        try {
          reqHosts.add(new URL(envUrl).hostname.toLowerCase());
        } catch {
          // ignore
        }
      }
    }
    if (reqHosts.has(host)) return true;
    if (
      host === 'archepaw-pro.ai.studio' ||
      host.endsWith('.ai.studio') ||
      host.endsWith('.run.app') ||
      host.endsWith('.web.app') ||
      host.endsWith('.firebaseapp.com') ||
      host.endsWith('.googleusercontent.com') ||
      host.endsWith('.usercontent.goog')
    ) {
      return true;
    }
    if (host === 'localhost' || host === '127.0.0.1') return true;
    return false;
  } catch {
    return false;
  }
}

function isRequestHttps(req: express.Request): boolean {
  const fwdProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  if (fwdProto.includes('https')) return true;
  if (req.secure) return true;
  if ((process.env.APP_URL || '').startsWith('https://')) return true;
  return false;
}

function buildSessionCookieHeader(
  req: express.Request,
  token: string,
  maxAgeSec: number,
  keepLoggedIn = true,
): string {
  const isHttps = isRequestHttps(req);
  const maxAgePart =
    maxAgeSec <= 0 ? 'Max-Age=0; ' : keepLoggedIn ? `Max-Age=${maxAgeSec}; ` : '';
  if (isHttps) {
    return `${SESSION_COOKIE_NAME}=${token}; Path=/; ${maxAgePart}HttpOnly; Secure; SameSite=None; Partitioned`;
  }
  return `${SESSION_COOKIE_NAME}=${token}; Path=/; ${maxAgePart}HttpOnly; SameSite=Lax`;
}

function readSessionTokenFromCookie(req: express.Request): string | null {
  const rawCookie = req.headers.cookie;
  if (!rawCookie || typeof rawCookie !== 'string') return null;
  const parts = rawCookie.split(';');
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === SESSION_COOKIE_NAME) {
      const val = part.slice(eqIdx + 1).trim();
      if (/^[a-f0-9]{64}$/.test(val)) return val;
    }
  }
  return null;
}

export function verifyMutationCsrf(req: express.Request): boolean {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
  const hasAjaxHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
  if (origin) {
    return isTrustedOriginUrl(origin, req) && hasAjaxHeader;
  }
  return hasAjaxHeader;
}

const KNOWN_CALLBACK_ORIGINS = [
  'https://archepaw-pro.ai.studio',
  'https://ais-dev-fajv4ltmgvtcdxngmgvnjb-381457261042.asia-northeast1.run.app',
  'https://ais-pre-fajv4ltmgvtcdxngmgvnjb-381457261042.asia-northeast1.run.app',
];

const REGISTERED_KAKAO_ORIGINS = [
  'https://archepaw-pro.ai.studio',
  'https://ais-dev-fajv4ltmgvtcdxngmgvnjb-381457261042.asia-northeast1.run.app',
];

function getAllowedCallbackOrigins(req: express.Request): Set<string> {
  const allowed = new Set<string>(KNOWN_CALLBACK_ORIGINS);
  for (const envUrl of [process.env.APP_URL, process.env.SHARED_APP_URL, process.env.NAVER_CALLBACK_URL]) {
    if (envUrl) {
      try {
        allowed.add(new URL(envUrl).origin);
      } catch {
        // ignore invalid env URL
      }
    }
  }
  const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').trim();
  if (reqHost && /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(reqHost)) {
    const proto = isRequestHttps(req) ? 'https' : 'http';
    allowed.add(`${proto}://${reqHost}`);
  }
  return allowed;
}

function getSupportedNaverCallbackUrls(req: express.Request, provider: 'naver' | 'kakao' | 'discord' = 'naver'): string[] {
  const urls = new Set<string>();
  let explicit = '';
  if (provider === 'naver') explicit = (process.env.NAVER_CALLBACK_URL || '').trim();
  else if (provider === 'kakao') explicit = (process.env.KAKAO_CALLBACK_URL || '').trim();
  else if (provider === 'discord') explicit = (process.env.DISCORD_CALLBACK_URL || '').trim();
  if (explicit) urls.add(explicit);
  for (const origin of getAllowedCallbackOrigins(req)) {
    urls.add(`${origin}/api/auth/${provider}/callback`);
    urls.add(`${origin}/auth/${provider}/callback`);
  }
  return Array.from(urls);
}

function resolveOAuthCallbackUrl(req: express.Request, provider: 'naver' | 'kakao' | 'discord', requestedOrigin?: unknown): string {
  const allowedOrigins = getAllowedCallbackOrigins(req);

  const tryMatchOrigin = (rawOrigin: unknown): string | null => {
    if (typeof rawOrigin !== 'string' || !rawOrigin.trim()) return null;
    try {
      const parsed = new URL(rawOrigin.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      let targetOrigin = parsed.origin;
      // If client origin is ais-pre-*, map back to ais-dev-* for Kakao if needed,
      // or if provider is kakao, ensure it matches registered origins.
      if (provider === 'kakao') {
        if (targetOrigin === REGISTERED_KAKAO_ORIGINS[0] || targetOrigin === REGISTERED_KAKAO_ORIGINS[1]) {
          return `${targetOrigin}/api/auth/kakao/callback`;
        }
        if (parsed.hostname.startsWith('ais-pre-fajv4ltmgvtcdxngmgvnjb-381457261042')) {
          return `https://ais-dev-fajv4ltmgvtcdxngmgvnjb-381457261042.asia-northeast1.run.app/api/auth/kakao/callback`;
        }
      }
      if (allowedOrigins.has(targetOrigin)) {
        return `${targetOrigin}/api/auth/${provider}/callback`;
      }
    } catch {
      return null;
    }
    return null;
  };

  const fromClient = tryMatchOrigin(requestedOrigin);
  if (fromClient) return fromClient;

  const fromHeaderOrigin = tryMatchOrigin(req.headers.origin);
  if (fromHeaderOrigin) return fromHeaderOrigin;

  let explicit = '';
  if (provider === 'naver') explicit = (process.env.NAVER_CALLBACK_URL || '').trim();
  else if (provider === 'kakao') explicit = (process.env.KAKAO_CALLBACK_URL || '').trim();
  else if (provider === 'discord') explicit = (process.env.DISCORD_CALLBACK_URL || '').trim();
  if (explicit) return explicit;

  // Check host header against registered Kakao origins
  const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0].toLowerCase();
  if (provider === 'kakao') {
    if (reqHost === 'archepaw-pro.ai.studio') {
      return 'https://archepaw-pro.ai.studio/api/auth/kakao/callback';
    }
    if (reqHost.includes('fajv4ltmgvtcdxngmgvnjb-381457261042')) {
      return 'https://ais-dev-fajv4ltmgvtcdxngmgvnjb-381457261042.asia-northeast1.run.app/api/auth/kakao/callback';
    }
  }

  const appUrl = (process.env.APP_URL || '').trim();
  if (appUrl) {
    try {
      const parsedApp = new URL(appUrl);
      if (provider === 'kakao') {
        if (parsedApp.hostname === 'archepaw-pro.ai.studio') {
          return 'https://archepaw-pro.ai.studio/api/auth/kakao/callback';
        }
        if (parsedApp.hostname.includes('fajv4ltmgvtcdxngmgvnjb-381457261042')) {
          return 'https://ais-dev-fajv4ltmgvtcdxngmgvnjb-381457261042.asia-northeast1.run.app/api/auth/kakao/callback';
        }
      }
      return `${parsedApp.origin}/api/auth/${provider}/callback`;
    } catch {
      // fall through
    }
  }

  // Fallback for Kakao strictly to primary registered URL
  if (provider === 'kakao') {
    return 'https://archepaw-pro.ai.studio/api/auth/kakao/callback';
  }

  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000');
  const proto = isRequestHttps(req) ? 'https' : 'http';
  return `${proto}://${host}/api/auth/${provider}/callback`;
}

function resolveNaverCallbackUrl(req: express.Request, requestedOrigin?: unknown): string {
  const allowedOrigins = getAllowedCallbackOrigins(req);

  const tryMatchOrigin = (rawOrigin: unknown): string | null => {
    if (typeof rawOrigin !== 'string' || !rawOrigin.trim()) return null;
    try {
      const parsed = new URL(rawOrigin.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      if (allowedOrigins.has(parsed.origin)) {
        return `${parsed.origin}/auth/naver/callback`;
      }
    } catch {
      return null;
    }
    return null;
  };

  const fromClient = tryMatchOrigin(requestedOrigin);
  if (fromClient) return fromClient;

  const fromHeaderOrigin = tryMatchOrigin(req.headers.origin);
  if (fromHeaderOrigin) return fromHeaderOrigin;

  const explicit = (process.env.NAVER_CALLBACK_URL || '').trim();
  if (explicit) return explicit;

  const appUrl = (process.env.APP_URL || '').trim();
  if (appUrl) {
    try {
      return `${new URL(appUrl).origin}/auth/naver/callback`;
    } catch {
      // fall through
    }
  }

  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000');
  const proto = isRequestHttps(req) ? 'https' : 'http';
  return `${proto}://${host}/auth/naver/callback`;
}

function getKakaoCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId = (process.env.KAKAO_CLIENT_ID || '').trim();
  const clientSecret = (process.env.KAKAO_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

function getDiscordCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId = (process.env.DISCORD_CLIENT_ID || '').trim();
  const clientSecret = (process.env.DISCORD_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

function getNaverCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId = (process.env.NAVER_CLIENT_ID || '').trim();
  const clientSecret = (process.env.NAVER_CLIENT_SECRET || '').trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

function toPublicNaverUser(row: NaverUserRow): PublicNaverUser {
  let provider: 'naver' | 'kakao' | 'discord' = 'naver';
  if (row.uid.startsWith('kakao_')) provider = 'kakao';
  else if (row.uid.startsWith('discord_')) provider = 'discord';
  return {
    uid: row.uid,
    provider,
    naverId: row.naver_id,
    email: row.email,
    nickname: row.nickname,
    profileImage: row.profile_image,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

function getUserBundle(uid: string): {
  user: PublicNaverUser;
  profile: StoredNaverProfile | null;
  savedServers: StoredServerItem[];
  playHistory: StoredHistoryItem[];
} | null {
  const row = db
    .prepare('SELECT * FROM naver_users WHERE uid = ?')
    .get(uid) as NaverUserRow | undefined;
  if (!row) return null;

  const profile: StoredNaverProfile | null = row.game_nickname
    ? {
        nickname: row.game_nickname,
        avatarData: row.game_avatar_data || '',
        avatarKind:
          row.game_avatar_kind === 'naver' || row.game_avatar_kind === 'upload'
            ? row.game_avatar_kind
            : 'none',
      }
    : null;

  const serverRows = db
    .prepare(
      'SELECT id, name, code, last_played_at FROM naver_saved_servers WHERE uid = ? ORDER BY last_played_at DESC LIMIT 40',
    )
    .all(uid) as Array<{ id: string; name: string; code: string; last_played_at: number }>;

  const historyRows = db
    .prepare(
      'SELECT id, code, server_name, direct_connect, played_at FROM naver_play_history WHERE uid = ? ORDER BY played_at DESC LIMIT 40',
    )
    .all(uid) as Array<{
    id: string;
    code: string;
    server_name: string;
    direct_connect: number;
    played_at: number;
  }>;

  return {
    user: toPublicNaverUser(row),
    profile,
    savedServers: serverRows.map((s) => ({
      id: s.id,
      name: s.name,
      code: s.code,
      lastPlayedAt: s.last_played_at,
    })),
    playHistory: historyRows.map((h) => ({
      id: h.id,
      code: h.code,
      serverName: h.server_name,
      directConnect: Boolean(h.direct_connect),
      playedAt: h.played_at,
    })),
  };
}

function getAuthenticatedUid(req: express.Request): { uid: string; tokenHash: string; keepLoggedIn: boolean } | null {
  const token = readSessionTokenFromCookie(req);
  if (!token) return null;
  const tokenHash = hashToken(token);
  const now = Date.now();
  const row = db
    .prepare('SELECT uid, expires_at, last_seen_at, keep_logged_in FROM auth_sessions WHERE token_hash = ?')
    .get(tokenHash) as
    | { uid: string; expires_at: number; last_seen_at: number; keep_logged_in: number }
    | undefined;
  if (!row) return null;
  if (row.expires_at <= now) {
    db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  const keepLoggedIn = row.keep_logged_in !== 0;
  if (now - row.last_seen_at > 60 * 60 * 1000) {
    const nextExpiry = keepLoggedIn ? now + SESSION_TTL_MS : now + 12 * 60 * 60 * 1000;
    db.prepare('UPDATE auth_sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?').run(
      now,
      nextExpiry,
      tokenHash,
    );
  }
  return { uid: row.uid, tokenHash, keepLoggedIn };
}

export function getAuthenticatedNaverSession(
  req: express.Request,
): { uid: string; email: string | null; nickname: string | null; provider: 'naver' | 'kakao' | 'discord' } | null {
  const sess = getAuthenticatedUid(req);
  if (!sess) return null;
  const row = db
    .prepare('SELECT uid, email, nickname, game_nickname FROM naver_users WHERE uid = ?')
    .get(sess.uid) as
    | { uid: string; email: string | null; nickname: string | null; game_nickname: string | null }
    | undefined;
  if (!row) return null;
  let provider: 'naver' | 'kakao' | 'discord' = 'naver';
  if (row.uid.startsWith('kakao_')) provider = 'kakao';
  else if (row.uid.startsWith('discord_')) provider = 'discord';
  return {
    uid: row.uid,
    email: row.email,
    nickname: row.game_nickname || row.nickname || null,
    provider,
  };
}

function purgeExpiredRecords(): void {
  const now = Date.now();
  db.prepare('DELETE FROM oauth_states WHERE expires_at <= ?').run(now);
  db.prepare('DELETE FROM oauth_polls WHERE expires_at <= ?').run(now);
  db.prepare('DELETE FROM oauth_exchanges WHERE expires_at <= ?').run(now);
  db.prepare('DELETE FROM auth_sessions WHERE expires_at <= ?').run(now);
}

function safeJsonForHtml(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderPopupResultHtml(
  payload:
    | { type: 'NAVER_OAUTH_SUCCESS'; exchangeCode: string }
    | { type: 'NAVER_OAUTH_ERROR'; error: string; message: string }
    | { type: 'KAKAO_OAUTH_SUCCESS'; exchangeCode: string }
    | { type: 'KAKAO_OAUTH_ERROR'; error: string; message: string }
    | { type: 'DISCORD_OAUTH_SUCCESS'; exchangeCode: string }
    | { type: 'DISCORD_OAUTH_ERROR'; error: string; message: string },
  headline: string,
  description: string,
  isError: boolean,
  providerName = '소셜 로그인',
  badgeText?: string,
  badgeBg?: string,
): string {
  const payloadJson = safeJsonForHtml(payload);
  const badgeLetter = badgeText || (isError ? '!' : '✓');
  const badgeColor = badgeBg || (isError ? '#3b1515' : '#03C75A');
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Archepaw ${escapeHtmlText(providerName)}</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #0b111a;
      color: #f8fafc;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      padding: 20px;
      box-sizing: border-box;
    }
    .card {
      max-width: 380px;
      width: 100%;
      background: #111927;
      border: 1px solid ${isError ? 'rgba(239,68,68,0.45)' : 'rgba(56,189,248,0.45)'};
      border-radius: 16px;
      padding: 24px;
      text-align: center;
      box-shadow: 0 20px 45px rgba(0,0,0,0.5);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: ${badgeColor};
      color: #ffffff;
      font-weight: 900;
      font-size: 20px;
      margin-bottom: 14px;
    }
    h1 { font-size: 17px; margin: 0 0 8px; }
    p { font-size: 13px; color: #94a3b8; line-height: 1.5; margin: 0 0 18px; }
    button {
      padding: 10px 18px;
      border: none;
      border-radius: 10px;
      background: ${isError ? '#334155' : '#0284c7'};
      color: #ffffff;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${badgeLetter}</div>
    <h1>${escapeHtmlText(headline)}</h1>
    <p>${escapeHtmlText(description)}</p>
    <button type="button" onclick="window.close()">창 닫기</button>
  </div>
  <script>
    (function () {
      var data = ${payloadJson};
      var channelNames = ['archepaw_naver_oauth', 'archepaw_social_oauth'];
      channelNames.forEach(function(name) {
        try {
          if (typeof BroadcastChannel !== 'undefined') {
            var ch = new BroadcastChannel(name);
            ch.postMessage(data);
            setTimeout(function () { try { ch.close(); } catch (e) {} }, 300);
          }
        } catch (e) {}
      });
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(data, '*');
        }
      } catch (e) {}
      setTimeout(function () { try { window.close(); } catch (e) {} }, 120);
      setTimeout(function () { try { window.close(); } catch (e) {} }, 450);
    })();
  </script>
</body>
</html>`;
}

export function registerNaverAuthRoutes(app: express.Express): void {
  // Strict CORS for auth routes (never wildcard on credentialed/authenticated endpoints)
  app.use('/api/auth', (req, res, next) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
    if (origin && isTrustedOriginUrl(origin, req)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
    } else {
      res.removeHeader('Access-Control-Allow-Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/auth/naver/config', (req, res) => {
    const creds = getNaverCredentials();
    res.json({
      configured: Boolean(creds),
      callbackUrl: resolveNaverCallbackUrl(req),
      supportedCallbackUrls: getSupportedNaverCallbackUrls(req, 'naver'),
    });
  });

  app.get('/api/auth/kakao/config', (req, res) => {
    const creds = getKakaoCredentials();
    res.json({
      configured: Boolean(creds),
      callbackUrl: resolveOAuthCallbackUrl(req, 'kakao'),
      supportedCallbackUrls: getSupportedNaverCallbackUrls(req, 'kakao'),
    });
  });

  app.get('/api/auth/discord/config', (req, res) => {
    const creds = getDiscordCredentials();
    res.json({
      configured: Boolean(creds),
      callbackUrl: resolveOAuthCallbackUrl(req, 'discord'),
      supportedCallbackUrls: getSupportedNaverCallbackUrls(req, 'discord'),
    });
  });

  app.post('/api/auth/kakao/start', (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const grant = req.body?.turnstileGrant;
    if (!verifyTurnstileGrant(grant)) {
      res.status(403).json({
        success: false,
        error: 'Cloudflare 보안 인증이 만료되었거나 완료되지 않았습니다. 다시 인증해 주세요.',
      });
      return;
    }
    const creds = getKakaoCredentials();
    if (!creds) {
      res.status(503).json({
        success: false,
        error: '카카오 OAuth 서버 설정(KAKAO_CLIENT_ID, KAKAO_CLIENT_SECRET)이 아직 등록되지 않았습니다. AI Studio Secrets에 환경변수를 추가해 주세요.',
      });
      return;
    }
    purgeExpiredRecords();
    const state = crypto.randomBytes(24).toString('base64url');
    const pollId = crypto.randomBytes(20).toString('base64url');
    const callbackUrl = resolveOAuthCallbackUrl(req, 'kakao', req.body?.clientOrigin);
    const keepLoggedIn = req.body?.keepLoggedIn === false ? false : true;
    const now = Date.now();

    db.prepare(
      'INSERT INTO oauth_states (state, redirect_uri, poll_id, keep_logged_in, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(state, callbackUrl, pollId, keepLoggedIn ? 1 : 0, now, now + OAUTH_STATE_TTL_MS);

    db.prepare(
      'INSERT INTO oauth_polls (poll_id, status, expires_at) VALUES (?, ?, ?)',
    ).run(pollId, 'pending', now + OAUTH_STATE_TTL_MS);

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: creds.clientId,
      redirect_uri: callbackUrl,
      state,
    });

    res.json({
      success: true,
      url: `https://kauth.kakao.com/oauth/authorize?${params.toString()}`,
      callbackUrl,
      pollId,
    });
  });

  app.get(['/api/auth/kakao/poll', '/api/auth/discord/poll'], (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    purgeExpiredRecords();
    const pollId = typeof req.query.pollId === 'string' ? req.query.pollId.trim() : '';
    if (!pollId || pollId.length > 64) {
      res.status(400).json({ status: 'invalid' });
      return;
    }
    const row = db
      .prepare('SELECT status, exchange_code, error_code, message, expires_at FROM oauth_polls WHERE poll_id = ?')
      .get(pollId) as
      | {
          status: string;
          exchange_code: string | null;
          error_code: string | null;
          message: string | null;
          expires_at: number;
        }
      | undefined;
    if (!row || row.expires_at <= Date.now()) {
      db.prepare('DELETE FROM oauth_polls WHERE poll_id = ?').run(pollId);
      res.json({ status: 'expired' });
      return;
    }
    if (row.status === 'pending') {
      res.json({ status: 'pending' });
      return;
    }
    db.prepare('DELETE FROM oauth_polls WHERE poll_id = ?').run(pollId);
    res.json({
      status: row.status,
      exchangeCode: row.exchange_code || undefined,
      error: row.error_code || undefined,
      message: row.message || undefined,
    });
  });

  app.post('/api/auth/discord/start', (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const grant = req.body?.turnstileGrant;
    if (!verifyTurnstileGrant(grant)) {
      res.status(403).json({
        success: false,
        error: 'Cloudflare 보안 인증이 만료되었거나 완료되지 않았습니다. 다시 인증해 주세요.',
      });
      return;
    }
    const creds = getDiscordCredentials();
    if (!creds) {
      res.status(503).json({
        success: false,
        error: '디스코드 OAuth 서버 설정(DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET)이 아직 등록되지 않았습니다. AI Studio Secrets에 환경변수를 추가해 주세요.',
      });
      return;
    }
    purgeExpiredRecords();
    const state = crypto.randomBytes(24).toString('base64url');
    const pollId = crypto.randomBytes(20).toString('base64url');
    const callbackUrl = resolveOAuthCallbackUrl(req, 'discord', req.body?.clientOrigin);
    const keepLoggedIn = req.body?.keepLoggedIn === false ? false : true;
    const now = Date.now();

    db.prepare(
      'INSERT INTO oauth_states (state, redirect_uri, poll_id, keep_logged_in, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(state, callbackUrl, pollId, keepLoggedIn ? 1 : 0, now, now + OAUTH_STATE_TTL_MS);

    db.prepare(
      'INSERT INTO oauth_polls (poll_id, status, expires_at) VALUES (?, ?, ?)',
    ).run(pollId, 'pending', now + OAUTH_STATE_TTL_MS);

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: creds.clientId,
      redirect_uri: callbackUrl,
      scope: 'identify email',
      state,
      prompt: 'consent',
    });

    res.json({
      success: true,
      url: `https://discord.com/oauth2/authorize?${params.toString()}`,
      callbackUrl,
      pollId,
    });
  });

  app.post('/api/auth/naver/start', (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }

    const grant = req.body?.turnstileGrant;
    if (!verifyTurnstileGrant(grant)) {
      res.status(403).json({
        success: false,
        error: 'Cloudflare 보안 인증이 만료되었거나 완료되지 않았습니다. 다시 인증해 주세요.',
      });
      return;
    }

    const creds = getNaverCredentials();
    if (!creds) {
      res.status(503).json({
        success: false,
        error:
          '네이버 OAuth 서버 설정(NAVER_CLIENT_ID, NAVER_CLIENT_SECRET)이 아직 등록되지 않았습니다. AI Studio Secrets에 환경변수를 추가해 주세요.',
      });
      return;
    }

    purgeExpiredRecords();

    const state = crypto.randomBytes(24).toString('base64url');
    const pollId = crypto.randomBytes(20).toString('base64url');
    const callbackUrl = resolveNaverCallbackUrl(req, req.body?.clientOrigin);
    const keepLoggedIn = req.body?.keepLoggedIn === false ? false : true;
    const reauthenticate = Boolean(req.body?.reauthenticate);
    const now = Date.now();

    db.prepare(
      'INSERT INTO oauth_states (state, redirect_uri, poll_id, keep_logged_in, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).run(state, callbackUrl, pollId, keepLoggedIn ? 1 : 0, now, now + OAUTH_STATE_TTL_MS);

    db.prepare(
      'INSERT INTO oauth_polls (poll_id, status, expires_at) VALUES (?, ?, ?)',
    ).run(pollId, 'pending', now + OAUTH_STATE_TTL_MS);

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: creds.clientId,
      redirect_uri: callbackUrl,
      state,
    });
    if (reauthenticate) {
      params.set('auth_type', 'reauthenticate');
    }

    res.json({
      success: true,
      url: `https://nid.naver.com/oauth2.0/authorize?${params.toString()}`,
      callbackUrl,
      pollId,
    });
  });

  app.get('/api/auth/naver/poll', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    purgeExpiredRecords();
    const pollId = typeof req.query.pollId === 'string' ? req.query.pollId.trim() : '';
    if (!pollId || pollId.length > 64) {
      res.status(400).json({ status: 'invalid' });
      return;
    }
    const row = db
      .prepare('SELECT status, exchange_code, error_code, message, expires_at FROM oauth_polls WHERE poll_id = ?')
      .get(pollId) as
      | {
          status: string;
          exchange_code: string | null;
          error_code: string | null;
          message: string | null;
          expires_at: number;
        }
      | undefined;
    if (!row || row.expires_at <= Date.now()) {
      db.prepare('DELETE FROM oauth_polls WHERE poll_id = ?').run(pollId);
      res.json({ status: 'expired' });
      return;
    }
    if (row.status === 'pending') {
      res.json({ status: 'pending' });
      return;
    }
    db.prepare('DELETE FROM oauth_polls WHERE poll_id = ?').run(pollId);
    res.json({
      status: row.status,
      exchangeCode: row.exchange_code || undefined,
      error: row.error_code || undefined,
      message: row.message || undefined,
    });
  });

  const handleNaverCallback = async (req: express.Request, res: express.Response) => {
    res.setHeader('Cache-Control', 'no-store');
    purgeExpiredRecords();

    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const errParam = typeof req.query.error === 'string' ? req.query.error.trim() : '';
    const errDesc =
      typeof req.query.error_description === 'string' ? req.query.error_description.trim() : '';

    const updatePollError = (pollId: string | null | undefined, errorCode: string, message: string) => {
      if (!pollId) return;
      db.prepare(
        'UPDATE oauth_polls SET status = ?, error_code = ?, message = ?, expires_at = ? WHERE poll_id = ?',
      ).run('error', errorCode, message, Date.now() + OAUTH_EXCHANGE_TTL_MS, pollId);
    };

    if (errParam) {
      if (state) {
        const errStateRow = db
          .prepare('SELECT poll_id FROM oauth_states WHERE state = ?')
          .get(state) as { poll_id: string | null } | undefined;
        db.prepare('DELETE FROM oauth_states WHERE state = ?').run(state);
        const cancelMsg =
          errParam === 'access_denied'
            ? '네이버 로그인 동의가 취소되었습니다.'
            : `네이버 로그인 오류: ${errDesc || errParam}`;
        updatePollError(errStateRow?.poll_id, errParam, cancelMsg);
      }
      const msg =
        errParam === 'access_denied'
          ? '네이버 로그인 동의가 취소되었습니다.'
          : `네이버 로그인 오류: ${errDesc || errParam}`;
      res.status(400).send(
        renderPopupResultHtml(
          { type: 'NAVER_OAUTH_ERROR', error: errParam, message: msg },
          '네이버 로그인 취소 또는 오류',
          msg,
          true,
        ),
      );
      return;
    }

    if (!code || !state) {
      const msg = '네이버 인증 코드 또는 보안 상태(state) 값이 누락되었습니다.';
      res.status(400).send(
        renderPopupResultHtml(
          { type: 'NAVER_OAUTH_ERROR', error: 'invalid_request', message: msg },
          '잘못된 인증 요청',
          msg,
          true,
        ),
      );
      return;
    }

    // Consume OAuth state atomically (single-use CSRF verification)
    const stateRow = db
      .prepare('SELECT state, redirect_uri, poll_id, keep_logged_in, expires_at FROM oauth_states WHERE state = ?')
      .get(state) as
      | {
          state: string;
          redirect_uri: string;
          poll_id: string | null;
          keep_logged_in: number;
          expires_at: number;
        }
      | undefined;
    db.prepare('DELETE FROM oauth_states WHERE state = ?').run(state);

    if (!stateRow || stateRow.expires_at <= Date.now()) {
      const msg = '보안 상태(state) 검증에 실패했거나 시간이 만료되었습니다. 다시 시도해 주세요.';
      updatePollError(stateRow?.poll_id, 'invalid_state', msg);
      res.status(400).send(
        renderPopupResultHtml(
          { type: 'NAVER_OAUTH_ERROR', error: 'invalid_state', message: msg },
          '보안 검증 만료',
          msg,
          true,
        ),
      );
      return;
    }

    const creds = getNaverCredentials();
    if (!creds) {
      const msg = '서버 네이버 OAuth 환경변수가 설정되지 않았습니다.';
      updatePollError(stateRow.poll_id, 'server_misconfigured', msg);
      res.status(503).send(
        renderPopupResultHtml(
          { type: 'NAVER_OAUTH_ERROR', error: 'server_misconfigured', message: msg },
          '서버 설정 필요',
          msg,
          true,
        ),
      );
      return;
    }

    try {
      // Exchange authorization code for Naver OAuth tokens on server
      const tokenBody = new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        code,
        state,
      });

      const tokenRes = await fetch('https://nid.naver.com/oauth2.0/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: tokenBody.toString(),
      });

      const tokenData = (await tokenRes.json().catch(() => ({}))) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: string | number;
        error?: string;
        error_description?: string;
      };

      if (!tokenRes.ok || !tokenData.access_token) {
        console.error('[Naver Token Error]', tokenRes.status, tokenData.error || tokenData.error_description);
        const msg = '네이버 인증 토큰 교환에 실패했습니다. 잠시 후 다시 시도해 주세요.';
        updatePollError(stateRow.poll_id, tokenData.error || 'token_error', msg);
        res.status(502).send(
          renderPopupResultHtml(
            { type: 'NAVER_OAUTH_ERROR', error: tokenData.error || 'token_error', message: msg },
            '네이버 토큰 교환 실패',
            msg,
            true,
          ),
        );
        return;
      }

      // Fetch Naver user profile with server-held access token
      const profileRes = await fetch('https://openapi.naver.com/v1/nid/me', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const profileJson = (await profileRes.json().catch(() => ({}))) as {
        resultcode?: string;
        message?: string;
        response?: {
          id?: string;
          email?: string;
          nickname?: string;
          profile_image?: string;
        };
      };

      const naverProfile = profileJson?.response;
      const naverId = typeof naverProfile?.id === 'string' ? naverProfile.id.trim() : '';
      if (!profileRes.ok || profileJson?.resultcode !== '00' || !naverId) {
        console.error('[Naver Profile Error]', profileRes.status, profileJson?.resultcode);
        const msg = '네이버 사용자 프로필 정보를 불러오지 못했습니다.';
        updatePollError(stateRow.poll_id, 'profile_error', msg);
        res.status(502).send(
          renderPopupResultHtml(
            { type: 'NAVER_OAUTH_ERROR', error: 'profile_error', message: msg },
            '프로필 조회 실패',
            msg,
            true,
          ),
        );
        return;
      }

      // Store ONLY consented fields; identify strictly by naver_id (never auto-link by email)
      const consentedEmail = sanitizeConsentText(naverProfile?.email, 120);
      const consentedNickname = sanitizeConsentText(naverProfile?.nickname, 32);
      const consentedPhoto = sanitizeSafeHttpsImageUrl(naverProfile?.profile_image);

      const now = Date.now();
      const expiresSec = Number(tokenData.expires_in || 3600);
      const tokenExpiresAt = now + (Number.isFinite(expiresSec) ? expiresSec : 3600) * 1000;
      const accessTokenEnc = encryptSecret(tokenData.access_token);
      const refreshTokenEnc = tokenData.refresh_token ? encryptSecret(tokenData.refresh_token) : null;

      const existing = db
        .prepare('SELECT uid FROM naver_users WHERE naver_id = ?')
        .get(naverId) as { uid: string } | undefined;

      const uid =
        existing?.uid ||
        `naver_${crypto.createHash('sha256').update(`naver:${naverId}`).digest('hex').slice(0, 24)}`;

      if (existing) {
        db.prepare(
          `UPDATE naver_users
           SET email = ?, nickname = ?, profile_image = ?,
               access_token_enc = ?, refresh_token_enc = COALESCE(?, refresh_token_enc),
               token_expires_at = ?, last_login_at = ?
           WHERE naver_id = ?`,
        ).run(
          consentedEmail,
          consentedNickname,
          consentedPhoto,
          accessTokenEnc,
          refreshTokenEnc,
          tokenExpiresAt,
          now,
          naverId,
        );
      } else {
        db.prepare(
          `INSERT INTO naver_users (
             uid, naver_id, email, nickname, profile_image,
             access_token_enc, refresh_token_enc, token_expires_at,
             created_at, last_login_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          uid,
          naverId,
          consentedEmail,
          consentedNickname,
          consentedPhoto,
          accessTokenEnc,
          refreshTokenEnc,
          tokenExpiresAt,
          now,
          now,
        );
      }

      // Create durable or session-only server session + one-time popup-to-iframe exchange code
      const keepLoggedIn = stateRow.keep_logged_in !== 0;
      const sessionToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashToken(sessionToken);
      const sessionExpiry = keepLoggedIn ? now + SESSION_TTL_MS : now + 12 * 60 * 60 * 1000;
      db.prepare(
        'INSERT INTO auth_sessions (token_hash, uid, provider, keep_logged_in, created_at, expires_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ).run(tokenHash, uid, 'naver', keepLoggedIn ? 1 : 0, now, sessionExpiry, now);

      const exchangeCode = crypto.randomBytes(24).toString('base64url');
      db.prepare(
        'INSERT INTO oauth_exchanges (code, session_token, uid, expires_at) VALUES (?, ?, ?, ?)',
      ).run(exchangeCode, sessionToken, uid, now + OAUTH_EXCHANGE_TTL_MS);

      if (stateRow.poll_id) {
        db.prepare(
          'UPDATE oauth_polls SET status = ?, exchange_code = ?, expires_at = ? WHERE poll_id = ?',
        ).run('success', exchangeCode, now + OAUTH_EXCHANGE_TTL_MS, stateRow.poll_id);
      }

      res.setHeader(
        'Set-Cookie',
        buildSessionCookieHeader(req, sessionToken, Math.floor(SESSION_TTL_MS / 1000), keepLoggedIn),
      );
      res.send(
        renderPopupResultHtml(
          { type: 'NAVER_OAUTH_SUCCESS', exchangeCode },
          '네이버 로그인 완료',
          'Archepaw 계정 인증이 완료되었습니다. 이 창은 자동으로 닫힙니다.',
          false,
        ),
      );
    } catch (err) {
      console.error('[Naver Callback Exception]', err);
      const msg = '네이버 인증 처리 중 서버 통신 오류가 발생했습니다.';
      updatePollError(stateRow.poll_id, 'server_error', msg);
      res.status(500).send(
        renderPopupResultHtml(
          { type: 'NAVER_OAUTH_ERROR', error: 'server_error', message: msg },
          '서버 통신 오류',
          msg,
          true,
        ),
      );
    }
  };

  const handleKakaoCallback = async (req: express.Request, res: express.Response) => {
    res.setHeader('Cache-Control', 'no-store');
    purgeExpiredRecords();

    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const errParam = typeof req.query.error === 'string' ? req.query.error.trim() : '';
    const errDesc = typeof req.query.error_description === 'string' ? req.query.error_description.trim() : '';

    const updatePollError = (pollId: string | null | undefined, errorCode: string, message: string) => {
      if (!pollId) return;
      db.prepare(
        'UPDATE oauth_polls SET status = ?, error_code = ?, message = ?, expires_at = ? WHERE poll_id = ?',
      ).run('error', errorCode, message, Date.now() + OAUTH_EXCHANGE_TTL_MS, pollId);
    };

    if (errParam) {
      if (state) {
        const errStateRow = db
          .prepare('SELECT poll_id FROM oauth_states WHERE state = ?')
          .get(state) as { poll_id: string | null } | undefined;
        db.prepare('DELETE FROM oauth_states WHERE state = ?').run(state);
        const cancelMsg = errParam === 'access_denied' ? '카카오 로그인 동의가 취소되었습니다.' : `카카오 로그인 오류: ${errDesc || errParam}`;
        updatePollError(errStateRow?.poll_id, errParam, cancelMsg);
      }
      const msg = errParam === 'access_denied' ? '카카오 로그인 동의가 취소되었습니다.' : `카카오 로그인 오류: ${errDesc || errParam}`;
      res.status(400).send(
        renderPopupResultHtml(
          { type: 'KAKAO_OAUTH_ERROR', error: errParam, message: msg },
          '카카오 로그인 취소 또는 오류',
          msg,
          true,
          '카카오 로그인',
          'K',
          '#FEE500',
        ),
      );
      return;
    }

    if (!code || !state) {
      const msg = '카카오 인증 코드 또는 보안 상태(state) 값이 누락되었습니다.';
      res.status(400).send(
        renderPopupResultHtml(
          { type: 'KAKAO_OAUTH_ERROR', error: 'invalid_request', message: msg },
          '잘못된 인증 요청',
          msg,
          true,
          '카카오 로그인',
          'K',
          '#FEE500',
        ),
      );
      return;
    }

    const stateRow = db
      .prepare('SELECT state, redirect_uri, poll_id, keep_logged_in, expires_at FROM oauth_states WHERE state = ?')
      .get(state) as
      | { state: string; redirect_uri: string; poll_id: string | null; keep_logged_in: number; expires_at: number }
      | undefined;
    db.prepare('DELETE FROM oauth_states WHERE state = ?').run(state);

    if (!stateRow || stateRow.expires_at <= Date.now()) {
      const msg = '로그인 세션 유효 시간이 초과되었습니다. 다시 시도해 주세요.';
      updatePollError(stateRow?.poll_id, 'expired_state', msg);
      res.status(400).send(
        renderPopupResultHtml(
          { type: 'KAKAO_OAUTH_ERROR', error: 'expired_state', message: msg },
          '세션 만료',
          msg,
          true,
          '카카오 로그인',
          'K',
          '#FEE500',
        ),
      );
      return;
    }

    const creds = getKakaoCredentials();
    if (!creds) {
      const msg = '카카오 OAuth 서버 설정이 누락되었습니다.';
      updatePollError(stateRow.poll_id, 'missing_creds', msg);
      res.status(503).send(
        renderPopupResultHtml(
          { type: 'KAKAO_OAUTH_ERROR', error: 'missing_creds', message: msg },
          '서버 설정 오류',
          msg,
          true,
          '카카오 로그인',
          'K',
          '#FEE500',
        ),
      );
      return;
    }

    try {
      const tokenBody = new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: creds.clientId,
        redirect_uri: stateRow.redirect_uri,
        code,
      });
      if (creds.clientSecret) {
        tokenBody.set('client_secret', creds.clientSecret);
      }

      const tokenRes = await fetch('https://kauth.kakao.com/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
        body: tokenBody.toString(),
      });

      const tokenRawText = await tokenRes.text().catch(() => '');
      let tokenData: {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        error?: string;
        error_description?: string;
        error_code?: string;
      } = {};

      try {
        if (tokenRawText) {
          tokenData = JSON.parse(tokenRawText);
        }
      } catch {
        // ignore parse error
      }

      if (!tokenRes.ok || !tokenData.access_token) {
        const errCode = tokenData.error_code || tokenData.error || 'token_error';
        const errDesc = tokenData.error_description || (tokenRes.status ? `HTTP ${tokenRes.status}` : 'Unknown');
        // Secure server logging: NEVER log access_token, client_secret, or auth code
        console.error('[Kakao Token Error]', tokenRes.status, `code=${errCode}`, `desc=${errDesc}`);
        const userMsg = errCode === 'KOE303'
          ? '카카오 Redirect URI 불일치(KOE303)로 토큰 교환에 실패했습니다. 카카오 개발자 콘솔의 Redirect URI를 확인해 주세요.'
          : errCode === 'KOE010'
            ? '카카오 Client Secret 인증 실패(KOE010)입니다. AI Studio Secrets의 KAKAO_CLIENT_SECRET을 확인해 주세요.'
            : errCode === 'KOE320'
              ? '카카오 인가 코드가 만료되었거나 이미 사용되었습니다(KOE320). 다시 로그인해 주세요.'
              : `카카오 인증 토큰 교환에 실패했습니다. (${errCode}: ${errDesc})`;
        updatePollError(stateRow.poll_id, errCode, userMsg);
        res.status(502).send(
          renderPopupResultHtml(
            { type: 'KAKAO_OAUTH_ERROR', error: errCode, message: userMsg },
            '카카오 토큰 교환 실패',
            userMsg,
            true,
            '카카오 로그인',
            'K',
            '#FEE500',
          ),
        );
        return;
      }

      const profileRes = await fetch('https://kapi.kakao.com/v2/user/me', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
          'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8',
        },
      });
      const profileJson = (await profileRes.json().catch(() => ({}))) as {
        id?: number | string;
        kakao_account?: {
          email?: string;
          profile?: {
            nickname?: string;
            profile_image_url?: string;
          };
        };
      };

      const kakaoId = profileJson?.id ? String(profileJson.id).trim() : '';
      if (!profileRes.ok || !kakaoId) {
        console.error('[Kakao Profile Error]', profileRes.status);
        const msg = '카카오 사용자 프로필 정보를 불러오지 못했습니다.';
        updatePollError(stateRow.poll_id, 'profile_error', msg);
        res.status(502).send(
          renderPopupResultHtml(
            { type: 'KAKAO_OAUTH_ERROR', error: 'profile_error', message: msg },
            '프로필 조회 실패',
            msg,
            true,
            '카카오 로그인',
            'K',
            '#FEE500',
          ),
        );
        return;
      }

      const consentedEmail = sanitizeConsentText(profileJson.kakao_account?.email, 120);
      const consentedNickname = sanitizeConsentText(profileJson.kakao_account?.profile?.nickname, 32);
      const consentedPhoto = sanitizeSafeHttpsImageUrl(profileJson.kakao_account?.profile?.profile_image_url);

      const now = Date.now();
      const expiresSec = typeof tokenData.expires_in === 'number' ? tokenData.expires_in : 3600;
      const tokenExpiresAt = now + (Number.isFinite(expiresSec) ? expiresSec : 3600) * 1000;
      const accessTokenEnc = encryptSecret(tokenData.access_token);
      const refreshTokenEnc = tokenData.refresh_token ? encryptSecret(tokenData.refresh_token) : null;

      const socialId = `kakao:${kakaoId}`;
      const existing = db
        .prepare('SELECT uid FROM naver_users WHERE naver_id = ?')
        .get(socialId) as { uid: string } | undefined;

      const uid = existing?.uid || `kakao_${crypto.createHash('sha256').update(socialId).digest('hex').slice(0, 24)}`;

      if (existing) {
        db.prepare(
          `UPDATE naver_users
           SET email = ?, nickname = ?, profile_image = ?,
               access_token_enc = ?, refresh_token_enc = COALESCE(?, refresh_token_enc),
               token_expires_at = ?, last_login_at = ?
           WHERE naver_id = ?`,
        ).run(
          consentedEmail,
          consentedNickname,
          consentedPhoto,
          accessTokenEnc,
          refreshTokenEnc,
          tokenExpiresAt,
          now,
          socialId,
        );
      } else {
        db.prepare(
          `INSERT INTO naver_users (
             uid, naver_id, email, nickname, profile_image,
             access_token_enc, refresh_token_enc, token_expires_at,
             created_at, last_login_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          uid,
          socialId,
          consentedEmail,
          consentedNickname,
          consentedPhoto,
          accessTokenEnc,
          refreshTokenEnc,
          tokenExpiresAt,
          now,
          now,
        );
      }

      const keepLoggedIn = stateRow.keep_logged_in !== 0;
      const sessionToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashToken(sessionToken);
      const sessionExpiry = keepLoggedIn ? now + SESSION_TTL_MS : now + 12 * 60 * 60 * 1000;
      db.prepare(
        'INSERT INTO auth_sessions (token_hash, uid, provider, keep_logged_in, created_at, expires_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ).run(tokenHash, uid, 'kakao', keepLoggedIn ? 1 : 0, now, sessionExpiry, now);

      const exchangeCode = crypto.randomBytes(24).toString('base64url');
      db.prepare(
        'INSERT INTO oauth_exchanges (code, session_token, uid, expires_at) VALUES (?, ?, ?, ?)',
      ).run(exchangeCode, sessionToken, uid, now + OAUTH_EXCHANGE_TTL_MS);

      if (stateRow.poll_id) {
        db.prepare(
          'UPDATE oauth_polls SET status = ?, exchange_code = ?, expires_at = ? WHERE poll_id = ?',
        ).run('success', exchangeCode, now + OAUTH_EXCHANGE_TTL_MS, stateRow.poll_id);
      }

      res.setHeader(
        'Set-Cookie',
        buildSessionCookieHeader(req, sessionToken, Math.floor(SESSION_TTL_MS / 1000), keepLoggedIn),
      );

      const displayName = consentedNickname || consentedEmail || '카카오 회원';
      res.status(200).send(
        renderPopupResultHtml(
          { type: 'KAKAO_OAUTH_SUCCESS', exchangeCode },
          '카카오 로그인 완료!',
          `${displayName}님, 아키포우에 안전하게 연결되었습니다. 잠시 후 창이 닫힙니다.`,
          false,
          '카카오 로그인',
          'K',
          '#FEE500',
        ),
      );
    } catch (err: unknown) {
      console.error('[Kakao Callback Fatal Error]', err);
      const msg = '카카오 로그인 처리 중 서버 내부 오류가 발생했습니다.';
      updatePollError(stateRow.poll_id, 'internal_error', msg);
      res.status(500).send(
        renderPopupResultHtml(
          { type: 'KAKAO_OAUTH_ERROR', error: 'internal_error', message: msg },
          '서버 내부 오류',
          msg,
          true,
          '카카오 로그인',
          'K',
          '#FEE500',
        ),
      );
    }
  };

  const handleDiscordCallback = async (req: express.Request, res: express.Response) => {
    res.setHeader('Cache-Control', 'no-store');
    purgeExpiredRecords();

    const code = typeof req.query.code === 'string' ? req.query.code.trim() : '';
    const state = typeof req.query.state === 'string' ? req.query.state.trim() : '';
    const errParam = typeof req.query.error === 'string' ? req.query.error.trim() : '';
    const errDesc = typeof req.query.error_description === 'string' ? req.query.error_description.trim() : '';

    const updatePollError = (pollId: string | null | undefined, errorCode: string, message: string) => {
      if (!pollId) return;
      db.prepare(
        'UPDATE oauth_polls SET status = ?, error_code = ?, message = ?, expires_at = ? WHERE poll_id = ?',
      ).run('error', errorCode, message, Date.now() + OAUTH_EXCHANGE_TTL_MS, pollId);
    };

    if (errParam) {
      if (state) {
        const errStateRow = db
          .prepare('SELECT poll_id FROM oauth_states WHERE state = ?')
          .get(state) as { poll_id: string | null } | undefined;
        db.prepare('DELETE FROM oauth_states WHERE state = ?').run(state);
        const cancelMsg = errParam === 'access_denied' ? '디스코드 로그인 동의가 취소되었습니다.' : `디스코드 로그인 오류: ${errDesc || errParam}`;
        updatePollError(errStateRow?.poll_id, errParam, cancelMsg);
      }
      const msg = errParam === 'access_denied' ? '디스코드 로그인 동의가 취소되었습니다.' : `디스코드 로그인 오류: ${errDesc || errParam}`;
      res.status(400).send(
        renderPopupResultHtml(
          { type: 'DISCORD_OAUTH_ERROR', error: errParam, message: msg },
          '디스코드 로그인 취소 또는 오류',
          msg,
          true,
          '디스코드 로그인',
          'D',
          '#5865F2',
        ),
      );
      return;
    }

    if (!code || !state) {
      const msg = '디스코드 인증 코드 또는 보안 상태(state) 값이 누락되었습니다.';
      res.status(400).send(
        renderPopupResultHtml(
          { type: 'DISCORD_OAUTH_ERROR', error: 'invalid_request', message: msg },
          '잘못된 인증 요청',
          msg,
          true,
          '디스코드 로그인',
          'D',
          '#5865F2',
        ),
      );
      return;
    }

    const stateRow = db
      .prepare('SELECT state, redirect_uri, poll_id, keep_logged_in, expires_at FROM oauth_states WHERE state = ?')
      .get(state) as
      | { state: string; redirect_uri: string; poll_id: string | null; keep_logged_in: number; expires_at: number }
      | undefined;
    db.prepare('DELETE FROM oauth_states WHERE state = ?').run(state);

    if (!stateRow || stateRow.expires_at <= Date.now()) {
      const msg = '로그인 세션 유효 시간이 초과되었습니다. 다시 시도해 주세요.';
      updatePollError(stateRow?.poll_id, 'expired_state', msg);
      res.status(400).send(
        renderPopupResultHtml(
          { type: 'DISCORD_OAUTH_ERROR', error: 'expired_state', message: msg },
          '세션 만료',
          msg,
          true,
          '디스코드 로그인',
          'D',
          '#5865F2',
        ),
      );
      return;
    }

    const creds = getDiscordCredentials();
    if (!creds) {
      const msg = '디스코드 OAuth 서버 설정이 누락되었습니다.';
      updatePollError(stateRow.poll_id, 'missing_creds', msg);
      res.status(503).send(
        renderPopupResultHtml(
          { type: 'DISCORD_OAUTH_ERROR', error: 'missing_creds', message: msg },
          '서버 설정 오류',
          msg,
          true,
          '디스코드 로그인',
          'D',
          '#5865F2',
        ),
      );
      return;
    }

    try {
      const tokenBody = new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        redirect_uri: stateRow.redirect_uri,
        code,
      });

      const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: tokenBody.toString(),
      });

      const tokenData = (await tokenRes.json().catch(() => ({}))) as {
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        error?: string;
        error_description?: string;
      };

      if (!tokenRes.ok || !tokenData.access_token) {
        console.error('[Discord Token Error]', tokenRes.status, tokenData.error || tokenData.error_description);
        const msg = '디스코드 인증 토큰 교환에 실패했습니다. 잠시 후 다시 시도해 주세요.';
        updatePollError(stateRow.poll_id, tokenData.error || 'token_error', msg);
        res.status(502).send(
          renderPopupResultHtml(
            { type: 'DISCORD_OAUTH_ERROR', error: tokenData.error || 'token_error', message: msg },
            '디스코드 토큰 교환 실패',
            msg,
            true,
            '디스코드 로그인',
            'D',
            '#5865F2',
          ),
        );
        return;
      }

      const profileRes = await fetch('https://discord.com/api/users/@me', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const profileJson = (await profileRes.json().catch(() => ({}))) as {
        id?: string;
        username?: string;
        global_name?: string;
        email?: string;
        avatar?: string;
      };

      const discordId = profileJson?.id ? String(profileJson.id).trim() : '';
      if (!profileRes.ok || !discordId) {
        console.error('[Discord Profile Error]', profileRes.status);
        const msg = '디스코드 사용자 프로필 정보를 불러오지 못했습니다.';
        updatePollError(stateRow.poll_id, 'profile_error', msg);
        res.status(502).send(
          renderPopupResultHtml(
            { type: 'DISCORD_OAUTH_ERROR', error: 'profile_error', message: msg },
            '프로필 조회 실패',
            msg,
            true,
            '디스코드 로그인',
            'D',
            '#5865F2',
          ),
        );
        return;
      }

      const consentedEmail = sanitizeConsentText(profileJson.email, 120);
      const consentedNickname = sanitizeConsentText(profileJson.global_name || profileJson.username, 32);
      let photoUrl: string | null = null;
      if (profileJson.avatar) {
        photoUrl = `https://cdn.discordapp.com/avatars/${discordId}/${profileJson.avatar}.png`;
      }
      const consentedPhoto = sanitizeSafeHttpsImageUrl(photoUrl);

      const now = Date.now();
      const expiresSec = typeof tokenData.expires_in === 'number' ? tokenData.expires_in : 604800;
      const tokenExpiresAt = now + (Number.isFinite(expiresSec) ? expiresSec : 604800) * 1000;
      const accessTokenEnc = encryptSecret(tokenData.access_token);
      const refreshTokenEnc = tokenData.refresh_token ? encryptSecret(tokenData.refresh_token) : null;

      const socialId = `discord:${discordId}`;
      const existing = db
        .prepare('SELECT uid FROM naver_users WHERE naver_id = ?')
        .get(socialId) as { uid: string } | undefined;

      const uid = existing?.uid || `discord_${crypto.createHash('sha256').update(socialId).digest('hex').slice(0, 24)}`;

      if (existing) {
        db.prepare(
          `UPDATE naver_users
           SET email = ?, nickname = ?, profile_image = ?,
               access_token_enc = ?, refresh_token_enc = COALESCE(?, refresh_token_enc),
               token_expires_at = ?, last_login_at = ?
           WHERE naver_id = ?`,
        ).run(
          consentedEmail,
          consentedNickname,
          consentedPhoto,
          accessTokenEnc,
          refreshTokenEnc,
          tokenExpiresAt,
          now,
          socialId,
        );
      } else {
        db.prepare(
          `INSERT INTO naver_users (
             uid, naver_id, email, nickname, profile_image,
             access_token_enc, refresh_token_enc, token_expires_at,
             created_at, last_login_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          uid,
          socialId,
          consentedEmail,
          consentedNickname,
          consentedPhoto,
          accessTokenEnc,
          refreshTokenEnc,
          tokenExpiresAt,
          now,
          now,
        );
      }

      const keepLoggedIn = stateRow.keep_logged_in !== 0;
      const sessionToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashToken(sessionToken);
      const sessionExpiry = keepLoggedIn ? now + SESSION_TTL_MS : now + 12 * 60 * 60 * 1000;
      db.prepare(
        'INSERT INTO auth_sessions (token_hash, uid, provider, keep_logged_in, created_at, expires_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ).run(tokenHash, uid, 'discord', keepLoggedIn ? 1 : 0, now, sessionExpiry, now);

      const exchangeCode = crypto.randomBytes(24).toString('base64url');
      db.prepare(
        'INSERT INTO oauth_exchanges (code, session_token, uid, expires_at) VALUES (?, ?, ?, ?)',
      ).run(exchangeCode, sessionToken, uid, now + OAUTH_EXCHANGE_TTL_MS);

      if (stateRow.poll_id) {
        db.prepare(
          'UPDATE oauth_polls SET status = ?, exchange_code = ?, expires_at = ? WHERE poll_id = ?',
        ).run('success', exchangeCode, now + OAUTH_EXCHANGE_TTL_MS, stateRow.poll_id);
      }

      res.setHeader(
        'Set-Cookie',
        buildSessionCookieHeader(req, sessionToken, Math.floor(SESSION_TTL_MS / 1000), keepLoggedIn),
      );

      const displayName = consentedNickname || consentedEmail || '디스코드 회원';
      res.status(200).send(
        renderPopupResultHtml(
          { type: 'DISCORD_OAUTH_SUCCESS', exchangeCode },
          '디스코드 로그인 완료!',
          `${displayName}님, 아키포우에 안전하게 연결되었습니다. 잠시 후 창이 닫힙니다.`,
          false,
          '디스코드 로그인',
          'D',
          '#5865F2',
        ),
      );
    } catch (err: unknown) {
      console.error('[Discord Callback Fatal Error]', err);
      const msg = '디스코드 로그인 처리 중 서버 내부 오류가 발생했습니다.';
      updatePollError(stateRow.poll_id, 'internal_error', msg);
      res.status(500).send(
        renderPopupResultHtml(
          { type: 'DISCORD_OAUTH_ERROR', error: 'internal_error', message: msg },
          '서버 내부 오류',
          msg,
          true,
          '디스코드 로그인',
          'D',
          '#5865F2',
        ),
      );
    }
  };

  app.get(['/auth/naver/callback', '/auth/naver/callback/', '/api/auth/naver/callback'], (req, res) => {
    void handleNaverCallback(req, res);
  });

  app.get(['/api/auth/kakao/callback', '/auth/kakao/callback', '/auth/kakao/callback/'], (req, res) => {
    void handleKakaoCallback(req, res);
  });

  app.get(['/api/auth/discord/callback', '/auth/discord/callback', '/auth/discord/callback/'], (req, res) => {
    void handleDiscordCallback(req, res);
  });

  // Exchanges single-use popup code inside the app/iframe context so the Partitioned HttpOnly cookie is stored in-frame
  app.post(['/api/auth/naver/exchange', '/api/auth/kakao/exchange', '/api/auth/discord/exchange'], (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }

    purgeExpiredRecords();
    const code = typeof req.body?.exchangeCode === 'string' ? req.body.exchangeCode.trim() : '';
    if (!code) {
      res.status(400).json({ success: false, error: '교환 코드가 누락되었습니다.' });
      return;
    }

    const row = db
      .prepare('SELECT code, session_token, uid, expires_at FROM oauth_exchanges WHERE code = ?')
      .get(code) as
      | { code: string; session_token: string; uid: string; expires_at: number }
      | undefined;
    db.prepare('DELETE FROM oauth_exchanges WHERE code = ?').run(code);

    if (!row || row.expires_at <= Date.now()) {
      res.status(400).json({ success: false, error: '로그인 교환 코드가 만료되었습니다. 다시 로그인해 주세요.' });
      return;
    }

    const sessRow = db
      .prepare('SELECT keep_logged_in FROM auth_sessions WHERE token_hash = ?')
      .get(hashToken(row.session_token)) as { keep_logged_in: number } | undefined;
    const keepLoggedIn = sessRow ? sessRow.keep_logged_in !== 0 : true;

    const bundle = getUserBundle(row.uid);
    if (!bundle) {
      res.status(404).json({ success: false, error: '계정 정보를 찾을 수 없습니다.' });
      return;
    }

    res.setHeader(
      'Set-Cookie',
      buildSessionCookieHeader(req, row.session_token, Math.floor(SESSION_TTL_MS / 1000), keepLoggedIn),
    );
    res.json({ success: true, keepLoggedIn, ...bundle });
  });

  // Update keep-logged-in persistence on an active Naver session
  app.post(['/api/auth/naver/session-persistence', '/api/auth/kakao/session-persistence', '/api/auth/discord/session-persistence'], (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }

    const authSess = getAuthenticatedUid(req);
    const rawToken = readSessionTokenFromCookie(req);
    if (!authSess || !rawToken) {
      res.status(401).json({ success: false, error: '활성 네이버 세션이 없습니다.' });
      return;
    }

    const keepLoggedIn = Boolean(req.body?.keepLoggedIn);
    const now = Date.now();
    const nextExpiry = keepLoggedIn ? now + SESSION_TTL_MS : now + 12 * 60 * 60 * 1000;
    db.prepare('UPDATE auth_sessions SET keep_logged_in = ?, expires_at = ? WHERE token_hash = ?').run(
      keepLoggedIn ? 1 : 0,
      nextExpiry,
      authSess.tokenHash,
    );

    res.setHeader(
      'Set-Cookie',
      buildSessionCookieHeader(req, rawToken, Math.floor(SESSION_TTL_MS / 1000), keepLoggedIn),
    );
    res.json({ success: true, keepLoggedIn });
  });

  // Session restore endpoint on page load / return visit
  app.get('/api/auth/session', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const authSess = getAuthenticatedUid(req);
    if (!authSess) {
      res.json({ authenticated: false, user: null });
      return;
    }
    const bundle = getUserBundle(authSess.uid);
    if (!bundle) {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, keepLoggedIn: authSess.keepLoggedIn, ...bundle });
  });

  // Secure Logout (destroys server session + clears HttpOnly cookie)
  app.post(['/api/auth/naver/logout', '/api/auth/kakao/logout', '/api/auth/discord/logout'], async (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }

    const authSess = getAuthenticatedUid(req);
    if (authSess) {
      const userRow = db
        .prepare('SELECT access_token_enc FROM naver_users WHERE uid = ?')
        .get(authSess.uid) as { access_token_enc: string } | undefined;
      db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').run(authSess.tokenHash);

      const creds = getNaverCredentials();
      const accessToken = decryptSecret(userRow?.access_token_enc);
      if (creds && accessToken) {
        try {
          const revokeBody = new URLSearchParams({
            grant_type: 'delete',
            client_id: creds.clientId,
            client_secret: creds.clientSecret,
            access_token: accessToken,
            service_provider: 'NAVER',
          });
          await fetch('https://nid.naver.com/oauth2.0/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: revokeBody.toString(),
          });
        } catch {
          // Best-effort upstream revocation; local session is already terminated
        }
      }
    }

    res.setHeader('Set-Cookie', buildSessionCookieHeader(req, '', 0));
    res.json({ success: true });
  });

  // Persist Archepaw in-game profile per Naver UID
  app.post(['/api/auth/naver/profile', '/api/auth/kakao/profile', '/api/auth/discord/profile'], (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const authSess = getAuthenticatedUid(req);
    if (!authSess) {
      res.status(401).json({ success: false, error: '로그인이 필요합니다.' });
      return;
    }
    const rawNickname = typeof req.body?.nickname === 'string' ? req.body.nickname : '';
    const nickname = rawNickname.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 20);
    if (!nickname) {
      res.status(400).json({ success: false, error: '올바른 닉네임을 입력해 주세요.' });
      return;
    }
    const rawAvatar = typeof req.body?.avatarData === 'string' ? req.body.avatarData.slice(0, 175000) : '';
    const rawKind = req.body?.avatarKind;
    const avatarKind = rawKind === 'naver' || rawKind === 'upload' ? rawKind : 'none';

    db.prepare(
      'UPDATE naver_users SET game_nickname = ?, game_avatar_data = ?, game_avatar_kind = ? WHERE uid = ?',
    ).run(nickname, rawAvatar, avatarKind, authSess.uid);

    res.json({ success: true });
  });

  // Persist Naver user's saved servers
  app.post(['/api/auth/naver/servers', '/api/auth/kakao/servers', '/api/auth/discord/servers'], (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const authSess = getAuthenticatedUid(req);
    if (!authSess) {
      res.status(401).json({ success: false, error: '로그인이 필요합니다.' });
      return;
    }
    const id = typeof req.body?.id === 'string' ? req.body.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) : '';
    const name = typeof req.body?.name === 'string' ? req.body.name.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 32) : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 28) : '';
    const lastPlayedAt =
      typeof req.body?.lastPlayedAt === 'number' && Number.isFinite(req.body.lastPlayedAt)
        ? Math.max(0, Math.floor(req.body.lastPlayedAt))
        : 0;
    if (!id || !name || !code) {
      res.status(400).json({ success: false, error: '서버 정보가 올바르지 않습니다.' });
      return;
    }

    db.prepare(
      `INSERT INTO naver_saved_servers (uid, id, name, code, last_played_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(uid, id) DO UPDATE SET name = excluded.name, code = excluded.code, last_played_at = excluded.last_played_at`,
    ).run(authSess.uid, id, name, code, lastPlayedAt);

    res.json({ success: true });
  });

  app.delete(['/api/auth/naver/servers/:id', '/api/auth/kakao/servers/:id', '/api/auth/discord/servers/:id'], (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const authSess = getAuthenticatedUid(req);
    if (!authSess) {
      res.status(401).json({ success: false, error: '로그인이 필요합니다.' });
      return;
    }
    const id = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (!id) {
      res.status(400).json({ success: false });
      return;
    }
    db.prepare('DELETE FROM naver_saved_servers WHERE uid = ? AND id = ?').run(authSess.uid, id);
    res.json({ success: true });
  });

  app.post(['/api/auth/naver/history', '/api/auth/kakao/history', '/api/auth/discord/history'], (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const authSess = getAuthenticatedUid(req);
    if (!authSess) {
      res.status(401).json({ success: false, error: '로그인이 필요합니다.' });
      return;
    }
    const id = typeof req.body?.id === 'string' ? req.body.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 28) : '';
    const serverName =
      typeof req.body?.serverName === 'string'
        ? req.body.serverName.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 32)
        : '';
    const directConnect = req.body?.directConnect ? 1 : 0;
    const playedAt =
      typeof req.body?.playedAt === 'number' && Number.isFinite(req.body.playedAt)
        ? Math.max(0, Math.floor(req.body.playedAt))
        : Date.now();
    if (!id || !code) {
      res.status(400).json({ success: false, error: '플레이 기록 정보가 올바르지 않습니다.' });
      return;
    }

    db.prepare(
      `INSERT INTO naver_play_history (uid, id, code, server_name, direct_connect, played_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(uid, id) DO UPDATE SET server_name = excluded.server_name, direct_connect = excluded.direct_connect, played_at = excluded.played_at`,
    ).run(authSess.uid, id, code, serverName, directConnect, playedAt);

    res.json({ success: true });
  });

  app.delete(['/api/auth/naver/history/:id', '/api/auth/kakao/history/:id', '/api/auth/discord/history/:id'], (req, res) => {
    if (!verifyMutationCsrf(req)) {
      res.status(403).json({ success: false, error: '허용되지 않은 요청 출처입니다.' });
      return;
    }
    const authSess = getAuthenticatedUid(req);
    if (!authSess) {
      res.status(401).json({ success: false, error: '로그인이 필요합니다.' });
      return;
    }
    const id = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (!id) {
      res.status(400).json({ success: false });
      return;
    }
    db.prepare('DELETE FROM naver_play_history WHERE uid = ? AND id = ?').run(authSess.uid, id);
    res.json({ success: true });
  });
}
