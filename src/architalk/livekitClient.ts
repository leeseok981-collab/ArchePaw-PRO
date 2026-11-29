import {
  ConnectionState,
  LocalVideoTrack,
  Participant,
  RemoteParticipant,
  RemoteTrack,
  RemoteTrackPublication,
  Room,
  RoomEvent,
  Track,
} from 'livekit-client';
import type { VoiceConnectionPhase, VoiceParticipantState } from './types';
import { tx } from '../i18n';

export interface VoiceClientCallbacks {
  onPhaseChange: (phase: VoiceConnectionPhase, errorMessage?: string | null) => void;
  onParticipantsChange: (participants: VoiceParticipantState[]) => void;
  onMicMutedChange: (muted: boolean) => void;
  onDisconnectedUnexpectedly: (reason?: string) => void;
  onScreenShareTrackChange?: (track: MediaStreamTrack | null, identity?: string) => void;
}

interface AttachedAudioNode {
  audioEl: HTMLAudioElement;
  gainNode: GainNode | null;
  sourceNode: MediaStreamAudioSourceNode | null;
}

export function formatMicPermissionError(err: unknown): string {
  const name = err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : String(err || '');
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || /denied|permission/i.test(msg)) {
    return tx(
      '마이크 권한이 거부되었습니다. 브라우저 주소창 왼쪽 아이콘에서 마이크 권한을 허용해 주세요.',
      'Microphone permission denied. Please allow mic access from your browser address bar.',
      'マイクの権限が拒否されました。ブラウザのアドレスバーからマイクを許可してください。',
    );
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return tx(
      '사용 가능한 마이크 장치를 찾을 수 없습니다. 마이크 연결 상태를 확인해 주세요.',
      'No microphone device found. Please check your microphone connection.',
      '使用可能なマイクが見つかりません。接続状態を確認してください。',
    );
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return tx(
      '다른 앱에서 마이크를 사용 중이거나 장치에 접근할 수 없습니다.',
      'Microphone is in use by another app or cannot be accessed.',
      '他のアプリがマイクを使用中か、デバイスにアクセスできません。',
    );
  }
  return tx(
    '마이크 장치를 초기화하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    'Failed to initialize microphone. Please try again shortly.',
    'マイクの初期化に失敗しました。しばらくしてから再試行してください。',
  );
}

export class ArchiTalkVoiceClient {
  private room: Room | null = null;
  private audioCtx: AudioContext | null = null;
  private attachedTracks = new Map<string, AttachedAudioNode>();
  private participantVolumes = new Map<string, number>();
  private activeSpeakers = new Set<string>();
  private peerInfoByIdentity = new Map<string, { name: string; avatarData: string | null }>();
  private callbacks: VoiceClientCallbacks;
  private intentionalDisconnect = false;
  private micMuted = false;

  constructor(callbacks: VoiceClientCallbacks) {
    this.callbacks = callbacks;
  }

  public setPeerHint(identity: string, name: string, avatarData: string | null): void {
    this.peerInfoByIdentity.set(identity, { name, avatarData });
  }

  public async connect(params: {
    url: string;
    token: string;
    localIdentity: string;
    localName: string;
    localAvatarData: string | null;
  }): Promise<void> {
    await this.disconnect(true);
    this.intentionalDisconnect = false;
    this.micMuted = false;
    this.callbacks.onMicMutedChange(false);
    this.callbacks.onPhaseChange('connecting', null);

    // 1. Explicitly request mic permission before joining/publishing LiveKit room
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      const msg = tx(
        '이 브라우저는 마이크 음성 통화를 지원하지 않습니다.',
        'This browser does not support microphone voice calls.',
        'このブラウザはマイク音声通話に対応していません。',
      );
      this.callbacks.onPhaseChange('failed', msg);
      throw new Error(msg);
    }

    try {
      const probeStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      probeStream.getTracks().forEach((t) => t.stop());
    } catch (err) {
      const msg = formatMicPermissionError(err);
      this.callbacks.onPhaseChange('failed', msg);
      throw new Error(msg);
    }

