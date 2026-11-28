import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAdditionalUserInfo,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  limit,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  PlayHistoryEntry,
  SavedServerEntry,
  UserProfile,
} from './game/userConfig';
import { tx } from './i18n';

const app = initializeApp(firebaseConfig);
const firestoreDatabaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
export const db = firestoreDatabaseId ? getFirestore(app, firestoreDatabaseId) : getFirestore(app);
export const auth = getAuth(app);
const initialKeepLoggedIn =
  typeof window === 'undefined'
    ? true
    : (() => {
        try {
          return localStorage.getItem('archepaw_keep_logged_in_v1') !== 'false';
        } catch {
          return true;
        }
      })();
void setPersistence(
  auth,
  initialKeepLoggedIn ? browserLocalPersistence : browserSessionPersistence,
).catch(() => {
  // Fallback to Firebase default persistence if restricted by storage mode
});

export async function setFirebasePersistence(keepLoggedIn: boolean): Promise<void> {
  try {
    await setPersistence(
      auth,
      keepLoggedIn ? browserLocalPersistence : browserSessionPersistence,
    );
  } catch {
    // Ignore storage mode restrictions
  }
}
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function getGmailAccessToken(): string | null {
  return null;
}

export function clearGmailAccessToken(): void {
  // No-op: standard Firebase profile/email scopes do not store Gmail tokens
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): void {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore client appears offline; using local storage fallback.');
    }
  }
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    cb(user);
  });
}

const GOOGLE_INTENT_KEY = 'archepaw_google_auth_intent';

async function enforceGoogleAuthIntent(
  _user: User,
  _isNewUser: boolean,
  _intent: 'login' | 'register' | 'switch',
): Promise<void> {
  // Allow seamless Google sign-in / registration for all public users (matches Naver OAuth UX)
  return;
}

export async function resolveGoogleRedirectResult(): Promise<User | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  try {
    const result = await getRedirectResult(auth);
    if (!result) return null;
    const rawIntent = sessionStorage.getItem(GOOGLE_INTENT_KEY);
    sessionStorage.removeItem(GOOGLE_INTENT_KEY);
    const intent: 'login' | 'register' | 'switch' =
      rawIntent === 'register' ? 'register' : rawIntent === 'switch' ? 'switch' : 'login';
    const isNewUser = Boolean(getAdditionalUserInfo(result)?.isNewUser);
    await enforceGoogleAuthIntent(result.user, isNewUser, intent);

    const cred = GoogleAuthProvider.credentialFromResult(result);
    void cred;
    return result.user;
  } catch (err) {
    console.warn('Redirect login check failed:', err);
    return null;
  }
}

export async function signInWithGooglePopup(
  intent: 'login' | 'register' | 'switch' = 'login',
): Promise<{ user: User | null; accessToken: string | null }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error(
      tx(
        '오프라인 상태에서는 Google 로그인을 사용할 수 없습니다.',
        'Google sign-in is unavailable while offline.',
        'オフライン状態ではGoogleログインを利用できません。',
      ),
    );
  }

  googleProvider.setCustomParameters({ prompt: 'select_account' });

  let result;
  try {
    result = await signInWithPopup(auth, googleProvider);
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
        ? (err as { code: string }).code
        : '';
    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      throw err;
    }
    console.warn('Popup login failed, trying redirect:', err);
    try {
      sessionStorage.setItem(GOOGLE_INTENT_KEY, intent);
      await signInWithRedirect(auth, googleProvider);
      return { user: null, accessToken: null };
    } catch (redirectErr) {
      sessionStorage.removeItem(GOOGLE_INTENT_KEY);
      console.warn('Redirect login also failed:', redirectErr);
      throw new Error(
        tx(
          '브라우저 팝업이 차단되었습니다. 팝업 차단을 해제한 뒤 다시 시도해 주세요.',
          'The browser blocked the sign-in popup. Please allow popups and try again.',
          'ブラウザのポップアップがブロックされました。ポップアップを許可してから再試行してください。',
        ),
      );
    }
  }

  const isNewUser = Boolean(getAdditionalUserInfo(result)?.isNewUser);
  await enforceGoogleAuthIntent(result.user, isNewUser, intent);

  const cred = GoogleAuthProvider.credentialFromResult(result);
  return { user: result.user, accessToken: cred?.accessToken ?? null };
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function sendFirebaseVerificationEmail(user?: User | null): Promise<void> {
  const target = user ?? auth.currentUser;
  if (!target) {
    throw new Error(
      tx(
        '현재 로그인된 계정이 없습니다.',
        'No account is currently signed in.',
        '現在ログイン中のアカウントがありません。',
      ),
    );
  }
  await sendEmailVerification(target);
}

