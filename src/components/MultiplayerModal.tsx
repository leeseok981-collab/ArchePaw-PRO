import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Globe,
  History,
  MessageCircle,
  Phone,
  Play,
  Plus,
  RefreshCw,
  Search,
  Server,
  Shield,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { apiUrl } from '../apiBase';
import {
  CloudFriendRequestEntry,
  PublicFriendProfileEntry,
  deleteCloudFriend,
  deleteCloudFriendRequest,
  fallbackFriendCodeForKey,
  fetchAcceptedOutgoingCloudFriendRequests,
  fetchCloudFriends,
  fetchIncomingCloudFriendRequests,
  respondCloudFriendRequest,
  searchPublicFriendProfiles,
  sendCloudFriendRequest,
  upsertCloudFriend,
  upsertPublicFriendProfile,
} from '../firebase';
import { CLASS_CATALOG, GameMode, PlayerClassId } from '../game/types';
import {
  PlayHistoryEntry,
  SavedServerEntry,
  StoredFriendBackup,
  getOrCreateGuestFriendKey,
  loadLocalFriendsBackup,
  sanitizeRoomCode,
  saveLocalFriendsBackup,
} from '../game/userConfig';

export interface JoinCharacterConfig {
  playerClass: PlayerClassId;
  nickname: string;
  gameMode: GameMode;
  freshStart: boolean;
}

type MultiplayerTab = 'servers' | 'friends' | 'direct' | 'history';

type PendingJoinTarget =
  | { kind: 'saved'; server: SavedServerEntry; label: string }
  | { kind: 'direct'; code: string; label: string };

interface ServerPingInfo {
  checking: boolean;
  reachable: boolean;
  playerCount: number;
}

interface FriendEntry {
  playerKey: string;
  friendCode: string;
  nickname: string;
  avatarData: string | null;
  isAccountUser?: boolean;
  isOnline: boolean;
  currentRoomId: string | null;
  currentWorldName: string | null;
  currentGameMode: string | null;
  isMultiplayerJoinable: boolean;
  lastSeenAt: number;
}

interface FriendRequestEntry extends FriendEntry {
  requestId: string;
  requestedAt: number;
  cloudRequest?: CloudFriendRequestEntry;
}

interface FriendSearchResult {
  playerKey: string;
  friendCode: string;
  nickname: string;
  avatarData?: string | null;
  isAccountUser?: boolean;
  isOnline: boolean;
  isMultiplayerJoinable: boolean;
  currentWorldName: string | null;
  isFriend: boolean;
  hasOutgoing: boolean;
  hasIncoming: boolean;
  cloudProfile?: PublicFriendProfileEntry;
}

