import * as THREE from 'three';
import { tx } from '../i18n';
import { WaveDropPatternSpec } from './types';
import { WorldMonster } from './monsters';
import { ParticlePool, WATERFALL_CAVERN_Y } from './worldObjects';
import { SoundEngine } from './audio';

export interface BossHazardEntry {
  active: boolean;
  kind: 'orb' | 'ring' | 'pillar' | 'beam';
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
  damage: number;
  elapsed: number;
  duration: number;
  delay: number;
  hitDone: boolean;
  angle: number;
  length: number;
  pullPlayer: boolean;
  slowPlayer: boolean;
}

export interface WaveDropCombatHost {
  playerX: number;
  playerZ: number;
  elapsedTime: number;
  playerHurtCooldown: number;
  sound: SoundEngine;
  particles: ParticlePool;
  addShake: (amount: number) => void;
  drainStamina: (amount: number) => void;
  movePlayerBy: (dx: number, dz: number) => void;
  applyPlayerDamage: (damage: number, source: string) => void;
}

export function createBossHazardPool(scene: THREE.Scene): {
  group: THREE.Group;
  hazards: BossHazardEntry[];
} {
  const g = new THREE.Group();
  scene.add(g);
  const hazards: BossHazardEntry[] = [];

  const orbGeo = new THREE.SphereGeometry(0.45, 10, 10);
  const ringGeo = new THREE.RingGeometry(0.84, 1.0, 36);
  ringGeo.rotateX(-Math.PI / 2);
  const pillarGeo = new THREE.CylinderGeometry(1.0, 1.15, 5.2, 12);
  pillarGeo.translate(0, 2.6, 0);
  const beamGeo = new THREE.BoxGeometry(1.4, 1.2, 1.0);

  const makeEntry = (kind: 'orb' | 'ring' | 'pillar' | 'beam', geo: THREE.BufferGeometry) => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    g.add(mesh);
    hazards.push({
      active: false,
      kind,
      mesh,
      mat,
      x: 0,
      y: WATERFALL_CAVERN_Y,
      z: 0,
      vx: 0,
      vz: 0,
      radius: 1,
      damage: 14,
      elapsed: 0,
      duration: 1.5,
      delay: 0,
      hitDone: false,
      angle: 0,
      length: 10,
      pullPlayer: false,
      slowPlayer: false,
    });
  };

  for (let i = 0; i < 16; i++) makeEntry('orb', orbGeo);
  for (let i = 0; i < 8; i++) makeEntry('ring', ringGeo);
  for (let i = 0; i < 10; i++) makeEntry('pillar', pillarGeo);
  for (let i = 0; i < 4; i++) makeEntry('beam', beamGeo);

  return { group: g, hazards };
}

export function clearBossHazardsPool(hazards: BossHazardEntry[]): void {
  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i];
    h.active = false;
    h.mesh.visible = false;
  }
}

export function spawnBossHazard(
  hazards: BossHazardEntry[],
  opts: {
    kind: 'orb' | 'ring' | 'pillar' | 'beam';
    x: number;
    y: number;
    z: number;
    vx?: number;
    vz?: number;
    radius: number;
    damage: number;
    duration: number;
    delay?: number;
    colorHex: string;
    angle?: number;
    length?: number;
    pullPlayer?: boolean;
    slowPlayer?: boolean;
  },
): void {
  const slot = hazards.find((h) => !h.active && h.kind === opts.kind);
  if (!slot) return;
  const hexNum = parseInt(opts.colorHex.replace('#', ''), 16) || 0x38bdf8;
  slot.active = true;
  slot.x = opts.x;
  slot.y = opts.y;
  slot.z = opts.z;
  slot.vx = opts.vx ?? 0;
  slot.vz = opts.vz ?? 0;
  slot.radius = opts.radius;
  slot.damage = opts.damage;
  slot.elapsed = 0;
  slot.duration = opts.duration;
  slot.delay = opts.delay ?? 0;
  slot.hitDone = false;
  slot.angle = opts.angle ?? 0;
  slot.length = opts.length ?? 18;
  slot.pullPlayer = Boolean(opts.pullPlayer);
  slot.slowPlayer = Boolean(opts.slowPlayer);
  slot.mat.color.setHex(hexNum);
  slot.mat.opacity = slot.delay > 0 ? 0.28 : 0.85;
  slot.mesh.position.set(slot.x, slot.y + (opts.kind === 'orb' ? 0.85 : 0.12), slot.z);
  slot.mesh.rotation.set(0, slot.angle, 0);
  if (opts.kind === 'ring') {
    slot.mesh.scale.setScalar(0.4);
  } else if (opts.kind === 'beam') {
    slot.mesh.scale.set(opts.radius, 1, slot.length);
  } else if (opts.kind === 'pillar') {
    slot.mesh.scale.set(opts.radius, 0.2, opts.radius);
  } else {
    slot.mesh.scale.setScalar(Math.max(0.7, opts.radius * 1.15));
  }
  slot.mesh.visible = true;
}