export async function reloadCurrentUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  return auth.currentUser;
}

export function getFirebaseAuthErrorKorean(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return tx('올바른 이메일 주소 형식이 아닙니다.', 'Please enter a valid email address.', '正しいメールアドレスの形式ではありません。');
    case 'auth/email-already-in-use':
      return tx('이미 가입된 이메일 주소입니다. 로그인 탭에서 로그인해 주세요.', 'This email is already registered. Please sign in from the Login tab.', 'すでに登録されているメールアドレスです。ログインタブからログインしてください。');
    case 'auth/weak-password':
      return tx('비밀번호는 6자 이상으로 입력해 주세요.', 'Password must be at least 6 characters.', 'パスワードは6文字以上で入力してください。');
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return tx('이메일 또는 비밀번호가 올바르지 않습니다.', 'Invalid email or password.', 'メールアドレスまたはパスワードが正しくありません。');
    case 'auth/too-many-requests':
      return tx('요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.', 'Too many requests. Please try again shortly.', 'リクエストが多すぎます。しばらくしてから再試行してください。');
    case 'auth/network-request-failed':
      return tx('네트워크 연결을 확인한 뒤 다시 시도해 주세요.', 'Please check your network connection and try again.', 'ネットワーク接続を確認して再試行してください。');
    case 'auth/popup-closed-by-user':
      return tx('로그인 창이 닫혔습니다. 다시 시도해 주세요.', 'The sign-in window was closed. Please try again.', 'ログインウィンドウが閉じられました。再試行してください。');
    case 'auth/popup-blocked':
      return tx('브라우저 팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.', 'Browser popup was blocked. Please allow popups and try again.', 'ブラウザのポップアップがブロックされました。許可してから再試行してください。');
    case 'auth/unauthorized-domain':
      return tx('현재 접속 도메인이 Firebase 인증 승인 도메인에 등록되지 않았습니다.', 'This domain is not authorized in Firebase Authentication.', '現在のドメインはFirebase認証の承認済みドメインに登録されていません。');
    case 'auth/account-exists-with-different-credential':
      return tx('이미 다른 로그인 방식으로 가입된 이메일입니다. 기존 방식으로 로그인해 주세요.', 'An account already exists with a different sign-in method. Please use your original method.', '別のログイン方法で既に登録されているメールです。元の方法でログインしてください。');
    case 'auth/operation-not-allowed':
      return tx('이 로그인 방식이 아직 Firebase 콘솔에서 활성화되지 않았습니다.', 'This sign-in method is not enabled in the Firebase console yet.', 'このログイン方法はまだFirebaseコンソールで有効化されていません。');
    default:
      return err instanceof Error ? err.message : tx('인증 처리 중 오류가 발생했습니다.', 'An authentication error occurred.', '認証処理中にエラーが発生しました。');
  }
}