interface MultiplayerModalProps {
  open: boolean;
  onClose: () => void;
  isOnline: boolean;
  isInGame?: boolean;
  selectedClass?: PlayerClassId;
  onPreviewClass?: (classId: PlayerClassId) => void;
  currentRoomId: string;
  savedServers: SavedServerEntry[];
  playHistory: PlayHistoryEntry[];
  onAddServer: (name: string, code: string) => void;
  onDeleteServer: (serverId: string) => void;
  onJoinSavedServer: (server: SavedServerEntry, charCfg?: JoinCharacterConfig) => void;
  onDirectConnect: (code: string, charCfg?: JoinCharacterConfig) => void;
  onDeleteHistoryEntry: (entryId: string) => void;
  playerNickname: string;
  playerAvatarData?: string | null;
  firebaseUid?: string | null;
  naverUid?: string | null;
  getFirebaseIdToken: () => Promise<string | null>;
  archiTalkAdded?: boolean;
  archiTalkUnreadCount?: number;
  archiTalkHasActiveCall?: boolean;
  onOpenArchiTalk?: () => void;
  onOpenArchiTalkChat?: (friendKey: string) => void;
  onStartArchiTalkCall?: (friendKey: string) => void;
  onRequestTeleport?: (playerId: string) => void;
  onFriendsUpdated?: () => void;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  open,
  onClose,
  isOnline,
  isInGame = false,
  selectedClass = 'warrior',
  onPreviewClass,
  currentRoomId,
  savedServers,
  playHistory,
  onAddServer,
  onDeleteServer,
  onJoinSavedServer,
  onDirectConnect,
  onDeleteHistoryEntry,
  playerNickname,
  playerAvatarData = null,
  firebaseUid = null,
  naverUid = null,
  getFirebaseIdToken,
  archiTalkAdded = false,
  archiTalkUnreadCount = 0,
  archiTalkHasActiveCall = false,
  onOpenArchiTalk,
  onOpenArchiTalkChat,
  onStartArchiTalkCall,
  onRequestTeleport,
  onFriendsUpdated,
}) => {
  const [tab, setTab] = useState<MultiplayerTab>('servers');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newServerName, setNewServerName] = useState('');
  const [newServerCode, setNewServerCode] = useState('');
  const [directCode, setDirectCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pingMap, setPingMap] = useState<Record<string, ServerPingInfo>>({});
  const [refreshingFriends, setRefreshingFriends] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  // Pre-join character & class setup when joining from title screen
  const [pendingJoin, setPendingJoin] = useState<PendingJoinTarget | null>(null);
  const [joinClass, setJoinClass] = useState<PlayerClassId>(selectedClass);
  const [joinNickname, setJoinNickname] = useState<string>(playerNickname);
  const [joinGameMode, setJoinGameMode] = useState<GameMode>('survival');
  const [joinFreshStart, setJoinFreshStart] = useState<boolean>(false);

  // Friends State
  const [myFriendCode, setMyFriendCode] = useState<string>('');
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestEntry[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestEntry[]>([]);
  const [roomPeers, setRoomPeers] = useState<FriendSearchResult[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [friendQuery, setFriendQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FriendSearchResult[] | null>(null);
  const [searchingFriends, setSearchingFriends] = useState(false);
  const [friendNotice, setFriendNotice] = useState<string | null>(null);
  const [friendError, setFriendError] = useState<string | null>(null);

  const accountKey = firebaseUid
    ? `fb:${firebaseUid}`
    : naverUid
      ? `naver:${naverUid}`
      : null;

  useEffect(() => {
    if (open) {
      setPendingJoin(null);
      setJoinClass(selectedClass);
      setJoinNickname(playerNickname);
    }
  }, [open, selectedClass, playerNickname]);

  const buildFriendHeaders = useCallback(
    async (withJsonContentType: boolean): Promise<Record<string, string>> => {
      const headers: Record<string, string> = {
        'X-Requested-With': 'XMLHttpRequest',
        'X-Guest-Friend-Key': getOrCreateGuestFriendKey(),
      };
      if (withJsonContentType) {
        headers['Content-Type'] = 'application/json';
      }
      const token = await getFirebaseIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      return headers;
    },
    [getFirebaseIdToken],
  );

  const refreshFriends = useCallback(async () => {
    if (!isOnline || refreshingFriends) return;
    setRefreshingFriends(true);
    setLoadingFriends(true);
    try {
      const headers = await buildFriendHeaders(false);
      const hbRes = await fetch(apiUrl('/api/friends/heartbeat'), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: playerNickname,
          avatarData:
            typeof playerAvatarData === 'string' && playerAvatarData.startsWith('https://')
              ? playerAvatarData
              : undefined,
          currentRoomId: currentRoomId && currentRoomId !== 'main' ? currentRoomId : undefined,
        }),
      }).catch(() => null);

      let hbFriendCode = '';
      if (hbRes && hbRes.ok) {
        const hbData = (await hbRes.json().catch(() => null)) as { myFriendCode?: string } | null;
        hbFriendCode = hbData?.myFriendCode || '';
      }

      let cloudFriendsList: StoredFriendBackup[] = [];
      let cloudIncomingList: CloudFriendRequestEntry[] = [];

      if (firebaseUid) {
        void upsertPublicFriendProfile(firebaseUid, {
          friendCode: hbFriendCode || myFriendCode || fallbackFriendCodeForKey(`fb:${firebaseUid}`),
          nickname: playerNickname,
          avatarUrl: playerAvatarData,
        });

        const [fetchedCloudFriends, acceptedOutgoing, incomingCloud] = await Promise.all([
          fetchCloudFriends(firebaseUid),
          fetchAcceptedOutgoingCloudFriendRequests(firebaseUid),
          fetchIncomingCloudFriendRequests(firebaseUid),
        ]);
        cloudIncomingList = incomingCloud;

        const mergedBackupMap = new Map<string, StoredFriendBackup>();
        for (const lf of loadLocalFriendsBackup(`fb:${firebaseUid}`)) {
          mergedBackupMap.set(lf.playerKey, lf);
        }
        if (fetchedCloudFriends) {
          for (const cf of fetchedCloudFriends) {
            mergedBackupMap.set(cf.playerKey, {
              playerKey: cf.playerKey,
              friendCode: cf.friendCode,
              nickname: cf.nickname,
              avatarData: cf.avatarData || null,
            });
          }
        }
        for (const acc of acceptedOutgoing) {
          if (acc.toKey && acc.toKey !== `fb:${firebaseUid}`) {
            const promoted: StoredFriendBackup = {
              playerKey: acc.toKey,
              friendCode: acc.toCode,
              nickname: acc.toNickname,
              avatarData: null,
            };
            mergedBackupMap.set(acc.toKey, promoted);
            await upsertCloudFriend(firebaseUid, promoted);
          }
          void deleteCloudFriendRequest(acc.id);
        }
        cloudFriendsList = Array.from(mergedBackupMap.values());
      } else if (naverUid) {
        cloudFriendsList = loadLocalFriendsBackup(`naver:${naverUid}`);
      }

      if (accountKey && cloudFriendsList.length > 0) {
        await fetch(apiUrl('/api/friends/sync'), {
          method: 'POST',
          credentials: 'same-origin',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ friends: cloudFriendsList }),
        }).catch(() => {});
      }

      const roomQuery =
        currentRoomId && currentRoomId !== 'main'
          ? `?roomId=${encodeURIComponent(currentRoomId)}`
          : '';
      const res = await fetch(apiUrl(`/api/friends${roomQuery}`), {
        method: 'GET',
        credentials: 'same-origin',
        headers,
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        success?: boolean;
        myFriendCode?: string;
        friends?: FriendEntry[];
        incomingRequests?: FriendRequestEntry[];
        outgoingRequests?: FriendRequestEntry[];
        roomPeers?: FriendSearchResult[];
      };
      if (data.success) {
        const resolvedCode = data.myFriendCode || hbFriendCode || '';
        setMyFriendCode(resolvedCode);
        const serverFriends = Array.isArray(data.friends) ? data.friends : [];
        const serverIncoming = Array.isArray(data.incomingRequests) ? data.incomingRequests : [];
        const serverOutgoing = Array.isArray(data.outgoingRequests) ? data.outgoingRequests : [];
        const serverPeers = Array.isArray(data.roomPeers) ? data.roomPeers : [];

        // Persist confirmed account friends durably across sessions & sync back missing friends to Firestore
        if (accountKey) {
          const accountFriends = serverFriends.filter((f) => !f.playerKey.startsWith('guest:'));
          const backupPayload: StoredFriendBackup[] = accountFriends.map((f) => ({
            playerKey: f.playerKey,
            friendCode: f.friendCode,
            nickname: f.nickname,
            avatarData: f.avatarData,
          }));
          saveLocalFriendsBackup(accountKey, backupPayload);

          if (firebaseUid) {
            const cloudSet = new Set(cloudFriendsList.map((c) => c.playerKey));
            for (const f of accountFriends) {
              if (!cloudSet.has(f.playerKey)) {
                void upsertCloudFriend(firebaseUid, {
                  playerKey: f.playerKey,
                  friendCode: f.friendCode,
                  nickname: f.nickname,
                  avatarData: f.avatarData,
                });
              }
            }
          }
        }

        // Merge cloud incoming requests not yet present in SQLite (and skip already-friends)
        const friendKeySet = new Set(serverFriends.map((f) => f.playerKey));
        const mergedIncoming = [...serverIncoming];
        const incomingKeys = new Set(serverIncoming.map((r) => r.playerKey));
        for (const creq of cloudIncomingList) {
          if (friendKeySet.has(creq.fromKey)) {
            void deleteCloudFriendRequest(creq.id);
            continue;
          }
          if (!incomingKeys.has(creq.fromKey)) {
            mergedIncoming.push({
              requestId: creq.id,
              requestedAt: Date.now(),
              playerKey: creq.fromKey,
              friendCode: creq.fromCode || fallbackFriendCodeForKey(creq.fromKey),
              nickname: creq.fromNickname,
              avatarData: null,
              isAccountUser: true,
              isOnline: false,
              currentRoomId: null,
              currentWorldName: null,
              currentGameMode: null,
              isMultiplayerJoinable: false,
              lastSeenAt: 0,
              cloudRequest: creq,
            });
          } else {
            const existingReq = mergedIncoming.find((r) => r.playerKey === creq.fromKey);
            if (existingReq) existingReq.cloudRequest = creq;
          }
        }

        const localBackup = accountKey ? loadLocalFriendsBackup(accountKey) : [];
        const mergedFriendsMap = new Map<string, FriendEntry>();
        for (const f of serverFriends) {
          mergedFriendsMap.set(f.playerKey, f);
        }
        for (const lb of localBackup) {
          if (!mergedFriendsMap.has(lb.playerKey)) {
            mergedFriendsMap.set(lb.playerKey, {
              playerKey: lb.playerKey,
              friendCode: lb.friendCode,
              nickname: lb.nickname,
              avatarData: lb.avatarData || null,
              isOnline: false,
              currentRoomId: null,
              currentWorldName: null,
              currentGameMode: null,
              isMultiplayerJoinable: false,
              lastSeenAt: 0,
            });
          }
        }
        setFriends(Array.from(mergedFriendsMap.values()));
        setIncomingRequests(mergedIncoming);
        setOutgoingRequests(serverOutgoing);
        setRoomPeers(serverPeers);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingFriends(false);
      setRefreshingFriends(false);
    }
  }, [
    isOnline,
    refreshingFriends,
    buildFriendHeaders,
    playerNickname,
    playerAvatarData,
    currentRoomId,
    firebaseUid,
    naverUid,
    accountKey,
    myFriendCode,
  ]);

  const refreshPings = useCallback(async (showChecking = false) => {
    if (!isOnline || savedServers.length === 0) return;
    if (showChecking) {
      setPingMap((prev) => {
        const next = { ...prev };
        for (const s of savedServers) {
          next[s.id] = {
            checking: true,
            reachable: prev[s.id]?.reachable ?? false,
            playerCount: prev[s.id]?.playerCount ?? 0,
          };
        }
        return next;
      });
    }

    await Promise.all(
      savedServers.map(async (srv) => {
        try {
          const res = await fetch(`/api/rooms/${encodeURIComponent(srv.code)}`);
          if (!res.ok) throw new Error('status');
          const data = (await res.json()) as { onlineCount?: number; playerCount?: number };
          const count =
            typeof data.onlineCount === 'number'
              ? data.onlineCount
              : typeof data.playerCount === 'number'
                ? data.playerCount
                : 0;
          setPingMap((prev) => ({
            ...prev,
            [srv.id]: {
              checking: false,
              reachable: true,
              playerCount: count,
            },
          }));
        } catch {
          setPingMap((prev) => ({
            ...prev,
            [srv.id]: { checking: false, reachable: false, playerCount: 0 },
          }));
        }
      }),
    );
  }, [isOnline, savedServers]);

  useEffect(() => {
    if (open && tab === 'servers' && isOnline) {
      void refreshPings();
    }
    if (open && tab === 'friends' && isOnline) {
      void refreshFriends();
    }
  }, [open, tab, isOnline, refreshPings, refreshFriends]);

  // Poll live friend room status while Friends tab is open
  useEffect(() => {
    if (!open || tab !== 'friends' || !isOnline) return;
    const id = window.setInterval(() => {
      void refreshFriends();
    }, 10000);
    return () => window.clearInterval(id);
  }, [open, tab, isOnline, refreshFriends]);

  if (!open) return null;

  const handleSaveNewServer = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newServerName.trim().slice(0, 32);
    const code = sanitizeRoomCode(newServerCode);
    if (!name) {
      setFormError('서버 저장 이름을 입력해 주세요.');
      return;
    }
    if (!code) {
      setFormError('올바른 서버 코드(영문/숫자/-/_) 또는 공유 링크를 입력해 주세요.');
      return;
    }
    setFormError(null);
    onAddServer(name, code);
    setNewServerName('');
    setNewServerCode('');
    setShowAddForm(false);
  };

  const beginJoinSaved = (srv: SavedServerEntry) => {
    if (joiningId) return;
    setJoiningId(srv.id);
    if (isInGame) {
      onJoinSavedServer(srv);
      onClose();
      window.setTimeout(() => setJoiningId(null), 1200);
      return;
    }
    setPendingJoin({ kind: 'saved', server: srv, label: `${srv.name} (${srv.code})` });
    window.setTimeout(() => setJoiningId(null), 1200);
  };

  const beginJoinDirect = (code: string, label?: string) => {
    if (isInGame) {
      onDirectConnect(code);
      onClose();
      return;
    }
    setPendingJoin({ kind: 'direct', code, label: label || `코드 ${code}` });
  };

  const handleConfirmPendingJoin = () => {
    if (!pendingJoin) return;
    const cfg: JoinCharacterConfig = {
      playerClass: joinClass,
      nickname: joinNickname.trim().slice(0, 20) || playerNickname,
      gameMode: joinGameMode,
      freshStart: joinFreshStart,
    };
    onPreviewClass?.(joinClass);
    if (pendingJoin.kind === 'saved') {
      onJoinSavedServer(pendingJoin.server, cfg);
    } else {
      onDirectConnect(pendingJoin.code, cfg);
    }
    setPendingJoin(null);
    onClose();
  };

  const handleDirectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOnline) {
      setFormError('오프라인 상태에서는 멀티플레이 서버에 접속할 수 없습니다.');
      return;
    }
    const code = sanitizeRoomCode(directCode);
    if (!code) {
      setFormError('접속할 서버 코드(영문/숫자/-/_)를 입력해 주세요.');
      return;
    }
    setFormError(null);
    setDirectCode('');
    beginJoinDirect(code, `직접 연결 · ${code}`);
  };

  const handleSearchFriends = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = friendQuery.trim();
    setFriendError(null);
    setFriendNotice(null);
    if (!q) {
      setSearchResults(null);
      return;
    }
    setSearchingFriends(true);
    try {
      const headers = await buildFriendHeaders(false);
      const [serverRes, cloudProfiles] = await Promise.all([
        fetch(apiUrl(`/api/friends/search?q=${encodeURIComponent(q)}`), {
          method: 'GET',
          credentials: 'same-origin',
          headers,
        }),
        firebaseUid ? searchPublicFriendProfiles(q, firebaseUid) : Promise.resolve([]),
      ]);
      const data = (await serverRes.json().catch(() => ({}))) as {
        success?: boolean;
        results?: FriendSearchResult[];
        error?: string;
      };
      if (!serverRes.ok && cloudProfiles.length === 0) {
        setFriendError(data.error || '닉네임 검색에 실패했습니다.');
        return;
      }

      const mergedMap = new Map<string, FriendSearchResult>();
      const serverResults = Array.isArray(data.results) ? data.results : [];
      for (const r of serverResults) {
        mergedMap.set(r.playerKey, r);
      }
      const friendSet = new Set(friends.map((f) => f.playerKey));
      const outgoingSet = new Set(outgoingRequests.map((r) => r.playerKey));
      const incomingSet = new Set(incomingRequests.map((r) => r.playerKey));

      for (const cp of cloudProfiles) {
        const existing = mergedMap.get(cp.playerKey);
        if (existing) {
          existing.cloudProfile = cp;
          if (!existing.avatarData && cp.avatarUrl) {
            existing.avatarData = cp.avatarUrl;
          }
        } else {
          mergedMap.set(cp.playerKey, {
            playerKey: cp.playerKey,
            friendCode: cp.friendCode || fallbackFriendCodeForKey(cp.playerKey),
            nickname: cp.nickname,
            avatarData: cp.avatarUrl || null,
            isAccountUser: true,
            isOnline: false,
            isMultiplayerJoinable: false,
            currentWorldName: null,
            isFriend: friendSet.has(cp.playerKey),
            hasOutgoing: outgoingSet.has(cp.playerKey),
            hasIncoming: incomingSet.has(cp.playerKey),
            cloudProfile: cp,
          });
        }
      }
      setSearchResults(Array.from(mergedMap.values()));
    } catch {
      setFriendError('서버와 연결하지 못했습니다.');
    } finally {
      setSearchingFriends(false);
    }
  };

  const handleSendFriendRequest = async (
    targetPlayerKey: string,
    hints?: {
      nickname?: string;
      friendCode?: string;
      avatarData?: string | null;
      cloudProfile?: PublicFriendProfileEntry;
    },
  ) => {
    setFriendError(null);
    setFriendNotice(null);
    try {
      const headers = await buildFriendHeaders(true);
      const res = await fetch(apiUrl('/api/friends/request'), {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          targetPlayerKey,
          targetNickname: hints?.nickname,
          targetFriendCode: hints?.friendCode,
          targetAvatarData: hints?.avatarData,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        status?: string;
        targetNickname?: string;
        error?: string;
      };

      let finalStatus = data.success ? data.status : undefined;
      const resolvedTargetName = data.targetNickname || hints?.nickname || '상대방';

      if (firebaseUid && targetPlayerKey.startsWith('fb:')) {
        const targetUid = targetPlayerKey.slice(3);
        const cloudTarget: PublicFriendProfileEntry = hints?.cloudProfile || {
          uid: targetUid,
          playerKey: targetPlayerKey,
          friendCode: hints?.friendCode || fallbackFriendCodeForKey(targetPlayerKey),
          nickname: resolvedTargetName,
          avatarUrl: typeof hints?.avatarData === 'string' ? hints.avatarData : '',
        };
        const cloudResult = await sendCloudFriendRequest(
          {
            uid: firebaseUid,
            friendCode: myFriendCode || fallbackFriendCodeForKey(`fb:${firebaseUid}`),
            nickname: playerNickname,
          },
          cloudTarget,
        );
        if (cloudResult === 'accepted') {
          finalStatus = 'accepted';
          await fetch(apiUrl('/api/friends/sync'), {
            method: 'POST',
            credentials: 'same-origin',
            headers,
            body: JSON.stringify({
              friends: [
                {
                  playerKey: targetPlayerKey,
                  friendCode: cloudTarget.friendCode,
                  nickname: resolvedTargetName,
                  avatarData: cloudTarget.avatarUrl || null,
                },
              ],
            }),
          }).catch(() => {});
        } else if (!res.ok && cloudResult === 'sent') {
          finalStatus = 'sent';
        }
      }

      if (!finalStatus) {
        setFriendError(data.error || '친구 추가 요청에 실패했습니다.');
        return;
      }

      if (!targetPlayerKey.startsWith('guest:')) {
        if (firebaseUid) {
          await upsertCloudFriend(firebaseUid, {
            playerKey: targetPlayerKey,
            friendCode: hints?.friendCode || fallbackFriendCodeForKey(targetPlayerKey),
            nickname: resolvedTargetName,
            avatarData: hints?.avatarData || null,
          });
        }
        if (accountKey) {
          const currentBackup = loadLocalFriendsBackup(accountKey);
          if (!currentBackup.some((f) => f.playerKey === targetPlayerKey)) {
            saveLocalFriendsBackup(accountKey, [
              ...currentBackup,
              {
                playerKey: targetPlayerKey,
                friendCode: hints?.friendCode || fallbackFriendCodeForKey(targetPlayerKey),
                nickname: resolvedTargetName,
                avatarData: hints?.avatarData || null,
              },
            ]);
          }
        }
      }

      setFriendNotice(
        finalStatus === 'accepted' || finalStatus === 'already_friends'
          ? `${resolvedTargetName}님과 친구가 되어 멀티플레이·아키톡에 추가되었습니다!`
          : `${resolvedTargetName}님에게 친구 요청을 보냈습니다. 상대방이 수락하면 멀티플레이와 아키톡에 동시에 추가됩니다.`,
      );
      setSearchResults((prev) =>
        prev
          ? prev.map((r) =>
              r.playerKey === targetPlayerKey
                ? {
                    ...r,
                    isFriend: finalStatus === 'accepted' || finalStatus === 'already_friends',
                    hasOutgoing: finalStatus === 'sent',
                    hasIncoming: false,
                  }
                : r,
            )
          : null,
      );
      setRoomPeers((prev) =>
        prev.map((p) =>
          p.playerKey === targetPlayerKey
            ? {
                ...p,
                isFriend: finalStatus === 'accepted' || finalStatus === 'already_friends',
                hasOutgoing: finalStatus === 'sent',
                hasIncoming: false,
              }
            : p,
        ),
      );
      await refreshFriends();
      onFriendsUpdated?.();
    } catch {
      setFriendError('요청 처리 중 오류가 발생했습니다.');
    }
  };

  const handleRespondRequest = async (req: FriendRequestEntry, action: 'accept' | 'decline') => {
    setFriendError(null);
    try {
      const headers = await buildFriendHeaders(true);
      let ok = false;
      if (req.requestId.startsWith('freq_')) {
        const res = await fetch(apiUrl('/api/friends/respond'), {
          method: 'POST',
          credentials: 'same-origin',
          headers,
          body: JSON.stringify({ requestId: req.requestId, action }),
        });
        ok = res.ok;
      }

      if (firebaseUid && (req.cloudRequest || req.playerKey.startsWith('fb:'))) {
        const fromUid = req.playerKey.slice(3);
        const cloudReq: CloudFriendRequestEntry = req.cloudRequest || {
          id: `${fromUid}_${firebaseUid}`,
          fromUid,
          fromKey: req.playerKey,
          fromCode: req.friendCode,
          fromNickname: req.nickname,
          toUid: firebaseUid,
          toKey: `fb:${firebaseUid}`,
          toCode: myFriendCode || fallbackFriendCodeForKey(`fb:${firebaseUid}`),
          toNickname: playerNickname,
          status: 'pending',
        };
        const cloudOk = await respondCloudFriendRequest(firebaseUid, cloudReq, action);
        if (action === 'accept' && cloudOk) {
          await fetch(apiUrl('/api/friends/sync'), {
            method: 'POST',
            credentials: 'same-origin',
            headers,
            body: JSON.stringify({
              friends: [
                {
                  playerKey: req.playerKey,
                  friendCode: req.friendCode,
                  nickname: req.nickname,
                  avatarData: req.avatarData,
                },
              ],
            }),
          }).catch(() => {});
        }
        ok = ok || cloudOk;
      } else if (firebaseUid && ok && action === 'accept' && !req.playerKey.startsWith('guest:')) {
        await upsertCloudFriend(firebaseUid, {
          playerKey: req.playerKey,
          friendCode: req.friendCode,
          nickname: req.nickname,
          avatarData: req.avatarData,
        });
      }

      if (ok) {
        if (action === 'accept' && accountKey && !req.playerKey.startsWith('guest:')) {
          const prevBackup = loadLocalFriendsBackup(accountKey);
          if (!prevBackup.some((f) => f.playerKey === req.playerKey)) {
            saveLocalFriendsBackup(accountKey, [
              ...prevBackup,
              {
                playerKey: req.playerKey,
                friendCode: req.friendCode,
                nickname: req.nickname,
                avatarData: req.avatarData,
              },
            ]);
          }
        }
        setFriendNotice(
          action === 'accept'
            ? `${req.nickname}님과 친구가 되어 멀티플레이·아키톡에 추가되었습니다!`
            : '친구 요청을 거절했습니다.',
        );
        await refreshFriends();
        onFriendsUpdated?.();
      }
    } catch {
      setFriendError('요청 응답에 실패했습니다.');
    }
  };

  const handleRemoveFriend = async (targetKey: string) => {
    try {
      const headers = await buildFriendHeaders(false);
      await fetch(apiUrl(`/api/friends/${encodeURIComponent(targetKey)}`), {
        method: 'DELETE',
        credentials: 'same-origin',
        headers,
      }).catch(() => {});

      if (firebaseUid) {
        await deleteCloudFriend(firebaseUid, targetKey);
      }
      if (accountKey) {
        const nextBackup = loadLocalFriendsBackup(accountKey).filter((f) => f.playerKey !== targetKey);
        saveLocalFriendsBackup(accountKey, nextBackup);
      }
      await refreshFriends();
      onFriendsUpdated?.();
    } catch {
      // ignore
    }
  };

  const handleCopyCode = (id: string, code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  const formatTimeAgo = (ts: number) => {
    if (!ts) return '접속 기록 없음';
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(
      d.getMinutes(),
    ).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-[clamp(8px,2vw,20px)] animate-ui-backdrop"
      style={{
        paddingTop: 'max(10px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(10px, env(safe-area-inset-bottom, 0px))',
      }}
      onClick={onClose}
    >
      <div
        className="w-[min(94vw,760px)] max-h-[88dvh] flex flex-col rounded-2xl bg-[#10161f]/98 border border-white/14 shadow-2xl overflow-hidden animate-ui-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#141c27]">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-[#38f2c8]" />
            <div>
              <h2 className="text-base font-bold text-[#f8f5ee] leading-tight">멀티플레이 · 친구 참가</h2>
              <p className="text-[11px] text-[#94a3b8]">
                닉네임으로 친구 추가 · 코드 입력 없이 바로 친구 월드 합류
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="멀티플레이 닫기"
            className="w-8 h-8 rounded-lg bg-[#1c2635] hover:bg-[#273448] text-[#cbd5e1] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Offline Notice */}
        {!isOnline && (
          <div className="px-4 py-2.5 bg-[#2a1f14] border-b border-[#f59e0b]/35 flex items-center gap-2 text-xs text-[#fde68a]">
            <WifiOff className="w-4 h-4 shrink-0 text-[#f59e0b]" />
            <span>
              현재 오프라인 상태입니다. 저장된 서버 목록과 기록은 편집할 수 있으며, 인터넷 연결 시 바로 접속 가능합니다.
            </span>
          </div>
        )}

        {/* Navigation Tabs (hidden when configuring pre-join character) */}
        {!pendingJoin && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 px-3 py-2 bg-[#0d121a] border-b border-white/8">
          <button
            type="button"
            onClick={() => {
              setTab('servers');
              setFormError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'servers'
                ? 'bg-[#e6b43c] text-[#17120a]'
                : 'bg-[#151d28] hover:bg-[#1e2938] text-[#b8c4d4]'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>서버 목록 ({savedServers.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('friends');
              setFormError(null);
            }}
            className={`relative flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'friends'
                ? 'bg-[#a855f7] text-white'
                : 'bg-[#151d28] hover:bg-[#1e2938] text-[#b8c4d4]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>친구 ({friends.length})</span>
            {incomingRequests.length > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#ef4444] text-white text-[10px] font-bold leading-none">
                {incomingRequests.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('direct');
              setFormError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'direct'
                ? 'bg-[#38f2c8] text-[#0b1b17]'
                : 'bg-[#151d28] hover:bg-[#1e2938] text-[#b8c4d4]'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>직접 연결</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('history');
              setFormError(null);
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'history'
                ? 'bg-[#62e5ff] text-[#0c1a24]'
                : 'bg-[#151d28] hover:bg-[#1e2938] text-[#b8c4d4]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>플레이 기록 ({playHistory.length})</span>
          </button>
        </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-[clamp(12px,2.8vw,20px)] space-y-3">
          {pendingJoin ? (
            <div className="space-y-4 animate-ui-step">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setPendingJoin(null)}
                    className="p-1.5 rounded-lg bg-[#1a2230] hover:bg-[#243044] text-[#cbd5e1] cursor-pointer"
                    aria-label="뒤로"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#f8f5ee] truncate">
                      참가 직업 · 캐릭터 설정
                    </div>
                    <div className="text-[11px] text-[#5df7d4] truncate">
                      대상 방: {pendingJoin.label}
                    </div>
                  </div>
                </div>
              </div>

              {/* Nickname + Mode + Save Preference */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#cbd5e1]">
                    모험가 닉네임
                  </label>
                  <input
                    type="text"
                    value={joinNickname}
                    maxLength={20}
                    onChange={(e) => setJoinNickname(e.target.value)}
                    placeholder="닉네임 입력"
                    className="w-full px-3 py-2 rounded-xl bg-[#0b1017] border border-white/14 text-xs font-semibold text-[#f8f5ee] focus:outline-none focus:border-[#38f2c8]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#cbd5e1]">
                    플레이 모드
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setJoinGameMode('survival')}
                      className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        joinGameMode === 'survival'
                          ? 'bg-[#2a2214] border-[#e6b43c] text-[#fde68a]'
                          : 'bg-[#141c27] border-white/10 text-[#94a3b8]'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>서바이벌</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setJoinGameMode('creative')}
                      className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        joinGameMode === 'creative'
                          ? 'bg-[#122a38] border-[#38bdf8] text-[#bae6fd]'
                          : 'bg-[#141c27] border-white/10 text-[#94a3b8]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>크리에이티브</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 8-Class Selector Grid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#f8f5ee]">직업 선택 (8종)</span>
                  <span className="text-[11px] text-[#94a3b8]">
                    선택한 직업으로 친구 월드에 바로 입장합니다
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CLASS_CATALOG.map((cls) => {
                    const active = joinClass === cls.id;
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => {
                          setJoinClass(cls.id);
                          onPreviewClass?.(cls.id);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                          active
                            ? 'bg-[#172434] shadow-lg'
                            : 'bg-[#131a24] hover:bg-[#1a2332] border-white/10'
                        }`}
                        style={
                          active
                            ? { borderColor: cls.accentHex, boxShadow: `0 0 0 1px ${cls.accentHex}66` }
                            : undefined
                        }
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="relative w-9 h-9 rounded-lg bg-[#f5efe4] border overflow-hidden shrink-0"
                            style={{ borderColor: `${cls.accentHex}88` }}
                          >
                            <img
                              src={cls.portraitUrl}
                              alt={cls.name}
                              referrerPolicy="no-referrer"
                              className="absolute max-w-none pointer-events-none"
                              style={{
                                width: `${cls.portraitCrop.widthPct}%`,
                                height: 'auto',
                                left: `${cls.portraitCrop.leftPct}%`,
                                top: `${cls.portraitCrop.topPct}%`,
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <div
                              className="text-xs font-bold truncate"
                              style={{ color: active ? cls.accentHex : '#f8fafc' }}
                            >
                              {cls.name}
                            </div>
                            <div className="text-[10px] text-[#94a3b8] truncate">{cls.roleLabel}</div>
                          </div>
                        </div>
                        <div className="text-[10px] text-[#cbd5e1] line-clamp-2 leading-snug">
                          {cls.tagline}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Continue vs Fresh Start Option */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#131b26] border border-white/10">
                <div className="text-[11px] text-[#cbd5e1]">
                  <span className="font-bold text-[#f8fafc]">캐릭터 진행 방식</span>
                  <span className="ml-2 text-[#94a3b8]">
                    {joinFreshStart
                      ? '선택한 직업의 새 Lv.1 캐릭터로 시작합니다'
                      : '내 최신 캐릭터 데이터에 선택한 직업을 반영해 입장합니다'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setJoinFreshStart(false)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      !joinFreshStart
                        ? 'bg-[#223247] text-[#bae6fd] border border-[#38bdf8]/45'
                        : 'bg-[#1a222f] text-[#94a3b8]'
                    }`}
                  >
                    기존 이어하기
                  </button>
                  <button
                    type="button"
                    onClick={() => setJoinFreshStart(true)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      joinFreshStart
                        ? 'bg-[#2a2214] text-[#fde68a] border border-[#e6b43c]/50'
                        : 'bg-[#1a222f] text-[#94a3b8]'
                    }`}
                  >
                    새로 시작
                  </button>
                </div>
              </div>

              {/* Action Footer */}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingJoin(null)}
                  className="px-4 py-2.5 rounded-xl bg-[#1c2432] hover:bg-[#263144] text-xs font-semibold text-[#cbd5e1] cursor-pointer"
                >
                  이전으로
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPendingJoin}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#38f2c8] hover:bg-[#5df7d4] text-[#081b16] text-xs font-extrabold cursor-pointer shadow-lg"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>월드 입장 시작</span>
                </button>
              </div>
            </div>
          ) : (
            <>
          {tab === 'servers' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm((v) => !v);
                      setFormError(null);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#e6b43c] hover:bg-[#f1c450] text-[#17120a] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showAddForm ? '서버 추가 닫기' : '서버 추가'}</span>
                  </button>

                  {onOpenArchiTalk && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenArchiTalk();
                        onClose();
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-xs font-bold cursor-pointer shadow"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{archiTalkAdded ? '아키톡 추가 · 열기' : '아키톡 추가'}</span>
                      {archiTalkUnreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#ef4444] text-white text-[10px] font-mono-num leading-none">
                          {archiTalkUnreadCount}
                        </span>
                      )}
                      {archiTalkHasActiveCall && (
                        <span className="w-2 h-2 rounded-full bg-[#4ade80] animate-pulse" />
                      )}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!isOnline}
                  onClick={() => void refreshPings(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#182230] hover:bg-[#223044] disabled:opacity-45 border border-white/10 text-xs text-[#cbd5e1] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>새로고침</span>
                </button>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleSaveNewServer}
                  className="p-4 rounded-xl bg-[#151f2c] border border-[#e6b43c]/45 space-y-3"
                >
                  <div className="text-xs font-bold text-[#fde68a]">새 서버 추가 (목록에 영구 저장)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="block text-[11px] text-[#94a3b8]">서버 저장 이름</label>
                      <input
                        type="text"
                        value={newServerName}
                        maxLength={32}
                        onChange={(e) => setNewServerName(e.target.value)}
                        placeholder="예: 우리 길드 마을"
                        className="w-full px-3 py-2 rounded-lg bg-[#0c121a] border border-white/12 text-xs text-[#f8f5ee] focus:outline-none focus:border-[#e6b43c]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-[#94a3b8]">서버 코드 (또는 공유 링크)</label>
                      <input
                        type="text"
                        value={newServerCode}
                        maxLength={120}
                        onChange={(e) => setNewServerCode(e.target.value)}
                        placeholder="예: guild-777"
                        className="w-full px-3 py-2 rounded-lg bg-[#0c121a] border border-white/12 text-xs font-mono-num text-[#7dd3fc] focus:outline-none focus:border-[#38f2c8]"
                      />
                    </div>
                  </div>
                  {formError && <p className="text-[11px] text-[#fca5a5]">{formError}</p>}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-3 py-1.5 rounded-lg bg-[#202b3a] text-xs text-[#cbd5e1] cursor-pointer"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-[#38f2c8] hover:bg-[#5df7d4] text-[#0b1b17] text-xs font-bold cursor-pointer"
                    >
                      리스트에 저장
                    </button>
                  </div>
                </form>
              )}

              {savedServers.length === 0 ? (
                <div className="py-10 text-center rounded-xl bg-[#131a24] border border-white/8 text-xs text-[#94a3b8]">
                  저장된 서버가 없습니다. 상단의 <span className="text-[#fde68a] font-semibold">서버 추가</span> 버튼으로 서버를 등록하세요.
                </div>
              ) : (
                <div className="space-y-2">
                  {savedServers.map((srv) => {
                    const ping = pingMap[srv.id];
                    const isCurrent = currentRoomId === srv.code;
                    return (
                      <div
                        key={srv.id}
                        className={`p-3.5 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isCurrent
                            ? 'bg-[#162735] border-[#38f2c8]/55'
                            : 'bg-[#141c27] hover:bg-[#192331] border-white/10'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#f8f5ee] truncate">
                              {srv.name}
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] font-semibold text-[#5df7d4] whitespace-nowrap">
                                · 현재 방
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#94a3b8]">
                            <span className="font-mono-num text-[#7dd3fc]">코드: {srv.code}</span>
                            <span>
                              {!isOnline
                                ? '오프라인'
                                : ping?.checking
                                  ? '상태 확인 중...'
                                  : ping?.reachable
                                    ? `온라인 · 접속 ${ping.playerCount}명`
                                    : '대기 중'}
                            </span>
                            <span className="text-[#64748b]">{formatTimeAgo(srv.lastPlayedAt)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyCode(srv.id, srv.code)}
                            title="서버 코드 복사"
                            className="p-2 rounded-lg bg-[#1d2736] hover:bg-[#273549] text-[#cbd5e1] cursor-pointer"
                          >
                            {copiedId === srv.id ? (
                              <Check className="w-3.5 h-3.5 text-[#5df7d4]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteServer(srv.id)}
                            title="목록에서 삭제"
                            className="p-2 rounded-lg bg-[#2a1920] hover:bg-[#3b212b] text-[#fca5a5] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={!isOnline || joiningId === srv.id}
                            onClick={() => beginJoinSaved(srv)}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#38f2c8] hover:bg-[#5df7d4] disabled:bg-[#273342] disabled:text-[#64748b] text-[#0b1b17] text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            <Play className={`w-3.5 h-3.5 fill-current ${joiningId === srv.id ? 'animate-bounce' : ''}`} />
                            <span>{joiningId === srv.id ? '접속 중...' : '접속'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'friends' && (
            <div className="space-y-4">
              {/* My Friend Profile & Code */}
              <div className="p-3.5 rounded-xl bg-[#141c27] border border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] text-[#94a3b8]">내 프로필 · 친구 코드</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-sm font-bold text-[#f8f5ee]">{playerNickname}</span>
                    <span className="font-mono-num text-xs font-bold text-[#c084fc] bg-[#2a1d3d] px-2 py-0.5 rounded">
                      {myFriendCode || '생성 중...'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {myFriendCode && (
                    <button
                      type="button"
                      onClick={() => handleCopyCode('my_friend_code', myFriendCode)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1e293b] hover:bg-[#29374d] text-xs text-[#e2e8f0] cursor-pointer"
                    >
                      {copiedId === 'my_friend_code' ? (
                        <Check className="w-3.5 h-3.5 text-[#5df7d4]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>코드 복사</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!isOnline || loadingFriends}
                    onClick={() => void refreshFriends()}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1e293b] hover:bg-[#29374d] disabled:opacity-45 text-xs text-[#e2e8f0] cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingFriends ? 'animate-spin' : ''}`} />
                    <span>새로고침</span>
                  </button>
                </div>
              </div>

              {/* Search by Nickname / Friend Code */}
              <form
                onSubmit={handleSearchFriends}
                className="p-3.5 rounded-xl bg-[#141c27] border border-[#a855f7]/35 space-y-2.5"
              >
                <div className="text-xs font-bold text-[#e9d5ff]">
                  닉네임 또는 친구 코드로 검색해 친구 추가
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={friendQuery}
                      maxLength={24}
                      onChange={(e) => setFriendQuery(e.target.value)}
                      placeholder="친구 닉네임 또는 AP-XXXXXX 코드 입력"
                      className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#0b1017] border border-white/14 text-xs text-[#f8f5ee] focus:outline-none focus:border-[#a855f7]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!isOnline || searchingFriends}
                    className="px-4 py-2 rounded-lg bg-[#a855f7] hover:bg-[#b86ef9] disabled:bg-[#2a3342] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    {searchingFriends ? '검색 중...' : '검색'}
                  </button>
                </div>

                {friendError && <p className="text-[11px] text-[#fca5a5]">{friendError}</p>}
                {friendNotice && <p className="text-[11px] text-[#5df7d4]">{friendNotice}</p>}

                {searchResults !== null && (
                  <div className="pt-1 space-y-1.5">
                    {searchResults.length === 0 ? (
                      <div className="p-2.5 rounded-lg bg-[#0d131c] text-xs text-[#94a3b8]">
                        일치하는 플레이어가 없습니다. 친구가 게임에 접속해 있으면 닉네임으로 바로 찾을 수 있습니다.
                      </div>
                    ) : (
                      searchResults.map((res) => (
                        <div
                          key={res.playerKey}
                          className="p-2.5 rounded-lg bg-[#0d131c] border border-white/8 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                res.isOnline ? 'bg-[#22c55e]' : 'bg-[#64748b]'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#f8f5ee] truncate">
                                {res.nickname}
                              </div>
                              <div className="text-[10px] text-[#94a3b8] font-mono-num">
                                {res.friendCode}
                                {res.isMultiplayerJoinable
                                  ? ` · ${res.currentWorldName || '멀티플레이 중'}`
                                  : res.isOnline
                                    ? ' · 온라인'
                                    : ' · 오프라인'}
                              </div>
                            </div>
                          </div>
                          {res.isFriend ? (
                            <span className="px-2.5 py-1 rounded bg-[#14302a] text-[11px] font-semibold text-[#5df7d4]">
                              이미 친구
                            </span>
                          ) : res.hasOutgoing ? (
                            <span className="px-2.5 py-1 rounded bg-[#1f2937] text-[11px] text-[#94a3b8]">
                              요청 보냄
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                void handleSendFriendRequest(res.playerKey, {
                                  nickname: res.nickname,
                                  friendCode: res.friendCode,
                                  avatarData: res.avatarData,
                                  cloudProfile: res.cloudProfile,
                                })
                              }
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#a855f7] hover:bg-[#b86ef9] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{res.hasIncoming ? '맞수락' : '친구 추가'}</span>
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </form>

              {/* Incoming Friend Requests */}
              {incomingRequests.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#fde047]">
                    받은 친구 요청 ({incomingRequests.length})
                  </div>
                  {incomingRequests.map((req) => (
                    <div
                      key={req.requestId}
                      className="p-3 rounded-xl bg-[#191f2e] border border-[#facc15]/35 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#f8f5ee] truncate">{req.nickname}</div>
                        <div className="text-[10px] text-[#94a3b8] font-mono-num">
                          {req.friendCode} · 수락 시 멀티플레이 & 아키톡 자동 등록
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleRespondRequest(req, 'accept')}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#10b981] hover:bg-[#34d399] text-[#071a12] text-xs font-bold cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>수락</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRespondRequest(req, 'decline')}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#281b21] hover:bg-[#38232d] text-[#fca5a5] text-xs font-semibold cursor-pointer"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>거절</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Same-Room Online Peers for Easy 1-Click Friend Add */}
              {roomPeers.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#7dd3fc]">
                    현재 같은 월드 플레이어 ({roomPeers.length})
                  </div>
                  <div className="space-y-1.5">
                    {roomPeers.map((peer) => (
                      <div
                        key={peer.playerKey}
                        className="p-2.5 rounded-xl bg-[#111b27] border border-[#38bdf8]/25 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-[#22c55e] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#f8f5ee] truncate">{peer.nickname}</div>
                            <div className="text-[10px] text-[#94a3b8] font-mono-num truncate">
                              {peer.friendCode} · {peer.currentWorldName || '같은 월드 접속 중'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isInGame && onRequestTeleport && (
                            <button
                              type="button"
                              onClick={() => {
                                onRequestTeleport(peer.playerKey);
                                onClose();
                              }}
                              title="이 플레이어 위치로 순간이동 요청"
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-[#f0f9ff] text-xs font-bold cursor-pointer whitespace-nowrap shadow-sm"
                            >
                              <Zap className="w-3 h-3 text-[#38bdf8]" />
                              <span>이동 요청</span>
                            </button>
                          )}
                          {peer.isFriend ? (
                            <span className="px-2.5 py-1 rounded bg-[#14302a] text-[11px] font-semibold text-[#5df7d4] shrink-0">
                              친구
                            </span>
                          ) : peer.hasOutgoing ? (
                            <span className="px-2.5 py-1 rounded bg-[#1f2937] text-[11px] text-[#94a3b8] shrink-0">
                              요청됨
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                void handleSendFriendRequest(peer.playerKey, {
                                  nickname: peer.nickname,
                                  friendCode: peer.friendCode,
                                  avatarData: peer.avatarData,
                                })
                              }
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#a855f7] hover:bg-[#b86ef9] text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{peer.hasIncoming ? '맞수락' : '친구 추가'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Friends List with One-Click World Join */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#cbd5e1]">
                    내 친구 목록 ({friends.length})
                  </span>
                  {outgoingRequests.length > 0 && (
                    <span className="text-[11px] text-[#94a3b8]">
                      대기 중인 보낸 요청 {outgoingRequests.length}건
                    </span>
                  )}
                </div>

                {friends.length === 0 ? (
                  <div className="py-8 text-center rounded-xl bg-[#131a24] border border-white/8 text-xs text-[#94a3b8]">
                    아직 등록된 친구가 없습니다. 위 검색창에서 친구 닉네임을 입력해 친구를 추가해 보세요!
                  </div>
                ) : (
                  friends.map((fr) => (
                    <div
                      key={fr.playerKey}
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                        fr.isMultiplayerJoinable
                          ? 'bg-[#13262e] border-[#38f2c8]/50'
                          : 'bg-[#141c27] border-white/10'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              fr.isOnline ? 'bg-[#22c55e]' : 'bg-[#64748b]'
                            }`}
                          />
                          <span className="text-sm font-bold text-[#f8f5ee] truncate">
                            {fr.nickname}
                          </span>
                          <span className="text-[10px] font-mono-num text-[#94a3b8]">
                            {fr.friendCode}
                          </span>
                          {fr.playerKey.startsWith('guest:') && (
                            <span className="text-[10px] text-[#94a3b8] whitespace-nowrap">
                              · 게스트 (로그인 시 아키톡 연동)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#94a3b8] pl-4.5">
                          {fr.isMultiplayerJoinable ? (
                            <span className="text-[#5df7d4] font-semibold">
                              멀티플레이 허용 월드 참가 가능 · {fr.currentWorldName || fr.currentRoomId}
                            </span>
                          ) : fr.isOnline ? (
                            '온라인 (로비 또는 싱글플레이)'
                          ) : (
                            `오프라인 · 마지막 접속 ${formatTimeAgo(fr.lastSeenAt)}`
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isInGame && onRequestTeleport && (
                          <button
                            type="button"
                            onClick={() => {
                              onRequestTeleport(fr.playerKey);
                              onClose();
                            }}
                            title={`${fr.nickname}님 위치로 순간이동 요청`}
                            className="flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-[#f0f9ff] text-xs font-bold cursor-pointer whitespace-nowrap shadow-sm"
                          >
                            <Zap className="w-3.5 h-3.5 text-[#38bdf8]" />
                            <span>이동 요청</span>
                          </button>
                        )}
                        {onOpenArchiTalkChat && !fr.playerKey.startsWith('guest:') && (
                          <button
                            type="button"
                            onClick={() => {
                              onOpenArchiTalkChat(fr.playerKey);
                              onClose();
                            }}
                            title="아키톡 1:1 대화"
                            className="p-2 rounded-lg bg-[#19283d] hover:bg-[#223754] text-[#7dd3fc] cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onStartArchiTalkCall && !fr.playerKey.startsWith('guest:') && (
                          <button
                            type="button"
                            onClick={() => {
                              onStartArchiTalkCall(fr.playerKey);
                              onClose();
                            }}
                            title="아키톡 음성 통화"
                            className="p-2 rounded-lg bg-[#142d22] hover:bg-[#1a3e2e] text-[#4ade80] cursor-pointer"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleRemoveFriend(fr.playerKey)}
                          title="친구 삭제"
                          className="p-2 rounded-lg bg-[#2a1920] hover:bg-[#3b212b] text-[#fca5a5] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!isOnline || !fr.isMultiplayerJoinable || !fr.currentRoomId}
                          onClick={() => {
                            if (fr.currentRoomId) {
                              beginJoinDirect(
                                fr.currentRoomId,
                                `${fr.nickname}님의 월드 (${fr.currentWorldName || fr.currentRoomId})`,
                              );
                            }
                          }}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#38f2c8] hover:bg-[#5df7d4] disabled:bg-[#212b3a] disabled:text-[#64748b] text-[#0b1b17] text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{fr.isMultiplayerJoinable ? '친구 참가' : '참가 대기'}</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'direct' && (
            <form
              onSubmit={handleDirectSubmit}
              className="p-4 sm:p-5 rounded-xl bg-[#141c27] border border-white/10 space-y-4"
            >
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-[#f8f5ee]">서버 코드로 직접 연결</h3>
                <p className="text-xs text-[#94a3b8] leading-relaxed">
                  코드를 입력해 바로 서버에 입장합니다. <strong className="text-[#7dd3fc]">서버 목록에는 추가되지 않으며</strong>,{' '}
                  <strong className="text-[#fde68a]">플레이 기록에만</strong> 자동으로 저장됩니다.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#cbd5e1]">
                  접속 코드 또는 공유 링크
                </label>
                <input
                  type="text"
                  value={directCode}
                  maxLength={120}
                  onChange={(e) => setDirectCode(e.target.value)}
                  placeholder="예: party-2026 또는 초대 링크 붙여넣기"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b1017] border border-white/14 text-sm font-mono-num text-[#7dd3fc] focus:outline-none focus:border-[#38f2c8]"
                />
              </div>

              {formError && <p className="text-xs text-[#fca5a5]">{formError}</p>}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!isOnline}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#38f2c8] hover:bg-[#5df7d4] disabled:bg-[#273342] disabled:text-[#64748b] text-[#0b1b17] text-xs font-bold cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  <span>직접 연결하여 입장</span>
                </button>
              </div>
            </form>
          )}

          {tab === 'history' && (
            <>
              {playHistory.length === 0 ? (
                <div className="py-10 text-center rounded-xl bg-[#131a24] border border-white/8 text-xs text-[#94a3b8]">
                  아직 멀티플레이 접속 기록이 없습니다.
                </div>
              ) : (
                <div className="space-y-2">
                  {playHistory.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-[#141c27] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#f8f5ee] truncate">
                            {item.directConnect
                              ? `직접 연결 · ${item.code}`
                              : item.serverName || item.code}
                          </span>
                          <span className="text-[10px] text-[#7dd3fc] whitespace-nowrap">
                            {item.directConnect ? '(목록 미저장)' : '(저장 서버)'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 text-[11px] text-[#94a3b8]">
                          <span className="font-mono-num">코드: {item.code}</span>
                          <span className="flex items-center gap-1 text-[#64748b]">
                            <Clock className="w-3 h-3" />
                            {formatTimeAgo(item.playedAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDeleteHistoryEntry(item.id)}
                          title="기록 삭제"
                          className="p-2 rounded-lg bg-[#2a1920] hover:bg-[#3b212b] text-[#fca5a5] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!isOnline}
                          onClick={() =>
                            beginJoinDirect(
                              item.code,
                              item.serverName || `최근 코드 · ${item.code}`,
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#1d3448] hover:bg-[#274660] disabled:opacity-45 text-[#bae6fd] text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          재접속
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
