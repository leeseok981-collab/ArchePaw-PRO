import type { PlayHistoryEntry, SavedServerEntry, UserProfile } from './game/userConfig';
import { tx } from './i18n';

export interface NaverAuthUser {
  uid: string;
  provider: 'naver' | 'kakao' | 'discord';
  naverId: string;
  email: string | null;
  nickname: string | null;
  profileImage: string | null;
  createdAt: number;
  lastLoginAt: number;
}

export interface NaverAuthBundle {
  user: NaverAuthUser;
  profile: UserProfile | null;
  savedServers: SavedServerEntry[];
  playHistory: PlayHistoryEntry[];
}

const CSRF_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'XMLHttpRequest',
};

export async function fetchNaverSession(): Promise<NaverAuthBundle | null> {
  try {
    const res = await fetch('/api/auth/session', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as
      | ({ authenticated?: boolean } & Partial<NaverAuthBundle>)
      | null;
    if (!data || !data.authenticated || !data.user) return null;
    return {
      user: data.user,
      profile: data.profile || null,
      savedServers: Array.isArray(data.savedServers) ? data.savedServers : [],
      playHistory: Array.isArray(data.playHistory) ? data.playHistory : [],
    };
  } catch {
    return null;
  }
}

export interface NaverPollResult {
  status: 'pending' | 'success' | 'error' | 'expired' | 'invalid';
  exchangeCode?: string;
  error?: string;
  message?: string;
}

export async function startNaverOAuth(
  turnstileGrant: string,
  options?: { reauthenticate?: boolean; keepLoggedIn?: boolean },
): Promise<{ url: string; callbackUrl: string; pollId: string }> {
  const clientOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const res = await fetch('/api/auth/naver/start', {
    method: 'POST',
    credentials: 'include',
    headers: CSRF_HEADERS,
    body: JSON.stringify({
      turnstileGrant,
      clientOrigin,
      reauthenticate: Boolean(options?.reauthenticate),
      keepLoggedIn: options?.keepLoggedIn !== false,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    url?: string;
    callbackUrl?: string;
    pollId?: string;
    error?: string;
  };
  if (!res.ok || !data.success || !data.url || !data.pollId) {
    throw new Error(data.error || tx('네이버 로그인 URL을 생성하지 못했습니다.', 'Failed to create Naver sign-in URL.', 'NAVERログインURLを生成できませんでした。'));
  }
  return {
    url: data.url,
    callbackUrl: data.callbackUrl || '',
    pollId: data.pollId,
  };
}

export async function updateNaverSessionPersistence(keepLoggedIn: boolean): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/naver/session-persistence', {
      method: 'POST',
      credentials: 'include',
      headers: CSRF_HEADERS,
      body: JSON.stringify({ keepLoggedIn }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function pollNaverOAuth(pollId: string): Promise<NaverPollResult> {
  const res = await fetch(`/api/auth/naver/poll?pollId=${encodeURIComponent(pollId)}`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  });
  const data = (await res.json().catch(() => ({ status: 'pending' }))) as Partial<NaverPollResult>;
  return {
    status: data.status || 'pending',
    exchangeCode: data.exchangeCode,
    error: data.error,
    message: data.message,
  };
}

export async function exchangeNaverOAuthCode(exchangeCode: string): Promise<NaverAuthBundle> {
  const res = await fetch('/api/auth/naver/exchange', {
    method: 'POST',
    credentials: 'include',
    headers: CSRF_HEADERS,
    body: JSON.stringify({ exchangeCode }),
  });
  const data = (await res.json().catch(() => ({}))) as
    | ({ success?: boolean; error?: string } & Partial<NaverAuthBundle>)
    | null;
  if (!res.ok || !data?.success || !data.user) {
    throw new Error(data?.error || tx('네이버 로그인 세션 확인에 실패했습니다.', 'Failed to verify Naver login session.', 'NAVERログインセッションの確認に失敗しました。'));
  }
  return {
    user: data.user,
    profile: data.profile || null,
    savedServers: Array.isArray(data.savedServers) ? data.savedServers : [],
    playHistory: Array.isArray(data.playHistory) ? data.playHistory : [],
  };
}

export async function signOutNaverAccount(): Promise<void> {
  await fetch('/api/auth/naver/logout', {
    method: 'POST',
    credentials: 'include',
    headers: CSRF_HEADERS,
    body: '{}',
  });
}

export async function saveNaverCloudProfile(profile: UserProfile): Promise<void> {
  await fetch('/api/auth/naver/profile', {
    method: 'POST',
    credentials: 'include',
    headers: CSRF_HEADERS,
    body: JSON.stringify(profile),
  }).catch(() => {});
}

export async function upsertNaverSavedServer(server: SavedServerEntry): Promise<void> {
  await fetch('/api/auth/naver/servers', {
    method: 'POST',
    credentials: 'include',
    headers: CSRF_HEADERS,
    body: JSON.stringify(server),
  }).catch(() => {});
}

export async function deleteNaverSavedServer(serverId: string): Promise<void> {
  await fetch(`/api/auth/naver/servers/${encodeURIComponent(serverId)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  }).catch(() => {});
}

export async function addNaverPlayHistory(entry: PlayHistoryEntry): Promise<void> {
  await fetch('/api/auth/naver/history', {
    method: 'POST',
    credentials: 'include',
    headers: CSRF_HEADERS,
    body: JSON.stringify(entry),
  }).catch(() => {});
}

export async function deleteNaverPlayHistoryEntry(entryId: string): Promise<void> {
  await fetch(`/api/auth/naver/history/${encodeURIComponent(entryId)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  }).catch(() => {});
}