export function executeWaveDropBossPattern(
  host: WaveDropCombatHost,
  hazards: BossHazardEntry[],
  boss: WorldMonster,
  pat: WaveDropPatternSpec,
): void {
  const baseDmg = Math.max(10, Math.round(boss.attackDamage * pat.damageMult));
  const toPlayerAng = Math.atan2(host.playerX - boss.x, host.playerZ - boss.z);
  const id = pat.id;
  const hexNum = parseInt(pat.colorHex.replace('#', ''), 16) || 0x38bdf8;

  host.sound.playWaveDropPattern(id);
  host.particles.spawnBurst(boss.x, boss.y + 1.5, boss.z, hexNum, 24, 6.2);

  const fireOrbFan = (count: number, spread: number, speed: number, radius = 0.72, delay = 0) => {
    for (let i = 0; i < count; i++) {
      const off = count === 1 ? 0 : (i / (count - 1) - 0.5) * spread;
      const a = toPlayerAng + off;
      spawnBossHazard(hazards, {
        kind: 'orb',
        x: boss.x + Math.sin(a) * 1.4,
        y: boss.y,
        z: boss.z + Math.cos(a) * 1.4,
        vx: Math.sin(a) * speed,
        vz: Math.cos(a) * speed,
        radius,
        damage: baseDmg,
        duration: 2.3,
        delay,
        colorHex: pat.colorHex,
        slowPlayer: Boolean(pat.slowSec),
      });
    }
  };

  switch (id) {
    case 1:
      fireOrbFan(5, 0.95, 11.5);
      break;
    case 2:
      spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 13.5, damage: baseDmg, duration: 1.45, colorHex: pat.colorHex });
      break;
    case 3:
      spawnBossHazard(hazards, { kind: 'pillar', x: host.playerX, y: boss.y, z: host.playerZ, radius: 2.3, damage: baseDmg, duration: 0.95, delay: 0.38, colorHex: pat.colorHex });
      break;
    case 4:
      fireOrbFan(2, 0.24, 17.5, 0.65);
      break;
    case 5:
      spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 12.0, damage: baseDmg, duration: 1.85, colorHex: pat.colorHex, pullPlayer: true });
      break;
    case 6:
      fireOrbFan(6, 1.5, 8.2, 0.95);
      break;
    case 7:
      spawnBossHazard(hazards, { kind: 'pillar', x: host.playerX, y: boss.y, z: host.playerZ, radius: 2.7, damage: baseDmg, duration: 0.9, delay: 0.32, colorHex: pat.colorHex });
      spawnBossHazard(hazards, { kind: 'ring', x: host.playerX, y: boss.y, z: host.playerZ, radius: 6.2, damage: Math.round(baseDmg * 0.7), duration: 1.15, delay: 0.34, colorHex: pat.colorHex });
      break;
    case 8:
      spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 9.5, damage: baseDmg, duration: 1.35, colorHex: pat.colorHex, slowPlayer: true });
      fireOrbFan(8, Math.PI * 1.75, 9.2, 0.65);
      break;
    case 9:
      for (let i = 0; i < 8; i++) {
        const a = toPlayerAng + (i / 8) * Math.PI * 2;
        spawnBossHazard(hazards, {
          kind: 'orb',
          x: boss.x,
          y: boss.y,
          z: boss.z,
          vx: Math.sin(a) * 10.2,
          vz: Math.cos(a) * 10.2,
          radius: 0.68,
          damage: baseDmg,
          duration: 2.1,
          delay: i * 0.08,
          colorHex: pat.colorHex,
        });
      }
      break;
    case 10:
      spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 11.5, damage: baseDmg, duration: 1.25, colorHex: pat.colorHex });
      spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 14.5, damage: baseDmg, duration: 1.5, delay: 0.42, colorHex: '#a5f3fc' });
      break;
    case 11:
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        spawnBossHazard(hazards, { kind: 'beam', x: boss.x, y: boss.y, z: boss.z, radius: 1.4, damage: baseDmg, duration: 1.1, delay: 0.35, angle: ang, length: 24, colorHex: pat.colorHex });
      }
      break;
    case 12:
      for (let i = 0; i < 7; i++) {
        const ox = i === 0 ? host.playerX : boss.x + (Math.random() - 0.5) * 18;
        const oz = i === 0 ? host.playerZ : boss.z + (Math.random() - 0.5) * 18;
        spawnBossHazard(hazards, { kind: 'pillar', x: ox, y: boss.y, z: oz, radius: 1.85, damage: baseDmg, duration: 0.9, delay: 0.25 + i * 0.11, colorHex: pat.colorHex });
      }
      break;
    case 13:
      spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 8.5, damage: baseDmg, duration: 1.0, colorHex: pat.colorHex });
      spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 16.0, damage: baseDmg, duration: 1.55, delay: 0.35, colorHex: '#38bdf8' });
      break;
    case 14:
      spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 7.5, damage: baseDmg, duration: 0.95, colorHex: pat.colorHex });
      host.addShake(0.28);
      break;
    case 15:
      boss.chargeDirX = Math.sin(toPlayerAng);
      boss.chargeDirZ = Math.cos(toPlayerAng);
      boss.chargeTimer = 0.72;
      for (let i = 1; i <= 4; i++) {
        spawnBossHazard(hazards, {
          kind: 'pillar',
          x: boss.x + boss.chargeDirX * (i * 2.5),
          y: boss.y,
          z: boss.z + boss.chargeDirZ * (i * 2.5),
          radius: 1.7,
          damage: baseDmg,
          duration: 0.85,
          delay: i * 0.14,
          colorHex: pat.colorHex,
        });
      }
      break;
    case 16: {
      const fwdX = Math.sin(toPlayerAng);
      const fwdZ = Math.cos(toPlayerAng);
      for (let i = 0; i < 3; i++) {
        spawnBossHazard(hazards, {
          kind: 'pillar',
          x: host.playerX + fwdX * (i * 2.1),
          y: boss.y,
          z: host.playerZ + fwdZ * (i * 2.1),
          radius: 2.0,
          damage: baseDmg,
          duration: 0.95,
          delay: 0.2 + i * 0.24,
          colorHex: pat.colorHex,
        });
      }
      break;
    }
    case 17:
      fireOrbFan(9, Math.PI * 1.4, 9.6, 0.65);
      break;
    case 18:
      for (let i = 0; i < 6; i++) {
        const a = host.elapsedTime + (i / 6) * Math.PI * 2;
        spawnBossHazard(hazards, {
          kind: 'orb',
          x: boss.x + Math.sin(a) * 3.2,
          y: boss.y,
          z: boss.z + Math.cos(a) * 3.2,
          vx: Math.sin(a) * 11.2,
          vz: Math.cos(a) * 11.2,
          radius: 0.78,
          damage: baseDmg,
          duration: 1.9,
          colorHex: pat.colorHex,
        });
      }
      break;
    case 19:
      for (let i = 0; i < 5; i++) {
        spawnBossHazard(hazards, {
          kind: 'orb',
          x: boss.x,
          y: boss.y,
          z: boss.z,
          vx: Math.sin(toPlayerAng) * 15.0,
          vz: Math.cos(toPlayerAng) * 15.0,
          radius: 0.66,
          damage: baseDmg,
          duration: 1.8,
          delay: i * 0.16,
          colorHex: pat.colorHex,
        });
      }
      break;
    case 20:
      spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 13.5, damage: baseDmg, duration: 1.65, colorHex: pat.colorHex, pullPlayer: true });
      spawnBossHazard(hazards, { kind: 'pillar', x: boss.x, y: boss.y, z: boss.z, radius: 3.4, damage: Math.round(baseDmg * 1.15), duration: 1.1, delay: 0.75, colorHex: '#67e8f9' });
      break;
    case 21:
      fireOrbFan(6, 1.25, 11.8, 0.75);
      spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 10.0, damage: Math.round(baseDmg * 0.8), duration: 1.25, delay: 0.25, colorHex: '#a5f3fc' });
      break;
    case 22: {
      const px = Math.cos(toPlayerAng);
      const pz = -Math.sin(toPlayerAng);
      for (let i = -2; i <= 2; i++) {
        spawnBossHazard(hazards, {
          kind: 'orb',
          x: boss.x + px * i * 2.1,
          y: boss.y,
          z: boss.z + pz * i * 2.1,
          vx: Math.sin(toPlayerAng) * 9.8,
          vz: Math.cos(toPlayerAng) * 9.8,
          radius: 1.05,
          damage: baseDmg,
          duration: 2.4,
          colorHex: pat.colorHex,
        });
      }
      break;
    }
    case 23:
      for (let i = 0; i < 4; i++) {
        const ang = Math.PI * 0.25 + (i * Math.PI) / 2;
        spawnBossHazard(hazards, { kind: 'beam', x: boss.x, y: boss.y, z: boss.z, radius: 1.45, damage: baseDmg, duration: 1.15, delay: 0.35, angle: ang, length: 24, colorHex: pat.colorHex });
      }
      break;
    case 24:
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        spawnBossHazard(hazards, { kind: 'orb', x: boss.x, y: boss.y, z: boss.z, vx: Math.sin(a) * 11.0, vz: Math.cos(a) * 11.0, radius: 0.7, damage: baseDmg, duration: 2.0, colorHex: pat.colorHex });
      }
      break;
    case 25:
      spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 14.5, damage: baseDmg, duration: 2.0, colorHex: pat.colorHex, pullPlayer: true });
      for (let i = 0; i < 4; i++) {
        const a = toPlayerAng + (i * Math.PI) / 2;
        spawnBossHazard(hazards, { kind: 'pillar', x: boss.x + Math.sin(a) * 5.2, y: boss.y, z: boss.z + Math.cos(a) * 5.2, radius: 2.0, damage: baseDmg, duration: 1.1, delay: 0.45, colorHex: '#67e8f9' });
      }
      break;
    case 26: {
      const fwdX = Math.sin(toPlayerAng);
      const fwdZ = Math.cos(toPlayerAng);
      for (let i = 0; i < 6; i++) {
        spawnBossHazard(hazards, {
          kind: 'pillar',
          x: host.playerX + fwdX * ((i - 1) * 1.7) + (Math.random() - 0.5) * 1.4,
          y: boss.y,
          z: host.playerZ + fwdZ * ((i - 1) * 1.7) + (Math.random() - 0.5) * 1.4,
          radius: 1.85,
          damage: baseDmg,
          duration: 0.9,
          delay: 0.15 + i * 0.18,
          colorHex: pat.colorHex,
        });
      }
      break;
    }
    case 27:
    default:
      for (let w = 0; w < 3; w++) {
        spawnBossHazard(hazards, { kind: 'ring', x: boss.x, y: boss.y, z: boss.z, radius: 16.5, damage: baseDmg, duration: 1.45, delay: w * 0.34, colorHex: pat.colorHex });
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        spawnBossHazard(hazards, { kind: 'orb', x: boss.x, y: boss.y, z: boss.z, vx: Math.sin(a) * 11.8, vz: Math.cos(a) * 11.8, radius: 0.72, damage: Math.round(baseDmg * 0.8), duration: 2.1, delay: 0.12, colorHex: '#a5f3fc' });
      }
      for (let i = 0; i < 4; i++) {
        const ang = Math.PI * 0.25 + (i * Math.PI) / 2;
        spawnBossHazard(hazards, { kind: 'beam', x: boss.x, y: boss.y, z: boss.z, radius: 1.35, damage: baseDmg, duration: 1.15, delay: 0.45, angle: ang, length: 24, colorHex: '#38bdf8' });
      }
      host.addShake(0.34);
      break;
  }
}