export async function fetchCloudUserProfile(uid: string): Promise<UserProfile | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      nickname: typeof data.nickname === 'string' ? data.nickname : tx('모험가', 'Adventurer', '冒険者'),
      avatarData:
        data.avatarKind === 'google' || data.avatarKind === 'upload'
          ? typeof data.avatarData === 'string'
            ? data.avatarData
            : ''
          : '',
      avatarKind:
        data.avatarKind === 'google' || data.avatarKind === 'upload' ? data.avatarKind : 'none',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function saveCloudUserProfile(uid: string, profile: UserProfile): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  if (!auth.currentUser || auth.currentUser.uid !== uid) return false;
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const existing = await getDoc(ref);
    const cleanNickname = profile.nickname.trim().slice(0, 20) || tx('모험가', 'Adventurer', '冒険者');
    const cleanAvatar = (profile.avatarData || '').slice(0, 175000);
    const firestoreAvatarKind =
      profile.avatarKind === 'google' || profile.avatarKind === 'upload' ? profile.avatarKind : 'preset';
    if (existing.exists()) {
      await updateDoc(ref, {
        nickname: cleanNickname,
        avatarData: cleanAvatar,
        avatarKind: firestoreAvatarKind,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        nickname: cleanNickname,
        avatarData: cleanAvatar,
        avatarKind: firestoreAvatarKind,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

export async function fetchCloudSavedServers(uid: string): Promise<SavedServerEntry[] | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  const path = `users/${uid}/servers`;
  try {
    const q = query(collection(db, 'users', uid, 'servers'), orderBy('lastPlayedAt', 'desc'), limit(40));
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        name: String(data.name || tx('저장된 서버', 'Saved Server', '保存済みサーバー')),
        code: String(data.code || 'frontier-1'),
        lastPlayedAt: typeof data.lastPlayedAt === 'number' ? data.lastPlayedAt : 0,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return null;
  }
}

export async function upsertCloudSavedServer(uid: string, server: SavedServerEntry): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  if (!auth.currentUser || auth.currentUser.uid !== uid) return false;
  const path = `users/${uid}/servers/${server.id}`;
  try {
    const ref = doc(db, 'users', uid, 'servers', server.id);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        name: server.name.trim().slice(0, 32) || tx('서버', 'Server', 'サーバー'),
        code: server.code.slice(0, 28),
        lastPlayedAt: Math.max(0, Math.floor(server.lastPlayedAt || 0)),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: server.id,
        ownerId: uid,
        name: server.name.trim().slice(0, 32) || tx('서버', 'Server', 'サーバー'),
        code: server.code.slice(0, 28),
        lastPlayedAt: Math.max(0, Math.floor(server.lastPlayedAt || 0)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

export async function deleteCloudSavedServer(uid: string, serverId: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  if (!auth.currentUser || auth.currentUser.uid !== uid) return false;
  const path = `users/${uid}/servers/${serverId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'servers', serverId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    return false;
  }
}

export async function fetchCloudPlayHistory(uid: string): Promise<PlayHistoryEntry[] | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  const path = `users/${uid}/history`;
  try {
    const q = query(collection(db, 'users', uid, 'history'), orderBy('playedAt', 'desc'), limit(35));
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        code: String(data.code || ''),
        serverName: String(data.serverName || ''),
        directConnect: Boolean(data.directConnect),
        playedAt: typeof data.playedAt === 'number' ? data.playedAt : 0,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return null;
  }
}

export async function addCloudPlayHistory(uid: string, entry: PlayHistoryEntry): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  if (!auth.currentUser || auth.currentUser.uid !== uid) return false;
  const path = `users/${uid}/history/${entry.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'history', entry.id), {
      id: entry.id,
      ownerId: uid,
      code: entry.code.slice(0, 28),
      serverName: (entry.serverName || '').slice(0, 32),
      directConnect: Boolean(entry.directConnect),
      playedAt: Math.max(0, Math.floor(entry.playedAt || Date.now())),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return false;
  }
}

export async function deleteCloudPlayHistoryEntry(uid: string, entryId: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  if (!auth.currentUser || auth.currentUser.uid !== uid) return false;
  const path = `users/${uid}/history/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'history', entryId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    return false;
  }
}

export interface PublicFriendProfileEntry {
  uid: string;
  playerKey: string;
  friendCode: string;
  nickname: string;
  avatarUrl: string;
}

export interface CloudUserFriendEntry {
  playerKey: string;
  friendCode: string;
  nickname: string;
  avatarData: string;
}

export interface CloudFriendRequestEntry {
  id: string;
  fromUid: string;
  fromKey: string;
  fromCode: string;
  fromNickname: string;
  toUid: string;
  toKey: string;
  toCode: string;
  toNickname: string;
  status: 'pending' | 'accepted' | 'declined';
}

const FRIEND_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function fallbackFriendCodeForKey(playerKey: string): string {
  let h1 = 2166136261;
  let h2 = 3735928559;
  for (let i = 0; i < playerKey.length; i++) {
    const ch = playerKey.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 16777619);
    h2 = Math.imul(h2 ^ (ch + i), 2654435761);
  }
  const bytes = [
    (h1 >>> 0) & 255,
    (h1 >>> 8) & 255,
    (h1 >>> 16) & 255,
    (h2 >>> 0) & 255,
    (h2 >>> 8) & 255,
    (h2 >>> 16) & 255,
  ];
  return `AP-${bytes.map((b) => FRIEND_CODE_ALPHABET[b % FRIEND_CODE_ALPHABET.length]).join('')}`;
}

function sanitizeFriendDocId(friendKey: string): string {
  return friendKey.replace(/:/g, '_').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
}

function sanitizeFriendCode(raw: string | undefined, keyForFallback: string): string {
  const upper = (raw || '').trim().toUpperCase();
  return /^AP-[A-Z0-9]{6}$/.test(upper) ? upper : fallbackFriendCodeForKey(keyForFallback);
}

function sanitizeHttpsAvatar(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return trimmed.startsWith('https://') ? trimmed.slice(0, 500) : '';
}

export async function upsertPublicFriendProfile(
  uid: string,
  info: { friendCode?: string; nickname: string; avatarUrl?: string | null },
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  if (!auth.currentUser || auth.currentUser.uid !== uid) return false;
  const path = `publicProfiles/${uid}`;
  try {
    const playerKey = `fb:${uid}`;
    const cleanNick = info.nickname.trim().slice(0, 20) || tx('모험가', 'Adventurer', '冒険者');
    const cleanCode = sanitizeFriendCode(info.friendCode, playerKey);
    const cleanAvatar = sanitizeHttpsAvatar(info.avatarUrl);
    const ref = doc(db, 'publicProfiles', uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        friendCode: cleanCode,
        nickname: cleanNick,
        nicknameLower: cleanNick.toLowerCase(),
        avatarUrl: cleanAvatar,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        playerKey,
        friendCode: cleanCode,
        nickname: cleanNick,
        nicknameLower: cleanNick.toLowerCase(),
        avatarUrl: cleanAvatar,
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

export async function searchPublicFriendProfiles(
  queryText: string,
  excludeUid: string,
): Promise<PublicFriendProfileEntry[]> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];
  if (!auth.currentUser) return [];
  const q = queryText.trim().slice(0, 24);
  if (!q) return [];
  const path = 'publicProfiles';
  try {
    const results = new Map<string, PublicFriendProfileEntry>();
    const qUpper = q.toUpperCase();
    const qLower = q.toLowerCase();

    if (/^AP-[A-Z0-9]{4,6}$/.test(qUpper)) {
      const codeSnaps = await getDocs(
        query(collection(db, 'publicProfiles'), where('friendCode', '==', qUpper), limit(10)),
      );
      for (const snap of codeSnaps.docs) {
        const d = snap.data();
        if (typeof d.uid === 'string' && d.uid !== excludeUid) {
          results.set(d.uid, {
            uid: d.uid,
            playerKey: String(d.playerKey || `fb:${d.uid}`),
            friendCode: String(d.friendCode || ''),
            nickname: String(d.nickname || tx('모험가', 'Adventurer', '冒険者')),
            avatarUrl: typeof d.avatarUrl === 'string' ? d.avatarUrl : '',
          });
        }
      }
    }

    const prefixSnaps = await getDocs(
      query(
        collection(db, 'publicProfiles'),
        where('nicknameLower', '>=', qLower),
        where('nicknameLower', '<=', `${qLower}\uf8ff`),
        limit(15),
      ),
    );
    for (const snap of prefixSnaps.docs) {
      const d = snap.data();
      if (typeof d.uid === 'string' && d.uid !== excludeUid) {
        results.set(d.uid, {
          uid: d.uid,
          playerKey: String(d.playerKey || `fb:${d.uid}`),
          friendCode: String(d.friendCode || ''),
          nickname: String(d.nickname || tx('모험가', 'Adventurer', '冒険者')),
          avatarUrl: typeof d.avatarUrl === 'string' ? d.avatarUrl : '',
        });
      }
    }

    // Fallback substring scan for short lists when prefix didn't match middle of nickname
    if (results.size === 0) {
      const recentSnaps = await getDocs(query(collection(db, 'publicProfiles'), limit(40)));
      for (const snap of recentSnaps.docs) {
        const d = snap.data();
        if (typeof d.uid !== 'string' || d.uid === excludeUid) continue;
        const nickLower = String(d.nicknameLower || d.nickname || '').toLowerCase();
        const codeUpper = String(d.friendCode || '').toUpperCase();
        if (nickLower.includes(qLower) || codeUpper === qUpper) {
          results.set(d.uid, {
            uid: d.uid,
            playerKey: String(d.playerKey || `fb:${d.uid}`),
            friendCode: String(d.friendCode || ''),
            nickname: String(d.nickname || tx('모험가', 'Adventurer', '冒険者')),
            avatarUrl: typeof d.avatarUrl === 'string' ? d.avatarUrl : '',
          });
        }
      }
    }

    return Array.from(results.values()).slice(0, 15);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function fetchCloudFriends(uid: string): Promise<CloudUserFriendEntry[] | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  if (!auth.currentUser || auth.currentUser.uid !== uid) return null;
  const path = `users/${uid}/friends`;
  try {
    const snaps = await getDocs(query(collection(db, 'users', uid, 'friends'), limit(100)));
    return snaps.docs
      .map((d) => {
        const data = d.data();
        return {
          playerKey: String(data.friendKey || ''),
          friendCode: String(data.friendCode || ''),
          nickname: String(data.nickname || tx('모험가', 'Adventurer', '冒険者')),
          avatarData: typeof data.avatarData === 'string' ? data.avatarData : '',
        };
      })
      .filter((f) => /^(fb|naver):[a-zA-Z0-9_-]{4,64}$/.test(f.playerKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return null;
  }
}

export async function upsertCloudFriend(
  uid: string,
  entry: { playerKey: string; friendCode?: string; nickname: string; avatarData?: string | null },
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  if (!auth.currentUser || auth.currentUser.uid !== uid) return false;
  if (!/^(fb|naver):[a-zA-Z0-9_-]{4,64}$/.test(entry.playerKey)) return false;
  if (entry.playerKey === `fb:${uid}`) return false;

  const friendDocId = sanitizeFriendDocId(entry.playerKey);
  if (!friendDocId) return false;
  const path = `users/${uid}/friends/${friendDocId}`;
  try {
    const cleanNick = entry.nickname.trim().slice(0, 20) || tx('모험가', 'Adventurer', '冒険者');
    const cleanCode = sanitizeFriendCode(entry.friendCode, entry.playerKey);
    const cleanAvatar = sanitizeHttpsAvatar(entry.avatarData);
    const ref = doc(db, 'users', uid, 'friends', friendDocId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        friendCode: cleanCode,
        nickname: cleanNick,
        avatarData: cleanAvatar,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: friendDocId,
        ownerId: uid,
        friendKey: entry.playerKey,
        friendCode: cleanCode,
        nickname: cleanNick,
        avatarData: cleanAvatar,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

export async function deleteCloudFriend(uid: string, friendKey: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  if (!auth.currentUser || auth.currentUser.uid !== uid) return false;
  const friendDocId = sanitizeFriendDocId(friendKey);
  if (!friendDocId) return false;
  const path = `users/${uid}/friends/${friendDocId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'friends', friendDocId));
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
    return false;
  }
}

export async function sendCloudFriendRequest(
  fromInfo: { uid: string; friendCode?: string; nickname: string },
  target: PublicFriendProfileEntry,
): Promise<'sent' | 'accepted' | 'failed'> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'failed';
  if (!auth.currentUser || auth.currentUser.uid !== fromInfo.uid) return 'failed';
  if (fromInfo.uid === target.uid) return 'failed';

  const reverseReqId = sanitizeFriendDocId(`${target.uid}_${fromInfo.uid}`);
  const reqId = sanitizeFriendDocId(`${fromInfo.uid}_${target.uid}`);
  const path = `friendRequests/${reqId}`;

  try {
    // Check if the target already sent a pending request to us -> accept mutually!
    const reverseRef = doc(db, 'friendRequests', reverseReqId);
    const reverseSnap = await getDoc(reverseRef);
    if (reverseSnap.exists() && reverseSnap.data()?.status === 'pending') {
      await updateDoc(reverseRef, { status: 'accepted', updatedAt: serverTimestamp() });
      await upsertCloudFriend(fromInfo.uid, {
        playerKey: target.playerKey,
        friendCode: target.friendCode,
        nickname: target.nickname,
        avatarData: target.avatarUrl,
      });
      return 'accepted';
    }

    const fromKey = `fb:${fromInfo.uid}`;
    const fromCode = sanitizeFriendCode(fromInfo.friendCode, fromKey);
    const fromNick = fromInfo.nickname.trim().slice(0, 20) || tx('모험가', 'Adventurer', '冒険者');
    const toKey = `fb:${target.uid}`;
    const toCode = sanitizeFriendCode(target.friendCode, toKey);
    const toNick = target.nickname.trim().slice(0, 20) || tx('모험가', 'Adventurer', '冒険者');

    const ref = doc(db, 'friendRequests', reqId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        fromNickname: fromNick,
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: reqId,
        fromUid: fromInfo.uid,
        fromKey,
        fromCode,
        fromNickname: fromNick,
        toUid: target.uid,
        toKey,
        toCode,
        toNickname: toNick,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return 'sent';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return 'failed';
  }
}

export async function fetchIncomingCloudFriendRequests(
  uid: string,
): Promise<CloudFriendRequestEntry[]> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];
  if (!auth.currentUser || auth.currentUser.uid !== uid) return [];
  const path = 'friendRequests';
  try {
    const snaps = await getDocs(
      query(
        collection(db, 'friendRequests'),
        where('toUid', '==', uid),
        where('status', '==', 'pending'),
        limit(30),
      ),
    );
    return snaps.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        fromUid: String(data.fromUid || ''),
        fromKey: String(data.fromKey || ''),
        fromCode: String(data.fromCode || ''),
        fromNickname: String(data.fromNickname || tx('모험가', 'Adventurer', '冒険者')),
        toUid: String(data.toUid || ''),
        toKey: String(data.toKey || ''),
        toCode: String(data.toCode || ''),
        toNickname: String(data.toNickname || tx('모험가', 'Adventurer', '冒険者')),
        status: 'pending' as const,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function fetchAcceptedOutgoingCloudFriendRequests(
  uid: string,
): Promise<CloudFriendRequestEntry[]> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];
  if (!auth.currentUser || auth.currentUser.uid !== uid) return [];
  const path = 'friendRequests';
  try {
    const snaps = await getDocs(
      query(
        collection(db, 'friendRequests'),
        where('fromUid', '==', uid),
        where('status', '==', 'accepted'),
        limit(30),
      ),
    );
    return snaps.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        fromUid: String(data.fromUid || ''),
        fromKey: String(data.fromKey || ''),
        fromCode: String(data.fromCode || ''),
        fromNickname: String(data.fromNickname || tx('모험가', 'Adventurer', '冒険者')),
        toUid: String(data.toUid || ''),
        toKey: String(data.toKey || ''),
        toCode: String(data.toCode || ''),
        toNickname: String(data.toNickname || tx('모험가', 'Adventurer', '冒険者')),
        status: 'accepted' as const,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function respondCloudFriendRequest(
  uid: string,
  request: CloudFriendRequestEntry,
  action: 'accept' | 'decline',
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  if (!auth.currentUser || auth.currentUser.uid !== uid) return false;
  const path = `friendRequests/${request.id}`;
  try {
    if (action === 'accept') {
      await updateDoc(doc(db, 'friendRequests', request.id), {
        status: 'accepted',
        updatedAt: serverTimestamp(),
      });
      await upsertCloudFriend(uid, {
        playerKey: request.fromKey,
        friendCode: request.fromCode,
        nickname: request.fromNickname,
        avatarData: '',
      });
    } else {
      await deleteDoc(doc(db, 'friendRequests', request.id));
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

export async function deleteCloudFriendRequest(requestId: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;
  if (!auth.currentUser) return;
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch {
    // ignore cleanup failure
  }
}

