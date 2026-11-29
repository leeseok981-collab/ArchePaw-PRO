import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import express from 'express';
import nodemailer from 'nodemailer';
import { WebSocketServer, WebSocket } from 'ws';
import { issueTurnstileGrant, registerNaverAuthRoutes } from './server/naverAuth.ts';
import { registerInquiryRoutes } from './server/inquiries.ts';
import { registerFriendRoutes } from './server/friends.ts';
import { registerArchiTalkRoutes } from './server/architalk.ts';
import { registerArchepawAIRoutes } from './server/archepawAI.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

/**
 * Resolves a clean public Shared App origin so links copied inside the builder preview
 * (`ais-dev-*`) point to the public Shared App URL (`ais-pre-*`) instead of redirecting
 * external visitors to an auth/history page.
 */
function resolveShareBaseUrl(): string | null {
  const raw = process.env.SHARED_APP_URL || process.env.APP_URL || '';
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.hostname.startsWith('ais-dev-')) {
      parsed.hostname = 'ais-pre-' + parsed.hostname.slice('ais-dev-'.length);
    }
    return parsed.origin;
  } catch {
    return null;
  }
}
const SHARE_BASE_URL = resolveShareBaseUrl();

// ---------------- VALIDATION HELPERS ----------------

const ROOM_ID_RE = /^[a-zA-Z0-9_-]{1,28}$/;

const VALID_HOUSING_KINDS = new Set([
  'floor',
  'balcony',
  'porch_stairs',
  'bridge_deck',
  'treehouse_deck',
  'wall',
  'half_wall',
  'gable_wall',
  'arch_wall',
  'fence',
  'pillar',
  'doorway',
  'door',
  'fence_gate',
  'double_gate',
  'window_wall',
  'shutter_window',
  'ceiling',
  'flat_roof',
  'roof',
  'hip_roof',
  'gazebo',
  'stairs',
  'wall_torch',
  'banner',
  'ceiling_light',
  'bed',
  'chair',
  'sofa',
  'table',
  'cabinet',
  'bookshelf',
  'rug',
  'fireplace',
  'garden_lantern',
  'planter',
  'campfire_pit',
  'farm_plot',
  'cooking_counter',
  'workbench',
]);

const VALID_HOUSING_MATERIALS = new Set(['wood', 'forest_log', 'stone', 'half_timber', 'iron_fort']);

const VALID_HOUSING_COLORS = new Set([
  'natural',
  'ivory',
  'terracotta',
  'cedar',
  'sage',
  'cobalt',
  'charcoal',
  'ochre',
]);

const VALID_EDGES = new Set(['n', 'e', 's', 'w']);

const VALID_CLASSES = new Set([
  'warrior',
  'archer',
  'healer',
  'mage',
  'rogue',
  'martial_artist',
  'spellblade',
  'summoner',
]);

const VALID_WEAPONS = new Set([
  'crystal_sword',
  'stone_axe',
  'stone_pickaxe',
  'hunter_blade',
  'iron_axe',
  'iron_pickaxe',
  'essence_battleaxe',
  'rune_greatsword',
  'recurve_bow',
  'windstrider_bow',
  'azure_star_bow',
  'emerald_wing_staff',
  'sanctuary_staff',
  'seraphic_staff',
  'crystal_wand',
  'amethyst_wand',
  'astral_nova_staff',
  'tactical_dagger',
  'viper_dagger',
  'eclipse_dagger',
  'cloth_wraps',
  'iron_knuckles',
  'dragon_fist_wraps',
  'arcane_rune_sword',
  'astral_spellblade',
  'sovereign_magic_sword',
  'soul_flame_staff',
  'phantom_pact_staff',
  'abyssal_sovereign_staff',
  'flame_sword',
]);

const VALID_ARMORS = new Set([
  'pioneer_denim',
  'wild_leather',
  'iron_plate',
  'frost_wolf_cloak',
  'rune_paladin',
  'olive_puffer',
  'forest_stalker',
  'gale_hawk_garb',
  'cream_cardigan',
  'ivory_acolyte',
  'seraph_vestment',
  'violet_hoodie',
  'amethyst_robe',
  'astral_archmage',
  'stealth_cargo',
  'nightshade_gear',
  'eclipse_shroud',
  'martial_gi',
  'crimson_dragon_gi',
  'celestial_brawler_gi',
  'spellblade_cloak',
  'astral_knight_plate',
  'arcane_sovereign_mail',
  'summoner_cloak',
  'soul_binder_robe',
  'abyssal_necrolord_vestment',
]);

const VALID_EMOTES = new Set(['wave', 'sit', 'cheer', 'dance', 'bow', 'victory']);

const VALID_FOODS = new Set([
  'apple',
  'berry',
  'mushroom',
  'honey',
  'coconut',
  'cactus_fruit',
  'carrot',
  'meat',
  'wheat',
  'carrot_soup',
  'berry_jam',
  'honey_wheat_bread',
  'grilled_skewer',
  'royal_steak',
]);

const VALID_SEEDS = new Set(['carrot_seed', 'berry_seed', 'wheat_seed']);

const VALID_GAME_MODES = new Set(['survival', 'creative']);

const VALID_DAILY_QUEST_IDS = new Set([
  'daily_gather_wood',
  'daily_mine_ore',
  'daily_hunt_monsters',
  'daily_harvest_food',
  'daily_build_or_plant',
  'daily_coop_challenge',
]);

const VALID_SPAWN_EGG_IDS = new Set([
  'forest_slime',
  'meadow_boar',
  'frost_wolf',
  'night_skeleton',
  'night_wraith',
  'water_slime',
  'wind_slime',
  'ember_wolf',
  'sand_scorpion',
  'water_spirit',
  'wind_spirit',
  'fire_spirit',
  'earth_spirit',
  'water_spirit_king',
  'wind_spirit_king',
  'fire_spirit_king',
  'earth_spirit_king',
  'elder_tusk_boss',
  'alpha_frost_boss',
  'rune_golem_boss',
  'coastal_titan_boss',
  'azure_dragon_boss',
  'white_tiger_boss',
  'vermilion_bird_boss',
  'black_tortoise_boss',
  'frost_golem',
  'rock_mole',
  'coral_crab',
  'fire_bat',
  'gale_wolf',
]);

function getServerDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 16);
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeRoomId(raw: string | null): string {
  if (raw && ROOM_ID_RE.test(raw)) return raw;
  return 'main';
}

function sanitizeId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().slice(0, 64);
  if (!/^[a-zA-Z0-9_:-]{1,64}$/.test(cleaned)) return null;
  return cleaned;
}

interface RemotePlayerState {
  id: string;
  name: string;
  playerClass: string;
  gameMode: 'survival' | 'creative';
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  isSprinting: boolean;
  isGrounded: boolean;
  swinging: boolean;
  weapon: string;
  armor: string;
  emote: string | null;
  heldFood?: string | null;
  eating?: boolean;
  hp?: number;
  maxHp?: number;
  level?: number;
}

interface SharedMapPing {
  id: string;
  kind: 'danger' | 'interest';
  x: number;
  z: number;
  senderId: string;
  senderName: string;
  label?: string;
  createdAt: number;
  expiresAt: number;
}

interface SharedSpawnedMonster {
  id: string;
  eggId: string;
  x: number;
  z: number;
  worldTier: number;
  summonerName: string;
}

interface SharedHousingTile {
  id: string;
  kind: string;
  material: string;
  color: string;
  gx: number;
  gz: number;
  level: number;
  edge: string | null;
  rotationStep: number;
  rotationY?: number;
  gridSnapped?: boolean;
  freeX?: number;
  freeZ?: number;
  heightOffset?: number;
  baseY: number;
  isDoorOpen?: boolean;
  durability?: number;
  maxDurability?: number;
  farmSeed?: string | null;
  farmProgress?: number;
  farmWatered?: boolean;
  ownerId: string;
}

