import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  Layers,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import {
  CENTRAL_LAKE_RADIUS,
  CENTRAL_LAKE_X,
  CENTRAL_LAKE_Z,
  COAST_PIER_X,
  COAST_PIER_Z,
  getBiomeAt,
  getTerrainHeight,
  getWaterDepthAt,
  getWaterSurfaceAt,
  NORTH_OASIS_RADIUS,
  NORTH_OASIS_X,
  NORTH_OASIS_Z,
  WEST_POND_RADIUS,
  WEST_POND_X,
  WEST_POND_Z,
} from '../game/terrain';
import { getClassSpec, HudSnapshot, MapPingKind } from '../game/types';

interface WorldMapModalProps {
  open: boolean;
  hud: HudSnapshot;
  onClose: () => void;
  onPlaceMapPing: (kind: MapPingKind, x?: number, z?: number) => void;
  onSpectatePlayer?: (playerId: string | null) => void;
  onRequestTeleport?: (playerId: string) => void;
  onAcceptTeleport?: () => void;
  onDeclineTeleport?: () => void;
}

interface MapLayerState {
  resources: boolean;
  saplings: boolean;
  combat: boolean;
  housing: boolean;
  landmarks: boolean;
  players: boolean;
}

const TERRAIN_TEX_RES = 520;