    const room = new Room({
      adaptiveStream: false,
      dynacast: false,
      audioCaptureDefaults: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    this.room = room;
    this.peerInfoByIdentity.set(params.localIdentity, {
      name: params.localName,
      avatarData: params.localAvatarData,
    });

    const syncAll = () => this.emitParticipants();

    room.on(RoomEvent.ConnectionStateChanged, (state) => {
      if (this.room !== room) return;
      if (state === ConnectionState.Reconnecting) {
        this.callbacks.onPhaseChange('reconnecting', null);
      } else if (state === ConnectionState.Connected) {
        this.callbacks.onPhaseChange('connected', null);
      }
      syncAll();
    });

    room.on(RoomEvent.Reconnecting, () => {
      if (this.room !== room) return;
      this.callbacks.onPhaseChange(
        'reconnecting',
        tx('음성 연결을 다시 시도하고 있습니다...', 'Reconnecting voice audio...', '音声接続を再試行しています...'),
      );
    });

    room.on(RoomEvent.Reconnected, () => {
      if (this.room !== room) return;
      this.callbacks.onPhaseChange('connected', null);
      syncAll();
    });

    room.on(RoomEvent.ActiveSpeakersChanged, (speakers: Participant[]) => {
      if (this.room !== room) return;
      this.activeSpeakers = new Set(speakers.map((s) => s.identity));
      syncAll();
    });

    room.on(RoomEvent.ParticipantConnected, () => syncAll());
    room.on(RoomEvent.ParticipantDisconnected, () => syncAll());
    room.on(RoomEvent.TrackMuted, () => syncAll());
    room.on(RoomEvent.TrackUnmuted, () => syncAll());
    room.on(RoomEvent.LocalTrackPublished, () => syncAll());
    room.on(RoomEvent.LocalTrackUnpublished, () => syncAll());

    room.on(
      RoomEvent.TrackSubscribed,
      (track: RemoteTrack, _pub: RemoteTrackPublication, participant: RemoteParticipant) => {
        if (this.room !== room) return;
        if (track.kind === Track.Kind.Audio) {
          this.attachRemoteAudioTrack(participant.identity, track);
        } else if (track.kind === Track.Kind.Video && track.mediaStreamTrack) {
          this.callbacks.onScreenShareTrackChange?.(track.mediaStreamTrack, participant.identity);
        }
        syncAll();
      },
    );

    room.on(
      RoomEvent.TrackUnsubscribed,
      (track: RemoteTrack, _pub: RemoteTrackPublication, participant: RemoteParticipant) => {
        if (track.kind === Track.Kind.Audio) {
          this.detachRemoteAudioTrack(participant.identity, track);
        } else if (track.kind === Track.Kind.Video) {
          this.callbacks.onScreenShareTrackChange?.(null, participant.identity);
        }
        syncAll();
      },
    );

    room.on(RoomEvent.Disconnected, () => {
      if (this.room !== room) return;
      this.cleanupAllAttachedAudio();
      if (!this.intentionalDisconnect) {
        this.callbacks.onDisconnectedUnexpectedly(
          tx('음성 서버와의 연결이 끊어졌습니다.', 'Disconnected from voice server.', '音声サーバーとの接続が切断されました。'),
        );
      }
    });

    try {
      await room.connect(params.url, params.token, {
        autoSubscribe: true,
      });
      await room.localParticipant.setMicrophoneEnabled(true);
      this.callbacks.onPhaseChange('connected', null);
      this.emitParticipants();
    } catch (err) {
      await this.disconnect(true);
      const msg =
        err instanceof Error && err.message
          ? tx(`음성 방 연결 실패: ${err.message}`, `Voice room connection failed: ${err.message}`, `音声ルーム接続失敗: ${err.message}`)
          : tx('LiveKit 음성 통화 서버에 연결하지 못했습니다.', 'Failed to connect to LiveKit voice server.', 'LiveKit音声通話サーバーに接続できませんでした。');
      this.callbacks.onPhaseChange('failed', msg);
      throw new Error(msg);
    }
  }

  public async setMicMuted(muted: boolean): Promise<void> {
    this.micMuted = muted;
    this.callbacks.onMicMutedChange(muted);
    if (!this.room) return;
    try {
      await this.room.localParticipant.setMicrophoneEnabled(!muted);
    } catch (err) {
      // Revert if browser refuses unmute
      if (!muted) {
        this.micMuted = true;
        this.callbacks.onMicMutedChange(true);
        throw new Error(formatMicPermissionError(err));
      }
    }
    this.emitParticipants();
  }

  public async startScreenShare(): Promise<boolean> {
    if (!this.room) return false;
    try {
      await this.room.localParticipant.setScreenShareEnabled(true);
      const localScreenPub = Array.from(this.room.localParticipant.videoTrackPublications.values()).find(
        (p) => p.source === Track.Source.ScreenShare || p.trackName.includes('screen'),
      );
      if (localScreenPub?.track?.mediaStreamTrack) {
        this.callbacks.onScreenShareTrackChange?.(
          localScreenPub.track.mediaStreamTrack,
          this.room.localParticipant.identity,
        );
      }
      this.emitParticipants();
      return true;
    } catch (err) {
      console.warn('Screen share start failed:', err);
      return false;
    }
  }

  public async stopScreenShare(): Promise<void> {
    if (!this.room) return;
    try {
      await this.room.localParticipant.setScreenShareEnabled(false);
      this.callbacks.onScreenShareTrackChange?.(null, this.room.localParticipant.identity);
      this.emitParticipants();
    } catch (err) {
      console.warn('Screen share stop failed:', err);
    }
  }

  public setParticipantVolume(identity: string, volume: number): void {
    const clamped = Math.max(0, Math.min(2, volume));
    this.participantVolumes.set(identity, clamped);

    const attached = this.attachedTracks.get(identity);
    if (attached) {
      if (attached.gainNode) {
        attached.gainNode.gain.value = clamped;
        attached.audioEl.muted = true;
      } else {
        attached.audioEl.muted = false;
        attached.audioEl.volume = Math.min(1, clamped);
      }
    }
    this.emitParticipants();
  }

  public getParticipantVolume(identity: string): number {
    return this.participantVolumes.get(identity) ?? 1;
  }

  public async disconnect(silent = false): Promise<void> {
    this.intentionalDisconnect = true;
    this.cleanupAllAttachedAudio();
    this.activeSpeakers.clear();

    const activeRoom = this.room;
    this.room = null;
    if (activeRoom) {
      try {
        await activeRoom.localParticipant.setMicrophoneEnabled(false);
      } catch {
        // ignore cleanup error
      }
      try {
        for (const pub of activeRoom.localParticipant.trackPublications.values()) {
          pub.track?.stop();
        }
      } catch {
        // ignore
      }
      try {
        await activeRoom.disconnect(true);
      } catch {
        // ignore
      }
    }

    if (this.audioCtx) {
      try {
        await this.audioCtx.close();
      } catch {
        // ignore
      }
      this.audioCtx = null;
    }

    if (!silent) {
      this.callbacks.onPhaseChange('idle', null);
      this.callbacks.onParticipantsChange([]);
    }
  }

  private attachRemoteAudioTrack(identity: string, track: RemoteTrack): void {
    this.detachRemoteAudioTrack(identity, track);
    const vol = this.participantVolumes.get(identity) ?? 1;

    const audioEl = track.attach() as HTMLAudioElement;
    audioEl.autoplay = true;
    audioEl.setAttribute('playsinline', 'true');
    audioEl.style.display = 'none';
    document.body.appendChild(audioEl);

    let gainNode: GainNode | null = null;
    let sourceNode: MediaStreamAudioSourceNode | null = null;

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx && track.mediaStreamTrack) {
        if (!this.audioCtx) {
          this.audioCtx = new AudioCtx();
        }
        if (this.audioCtx.state === 'suspended') {
          void this.audioCtx.resume().catch(() => {});
        }
        const stream = new MediaStream([track.mediaStreamTrack]);
        sourceNode = this.audioCtx.createMediaStreamSource(stream);
        gainNode = this.audioCtx.createGain();
        gainNode.gain.value = vol;
        sourceNode.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);
        // Mute HTMLAudioElement to prevent double playback while keeping WebRTC decoder active
        audioEl.muted = true;
      } else {
        audioEl.volume = Math.min(1, vol);
      }
    } catch {
      audioEl.muted = false;
      audioEl.volume = Math.min(1, vol);
    }

    void audioEl.play().catch(() => {});
    this.attachedTracks.set(identity, { audioEl, gainNode, sourceNode });
  }

  private detachRemoteAudioTrack(identity: string, track?: RemoteTrack): void {
    const existing = this.attachedTracks.get(identity);
    if (!existing) return;
    if (track) {
      try {
        track.detach(existing.audioEl);
      } catch {
        // ignore
      }
    }
    try {
      existing.sourceNode?.disconnect();
      existing.gainNode?.disconnect();
    } catch {
      // ignore
    }
    existing.audioEl.srcObject = null;
    existing.audioEl.remove();
    this.attachedTracks.delete(identity);
  }

  private cleanupAllAttachedAudio(): void {
    for (const [identity, node] of this.attachedTracks) {
      try {
        node.sourceNode?.disconnect();
        node.gainNode?.disconnect();
      } catch {
        // ignore
      }
      node.audioEl.srcObject = null;
      node.audioEl.remove();
      this.attachedTracks.delete(identity);
    }
  }

  private emitParticipants(): void {
    if (!this.room) {
      this.callbacks.onParticipantsChange([]);
      return;
    }

    const list: VoiceParticipantState[] = [];
    const buildState = (p: Participant, isLocal: boolean): VoiceParticipantState => {
      const hint = this.peerInfoByIdentity.get(p.identity);
      const audioPub = Array.from(p.audioTrackPublications.values())[0];
      const hasVideo = Array.from(p.videoTrackPublications.values()).some((v) => !v.isMuted);
      const isMuted = isLocal
        ? this.micMuted || !p.isMicrophoneEnabled
        : audioPub
          ? audioPub.isMuted
          : false;
      return {
        identity: p.identity,
        name: p.name || hint?.name || tx('모험가', 'Adventurer', '冒険者'),
        avatarData: hint?.avatarData || null,
        isLocal,
        isSpeaking: this.activeSpeakers.has(p.identity) && !isMuted,
        isMuted,
        volume: isLocal ? 1 : (this.participantVolumes.get(p.identity) ?? 1),
        hasVideoTrack: hasVideo,
      };
    };

    list.push(buildState(this.room.localParticipant, true));
    for (const remote of this.room.remoteParticipants.values()) {
      list.push(buildState(remote, false));
    }

    this.callbacks.onParticipantsChange(list);
  }
}