interface SharedLandPlot {
  id: string;
  x: number;
  z: number;
  radius: number;
  ownerId: string;
  ownerName: string;
}

interface RoomPlayerEntry {
  ws: WebSocket | null;
  state: RemotePlayerState;
  lastSeenAt: number;
}

interface WorldRoom {
  id: string;
  gameMode: 'survival' | 'creative';
  gameModeLocked: boolean;
  dailyDate: string;
  dailyProgress: Record<string, number>;
  dailyContributors: Record<string, string>;
  spawnedMonsters: Map<string, SharedSpawnedMonster>;
  players: Map<string, RoomPlayerEntry>;
  housing: Map<string, SharedHousingTile>;
  plots: Map<string, SharedLandPlot>;
  pings: Map<string, SharedMapPing>;
  housingRev: number;
  plotsRev: number;
  dailyRev: number;
  spawnRev: number;
  pingsRev: number;
  lastActivityAt: number;
}

const MAX_HOUSING_PER_ROOM = 900;
const MAX_PLOTS_PER_ROOM = 40;
const MAX_SPAWNED_MONSTERS_PER_ROOM = 40;
const MAX_PINGS_PER_ROOM = 24;
const PING_TTL_MS = 45_000;
const MAX_PLAYERS_PER_ROOM = 32;
const MAX_ROOMS = 200;
const MAX_MSGS_PER_SECOND = 60;
const rooms = new Map<string, WorldRoom>();

function getActiveRoomPings(room: WorldRoom, now = Date.now()): SharedMapPing[] {
  let pruned = false;
  for (const [id, p] of room.pings) {
    if (p.expiresAt <= now) {
      room.pings.delete(id);
      pruned = true;
    }
  }
  if (pruned) room.pingsRev++;
  return Array.from(room.pings.values());
}

function addRoomMapPing(
  room: WorldRoom,
  raw: Record<string, unknown>,
  senderId: string,
  senderName: string,
): SharedMapPing | null {
  const kind = raw.kind === 'danger' || raw.kind === 'interest' ? raw.kind : null;
  if (!kind) return null;
  const now = Date.now();
  getActiveRoomPings(room, now);
  if (room.pings.size >= MAX_PINGS_PER_ROOM) {
    const oldestKey = room.pings.keys().next().value;
    if (oldestKey) room.pings.delete(oldestKey);
  }
  const id = sanitizeId(raw.id) || `ping_${crypto.randomUUID().slice(0, 10)}`;
  const rawLabel = typeof raw.label === 'string' ? raw.label : '';
  const cleanLabel = rawLabel.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 32);
  const ping: SharedMapPing = {
    id,
    kind,
    x: clampNum(raw.x, -800, 800, 0),
    z: clampNum(raw.z, -800, 800, 0),
    senderId,
    senderName,
    label: cleanLabel || (kind === 'danger' ? '위험 핑' : '관심 핑'),
    createdAt: now,
    expiresAt: now + PING_TTL_MS,
  };
  room.pings.set(id, ping);
  room.pingsRev++;
  return ping;
}

function ensureRoomDailyDate(room: WorldRoom): void {
  const today = getServerDateKey();
  if (room.dailyDate !== today) {
    room.dailyDate = today;
    room.dailyProgress = {};
    room.dailyContributors = {};
    room.dailyRev++;
  }
}

function getRoomDailyPayload(room: WorldRoom) {
  ensureRoomDailyDate(room);
  return {
    dateKey: room.dailyDate,
    progress: { ...room.dailyProgress },
    contributors: { ...room.dailyContributors },
  };
}

function getOrCreateRoom(roomId: string, requestedMode?: string | null): WorldRoom | null {
  let room = rooms.get(roomId);
  const validReqMode =
    typeof requestedMode === 'string' && VALID_GAME_MODES.has(requestedMode)
      ? (requestedMode as 'survival' | 'creative')
      : null;

  if (!room) {
    if (rooms.size >= MAX_ROOMS) {
      // Evict oldest empty room if available
      let evicted = false;
      for (const [rid, existing] of rooms) {
        if (existing.players.size === 0) {
          rooms.delete(rid);
          evicted = true;
          break;
        }
      }
      if (!evicted) return null;
    }
    room = {
      id: roomId,
      gameMode: validReqMode ?? 'survival',
      gameModeLocked: validReqMode !== null,
      dailyDate: getServerDateKey(),
      dailyProgress: {},
      dailyContributors: {},
      spawnedMonsters: new Map(),
      players: new Map(),
      housing: new Map(),
      plots: new Map(),
      pings: new Map(),
      housingRev: 1,
      plotsRev: 1,
      dailyRev: 1,
      spawnRev: 1,
      pingsRev: 1,
      lastActivityAt: Date.now(),
    };
    rooms.set(roomId, room);
  } else if (!room.gameModeLocked && validReqMode && room.players.size === 0) {
    room.gameMode = validReqMode;
    room.gameModeLocked = true;
  }
  ensureRoomDailyDate(room);
  room.lastActivityAt = Date.now();
  return room;
}