export function updateWaveDropHazards(
  host: WaveDropCombatHost,
  hazards: BossHazardEntry[],
  dt: number,
): void {
  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i];
    if (!h.active) continue;
    if (h.delay > 0) {
      h.delay = Math.max(0, h.delay - dt);
      h.mat.opacity = 0.24;
      continue;
    }
    h.elapsed += dt;
    const t = h.elapsed / Math.max(h.duration, 0.05);
    if (t >= 1) {
      h.active = false;
      h.mesh.visible = false;
      continue;
    }

    if (h.kind === 'orb') {
      h.x += h.vx * dt;
      h.z += h.vz * dt;
      h.mesh.position.set(h.x, h.y + 0.88 + Math.sin(h.elapsed * 9) * 0.12, h.z);
      h.mat.opacity = 0.9 * (1 - t * 0.25);
      if (!h.hitDone && Math.hypot(host.playerX - h.x, host.playerZ - h.z) <= h.radius + 0.48) {
        h.hitDone = true;
        h.active = false;
        h.mesh.visible = false;
        if (host.playerHurtCooldown <= 0) {
          host.playerHurtCooldown = 0.65;
          if (h.slowPlayer) host.drainStamina(14);
          host.applyPlayerDamage(h.damage, tx('웨이브 드롭 수탄', 'Wave Drop Hydro Shot', 'ウェーブドロップ水弾'));
        }
      }
    } else if (h.kind === 'ring') {
      const curR = h.pullPlayer ? h.radius * (1 - t * 0.72) : Math.max(0.8, h.radius * t);
      h.mesh.scale.setScalar(curR);
      h.mat.opacity = 0.78 * (1 - t * 0.65);
      const dist = Math.hypot(host.playerX - h.x, host.playerZ - h.z);
      if (h.pullPlayer && dist > 1.2 && dist <= h.radius) {
        const pullStep = 4.6 * dt;
        host.movePlayerBy(((h.x - host.playerX) / dist) * pullStep, ((h.z - host.playerZ) / dist) * pullStep);
      }
      const band = h.pullPlayer ? 1.85 : 1.15;
      if (!h.hitDone && Math.abs(dist - curR) <= band && host.playerHurtCooldown <= 0) {
        h.hitDone = true;
        host.playerHurtCooldown = 0.72;
        if (h.slowPlayer) host.drainStamina(16);
        host.applyPlayerDamage(
          h.damage,
          h.pullPlayer ? tx('심연의 와류', 'Abyssal Vortex', '深淵の渦') : tx('파동 수압', 'Pulse Water Pressure', '波動水圧'),
        );
      }
    } else if (h.kind === 'pillar') {
      const scaleY = t < 0.25 ? t / 0.25 : 1 - (t - 0.25) * 0.4;
      h.mesh.scale.set(h.radius, Math.max(0.15, scaleY), h.radius);
      h.mat.opacity = 0.84 * (1 - t * 0.5);
      if (!h.hitDone && t >= 0.15 && Math.hypot(host.playerX - h.x, host.playerZ - h.z) <= h.radius + 0.35) {
        h.hitDone = true;
        if (host.playerHurtCooldown <= 0) {
          host.playerHurtCooldown = 0.72;
          host.applyPlayerDamage(h.damage, tx('간헐천 물기둥', 'Geyser Water Pillar', '間欠泉水柱'));
        }
      }
    } else if (h.kind === 'beam') {
      h.mat.opacity = t < 0.2 ? 0.35 : 0.85 * (1 - (t - 0.2) * 0.65);
      if (!h.hitDone && t >= 0.2 && host.playerHurtCooldown <= 0) {
        const dx = host.playerX - h.x;
        const dz = host.playerZ - h.z;
        const along = dx * Math.sin(h.angle) + dz * Math.cos(h.angle);
        const perp = Math.abs(dx * Math.cos(h.angle) - dz * Math.sin(h.angle));
        if (Math.abs(along) <= h.length * 0.5 && perp <= h.radius * 0.55 + 0.4) {
          h.hitDone = true;
          host.playerHurtCooldown = 0.75;
          host.applyPlayerDamage(h.damage, tx('수류 레이저', 'Hydro Laser', '水流レーザー'));
        }
      }
    }
  }
}