const BIOME_KO: Record<string, string> = {
  meadow: '중앙 초원 마을',
  desert: '북부 황금 사막',
  volcano: '남부 화산 지대',
  wind_valley: '서부 바람 계곡',
  coast: '동부 해안·산호섬',
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  open,
  hud,
  onClose,
  onPlaceMapPing,
  onSpectatePlayer,
  onRequestTeleport,
  onAcceptTeleport,
  onDeclineTeleport,
}) => {
  const [zoom, setZoom] = useState(1.25);
  const [pan, setPan] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const [pingMode, setPingMode] = useState<MapPingKind | null>(null);
  const [spectateMenuOpen, setSpectateMenuOpen] = useState(false);
  const [hoverWorld, setHoverWorld] = useState<{ x: number; z: number } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [layers, setLayers] = useState<MapLayerState>({
    resources: true,
    saplings: true,
    combat: true,
    housing: true,
    landmarks: true,
    players: true,
  });

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanZ: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanZ: 0,
  });

  const mapExtent = useMemo(
    () => Math.max(130, Math.min(480, Math.round(hud.worldRadius + 36))),
    [hud.worldRadius],
  );

  // Center on player when first opened
  useEffect(() => {
    if (open) {
      setPan({ x: hud.playerX, z: hud.playerZ });
      setNowMs(Date.now());
    } else {
      setPingMode(null);
    }
  }, [open]);

  // Tick remaining ping seconds smoothly while open
  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [open]);

  // Pre-render topographic biome + water + contour terrain bitmap when mapExtent changes
  const terrainDataUrl = useMemo(() => {
    if (typeof document === 'undefined') return '';
    const canvas = document.createElement('canvas');
    canvas.width = TERRAIN_TEX_RES;
    canvas.height = TERRAIN_TEX_RES;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const img = ctx.createImageData(TERRAIN_TEX_RES, TERRAIN_TEX_RES);
    const data = img.data;
    const worldSpan = mapExtent * 2;
    const stepWorld = worldSpan / TERRAIN_TEX_RES;

    for (let py = 0; py < TERRAIN_TEX_RES; py++) {
      const wz = -mapExtent + (py + 0.5) * stepWorld;
      for (let px = 0; px < TERRAIN_TEX_RES; px++) {
        const wx = -mapExtent + (px + 0.5) * stepWorld;
        const idx = (py * TERRAIN_TEX_RES + px) * 4;

        const h = getTerrainHeight(wx, wz);
        const surf = getWaterSurfaceAt(wx, wz);
        const depth = surf !== null ? getWaterDepthAt(wx, wz) : 0;
        const biome = getBiomeAt(wx, wz);

        // Directional hillshade
        const hx = getTerrainHeight(wx + stepWorld, wz) - getTerrainHeight(wx - stepWorld, wz);
        const hz = getTerrainHeight(wx, wz + stepWorld) - getTerrainHeight(wx, wz - stepWorld);
        const shade = clamp(0.92 + (-hx * 0.48 - hz * 0.38) * 0.14, 0.58, 1.24);

        let r = 68;
        let g = 112;
        let b = 64;

        if (depth > 0.04) {
          const dT = clamp(depth / 2.2, 0, 1);
          if (biome === 'desert') {
            // Oasis turquoise
            r = Math.round(42 - dT * 20);
            g = Math.round(168 - dT * 46);
            b = Math.round(188 - dT * 18);
          } else {
            r = Math.round(42 - dT * 26);
            g = Math.round(138 - dT * 58);
            b = Math.round(188 - dT * 38);
          }
        } else {
          if (biome === 'meadow') {
            const elevT = clamp((h + 1) / 8, 0, 1);
            r = Math.round((64 + elevT * 24) * shade);
            g = Math.round((128 + elevT * 22) * shade);
            b = Math.round((70 + elevT * 12) * shade);
            // Village golden gravel paths
            const distCenter = Math.hypot(wx, wz);
            if (distCenter < 13.5) {
              const pathBlend = 1 - clamp((distCenter - 7) / 6.5, 0, 1);
              r = Math.round(r * (1 - pathBlend * 0.55) + 178 * pathBlend * 0.55);
              g = Math.round(g * (1 - pathBlend * 0.55) + 156 * pathBlend * 0.55);
              b = Math.round(b * (1 - pathBlend * 0.55) + 112 * pathBlend * 0.55);
            }
          } else if (biome === 'desert') {
            const dune = clamp((h - 0.5) / 6.5, 0, 1);
            r = Math.round((196 + dune * 26) * shade);
            g = Math.round((160 + dune * 18) * shade);
            b = Math.round((96 + dune * 12) * shade);
          } else if (biome === 'volcano') {
            const caldDist = Math.hypot(wx - 12, wz - 215);
            if (caldDist < 15) {
              // Glowing caldera magma core
              const glow = 1 - caldDist / 15;
              r = Math.round(190 + glow * 60);
              g = Math.round(62 + glow * 72);
              b = Math.round(22 + glow * 16);
            } else {
              const basalt = clamp((h + 1) / 9, 0, 1);
              r = Math.round((68 + basalt * 28) * shade);
              g = Math.round((52 + basalt * 16) * shade);
              b = Math.round((56 + basalt * 14) * shade);
            }
          } else if (biome === 'wind_valley') {
            const ridge = clamp((h + 1) / 7, 0, 1);
            r = Math.round((52 + ridge * 24) * shade);
            g = Math.round((136 + ridge * 28) * shade);
            b = Math.round((112 + ridge * 22) * shade);
          } else {
            // Coast & islands
            if (h < 1.35) {
              r = Math.round(198 * shade);
              g = Math.round(182 * shade);
              b = Math.round(134 * shade);
            } else {
              r = Math.round(74 * shade);
              g = Math.round(142 * shade);
              b = Math.round(92 * shade);
            }
          }

          // Topographic contour rings every 2.4m
          const contourPhase = Math.abs(((h % 2.4) + 2.4) % 2.4);
          if (contourPhase < 0.14) {
            r = Math.round(r * 0.84);
            g = Math.round(g * 0.84);
            b = Math.round(b * 0.84);
          }
        }

        // Subtle outer ring darkening outside active frontier tier
        const rDist = Math.hypot(wx, wz);
        if (rDist > hud.worldRadius) {
          r = Math.round(r * 0.45);
          g = Math.round(g * 0.48);
          b = Math.round(b * 0.56);
        }

        data[idx] = clamp(r, 0, 255);
        data[idx + 1] = clamp(g, 0, 255);
        data[idx + 2] = clamp(b, 0, 255);
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);

    // Draw wooden pier & clear lake shore accents
    const toPx = (val: number) => ((val + mapExtent) / worldSpan) * TERRAIN_TEX_RES;
    ctx.strokeStyle = 'rgba(226, 178, 114, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(toPx(COAST_PIER_X - 1), toPx(COAST_PIER_Z));
    ctx.lineTo(toPx(COAST_PIER_X + 11), toPx(COAST_PIER_Z));
    ctx.stroke();

    // Subtle 100m gridlines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    const gridStep = 50;
    for (let g = -Math.floor(mapExtent / gridStep) * gridStep; g <= mapExtent; g += gridStep) {
      const p = toPx(g);
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, TERRAIN_TEX_RES);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(TERRAIN_TEX_RES, p);
      ctx.stroke();
    }

    return canvas.toDataURL('image/png');
  }, [mapExtent, hud.worldRadius]);

  const toPct = useCallback(
    (wx: number, wz: number) => {
      const span = mapExtent * 2;
      const dx = (wx - pan.x) * zoom;
      const dz = (wz - pan.z) * zoom;
      return {
        leftPct: 50 + (dx / span) * 100,
        topPct: 50 + (dz / span) * 100,
      };
    },
    [mapExtent, pan.x, pan.z, zoom],
  );

  const clientToWorld = useCallback(
    (clientX: number, clientY: number): { x: number; z: number } | null => {
      const el = viewportRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const normX = (clientX - rect.left) / rect.width - 0.5;
      const normY = (clientY - rect.top) / rect.height - 0.5;
      const span = mapExtent * 2;
      const wx = pan.x + (normX * span) / zoom;
      const wz = pan.z + (normY * span) / zoom;
      return {
        x: clamp(Math.round(wx * 10) / 10, -mapExtent, mapExtent),
        z: clamp(Math.round(wz * 10) / 10, -mapExtent, mapExtent),
      };
    },
    [mapExtent, pan.x, pan.z, zoom],
  );

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.16 : 0.86;
    setZoom((z) => clamp(Number((z * factor).toFixed(2)), 0.85, 5.5));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanZ: pan.z,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const worldPos = clientToWorld(e.clientX, e.clientY);
    setHoverWorld(worldPos);
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 4) {
      dragRef.current.moved = true;
    }
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const span = mapExtent * 2;
    const worldPerPxX = span / (rect.width * zoom);
    const worldPerPxY = span / (rect.height * zoom);
    setPan({
      x: clamp(dragRef.current.origPanX - dx * worldPerPxX, -mapExtent, mapExtent),
      z: clamp(dragRef.current.origPanZ - dy * worldPerPxY, -mapExtent, mapExtent),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved) {
      const worldPos = clientToWorld(e.clientX, e.clientY);
      if (worldPos) {
        const chosenKind: MapPingKind | null = pingMode ?? (e.shiftKey ? 'danger' : null);
        if (chosenKind) {
          onPlaceMapPing(chosenKind, worldPos.x, worldPos.z);
          setPingMode(null);
        }
      }
    }
  };

  if (!open) return null;

  const span = mapExtent * 2;
  const imgWidthPct = zoom * 100;
  const originLeftPct = 50 - (pan.x / span) * zoom * 100;
  const originTopPct = 50 - (pan.z / span) * zoom * 100;
  const boundaryRadiusPct = (hud.worldRadius / span) * zoom * 100;

  const playerScreen = toPct(hud.playerX, hud.playerZ);
  const hoverBiome = hoverWorld ? BIOME_KO[getBiomeAt(hoverWorld.x, hoverWorld.z)] || '야생' : null;
  const activePings = (hud.mapPings || []).filter((p) => p.expiresAt > nowMs);

  const staticPoints = [
    { id: 'campfire', x: 0, z: 0.5, label: '시작 모닥불', color: '#f59e0b' },
    { id: 'lake', x: CENTRAL_LAKE_X, z: CENTRAL_LAKE_Z, label: '중앙 호수', color: '#38bdf8' },
    { id: 'oasis', x: NORTH_OASIS_X, z: NORTH_OASIS_Z, label: '사막 오아시스', color: '#22d3ee' },
    { id: 'pond', x: WEST_POND_X, z: WEST_POND_Z, label: '바람 연못', color: '#34d399' },
    { id: 'pier', x: COAST_PIER_X + 4, z: COAST_PIER_Z, label: '동부 부두', color: '#fbbf24' },
    { id: 'tower', x: 24, z: -72, label: '시련의 탑', color: '#62e5ff' },
    { id: 'frontier', x: 0, z: -88, label: '개척 결계석', color: '#a5f3fc' },
    { id: 'volcano', x: 12, z: 215, label: '화산 분화구', color: '#f87171' },
  ];

  // Ensure all live bodies of water & landmarks stay referenced cleanly
  void CENTRAL_LAKE_RADIUS;
  void NORTH_OASIS_RADIUS;
  void WEST_POND_RADIUS;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090f]/82 backdrop-blur-sm p-[clamp(8px,2vw,20px)] animate-ui-backdrop"
      style={{
        paddingTop: 'max(10px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(10px, env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(10px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(10px, env(safe-area-inset-right, 0px))',
      }}
      onClick={onClose}
    >
      <div
        className="w-[min(96vw,1080px)] h-[min(90dvh,780px)] flex flex-col rounded-2xl rpg-hud-panel rpg-hud-gold-rim overflow-hidden text-[#f1f5f9] animate-ui-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-[#0b1018]/90 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#182638] border border-[#62e5ff]/45 flex items-center justify-center shrink-0">
              <MapIcon className="w-4.5 h-4.5 text-[#62e5ff]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-[#f8f5ee] truncate">
                  {hud.worldName} · 대륙 지도
                </h2>
                <span className="text-[11px] font-mono-num text-[#e6b43c]">
                  {hud.worldTier}단계 (반경 {hud.worldRadius}m)
                </span>
              </div>
              <p className="text-[11px] text-[#94a3b8] truncate">
                드래그 이동 · 휠 확대/축소 · 핑 선택 후 지도 클릭 시 파티원과 실시간 공유 (단축키 M)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 relative">
            {/* 관전하기 드롭다운 버튼 */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setSpectateMenuOpen((v) => !v)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  hud.spectatingPlayerId
                    ? 'bg-[#3b82f6] border-[#93c5fd] text-white shadow-[0_0_12px_rgba(59,130,246,0.5)]'
                    : 'bg-[#182a3d] hover:bg-[#20364f] border-[#38bdf8]/40 text-[#7dd3fc]'
                }`}
                title="다른 플레이어 화면 실시간 관전"
              >
                {hud.spectatingPlayerId ? <Eye className="w-3.5 h-3.5 animate-pulse" /> : <Eye className="w-3.5 h-3.5" />}
                <span>
                  {hud.spectatingPlayerId
                    ? `관전 중: ${hud.spectatingPlayerName || '플레이어'}`
                    : '플레이어 관전'}
                </span>
              </button>

              {spectateMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-60 rounded-xl bg-[#0c131d]/98 border border-[#38bdf8]/40 shadow-2xl p-2 z-50 flex flex-col gap-1 backdrop-blur-md">
                  <div className="flex items-center justify-between pb-1.5 mb-1 border-b border-white/10 px-1">
                    <span className="text-[11px] font-bold text-[#e2e8f0]">관전할 플레이어 선택</span>
                    <button
                      type="button"
                      onClick={() => setSpectateMenuOpen(false)}
                      className="text-[#94a3b8] hover:text-white p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  {hud.pendingTeleportRequest && (
                    <div className="p-2 mb-1.5 rounded-lg bg-[#38f2c8]/15 border border-[#38f2c8]/40 space-y-1.5">
                      <div className="text-[10px] text-[#38f2c8] font-bold">
                        ⚡ {hud.pendingTeleportRequest.fromPlayerName}님의 순간이동 요청
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onAcceptTeleport?.();
                            setSpectateMenuOpen(false);
                            onClose();
                          }}
                          className="flex-1 py-1 rounded bg-[#22c55e] hover:bg-[#16a34a] text-[#052e16] text-[10px] font-extrabold cursor-pointer text-center"
                        >
                          수락 (내 위치로)
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeclineTeleport?.()}
                          className="px-2 py-1 rounded bg-[#ef4444]/20 hover:bg-[#ef4444]/30 text-[#fca5a5] text-[10px] font-bold cursor-pointer"
                        >
                          거절
                        </button>
                      </div>
                    </div>
                  )}

                  {hud.spectatingPlayerId && (
                    <button
                      type="button"
                      onClick={() => {
                        onSpectatePlayer?.(null);
                        setSpectateMenuOpen(false);
                      }}
                      className="flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg bg-[#ef4444]/20 hover:bg-[#ef4444]/30 border border-[#f87171]/40 text-[11px] font-bold text-[#fca5a5] cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>내 시점으로 복귀</span>
                    </button>
                  )}

                  {hud.multiplayer.remotePlayers.length === 0 ? (
                    <p className="text-[11px] text-[#94a3b8] text-center py-2">
                      현재 접속 중인 다른 플레이어가 없습니다
                    </p>
                  ) : (
                    hud.multiplayer.remotePlayers.map((rp) => {
                      const isSpectatingThis = hud.spectatingPlayerId === rp.id;
                      const spec = getClassSpec(rp.playerClass || 'warrior');
                      return (
                        <div
                          key={rp.id}
                          className={`flex items-center justify-between p-1.5 rounded-lg border text-[11px] transition-colors ${
                            isSpectatingThis
                              ? 'bg-[#1d4ed8] border-[#93c5fd] text-white'
                              : 'bg-[#131d2b] border-white/10 text-[#e2e8f0]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: spec.accentHex }}
                            />
                            <span className="font-semibold truncate">{rp.name}</span>
                            <span className="text-[9px] text-[#94a3b8] shrink-0 font-mono-num">
                              {spec.name}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 ml-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onRequestTeleport?.(rp.id);
                                setSpectateMenuOpen(false);
                                onClose();
                              }}
                              title={`${rp.name}님에게 순간이동 요청`}
                              className="px-2 py-0.5 rounded bg-[#38f2c8]/20 hover:bg-[#38f2c8]/35 border border-[#38f2c8]/50 text-[#38f2c8] text-[10px] font-bold cursor-pointer"
                            >
                              이동 요청
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onSpectatePlayer?.(rp.id);
                                setSpectateMenuOpen(false);
                                onClose();
                              }}
                              title="관전하기"
                              className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[#e2e8f0] text-[10px] font-bold cursor-pointer"
                            >
                              관전
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setPan({ x: hud.playerX, z: hud.playerZ })}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#162334] hover:bg-[#1e3148] border border-[#62e5ff]/35 text-[11px] font-semibold text-[#bae6fd] cursor-pointer whitespace-nowrap"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>내 위치</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1.25);
                setPan({ x: 0, z: 0 });
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1a222f] hover:bg-[#243042] border border-white/10 text-[11px] font-semibold text-[#cbd5e1] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>전체</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="지도 닫기"
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#232934] hover:bg-[#352429] border border-white/12 text-xs font-bold text-[#e2e8f0] hover:text-[#fecaca] cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>닫기</span>
            </button>
          </div>
        </div>

        {/* Ping & Layer Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-white/8 bg-[#0f1621]/95 shrink-0">
          {/* Ping Placement Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPingMode((m) => (m === 'danger' ? null : 'danger'))}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                pingMode === 'danger'
                  ? 'bg-[#dc2626] border-[#fca5a5] text-white shadow-[0_0_12px_rgba(239,68,68,0.45)]'
                  : 'bg-[#2a1519] hover:bg-[#3b1c22] border-[#f87171]/45 text-[#fecaca]'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{pingMode === 'danger' ? '지도 클릭으로 위험 핑 찍기' : '위험 핑 찍기'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPingMode((m) => (m === 'interest' ? null : 'interest'))}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                pingMode === 'interest'
                  ? 'bg-[#0284c7] border-[#bae6fd] text-white shadow-[0_0_12px_rgba(56,189,248,0.45)]'
                  : 'bg-[#122638] hover:bg-[#19354d] border-[#38bdf8]/45 text-[#bae6fd]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{pingMode === 'interest' ? '지도 클릭으로 관심 핑 찍기' : '관심 핑 찍기'}</span>
            </button>

            <button
              type="button"
              onClick={() => onPlaceMapPing('danger')}
              title="내 현재 위치에 위험 핑 전송"
              className="px-2 py-1.5 rounded-lg bg-[#1d171c] hover:bg-[#2c1f26] border border-[#f87171]/30 text-[10px] font-semibold text-[#fca5a5] cursor-pointer whitespace-nowrap"
            >
              내 위치 위험
            </button>
            <button
              type="button"
              onClick={() => onPlaceMapPing('interest')}
              title="내 현재 위치에 관심 핑 전송"
              className="px-2 py-1.5 rounded-lg bg-[#15202d] hover:bg-[#1c2d40] border border-[#38bdf8]/30 text-[10px] font-semibold text-[#7dd3fc] cursor-pointer whitespace-nowrap"
            >
              내 위치 관심
            </button>
          </div>

          {/* Map Layer Toggles */}
          <div className="flex flex-wrap items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-[#94a3b8] mr-0.5 hidden sm:inline" />
            {(
              [
                { key: 'resources', label: '자원', dot: '#4ade80' },
                { key: 'saplings', label: '묘목', dot: '#a3e635' },
                { key: 'combat', label: '몬스터', dot: '#f87171' },
                { key: 'housing', label: '건축', dot: '#38f2c8' },
                { key: 'landmarks', label: '지표물', dot: '#fbbf24' },
                { key: 'players', label: '동료·핑', dot: '#38bdf8' },
              ] as const
            ).map((item) => {
              const active = layers[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setLayers((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1c2838] border-white/15 text-[#f1f5f9]'
                      : 'bg-transparent border-white/5 text-[#64748b] hover:text-[#94a3b8]'
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: active ? item.dot : '#475569' }}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Map Viewport + Side Live Roster */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* Topographic Interactive Canvas Viewport */}
          <div
            ref={viewportRef}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => setHoverWorld(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              const pos = clientToWorld(e.clientX, e.clientY);
              if (pos) onPlaceMapPing('interest', pos.x, pos.z);
            }}
            className={`relative flex-1 min-h-[280px] overflow-hidden bg-[#091018] touch-none-game select-none ${
              pingMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
            }`}
          >
            {/* Pre-rendered Topographic Biome Map Image */}
            {terrainDataUrl && (
              <img
                src={terrainDataUrl}
                alt="월드 지형도"
                draggable={false}
                className="absolute max-w-none pointer-events-none select-none"
                style={{
                  width: `${imgWidthPct}%`,
                  aspectRatio: '1 / 1',
                  left: `${originLeftPct}%`,
                  top: `${originTopPct}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              />
            )}

            {/* Frontier World Boundary Circle */}
            <div
              aria-hidden="true"
              className="absolute rounded-full border-2 border-dashed border-[#62e5ff]/55 pointer-events-none"
              style={{
                width: `${boundaryRadiusPct * 2}%`,
                aspectRatio: '1 / 1',
                left: `${originLeftPct}%`,
                top: `${originTopPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
            />

            {/* Claimed Plots & Housing Structures */}
            {layers.housing &&
              hud.minimapEntities.map((e) => {
                if (e.kind !== 'plot' && e.kind !== 'housing' && e.kind !== 'other_housing') {
                  return null;
                }
                const pos = toPct(e.x, e.z);
                if (pos.leftPct < -5 || pos.leftPct > 105 || pos.topPct < -5 || pos.topPct > 105) {
                  return null;
                }
                if (e.kind === 'plot') {
                  const rPct = ((e.radius ?? 9) / span) * zoom * 100;
                  return (
                    <div
                      key={e.id}
                      className="absolute rounded-full border border-dashed border-[#38f2c8]/75 bg-[#38f2c8]/12 pointer-events-none"
                      style={{
                        width: `${rPct * 2}%`,
                        aspectRatio: '1 / 1',
                        left: `${pos.leftPct}%`,
                        top: `${pos.topPct}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                    />
                  );
                }
                return (
                  <div
                    key={e.id}
                    title={e.kind === 'other_housing' ? '동료 건축물' : '내 건축물'}
                    className={`absolute w-2.5 h-2.5 rounded-[2px] border pointer-events-none ${
                      e.kind === 'other_housing'
                        ? 'bg-[#c084fc] border-[#3b0764]'
                        : 'bg-[#38f2c8] border-[#06221c]'
                    }`}
                    style={{
                      left: `${pos.leftPct}%`,
                      top: `${pos.topPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                );
              })}

            {/* Resources, Saplings, Monsters & Bosses */}
            {hud.minimapEntities.map((e) => {
              if (
                e.kind === 'plot' ||
                e.kind === 'housing' ||
                e.kind === 'other_housing' ||
                e.kind === 'remote_player'
              ) {
                return null;
              }
              if (
                !e.active &&
                e.kind !== 'landmark' &&
                e.kind !== 'frontier' &&
                e.kind !== 'trial_tower' &&
                e.kind !== 'sapling'
              ) {
                return null;
              }
              if (
                (e.kind === 'tree' || e.kind === 'rock' || e.kind === 'iron' || e.kind === 'crystal') &&
                !layers.resources
              ) {
                return null;
              }
              if (e.kind === 'sapling' && !layers.saplings) return null;
              if (
                (e.kind === 'monster' || e.kind === 'undead' || e.kind === 'boss') &&
                !layers.combat
              ) {
                return null;
              }
              if (
                (e.kind === 'landmark' || e.kind === 'frontier' || e.kind === 'trial_tower') &&
                !layers.landmarks
              ) {
                return null;
              }

              const pos = toPct(e.x, e.z);
              if (pos.leftPct < -4 || pos.leftPct > 104 || pos.topPct < -4 || pos.topPct > 104) {
                return null;
              }

              if (e.kind === 'boss') {
                return (
                  <div
                    key={e.id}
                    className="absolute pointer-events-none flex flex-col items-center"
                    style={{
                      left: `${pos.leftPct}%`,
                      top: `${pos.topPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <div className="w-3.5 h-3.5 rotate-45 bg-[#ef4444] border-2 border-[#fde047] shadow" />
                    {e.label && (
                      <span className="mt-0.5 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-bold text-[#fde68a] whitespace-nowrap">
                        {e.label}
                      </span>
                    )}
                  </div>
                );
              }

              const dotColor =
                e.kind === 'tree'
                  ? '#4ade80'
                  : e.kind === 'sapling'
                    ? '#bef264'
                    : e.kind === 'rock'
                      ? '#cbd5e1'
                      : e.kind === 'iron'
                        ? '#93c5fd'
                        : e.kind === 'crystal'
                          ? '#22d3ee'
                          : e.kind === 'undead'
                            ? '#c084fc'
                            : e.kind === 'monster'
                              ? '#f87171'
                              : e.kind === 'trial_tower'
                                ? '#62e5ff'
                                : '#f59e0b';

              const dotSize =
                e.kind === 'trial_tower' || e.kind === 'frontier' ? 9 : e.kind === 'monster' ? 6 : 5;

              return (
                <div
                  key={e.id}
                  className="absolute rounded-full border border-black/60 pointer-events-none"
                  style={{
                    width: dotSize,
                    height: dotSize,
                    backgroundColor: dotColor,
                    left: `${pos.leftPct}%`,
                    top: `${pos.topPct}%`,
                    transform: 'translate(-50%, -50%)',
                  }}
                />
              );
            })}

            {/* Static Biome Landmarks */}
            {layers.landmarks &&
              staticPoints.map((pt) => {
                const pos = toPct(pt.x, pt.z);
                if (pos.leftPct < -5 || pos.leftPct > 105 || pos.topPct < -5 || pos.topPct > 105) {
                  return null;
                }
                return (
                  <div
                    key={pt.id}
                    className="absolute pointer-events-none flex flex-col items-center"
                    style={{
                      left: `${pos.leftPct}%`,
                      top: `${pos.topPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <span
                      className="w-2.5 h-2.5 rotate-45 border border-black/80 shadow"
                      style={{ backgroundColor: pt.color }}
                    />
                    <span className="mt-0.5 px-1.5 py-[1px] rounded bg-[#090e15]/82 text-[9px] font-semibold text-[#e2e8f0] whitespace-nowrap">
                      {pt.label}
                    </span>
                  </div>
                );
              })}

            {/* Live Moving Remote Players */}
            {layers.players &&
              hud.multiplayer.remotePlayers.map((rp) => {
                const pos = toPct(rp.x, rp.z);
                if (pos.leftPct < -6 || pos.leftPct > 106 || pos.topPct < -6 || pos.topPct > 106) {
                  return null;
                }
                const clsSpec = getClassSpec(rp.playerClass || 'warrior');
                const deg = ((-rp.yaw * 180) / Math.PI + 180) % 360;
                const hpPct =
                  rp.maxHp && rp.maxHp > 0 && typeof rp.hp === 'number'
                    ? clamp((rp.hp / rp.maxHp) * 100, 0, 100)
                    : 100;
                return (
                  <div
                    key={rp.id}
                    className="absolute pointer-events-none flex flex-col items-center z-10"
                    style={{
                      left: `${pos.leftPct}%`,
                      top: `${pos.topPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <div className="relative flex items-center justify-center">
                      {rp.isSprinting && (
                        <span
                          className="absolute w-7 h-7 rounded-full border animate-map-ping"
                          style={{ borderColor: clsSpec.accentHex }}
                        />
                      )}
                      <svg
                        width="20"
                        height="20"
                        viewBox="-10 -10 20 20"
                        style={{ transform: `rotate(${deg}deg)` }}
                      >
                        <polygon
                          points="0,-8 6.5,6 0,3 -6.5,6"
                          fill={clsSpec.accentHex}
                          stroke="#0a1018"
                          strokeWidth="1.6"
                        />
                      </svg>
                    </div>
                    <div className="mt-0.5 px-1.5 py-0.5 rounded bg-[#0a1018]/90 border border-white/15 flex flex-col items-center gap-0.5">
                      <span className="text-[9px] font-bold text-[#f8fafc] whitespace-nowrap leading-none">
                        {rp.name} {rp.level ? `Lv.${rp.level}` : ''}
                      </span>
                      <div className="w-10 h-1 rounded-full bg-[#1f2937] overflow-hidden">
                        <div
                          className="h-full bg-[#4ade80]"
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

            {/* Local Player Directional Chevron */}
            <div
              className="absolute pointer-events-none flex flex-col items-center z-20"
              style={{
                left: `${playerScreen.leftPct}%`,
                top: `${playerScreen.topPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <div className="relative flex items-center justify-center">
                <span className="absolute w-7 h-7 rounded-full border border-[#fde047]/70 bg-[#fde047]/15" />
                <svg
                  width="22"
                  height="22"
                  viewBox="-10 -10 20 20"
                  style={{
                    transform: `rotate(${((-hud.playerYaw * 180) / Math.PI + 180) % 360}deg)`,
                  }}
                >
                  <polygon
                    points="0,-8.5 7,6.5 0,3 -7,6.5"
                    fill="#f8f5ee"
                    stroke="#eab308"
                    strokeWidth="1.6"
                  />
                </svg>
              </div>
              <span className="mt-0.5 px-1.5 py-[1px] rounded bg-[#1a150a]/92 border border-[#eab308]/60 text-[9px] font-bold text-[#fde047] whitespace-nowrap">
                나 · {hud.multiplayer.playerName || '모험가'}
              </span>
            </div>

            {/* Active Shared Map Pings */}
            {layers.players &&
              activePings.map((ping) => {
                const pos = toPct(ping.x, ping.z);
                if (pos.leftPct < -6 || pos.leftPct > 106 || pos.topPct < -6 || pos.topPct > 106) {
                  return null;
                }
                const isDanger = ping.kind === 'danger';
                const secsLeft = Math.max(1, Math.ceil((ping.expiresAt - nowMs) / 1000));
                return (
                  <div
                    key={ping.id}
                    className="absolute pointer-events-none flex flex-col items-center z-30"
                    style={{
                      left: `${pos.leftPct}%`,
                      top: `${pos.topPct}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <div className="relative flex items-center justify-center">
                      <span
                        className={`absolute w-9 h-9 rounded-full border-2 animate-map-ping ${
                          isDanger ? 'border-[#ef4444]' : 'border-[#38bdf8]'
                        }`}
                      />
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center border-2 shadow-lg ${
                          isDanger
                            ? 'bg-[#dc2626] border-[#fef2f2] text-white'
                            : 'bg-[#0284c7] border-[#f0f9ff] text-white'
                        }`}
                      >
                        {isDanger ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </div>
                    <span
                      className={`mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold whitespace-nowrap shadow ${
                        isDanger
                          ? 'bg-[#3b0f16]/94 border border-[#f87171]/60 text-[#fecaca]'
                          : 'bg-[#0c2638]/94 border border-[#38bdf8]/60 text-[#bae6fd]'
                      }`}
                    >
                      {isDanger ? '위험' : '관심'} · {ping.senderName} ({secsLeft}s)
                    </span>
                  </div>
                );
              })}

            {/* Compass Rose Overlay */}
            <div className="absolute top-3 left-3 pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#090e15]/85 border border-white/12 text-[10px] font-mono-num">
              <Compass className="w-3.5 h-3.5 text-[#e6b43c]" />
              <span className="text-[#93c5fd] font-bold">N 사막</span>
              <span className="text-white/20">·</span>
              <span className="text-[#fca5a5]">S 화산</span>
              <span className="text-white/20">·</span>
              <span className="text-[#86efac]">W 계곡</span>
              <span className="text-white/20">·</span>
              <span className="text-[#67e8f9]">E 해안</span>
            </div>

            {/* Bottom-Left Cursor World Coordinate Readout */}
            <div className="absolute bottom-3 left-3 pointer-events-none px-2.5 py-1 rounded-lg bg-[#090e15]/88 border border-white/12 text-[10px] font-mono-num text-[#cbd5e1]">
              {hoverWorld
                ? `커서 X ${Math.round(hoverWorld.x)} · Z ${Math.round(hoverWorld.z)} · ${hoverBiome}`
                : `내 위치 X ${Math.round(hud.playerX)} · Z ${Math.round(hud.playerZ)} · ${hud.zoneName}`}
            </div>

            {/* Bottom-Right Zoom Controls */}
            <div className="absolute bottom-3 right-3 flex flex-col gap-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoom((z) => clamp(Number((z * 1.25).toFixed(2)), 0.85, 5.5));
                }}
                aria-label="지도 확대"
                className="w-8 h-8 rounded-lg bg-[#0e1520]/92 hover:bg-[#1a2638] border border-white/15 flex items-center justify-center text-[#f1f5f9] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoom((z) => clamp(Number((z * 0.8).toFixed(2)), 0.85, 5.5));
                }}
                aria-label="지도 축소"
                className="w-8 h-8 rounded-lg bg-[#0e1520]/92 hover:bg-[#1a2638] border border-white/15 flex items-center justify-center text-[#f1f5f9] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Live Players & Active Pings Roster */}
          <aside className="w-full lg:w-[248px] max-h-[160px] lg:max-h-none border-t lg:border-t-0 lg:border-l border-white/10 bg-[#0b1018]/94 p-3 overflow-y-auto shrink-0 space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#f8f5ee]">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>탐험 중인 동료</span>
                </span>
                <span className="font-mono-num text-[11px] text-[#7dd3fc]">
                  {1 + hud.multiplayer.remotePlayers.length}명
                </span>
              </div>

              <button
                type="button"
                onClick={() => setPan({ x: hud.playerX, z: hud.playerZ })}
                className="w-full p-2 rounded-lg bg-[#161e2a] hover:bg-[#1e2938] border border-[#e6b43c]/35 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-[#fde68a]">
                  <span className="truncate">{hud.multiplayer.playerName || '나'} (나)</span>
                  <span className="font-mono-num">Lv.{hud.level}</span>
                </div>
                <div className="text-[10px] font-mono-num text-[#94a3b8] mt-0.5">
                  X {Math.round(hud.playerX)} · Z {Math.round(hud.playerZ)}
                </div>
              </button>

              {hud.multiplayer.remotePlayers.map((rp) => {
                const cls = getClassSpec(rp.playerClass || 'warrior');
                return (
                  <button
                    key={rp.id}
                    type="button"
                    onClick={() => setPan({ x: rp.x, z: rp.z })}
                    className="w-full p-2 rounded-lg bg-[#131a25] hover:bg-[#1b2534] border border-white/10 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                      <span className="truncate" style={{ color: cls.accentHex }}>
                        {rp.name}
                      </span>
                      <span className="font-mono-num text-[#cbd5e1] shrink-0">
                        {cls.name} Lv.{rp.level ?? 1}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono-num text-[#94a3b8] mt-0.5">
                      X {Math.round(rp.x)} · Z {Math.round(rp.z)}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-white/8 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#f8f5ee]">
                <span className="flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5 text-[#f87171]" />
                  <span>활성 핑 ({activePings.length})</span>
                </span>
              </div>
              {activePings.length === 0 ? (
                <p className="text-[11px] text-[#64748b] leading-relaxed">
                  상단 핑 버튼을 누르거나 우클릭으로 동료에게 위험·관심 위치를 공유하세요.
                </p>
              ) : (
                activePings.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPan({ x: p.x, z: p.z })}
                    className={`w-full p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      p.kind === 'danger'
                        ? 'bg-[#2a151a] hover:bg-[#381b22] border-[#f87171]/40'
                        : 'bg-[#122434] hover:bg-[#173046] border-[#38bdf8]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className={p.kind === 'danger' ? 'text-[#fca5a5]' : 'text-[#bae6fd]'}>
                        {p.kind === 'danger' ? '위험 핑' : '관심 핑'} · {p.senderName}
                      </span>
                      <span className="font-mono-num text-[10px] text-[#94a3b8]">
                        {Math.max(1, Math.ceil((p.expiresAt - nowMs) / 1000))}s
                      </span>
                    </div>
                    <div className="text-[10px] font-mono-num text-[#cbd5e1] mt-0.5">
                      X {Math.round(p.x)} · Z {Math.round(p.z)}
                    </div>
                  </button>
                ))
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