function broadcast(room: WorldRoom, payload: unknown, excludeId?: string): void {
  const serialized = JSON.stringify(payload);
  for (const [pid, client] of room.players) {
    if (pid === excludeId) continue;
    if (client.ws && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}

function validateHousingPayload(raw: unknown, ownerId: string): SharedHousingTile | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const id = sanitizeId(o.id);
  if (!id) return null;
  if (typeof o.kind !== 'string' || !VALID_HOUSING_KINDS.has(o.kind)) return null;
  if (typeof o.material !== 'string' || !VALID_HOUSING_MATERIALS.has(o.material)) return null;
  const color = typeof o.color === 'string' && VALID_HOUSING_COLORS.has(o.color) ? o.color : 'natural';
  const edge = typeof o.edge === 'string' && VALID_EDGES.has(o.edge) ? o.edge : null;

  return {
    id,
    kind: o.kind,
    material: o.material,
    color,
    gx: Math.round(clampNum(o.gx, -260, 260, 0)),
    gz: Math.round(clampNum(o.gz, -260, 260, 0)),
    level: Math.round(clampNum(o.level, 0, 8, 0)),
    edge,
    rotationStep: Math.round(clampNum(o.rotationStep, 0, 3, 0)),
    rotationY: typeof o.rotationY === 'number' && Number.isFinite(o.rotationY)
      ? clampNum(o.rotationY, -Math.PI * 4, Math.PI * 4, 0)
      : undefined,
    gridSnapped: typeof o.gridSnapped === 'boolean' ? o.gridSnapped : true,
    freeX: typeof o.freeX === 'number' && Number.isFinite(o.freeX) ? clampNum(o.freeX, -800, 800, 0) : undefined,
    freeZ: typeof o.freeZ === 'number' && Number.isFinite(o.freeZ) ? clampNum(o.freeZ, -800, 800, 0) : undefined,
    heightOffset: typeof o.heightOffset === 'number' && Number.isFinite(o.heightOffset)
      ? clampNum(o.heightOffset, -2, 6, 0)
      : 0,
    baseY: clampNum(o.baseY, -20, 120, 0),
    isDoorOpen: Boolean(o.isDoorOpen),
    durability: typeof o.durability === 'number' && Number.isFinite(o.durability)
      ? clampNum(o.durability, 0, 2000, 120)
      : undefined,
    maxDurability: typeof o.maxDurability === 'number' && Number.isFinite(o.maxDurability)
      ? clampNum(o.maxDurability, 1, 2000, 120)
      : undefined,
    farmSeed: typeof o.farmSeed === 'string' && VALID_SEEDS.has(o.farmSeed) ? o.farmSeed : undefined,
    farmProgress:
      typeof o.farmProgress === 'number' && Number.isFinite(o.farmProgress)
        ? clampNum(o.farmProgress, 0, 1, 0)
        : undefined,
    farmWatered: typeof o.farmWatered === 'boolean' ? o.farmWatered : undefined,
    ownerId,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '128kb' }));

  // Fast Brotli + Gzip compression for JS/CSS/HTML/JSON/SVG to minimize shared-link download time
  app.use((req, res, next) => {
    const accept = String(req.headers['accept-encoding'] || '');
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    const useBr = accept.includes('br');
    const useGz = accept.includes('gzip');
    if ((!useBr && !useGz) || req.headers.upgrade) {
      next();
      return;
    }

    const origWrite = res.write.bind(res) as typeof res.write;
    const origEnd = res.end.bind(res) as typeof res.end;
    let compStream: zlib.BrotliCompress | zlib.Gzip | null = null;
    let decided = false;

    const shouldCompress = () => {
      const ce = res.getHeader('Content-Encoding');
      if (ce) return false;
      const ct = String(res.getHeader('Content-Type') || '').toLowerCase();
      return (
        ct.includes('javascript') ||
        ct.includes('text/') ||
        ct.includes('json') ||
        ct.includes('svg') ||
        ct.includes('wasm')
      );
    };

    const ensureStream = () => {
      if (decided) return;
      decided = true;
      if (shouldCompress()) {
        res.removeHeader('Content-Length');
        res.setHeader('Vary', 'Accept-Encoding');
        if (useBr) {
          res.setHeader('Content-Encoding', 'br');
          compStream = zlib.createBrotliCompress({
            params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
          });
        } else {
          res.setHeader('Content-Encoding', 'gzip');
          compStream = zlib.createGzip({ level: 5 });
        }
        compStream.on('data', (chunk) => {
          origWrite(chunk);
        });
        compStream.on('end', () => {
          origEnd();
        });
      }
    };

    res.write = ((chunk: unknown, encoding?: unknown, cb?: unknown) => {
      ensureStream();
      if (compStream) {
        return compStream.write(chunk as Buffer, encoding as BufferEncoding, cb as () => void);
      }
      return origWrite(chunk as Buffer, encoding as BufferEncoding, cb as () => void);
    }) as typeof res.write;

    res.end = ((chunk?: unknown, encoding?: unknown, cb?: unknown) => {
      ensureStream();
      if (compStream) {
        if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') {
          compStream.end(chunk as Buffer, encoding as BufferEncoding, cb as () => void);
        } else {
          compStream.end(typeof chunk === 'function' ? (chunk as () => void) : undefined);
        }
        return res;
      }
      return origEnd(chunk as Buffer, encoding as BufferEncoding, cb as () => void);
    }) as typeof res.end;

    next();
  });

  // Cache character portraits and static public assets aggressively
  const publicAssetsDir = path.resolve(__dirname, 'public/assets');
  if (fs.existsSync(publicAssetsDir)) {
    app.use('/assets', express.static(publicAssetsDir, { maxAge: '7d', immutable: true }));
  }

  // Allow cross-origin access for public game sync while keeping /api/auth, /api/inquiries, /api/friends, /api/architalk, and /api/livekit strict and non-wildcard
  app.use((req, res, next) => {
    if (
      req.path.startsWith('/api/auth') ||
      req.path.startsWith('/api/inquiries') ||
      req.path.startsWith('/api/friends') ||
      req.path.startsWith('/api/architalk') ||
      req.path.startsWith('/api/livekit')
    ) {
      next();
      return;
    }
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  registerNaverAuthRoutes(app);
  registerInquiryRoutes(app);
  registerArchepawAIRoutes(app);
  const archiTalk = registerArchiTalkRoutes(app);
  registerFriendRoutes(app, { onFriendshipChanged: archiTalk.notifyFriendshipChanged });

  // Clean public share URL endpoint so shared links open the game directly
  app.get('/api/share-config', (_req, res) => {
    res.json({ shareBaseUrl: SHARE_BASE_URL });
  });

  const TURNSTILE_SECRET = process.env.TURNSTILE_SECRET || '0x4AAAAAAGVhDLXvQaqsb4h4458cM1IbI2U';
  const usedTurnstileTokens = new Set<string>();

  app.post('/api/verify-turnstile', async (req, res) => {
    try {
      const { token } = req.body || {};
      if (!token || typeof token !== 'string') {
        res.status(400).json({ success: false, error: '인증 토큰이 누락되었습니다.' });
        return;
      }
      if (usedTurnstileTokens.has(token)) {
        res.status(400).json({ success: false, error: '이미 사용된 인증 토큰입니다. 다시 인증해 주세요.' });
        return;
      }

      const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret: TURNSTILE_SECRET,
          response: token,
          remoteip: typeof ip === 'string' ? ip : ip[0],
        }),
      });

      const data = (await verifyRes.json()) as { success: boolean; 'error-codes'?: string[] };
      if (data && data.success) {
        usedTurnstileTokens.add(token);
        if (usedTurnstileTokens.size > 2000) {
          const first = usedTurnstileTokens.values().next().value;
          if (first) usedTurnstileTokens.delete(first);
        }
        res.json({ success: true, grant: issueTurnstileGrant() });
      } else {
        res.status(400).json({
          success: false,
          error: '보안 인증 검증에 실패했습니다. 다시 시도해 주세요.',
          details: data?.['error-codes'] || [],
        });
      }
    } catch (err) {
      console.error('Turnstile verification error:', err);
      res.status(500).json({ success: false, error: '보안 인증 서버 통신 중 오류가 발생했습니다.' });
    }
  });

  // Universal 6-Digit Email Verification Store & Endpoints (Resend / SMTP / Gmail OAuth)
  interface PendingEmailCode {
    code: string;
    email: string;
    expiresAt: number;
    attempts: number;
    lastSentAt: number;
  }
  const emailVerificationStore = new Map<string, PendingEmailCode>();
  const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  const resolveSmtpConfig = () => {
    const user = (process.env.SMTP_USER || '').trim();
    const pass = (process.env.SMTP_PASS || '').trim();
    if (!user || !pass) return null;

    let host = (process.env.SMTP_HOST || '').trim();
    if (!host) {
      const domain = user.split('@')[1]?.toLowerCase() || '';
      if (domain === 'naver.com') host = 'smtp.naver.com';
      else if (domain === 'daum.net' || domain === 'hanmail.net' || domain === 'kakao.com') host = 'smtp.daum.net';
      else if (domain === 'outlook.com' || domain === 'hotmail.com' || domain === 'live.com') host = 'smtp-mail.outlook.com';
      else host = 'smtp.gmail.com';
    }
    const port = Number(process.env.SMTP_PORT || 465);
    const secure = port === 465;
    const from = (process.env.SMTP_FROM || process.env.MAIL_FROM || user).trim();
    return { host, port, secure, user, pass, from };
  };

  const toBase64Url = (input: string | Buffer): string =>
    Buffer.from(input)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

  app.get('/api/auth/email-capabilities', (_req, res) => {
    const hasResend = Boolean((process.env.RESEND_API_KEY || '').trim());
    const hasSmtp = Boolean(resolveSmtpConfig());
    res.json({
      serverMailerReady: hasResend || hasSmtp,
    });
  });

  app.post('/api/auth/send-email-code', async (req, res) => {
    try {
      const authHeader = String(req.headers.authorization || '');
      const accessToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const requestedEmail =
        typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

      if (requestedEmail && (requestedEmail.length > 120 || !EMAIL_RE.test(requestedEmail))) {
        res.status(400).json({
          success: false,
          error: '올바른 이메일 주소 형식을 입력해 주세요.',
        });
        return;
      }

      const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
      const smtpConfig = resolveSmtpConfig();

      let gmailSenderEmail = '';
      if (!resendApiKey && !smtpConfig && accessToken) {
        const profileRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!profileRes.ok) {
          const errBody = await profileRes.text().catch(() => '');
          console.error('[Gmail Profile Error]', profileRes.status, errBody);
          res.status(401).json({
            success: false,
            error: 'Google 계정 메일 정보를 확인할 수 없습니다. 다시 로그인하여 Gmail 권한을 허용해 주세요.',
          });
          return;
        }
        const profileData = (await profileRes.json()) as { emailAddress?: string };
        gmailSenderEmail = (profileData.emailAddress || '').trim().toLowerCase();
      }

      const targetEmail = requestedEmail || gmailSenderEmail;
      if (!targetEmail || !EMAIL_RE.test(targetEmail)) {
        res.status(400).json({
          success: false,
          error: '인증 코드를 받을 이메일 주소를 입력해 주세요.',
        });
        return;
      }

      if (!resendApiKey && !smtpConfig && !gmailSenderEmail) {
        res.status(422).json({
          success: false,
          code: 'NO_SERVER_MAILER',
          error:
            '6자리 코드 직접 발송용 서버 메일(SMTP/Resend) 또는 Google 메일 연동이 없습니다. 아래 "모든 이메일 인증 메일 보내기"를 이용해 주세요.',
        });
        return;
      }

      const now = Date.now();
      const existing = emailVerificationStore.get(targetEmail);
      if (existing && now - existing.lastSentAt < 20_000 && existing.expiresAt > now) {
        const waitSec = Math.ceil((20_000 - (now - existing.lastSentAt)) / 1000);
        res.status(429).json({
          success: false,
          error: `잠시 후 다시 시도해 주세요 (${waitSec}초 후 재발송 가능).`,
        });
        return;
      }

      const code = String(crypto.randomInt(100000, 1000000));
      const subjectText = '[ArchePaw] 로그인 · 회원가입 이메일 보안 인증 코드';
      const bodyLines = [
        '안녕하세요, ArchePaw입니다.',
        '',
        '요청하신 6자리 이메일 인증 코드는 아래와 같습니다.',
        '',
        `인증 코드: ${code}`,
        '',
        '이 코드는 발급 시점부터 5분 동안 유효합니다.',
        '본인이 요청하지 않은 경우 이 메일을 무시해 주세요.',
      ].join('\r\n');

      let sent = false;
      let deliveryChannel = '';

      // 1) Resend HTTP API (universal recipient delivery)
      if (resendApiKey) {
        const fromAddr = (process.env.MAIL_FROM || 'ArchePaw <onboarding@resend.dev>').trim();
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddr,
            to: [targetEmail],
            subject: subjectText,
            text: bodyLines,
          }),
        });
        if (resendRes.ok) {
          sent = true;
          deliveryChannel = 'resend';
        } else {
          const resendErr = await resendRes.text().catch(() => '');
          console.error('[Resend Send Error]', resendRes.status, resendErr);
        }
      }

      // 2) Server SMTP via nodemailer (universal recipient delivery)
      if (!sent && smtpConfig) {
        try {
          const transporter = nodemailer.createTransport({
            host: smtpConfig.host,
            port: smtpConfig.port,
            secure: smtpConfig.secure,
            auth: {
              user: smtpConfig.user,
              pass: smtpConfig.pass,
            },
          });
          await transporter.sendMail({
            from: smtpConfig.from,
            to: targetEmail,
            subject: subjectText,
            text: bodyLines,
          });
          sent = true;
          deliveryChannel = 'smtp';
        } catch (smtpErr) {
          console.error('[SMTP Send Error]', smtpErr);
        }
      }

      // 3) Signed-in user's Gmail OAuth token (can deliver to any requested valid email)
      if (!sent && accessToken && gmailSenderEmail) {
        const subjectB64 = Buffer.from(subjectText, 'utf8').toString('base64');
        const mimeMessage = [
          `From: ${gmailSenderEmail}`,
          `To: ${targetEmail}`,
          `Subject: =?UTF-8?B?${subjectB64}?=`,
          'MIME-Version: 1.0',
          'Content-Type: text/plain; charset="UTF-8"',
          'Content-Transfer-Encoding: 8bit',
          '',
          bodyLines,
        ].join('\r\n');

        const sendRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ raw: toBase64Url(mimeMessage) }),
        });

        if (sendRes.ok) {
          sent = true;
          deliveryChannel = 'gmail';
        } else {
          const sendErr = await sendRes.text().catch(() => '');
          console.error('[Gmail Send Error]', sendRes.status, sendErr);
        }
      }

      if (!sent) {
        res.status(502).json({
          success: false,
          error: '인증 메일 발송에 실패했습니다. 메일 발송 설정 또는 Gmail 권한을 확인해 주세요.',
        });
        return;
      }

      emailVerificationStore.set(targetEmail, {
        code,
        email: targetEmail,
        expiresAt: now + 5 * 60_000,
        attempts: 0,
        lastSentAt: now,
      });

      if (emailVerificationStore.size > 500) {
        for (const [k, v] of emailVerificationStore) {
          if (v.expiresAt <= now) emailVerificationStore.delete(k);
        }
      }

      res.json({
        success: true,
        email: targetEmail,
        channel: deliveryChannel,
        expiresInSeconds: 300,
      });
    } catch (err) {
      console.error('Send email verification code error:', err);
      res.status(500).json({ success: false, error: '인증 코드 발송 중 서버 오류가 발생했습니다.' });
    }
  });

  app.post('/api/auth/verify-email-code', (req, res) => {
    try {
      const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim() : '';

      if (!rawEmail) {
        res.status(400).json({ success: false, error: '인증할 이메일 주소가 누락되었습니다.' });
        return;
      }
      if (!/^\d{6}$/.test(rawCode)) {
        res.status(400).json({ success: false, error: '6자리 숫자 인증 코드를 정확히 입력해 주세요.' });
        return;
      }

      const record = emailVerificationStore.get(rawEmail);
      if (!record) {
        res.status(400).json({
          success: false,
          error: '발송된 인증 코드가 없습니다. 먼저 "이메일에 인증 코드 보내기"를 눌러주세요.',
        });
        return;
      }

      const now = Date.now();
      if (record.expiresAt <= now) {
        emailVerificationStore.delete(rawEmail);
        res.status(400).json({
          success: false,
          error: '인증 코드 유효시간(5분)이 만료되었습니다. 인증 코드를 다시 발송해 주세요.',
        });
        return;
      }

      if (record.attempts >= 5) {
        emailVerificationStore.delete(rawEmail);
        res.status(429).json({
          success: false,
          error: '인증 시도 횟수를 초과했습니다. 인증 코드를 새로 발송해 주세요.',
        });
        return;
      }

      if (record.code !== rawCode) {
        record.attempts += 1;
        const left = Math.max(0, 5 - record.attempts);
        res.status(400).json({
          success: false,
          error: `인증 코드가 일치하지 않습니다. (남은 시도 ${left}회)`,
        });
        return;
      }

      emailVerificationStore.delete(rawEmail);
      res.json({ success: true, email: rawEmail });
    } catch (err) {
      console.error('Verify email code error:', err);
      res.status(500).json({ success: false, error: '이메일 인증 확인 중 오류가 발생했습니다.' });
    }
  });

  // Lightweight room info API
  app.get('/api/rooms/:roomId', (req, res) => {
    const roomId = sanitizeRoomId(req.params.roomId);
    const room = rooms.get(roomId);
    res.json({
      roomId,
      roomGameMode: room ? room.gameMode : 'survival',
      onlineCount: room ? room.players.size : 0,
      housingCount: room ? room.housing.size : 0,
    });
  });

  // Unified HTTP fallback sync endpoint (shares exact same WorldRoom state with WebSocket clients)
  app.post('/api/rooms/:roomId/sync', (req, res) => {
    const roomId = sanitizeRoomId(req.params.roomId);
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const requestedMode = typeof body.gameMode === 'string' ? body.gameMode : null;
    const room = getOrCreateRoom(roomId, requestedMode);
    if (!room) {
      res.status(503).json({ error: 'Server room capacity reached' });
      return;
    }
    const now = Date.now();
    let playerId = sanitizeId(body.playerId);
    const fallbackName = `냥기사 #${Math.floor(1000 + Math.random() * 8999)}`;
    const playerName = sanitizeName(body.name, fallbackName);

    if (!playerId) {
      playerId = `p_${crypto.randomUUID().slice(0, 12)}`;
    }

    let entry = room.players.get(playerId);
    if (!entry) {
      if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
        res.status(503).json({ error: 'Room full' });
        return;
      }
      const initialState: RemotePlayerState = {
        id: playerId,
        name: playerName,
        playerClass: typeof body.playerClass === 'string' && VALID_CLASSES.has(body.playerClass) ? body.playerClass : 'warrior',
        gameMode: room.gameMode,
        x: clampNum(body.x, -800, 800, 0),
        y: clampNum(body.y, -20, 120, 0),
        z: clampNum(body.z, -800, 800, 6.2),
        yaw: clampNum(body.yaw, -Math.PI * 4, Math.PI * 4, Math.PI),
        speed: clampNum(body.speed, 0, 25, 0),
        isSprinting: Boolean(body.isSprinting),
        isGrounded: body.isGrounded !== false,
        swinging: Boolean(body.swinging),
        weapon: typeof body.weapon === 'string' && VALID_WEAPONS.has(body.weapon) ? body.weapon : 'crystal_sword',
        armor: typeof body.armor === 'string' && VALID_ARMORS.has(body.armor) ? body.armor : 'pioneer_denim',
        emote: typeof body.emote === 'string' && VALID_EMOTES.has(body.emote) ? body.emote : null,
        heldFood: typeof body.heldFood === 'string' && VALID_FOODS.has(body.heldFood) ? body.heldFood : null,
        eating: Boolean(body.eating),
        hp: typeof body.hp === 'number' ? clampNum(body.hp, 0, 99999, 100) : 100,
        maxHp: typeof body.maxHp === 'number' ? clampNum(body.maxHp, 1, 99999, 100) : 100,
        level: typeof body.level === 'number' ? Math.round(clampNum(body.level, 1, 999, 1)) : 1,
      };
      entry = { ws: null, state: initialState, lastSeenAt: now };
      room.players.set(playerId, entry);
      broadcast(room, { type: 'player:join', player: initialState }, playerId);
    } else {
      entry.lastSeenAt = now;
      const s = entry.state;
      s.name = sanitizeName(body.name, s.name);
      if (typeof body.playerClass === 'string' && VALID_CLASSES.has(body.playerClass)) {
        s.playerClass = body.playerClass;
      }
      if (typeof body.gameMode === 'string' && VALID_GAME_MODES.has(body.gameMode)) {
        s.gameMode = body.gameMode as 'survival' | 'creative';
      }
      if (typeof body.x === 'number') s.x = clampNum(body.x, -800, 800, s.x);
      if (typeof body.y === 'number') s.y = clampNum(body.y, -20, 120, s.y);
      if (typeof body.z === 'number') s.z = clampNum(body.z, -800, 800, s.z);
      if (typeof body.yaw === 'number') s.yaw = clampNum(body.yaw, -Math.PI * 4, Math.PI * 4, s.yaw);
      if (typeof body.speed === 'number') s.speed = clampNum(body.speed, 0, 25, 0);
      if (typeof body.isSprinting === 'boolean') s.isSprinting = body.isSprinting;
      if (typeof body.isGrounded === 'boolean') s.isGrounded = body.isGrounded;
      if (typeof body.swinging === 'boolean') s.swinging = body.swinging;
      if (typeof body.weapon === 'string' && VALID_WEAPONS.has(body.weapon)) s.weapon = body.weapon;
      if (typeof body.armor === 'string' && VALID_ARMORS.has(body.armor)) s.armor = body.armor;
      if (body.emote === null || (typeof body.emote === 'string' && VALID_EMOTES.has(body.emote))) {
        s.emote = body.emote as string | null;
      }
      if (body.heldFood === null || (typeof body.heldFood === 'string' && VALID_FOODS.has(body.heldFood))) {
        s.heldFood = body.heldFood as string | null;
      }
      if (typeof body.eating === 'boolean') s.eating = body.eating;
      if (typeof body.hp === 'number') s.hp = clampNum(body.hp, 0, 99999, s.hp ?? 100);
      if (typeof body.maxHp === 'number') s.maxHp = clampNum(body.maxHp, 1, 99999, s.maxHp ?? 100);
      if (typeof body.level === 'number') s.level = Math.round(clampNum(body.level, 1, 999, s.level ?? 1));
      broadcast(room, { type: 'player:state', player: s }, playerId);
    }

    // Apply queued housing/plot actions from HTTP client
    if (Array.isArray(body.actions)) {
      for (const rawAct of body.actions.slice(0, 24)) {
        if (!rawAct || typeof rawAct !== 'object') continue;
        const act = rawAct as Record<string, unknown>;
        if (act.type === 'housing:upsert') {
          const tile = validateHousingPayload(act.tile, playerId);
          if (tile && (room.housing.has(tile.id) || room.housing.size < MAX_HOUSING_PER_ROOM)) {
            room.housing.set(tile.id, tile);
            room.housingRev++;
            broadcast(room, { type: 'housing:upsert', tile }, playerId);
          }
        } else if (act.type === 'housing:delete') {
          const id = sanitizeId(act.id);
          if (id && room.housing.has(id)) {
            room.housing.delete(id);
            room.housingRev++;
            broadcast(room, { type: 'housing:delete', id }, playerId);
          }
        } else if (act.type === 'housing:damage') {
          const id = sanitizeId(act.id);
          const existing = id ? room.housing.get(id) : undefined;
          if (id && existing) {
            const nextDur = clampNum(act.durability, 0, existing.maxDurability ?? 2000, existing.durability ?? 100);
            if (nextDur <= 0) {
              room.housing.delete(id);
              room.housingRev++;
              broadcast(room, { type: 'housing:delete', id, destroyed: true }, playerId);
            } else {
              existing.durability = nextDur;
              room.housingRev++;
              broadcast(room, { type: 'housing:damage', id, durability: nextDur }, playerId);
            }
          }
        } else if (act.type === 'plot:claim' && act.plot && typeof act.plot === 'object') {
          const p = act.plot as Record<string, unknown>;
          const id = sanitizeId(p.id);
          if (id && (room.plots.has(id) || room.plots.size < MAX_PLOTS_PER_ROOM)) {
            const sharedPlot: SharedLandPlot = {
              id,
              x: clampNum(p.x, -520, 520, 0),
              z: clampNum(p.z, -520, 520, 0),
              radius: clampNum(p.radius, 4, 24, 9.5),
              ownerId: playerId,
              ownerName: entry.state.name,
            };
            room.plots.set(id, sharedPlot);
            room.plotsRev++;
            broadcast(room, { type: 'plot:claim', plot: sharedPlot }, playerId);
          }
        } else if (act.type === 'daily:progress') {
          const qId = typeof act.questId === 'string' ? act.questId : '';
          if (VALID_DAILY_QUEST_IDS.has(qId)) {
            ensureRoomDailyDate(room);
            const delta = Math.round(clampNum(act.delta, 1, 50, 1));
            const prevVal = room.dailyProgress[qId] ?? 0;
            room.dailyProgress[qId] = Math.min(999, prevVal + delta);
            room.dailyContributors[qId] = entry.state.name;
            room.dailyRev++;
            broadcast(room, { type: 'daily:state', dailyQuests: getRoomDailyPayload(room) });
          }
        } else if (act.type === 'monster:spawn_egg') {
          const id = sanitizeId(act.id);
          const eggId = typeof act.eggId === 'string' ? act.eggId : '';
          if (id && VALID_SPAWN_EGG_IDS.has(eggId) && !room.spawnedMonsters.has(id)) {
            if (room.spawnedMonsters.size >= MAX_SPAWNED_MONSTERS_PER_ROOM) {
              const oldestKey = room.spawnedMonsters.keys().next().value;
              if (oldestKey) room.spawnedMonsters.delete(oldestKey);
            }
            const monster: SharedSpawnedMonster = {
              id,
              eggId,
              x: clampNum(act.x, -600, 600, 0),
              z: clampNum(act.z, -600, 600, 0),
              worldTier: Math.round(clampNum(act.worldTier, 1, 10, 1)),
              summonerName: entry.state.name,
            };
            room.spawnedMonsters.set(id, monster);
            room.spawnRev++;
            broadcast(room, { type: 'monster:spawn_egg', monster }, playerId);
          }
        } else if (act.type === 'room:set_mode') {
          if (typeof act.gameMode === 'string' && VALID_GAME_MODES.has(act.gameMode)) {
            room.gameMode = act.gameMode as 'survival' | 'creative';
            room.gameModeLocked = true;
            entry.state.gameMode = room.gameMode;
            broadcast(room, { type: 'room:mode', gameMode: room.gameMode });
          }
        } else if (act.type === 'map:ping') {
          const ping = addRoomMapPing(room, act, playerId, entry.state.name);
          if (ping) {
            broadcast(room, { type: 'map:ping', ping }, playerId);
          }
        } else if (act.type === 'player:event') {
          const kind = typeof act.kind === 'string' ? act.kind : '';
          const label = sanitizeName(act.label, '');
          if (
            (kind === 'eat_food' || kind === 'daily_complete' || kind === 'boss_defeat') &&
            label.length > 0
          ) {
            broadcast(
              room,
              {
                type: 'player:event',
                kind,
                label: String(act.label).replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 60),
                playerName: entry.state.name,
              },
              playerId,
            );
          }
        } else if (act.type === 'teleport:request') {
          const targetPlayerId = typeof act.targetPlayerId === 'string' ? act.targetPlayerId.trim() : '';
          const target = room.players.get(targetPlayerId);
          if (target && targetPlayerId !== playerId) {
            const reqPayload = {
              type: 'teleport:request',
              fromPlayerId: playerId,
              fromPlayerName: entry.state.name,
              targetPlayerId,
            };
            if (target.ws && target.ws.readyState === WebSocket.OPEN) {
              target.ws.send(JSON.stringify(reqPayload));
            }
          }
        } else if (act.type === 'teleport:accept') {
          const requesterPlayerId = typeof act.requesterPlayerId === 'string' ? act.requesterPlayerId.trim() : '';
          const requester = room.players.get(requesterPlayerId);
          if (requester) {
            const accPayload = {
              type: 'teleport:accept',
              acceptorPlayerId: playerId,
              acceptorPlayerName: entry.state.name,
              x: entry.state.x,
              y: entry.state.y,
              z: entry.state.z,
            };
            if (requester.ws && requester.ws.readyState === WebSocket.OPEN) {
              requester.ws.send(JSON.stringify(accPayload));
            }
          }
        }
      }
    }

    // Disconnect HTTP-only player explicitly if leaving
    if (body.leave === true) {
      room.players.delete(playerId);
      broadcast(room, { type: 'player:leave', id: playerId }, playerId);
      res.json({ ok: true });
      return;
    }

    const activePings = getActiveRoomPings(room, now);
    const knownRevs =
      body.knownRevs && typeof body.knownRevs === 'object'
        ? (body.knownRevs as Record<string, unknown>)
        : null;
    const needHousing = !knownRevs || knownRevs.housing !== room.housingRev;
    const needPlots = !knownRevs || knownRevs.plots !== room.plotsRev;
    const needDaily = !knownRevs || knownRevs.daily !== room.dailyRev;
    const needSpawn = !knownRevs || knownRevs.spawn !== room.spawnRev;
    const needPings = !knownRevs || knownRevs.pings !== room.pingsRev;

    res.json({
      playerId,
      roomId: room.id,
      roomGameMode: room.gameMode,
      playerName: entry.state.name,
      shareBaseUrl: SHARE_BASE_URL,
      revs: {
        housing: room.housingRev,
        plots: room.plotsRev,
        daily: room.dailyRev,
        spawn: room.spawnRev,
        pings: room.pingsRev,
      },
      players: Array.from(room.players.values())
        .filter((c) => c.state.id !== playerId)
        .map((c) => c.state),
      ...(needHousing ? { housing: Array.from(room.housing.values()) } : {}),
      ...(needPlots ? { plots: Array.from(room.plots.values()) } : {}),
      ...(needDaily ? { dailyQuests: getRoomDailyPayload(room) } : {}),
      ...(needSpawn ? { spawnedMonsters: Array.from(room.spawnedMonsters.values()) } : {}),
      ...(needPings ? { pings: activePings } : {}),
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 32 * 1024,
  });

  server.on('upgrade', (req, socket, head) => {
    try {
      const pathname = new URL(req.url || '/', 'http://localhost').pathname;
      if (pathname === '/ws') {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      } else if (pathname === '/ws/architalk') {
        archiTalk.handleUpgrade(req, socket, head);
      } else {
        socket.destroy();
      }
    } catch {
      socket.destroy();
    }
  });

  // Periodic stale-room cleanup, HTTP-client timeout sweep & WebSocket heartbeat
  const aliveMap = new WeakMap<WebSocket, boolean>();
  const heartbeatInterval = setInterval(() => {
    for (const ws of wss.clients) {
      if (aliveMap.get(ws) === false) {
        ws.terminate();
        continue;
      }
      aliveMap.set(ws, false);
      ws.ping();
    }
    const now = Date.now();
    for (const [rid, room] of rooms) {
      // Sweep timed-out HTTP-polled players (>10s silent)
      for (const [pid, client] of room.players) {
        if (!client.ws && now - client.lastSeenAt > 10_000) {
          room.players.delete(pid);
          broadcast(room, { type: 'player:leave', id: pid });
        }
      }
      if (room.players.size === 0 && now - room.lastActivityAt > 1000 * 60 * 30) {
        rooms.delete(rid);
      }
    }
  }, 8_000);

  wss.on('close', () => clearInterval(heartbeatInterval));

  wss.on('connection', (ws, req) => {
    aliveMap.set(ws, true);
    ws.on('pong', () => aliveMap.set(ws, true));

    const url = new URL(req.url || '/ws', 'http://localhost');
    const roomId = sanitizeRoomId(url.searchParams.get('room'));
    const requestedMode = url.searchParams.get('mode');
    const fallbackName = `모험가 #${Math.floor(1000 + Math.random() * 8999)}`;
    const playerName = sanitizeName(url.searchParams.get('name'), fallbackName);
    const playerId = `p_${crypto.randomUUID().slice(0, 12)}`;

    const room = getOrCreateRoom(roomId, requestedMode);
    if (!room || room.players.size >= MAX_PLAYERS_PER_ROOM) {
      ws.close(1013, 'Room capacity reached');
      return;
    }
    const initialState: RemotePlayerState = {
      id: playerId,
      name: playerName,
      playerClass: 'warrior',
      gameMode: room.gameMode,
      x: 0,
      y: 0,
      z: 6.2,
      yaw: Math.PI,
      speed: 0,
      isSprinting: false,
      isGrounded: true,
      swinging: false,
      weapon: 'crystal_sword',
      armor: 'pioneer_denim',
      emote: null,
      heldFood: null,
      eating: false,
      hp: 100,
      maxHp: 100,
      level: 1,
    };

    room.players.set(playerId, { ws, state: initialState, lastSeenAt: Date.now() });

    // Send full initial state to joining player
    ws.send(
      JSON.stringify({
        type: 'init',
        playerId,
        roomId: room.id,
        roomGameMode: room.gameMode,
        playerName,
        shareBaseUrl: SHARE_BASE_URL,
        players: Array.from(room.players.values())
          .filter((c) => c.state.id !== playerId)
          .map((c) => c.state),
        housing: Array.from(room.housing.values()),
        plots: Array.from(room.plots.values()),
        dailyQuests: getRoomDailyPayload(room),
        spawnedMonsters: Array.from(room.spawnedMonsters.values()),
        pings: getActiveRoomPings(room),
      }),
    );

    // Notify everyone else in the room
    broadcast(room, { type: 'player:join', player: initialState }, playerId);

    let msgWindowStart = Date.now();
    let msgCountInWindow = 0;

    ws.on('message', (rawBuf) => {
      const now = Date.now();
      if (now - msgWindowStart >= 1000) {
        msgWindowStart = now;
        msgCountInWindow = 0;
      }
      msgCountInWindow++;
      if (msgCountInWindow > MAX_MSGS_PER_SECOND) return;

      room.lastActivityAt = now;
      let msg: Record<string, unknown>;
      try {
        const parsed = JSON.parse(rawBuf.toString('utf8'));
        if (!parsed || typeof parsed !== 'object') return;
        msg = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      const type = msg.type;
      if (typeof type !== 'string') return;

      if (type === 'player:state') {
        const client = room.players.get(playerId);
        if (!client) return;
        const s = client.state;
        s.x = clampNum(msg.x, -800, 800, s.x);
        s.y = clampNum(msg.y, -20, 120, s.y);
        s.z = clampNum(msg.z, -800, 800, s.z);
        s.yaw = clampNum(msg.yaw, -Math.PI * 4, Math.PI * 4, s.yaw);
        s.speed = clampNum(msg.speed, 0, 25, 0);
        s.isSprinting = Boolean(msg.isSprinting);
        s.isGrounded = msg.isGrounded !== false;
        s.swinging = Boolean(msg.swinging);
        if (typeof msg.playerClass === 'string' && VALID_CLASSES.has(msg.playerClass)) {
          s.playerClass = msg.playerClass;
        }
        if (typeof msg.gameMode === 'string' && VALID_GAME_MODES.has(msg.gameMode)) {
          s.gameMode = msg.gameMode as 'survival' | 'creative';
        }
        if (typeof msg.weapon === 'string' && VALID_WEAPONS.has(msg.weapon)) {
          s.weapon = msg.weapon;
        }
        if (typeof msg.armor === 'string' && VALID_ARMORS.has(msg.armor)) {
          s.armor = msg.armor;
        }
        s.emote = typeof msg.emote === 'string' && VALID_EMOTES.has(msg.emote) ? msg.emote : null;
        if (msg.heldFood === null || (typeof msg.heldFood === 'string' && VALID_FOODS.has(msg.heldFood))) {
          s.heldFood = msg.heldFood as string | null;
        }
        if (typeof msg.eating === 'boolean') {
          s.eating = msg.eating;
        }
        if (typeof msg.hp === 'number') {
          s.hp = clampNum(msg.hp, 0, 99999, s.hp ?? 100);
        }
        if (typeof msg.maxHp === 'number') {
          s.maxHp = clampNum(msg.maxHp, 1, 99999, s.maxHp ?? 100);
        }
        if (typeof msg.level === 'number') {
          s.level = Math.round(clampNum(msg.level, 1, 999, s.level ?? 1));
        }
        if (typeof msg.name === 'string') {
          s.name = sanitizeName(msg.name, s.name);
        }
        broadcast(room, { type: 'player:state', player: s }, playerId);
        return;
      }

      if (type === 'player:rename') {
        const client = room.players.get(playerId);
        if (!client) return;
        client.state.name = sanitizeName(msg.name, client.state.name);
        broadcast(room, { type: 'player:state', player: client.state }, playerId);
        return;
      }

      if (type === 'housing:upsert') {
        const tile = validateHousingPayload(msg.tile, playerId);
        if (!tile) return;
        if (!room.housing.has(tile.id) && room.housing.size >= MAX_HOUSING_PER_ROOM) {
          return;
        }
        room.housing.set(tile.id, tile);
        room.housingRev++;
        broadcast(room, { type: 'housing:upsert', tile }, playerId);
        return;
      }

      if (type === 'housing:delete') {
        const id = sanitizeId(msg.id);
        if (!id || !room.housing.has(id)) return;
        room.housing.delete(id);
        room.housingRev++;
        broadcast(room, { type: 'housing:delete', id }, playerId);
        return;
      }

      if (type === 'housing:damage') {
        const id = sanitizeId(msg.id);
        if (!id) return;
        const existing = room.housing.get(id);
        if (!existing) return;
        const nextDur = clampNum(msg.durability, 0, existing.maxDurability ?? 2000, existing.durability ?? 100);
        if (nextDur <= 0) {
          room.housing.delete(id);
          room.housingRev++;
          broadcast(room, { type: 'housing:delete', id, destroyed: true }, playerId);
        } else {
          existing.durability = nextDur;
          room.housingRev++;
          broadcast(room, { type: 'housing:damage', id, durability: nextDur }, playerId);
        }
        return;
      }

      if (type === 'plot:claim') {
        if (!msg.plot || typeof msg.plot !== 'object') return;
        const p = msg.plot as Record<string, unknown>;
        const id = sanitizeId(p.id);
        if (!id) return;
        if (!room.plots.has(id) && room.plots.size >= MAX_PLOTS_PER_ROOM) return;
        const client = room.players.get(playerId);
        const sharedPlot: SharedLandPlot = {
          id,
          x: clampNum(p.x, -520, 520, 0),
          z: clampNum(p.z, -520, 520, 0),
          radius: clampNum(p.radius, 4, 24, 9.5),
          ownerId: playerId,
          ownerName: client?.state.name || playerName,
        };
        room.plots.set(id, sharedPlot);
        room.plotsRev++;
        broadcast(room, { type: 'plot:claim', plot: sharedPlot }, playerId);
        return;
      }

      if (type === 'daily:progress') {
        const qId = typeof msg.questId === 'string' ? msg.questId : '';
        if (!VALID_DAILY_QUEST_IDS.has(qId)) return;
        ensureRoomDailyDate(room);
        const delta = Math.round(clampNum(msg.delta, 1, 50, 1));
        const client = room.players.get(playerId);
        const prevVal = room.dailyProgress[qId] ?? 0;
        room.dailyProgress[qId] = Math.min(999, prevVal + delta);
        room.dailyContributors[qId] = client?.state.name || playerName;
        room.dailyRev++;
        broadcast(room, { type: 'daily:state', dailyQuests: getRoomDailyPayload(room) });
        return;
      }

      if (type === 'monster:spawn_egg') {
        const id = sanitizeId(msg.id);
        const eggId = typeof msg.eggId === 'string' ? msg.eggId : '';
        if (!id || !VALID_SPAWN_EGG_IDS.has(eggId) || room.spawnedMonsters.has(id)) return;
        if (room.spawnedMonsters.size >= MAX_SPAWNED_MONSTERS_PER_ROOM) {
          const oldestKey = room.spawnedMonsters.keys().next().value;
          if (oldestKey) room.spawnedMonsters.delete(oldestKey);
        }
        const client = room.players.get(playerId);
        const monster: SharedSpawnedMonster = {
          id,
          eggId,
          x: clampNum(msg.x, -600, 600, 0),
          z: clampNum(msg.z, -600, 600, 0),
          worldTier: Math.round(clampNum(msg.worldTier, 1, 10, 1)),
          summonerName: client?.state.name || playerName,
        };
        room.spawnedMonsters.set(id, monster);
        room.spawnRev++;
        broadcast(room, { type: 'monster:spawn_egg', monster }, playerId);
        return;
      }

      if (type === 'room:set_mode') {
        if (typeof msg.gameMode !== 'string' || !VALID_GAME_MODES.has(msg.gameMode)) return;
        room.gameMode = msg.gameMode as 'survival' | 'creative';
        room.gameModeLocked = true;
        const client = room.players.get(playerId);
        if (client) client.state.gameMode = room.gameMode;
        broadcast(room, { type: 'room:mode', gameMode: room.gameMode });
        return;
      }

      if (type === 'map:ping') {
        const client = room.players.get(playerId);
        const ping = addRoomMapPing(room, msg, playerId, client?.state.name || playerName);
        if (ping) {
          broadcast(room, { type: 'map:ping', ping }, playerId);
        }
        return;
      }

      if (type === 'player:event') {
        const kind = typeof msg.kind === 'string' ? msg.kind : '';
        const rawLabel = typeof msg.label === 'string' ? msg.label : '';
        const label = rawLabel.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 60);
        if (
          (kind === 'eat_food' || kind === 'daily_complete' || kind === 'boss_defeat') &&
          label.length > 0
        ) {
          const client = room.players.get(playerId);
          broadcast(
            room,
            {
              type: 'player:event',
              kind,
              label,
              playerName: client?.state.name || playerName,
            },
            playerId,
          );
        }
      }

      if (type === 'teleport:request') {
        const targetPlayerId = typeof msg.targetPlayerId === 'string' ? msg.targetPlayerId.trim() : '';
        const target = room.players.get(targetPlayerId);
        const client = room.players.get(playerId);
        if (target && targetPlayerId !== playerId) {
          const reqPayload = {
            type: 'teleport:request',
            fromPlayerId: playerId,
            fromPlayerName: client?.state.name || playerName,
            targetPlayerId,
          };
          if (target.ws && target.ws.readyState === WebSocket.OPEN) {
            target.ws.send(JSON.stringify(reqPayload));
          }
        }
        return;
      }

      if (type === 'teleport:accept') {
        const requesterPlayerId = typeof msg.requesterPlayerId === 'string' ? msg.requesterPlayerId.trim() : '';
        const requester = room.players.get(requesterPlayerId);
        const client = room.players.get(playerId);
        if (requester && client) {
          const accPayload = {
            type: 'teleport:accept',
            acceptorPlayerId: playerId,
            acceptorPlayerName: client.state.name || playerName,
            x: client.state.x,
            y: client.state.y,
            z: client.state.z,
          };
          if (requester.ws && requester.ws.readyState === WebSocket.OPEN) {
            requester.ws.send(JSON.stringify(accPayload));
          }
        }
        return;
      }
    });

    ws.on('close', () => {
      room.players.delete(playerId);
      room.lastActivityAt = Date.now();
      broadcast(room, { type: 'player:leave', id: playerId });
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      // Pre-compress JS/CSS/HTML in memory with Brotli + Gzip for zero-latency shared-link delivery
      const staticCache = new Map<
        string,
        { raw: Buffer; br: Buffer; gz: Buffer; contentType: string; etag: string }
      >();
      const getMime = (file: string): string | null => {
        if (file.endsWith('.js') || file.endsWith('.mjs')) return 'application/javascript; charset=utf-8';
        if (file.endsWith('.css')) return 'text/css; charset=utf-8';
        if (file.endsWith('.html')) return 'text/html; charset=utf-8';
        if (file.endsWith('.svg')) return 'image/svg+xml';
        if (file.endsWith('.json')) return 'application/json; charset=utf-8';
        return null;
      };
      const cacheFile = (urlPath: string, fullPath: string) => {
        const contentType = getMime(fullPath);
        if (!contentType) return;
        try {
          const raw = fs.readFileSync(fullPath);
          const br = zlib.brotliCompressSync(raw, {
            params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
          });
          const gz = zlib.gzipSync(raw, { level: 6 });
          const etag = `"${crypto.createHash('md5').update(raw).digest('hex').slice(0, 16)}"`;
          staticCache.set(urlPath, { raw, br, gz, contentType, etag });
        } catch {
          // fallback to express.static
        }
      };

      cacheFile('/index.html', path.join(distDir, 'index.html'));
      const assetsDir = path.join(distDir, 'assets');
      if (fs.existsSync(assetsDir)) {
        for (const f of fs.readdirSync(assetsDir)) {
          cacheFile(`/assets/${f}`, path.join(assetsDir, f));
        }
      }

      app.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        const key = req.path === '/' ? '/index.html' : req.path;
        const entry = staticCache.get(key);
        if (!entry) return next();
        if (req.headers['if-none-match'] === entry.etag) {
          res.status(304).end();
          return;
        }
        const accept = String(req.headers['accept-encoding'] || '');
        res.setHeader('Content-Type', entry.contentType);
        res.setHeader('ETag', entry.etag);
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader(
          'Cache-Control',
          key.startsWith('/assets/') ? 'public, max-age=2592000, immutable' : 'no-cache',
        );
        if (accept.includes('br')) {
          res.setHeader('Content-Encoding', 'br');
          res.setHeader('Content-Length', String(entry.br.length));
          res.end(req.method === 'HEAD' ? undefined : entry.br);
        } else if (accept.includes('gzip')) {
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Content-Length', String(entry.gz.length));
          res.end(req.method === 'HEAD' ? undefined : entry.gz);
        } else {
          res.setHeader('Content-Length', String(entry.raw.length));
          res.end(req.method === 'HEAD' ? undefined : entry.raw);
        }
      });

      app.use(
        '/assets',
        express.static(path.join(distDir, 'assets'), {
          maxAge: '30d',
          immutable: true,
        }),
      );
      app.use(
        express.static(distDir, {
          maxAge: '1h',
          setHeaders: (res, filePath) => {
            if (filePath.endsWith('index.html')) {
              res.setHeader('Cache-Control', 'no-cache');
            }
          },
        }),
      );
      app.get('*', (_req, res) => {
        const entry = staticCache.get('/index.html');
        if (entry) {
          const accept = String(_req.headers['accept-encoding'] || '');
          res.setHeader('Content-Type', entry.contentType);
          res.setHeader('Cache-Control', 'no-cache');
          res.setHeader('Vary', 'Accept-Encoding');
          if (accept.includes('br')) {
            res.setHeader('Content-Encoding', 'br');
            res.end(entry.br);
            return;
          }
          if (accept.includes('gzip')) {
            res.setHeader('Content-Encoding', 'gzip');
            res.end(entry.gz);
            return;
          }
          res.end(entry.raw);
          return;
        }
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[ArchePaw Server] Listening on http://0.0.0.0:${PORT} (${IS_PROD ? 'prod' : 'dev'})`);
  });
}

startServer().catch((err) => {
  console.error('[ArchePaw Server] Failed to start:', err);
  process.exit(1);
});
