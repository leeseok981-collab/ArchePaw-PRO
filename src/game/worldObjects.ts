import * as THREE from 'three';
import { FoodId, NodeKind, ResourceKind } from './types';
import { ProceduralTexturePack } from './textures';
import {
  CENTRAL_LAKE_X,
  CENTRAL_LAKE_Z,
  createStylizedWaterMaterial,
  getBiomeAt,
  getTerrainHeight,
  getTerrainSlope,
  getWaterDepthAt,
  getWaterSurfaceAt,
  isWaterAt,
  NORTH_OASIS_X,
  NORTH_OASIS_Z,
  WATER_LEVEL_LAKE,
  WATER_LEVEL_OASIS,
  WATER_LEVEL_VALLEY_POND,
  WEST_POND_X,
  WEST_POND_Z,
} from './terrain';

export interface WorldResourceNode {
  id: string;
  kind: NodeKind;
  resourceYield?: ResourceKind;
  foodYield?: FoodId;
  yieldAmount: number;
  label: string;
  actionLabel: string;
  tier: number; // 1, 2, or 3
  x: number;
  y: number;
  z: number;
  radius: number; // collision radius
  interactRadius: number;
  hp: number;
  maxHp: number;
  isDepleted: boolean;
  regrowTimer: number;
  regrowDuration: number;
  isSapling?: boolean;
  suppressedByHousing?: boolean;
  group: THREE.Group;
  activeVisual: THREE.Group;
  stumpVisual?: THREE.Group;
  saplingVisual?: THREE.Group;
  shakeTimer: number;
  hitFlashTimer: number;
  fallProgress: number; // 0..1 when freshly felled
  fallDirAngle: number;
  hitMeshes: THREE.Mesh[];
  outlineGroup?: THREE.Group;
  outlineMaterial?: THREE.ShaderMaterial;
  groundHalo?: THREE.Mesh;
  outlineStrength: number;
  materialsIsolated?: boolean;
}

export interface WorldLandmark {
  id: string;
  kind: 'workbench' | 'frontier_stone' | 'signpost' | 'trial_tower';
  label: string;
  actionLabel: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  interactRadius: number;
  group: THREE.Group;
  animatedPart?: THREE.Object3D;
  light?: THREE.PointLight;
}

export interface ParticlePool {
  group: THREE.Group;
  spawnBurst: (x: number, y: number, z: number, colorHex: number, count: number, speed?: number) => void;
  spawnRing: (x: number, y: number, z: number, colorHex: number, maxRadius: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

function tileBoxUVs(
  geo: THREE.BoxGeometry,
  w: number,
  h: number,
  d: number,
  tileSize = 1.6,
): THREE.BoxGeometry {
  const uv = geo.attributes.uv;
  const norm = geo.attributes.normal;
  if (!uv || !norm) return geo;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    let sx = w;
    let sy = h;
    if (nx > 0.6) {
      sx = d;
      sy = h;
    } else if (ny > 0.6) {
      sx = w;
      sy = d;
    }
    uv.setXY(i, (uv.getX(i) * sx) / tileSize, (uv.getY(i) * sy) / tileSize);
  }
  uv.needsUpdate = true;
  return geo;
}

function tileCylinderUVs(
  geo: THREE.BufferGeometry,
  radius: number,
  height: number,
  tileSize = 1.6,
): THREE.BufferGeometry {
  const uv = geo.attributes.uv;
  if (!uv) return geo;
  const circ = Math.max(0.4, Math.PI * 2 * radius);
  const rx = circ / tileSize;
  const ry = Math.max(0.25, height / tileSize);
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * rx, uv.getY(i) * ry);
  }
  uv.needsUpdate = true;
  return geo;
}

function makeArchBoxGeo(w: number, h: number, d: number, tileSize = 1.6): THREE.BoxGeometry {
  return tileBoxUVs(new THREE.BoxGeometry(w, h, d), w, h, d, tileSize);
}

function makeGableTriangleGeo(width: number, height: number, depth: number, tileSize = 1.6): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.5, 0);
  shape.lineTo(width * 0.5, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth * 0.5);
  const uv = geo.attributes.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / tileSize, uv.getY(i) / tileSize);
    }
    uv.needsUpdate = true;
  }
  return geo;
}

interface ArchMaterialPalette {
  stone: THREE.MeshStandardMaterial;
  slateStone: THREE.MeshStandardMaterial;
  mossStone: THREE.MeshStandardMaterial;
  sandstone: THREE.MeshStandardMaterial;
  obsidian: THREE.MeshStandardMaterial;
  citadelTrim: THREE.MeshStandardMaterial;
  plank: THREE.MeshStandardMaterial;
  darkTimber: THREE.MeshStandardMaterial;
  log: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  roofTile: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  warmGlow: THREE.MeshStandardMaterial;
}

function createArchMaterialPalette(textures?: ProceduralTexturePack): ArchMaterialPalette {
  return {
    stone: new THREE.MeshStandardMaterial({
      map: textures?.housingStone ?? null,
      bumpMap: textures?.housingStoneBump ?? null,
      bumpScale: 0.045,
      roughnessMap: textures?.housingStoneRough ?? null,
      color: 0xd0d4d9,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
    slateStone: new THREE.MeshStandardMaterial({
      map: textures?.housingStone ?? null,
      bumpMap: textures?.housingStoneBump ?? null,
      bumpScale: 0.05,
      roughnessMap: textures?.housingStoneRough ?? null,
      color: 0x6f7985,
      roughness: 0.86,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }),
    mossStone: new THREE.MeshStandardMaterial({
      map: textures?.housingStone ?? null,
      bumpMap: textures?.housingStoneBump ?? null,
      bumpScale: 0.05,
      roughnessMap: textures?.housingStoneRough ?? null,
      color: 0x899e82,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    sandstone: new THREE.MeshStandardMaterial({
      map: textures?.housingStone ?? null,
      bumpMap: textures?.housingStoneBump ?? null,
      bumpScale: 0.04,
      roughnessMap: textures?.housingStoneRough ?? null,
      color: 0xe6c893,
      roughness: 0.86,
      metalness: 0.03,
    }),
    obsidian: new THREE.MeshStandardMaterial({
      map: textures?.housingCitadel ?? null,
      bumpMap: textures?.housingCitadelBump ?? null,
      bumpScale: 0.045,
      roughnessMap: textures?.housingCitadelRough ?? null,
      color: 0x3b455b,
      roughness: 0.56,
      metalness: 0.28,
    }),
    citadelTrim: new THREE.MeshStandardMaterial({
      map: textures?.housingCitadel ?? null,
      bumpMap: textures?.housingCitadelBump ?? null,
      bumpScale: 0.04,
      roughnessMap: textures?.housingCitadelRough ?? null,
      color: 0x6c7c99,
      roughness: 0.52,
      metalness: 0.34,
    }),
    plank: new THREE.MeshStandardMaterial({
      map: textures?.housingTimber ?? null,
      bumpMap: textures?.housingTimberBump ?? null,
      bumpScale: 0.035,
      roughnessMap: textures?.housingTimberRough ?? null,
      color: 0xdab589,
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
    darkTimber: new THREE.MeshStandardMaterial({
      map: textures?.housingBeam ?? null,
      bumpMap: textures?.housingBeamBump ?? null,
      bumpScale: 0.04,
      color: 0x9b7049,
      roughness: 0.78,
      metalness: 0.04,
    }),
    log: new THREE.MeshStandardMaterial({
      map: textures?.treeBark ?? null,
      bumpMap: textures?.housingBeamBump ?? null,
      bumpScale: 0.05,
      color: 0x875e3c,
      roughness: 0.88,
      metalness: 0.02,
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: textures?.housingPlaster ?? null,
      bumpMap: textures?.housingPlasterBump ?? null,
      bumpScale: 0.024,
      color: 0xf4ecdd,
      roughness: 0.9,
      metalness: 0.01,
      side: THREE.DoubleSide,
    }),
    roofTile: new THREE.MeshStandardMaterial({
      map: textures?.housingRoofTile ?? null,
      bumpMap: textures?.housingRoofTileBump ?? null,
      bumpScale: 0.055,
      color: 0xc26950,
      roughness: 0.72,
      metalness: 0.05,
      side: THREE.DoubleSide,
    }),
    iron: new THREE.MeshStandardMaterial({
      color: 0x353c47,
      roughness: 0.34,
      metalness: 0.84,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xe3b44c,
      roughness: 0.28,
      metalness: 0.88,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xcff8f0,
      emissive: 0x266f63,
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0.4,
      roughness: 0.1,
      metalness: 0.14,
      side: THREE.DoubleSide,
    }),
    warmGlow: new THREE.MeshStandardMaterial({
      color: 0xffe8ac,
      emissive: 0xffb347,
      emissiveIntensity: 0.92,
      roughness: 0.24,
      metalness: 0.04,
    }),
  };
}

function createCagedLantern(
  ironMat: THREE.Material,
  glowMat: THREE.Material,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12), ironMat);
  topRing.position.y = 0.25;
  g.add(topRing);

  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.15, 4), ironMat);
  hood.rotation.y = Math.PI * 0.25;
  hood.position.y = 0.15;
  g.add(hood);

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), glowMat);
  core.position.y = -0.02;
  g.add(core);

  for (const cx of [-0.1, 0.1]) {
    for (const cz of [-0.1, 0.1]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.26, 0.026), ironMat);
      strut.position.set(cx, -0.02, cz);
      g.add(strut);
    }
  }

  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.24), ironMat);
  basePlate.position.y = -0.16;
  g.add(basePlate);

  g.scale.setScalar(scale);
  return g;
}

function createMullionedWindow(
  w: number,
  h: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  sillMat: THREE.Material,
  shutterMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, h - 0.1, 0.06), glassMat);
  g.add(pane);

  // Outer timber frame
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.08, 0.12), frameMat);
  topBar.position.y = h * 0.5;
  g.add(topBar);
  const botSill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.09, 0.18), sillMat);
  botSill.position.set(0, -h * 0.5, 0.03);
  g.add(botSill);
  for (const sx of [-w * 0.5, w * 0.5]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.11), frameMat);
    jamb.position.x = sx;
    g.add(jamb);
  }
  // Muntin crossbars
  const vMuntin = new THREE.Mesh(new THREE.BoxGeometry(0.04, h - 0.08, 0.09), frameMat);
  g.add(vMuntin);
  const hMuntin = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.04, 0.09), frameMat);
  g.add(hMuntin);

  if (shutterMat) {
    const sw = w * 0.42;
    for (const side of [-1, 1]) {
      const shutter = new THREE.Mesh(new THREE.BoxGeometry(sw, h - 0.06, 0.05), shutterMat);
      shutter.position.set(side * (w * 0.5 + sw * 0.5 + 0.04), 0, 0.04);
      shutter.rotation.y = -side * 0.14;
      g.add(shutter);
    }
  }
  return g;
}

function createPaneledDoorLeaf(
  w: number,
  h: number,
  doorMat: THREE.Material,
  trimMat: THREE.Material,
  ironMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(makeArchBoxGeo(w, h, 0.09, 1.4), doorMat);
  g.add(base);

  // Outer stiles & rails
  for (const sx of [-w * 0.44, w * 0.44]) {
    const stile = new THREE.Mesh(new THREE.BoxGeometry(w * 0.12, h, 0.12), trimMat);
    stile.position.x = sx;
    g.add(stile);
  }
  for (const ry of [-h * 0.42, 0.02, h * 0.44]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.1, 0.12), trimMat);
    rail.position.y = ry;
    g.add(rail);
  }
  // Wrought-iron strap hinges on hinge side (-w/2)
  for (const hy of [-h * 0.28, h * 0.28]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 0.06, 0.13), ironMat);
    strap.position.set(-w * 0.24, hy, 0);
    g.add(strap);
  }
  // Iron handle ring on latch side (+w/2)
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.13), ironMat);
  plate.position.set(w * 0.36, -0.05, 0);
  g.add(plate);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12), ironMat);
  ring.position.set(w * 0.36, -0.08, 0.08);
  g.add(ring);
  return g;
}

/**
 * Shared procedural material & geometry bank for world resources so draw calls and memory stay lean.
 */
export class WorldAssetLibrary {
  private readonly textures: ProceduralTexturePack;
  public readonly barkMat: THREE.MeshStandardMaterial;
  public readonly birchBarkMat: THREE.MeshStandardMaterial;
  public readonly stumpCapMat: THREE.MeshStandardMaterial;
  public readonly oakFoliageMats: THREE.MeshStandardMaterial[];
  public readonly pineFoliageMat: THREE.MeshStandardMaterial;
  public readonly birchFoliageMats: THREE.MeshStandardMaterial[];
  public readonly rockMat: THREE.MeshStandardMaterial;
  public readonly mossMat: THREE.MeshStandardMaterial;
  public readonly ironMat: THREE.MeshStandardMaterial;
  public readonly crystalMat: THREE.MeshStandardMaterial;
  public readonly woodPlankMat: THREE.MeshStandardMaterial;
  public readonly metalDarkMat: THREE.MeshStandardMaterial;
  public readonly runeStoneMat: THREE.MeshStandardMaterial;
  public readonly contactShadowMat: THREE.MeshBasicMaterial;
  public readonly shadowPlaneGeo: THREE.PlaneGeometry;
  private readonly unitHaloGeo: THREE.RingGeometry;
  private readonly pineFoliageTierMats: THREE.MeshStandardMaterial[];
  private readonly ironRockMat: THREE.MeshStandardMaterial;
  private readonly crystalRockMat: THREE.MeshStandardMaterial;
  private readonly appleLeafMat: THREE.MeshStandardMaterial;
  private readonly appleMat: THREE.MeshStandardMaterial;
  private readonly berryBareMat: THREE.MeshStandardMaterial;
  private readonly berryBushMat: THREE.MeshStandardMaterial;
  private readonly berryMat: THREE.MeshStandardMaterial;
  private readonly mushStemMat: THREE.MeshStandardMaterial;
  private readonly mushCapMat: THREE.MeshStandardMaterial;
  private readonly mushSpotMat: THREE.MeshStandardMaterial;
  private readonly hiveMat: THREE.MeshStandardMaterial;
  private readonly palmBarkMat: THREE.MeshStandardMaterial;
  private readonly palmFrondMat: THREE.MeshStandardMaterial;
  private readonly cocoMat: THREE.MeshStandardMaterial;
  private readonly cactusMat: THREE.MeshStandardMaterial;
  private readonly pearMat: THREE.MeshStandardMaterial;
  private readonly soilMat: THREE.MeshStandardMaterial;
  private readonly carrotMat: THREE.MeshStandardMaterial;
  private readonly carrotLeafMat: THREE.MeshStandardMaterial;

  private extraDisposables: Array<{ dispose: () => void }> = [];

  constructor(textures: ProceduralTexturePack) {
    this.textures = textures;
    this.barkMat = new THREE.MeshStandardMaterial({
      map: textures.treeBark,
      color: 0x7c593e,
      roughness: 0.92,
      metalness: 0.02,
    });
    this.birchBarkMat = new THREE.MeshStandardMaterial({
      map: textures.birchBark,
      color: 0xe6dfd3,
      roughness: 0.82,
      metalness: 0.02,
    });
    this.stumpCapMat = new THREE.MeshStandardMaterial({
      color: 0xcfa470,
      roughness: 0.85,
      metalness: 0.0,
    });
    this.oakFoliageMats = [
      new THREE.MeshStandardMaterial({ color: 0x45853d, roughness: 0.86, metalness: 0.02 }),
      new THREE.MeshStandardMaterial({ color: 0x579c43, roughness: 0.84, metalness: 0.02 }),
      new THREE.MeshStandardMaterial({ color: 0x3b7236, roughness: 0.88, metalness: 0.02 }),
    ];
    this.pineFoliageMat = new THREE.MeshStandardMaterial({
      color: 0x2c6142,
      roughness: 0.88,
      metalness: 0.02,
    });
    this.pineFoliageTierMats = [0, 1, 2, 3].map((t) => {
      const m = this.pineFoliageMat.clone();
      m.color.offsetHSL(0, 0, t * 0.025);
      return m;
    });
    this.birchFoliageMats = [
      new THREE.MeshStandardMaterial({ color: 0xe2a832, roughness: 0.78, metalness: 0.04 }),
      new THREE.MeshStandardMaterial({ color: 0xd9862b, roughness: 0.82, metalness: 0.04 }),
    ];
    this.rockMat = new THREE.MeshStandardMaterial({
      map: textures.graniteRock,
      color: 0x91979c,
      roughness: 0.86,
      metalness: 0.06,
      flatShading: true,
    });
    this.ironRockMat = this.rockMat.clone();
    this.ironRockMat.color.setHex(0x6d747d);
    this.crystalRockMat = this.rockMat.clone();
    this.crystalRockMat.color.setHex(0x526173);
    this.mossMat = new THREE.MeshStandardMaterial({
      color: 0x5c8a45,
      roughness: 0.94,
      metalness: 0.0,
    });
    this.ironMat = new THREE.MeshStandardMaterial({
      color: 0xb8c2cc,
      roughness: 0.26,
      metalness: 0.88,
      flatShading: true,
    });
    this.crystalMat = new THREE.MeshStandardMaterial({
      color: 0x62e5ff,
      emissive: 0x18a6d8,
      emissiveIntensity: 0.95,
      roughness: 0.16,
      metalness: 0.22,
      flatShading: true,
    });
    this.woodPlankMat = new THREE.MeshStandardMaterial({
      map: textures.housingTimber,
      bumpMap: textures.housingTimberBump,
      bumpScale: 0.035,
      roughnessMap: textures.housingTimberRough,
      color: 0xd6b184,
      roughness: 0.72,
      metalness: 0.04,
    });
    this.metalDarkMat = new THREE.MeshStandardMaterial({
      color: 0x3b424d,
      roughness: 0.34,
      metalness: 0.84,
    });
    this.runeStoneMat = new THREE.MeshStandardMaterial({
      map: textures.housingCitadel,
      bumpMap: textures.housingCitadelBump,
      bumpScale: 0.045,
      roughnessMap: textures.housingCitadelRough,
      color: 0x8d97a8,
      roughness: 0.66,
      metalness: 0.22,
    });
    this.contactShadowMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
    });
    this.shadowPlaneGeo = new THREE.PlaneGeometry(1, 1);
    this.shadowPlaneGeo.rotateX(-Math.PI / 2);
    this.unitHaloGeo = new THREE.RingGeometry(0.84, 1.0, 24);
    this.unitHaloGeo.rotateX(-Math.PI / 2);

    this.appleLeafMat = new THREE.MeshStandardMaterial({ color: 0x4b9440, roughness: 0.84, metalness: 0.02 });
    this.appleMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      emissive: 0x590d14,
      emissiveIntensity: 0.25,
      roughness: 0.32,
      metalness: 0.08,
    });
    this.berryBareMat = new THREE.MeshStandardMaterial({ color: 0x355c32, roughness: 0.9 });
    this.berryBushMat = new THREE.MeshStandardMaterial({ color: 0x2d7a47, roughness: 0.85, metalness: 0.02 });
    this.berryMat = new THREE.MeshStandardMaterial({
      color: 0xdb2777,
      emissive: 0x701a4a,
      emissiveIntensity: 0.35,
      roughness: 0.28,
    });
    this.mushStemMat = new THREE.MeshStandardMaterial({ color: 0xf4ead5, roughness: 0.8 });
    this.mushCapMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x5c2c04,
      emissiveIntensity: 0.22,
      roughness: 0.45,
    });
    this.mushSpotMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
    this.hiveMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x92400e,
      emissiveIntensity: 0.32,
      roughness: 0.42,
    });
    this.palmBarkMat = new THREE.MeshStandardMaterial({ color: 0x9b744c, roughness: 0.88 });
    this.palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x4ca649, roughness: 0.78, side: THREE.DoubleSide });
    this.cocoMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.75 });
    this.cactusMat = new THREE.MeshStandardMaterial({ color: 0x3b8c52, roughness: 0.82 });
    this.pearMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0x881337,
      emissiveIntensity: 0.38,
      roughness: 0.35,
    });
    this.soilMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.95 });
    this.carrotMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.22,
      roughness: 0.45,
    });
    this.carrotLeafMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.82 });
  }

  public track<T extends { dispose: () => void }>(item: T): T {
    this.extraDisposables.push(item);
    return item;
  }

  /**
   * Lazily clones a node's hit-flash materials only the first time it is actually hit,
   * allowing ~99% of idle world nodes to share ~20 materials instead of 1,500+ clones.
   */
  public isolateNodeMaterials(node: WorldResourceNode): void {
    if (node.materialsIsolated) return;
    node.materialsIsolated = true;
    const cloned = new Map<THREE.Material, THREE.Material>();
    for (const m of node.hitMeshes) {
      const orig = m.material;
      if (Array.isArray(orig)) continue;
      let copy = cloned.get(orig);
      if (!copy) {
        copy = this.track(orig.clone());
        cloned.set(orig, copy);
      }
      m.material = copy;
    }
  }

  private createOutlineMaterial(colorHex: number, thickness: number): THREE.ShaderMaterial {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uOpacity: { value: 0 },
        uThickness: { value: thickness },
      },
      vertexShader: `
        uniform float uThickness;
        void main() {
          vec3 radial = normalize(position + vec3(0.0001));
          vec3 pushDir = normalize(normal + radial * 0.35);
          vec3 displaced = position + pushDir * uThickness;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        void main() {
          gl_FragColor = vec4(uColor, uOpacity);
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    return this.track(mat);
  }

  private buildNodeOutlineRig(
    parentGroup: THREE.Group,
    activeVisual: THREE.Group,
    sourceMeshes: THREE.Mesh[],
    colorHex: number,
    thickness: number,
    haloRadius: number,
  ): {
    outlineGroup: THREE.Group;
    outlineMaterial: THREE.ShaderMaterial;
    groundHalo: THREE.Mesh;
  } {
    const outlineMaterial = this.createOutlineMaterial(colorHex, thickness);
    const outlineGroup = new THREE.Group();
    outlineGroup.visible = false;
    for (const src of sourceMeshes) {
      const shell = new THREE.Mesh(src.geometry, outlineMaterial);
      shell.position.copy(src.position);
      shell.rotation.copy(src.rotation);
      shell.scale.copy(src.scale);
      shell.castShadow = false;
      shell.receiveShadow = false;
      shell.raycast = () => {};
      outlineGroup.add(shell);
    }
    activeVisual.add(outlineGroup);

    const haloMat = this.track(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const groundHalo = new THREE.Mesh(this.unitHaloGeo, haloMat);
    groundHalo.scale.setScalar(haloRadius);
    groundHalo.position.y = 0.065;
    groundHalo.visible = false;
    groundHalo.raycast = () => {};
    parentGroup.add(groundHalo);

    return { outlineGroup, outlineMaterial, groundHalo };
  }

  public createTreeNode(
    id: string,
    kind: 'oak_tree' | 'pine_tree' | 'birch_tree',
    x: number,
    z: number,
    tier: number,
    scale = 1.0,
    startAsSapling = false,
  ): WorldResourceNode {
    const y = getTerrainHeight(x, z);
    const group = new THREE.Group();
    group.position.set(x, y, z);

    // Contact shadow
    const shd = new THREE.Mesh(this.shadowPlaneGeo, this.contactShadowMat);
    shd.scale.setScalar(3.4 * scale);
    shd.position.y = 0.04;
    group.add(shd);

    // Persistent Stump (extended slightly below y=0 so sloped ground never shows gaps)
    const stumpVisual = new THREE.Group();
    const barkM = kind === 'birch_tree' ? this.birchBarkMat : this.barkMat;
    const stumpTrunk = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.28 * scale, 0.44 * scale, 0.64 * scale, 9)),
      barkM,
    );
    stumpTrunk.position.y = 0.14 * scale;
    stumpTrunk.castShadow = true;
    stumpTrunk.receiveShadow = true;
    stumpVisual.add(stumpTrunk);

    const stumpTop = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.26 * scale, 0.27 * scale, 0.04 * scale, 9)),
      this.stumpCapMat,
    );
    stumpTop.position.y = 0.45 * scale;
    stumpVisual.add(stumpTop);
    group.add(stumpVisual);

    // Growing Sapling visual (shown when planted or regenerating)
    const saplingVisual = new THREE.Group();
    const sapStem = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.05, 0.08, 0.9, 6)),
      barkM,
    );
    sapStem.position.y = 0.42;
    sapStem.castShadow = true;
    saplingVisual.add(sapStem);

    const sapLeafMat =
      kind === 'pine_tree'
        ? this.pineFoliageMat
        : kind === 'birch_tree'
          ? this.birchFoliageMats[0]
          : this.oakFoliageMats[1];
    const sapCrown = new THREE.Mesh(this.track(new THREE.IcosahedronGeometry(0.42, 1)), sapLeafMat);
    sapCrown.position.y = 0.92;
    sapCrown.castShadow = true;
    saplingVisual.add(sapCrown);
    saplingVisual.visible = startAsSapling;
    group.add(saplingVisual);

    // Full Tree activeVisual (pivots at stump top so it can lean & fall cleanly!)
    const activeVisual = new THREE.Group();
    activeVisual.position.y = 0.28 * scale;
    const hitMeshes: THREE.Mesh[] = [];

    if (kind === 'oak_tree' || kind === 'birch_tree') {
      const trunkH = (kind === 'birch_tree' ? 3.5 : 2.9) * scale;
      const trunk = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.18 * scale, 0.31 * scale, trunkH, 9)),
        barkM,
      );
      trunk.position.y = trunkH * 0.5;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      activeVisual.add(trunk);
      hitMeshes.push(trunk);

      // 2 secondary branches
      for (const side of [-1, 1]) {
        const branch = new THREE.Mesh(
          this.track(new THREE.CylinderGeometry(0.07 * scale, 0.13 * scale, 1.2 * scale, 6)),
          barkM,
        );
        branch.position.set(side * 0.42 * scale, trunkH * 0.72, side * 0.15 * scale);
        branch.rotation.z = -side * 0.65;
        branch.castShadow = true;
        activeVisual.add(branch);
      }

      // Multi-cluster sculpted foliage domes (5 overlapping irregular clusters)
      const mats = kind === 'birch_tree' ? this.birchFoliageMats : this.oakFoliageMats;
      const clusterSpecs: Array<[number, number, number, number]> = [
        [0, trunkH + 0.55 * scale, 0, 1.38 * scale],
        [-0.85 * scale, trunkH + 0.12 * scale, 0.32 * scale, 0.96 * scale],
        [0.88 * scale, trunkH + 0.18 * scale, -0.25 * scale, 1.02 * scale],
        [0.12 * scale, trunkH + 0.2 * scale, 0.82 * scale, 0.92 * scale],
        [-0.2 * scale, trunkH + 0.35 * scale, -0.78 * scale, 0.9 * scale],
      ];
      clusterSpecs.forEach(([cx, cy, cz, cr], idx) => {
        const foliage = new THREE.Mesh(
          this.track(new THREE.IcosahedronGeometry(cr, 1)),
          mats[idx % mats.length],
        );
        foliage.position.set(cx, cy, cz);
        foliage.scale.set(1.08, 0.85, 1.04);
        foliage.rotation.set(idx * 0.7, idx * 1.1, 0);
        foliage.castShadow = true;
        foliage.receiveShadow = true;
        activeVisual.add(foliage);
        hitMeshes.push(foliage);
      });
    } else {
      // Pine Tree: tall tapered trunk + 4 tiered serrated conifer cones
      const trunkH = 3.9 * scale;
      const trunk = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.12 * scale, 0.3 * scale, trunkH, 8)),
        barkM,
      );
      trunk.position.y = trunkH * 0.5;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      activeVisual.add(trunk);
      hitMeshes.push(trunk);

      const tierCount = 4;
      for (let t = 0; t < tierCount; t++) {
        const r = (1.65 - t * 0.32) * scale;
        const h = (1.55 - t * 0.16) * scale;
        const cone = new THREE.Mesh(
          this.track(new THREE.ConeGeometry(r, h, 8)),
          this.pineFoliageTierMats[t],
        );
        cone.position.y = (1.45 + t * 0.92) * scale;
        cone.rotation.y = t * 0.45;
        cone.castShadow = true;
        cone.receiveShadow = true;
        activeVisual.add(cone);
        hitMeshes.push(cone);
      }
    }

    const outlineColor = kind === 'birch_tree' ? 0xfff0a0 : 0xffe484;
    const { outlineGroup, outlineMaterial, groundHalo } = this.buildNodeOutlineRig(
      group,
      activeVisual,
      hitMeshes,
      outlineColor,
      0.065 * scale,
      1.25 * scale,
    );

    activeVisual.visible = !startAsSapling;
    activeVisual.rotation.y = Math.random() * Math.PI * 2;
    group.add(activeVisual);
    group.userData = { nodeId: id };
    hitMeshes.forEach((m) => {
      m.userData = { nodeId: id };
    });

    const labelMap = {
      oak_tree: '참나무',
      pine_tree: '고산 소나무',
      birch_tree: '황금 자작나무',
    };

    return {
      id,
      kind,
      resourceYield: 'wood',
      yieldAmount: kind === 'birch_tree' ? 3 : kind === 'pine_tree' ? 2 : 2,
      label: labelMap[kind],
      actionLabel: '벌목하기',
      tier,
      x,
      y,
      z,
      radius: 0.58 * scale,
      interactRadius: 3.1,
      hp: startAsSapling ? 0 : 3,
      maxHp: 3,
      isDepleted: startAsSapling,
      regrowTimer: startAsSapling ? 16 : 0,
      regrowDuration: startAsSapling ? 16 : 26,
      isSapling: startAsSapling,
      group,
      activeVisual,
      stumpVisual,
      saplingVisual,
      shakeTimer: 0,
      hitFlashTimer: 0,
      fallProgress: 0,
      fallDirAngle: Math.random() * Math.PI * 2,
      hitMeshes,
      outlineGroup,
      outlineMaterial,
      groundHalo,
      outlineStrength: 0,
    };
  }

  public createRockNode(
    id: string,
    kind: 'granite_rock' | 'iron_vein' | 'crystal_cluster',
    x: number,
    z: number,
    tier: number,
    scale = 1.0,
  ): WorldResourceNode {
    const y = getTerrainHeight(x, z);
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const shd = new THREE.Mesh(this.shadowPlaneGeo, this.contactShadowMat);
    shd.scale.setScalar(2.8 * scale);
    shd.position.y = 0.04;
    group.add(shd);

    // Depleted rubble bed
    const stumpVisual = new THREE.Group();
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + 0.4;
      const pebble = new THREE.Mesh(
        this.track(new THREE.DodecahedronGeometry(0.24 * scale, 0)),
        this.rockMat,
      );
      pebble.position.set(Math.cos(a) * 0.42 * scale, 0.1 * scale, Math.sin(a) * 0.42 * scale);
      pebble.scale.set(1.2, 0.55, 1.0);
      stumpVisual.add(pebble);
    }
    group.add(stumpVisual);

    // Active rock cluster (5-8 composite facets, seated flush into sloped terrain)
    const activeVisual = new THREE.Group();
    const hitMeshes: THREE.Mesh[] = [];

    const mainMat =
      kind === 'iron_vein'
        ? this.ironRockMat
        : kind === 'crystal_cluster'
          ? this.crystalRockMat
          : this.rockMat;

    // Main central boulder
    const mainBoulder = new THREE.Mesh(
      this.track(new THREE.DodecahedronGeometry(0.88 * scale, 0)),
      mainMat,
    );
    mainBoulder.scale.set(1.2, 0.85, 1.05);
    mainBoulder.position.y = 0.4 * scale;
    mainBoulder.rotation.set(0.3, Math.random() * 3, 0.15);
    mainBoulder.castShadow = true;
    mainBoulder.receiveShadow = true;
    activeVisual.add(mainBoulder);
    hitMeshes.push(mainBoulder);

    // Flanking stone slabs
    const flankOffsets: Array<[number, number, number, number]> = [
      [0.65 * scale, 0.26 * scale, 0.25 * scale, 0.56 * scale],
      [-0.58 * scale, 0.22 * scale, -0.35 * scale, 0.52 * scale],
      [-0.2 * scale, 0.2 * scale, 0.62 * scale, 0.46 * scale],
    ];
    flankOffsets.forEach(([fx, fy, fz, fr], idx) => {
      const slab = new THREE.Mesh(this.track(new THREE.DodecahedronGeometry(fr, 0)), mainMat);
      slab.position.set(fx, fy, fz);
      slab.rotation.set(idx, idx * 1.4, 0.2);
      slab.scale.set(1.1, 0.78, 1.0);
      slab.castShadow = true;
      slab.receiveShadow = true;
      activeVisual.add(slab);
      hitMeshes.push(slab);
    });

    if (kind === 'granite_rock') {
      // Moss cap accent
      const moss = new THREE.Mesh(
        this.track(new THREE.DodecahedronGeometry(0.55 * scale, 1)),
        this.mossMat,
      );
      moss.scale.set(1.25, 0.35, 1.15);
      moss.position.set(-0.08 * scale, 0.86 * scale, 0.06 * scale);
      activeVisual.add(moss);
    } else if (kind === 'iron_vein') {
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const ore = new THREE.Mesh(
          this.track(new THREE.OctahedronGeometry(0.24 * scale, 0)),
          this.ironMat,
        );
        ore.position.set(
          Math.cos(a) * 0.55 * scale,
          (0.45 + (k % 2) * 0.35) * scale,
          Math.sin(a) * 0.52 * scale,
        );
        ore.rotation.set(k * 0.5, a, 0.4);
        ore.castShadow = true;
        activeVisual.add(ore);
        hitMeshes.push(ore);
      }
    } else {
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const h = (0.85 + (k % 3) * 0.32) * scale;
        const spire = new THREE.Mesh(
          this.track(new THREE.ConeGeometry(0.18 * scale, h, 5)),
          this.crystalMat,
        );
        spire.position.set(
          Math.cos(a) * 0.36 * scale,
          0.65 * scale + h * 0.32,
          Math.sin(a) * 0.36 * scale,
        );
        spire.rotation.set((Math.random() - 0.5) * 0.45, a, (Math.random() - 0.5) * 0.45);
        spire.castShadow = true;
        activeVisual.add(spire);
        hitMeshes.push(spire);
      }
    }

    const rockOutlineColor =
      kind === 'crystal_cluster' ? 0x67e8f9 : kind === 'iron_vein' ? 0xbae6fd : 0xfff0b8;
    const { outlineGroup, outlineMaterial, groundHalo } = this.buildNodeOutlineRig(
      group,
      activeVisual,
      hitMeshes,
      rockOutlineColor,
      0.055 * scale,
      1.48 * scale,
    );

    group.add(activeVisual);
    group.userData = { nodeId: id };
    hitMeshes.forEach((m) => {
      m.userData = { nodeId: id };
    });

    const cfg = {
      granite_rock: { label: '화강암 바위', res: 'stone' as ResourceKind, amt: 2, hp: 3 },
      iron_vein: { label: '철광석 광맥', res: 'iron' as ResourceKind, amt: 2, hp: 4 },
      crystal_cluster: { label: '마력 수정 군락', res: 'crystal' as ResourceKind, amt: 2, hp: 4 },
    }[kind];

    return {
      id,
      kind,
      resourceYield: cfg.res,
      yieldAmount: cfg.amt,
      label: cfg.label,
      actionLabel: '채광하기',
      tier,
      x,
      y,
      z,
      radius: 1.05 * scale,
      interactRadius: 3.2,
      hp: cfg.hp,
      maxHp: cfg.hp,
      isDepleted: false,
      regrowTimer: 0,
      regrowDuration: 30,
      group,
      activeVisual,
      stumpVisual,
      shakeTimer: 0,
      hitFlashTimer: 0,
      fallProgress: 0,
      fallDirAngle: 0,
      hitMeshes,
      outlineGroup,
      outlineMaterial,
      groundHalo,
      outlineStrength: 0,
    };
  }

  public createFoodNode(
    id: string,
    kind:
      | 'apple_tree'
      | 'berry_bush'
      | 'mushroom_patch'
      | 'wild_beehive'
      | 'coconut_palm'
      | 'cactus_pear'
      | 'carrot_patch',
    x: number,
    z: number,
    tier: number,
    scale = 1.0,
  ): WorldResourceNode {
    const y = getTerrainHeight(x, z);
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const shd = new THREE.Mesh(this.shadowPlaneGeo, this.contactShadowMat);
    shd.scale.setScalar((kind === 'apple_tree' || kind === 'coconut_palm' ? 3.2 : 1.9) * scale);
    shd.position.y = 0.04;
    group.add(shd);

    const stumpVisual = new THREE.Group();
    const activeVisual = new THREE.Group();
    const hitMeshes: THREE.Mesh[] = [];

    let foodYield: FoodId = 'apple';
    let yieldAmount = 2;
    let label = '사과 나무';
    let actionLabel = '채집하기';
    let radius = 0.65 * scale;
    let interactRadius = 3.15;
    let maxHp = 2;
    let regrowDuration = 38;
    let outlineColor = 0xfde047;
    let haloRadius = 1.2 * scale;

    if (kind === 'apple_tree') {
      foodYield = 'apple';
      yieldAmount = 2;
      label = '사과 나무';
      actionLabel = '사과 따기';
      radius = 0.56 * scale;
      maxHp = 2;
      regrowDuration = 40;
      outlineColor = 0xff7b7b;
      haloRadius = 1.3 * scale;

      const stumpTrunk = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.24 * scale, 0.38 * scale, 0.6 * scale, 8)),
        this.barkMat,
      );
      stumpTrunk.position.y = 0.14 * scale;
      stumpVisual.add(stumpTrunk);

      const trunkH = 2.6 * scale;
      const trunk = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.18 * scale, 0.3 * scale, trunkH, 8)),
        this.barkMat,
      );
      trunk.position.y = trunkH * 0.5 - 0.12 * scale;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      activeVisual.add(trunk);
      hitMeshes.push(trunk);

      const crownOffsets: Array<[number, number, number, number]> = [
        [0, trunkH + 0.45 * scale, 0, 1.35 * scale],
        [-0.75 * scale, trunkH + 0.04 * scale, 0.35 * scale, 0.92 * scale],
        [0.78 * scale, trunkH + 0.08 * scale, -0.25 * scale, 0.96 * scale],
        [0.1 * scale, trunkH + 0.14 * scale, 0.72 * scale, 0.88 * scale],
      ];
      for (const [cx, cy, cz, cr] of crownOffsets) {
        const dome = new THREE.Mesh(this.track(new THREE.IcosahedronGeometry(cr, 1)), this.appleLeafMat);
        dome.position.set(cx, cy, cz);
        dome.scale.set(1.06, 0.84, 1.04);
        dome.castShadow = true;
        dome.receiveShadow = true;
        activeVisual.add(dome);
        hitMeshes.push(dome);
      }

      const appleGeo = this.track(new THREE.SphereGeometry(0.17 * scale, 8, 7));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.25;
        const r = (0.92 + (i % 2) * 0.28) * scale;
        const apple = new THREE.Mesh(appleGeo, this.appleMat);
        apple.position.set(
          Math.cos(a) * r,
          trunkH + (-0.05 + (i % 3) * 0.32) * scale,
          Math.sin(a) * r,
        );
        apple.castShadow = true;
        activeVisual.add(apple);
        hitMeshes.push(apple);
      }
    } else if (kind === 'berry_bush') {
      foodYield = 'berry';
      yieldAmount = 3;
      label = '베리 덤불';
      actionLabel = '베리 따기';
      radius = 0.58 * scale;
      maxHp = 1;
      regrowDuration = 30;
      outlineColor = 0xf472b6;
      haloRadius = 1.05 * scale;

      const bareBush = new THREE.Mesh(
        this.track(new THREE.IcosahedronGeometry(0.56 * scale, 1)),
        this.berryBareMat,
      );
      bareBush.scale.set(1.15, 0.65, 1.15);
      bareBush.position.y = 0.26 * scale;
      stumpVisual.add(bareBush);

      const puffs: Array<[number, number, number, number]> = [
        [0, 0.45 * scale, 0, 0.68 * scale],
        [0.48 * scale, 0.3 * scale, 0.22 * scale, 0.48 * scale],
        [-0.45 * scale, 0.32 * scale, -0.2 * scale, 0.5 * scale],
        [0.05 * scale, 0.28 * scale, -0.44 * scale, 0.45 * scale],
      ];
      for (const [px, py, pz, pr] of puffs) {
        const puff = new THREE.Mesh(this.track(new THREE.IcosahedronGeometry(pr, 1)), this.berryBushMat);
        puff.position.set(px, py, pz);
        puff.scale.set(1.08, 0.85, 1.08);
        puff.castShadow = true;
        puff.receiveShadow = true;
        activeVisual.add(puff);
        hitMeshes.push(puff);
      }

      const berryGeo = this.track(new THREE.SphereGeometry(0.1 * scale, 7, 6));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rad = (0.48 + (i % 3) * 0.16) * scale;
        const berry = new THREE.Mesh(berryGeo, this.berryMat);
        berry.position.set(
          Math.cos(a) * rad,
          (0.36 + (i % 3) * 0.22) * scale,
          Math.sin(a) * rad,
        );
        activeVisual.add(berry);
        hitMeshes.push(berry);
      }
    } else if (kind === 'mushroom_patch') {
      foodYield = 'mushroom';
      yieldAmount = 2;
      label = '숲 버섯 군락';
      actionLabel = '버섯 채집';
      radius = 0.45 * scale;
      maxHp = 1;
      regrowDuration = 34;
      outlineColor = 0xf59e0b;
      haloRadius = 0.95 * scale;

      const mossPad = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.68 * scale, 0.8 * scale, 0.24 * scale, 9)),
        this.mossMat,
      );
      mossPad.position.y = 0.02 * scale;
      stumpVisual.add(mossPad);

      const specs: Array<[number, number, number, number]> = [
        [0, 0, 0.56, 0.44],
        [0.42, 0.24, 0.38, 0.32],
        [-0.38, 0.2, 0.42, 0.34],
        [0.14, -0.4, 0.34, 0.28],
        [-0.25, -0.32, 0.3, 0.25],
      ];
      for (const [mx, mz, h, capR] of specs) {
        const stem = new THREE.Mesh(
          this.track(new THREE.CylinderGeometry(capR * 0.3 * scale, capR * 0.4 * scale, h * scale, 7)),
          this.mushStemMat,
        );
        stem.position.set(mx * scale, h * 0.44 * scale, mz * scale);
        stem.castShadow = true;
        activeVisual.add(stem);
        hitMeshes.push(stem);

        const cap = new THREE.Mesh(
          this.track(new THREE.SphereGeometry(capR * scale, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.58)),
          this.mushCapMat,
        );
        cap.position.set(mx * scale, h * 0.84 * scale, mz * scale);
        cap.castShadow = true;
        activeVisual.add(cap);
        hitMeshes.push(cap);

        const spot = new THREE.Mesh(this.track(new THREE.SphereGeometry(capR * 0.18 * scale, 5, 5)), this.mushSpotMat);
        spot.position.set((mx + capR * 0.2) * scale, (h * 0.84 + capR * 0.52) * scale, mz * scale);
        activeVisual.add(spot);
      }
    } else if (kind === 'wild_beehive') {
      foodYield = 'honey';
      yieldAmount = 2;
      label = '야생 벌집';
      actionLabel = '꿀 채취';
      radius = 0.55 * scale;
      maxHp = 2;
      regrowDuration = 48;
      outlineColor = 0xfacc15;
      haloRadius = 1.05 * scale;

      const post = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.18 * scale, 0.26 * scale, 1.6 * scale, 8)),
        this.barkMat,
      );
      post.position.y = 0.65 * scale;
      post.castShadow = true;
      stumpVisual.add(post);

      const arm = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.08 * scale, 0.12 * scale, 0.85 * scale, 6)),
        this.barkMat,
      );
      arm.position.set(0.32 * scale, 1.38 * scale, 0);
      arm.rotation.z = -Math.PI * 0.36;
      stumpVisual.add(arm);

      const bandRadii = [0.22, 0.34, 0.38, 0.3, 0.18];
      bandRadii.forEach((br, idx) => {
        const ring = new THREE.Mesh(
          this.track(new THREE.CylinderGeometry(br * scale, (br * 1.04) * scale, 0.16 * scale, 9)),
          this.hiveMat,
        );
        ring.position.set(0.55 * scale, (1.28 - idx * 0.14) * scale, 0);
        ring.castShadow = true;
        activeVisual.add(ring);
        hitMeshes.push(ring);
      });

      const hole = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.1 * scale, 6, 6)),
        this.metalDarkMat,
      );
      hole.position.set(0.55 * scale, 0.96 * scale, 0.34 * scale);
      activeVisual.add(hole);
    } else if (kind === 'coconut_palm') {
      foodYield = 'coconut';
      yieldAmount = 2;
      label = '해변 야자수';
      actionLabel = '코코넛 따기';
      radius = 0.56 * scale;
      maxHp = 2;
      regrowDuration = 46;
      outlineColor = 0xa3e635;
      haloRadius = 1.25 * scale;

      const palmBase = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.22 * scale, 0.36 * scale, 0.64 * scale, 8)),
        this.barkMat,
      );
      palmBase.position.y = 0.14 * scale;
      stumpVisual.add(palmBase);

      let topX = 0;
      let topY = -0.1 * scale;
      for (let s = 0; s < 5; s++) {
        const segH = 0.72 * scale;
        const seg = new THREE.Mesh(
          this.track(new THREE.CylinderGeometry((0.23 - s * 0.022) * scale, (0.27 - s * 0.022) * scale, segH, 7)),
          this.palmBarkMat,
        );
        const lean = s * 0.075;
        topX += Math.sin(lean) * segH * 0.72;
        topY += Math.cos(lean) * segH * 0.92;
        seg.position.set(topX, topY - segH * 0.35, 0);
        seg.rotation.z = -lean;
        seg.castShadow = true;
        activeVisual.add(seg);
        hitMeshes.push(seg);
      }

      for (let f = 0; f < 6; f++) {
        const a = (f / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(
          this.track(new THREE.ConeGeometry(0.42 * scale, 2.1 * scale, 4)),
          this.palmFrondMat,
        );
        frond.scale.set(1, 1, 0.24);
        frond.position.set(
          topX + Math.cos(a) * 0.95 * scale,
          topY + 0.15 * scale,
          Math.sin(a) * 0.95 * scale,
        );
        frond.rotation.order = 'YXZ';
        frond.rotation.y = -a + Math.PI * 0.5;
        frond.rotation.x = 1.18;
        frond.castShadow = true;
        activeVisual.add(frond);
        hitMeshes.push(frond);
      }

      const cocoGeo = this.track(new THREE.SphereGeometry(0.22 * scale, 8, 7));
      for (let c = 0; c < 3; c++) {
        const a = (c / 3) * Math.PI * 2;
        const coco = new THREE.Mesh(cocoGeo, this.cocoMat);
        coco.position.set(
          topX + Math.cos(a) * 0.28 * scale,
          topY - 0.16 * scale,
          Math.sin(a) * 0.28 * scale,
        );
        coco.castShadow = true;
        activeVisual.add(coco);
        hitMeshes.push(coco);
      }
    } else if (kind === 'cactus_pear') {
      foodYield = 'cactus_fruit';
      yieldAmount = 2;
      label = '사막 선인장';
      actionLabel = '열매 채집';
      radius = 0.55 * scale;
      maxHp = 2;
      regrowDuration = 42;
      outlineColor = 0xf43f5e;
      haloRadius = 1.05 * scale;

      const baseCactus = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.28 * scale, 0.36 * scale, 0.68 * scale, 8)),
        this.cactusMat,
      );
      baseCactus.position.y = 0.16 * scale;
      stumpVisual.add(baseCactus);

      const mainStem = new THREE.Mesh(
        this.track(new THREE.CapsuleGeometry(0.32 * scale, 1.6 * scale, 5, 8)),
        this.cactusMat,
      );
      mainStem.position.y = 0.94 * scale;
      mainStem.castShadow = true;
      activeVisual.add(mainStem);
      hitMeshes.push(mainStem);

      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(
          this.track(new THREE.CapsuleGeometry(0.21 * scale, 0.75 * scale, 4, 7)),
          this.cactusMat,
        );
        arm.position.set(side * 0.52 * scale, (1.0 + side * 0.16) * scale, 0);
        arm.rotation.z = -side * 0.25;
        arm.castShadow = true;
        activeVisual.add(arm);
        hitMeshes.push(arm);
      }

      const pearCoords: Array<[number, number, number]> = [
        [0, 2.06 * scale, 0],
        [-0.58 * scale, 1.41 * scale, 0],
        [0.58 * scale, 1.73 * scale, 0],
      ];
      for (const [px, py, pz] of pearCoords) {
        const pear = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.17 * scale, 8, 7)), this.pearMat);
        pear.scale.set(0.85, 1.22, 0.85);
        pear.position.set(px, py, pz);
        activeVisual.add(pear);
        hitMeshes.push(pear);
      }
    } else {
      // carrot_patch
      foodYield = 'carrot';
      yieldAmount = 3;
      label = '야생 당근 밭';
      actionLabel = '당근 수확';
      radius = 0.52 * scale;
      maxHp = 1;
      regrowDuration = 32;
      outlineColor = 0xfb923c;
      haloRadius = 1.05 * scale;

      const mound = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.75 * scale, 0.94 * scale, 0.34 * scale, 10)),
        this.soilMat,
      );
      mound.position.y = 0.03 * scale;
      mound.receiveShadow = true;
      stumpVisual.add(mound);

      const spots: Array<[number, number]> = [
        [0, 0],
        [0.36, 0.22],
        [-0.34, 0.24],
        [0.24, -0.34],
        [-0.28, -0.26],
      ];
      for (const [cx, cz] of spots) {
        const root = new THREE.Mesh(
          this.track(new THREE.ConeGeometry(0.11 * scale, 0.36 * scale, 6)),
          this.carrotMat,
        );
        root.rotation.x = Math.PI;
        root.position.set(cx * scale, 0.22 * scale, cz * scale);
        root.castShadow = true;
        activeVisual.add(root);
        hitMeshes.push(root);

        const top = new THREE.Mesh(
          this.track(new THREE.ConeGeometry(0.16 * scale, 0.42 * scale, 5)),
          this.carrotLeafMat,
        );
        top.position.set(cx * scale, 0.54 * scale, cz * scale);
        top.castShadow = true;
        activeVisual.add(top);
        hitMeshes.push(top);
      }
    }

    group.add(stumpVisual);

    const { outlineGroup, outlineMaterial, groundHalo } = this.buildNodeOutlineRig(
      group,
      activeVisual,
      hitMeshes,
      outlineColor,
      0.055 * scale,
      haloRadius,
    );

    activeVisual.rotation.y = Math.random() * Math.PI * 2;
    group.add(activeVisual);
    group.userData = { nodeId: id };
    hitMeshes.forEach((m) => {
      m.userData = { nodeId: id };
    });

    return {
      id,
      kind,
      foodYield,
      yieldAmount,
      label,
      actionLabel,
      tier,
      x,
      y,
      z,
      radius,
      interactRadius,
      hp: maxHp,
      maxHp,
      isDepleted: false,
      regrowTimer: 0,
      regrowDuration,
      group,
      activeVisual,
      stumpVisual,
      shakeTimer: 0,
      hitFlashTimer: 0,
      fallProgress: 0,
      fallDirAngle: Math.random() * Math.PI * 2,
      hitMeshes,
      outlineGroup,
      outlineMaterial,
      groundHalo,
      outlineStrength: 0,
    };
  }

  public createCampfireWorkbench(x: number, z: number): WorldLandmark {
    const y = getTerrainHeight(x, z);
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const cobbleMat = this.track(
      new THREE.MeshStandardMaterial({
        map: this.textures.housingStone,
        bumpMap: this.textures.housingStoneBump,
        bumpScale: 0.045,
        roughnessMap: this.textures.housingStoneRough,
        color: 0xb0b6bd,
        roughness: 0.88,
        metalness: 0.05,
      }),
    );
    const emberMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3b1e16,
        emissive: 0xd9480f,
        emissiveIntensity: 0.85,
        roughness: 0.9,
      }),
    );

    // Ash & glowing ember bed
    const emberBed = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.76, 0.82, 0.07, 12)), emberMat);
    emberBed.position.y = 0.035;
    emberBed.receiveShadow = true;
    group.add(emberBed);

    // Fitted 10-stone masonry hearth curb
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const stone = new THREE.Mesh(
        this.track(makeArchBoxGeo(0.5, 0.24, 0.3, 1.1)),
        cobbleMat,
      );
      stone.position.set(Math.cos(a) * 0.86, 0.12, Math.sin(a) * 0.86);
      stone.rotation.y = -a + Math.PI * 0.5;
      stone.castShadow = true;
      stone.receiveShadow = true;
      group.add(stone);
    }

    // Crossed charred firewood logs
    for (let i = 0; i < 4; i++) {
      const log = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.08, 0.095, 1.08, 8)), this.barkMat);
      log.rotation.z = Math.PI * 0.45;
      log.rotation.y = (i / 4) * Math.PI + 0.2;
      log.position.y = 0.13;
      log.castShadow = true;
      group.add(log);
    }

    // Wrought-iron cooking tripod + hanging cast-iron kettle
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const pole = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.025, 0.035, 1.78, 6)), this.metalDarkMat);
      pole.position.set(Math.cos(a) * 0.46, 0.78, Math.sin(a) * 0.46);
      pole.rotation.z = Math.cos(a) * 0.44;
      pole.rotation.x = -Math.sin(a) * 0.44;
      pole.castShadow = true;
      group.add(pole);
    }
    const chain = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.015, 0.015, 0.48, 5)), this.metalDarkMat);
    chain.position.set(0, 1.24, 0);
    group.add(chain);
    const kettle = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.24, 10, 8)), this.metalDarkMat);
    kettle.scale.set(1, 0.82, 1);
    kettle.position.set(0, 0.92, 0);
    kettle.castShadow = true;
    group.add(kettle);
    const kettleRim = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.17, 0.026, 6, 12)), this.ironMat);
    kettleRim.rotation.x = Math.PI * 0.5;
    kettleRim.position.set(0, 1.07, 0);
    group.add(kettleRim);

    // Glowing fire cluster (animated)
    const fireGroup = new THREE.Group();
    fireGroup.position.y = 0.3;
    const outerFlameMat = this.track(
      new THREE.MeshBasicMaterial({ color: 0xff7b24, transparent: true, opacity: 0.9 }),
    );
    const innerFlameMat = this.track(new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    const outerFlame = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.3, 0.78, 7)), outerFlameMat);
    outerFlame.position.y = 0.22;
    fireGroup.add(outerFlame);
    const innerFlame = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.17, 0.5, 6)), innerFlameMat);
    innerFlame.position.y = 0.14;
    fireGroup.add(innerFlame);
    group.add(fireGroup);

    const fireLight = new THREE.PointLight(0xff9b42, 3.2, 14, 1.6);
    fireLight.position.set(0, 1.35, 0);
    group.add(fireLight);

    return {
      id: 'landmark_workbench',
      kind: 'workbench',
      label: '정착지 모닥불',
      actionLabel: '제작 열기',
      x,
      y,
      z,
      radius: 1.15,
      interactRadius: 4.2,
      group,
      animatedPart: fireGroup,
      light: fireLight,
    };
  }

  public createFrontierMonolith(x: number, z: number): WorldLandmark {
    const y = getTerrainHeight(x, z);
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const goldTrimMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe8b948,
        emissive: 0x9e6a12,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.88,
      }),
    );

    // Carved 3-step octagonal plinth with chamfered collar & bronze corner studs
    const base1 = new THREE.Mesh(
      this.track(tileCylinderUVs(new THREE.CylinderGeometry(1.88, 2.15, 0.32, 8), 2.0, 0.32, 1.6)),
      this.runeStoneMat,
    );
    base1.position.y = 0.16;
    base1.castShadow = true;
    base1.receiveShadow = true;
    group.add(base1);

    const stepTrim = new THREE.Mesh(this.track(new THREE.TorusGeometry(1.56, 0.045, 6, 8)), goldTrimMat);
    stepTrim.rotation.x = Math.PI * 0.5;
    stepTrim.position.y = 0.34;
    group.add(stepTrim);

    const base2 = new THREE.Mesh(
      this.track(tileCylinderUVs(new THREE.CylinderGeometry(1.25, 1.48, 0.36, 8), 1.35, 0.36, 1.5)),
      this.runeStoneMat,
    );
    base2.position.y = 0.5;
    base2.castShadow = true;
    base2.receiveShadow = true;
    group.add(base2);

    // Carved split obelisk pillars with stone base plinths, bronze collars & pointed capstones
    for (const side of [-1, 1]) {
      const pillarGroup = new THREE.Group();
      pillarGroup.position.set(side * 0.58, 0.68, 0);
      pillarGroup.rotation.z = side * 0.06;

      const socle = new THREE.Mesh(this.track(makeArchBoxGeo(0.72, 0.32, 0.72, 1.4)), this.runeStoneMat);
      socle.position.y = 0.16;
      socle.castShadow = true;
      pillarGroup.add(socle);

      const shaft = new THREE.Mesh(
        this.track(tileCylinderUVs(new THREE.CylinderGeometry(0.24, 0.38, 2.85, 6), 0.34, 2.85, 1.4)),
        this.runeStoneMat,
      );
      shaft.position.y = 1.72;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      pillarGroup.add(shaft);

      const collar = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.3, 0.04, 6, 6)), goldTrimMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.y = 2.68;
      pillarGroup.add(collar);

      const capstone = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.28, 0.52, 6)), goldTrimMat);
      capstone.position.y = 3.4;
      capstone.castShadow = true;
      pillarGroup.add(capstone);

      group.add(pillarGroup);
    }

    // Flanking stone rune lanterns on plinth edges
    for (const side of [-1, 1]) {
      const brazierPost = new THREE.Mesh(this.track(makeArchBoxGeo(0.28, 0.82, 0.28, 1.2)), this.runeStoneMat);
      brazierPost.position.set(0, 0.72, side * 1.48);
      brazierPost.castShadow = true;
      group.add(brazierPost);
      const brazierGem = new THREE.Mesh(this.track(new THREE.OctahedronGeometry(0.16, 0)), this.crystalMat);
      brazierGem.position.set(0, 1.28, side * 1.48);
      group.add(brazierGem);
    }

    // Floating spinning cyan rune crystal & twin astrolabe rings in center
    const crystalPivot = new THREE.Group();
    crystalPivot.position.y = 2.75;
    const core = new THREE.Mesh(this.track(new THREE.OctahedronGeometry(0.48, 0)), this.crystalMat);
    core.scale.set(0.85, 1.6, 0.85);
    crystalPivot.add(core);

    const runeRing = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.82, 0.042, 8, 24)), goldTrimMat);
    runeRing.rotation.x = Math.PI * 0.35;
    crystalPivot.add(runeRing);

    const innerRing = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.64, 0.03, 6, 20)), this.crystalMat);
    innerRing.rotation.y = Math.PI * 0.42;
    innerRing.rotation.x = -Math.PI * 0.28;
    crystalPivot.add(innerRing);
    group.add(crystalPivot);

    const monoLight = new THREE.PointLight(0x4be3ff, 3.5, 16, 1.5);
    monoLight.position.set(0, 2.9, 0);
    group.add(monoLight);

    return {
      id: 'landmark_frontier',
      kind: 'frontier_stone',
      label: '고대 경계석',
      actionLabel: '월드 확장 의식',
      x,
      y,
      z,
      radius: 1.55,
      interactRadius: 4.8,
      group,
      animatedPart: crystalPivot,
      light: monoLight,
    };
  }

  public createSignpost(x: number, z: number): WorldLandmark {
    const y = getTerrainHeight(x, z);
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const cobbleMat = this.track(
      new THREE.MeshStandardMaterial({
        map: this.textures.housingStone,
        bumpMap: this.textures.housingStoneBump,
        bumpScale: 0.04,
        color: 0xb6bcc2,
        roughness: 0.88,
      }),
    );

    // Stone collar base
    const collar = new THREE.Mesh(
      this.track(tileCylinderUVs(new THREE.CylinderGeometry(0.28, 0.36, 0.24, 8), 0.32, 0.24, 1.0)),
      cobbleMat,
    );
    collar.position.y = 0.12;
    collar.castShadow = true;
    collar.receiveShadow = true;
    group.add(collar);

    const post = new THREE.Mesh(this.track(makeArchBoxGeo(0.2, 2.25, 0.2, 1.4)), this.barkMat);
    post.position.y = 1.15;
    post.castShadow = true;
    group.add(post);

    const postCap = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.18, 0.18, 4)), this.metalDarkMat);
    postCap.rotation.y = Math.PI * 0.25;
    postCap.position.y = 2.34;
    group.add(postCap);

    // Pointed directional signboards with iron bracket plates
    const addSignBoard = (by: number, ry: number, dir: number, len: number) => {
      const bg = new THREE.Group();
      bg.position.set(0, by, 0);
      bg.rotation.y = ry;
      const plank = new THREE.Mesh(this.track(makeArchBoxGeo(len, 0.32, 0.08, 1.1)), this.woodPlankMat);
      plank.position.set(dir * (len * 0.32), 0, 0.11);
      plank.castShadow = true;
      bg.add(plank);
      const arrowTip = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.16, 0.24, 4)), this.woodPlankMat);
      arrowTip.rotation.z = -dir * Math.PI * 0.5;
      arrowTip.rotation.x = Math.PI * 0.25;
      arrowTip.scale.set(1, 1, 0.36);
      arrowTip.position.set(dir * (len * 0.82 + 0.1), 0, 0.11);
      bg.add(arrowTip);
      const strap = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.12, 0.34, 0.1)), this.metalDarkMat);
      strap.position.set(0, 0, 0.11);
      bg.add(strap);
      group.add(bg);
    };

    addSignBoard(1.88, 0.24, 1, 1.12);
    addSignBoard(1.42, -0.38, -1, 0.96);

    return {
      id: 'landmark_signpost',
      kind: 'signpost',
      label: '개척자 이정표',
      actionLabel: '안내 읽기',
      x,
      y,
      z,
      radius: 0.4,
      interactRadius: 3.4,
      group,
    };
  }

  public createLanternPost(x: number, z: number): { group: THREE.Group; flame: THREE.Mesh; light: THREE.PointLight } {
    const y = getTerrainHeight(x, z);
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const cobbleMat = this.track(
      new THREE.MeshStandardMaterial({
        map: this.textures.housingStone,
        bumpMap: this.textures.housingStoneBump,
        bumpScale: 0.04,
        color: 0xaab1b9,
        roughness: 0.88,
      }),
    );

    // Carved stone base plinth + timber pole + diagonal brace
    const stoneBase = new THREE.Mesh(
      this.track(tileCylinderUVs(new THREE.CylinderGeometry(0.22, 0.28, 0.34, 8), 0.25, 0.34, 1.0)),
      cobbleMat,
    );
    stoneBase.position.y = 0.17;
    stoneBase.castShadow = true;
    stoneBase.receiveShadow = true;
    group.add(stoneBase);

    const pole = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.08, 0.11, 2.38, 8)), this.barkMat);
    pole.position.y = 1.28;
    pole.castShadow = true;
    group.add(pole);

    const poleCap = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.12, 0.15, 6)), this.metalDarkMat);
    poleCap.position.y = 2.52;
    group.add(poleCap);

    const arm = new THREE.Mesh(this.track(makeArchBoxGeo(0.68, 0.09, 0.09, 1.0)), this.woodPlankMat);
    arm.position.set(0.28, 2.36, 0);
    arm.castShadow = true;
    group.add(arm);

    const brace = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.46, 0.06, 0.06)), this.metalDarkMat);
    brace.position.set(0.2, 2.18, 0);
    brace.rotation.z = 0.68;
    group.add(brace);

    const flameMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xffe6a3,
        emissive: 0xffb84d,
        emissiveIntensity: 1.5,
        roughness: 0.25,
      }),
    );
    const lanternCage = createCagedLantern(this.metalDarkMat, flameMat, 1.1);
    lanternCage.position.set(0.54, 2.04, 0);
    group.add(lanternCage);
    // Keep returning a mesh reference for the flame/core flicker animation in engine
    const flame = lanternCage.children[2] as THREE.Mesh;

    const light = new THREE.PointLight(0xffb84d, 2.4, 12, 1.6);
    light.position.set(0.54, 2.02, 0);
    group.add(light);

    return { group, flame, light };
  }

  public createMeadowGrassInstanced(count: number, maxRadius: number): THREE.InstancedMesh {
    // Sculpted 3-blade grass tuft geometry merged cleanly into one BufferGeometry
    const tuftGeo = this.track(new THREE.ConeGeometry(0.08, 0.52, 4));
    tuftGeo.translate(0, 0.24, 0);

    const tuftMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, count);
    inst.receiveShadow = true;
    inst.castShadow = false;
    inst.frustumCulled = false;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let placed = 0;
    let attempts = 0;

    while (placed < count && attempts < count * 8) {
      attempts++;
      const r = 5.0 + Math.sqrt(Math.random()) * (maxRadius - 5.0);
      const theta = Math.random() * Math.PI * 2;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      // Only spawn meadow grass in lush Meadow / Wind Valley dry land (never desert dunes, volcano lava, coast sand, or underwater)
      const biome = getBiomeAt(x, z);
      if (biome !== 'meadow' && biome !== 'wind_valley') continue;
      if (isWaterAt(x, z) || getWaterDepthAt(x, z) > 0.02) continue;
      if (getTerrainSlope(x, z) > 0.45) continue;

      // Avoid village plaza & main dirt crossroads
      if (Math.hypot(x, z) < 10.5) continue;
      if (z < 2 && z > -240 && Math.abs(x - Math.sin(z * 0.032) * 5.2) < 3.6) continue;
      if (z > 2 && z < 210 && Math.abs(x - (-3.0 + Math.sin(z * 0.038) * 3.5)) < 3.4) continue;
      if (x < -2 && x > -240 && Math.abs(z - Math.sin(x * 0.032) * 5.0) < 3.4) continue;
      if (x > 2 && x < 86 && Math.abs(z - (-3.4 + Math.cos(x * 0.038) * 4.4)) < 3.4) continue;

      const y = getTerrainHeight(x, z);
      dummy.position.set(x, y - 0.04, z);
      dummy.rotation.set(
        (Math.random() - 0.5) * 0.22,
        Math.random() * Math.PI * 2,
        (Math.random() - 0.5) * 0.22,
      );
      const s = 0.72 + Math.random() * 0.72;
      dummy.scale.set(s * 1.1, s, s * 1.1);
      dummy.updateMatrix();
      inst.setMatrixAt(placed, dummy.matrix);

      // Subtle meadow greens & occasional wildflowers
      const roll = Math.random();
      if (roll > 0.94) {
        color.setHex(0xf4d35e); // dandelion yellow
      } else if (roll > 0.9) {
        color.setHex(0xedf2f4); // white daisy
      } else {
        color.setHSL(0.26 + (Math.random() - 0.5) * 0.05, 0.44, 0.34 + Math.random() * 0.14);
      }
      inst.setColorAt(placed, color);
      placed++;
    }

    inst.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    return inst;
  }

  public dispose(): void {
    this.barkMat.dispose();
    this.birchBarkMat.dispose();
    this.stumpCapMat.dispose();
    this.oakFoliageMats.forEach((m) => m.dispose());
    this.pineFoliageMat.dispose();
    this.pineFoliageTierMats.forEach((m) => m.dispose());
    this.birchFoliageMats.forEach((m) => m.dispose());
    this.rockMat.dispose();
    this.ironRockMat.dispose();
    this.crystalRockMat.dispose();
    this.mossMat.dispose();
    this.ironMat.dispose();
    this.crystalMat.dispose();
    this.woodPlankMat.dispose();
    this.metalDarkMat.dispose();
    this.runeStoneMat.dispose();
    this.contactShadowMat.dispose();
    this.shadowPlaneGeo.dispose();
    this.unitHaloGeo.dispose();
    this.appleLeafMat.dispose();
    this.appleMat.dispose();
    this.berryBareMat.dispose();
    this.berryBushMat.dispose();
    this.berryMat.dispose();
    this.mushStemMat.dispose();
    this.mushCapMat.dispose();
    this.mushSpotMat.dispose();
    this.hiveMat.dispose();
    this.palmBarkMat.dispose();
    this.palmFrondMat.dispose();
    this.cocoMat.dispose();
    this.cactusMat.dispose();
    this.pearMat.dispose();
    this.soilMat.dispose();
    this.carrotMat.dispose();
    this.carrotLeafMat.dispose();
    this.extraDisposables.forEach((d) => d.dispose());
  }
}

/**
 * Zero-GC pooled particle burst & shockwave ring system for chopping, mining, landing, and world expansion.
 */
export function createParticlePool(maxParticles = 140): ParticlePool {
  const group = new THREE.Group();
  const geo = new THREE.DodecahedronGeometry(0.085, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.7,
    metalness: 0.1,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, maxParticles);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  group.add(mesh);

  interface Particle {
    active: boolean;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    rot: number;
    life: number;
    maxLife: number;
    scale: number;
  }

  const particles: Particle[] = Array.from({ length: maxParticles }, () => ({
    active: false,
    x: 0,
    y: -999,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    rot: 0,
    life: 0,
    maxLife: 1,
    scale: 1,
  }));

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // Initialize hidden
  for (let i = 0; i < maxParticles; i++) {
    dummy.position.set(0, -999, 0);
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, tmpColor.setHex(0xffffff));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  // Reusable shockwave rings (up to 4)
  const ringGeo = new THREE.RingGeometry(0.85, 1.0, 48);
  ringGeo.rotateX(-Math.PI / 2);
  interface RingItem {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    life: number;
    maxLife: number;
    maxRadius: number;
  }
  const rings: RingItem[] = Array.from({ length: 4 }, () => {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0x62e5ff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(ringGeo, rMat);
    rMesh.visible = false;
    group.add(rMesh);
    return { mesh: rMesh, mat: rMat, active: false, life: 0, maxLife: 0.9, maxRadius: 4 };
  });

  let cursor = 0;

  const spawnBurst = (
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    speed = 4.2,
  ) => {
    tmpColor.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const p = particles[cursor];
      cursor = (cursor + 1) % maxParticles;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.35;
      p.y = y + (Math.random() - 0.5) * 0.25;
      p.z = z + (Math.random() - 0.5) * 0.35;
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.75);
      p.vx = Math.cos(angle) * spd;
      p.vy = speed * (0.55 + Math.random() * 0.7);
      p.vz = Math.sin(angle) * spd;
      p.rot = Math.random() * Math.PI;
      p.maxLife = 0.45 + Math.random() * 0.4;
      p.life = p.maxLife;
      p.scale = 0.65 + Math.random() * 0.85;
      mesh.setColorAt(cursor === 0 ? maxParticles - 1 : cursor - 1, tmpColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  const spawnRing = (x: number, y: number, z: number, colorHex: number, maxRadius: number) => {
    const ring = rings.find((r) => !r.active) || rings[0];
    ring.active = true;
    ring.life = 0;
    ring.maxLife = maxRadius > 8 ? 1.45 : 0.45;
    ring.maxRadius = maxRadius;
    ring.mat.color.setHex(colorHex);
    ring.mat.opacity = 0.75;
    ring.mesh.position.set(x, y + 0.08, z);
    ring.mesh.scale.setScalar(0.3);
    ring.mesh.visible = true;
  };

  const update = (dt: number) => {
    let dirty = false;
    for (let i = 0; i < maxParticles; i++) {
      const p = particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        dummy.position.set(0, -999, 0);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      p.vy -= 14.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += dt * 7.5;
      const t = p.life / p.maxLife;
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rot, p.rot * 0.6, 0);
      dummy.scale.setScalar(p.scale * t);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    if (dirty) {
      mesh.instanceMatrix.needsUpdate = true;
    }

    for (const r of rings) {
      if (!r.active) continue;
      r.life += dt;
      const t = r.life / r.maxLife;
      if (t >= 1) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const easeOut = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(0.4 + easeOut * r.maxRadius);
      r.mat.opacity = (1 - t) * 0.72;
    }
  };

  return {
    group,
    spawnBurst,
    spawnRing,
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      ringGeo.dispose();
      rings.forEach((r) => r.mat.dispose());
    },
  };
}

export interface StaticCircleCollider {
  shape: 'circle';
  x: number;
  z: number;
  radius: number;
  minY?: number;
  maxY?: number;
  disabled?: boolean;
}

export interface StaticBoxCollider {
  shape: 'box';
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotY: number;
  minY?: number;
  maxY?: number;
  disabled?: boolean;
}

export type StaticCollider = StaticCircleCollider | StaticBoxCollider;

export interface WalkableDeck {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotY: number;
  topY: number;
  /** Optional linear height delta from local -halfW to +halfW (i.e. +slopeX at +halfW, -slopeX at -halfW). */
  slopeX?: number;
  /** Optional cosine arch boost at center (lx = 0) tapering to 0 at ±halfW. */
  archHeight?: number;
}

export interface WorldDoorHandle {
  id: string;
  label: string;
  x: number;
  y?: number;
  z: number;
  pivot: THREE.Group;
  isOpen: boolean;
  targetAngle: number;
  closedCollider: StaticBoxCollider;
}

export interface LandmarkBuildResult {
  group: THREE.Group;
  colliders: StaticCollider[];
  decks?: WalkableDeck[];
  doors?: WorldDoorHandle[];
}

function localToWorldXZ(
  originX: number,
  originZ: number,
  rotY: number,
  lx: number,
  lz: number,
): [number, number] {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return [originX + lx * c + lz * s, originZ - lx * s + lz * c];
}

export interface OtherPlayerPlot {
  id: string;
  ownerName: string;
  label: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  rotationY: number;
  colliders: StaticCollider[];
  decks?: WalkableDeck[];
  doors?: WorldDoorHandle[];
  group: THREE.Group;
}

export interface ClaimedLandPlot {
  id: string;
  x: number;
  z: number;
  radius: number;
  group: THREE.Group;
}

/**
 * Builds a pre-existing neighbor/other-player cottage in the Starting Village perimeter
 * with solid oriented box collision so neither players nor monsters pass through it.
 */
export function createOtherPlayerHouse(
  id: string,
  ownerName: string,
  label: string,
  x: number,
  z: number,
  rotationY: number,
  roofHex = 0x9b4634,
  wallHex = 0xe8dcc4,
  textures?: ProceduralTexturePack,
): OtherPlayerPlot {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotationY;

  const pal = createArchMaterialPalette(textures);
  const stoneMat = pal.stone;
  const timberMat = pal.darkTimber;
  const floorWoodMat = pal.plank;
  const wallMat = pal.plaster.clone();
  wallMat.color.setHex(wallHex);
  const roofMat = pal.roofTile.clone();
  roofMat.color.setHex(roofHex);
  const rugMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.94 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.88 });
  const ironMat = pal.iron;
  const winMat = pal.warmGlow;
  const shutterMat = pal.plank.clone();
  shutterMat.color.multiplyScalar(0.75);

  // Textured ashlar stone foundation plinth + carved edge bevel + oak deck floor (top at y + 0.36)
  const base = new THREE.Mesh(makeArchBoxGeo(5.72, 0.34, 4.92, 1.5), stoneMat);
  base.position.y = 0.14;
  group.add(base);
  const plinthTrim = new THREE.Mesh(makeArchBoxGeo(5.84, 0.08, 5.04, 1.5), pal.slateStone);
  plinthTrim.position.y = 0.31;
  group.add(plinthTrim);
  const intFloor = new THREE.Mesh(makeArchBoxGeo(5.1, 0.08, 4.3, 1.4), floorWoodMat);
  intFloor.position.y = 0.32;
  group.add(intFloor);

  // Double carved stone entry steps in front of doorway
  const stepLower = new THREE.Mesh(makeArchBoxGeo(1.88, 0.14, 0.92, 1.4), stoneMat);
  stepLower.position.set(0, 0.07, 2.66);
  group.add(stepLower);
  const stepUpper = new THREE.Mesh(makeArchBoxGeo(1.66, 0.14, 0.52, 1.4), pal.slateStone);
  stepUpper.position.set(0, 0.21, 2.46);
  group.add(stepUpper);

  // Hollow textured perimeter walls (wall height 2.8m from y=0.35..3.15)
  const backWall = new THREE.Mesh(makeArchBoxGeo(5.1, 2.8, 0.24, 1.6), wallMat);
  backWall.position.set(0, 1.75, -2.05);
  group.add(backWall);

  for (const sx of [-2.44, 2.44] as const) {
    const sideWall = new THREE.Mesh(makeArchBoxGeo(0.24, 2.8, 4.3, 1.6), wallMat);
    sideWall.position.set(sx, 1.75, 0);
    group.add(sideWall);
    // Half-timber mid-rail & vertical bay studs on side facades
    const midRail = new THREE.Mesh(makeArchBoxGeo(0.28, 0.14, 4.36, 1.6), timberMat);
    midRail.position.set(sx, 1.55, 0);
    group.add(midRail);
    for (const sz of [-0.75, 0.75]) {
      const stud = new THREE.Mesh(makeArchBoxGeo(0.28, 2.8, 0.14, 1.6), timberMat);
      stud.position.set(sx, 1.75, sz);
      group.add(stud);
    }
  }
  // Front wall split around central 1.44m doorway (x in [-0.72, 0.72])
  for (const fx of [-1.58, 1.58] as const) {
    const frontSeg = new THREE.Mesh(makeArchBoxGeo(1.84, 2.8, 0.24, 1.6), wallMat);
    frontSeg.position.set(fx, 1.75, 2.05);
    group.add(frontSeg);
    const frontMid = new THREE.Mesh(makeArchBoxGeo(1.86, 0.12, 0.28, 1.6), timberMat);
    frontMid.position.set(fx, 1.38, 2.05);
    group.add(frontMid);
  }
  const doorHeader = new THREE.Mesh(makeArchBoxGeo(1.48, 0.62, 0.26, 1.6), wallMat);
  doorHeader.position.set(0, 2.84, 2.05);
  group.add(doorHeader);
  // Carved timber door architrave frame
  const doorLintel = new THREE.Mesh(makeArchBoxGeo(1.74, 0.16, 0.34, 1.5), timberMat);
  doorLintel.position.set(0, 2.52, 2.05);
  group.add(doorLintel);
  for (const dx of [-0.75, 0.75]) {
    const doorJamb = new THREE.Mesh(makeArchBoxGeo(0.14, 2.2, 0.32, 1.5), timberMat);
    doorJamb.position.set(dx, 1.45, 2.05);
    group.add(doorJamb);
  }

  // Corner timber posts, horizontal sill/plate beams & diagonal corner Tudor braces
  for (const sx of [-2.52, 2.52]) {
    for (const sz of [-2.12, 2.12]) {
      const post = new THREE.Mesh(makeArchBoxGeo(0.26, 2.88, 0.26, 1.6), timberMat);
      post.position.set(sx, 1.78, sz);
      group.add(post);
    }
  }
  for (const sz of [-2.12, 2.12]) {
    const beamZ = new THREE.Mesh(makeArchBoxGeo(5.36, 0.2, 0.26, 1.6), timberMat);
    beamZ.position.set(0, 3.22, sz);
    group.add(beamZ);
  }
  for (const sx of [-2.52, 2.52]) {
    const beamX = new THREE.Mesh(makeArchBoxGeo(0.24, 0.2, 4.46, 1.6), timberMat);
    beamX.position.set(sx, 3.22, 0);
    group.add(beamX);
  }

  // Gable infill triangles along left/right ends so roof attic is solidly enclosed
  for (const sx of [-2.44, 2.44]) {
    const gable = new THREE.Mesh(makeGableTriangleGeo(4.36, 1.58, 0.24, 1.6), wallMat);
    gable.rotation.y = Math.PI * 0.5;
    gable.position.set(sx, 3.24, 0);
    group.add(gable);
    // Diagonal bargeboard trim on gable peak
    for (const side of [-1, 1] as const) {
      const barge = new THREE.Mesh(makeArchBoxGeo(0.14, 0.18, 3.12, 1.4), timberMat);
      barge.position.set(sx * 1.04, 4.02, side * 1.15);
      barge.rotation.x = side * 0.56;
      group.add(barge);
    }
  }

  // Pitched shingle gable roof + exposed rafter tails + sculpted ridge beam & finials
  for (const side of [-1, 1] as const) {
    const slope = new THREE.Mesh(makeArchBoxGeo(6.04, 0.22, 3.15, 1.5), roofMat);
    slope.position.set(0, 4.02, side * 1.15);
    slope.rotation.x = side * 0.56;
    group.add(slope);
    // Exposed timber rafter tails under eaves
    for (let rx = -2.4; rx <= 2.45; rx += 1.2) {
      const rafter = new THREE.Mesh(makeArchBoxGeo(0.12, 0.14, 0.56, 1.2), timberMat);
      rafter.position.set(rx, 3.14, side * 2.4);
      rafter.rotation.x = side * 0.56;
      group.add(rafter);
    }
  }
  const ridge = new THREE.Mesh(makeArchBoxGeo(6.16, 0.26, 0.26, 1.4), timberMat);
  ridge.position.y = 4.82;
  group.add(ridge);
  for (const fx of [-2.95, 2.95]) {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 4), timberMat);
    finial.rotation.y = Math.PI * 0.25;
    finial.position.set(fx, 5.06, 0);
    group.add(finial);
  }

  // Multi-part Ashlar Stone Chimney with shoulder step, cap slab & dark iron flue
  const chimneyBase = new THREE.Mesh(makeArchBoxGeo(0.88, 1.8, 0.88, 1.3), stoneMat);
  chimneyBase.position.set(1.65, 3.85, -0.85);
  group.add(chimneyBase);
  const chimneyShaft = new THREE.Mesh(makeArchBoxGeo(0.7, 1.15, 0.7, 1.3), stoneMat);
  chimneyShaft.position.set(1.65, 5.15, -0.85);
  group.add(chimneyShaft);
  const chimneyCap = new THREE.Mesh(makeArchBoxGeo(0.88, 0.14, 0.88, 1.2), pal.slateStone);
  chimneyCap.position.set(1.65, 5.75, -0.85);
  group.add(chimneyCap);
  const chimneyFlue = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 8), ironMat);
  chimneyFlue.position.set(1.65, 5.95, -0.85);
  group.add(chimneyFlue);

  // Hinged interactive paneled oak door pivoted on left jamb (-0.66, 0.35, 2.05)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.66, 0.35, 2.05);
  const doorLeaf = createPaneledDoorLeaf(1.32, 2.12, floorWoodMat, timberMat, ironMat);
  doorLeaf.position.set(0.66, 1.06, 0);
  doorPivot.add(doorLeaf);
  group.add(doorPivot);

  // Covered gable porch canopy with timber knee-braces & wrought-iron hanging lantern
  const porchGroup = new THREE.Group();
  porchGroup.position.set(0, 2.98, 2.58);
  const porchSlope = new THREE.Mesh(makeArchBoxGeo(2.04, 0.14, 1.2, 1.4), roofMat);
  porchSlope.rotation.x = 0.24;
  porchGroup.add(porchSlope);
  const porchBeam = new THREE.Mesh(makeArchBoxGeo(1.94, 0.12, 0.14, 1.4), timberMat);
  porchBeam.position.set(0, -0.18, 0.45);
  porchGroup.add(porchBeam);
  for (const bx of [-0.78, 0.78]) {
    const brace = new THREE.Mesh(makeArchBoxGeo(0.1, 0.65, 0.1, 1.2), timberMat);
    brace.position.set(bx, -0.45, -0.05);
    brace.rotation.x = 0.65;
    porchGroup.add(brace);
  }
  const porchLantern = createCagedLantern(ironMat, winMat, 0.85);
  porchLantern.position.set(0.84, -0.45, 0.42);
  porchGroup.add(porchLantern);
  group.add(porchGroup);

  // Mullioned cottage windows with shutters & sills on front & side walls
  for (const wx of [-1.58, 1.58]) {
    const win = createMullionedWindow(0.86, 0.88, timberMat, winMat, stoneMat, shutterMat);
    win.position.set(wx, 1.92, 2.18);
    group.add(win);
  }
  for (const sx of [-2.56, 2.56]) {
    const sideWin = createMullionedWindow(0.92, 0.86, timberMat, winMat, stoneMat, shutterMat);
    sideWin.rotation.y = sx < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    sideWin.position.set(sx, 1.92, 0);
    group.add(sideWin);
  }

  // ---- Refined Cozy Interior Furnishings ----
  const rugBorder = new THREE.Mesh(makeArchBoxGeo(2.38, 0.025, 1.98, 1.4), clothMat);
  rugBorder.position.set(0, 0.365, 0.15);
  group.add(rugBorder);
  const rug = new THREE.Mesh(makeArchBoxGeo(2.12, 0.035, 1.72, 1.4), rugMat);
  rug.position.set(0, 0.375, 0.15);
  group.add(rug);

  const bedFrame = new THREE.Mesh(makeArchBoxGeo(1.58, 0.28, 0.98, 1.2), timberMat);
  bedFrame.position.set(-1.45, 0.49, -1.35);
  group.add(bedFrame);
  const headboard = new THREE.Mesh(makeArchBoxGeo(0.14, 0.68, 0.98, 1.2), timberMat);
  headboard.position.set(-2.18, 0.72, -1.35);
  group.add(headboard);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.84), clothMat);
  mattress.position.set(-1.42, 0.68, -1.35);
  group.add(mattress);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.88), rugMat);
  blanket.position.set(-1.14, 0.69, -1.35);
  group.add(blanket);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.58), clothMat);
  pillow.position.set(-1.95, 0.78, -1.35);
  group.add(pillow);

  const tableTop = new THREE.Mesh(makeArchBoxGeo(1.18, 0.1, 0.8, 1.2), floorWoodMat);
  tableTop.position.set(1.45, 1.02, -1.25);
  group.add(tableTop);
  for (const lx of [-0.46, 0.46]) {
    for (const lz of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(makeArchBoxGeo(0.08, 0.64, 0.08, 1.0), timberMat);
      leg.position.set(1.45 + lx, 0.68, -1.25 + lz);
      group.add(leg);
    }
  }
  const tableLantern = createCagedLantern(ironMat, winMat, 0.52);
  tableLantern.position.set(1.62, 1.18, -1.25);
  group.add(tableLantern);
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.08, 10), floorWoodMat);
  stool.position.set(1.38, 0.76, -0.58);
  group.add(stool);
  const stoolStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.4, 8), timberMat);
  stoolStem.position.set(1.38, 0.54, -0.58);
  group.add(stoolStem);

  // Hanging wrought-iron chandelier
  const intLamp = createCagedLantern(ironMat, winMat, 0.95);
  intLamp.position.set(0, 2.95, -0.2);
  group.add(intLamp);

  // Ceramic mug & open ledger book on table
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.11, 8), clothMat);
  mug.position.set(1.22, 1.12, -1.12);
  group.add(mug);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.22), rugMat);
  book.position.set(1.36, 1.09, -1.4);
  book.rotation.y = 0.22;
  group.add(book);

  // Cozy back-center stone fireplace hearth & glowing embers
  const hearthBase = new THREE.Mesh(makeArchBoxGeo(0.98, 0.12, 0.56, 1.2), pal.slateStone);
  hearthBase.position.set(0.06, 0.42, -1.72);
  group.add(hearthBase);
  const hearthBody = new THREE.Mesh(makeArchBoxGeo(0.84, 0.88, 0.36, 1.2), stoneMat);
  hearthBody.position.set(0.06, 0.88, -1.82);
  group.add(hearthBody);
  const hearthMantel = new THREE.Mesh(makeArchBoxGeo(0.96, 0.1, 0.44, 1.2), timberMat);
  hearthMantel.position.set(0.06, 1.36, -1.8);
  group.add(hearthMantel);
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff9b38, fog: false });
  const emberGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), emberMat);
  emberGlow.position.set(0.06, 0.62, -1.68);
  group.add(emberGlow);

  // Wooden bookshelf / cupboard against right wall (leaves doorway & center clear)
  const shelfFrame = new THREE.Mesh(makeArchBoxGeo(0.42, 1.48, 0.96, 1.2), timberMat);
  shelfFrame.position.set(2.08, 1.1, 0.58);
  group.add(shelfFrame);
  for (const sy of [0.85, 1.28]) {
    const shelfBoard = new THREE.Mesh(makeArchBoxGeo(0.46, 0.06, 0.92, 1.1), floorWoodMat);
    shelfBoard.position.set(2.04, sy, 0.58);
    group.add(shelfBoard);
  }
  const potDecor = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.18, 8), shutterMat);
  potDecor.position.set(2.04, 1.94, 0.45);
  group.add(potDecor);

  // Potted indoor herb by front-left corner
  const plantPot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.28, 8), shutterMat);
  plantPot.position.set(-1.95, 0.5, 1.56);
  group.add(plantPot);
  const plantLeafMat = new THREE.MeshStandardMaterial({ color: 0x3b8c47, roughness: 0.8 });
  const plantLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), plantLeafMat);
  plantLeaf.position.set(-1.95, 0.74, 1.56);
  group.add(plantLeaf);

  // Iron-banded storage chest by left wall
  const chest = new THREE.Mesh(makeArchBoxGeo(0.76, 0.48, 0.5, 1.1), floorWoodMat);
  chest.position.set(-1.82, 0.6, 0.55);
  group.add(chest);
  for (const bz of [-0.16, 0.16]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.5, 0.05), ironMat);
    band.position.set(-1.82, 0.6, 0.55 + bz);
    group.add(band);
  }

  // Subtle violet-gold neighbor plot corner stakes
  const stakeMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.88 });
  const flagMat = new THREE.MeshBasicMaterial({ color: 0xc084fc, fog: false });
  const halfW = 4.4;
  const halfD = 4.1;
  for (const sx of [-halfW, halfW]) {
    for (const sz of [-halfD, halfD]) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.9, 6), stakeMat);
      stake.position.set(sx, 0.45, sz);
      group.add(stake);
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), flagMat);
      cap.position.set(sx, 0.96, sz);
      group.add(cap);
    }
  }

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  // Hollow wall colliders + hinged door collider
  const colliders: StaticCollider[] = [];
  const addWallCol = (lx: number, lz: number, hw: number, hd: number): StaticBoxCollider => {
    const [wx, wz] = localToWorldXZ(x, z, rotationY, lx, lz);
    const box: StaticBoxCollider = { shape: 'box', x: wx, z: wz, halfW: hw, halfD: hd, rotY: rotationY };
    colliders.push(box);
    return box;
  };
  addWallCol(0, -2.1, 2.65, 0.24); // Back wall
  addWallCol(-2.48, 0, 0.24, 2.2); // Left wall
  addWallCol(2.48, 0, 0.24, 2.2);  // Right wall
  addWallCol(-1.62, 2.08, 0.96, 0.24); // Front-left wall
  addWallCol(1.62, 2.08, 0.96, 0.24);  // Front-right wall
  const doorCol = addWallCol(0, 2.08, 0.72, 0.2);

  const [doorWx, doorWz] = localToWorldXZ(x, z, rotationY, 0, 2.15);
  const doors: WorldDoorHandle[] = [
    {
      id: `${id}_door`,
      label: `${label} 문`,
      x: doorWx,
      z: doorWz,
      pivot: doorPivot,
      isOpen: false,
      targetAngle: 0,
      closedCollider: doorCol,
    },
  ];

  return {
    id,
    ownerName,
    label,
    x,
    z,
    halfW: 4.5,
    halfD: 4.2,
    rotationY,
    colliders,
    decks: [
      {
        x,
        z,
        halfW: 2.45,
        halfD: 2.05,
        rotY: rotationY,
        topY: y + 0.36,
      },
    ],
    doors,
    group,
  };
}

/**
 * Builds visual corner boundary stakes & subtle emerald perimeter outline for a player-claimed land plot.
 */
export function createLandPlotVisual(id: string, x: number, z: number, radius: number): ClaimedLandPlot {
  const group = new THREE.Group();
  const baseY = getTerrainHeight(x, z);
  group.position.set(x, baseY, z);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x6b4728, roughness: 0.88 });
  const orbMat = new THREE.MeshBasicMaterial({ color: 0x34d399, fog: false });
  const half = radius * 0.76;

  const corners: Array<[number, number]> = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];
  for (const [cx, cz] of corners) {
    const localY = getTerrainHeight(x + cx, z + cz) - baseY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 1.05, 7), postMat);
    post.position.set(cx, localY + 0.5, cz);
    post.castShadow = true;
    group.add(post);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), orbMat);
    gem.position.set(cx, localY + 1.12, cz);
    group.add(gem);
  }

  // Terrain-following boundary line loop
  const pts: THREE.Vector3[] = [];
  const segsPerEdge = 8;
  for (let e = 0; e < 4; e++) {
    const [x1, z1] = corners[e];
    const [x2, z2] = corners[(e + 1) % 4];
    for (let s = 0; s < segsPerEdge; s++) {
      const t = s / segsPerEdge;
      const px = THREE.MathUtils.lerp(x1, x2, t);
      const pz = THREE.MathUtils.lerp(z1, z2, t);
      const py = getTerrainHeight(x + px, z + pz) - baseY + 0.12;
      pts.push(new THREE.Vector3(px, py, pz));
    }
  }
  const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.65,
    fog: false,
  });
  const borderLoop = new THREE.LineLoop(lineGeo, lineMat);
  borderLoop.raycast = () => {};
  group.add(borderLoop);

  return { id, x, z, radius, group };
}

/**
 * Northern Mine Biome Landmark: Enterable Timber Mine Tunnel Hall with hinged gate door & simple interior
 * (mine carts, ore crates, workbench anvil, glowing crystals).
 */
export function createMineEntranceLandmark(
  x: number,
  z: number,
  rotY = 0,
  textures?: ProceduralTexturePack,
): LandmarkBuildResult {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const pal = createArchMaterialPalette(textures);
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures?.graniteRock ?? null,
    bumpMap: textures?.housingStoneBump ?? null,
    bumpScale: 0.06,
    color: 0x707982,
    roughness: 0.92,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const floorStoneMat = pal.slateStone;
  const timberMat = pal.darkTimber;
  const plankMat = pal.plank;
  const ironMat = pal.iron;
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.05,
    roughness: 0.18,
    metalness: 0.2,
  });
  const lanternMat = pal.warmGlow;

  // Outer sculpted granite cliff massif + buttress boulders
  const backRock = new THREE.Mesh(makeArchBoxGeo(6.4, 3.8, 0.85, 2.0), rockMat);
  backRock.position.set(0, 1.9, -4.8);
  group.add(backRock);
  for (const sx of [-2.95, 2.95] as const) {
    const sideRock = new THREE.Mesh(makeArchBoxGeo(0.92, 3.6, 5.4, 2.0), rockMat);
    sideRock.position.set(sx, 1.8, -2.2);
    group.add(sideRock);
    const buttress = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), rockMat);
    buttress.scale.set(0.85, 1.35, 1.2);
    buttress.position.set(sx * 1.15, 1.1, 0.1);
    group.add(buttress);
  }
  const caveRoof = new THREE.Mesh(makeArchBoxGeo(6.8, 1.0, 5.9, 2.0), rockMat);
  caveRoof.position.set(0, 3.7, -2.2);
  group.add(caveRoof);
  const topRidge = new THREE.Mesh(new THREE.DodecahedronGeometry(2.75, 1), rockMat);
  topRidge.scale.set(1.55, 0.68, 1.2);
  topRidge.position.set(0, 4.5, -2.5);
  group.add(topRidge);

  // Walkable textured stone flagstone floor slab inside tunnel
  const tunnelFloor = new THREE.Mesh(makeArchBoxGeo(5.3, 0.2, 5.4, 1.5), floorStoneMat);
  tunnelFloor.position.set(0, 0.08, -2.0);
  group.add(tunnelFloor);

  // Heavy mortised timber portal sets with diagonal knee braces & iron gusset plates
  for (const pz of [0.45, -1.6, -3.6]) {
    for (const sx of [-1.45, 1.45]) {
      const post = new THREE.Mesh(makeArchBoxGeo(0.32, 3.1, 0.32, 1.4), timberMat);
      post.position.set(sx, 1.55, pz);
      group.add(post);
      // Stone collar footing under each heavy timber post
      const footing = new THREE.Mesh(makeArchBoxGeo(0.46, 0.28, 0.46, 1.2), floorStoneMat);
      footing.position.set(sx, 0.18, pz);
      group.add(footing);
      // Diagonal knee brace
      const brace = new THREE.Mesh(makeArchBoxGeo(0.14, 0.72, 0.16, 1.2), timberMat);
      brace.position.set(sx - Math.sign(sx) * 0.34, 2.66, pz);
      brace.rotation.z = Math.sign(sx) * 0.72;
      group.add(brace);
      // Iron gusset plate at beam joint
      const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.38), ironMat);
      gusset.position.set(sx, 2.95, pz);
      group.add(gusset);
    }
    const lintel = new THREE.Mesh(makeArchBoxGeo(3.55, 0.32, 0.36, 1.4), timberMat);
    lintel.position.set(0, 3.04, pz);
    group.add(lintel);
  }
  // Overhead plank lagging linking timber sets
  for (const lx of [-0.95, 0, 0.95]) {
    const lagging = new THREE.Mesh(makeArchBoxGeo(0.42, 0.1, 4.4, 1.4), plankMat);
    lagging.position.set(lx, 3.22, -1.6);
    group.add(lagging);
  }

  // Hinged Wooden & Iron-strapped Mine Gate Door at portal entrance (z = 0.45)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.25, 0.16, 0.45);
  const gateFrame = createPaneledDoorLeaf(2.5, 2.25, plankMat, timberMat, ironMat);
  gateFrame.position.set(1.25, 1.12, 0);
  doorPivot.add(gateFrame);
  group.add(doorPivot);

  // Wrought-iron caged lanterns outside & inside
  for (const lz of [0.68, -1.6, -3.6]) {
    const lantern = createCagedLantern(ironMat, lanternMat, 0.95);
    lantern.position.set(lz === 0.68 ? 1.18 : 0, 2.64, lz);
    group.add(lantern);
  }

  // Rail track + sculpted wooden minecart heaped with glowing crystals!
  for (const rx of [-0.55, 0.55]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 7.6), ironMat);
    rail.position.set(rx, 0.19, -0.2);
    group.add(rail);
  }
  for (let i = 0; i < 9; i++) {
    const tie = new THREE.Mesh(makeArchBoxGeo(1.55, 0.06, 0.22, 1.2), timberMat);
    tie.position.set(0, 0.15, 3.5 - i * 0.92);
    group.add(tie);
  }
  // Detailed Minecart sitting on tracks inside tunnel (z = -2.2)
  const cartGroup = new THREE.Group();
  cartGroup.position.set(0, 0.24, -2.2);
  const cartBed = new THREE.Mesh(makeArchBoxGeo(0.95, 0.1, 1.35, 1.2), timberMat);
  cartBed.position.y = 0.22;
  cartGroup.add(cartBed);
  for (const sx of [-0.45, 0.45]) {
    const side = new THREE.Mesh(makeArchBoxGeo(0.08, 0.52, 1.38, 1.2), plankMat);
    side.position.set(sx, 0.48, 0);
    side.rotation.z = sx < 0 ? 0.14 : -0.14;
    cartGroup.add(side);
  }
  for (const sz of [-0.66, 0.66]) {
    const endWall = new THREE.Mesh(makeArchBoxGeo(0.96, 0.52, 0.08, 1.2), plankMat);
    endWall.position.set(0, 0.48, sz);
    cartGroup.add(endWall);
  }
  for (const wx of [-0.52, 0.52]) {
    for (const wz of [-0.45, 0.45]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 10), ironMat);
      wheel.rotation.z = Math.PI * 0.5;
      wheel.position.set(wx, 0.12, wz);
      cartGroup.add(wheel);
    }
  }
  for (let i = 0; i < 4; i++) {
    const chunk = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), crystalMat);
    chunk.position.set((i % 2 === 0 ? -0.18 : 0.18), 0.64, -0.3 + i * 0.2);
    chunk.rotation.set(i * 0.5, i * 0.8, 0.3);
    cartGroup.add(chunk);
  }
  group.add(cartGroup);

  const crate = new THREE.Mesh(makeArchBoxGeo(0.88, 0.66, 0.88, 1.1), plankMat);
  crate.position.set(-1.95, 0.48, -3.6);
  group.add(crate);
  const crateStrap = new THREE.Mesh(new THREE.BoxGeometry(0.91, 0.1, 0.91), ironMat);
  crateStrap.position.set(-1.95, 0.65, -3.6);
  group.add(crateStrap);

  const oreWorkbench = new THREE.Mesh(makeArchBoxGeo(1.36, 0.72, 0.68, 1.2), timberMat);
  oreWorkbench.position.set(1.85, 0.52, -3.4);
  group.add(oreWorkbench);
  // Ore nuggets, crystal specimen & leaning pickaxe at miner workbench
  const benchCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crystalMat);
  benchCrystal.position.set(1.55, 1.0, -3.42);
  group.add(benchCrystal);
  const benchAnvil = new THREE.Mesh(makeArchBoxGeo(0.38, 0.2, 0.22, 1.0), ironMat);
  benchAnvil.position.set(2.12, 0.98, -3.4);
  group.add(benchAnvil);
  const pickHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.92, 6), plankMat);
  pickHandle.position.set(1.24, 0.56, -3.12);
  pickHandle.rotation.z = 0.28;
  group.add(pickHandle);
  const pickHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), ironMat);
  pickHead.position.set(1.1, 0.96, -3.12);
  pickHead.rotation.z = 0.28;
  group.add(pickHead);
  const minerStool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 8), plankMat);
  minerStool.position.set(1.78, 0.38, -2.55);
  group.add(minerStool);

  // Wooden supply barrel beside crate
  const supplyBarrel = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(0.32, 0.34, 0.78, 10), 0.33, 0.78, 1.1),
    plankMat,
  );
  supplyBarrel.position.set(-2.0, 0.56, -2.72);
  group.add(supplyBarrel);
  const barrelBand = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.025, 6, 12), ironMat);
  barrelBand.rotation.x = Math.PI * 0.5;
  barrelBand.position.set(-2.0, 0.72, -2.72);
  group.add(barrelBand);

  // Wall lantern sconces on inner timber posts
  for (const sx of [-1.28, 1.28]) {
    const sconce = createCagedLantern(ironMat, lanternMat, 0.72);
    sconce.position.set(sx, 2.02, -1.6);
    group.add(sconce);
  }

  const intCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), crystalMat);
  intCrystal.position.set(-1.85, 0.62, -2.0);
  intCrystal.scale.set(0.85, 1.4, 0.85);
  group.add(intCrystal);
  const backCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crystalMat);
  backCrystal.position.set(0.2, 0.82, -4.15);
  backCrystal.scale.set(0.9, 1.5, 0.9);
  group.add(backCrystal);

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  const colliders: StaticCollider[] = [];
  const addMineCol = (lx: number, lz: number, hw: number, hd: number): StaticBoxCollider => {
    const [wx, wz] = localToWorldXZ(x, z, rotY, lx, lz);
    const box: StaticBoxCollider = { shape: 'box', x: wx, z: wz, halfW: hw, halfD: hd, rotY };
    colliders.push(box);
    return box;
  };
  addMineCol(0, -4.85, 3.2, 0.42);   // Back cliff wall
  addMineCol(-2.95, -2.2, 0.45, 2.8); // Left cliff wall
  addMineCol(2.95, -2.2, 0.45, 2.8);  // Right cliff wall
  const doorCol = addMineCol(0, 0.45, 1.32, 0.24);
  const [pLx, pLz] = localToWorldXZ(x, z, rotY, -1.45, 0.45);
  const [pRx, pRz] = localToWorldXZ(x, z, rotY, 1.45, 0.45);
  colliders.push({ shape: 'circle', x: pLx, z: pLz, radius: 0.34 });
  colliders.push({ shape: 'circle', x: pRx, z: pRz, radius: 0.34 });

  const [doorWx, doorWz] = localToWorldXZ(x, z, rotY, 0, 0.45);
  const [deckWx, deckWz] = localToWorldXZ(x, z, rotY, 0, -2.0);

  return {
    group,
    colliders,
    decks: [
      {
        x: deckWx,
        z: deckWz,
        halfW: 2.55,
        halfD: 2.65,
        rotY,
        topY: y + 0.18,
      },
    ],
    doors: [
      {
        id: 'mine_entrance_door',
        label: '북부 광산 갱도 문',
        x: doorWx,
        z: doorWz,
        pivot: doorPivot,
        isOpen: false,
        targetAngle: 0,
        closedCollider: doorCol,
      },
    ],
  };
}

/**
 * Eastern Ancient Ruins Landmark: Weathered stone archway + enterable Sanctuary Shrine Chamber with hinged stone gate & interior.
 */
export function createRuinsLandmark(
  x: number,
  z: number,
  rotY = 0,
  textures?: ProceduralTexturePack,
): LandmarkBuildResult {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const pal = createArchMaterialPalette(textures);
  const stoneMat = pal.stone;
  const mossStoneMat = pal.mossStone;
  const woodMat = pal.darkTimber;
  const goldMat = pal.gold;
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.2,
    roughness: 0.18,
    metalness: 0.2,
  });

  // Carved two-tier circular stone dais + rear sanctuary slab
  const daisOuter = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(4.0, 4.4, 0.26, 12), 4.2, 0.26, 1.8),
    mossStoneMat,
  );
  daisOuter.position.y = 0.13;
  group.add(daisOuter);
  const dais = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(3.65, 3.85, 0.24, 12), 3.7, 0.24, 1.8),
    stoneMat,
  );
  dais.position.y = 0.34;
  group.add(dais);
  const sanctuaryFloor = new THREE.Mesh(makeArchBoxGeo(5.6, 0.44, 4.6, 1.6), stoneMat);
  sanctuaryFloor.position.set(0, 0.21, -3.4);
  group.add(sanctuaryFloor);

  // Twin fluted classical columns with plinths, capitals, carved frieze & keystone architrave
  for (const sx of [-2.2, 2.2]) {
    const colBase = new THREE.Mesh(makeArchBoxGeo(1.06, 0.32, 1.06, 1.4), mossStoneMat);
    colBase.position.set(sx, 0.56, -0.8);
    group.add(colBase);
    const col = new THREE.Mesh(
      tileCylinderUVs(new THREE.CylinderGeometry(0.36, 0.43, 3.8, 12), 0.4, 3.8, 1.5),
      stoneMat,
    );
    col.position.set(sx, 2.6, -0.8);
    group.add(col);
    const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 6, 12), mossStoneMat);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.set(sx, 4.35, -0.8);
    group.add(neckRing);
    const cap = new THREE.Mesh(makeArchBoxGeo(1.12, 0.34, 1.12, 1.4), mossStoneMat);
    cap.position.set(sx, 4.6, -0.8);
    group.add(cap);
  }
  const archBeam = new THREE.Mesh(makeArchBoxGeo(5.7, 0.58, 0.98, 1.6), stoneMat);
  archBeam.position.set(0, 5.02, -0.8);
  group.add(archBeam);
  const archCornice = new THREE.Mesh(makeArchBoxGeo(6.05, 0.22, 1.18, 1.6), mossStoneMat);
  archCornice.position.set(0, 5.4, -0.8);
  group.add(archCornice);
  const keystone = new THREE.Mesh(makeArchBoxGeo(0.52, 0.72, 1.12, 1.2), goldMat);
  keystone.position.set(0, 5.05, -0.8);
  group.add(keystone);

  // Sanctuary Chamber hollow walls + corner pilasters + cornice roof
  const backWall = new THREE.Mesh(makeArchBoxGeo(5.6, 3.8, 0.46, 1.6), stoneMat);
  backWall.position.set(0, 2.2, -5.5);
  group.add(backWall);
  for (const sx of [-2.65, 2.65] as const) {
    const sideWall = new THREE.Mesh(makeArchBoxGeo(0.46, 3.8, 4.7, 1.6), stoneMat);
    sideWall.position.set(sx, 2.2, -3.2);
    group.add(sideWall);
    // Corner stone pilasters
    for (const pz of [-5.5, -0.95]) {
      const pilaster = new THREE.Mesh(makeArchBoxGeo(0.64, 3.9, 0.64, 1.5), mossStoneMat);
      pilaster.position.set(sx, 2.25, pz);
      group.add(pilaster);
    }
  }
  const sanctRoof = new THREE.Mesh(makeArchBoxGeo(5.95, 0.38, 5.0, 1.6), mossStoneMat);
  sanctRoof.position.set(0, 4.22, -3.2);
  group.add(sanctRoof);
  const roofCornice = new THREE.Mesh(makeArchBoxGeo(6.25, 0.2, 5.3, 1.6), stoneMat);
  roofCornice.position.set(0, 4.46, -3.2);
  group.add(roofCornice);

  // Front side jamb walls leaving central 2.2m opening at z = -0.9
  for (const fx of [-1.95, 1.95] as const) {
    const jamb = new THREE.Mesh(makeArchBoxGeo(1.4, 3.6, 0.42, 1.5), stoneMat);
    jamb.position.set(fx, 2.1, -0.95);
    group.add(jamb);
  }

  // Hinged Ancient Rune Gate Door at z = -0.95 with sculpted gold & rune medallion
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.15, 0.42, -0.95);
  const runeGate = createPaneledDoorLeaf(2.3, 2.65, mossStoneMat, stoneMat, goldMat);
  runeGate.position.set(1.15, 1.32, 0);
  doorPivot.add(runeGate);
  const gateSigilRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 6, 16), goldMat);
  gateSigilRing.position.set(1.15, 1.45, 0.08);
  doorPivot.add(gateSigilRing);
  const gateSigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), runeMat);
  gateSigil.position.set(1.15, 1.45, 0.08);
  doorPivot.add(gateSigil);
  group.add(doorPivot);

  // Inlaid glowing floor rune mosaic circle (+0.025 above sanctuaryFloor top 0.43)
  const floorMosaic = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.38, 24), runeMat);
  floorMosaic.rotation.x = -Math.PI * 0.5;
  floorMosaic.position.set(0, 0.455, -2.6);
  group.add(floorMosaic);
  const floorGoldTrim = new THREE.Mesh(new THREE.RingGeometry(1.42, 1.54, 24), goldMat);
  floorGoldTrim.rotation.x = -Math.PI * 0.5;
  floorGoldTrim.position.set(0, 0.455, -2.6);
  group.add(floorGoldTrim);

  // 4 Corner Sanctuary Rune Braziers
  for (const [bx, bz] of [
    [-2.05, -4.85],
    [2.05, -4.85],
    [-2.05, -1.6],
    [2.05, -1.6],
  ] as const) {
    const ped = new THREE.Mesh(makeArchBoxGeo(0.42, 0.84, 0.42, 1.2), mossStoneMat);
    ped.position.set(bx, 0.84, bz);
    group.add(ped);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.16, 0.14, 8), goldMat);
    bowl.position.set(bx, 1.31, bz);
    group.add(bowl);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), runeMat);
    flame.position.set(bx, 1.54, bz);
    group.add(flame);
  }

  // Ancient golden-trimmed relic chest beside altar
  const relicChest = new THREE.Mesh(makeArchBoxGeo(0.72, 0.44, 0.48, 1.1), woodMat);
  relicChest.position.set(-1.18, 0.65, -4.65);
  group.add(relicChest);
  const relicTrim = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.5), goldMat);
  relicTrim.position.set(-1.18, 0.78, -4.65);
  group.add(relicTrim);

  // Ornate stepped Sanctuary Relic Altar + glowing rune orb + stone benches
  const altarStep = new THREE.Mesh(makeArchBoxGeo(1.52, 0.22, 1.52, 1.4), mossStoneMat);
  altarStep.position.set(0, 0.52, -4.1);
  group.add(altarStep);
  const innerAltar = new THREE.Mesh(makeArchBoxGeo(1.12, 0.88, 1.12, 1.4), stoneMat);
  innerAltar.position.set(0, 0.98, -4.1);
  group.add(innerAltar);
  const altarGoldRim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.09, 1.2), goldMat);
  altarGoldRim.position.set(0, 1.44, -4.1);
  group.add(altarGoldRim);
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), runeMat);
  orb.position.set(0, 2.08, -4.1);
  group.add(orb);
  for (const bx of [-1.75, 1.75] as const) {
    const bench = new THREE.Mesh(makeArchBoxGeo(0.62, 0.14, 1.65, 1.3), woodMat);
    bench.position.set(bx, 0.78, -3.1);
    group.add(bench);
    for (const bz of [-0.55, 0.55]) {
      const leg = new THREE.Mesh(makeArchBoxGeo(0.48, 0.34, 0.22, 1.2), stoneMat);
      leg.position.set(bx, 0.58, -3.1 + bz);
      group.add(leg);
    }
  }

  // Broken outer pillar accent with fluted shaft & rubble chunks
  const brokenCol = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(0.36, 0.42, 1.75, 12), 0.4, 1.75, 1.4),
    mossStoneMat,
  );
  brokenCol.position.set(2.9, 1.0, 1.8);
  brokenCol.rotation.z = -0.14;
  group.add(brokenCol);

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  const colliders: StaticCollider[] = [];
  const addRuinsCol = (lx: number, lz: number, hw: number, hd: number): StaticBoxCollider => {
    const [wx, wz] = localToWorldXZ(x, z, rotY, lx, lz);
    const box: StaticBoxCollider = { shape: 'box', x: wx, z: wz, halfW: hw, halfD: hd, rotY };
    colliders.push(box);
    return box;
  };
  addRuinsCol(0, -5.5, 2.8, 0.35);
  addRuinsCol(-2.65, -3.2, 0.32, 2.4);
  addRuinsCol(2.65, -3.2, 0.32, 2.4);
  addRuinsCol(-1.95, -0.95, 0.72, 0.3);
  addRuinsCol(1.95, -0.95, 0.72, 0.3);
  const doorCol = addRuinsCol(0, -0.95, 1.18, 0.25);

  const [c1x, c1z] = localToWorldXZ(x, z, rotY, -2.2, -0.8);
  const [c2x, c2z] = localToWorldXZ(x, z, rotY, 2.2, -0.8);
  const [bkx, bkz] = localToWorldXZ(x, z, rotY, 2.9, 1.8);
  const [alx, alz] = localToWorldXZ(x, z, rotY, 0, -4.1);
  colliders.push(
    { shape: 'circle', x: c1x, z: c1z, radius: 0.56 },
    { shape: 'circle', x: c2x, z: c2z, radius: 0.56 },
    { shape: 'circle', x: bkx, z: bkz, radius: 0.5 },
    { shape: 'box', x: alx, z: alz, halfW: 0.58, halfD: 0.58, rotY },
  );

  const [doorWx, doorWz] = localToWorldXZ(x, z, rotY, 0, -0.95);
  const [deckWx, deckWz] = localToWorldXZ(x, z, rotY, 0, -3.1);

  return {
    group,
    colliders,
    decks: [
      {
        x: deckWx,
        z: deckWz,
        halfW: 2.55,
        halfD: 2.35,
        rotY,
        topY: y + 0.42,
      },
    ],
    doors: [
      {
        id: 'ruins_sanctuary_door',
        label: '고대 유적 성소 석문',
        x: doorWx,
        z: doorWz,
        pivot: doorPivot,
        isOpen: false,
        targetAngle: 0,
        closedCollider: doorCol,
      },
    ],
  };
}

/**
 * Southern Coast Landmark: Wooden fishing dock / pier over the sandy bay
 * with walkable elevated deck planks & solid mooring pilings.
 */
export function createCoastalPierLandmark(
  x: number,
  z: number,
  rotY = 0,
  textures?: ProceduralTexturePack,
): LandmarkBuildResult {
  const y = Math.max(getTerrainHeight(x, z), -0.15);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const pal = createArchMaterialPalette(textures);
  const plankMat = pal.plank;
  const pilingMat = pal.darkTimber;
  const ironMat = pal.iron;
  const lanternMat = pal.warmGlow;
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc8a468, roughness: 0.92 });

  // Under-deck longitudinal stringer beams + weathered oak deck planks + edge curbs
  for (const sx of [-1.18, 0, 1.18]) {
    const stringer = new THREE.Mesh(makeArchBoxGeo(0.18, 0.22, 10.2, 1.5), pilingMat);
    stringer.position.set(sx, 0.39, 4.8);
    group.add(stringer);
  }
  for (let i = 0; i < 16; i++) {
    const plank = new THREE.Mesh(makeArchBoxGeo(2.85, 0.14, 0.54, 1.4), plankMat);
    plank.position.set(0, 0.55, i * 0.64);
    group.add(plank);
  }
  for (const sx of [-1.36, 1.36]) {
    const curb = new THREE.Mesh(makeArchBoxGeo(0.12, 0.12, 10.1, 1.5), pilingMat);
    curb.position.set(sx, 0.65, 4.8);
    group.add(curb);
  }

  const colliders: StaticCollider[] = [];
  // Support pilings with coiled rope bollards & iron mooring caps
  for (const sx of [-1.32, 1.32]) {
    for (let i = 0; i <= 4; i++) {
      const pzLocal = i * 2.45;
      const post = new THREE.Mesh(
        tileCylinderUVs(new THREE.CylinderGeometry(0.14, 0.17, 2.45, 10), 0.16, 2.45, 1.4),
        pilingMat,
      );
      post.position.set(sx, 0.28, pzLocal);
      group.add(post);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10), ironMat);
      cap.position.set(sx, 1.51, pzLocal);
      group.add(cap);
      if (i % 2 === 1) {
        const ropeCoil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 6, 12), ropeMat);
        ropeCoil.rotation.x = Math.PI * 0.5;
        ropeCoil.position.set(sx, 1.15, pzLocal);
        group.add(ropeCoil);
      }
      const [wx, wz] = localToWorldXZ(x, z, rotY, sx, pzLocal);
      colliders.push({ shape: 'circle', x: wx, z: wz, radius: 0.22 });
    }
  }
  // Timber cross-bracing between piling pairs
  for (let i = 1; i <= 4; i++) {
    const pzLocal = i * 2.45;
    const crossBeam = new THREE.Mesh(makeArchBoxGeo(2.65, 0.14, 0.14, 1.3), pilingMat);
    crossBeam.position.set(0, 0.05, pzLocal);
    group.add(crossBeam);
  }

  // Harbor cargo crate & wooden coiled barrel near pier end
  const crate = new THREE.Mesh(makeArchBoxGeo(0.7, 0.58, 0.7, 1.1), plankMat);
  crate.position.set(-0.78, 0.91, 8.2);
  crate.rotation.y = 0.22;
  group.add(crate);

  // Sculpted Dock End Lantern Post with cross-arm & wrought-iron cage
  const tallPost = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(0.1, 0.13, 2.75, 10), 0.12, 2.75, 1.4),
    pilingMat,
  );
  tallPost.position.set(1.32, 1.92, 9.7);
  group.add(tallPost);
  const lanternArm = new THREE.Mesh(makeArchBoxGeo(0.56, 0.1, 0.1, 1.0), pilingMat);
  lanternArm.position.set(1.1, 3.16, 9.7);
  group.add(lanternArm);
  const lamp = createCagedLantern(ironMat, lanternMat, 1.05);
  lamp.position.set(0.88, 2.86, 9.7);
  group.add(lamp);

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  const [deckX, deckZ] = localToWorldXZ(x, z, rotY, 0, 4.8);
  return {
    group,
    colliders,
    decks: [
      {
        x: deckX,
        z: deckZ,
        halfW: 1.48,
        halfD: 5.25,
        rotY,
        topY: y + 0.62,
      },
    ],
  };
}

/**
 * Western Deep Forest Landmark: Giant fairy-forest red-capped mushrooms with solid stem collision.
 */
export function createForestMushroomGrove(x: number, z: number): LandmarkBuildResult {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0xf0e4cf, roughness: 0.85 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xc94238, roughness: 0.72 });
  const spotMat = new THREE.MeshStandardMaterial({ color: 0xfff6e5, roughness: 0.78 });

  const specs = [
    { ox: 0, oz: 0, h: 2.1, r: 1.25 },
    { ox: -1.25, oz: 0.8, h: 1.25, r: 0.78 },
    { ox: 1.15, oz: -0.65, h: 1.45, r: 0.9 },
  ];
  const colliders: StaticCollider[] = [];
  for (const s of specs) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(s.r * 0.28, s.r * 0.38, s.h, 10), stemMat);
    stem.position.set(s.ox, s.h * 0.5, s.oz);
    group.add(stem);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(s.r, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      capMat,
    );
    cap.position.set(s.ox, s.h * 0.92, s.oz);
    group.add(cap);

    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2 + s.ox;
      const spot = new THREE.Mesh(new THREE.SphereGeometry(s.r * 0.14, 7, 7), spotMat);
      spot.position.set(
        s.ox + Math.cos(ang) * s.r * 0.58,
        s.h * 0.92 + s.r * 0.62,
        s.oz + Math.sin(ang) * s.r * 0.58,
      );
      group.add(spot);
    }

    colliders.push({
      shape: 'circle',
      x: x + s.ox,
      z: z + s.oz,
      radius: s.r * 0.48,
    });
  }

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return { group, colliders };
}

/**
 * Northern Biome Landmark: Towering 10-Floor Trial Spire (시련의 탑)
 * Multi-tiered obsidian & rune-engraved spire with stepped plinth, flanking pillars,
 * glowing challenge portal arch, and floating animated rune crown rings.
 */
export function createTrialTowerLandmark(
  x: number,
  z: number,
  textures?: ProceduralTexturePack,
): {
  landmark: WorldLandmark;
  colliders: StaticCollider[];
} {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const pal = createArchMaterialPalette(textures);
  const obsidianMat = pal.obsidian;
  const trimStoneMat = pal.citadelTrim;
  const goldTrimMat = pal.gold;
  const ironMat = pal.iron;
  const runeGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.45,
    roughness: 0.18,
    metalness: 0.2,
  });
  const portalMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
  });

  // Stepped octagonal foundation plinth with stone curb ring & approach steps
  const plinth1 = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(5.65, 6.25, 0.86, 8), 5.9, 0.86, 1.8),
    trimStoneMat,
  );
  plinth1.position.y = 0.42;
  group.add(plinth1);

  const plinth2 = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(4.65, 5.15, 0.78, 8), 4.8, 0.78, 1.8),
    obsidianMat,
  );
  plinth2.position.y = 1.15;
  group.add(plinth2);

  // Carved entry stair steps facing South (+Z)
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(makeArchBoxGeo(3.6 - s * 0.2, 0.28, 0.65, 1.4), trimStoneMat);
    step.position.set(0, 0.14 + s * 0.28, 5.55 - s * 0.5);
    group.add(step);
  }

  // 3 stacked tapered citadel masonry spire tiers with vertical stone ribs & lancet rune windows
  const tier1 = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(3.45, 3.95, 6.2, 8), 3.7, 6.2, 1.8),
    obsidianMat,
  );
  tier1.position.y = 4.55;
  group.add(tier1);

  const cornice1 = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(3.98, 3.6, 0.52, 8), 3.8, 0.52, 1.6),
    goldTrimMat,
  );
  cornice1.position.y = 7.75;
  group.add(cornice1);

  const tier2 = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(2.65, 3.25, 5.4, 8), 2.95, 5.4, 1.8),
    obsidianMat,
  );
  tier2.position.y = 10.6;
  group.add(tier2);

  const cornice2 = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(3.06, 2.75, 0.46, 8), 2.9, 0.46, 1.6),
    goldTrimMat,
  );
  cornice2.position.y = 13.45;
  group.add(cornice2);

  const tier3 = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(1.75, 2.35, 4.6, 8), 2.05, 4.6, 1.8),
    trimStoneMat,
  );
  tier3.position.y = 15.9;
  group.add(tier3);

  const spireRoof = new THREE.Mesh(
    tileCylinderUVs(new THREE.ConeGeometry(2.25, 4.35, 8), 2.25, 4.35, 1.8),
    obsidianMat,
  );
  spireRoof.position.y = 20.25;
  group.add(spireRoof);

  // Vertical octagonal corner buttress ribs & glowing lancet windows on Tier 1 and Tier 2
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib1 = new THREE.Mesh(makeArchBoxGeo(0.32, 6.2, 0.32, 1.4), trimStoneMat);
    rib1.position.set(Math.cos(a) * 3.65, 4.55, Math.sin(a) * 3.65);
    rib1.rotation.y = -a;
    group.add(rib1);

    const merlon = new THREE.Mesh(makeArchBoxGeo(0.5, 0.45, 0.34, 1.2), trimStoneMat);
    merlon.position.set(Math.cos(a) * 3.72, 8.2, Math.sin(a) * 3.72);
    merlon.rotation.y = -a;
    group.add(merlon);

    if (i % 2 === 0) {
      const faceAng = (i / 8) * Math.PI * 2;
      const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.45, 0.14), runeGlowMat);
      win1.position.set(Math.cos(faceAng) * 3.45, 5.2, Math.sin(faceAng) * 3.45);
      win1.rotation.y = -faceAng + Math.PI * 0.5;
      group.add(win1);

      const win2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.25, 0.14), runeGlowMat);
      win2.position.set(Math.cos(faceAng) * 2.75, 11.1, Math.sin(faceAng) * 2.75);
      win2.rotation.y = -faceAng + Math.PI * 0.5;
      group.add(win2);
    }
  }

  // Glowing floor-level rune bands along the tower facade
  for (let i = 0; i < 4; i++) {
    const bandY = 3.2 + i * 3.5;
    const bandR = 3.74 - i * 0.42;
    const band = new THREE.Mesh(new THREE.TorusGeometry(bandR, 0.08, 6, 8), runeGlowMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = bandY;
    group.add(band);
  }

  // 4 Flanking Gothic Rune Buttresses with wrought-iron brazier cages
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(ang) * 4.55;
    const pz = Math.sin(ang) * 4.55;
    const pillarBase = new THREE.Mesh(makeArchBoxGeo(1.18, 0.85, 1.18, 1.4), obsidianMat);
    pillarBase.position.set(px, 1.15, pz);
    pillarBase.rotation.y = -ang;
    group.add(pillarBase);
    const pillar = new THREE.Mesh(makeArchBoxGeo(0.95, 5.1, 0.95, 1.5), trimStoneMat);
    pillar.position.set(px, 3.6, pz);
    pillar.rotation.y = -ang;
    group.add(pillar);
    const pillarCap = new THREE.Mesh(makeArchBoxGeo(1.12, 0.24, 1.12, 1.3), goldTrimMat);
    pillarCap.position.set(px, 6.22, pz);
    pillarCap.rotation.y = -ang;
    group.add(pillarCap);

    const brazierCage = createCagedLantern(ironMat, runeGlowMat, 1.25);
    brazierCage.position.set(px, 6.62, pz);
    group.add(brazierCage);
  }

  // Sculpted Grand Challenge Portal Arch facing South (+Z)
  for (const sx of [-1.55, 1.55]) {
    const jambBase = new THREE.Mesh(makeArchBoxGeo(0.86, 0.65, 0.92, 1.3), trimStoneMat);
    jambBase.position.set(sx, 1.25, 3.85);
    group.add(jambBase);
    const archPillar = new THREE.Mesh(makeArchBoxGeo(0.62, 3.7, 0.72, 1.4), goldTrimMat);
    archPillar.position.set(sx, 3.3, 3.85);
    group.add(archPillar);
  }
  const archTop = new THREE.Mesh(makeArchBoxGeo(4.2, 0.72, 0.96, 1.4), goldTrimMat);
  archTop.position.set(0, 5.25, 3.85);
  group.add(archTop);
  const archPediment = new THREE.Mesh(makeGableTriangleGeo(3.9, 1.1, 0.78, 1.4), obsidianMat);
  archPediment.position.set(0, 5.6, 3.85);
  group.add(archPediment);

  const portalCurtain = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 3.85), portalMat);
  portalCurtain.position.set(0, 3.0, 3.82);
  group.add(portalCurtain);

  // Floating animated rune crown & summit crystal (rotated in engine loop via animatedPart)
  const animatedPart = new THREE.Group();
  animatedPart.position.set(0, 22.8, 0);

  const crownRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.11, 8, 24), runeGlowMat);
  crownRing1.rotation.x = Math.PI * 0.36;
  animatedPart.add(crownRing1);

  const crownRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.08, 8, 24), goldTrimMat);
  crownRing2.rotation.y = Math.PI * 0.4;
  crownRing2.rotation.x = -Math.PI * 0.32;
  animatedPart.add(crownRing2);

  const summitGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), runeGlowMat);
  summitGem.scale.set(0.85, 1.5, 0.85);
  animatedPart.add(summitGem);
  group.add(animatedPart);

  // Subtle vertical sky beacon so the Northern Tower is recognizable from afar
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 24, 10, 1, true), beaconMat);
  beacon.position.y = 33.5;
  beacon.raycast = () => {};
  group.add(beacon);

  const light = new THREE.PointLight(0x38bdf8, 2.2, 20, 1.5);
  light.position.set(0, 5.2, 5.2);
  group.add(light);

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh && c !== beacon && c !== portalCurtain) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  const landmark: WorldLandmark = {
    id: 'landmark_trial_tower',
    kind: 'trial_tower',
    label: '시련의 탑 (1~30층)',
    actionLabel: '시련의 탑 입장',
    x,
    y,
    z,
    radius: 5.0,
    interactRadius: 8.8,
    group,
    animatedPart,
    light,
  };

  const colliders: StaticCollider[] = [
    { shape: 'circle', x, z, radius: 4.9 },
  ];

  return { landmark, colliders };
}

export const TRIAL_DUNGEON_X = 640;
export const TRIAL_DUNGEON_Y = 56;
export const TRIAL_DUNGEON_Z = -640;
export const TRIAL_DUNGEON_RADIUS = 18.5;

export interface TrialDungeonArenaRig {
  group: THREE.Group;
  sealRing: THREE.Mesh;
  portalRing: THREE.Mesh;
  setFloorTheme: (floor: number, accentHex: string) => void;
}

/**
 * Isolated elevated 3D Trial Tower Dungeon Chamber at (640, 56, -640).
 * Octagonal obsidian & gilded rune hall with 8 brazier columns, glowing floor seal,
 * ascending stone staircase & next-floor portal arch so climbing floors feels like
 * ascending inside a separate tower sanctuary.
 */
export function createTrialDungeonArena(): TrialDungeonArenaRig {
  const group = new THREE.Group();
  group.position.set(TRIAL_DUNGEON_X, TRIAL_DUNGEON_Y, TRIAL_DUNGEON_Z);

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e28,
    roughness: 0.72,
    metalness: 0.25,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x252b3b,
    roughness: 0.78,
    metalness: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9a74a,
    roughness: 0.34,
    metalness: 0.82,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });
  const sealMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Main octagonal dungeon floor slab + outer parapet ring
  const floorDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(TRIAL_DUNGEON_RADIUS + 0.8, TRIAL_DUNGEON_RADIUS + 1.4, 1.4, 8),
    floorMat,
  );
  floorDisc.position.y = -0.7;
  floorDisc.receiveShadow = true;
  group.add(floorDisc);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(6.8, 7.35, 32),
    sealMat,
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.05;
  group.add(innerRing);

  const sealRing = new THREE.Mesh(
    new THREE.RingGeometry(11.4, 12.15, 8),
    sealMat,
  );
  sealRing.rotation.x = -Math.PI / 2;
  sealRing.position.y = 0.06;
  group.add(sealRing);

  // Enclosing vaulted dungeon wall panels & 8 lit rune pillars
  const lights: THREE.PointLight[] = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(ang) * (TRIAL_DUNGEON_RADIUS - 0.6);
    const pz = Math.sin(ang) * (TRIAL_DUNGEON_RADIUS - 0.6);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 13.5, 6), wallMat);
    pillar.position.set(px, 6.75, pz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const capital = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 2.1), goldMat);
    capital.position.set(px, 13.5, pz);
    group.add(capital);

    // Floating elemental brazier flame on every pillar
    const brazier = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), glowMat);
    brazier.position.set(px * 0.9, 5.2, pz * 0.9);
    group.add(brazier);

    // Wall panel between pillars (tower chamber enclosure)
    const wallAng = (i / 8) * Math.PI * 2;
    const wx = Math.cos(wallAng) * (TRIAL_DUNGEON_RADIUS + 0.15);
    const wz = Math.sin(wallAng) * (TRIAL_DUNGEON_RADIUS + 0.15);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(15.2, 13.8, 0.8), wallMat);
    wall.position.set(wx, 6.9, wz);
    wall.rotation.y = -wallAng + Math.PI / 2;
    wall.receiveShadow = true;
    group.add(wall);

    // Luminous vertical rune strip along each wall
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 9.4, 0.92), glowMat);
    strip.position.set(wx * 0.985, 6.8, wz * 0.985);
    strip.rotation.y = -wallAng + Math.PI / 2;
    group.add(strip);

    if (i % 2 === 0) {
      const pt = new THREE.PointLight(0x38bdf8, 3.2, 28, 1.4);
      pt.position.set(px * 0.78, 7.0, pz * 0.78);
      group.add(pt);
      lights.push(pt);
    }
  }

  // Upper vaulted ceiling rim (open central skylight oculus so tower feels massive)
  const ceilingRim = new THREE.Mesh(
    new THREE.TorusGeometry(TRIAL_DUNGEON_RADIUS - 1.2, 1.45, 8, 8),
    wallMat,
  );
  ceilingRim.rotation.x = Math.PI / 2;
  ceilingRim.position.y = 14.0;
  group.add(ceilingRim);

  // Northern Ascending Staircase & Next-Floor Portal Arch (-Z side of dungeon)
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(6.4 - s * 0.35, 0.45, 1.15), wallMat);
    step.position.set(0, 0.22 + s * 0.42, -13.2 - s * 0.92);
    step.receiveShadow = true;
    group.add(step);
  }
  const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.68, 5.4, 0.78), goldMat);
  archLeft.position.set(-2.2, 4.5, -16.8);
  group.add(archLeft);
  const archRight = new THREE.Mesh(new THREE.BoxGeometry(0.68, 5.4, 0.78), goldMat);
  archRight.position.set(2.2, 4.5, -16.8);
  group.add(archRight);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.75, 0.95), goldMat);
  archTop.position.set(0, 7.3, -16.8);
  group.add(archTop);

  const portalRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.14, 10, 28), glowMat);
  portalRing.position.set(0, 4.4, -16.6);
  group.add(portalRing);

  const centerLight = new THREE.PointLight(0x38bdf8, 4.5, 36, 1.3);
  centerLight.position.set(0, 11.5, 0);
  group.add(centerLight);
  lights.push(centerLight);

  const setFloorTheme = (floor: number, accentHex: string) => {
    const col = new THREE.Color(accentHex);
    glowMat.color.copy(col);
    glowMat.emissive.copy(col);
    glowMat.emissiveIntensity = 1.45 + Math.min(1.1, floor * 0.035);
    sealMat.color.copy(col);
    sealMat.opacity = 0.36 + Math.min(0.28, floor * 0.008);
    for (const l of lights) {
      l.color.copy(col);
      l.intensity = l === centerLight ? 4.4 + floor * 0.05 : 3.2 + floor * 0.04;
    }
    // Deepen stone tone as player climbs higher floors
    const shade = Math.max(0.07, 0.14 - floor * 0.0022);
    floorMat.color.setHSL(0.62, 0.22, shade);
  };

  return { group, sealRing, portalRing, setFloorTheme };
}

export interface WaterfallEnvLight {
  sunDir: THREE.Vector3;
  sunColor: THREE.Color;
  skyHorizon: THREE.Color;
  skyZenith: THREE.Color;
  fogColor: THREE.Color;
  fogDensity: number;
  nightFactor: number;
}

export const WATERFALL_CAVERN_X = -640;
export const WATERFALL_CAVERN_Y = 48;
export const WATERFALL_CAVERN_Z = -640;
export const WATERFALL_CAVERN_RADIUS = 22.0;

export interface WaterfallCavernArenaRig {
  group: THREE.Group;
  exitPortalX: number;
  exitPortalZ: number;
  exitPortalRadius: number;
  sealRing: THREE.Mesh;
  portalRing: THREE.Mesh;
  update: (elapsed: number) => void;
}

export function createWaterfallCavernArena(): WaterfallCavernArenaRig {
  const group = new THREE.Group();
  group.position.set(WATERFALL_CAVERN_X, WATERFALL_CAVERN_Y, WATERFALL_CAVERN_Z);

  const floorStoneMat = new THREE.MeshStandardMaterial({ color: 0x182b3a, roughness: 0.42, metalness: 0.16 });
  const caveRockMat = new THREE.MeshStandardMaterial({ color: 0x243b4d, roughness: 0.85, flatShading: true });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.55,
    roughness: 0.18,
  });
  const poolMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.42,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.78,
  });
  const sealMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Main sunken hydro cavern slab + shimmering shallow pool aura
  const floorDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(WATERFALL_CAVERN_RADIUS + 1.5, WATERFALL_CAVERN_RADIUS + 2.5, 1.4, 24),
    floorStoneMat,
  );
  floorDisc.position.y = -0.7;
  floorDisc.receiveShadow = true;
  group.add(floorDisc);

  const waterRim = new THREE.Mesh(
    new THREE.RingGeometry(WATERFALL_CAVERN_RADIUS - 4.2, WATERFALL_CAVERN_RADIUS + 0.6, 36),
    poolMat,
  );
  waterRim.rotation.x = -Math.PI / 2;
  waterRim.position.y = 0.04;
  group.add(waterRim);

  const sealRing = new THREE.Mesh(new THREE.RingGeometry(9.5, 10.3, 36), sealMat);
  sealRing.rotation.x = -Math.PI / 2;
  sealRing.position.y = 0.05;
  group.add(sealRing);

  // Enclosing grotto rock formations, glowing water crystals & interior cascades
  const flowTex = createWaterfallFlowTexture();
  const cavernFlowMat = new THREE.MeshStandardMaterial({
    map: flowTex,
    color: 0xbaf2ff,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const rx = Math.cos(ang) * (WATERFALL_CAVERN_RADIUS + 1.2);
    const rz = Math.sin(ang) * (WATERFALL_CAVERN_RADIUS + 1.2);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.8 + (i % 3) * 0.9, 1), caveRockMat);
    rock.scale.set(1.2, 2.6, 1.2);
    rock.position.set(rx, 5.5, rz);
    rock.rotation.y = ang;
    group.add(rock);

    const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), crystalMat);
    crys.scale.set(0.65, 1.9, 0.65);
    crys.position.set(rx * 0.9, 3.2, rz * 0.9);
    crys.rotation.z = Math.sin(i) * 0.25;
    group.add(crys);

    if (i % 3 === 0) {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 11.0), cavernFlowMat);
      sheet.position.set(rx * 0.88, 5.5, rz * 0.88);
      sheet.lookAt(0, 5.5, 0);
      group.add(sheet);
    }
  }

  // Exit Archway at South (+Z = 18.2) back outside the waterfall
  const exitArchL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.4, 0.65), crystalMat);
  exitArchL.position.set(-1.75, 2.2, 18.2);
  group.add(exitArchL);
  const exitArchR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.4, 0.65), crystalMat);
  exitArchR.position.set(1.75, 2.2, 18.2);
  group.add(exitArchR);
  const exitTop = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.62, 0.8), caveRockMat);
  exitTop.position.set(0, 4.5, 18.2);
  group.add(exitTop);
  const portalRing = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.12, 8, 24), crystalMat);
  portalRing.position.set(0, 2.2, 18.2);
  group.add(portalRing);

  const mainLight = new THREE.PointLight(0x38bdf8, 4.6, 48, 1.25);
  mainLight.position.set(0, 12, 0);
  group.add(mainLight);
  const exitLight = new THREE.PointLight(0x67e8f9, 2.8, 16, 1.4);
  exitLight.position.set(0, 3.2, 16.5);
  group.add(exitLight);

  const update = (elapsed: number) => {
    flowTex.offset.y = (elapsed * 0.9) % 1;
    sealRing.rotation.z = elapsed * 0.22;
    portalRing.rotation.z = -elapsed * 0.85;
  };

  return {
    group,
    exitPortalX: WATERFALL_CAVERN_X,
    exitPortalZ: WATERFALL_CAVERN_Z + 18.2,
    exitPortalRadius: 3.1,
    sealRing,
    portalRing,
    update,
  };
}

export interface ScenicWaterfallRig {
  group: THREE.Group;
  focalX: number;
  focalY: number;
  focalZ: number;
  portalZone: { x: number; z: number; radius: number };
  colliders: StaticCollider[];
  decks: WalkableDeck[];
  update: (
    dt: number,
    elapsed: number,
    reducedEffects?: boolean,
    envLight?: WaterfallEnvLight,
  ) => void;
}

/**
 * Generates a tileable vertical rushing-water & foam CanvasTexture for the waterfall curtains.
 */
function createWaterfallFlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Base cyan-azure translucent gradient with soft feathered side edges
  const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0.0, 'rgba(130, 224, 255, 0.0)');
  hGrad.addColorStop(0.14, 'rgba(116, 218, 252, 0.78)');
  hGrad.addColorStop(0.5, 'rgba(174, 240, 255, 0.92)');
  hGrad.addColorStop(0.86, 'rgba(116, 218, 252, 0.78)');
  hGrad.addColorStop(1.0, 'rgba(130, 224, 255, 0.0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 128, 256);

  // Flowing white-water aerated vertical streaks (tileable vertically)
  for (let i = 0; i < 42; i++) {
    const sx = 12 + ((i * 37) % 104);
    const sy = (i * 53) % 256;
    const sw = 2.5 + (i % 4) * 1.9;
    const sh = 38 + (i % 5) * 26;
    const alpha = 0.28 + (i % 3) * 0.18;
    const grad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.35, `rgba(244,252,255,${alpha.toFixed(2)})`);
    grad.addColorStop(0.7, `rgba(255,255,255,${(alpha * 0.9).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, sy, sw, sh);
    if (sy + sh > 256) {
      ctx.fillRect(sx, sy - 256, sw, sh);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1.35);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a delicate sunlit rainbow mist gradient texture for the waterfall spray arc.
 */
function createRainbowMistTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  const vGrad = ctx.createLinearGradient(0, 0, 0, 64);
  vGrad.addColorStop(0.0, 'rgba(255, 110, 110, 0.0)');
  vGrad.addColorStop(0.18, 'rgba(255, 132, 118, 0.42)');
  vGrad.addColorStop(0.34, 'rgba(255, 214, 112, 0.46)');
  vGrad.addColorStop(0.5, 'rgba(134, 245, 168, 0.44)');
  vGrad.addColorStop(0.68, 'rgba(108, 212, 255, 0.42)');
  vGrad.addColorStop(0.84, 'rgba(168, 134, 255, 0.32)');
  vGrad.addColorStop(1.0, 'rgba(168, 134, 255, 0.0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 128, 64);

  // Soft horizontal fade at both ends of the rainbow arc
  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0.0, 'rgba(0,0,0,0)');
  hGrad.addColorStop(0.22, 'rgba(0,0,0,1)');
  hGrad.addColorStop(0.78, 'rgba(0,0,0,1)');
  hGrad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 128, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-craft procedural Scenic Waterfall Cliff & Plunge Pool Vista
 * overlooking the central emerald lake at (31.5, 13.5), showcased both
 * during the rotating main-menu camera pan and during live exploration.
 */
export function createScenicWaterfallLandmark(): ScenicWaterfallRig {
  const x = 31.5;
  const z = 13.5;
  const baseY = getTerrainHeight(x, z);

  const group = new THREE.Group();
  group.position.set(x, baseY, z);
  // Orient waterfall front toward the lake / village valley (-X, +Z)
  group.rotation.y = -Math.PI * 0.72;

  const cliffStoneMat = new THREE.MeshStandardMaterial({
    color: 0x5c6670,
    roughness: 0.9,
    metalness: 0.04,
    flatShading: true,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x3a434e,
    roughness: 0.86,
    metalness: 0.07,
    flatShading: true,
  });
  // Wet glistening dark rock immediately behind the waterfall cascade
  const wetRockMat = new THREE.MeshStandardMaterial({
    color: 0x26313b,
    roughness: 0.26,
    metalness: 0.16,
    flatShading: true,
  });
  const mossCapMat = new THREE.MeshStandardMaterial({
    color: 0x4c8c42,
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true,
  });
  const vineMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a38,
    roughness: 0.88,
  });

  const flowTex = createWaterfallFlowTexture();
  const waterSheetMat = new THREE.MeshStandardMaterial({
    map: flowTex,
    color: 0xdff8ff,
    emissive: 0x1d6c88,
    emissiveIntensity: 0.34,
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xf0fbff,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const upperPoolMat = new THREE.MeshStandardMaterial({
    color: 0x38bdd8,
    emissive: 0x0f5a75,
    emissiveIntensity: 0.28,
    roughness: 0.14,
    metalness: 0.16,
    transparent: true,
    opacity: 0.88,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7d5131,
    roughness: 0.84,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe6a3,
    emissive: 0xffb74d,
    emissiveIntensity: 1.65,
    roughness: 0.28,
  });
  const blossomMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    emissive: 0x5c1d3d,
    emissiveIntensity: 0.14,
    roughness: 0.8,
    flatShading: true,
  });
  const pineMat = new THREE.MeshStandardMaterial({
    color: 0x2d6845,
    roughness: 0.88,
    flatShading: true,
  });

  // 1) Tiered cliff monoliths forming a natural sculpted horseshoe gorge WITH an enterable behind-the-falls recess
  const cliffSpecs: Array<[number, number, number, number, number, number, number, boolean]> = [
    [0, 5.8, -5.4, 6.2, 12.2, 3.8, 0, true],   // Back cliff wall pushed back so grotto recess is open
    [-4.5, 4.5, -2.5, 3.8, 9.9, 3.9, 0.3, false],
    [4.6, 4.7, -2.3, 3.9, 10.1, 3.9, -0.28, false],
    [-6.2, 2.8, 0.9, 3.3, 6.4, 3.3, 0.52, false],
    [6.1, 3.0, 1.1, 3.4, 6.7, 3.2, -0.45, false],
    [0, 9.6, -4.7, 6.8, 3.4, 4.4, 0.08, false],
    [-3.15, 2.2, -2.0, 1.9, 4.8, 2.2, 0.2, true], // Left inner rock moved outward so player enters center
    [3.25, 2.3, -1.9, 1.9, 4.6, 2.2, -0.22, true], // Right inner rock moved outward so player enters center
  ];
  for (let i = 0; i < cliffSpecs.length; i++) {
    const [cx, cy, cz, sx, sy, sz, ry, isWet] = cliffSpecs[i];
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1, 1),
      isWet ? wetRockMat : i % 2 === 0 ? cliffStoneMat : darkSlateMat,
    );
    rock.scale.set(sx * 0.56, sy * 0.56, sz * 0.56);
    rock.position.set(cx, cy, cz);
    rock.rotation.set(0.08 * (i % 3), ry, 0.05 * ((i + 1) % 2));
    rock.receiveShadow = true;
    group.add(rock);

    // Lush mossy green terrace cap on upper ledges
    if (cy > 2.5) {
      const moss = new THREE.Mesh(new THREE.CylinderGeometry(sx * 0.43, sx * 0.49, 0.58, 7), mossCapMat);
      moss.position.set(cx, cy + sy * 0.46, cz + 0.15);
      moss.rotation.y = ry;
      moss.receiveShadow = true;
      group.add(moss);
    }
  }

  // Hanging cliff vines draping down the rock ledges
  const vinePositions: Array<[number, number, number, number]> = [
    [-3.1, 8.6, -0.8, 2.8],
    [-4.8, 7.6, -0.4, 2.4],
    [3.2, 8.8, -0.7, 3.1],
    [4.9, 7.8, -0.2, 2.2],
    [-1.7, 9.6, -1.3, 1.9],
    [1.8, 9.5, -1.2, 2.1],
  ];
  for (let i = 0; i < vinePositions.length; i++) {
    const [vx, vy, vz, len] = vinePositions[i];
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.025, len, 5), vineMat);
    vine.position.set(vx, vy - len * 0.5, vz);
    vine.rotation.z = Math.sin(i * 1.9) * 0.1;
    group.add(vine);
  }

  // Upper spring basin feeding the main cascade
  const upperBasin = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 0.35, 16), upperPoolMat);
  upperBasin.position.set(0, 9.9, -2.4);
  group.add(upperBasin);

  // 2) Multi-tier animated waterfall sheets with scrolling rushing-foam texture
  const cascadeStrips: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; amp: number }> = [];
  const mainCurtain = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 10.3, 4, 8), waterSheetMat);
  mainCurtain.position.set(0, 4.95, -0.92);
  mainCurtain.rotation.x = -0.11;
  mainCurtain.renderOrder = 3;
  group.add(mainCurtain);
  cascadeStrips.push({ mesh: mainCurtain, baseY: 4.95, phase: 0, amp: 0.08 });

  const sideCurtainL = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 7.7, 2, 6), waterSheetMat);
  sideCurtainL.position.set(-2.35, 3.72, -0.32);
  sideCurtainL.rotation.set(-0.14, 0.22, 0.04);
  sideCurtainL.renderOrder = 3;
  group.add(sideCurtainL);
  cascadeStrips.push({ mesh: sideCurtainL, baseY: 3.72, phase: 1.7, amp: 0.07 });

  const sideCurtainR = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 6.9, 2, 6), waterSheetMat);
  sideCurtainR.position.set(2.3, 3.35, -0.22);
  sideCurtainR.rotation.set(-0.13, -0.24, -0.04);
  sideCurtainR.renderOrder = 3;
  group.add(sideCurtainR);
  cascadeStrips.push({ mesh: sideCurtainR, baseY: 3.35, phase: 3.1, amp: 0.07 });

  // Vertical foaming white-water streaks falling down the cascade
  const foamStreaks: Array<{ mesh: THREE.Mesh; speed: number; offset: number; x: number; z: number; maxH: number }> = [];
  const streakGeo = new THREE.PlaneGeometry(0.4, 1.95);
  for (let i = 0; i < 10; i++) {
    const isSide = i >= 7;
    const sx = isSide ? (i % 2 === 0 ? -2.3 : 2.25) : -1.4 + (i / 6) * 2.8;
    const sz = isSide ? -0.1 : -0.74 + Math.abs(sx) * 0.06;
    const streak = new THREE.Mesh(streakGeo, foamMat);
    streak.position.set(sx, 2 + (i % 5) * 1.6, sz);
    streak.rotation.x = -0.12;
    streak.renderOrder = 4;
    group.add(streak);
    foamStreaks.push({
      mesh: streak,
      speed: 4.9 + (i % 4) * 1.15,
      offset: i * 1.37,
      x: sx,
      z: sz,
      maxH: isSide ? 6.6 : 9.4,
    });
  }

  // 3) Soft Edge-Feathered & Sun-Glinting Plunge Pool (eliminates hard flat circle seam!)
  const plungeWater = createStylizedWaterMaterial({
    shallowHex: 0x5be8df,
    deepHex: 0x1078a6,
    foamHex: 0xf4feff,
    waveScale: 0.65,
    sunReflectStrength: 1.4,
  });

  const poolGeom = new THREE.PlaneGeometry(16.8, 15.2, 28, 28);
  poolGeom.rotateX(-Math.PI / 2);
  const pPos = poolGeom.attributes.position as THREE.BufferAttribute;
  const pDepths = new Float32Array(pPos.count);
  const pFades = new Float32Array(pPos.count);
  for (let i = 0; i < pPos.count; i++) {
    const lx = pPos.getX(i);
    const lz = pPos.getZ(i);
    // Organic elliptical basin radius with gentle shoreline undulation
    const angle = Math.atan2(lz, lx);
    const organicRim = 1 + Math.sin(angle * 3 + 0.6) * 0.08 + Math.cos(angle * 5 - 0.4) * 0.05;
    const normDist = Math.hypot(lx / (7.2 * organicRim), lz / (6.3 * organicRim));
    // Deepest right under the waterfall impact, shoaling cleanly to 0 at shoreline
    const basinDepth = Math.max(-0.18, (1 - normDist * normDist) * 2.15);
    pDepths[i] = basinDepth;
    pFades[i] = Math.max(0, Math.min(1, (1.02 - normDist) / 0.24));
  }
  poolGeom.setAttribute('aDepth', new THREE.BufferAttribute(pDepths, 1));
  poolGeom.setAttribute('aEdgeFade', new THREE.BufferAttribute(pFades, 1));

  const plungePool = new THREE.Mesh(poolGeom, plungeWater.material);
  plungePool.position.set(0, 0.14, 3.4);
  plungePool.renderOrder = 2;
  group.add(plungePool);

  // Expanding plunge ripple rings
  const rippleRings: Array<{ mesh: THREE.Mesh; phase: number; mat: THREE.MeshBasicMaterial }> = [];
  for (let i = 0; i < 3; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xe6faff,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.28, 28), rMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.19 + i * 0.01, 0.35);
    ring.renderOrder = 3;
    group.add(ring);
    rippleRings.push({ mesh: ring, phase: i / 3, mat: rMat });
  }

  // Soft sunlit waterfall rainbow mist arc suspended in the spray
  const rainbowTex = createRainbowMistTexture();
  const rainbowMat = new THREE.MeshBasicMaterial({
    map: rainbowTex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const rainbowGeo = new THREE.RingGeometry(2.6, 3.65, 28, 1, 0.18, Math.PI - 0.36);
  const rainbowMesh = new THREE.Mesh(rainbowGeo, rainbowMat);
  rainbowMesh.position.set(0.35, 1.35, 1.35);
  rainbowMesh.rotation.set(-0.12, 0.15, 0);
  rainbowMesh.renderOrder = 4;
  group.add(rainbowMesh);

  // Soft rising spray mist puffs
  const mistPuffs: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; phase: number }> = [];
  const mistGeo = new THREE.DodecahedronGeometry(0.84, 1);
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xf0fbff,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
  for (let i = 0; i < 9; i++) {
    const puff = new THREE.Mesh(mistGeo, mistMat);
    const bx = (i - 4) * 0.8;
    const bz = -0.15 + (i % 3) * 0.62;
    puff.position.set(bx, 0.6, bz);
    puff.renderOrder = 4;
    group.add(puff);
    mistPuffs.push({ mesh: puff, baseX: bx, baseZ: bz, phase: i * 0.78 });
  }

  // Floating water lily pads & lotus blossoms on the tranquil plunge pool
  const lilyPadMat = new THREE.MeshStandardMaterial({ color: 0x388e3c, roughness: 0.72 });
  const lotusPinkMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    emissive: 0x5c1d3d,
    emissiveIntensity: 0.22,
    roughness: 0.6,
  });
  const lotusWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfff8f0,
    emissive: 0x5c4b32,
    emissiveIntensity: 0.18,
    roughness: 0.6,
  });
  const lilyCoords: Array<[number, number, number, boolean]> = [
    [-3.1, 3.8, 0.58, true],
    [-2.4, 4.7, 0.44, false],
    [3.2, 4.1, 0.56, true],
    [2.6, 5.1, 0.42, false],
    [-3.8, 2.2, 0.48, false],
    [3.9, 2.5, 0.5, true],
  ];
  const lilyPads: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const padGeo = new THREE.CylinderGeometry(1, 1, 0.04, 12, 1, false, 0.22, Math.PI * 1.88);
  for (let i = 0; i < lilyCoords.length; i++) {
    const [lx, lz, sc, hasFlower] = lilyCoords[i];
    const lg = new THREE.Group();
    lg.position.set(lx, 0.18, lz);
    lg.rotation.y = i * 1.35;
    const pad = new THREE.Mesh(padGeo, lilyPadMat);
    pad.scale.set(sc, 1, sc);
    lg.add(pad);
    if (hasFlower) {
      const fMat = i % 2 === 0 ? lotusPinkMat : lotusWhiteMat;
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), lanternGlowMat);
      center.position.y = 0.08;
      lg.add(center);
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 5), fMat);
        petal.position.set(Math.cos(ang) * 0.14, 0.1, Math.sin(ang) * 0.14);
        petal.rotation.set(Math.sin(ang) * 0.65, 0, -Math.cos(ang) * 0.65);
        lg.add(petal);
      }
    }
    group.add(lg);
    lilyPads.push({ group: lg, baseY: 0.18, phase: i * 1.2 });
  }

  // 4) Scenic wooden arch bridge spanning the lower pool outlet + stone abutments & lanterns
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 0.42, 7.6);
  for (let p = -3; p <= 3; p++) {
    const archY = Math.cos((p / 3.4) * Math.PI * 0.5) * 0.58;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 2.25), woodMat);
    plank.position.set(p * 1.05, archY, 0);
    plank.rotation.z = -p * 0.08;
    bridgeGroup.add(plank);
  }
  for (const side of [-1, 1] as const) {
    const abutment = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 2.45), darkSlateMat);
    abutment.position.set(side * 3.85, -0.1, 0);
    bridgeGroup.add(abutment);
    for (const px of [-3.1, 0, 3.1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 0.16), woodMat);
      post.position.set(px, px === 0 ? 0.95 : 0.52, side * 1.02);
      bridgeGroup.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.11, 0.11), woodMat);
    rail.position.set(0, 1.28, side * 1.02);
    bridgeGroup.add(rail);
  }
  group.add(bridgeGroup);

  // Pair of warm mossy stone lanterns flanking the bridge
  for (const side of [-1, 1]) {
    const lx = side * 4.4;
    const lz = 6.2;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.15, 6), darkSlateMat);
    base.position.set(lx, 0.6, lz);
    group.add(base);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), lanternGlowMat);
    bulb.position.set(lx, 1.35, lz);
    group.add(bulb);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.36, 6), darkSlateMat);
    cap.position.set(lx, 1.72, lz);
    group.add(cap);
  }

  // 4b) High Gorge Rope Suspension Bridge spanning right in front of the Waterfall & Rainbow Mist!
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.9 });
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: 0x56361f, roughness: 0.88 });
  const suspBridgeGroup = new THREE.Group();
  const suspY = 2.45;
  const suspZ = 2.55;
  const suspSpanHalf = 4.65;
  suspBridgeGroup.position.set(0, suspY, suspZ);
  const suspPlanks: Array<{ mesh: THREE.Mesh; baseY: number; t: number }> = [];
  const wfPlankCount = 15;
  for (let i = 0; i < wfPlankCount; i++) {
    const u = i / (wfPlankCount - 1);
    const lx = -suspSpanHalf + 0.45 + u * (suspSpanHalf * 2 - 0.9);
    const sag = -Math.sin(u * Math.PI) * 0.24;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 1.78), woodMat);
    plank.position.set(lx, sag, 0);
    plank.receiveShadow = true;
    suspBridgeGroup.add(plank);
    suspPlanks.push({ mesh: plank, baseY: sag, t: u });
  }
  // Twin suspension pylon towers + catenary rope cables + hanging warm lanterns
  for (const endSide of [-1, 1] as const) {
    const tx = endSide * suspSpanHalf;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.9, 2.35), darkSlateMat);
    pier.position.set(tx, -1.42, 0);
    suspBridgeGroup.add(pier);
    for (const railSide of [-1, 1] as const) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.5, 8), darkTimberMat);
      post.position.set(tx, 1.1, railSide * 0.95);
      suspBridgeGroup.add(post);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 2.3), darkTimberMat);
    crossBeam.position.set(tx, 2.25, 0);
    suspBridgeGroup.add(crossBeam);
    // Warm hanging tower lantern
    const lCord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 5), ropeMat);
    lCord.position.set(tx, 1.98, 0);
    suspBridgeGroup.add(lCord);
    const lGlow = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.26), lanternGlowMat);
    lGlow.position.set(tx, 1.72, 0);
    suspBridgeGroup.add(lGlow);
    // Entry stone-and-timber ramp connecting cliff bank up to the suspension bridge
    const rampLen = 2.6;
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(rampLen, 0.16, 1.78), woodMat);
    ramp.position.set(tx + endSide * (rampLen * 0.5 + 0.1), -0.68, 0);
    ramp.rotation.z = -endSide * 0.52;
    suspBridgeGroup.add(ramp);
  }
  for (const railSide of [-1, 1] as const) {
    const rz = railSide * 0.94;
    const topCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-suspSpanHalf, 2.15, rz),
      new THREE.Vector3(-suspSpanHalf * 0.45, 1.15, rz),
      new THREE.Vector3(0, 0.78, rz),
      new THREE.Vector3(suspSpanHalf * 0.45, 1.15, rz),
      new THREE.Vector3(suspSpanHalf, 2.15, rz),
    ]);
    const mainCable = new THREE.Mesh(new THREE.TubeGeometry(topCurve, 24, 0.045, 6, false), ropeMat);
    suspBridgeGroup.add(mainCable);
    const handCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-suspSpanHalf, 0.92, rz),
      new THREE.Vector3(0, 0.64, rz),
      new THREE.Vector3(suspSpanHalf, 0.92, rz),
    ]);
    const handCable = new THREE.Mesh(new THREE.TubeGeometry(handCurve, 18, 0.032, 5, false), ropeMat);
    suspBridgeGroup.add(handCable);
    // Vertical hanger ropes
    for (let i = 1; i < wfPlankCount - 1; i += 2) {
      const sp = suspPlanks[i];
      const u = sp.t;
      const topY = topCurve.getPoint(u).y;
      const hLen = Math.max(0.2, topY - sp.baseY);
      const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, hLen, 5), ropeMat);
      hanger.position.set(sp.mesh.position.x, sp.baseY + hLen * 0.5, rz);
      suspBridgeGroup.add(hanger);
    }
  }
  group.add(suspBridgeGroup);

  // 4c) Waterfall Plunge-Pool Tea Gazebo & Observation Jetty (폭포 정자 전망대)
  const gazeboGroup = new THREE.Group();
  const gazX = -5.5;
  const gazZ = 5.4;
  gazeboGroup.position.set(gazX, 0.56, gazZ);
  const gazDeck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 3.2), woodMat);
  gazDeck.position.y = 0;
  gazeboGroup.add(gazDeck);
  const gazBase = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.9, 3.35), darkSlateMat);
  gazBase.position.y = -0.52;
  gazeboGroup.add(gazBase);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b3a2b, roughness: 0.72 });
  for (const px of [-1.28, 1.28]) {
    for (const pz of [-1.28, 1.28]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.45, 8), darkTimberMat);
      pillar.position.set(px, 1.28, pz);
      gazeboGroup.add(pillar);
    }
  }
  const gazRoofLower = new THREE.Mesh(new THREE.ConeGeometry(2.75, 0.95, 4), roofMat);
  gazRoofLower.rotation.y = Math.PI * 0.25;
  gazRoofLower.position.y = 2.9;
  gazeboGroup.add(gazRoofLower);
  const gazRoofUpper = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.72, 4), roofMat);
  gazRoofUpper.rotation.y = Math.PI * 0.25;
  gazRoofUpper.position.y = 3.55;
  gazeboGroup.add(gazRoofUpper);
  const gazLantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lanternGlowMat);
  gazLantern.position.y = 2.28;
  gazeboGroup.add(gazLantern);
  // Short wooden observation jetty jutting from Gazebo toward waterfall plunge pool
  const jetty = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.55), woodMat);
  jetty.position.set(2.35, 0.0, -0.5);
  gazeboGroup.add(jetty);
  // Cozy Tea Table & Floor Cushions inside the Gazebo
  const teaTable = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.4, 0.34, 10), darkTimberMat);
  teaTable.position.set(0, 0.28, 0);
  gazeboGroup.add(teaTable);
  const teaPot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lanternGlowMat);
  teaPot.position.set(0, 0.52, 0);
  gazeboGroup.add(teaPot);
  for (const [cx, cz] of [[-0.68, 0], [0.68, 0], [0, 0.68]] as const) {
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.09, 10), roofMat);
    cushion.position.set(cx, 0.16, cz);
    gazeboGroup.add(cushion);
  }
  group.add(gazeboGroup);

  // 4d) Rotating Waterwheel Mill (물레방아) on right cascade outlet bank
  const millGroup = new THREE.Group();
  millGroup.position.set(4.15, 0.88, 2.05);
  const millPier = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.9, 1.65), darkSlateMat);
  millPier.position.set(0.7, -0.1, 0);
  millGroup.add(millPier);
  const sluice = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 2.2), darkTimberMat);
  sluice.position.set(0.05, 1.15, -0.95);
  sluice.rotation.x = 0.24;
  millGroup.add(sluice);
  const waterwheelGroup = new THREE.Group();
  waterwheelGroup.rotation.y = Math.PI * 0.5;
  for (const rimZ of [-0.24, 0.24]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.065, 6, 20), darkTimberMat);
    rim.position.z = rimZ;
    waterwheelGroup.add(rim);
  }
  const hubAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.9, 8), darkTimberMat);
  hubAxle.rotation.x = Math.PI * 0.5;
  waterwheelGroup.add(hubAxle);
  for (let s = 0; s < 8; s++) {
    const ang = (s / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.34, 0.06), woodMat);
    spoke.rotation.z = ang;
    waterwheelGroup.add(spoke);
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.58), darkTimberMat);
    paddle.position.set(Math.cos(ang) * 1.18, Math.sin(ang) * 1.18, 0);
    paddle.rotation.z = ang;
    waterwheelGroup.add(paddle);
  }
  millGroup.add(waterwheelGroup);
  group.add(millGroup);

  // 5) Flanking cliff-top blossom & pine trees for rich silhouette framing
  const addCliffTree = (tx: number, ty: number, tz: number, blossom: boolean, scale = 1) => {
    const tree = new THREE.Group();
    tree.position.set(tx, ty, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.6 * scale, 6), woodMat);
    trunk.position.y = 1.3 * scale;
    tree.add(trunk);
    if (blossom) {
      const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55 * scale, 1), blossomMat);
      crown1.position.set(0, 2.9 * scale, 0);
      tree.add(crown1);
      const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05 * scale, 1), blossomMat);
      crown2.position.set(0.8 * scale, 2.5 * scale, 0.4 * scale);
      tree.add(crown2);
      const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92 * scale, 1), blossomMat);
      crown3.position.set(-0.75 * scale, 2.4 * scale, -0.35 * scale);
      tree.add(crown3);
    } else {
      for (let c = 0; c < 3; c++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry((1.5 - c * 0.32) * scale, (1.85 - c * 0.2) * scale, 7),
          pineMat,
        );
        cone.position.y = (2.1 + c * 1.1) * scale;
        tree.add(cone);
      }
    }
    group.add(tree);
  };

  addCliffTree(-4.3, 8.8, -2.4, true, 1.18);
  addCliffTree(4.6, 9.0, -2.1, false, 1.18);
  addCliffTree(-6.5, 5.1, 1.4, false, 1.0);
  addCliffTree(6.3, 5.4, 1.6, true, 1.08);
  addCliffTree(-2.2, 10.6, -4.5, false, 0.92);
  addCliffTree(2.4, 10.5, -4.4, true, 0.96);

  // 6) Natural mossy shoreline boulders & cattail reeds wrapping the plunge pool edge
  const reedStemMat = new THREE.MeshStandardMaterial({ color: 0x4c8a3d, roughness: 0.85 });
  const reedTipMat = new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.9 });
  const reedClumps: Array<{ group: THREE.Group; phase: number }> = [];

  for (let i = 0; i < 12; i++) {
    const ang = -Math.PI * 0.16 + (i / 11) * Math.PI * 1.32;
    const r = 6.3 + (i % 2) * 0.95;
    const bx = Math.cos(ang) * r;
    const bz = 3.2 + Math.sin(ang) * r * 0.78;
    const b = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.62 + (i % 3) * 0.26, 0),
      i % 3 === 0 ? wetRockMat : i % 2 === 0 ? cliffStoneMat : darkSlateMat,
    );
    b.position.set(bx, 0.24, bz);
    b.scale.set(1.25, 0.62, 1.05);
    b.rotation.y = i * 0.7;
    group.add(b);

    // Tuck swaying lakeside reeds next to every other boulder
    if (i % 2 === 1) {
      const clump = new THREE.Group();
      clump.position.set(bx * 0.92, 0.1, bz * 0.94);
      for (let s = 0; s < 4; s++) {
        const h = 0.85 + (s % 3) * 0.28;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, h, 4), reedStemMat);
        stem.position.set((s - 1.5) * 0.12, h * 0.5, (s % 2) * 0.1);
        stem.rotation.z = (s - 1.5) * 0.09;
        clump.add(stem);
        if (s % 2 === 0) {
          const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 3, 5), reedTipMat);
          tip.position.set((s - 1.5) * 0.13, h - 0.12, (s % 2) * 0.1);
          clump.add(tip);
        }
      }
      group.add(clump);
      reedClumps.push({ group: clump, phase: i * 0.9 });
    }
  }

  // 7) Drifting sunlit cherry blossom petals across the waterfall valley
  const petalMat = new THREE.MeshBasicMaterial({
    color: 0xffcce5,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });
  const petalGeo = new THREE.PlaneGeometry(0.14, 0.09);
  const petals: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    speed: number;
    phase: number;
  }> = [];
  for (let i = 0; i < 16; i++) {
    const pm = new THREE.Mesh(petalGeo, petalMat);
    const bx = (Math.random() - 0.5) * 14;
    const by = 2.5 + Math.random() * 8.5;
    const bz = -1.5 + Math.random() * 10;
    pm.position.set(bx, by, bz);
    group.add(pm);
    petals.push({
      mesh: pm,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      speed: 0.45 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    });
  }

  const update = (
    dt: number,
    elapsed: number,
    reducedEffects = false,
    envLight?: WaterfallEnvLight,
  ) => {
    // Scroll rushing foam texture down the waterfall sheets
    flowTex.offset.y = (elapsed * 0.95) % 1;

    // Sync plunge pool water shader with live sun reflection & fog
    const pu = plungeWater.uniforms;
    pu.uTime.value = elapsed;
    if (envLight) {
      pu.uSunDir.value.copy(envLight.sunDir);
      pu.uSunColor.value.copy(envLight.sunColor);
      pu.uSkyHorizon.value.copy(envLight.skyHorizon);
      pu.uSkyZenith.value.copy(envLight.skyZenith);
      pu.uFogColor.value.copy(envLight.fogColor);
      pu.uFogDensity.value = envLight.fogDensity;
      pu.uNightFactor.value = envLight.nightFactor;

      // Rainbow mist glows warmly during sunny daytime and fades gently at night
      const daySun = Math.max(0, 1 - envLight.nightFactor * 1.45) * Math.max(0, Math.min(1, envLight.sunDir.y * 2.6));
      rainbowMesh.visible = !reducedEffects && daySun > 0.08;
      rainbowMat.opacity = daySun * (0.42 + Math.sin(elapsed * 0.8) * 0.05);
    }

    for (let i = 0; i < cascadeStrips.length; i++) {
      const strip = cascadeStrips[i];
      strip.mesh.scale.x = 1 + Math.sin(elapsed * 4.2 + strip.phase) * 0.03;
      strip.mesh.position.y = strip.baseY + Math.sin(elapsed * 7.2 + strip.phase) * strip.amp;
    }

    for (let i = 0; i < foamStreaks.length; i++) {
      const st = foamStreaks[i];
      if (reducedEffects && i >= 5) {
        st.mesh.visible = false;
        continue;
      }
      st.mesh.visible = true;
      const cycle = ((elapsed * st.speed + st.offset) % st.maxH) / st.maxH;
      st.mesh.position.y = st.maxH * (1 - cycle) + 0.5;
      st.mesh.scale.y = 0.72 + cycle * 0.72;
    }

    for (let i = 0; i < rippleRings.length; i++) {
      const rr = rippleRings[i];
      const p = (elapsed * 0.54 + rr.phase) % 1;
      const scale = 0.65 + p * 3.8;
      rr.mesh.scale.set(scale, scale, 1);
      rr.mat.opacity = (1 - p) * 0.5;
    }

    for (let i = 0; i < mistPuffs.length; i++) {
      const mp = mistPuffs[i];
      if (reducedEffects && i >= 3) {
        mp.mesh.visible = false;
        continue;
      }
      mp.mesh.visible = true;
      const p = (elapsed * 0.48 + mp.phase) % 1;
      mp.mesh.position.set(
        mp.baseX + Math.sin(elapsed * 1.3 + mp.phase) * 0.48,
        0.35 + p * 2.5,
        mp.baseZ + p * 1.45,
      );
      const s = 0.55 + Math.sin(p * Math.PI) * 1.08;
      mp.mesh.scale.setScalar(s);
    }

    // Gentle bobbing lily pads & swaying lakeside reeds
    for (let i = 0; i < lilyPads.length; i++) {
      const lp = lilyPads[i];
      lp.group.position.y = lp.baseY + Math.sin(elapsed * 1.7 + lp.phase) * 0.025;
      lp.group.rotation.z = Math.sin(elapsed * 1.3 + lp.phase) * 0.03;
    }
    for (let i = 0; i < reedClumps.length; i++) {
      const rc = reedClumps[i];
      rc.group.rotation.z = Math.sin(elapsed * 1.85 + rc.phase) * 0.065;
      rc.group.rotation.x = Math.cos(elapsed * 1.35 + rc.phase) * 0.04;
    }

    // Animate waterwheel rotation & gentle suspension bridge plank sway!
    waterwheelGroup.rotation.z -= dt * 1.18;
    for (let i = 0; i < suspPlanks.length; i++) {
      const sp = suspPlanks[i];
      const swayWeight = Math.sin(sp.t * Math.PI);
      sp.mesh.position.y = sp.baseY + Math.sin(elapsed * 2.1 + sp.t * 4.5) * 0.028 * swayWeight;
      sp.mesh.rotation.x = Math.sin(elapsed * 1.8 + sp.t * 3.2) * 0.025 * swayWeight;
    }

    // Drifting cherry blossom petals
    for (let i = 0; i < petals.length; i++) {
      const pt = petals[i];
      if (reducedEffects && i >= 6) {
        pt.mesh.visible = false;
        continue;
      }
      pt.mesh.visible = true;
      const fallCycle = ((elapsed * pt.speed + pt.phase) % 10) / 10;
      pt.mesh.position.set(
        pt.baseX + Math.sin(elapsed * 1.1 + pt.phase) * 1.6 - fallCycle * 2.2,
        10.5 - fallCycle * 9.8,
        pt.baseZ + Math.cos(elapsed * 0.9 + pt.phase) * 1.4 + fallCycle * 1.5,
      );
      pt.mesh.rotation.x += dt * 1.4;
      pt.mesh.rotation.y += dt * 1.1;
    }
  };

  // Hidden rocky ledge floor inside behind-the-falls recess (no extra visual beacons!)
  const recessFloor = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 3.0), wetRockMat);
  recessFloor.position.set(0, 0.06, -2.0);
  recessFloor.receiveShadow = true;
  group.add(recessFloor);

  const wfDecks: WalkableDeck[] = [];
  const wfColliders: StaticCollider[] = [];
  const addWfCircleCol = (lx: number, lz: number, radius: number) => {
    const [wx, wz] = localToWorldXZ(x, z, group.rotation.y, lx, lz);
    wfColliders.push({ shape: 'circle', x: wx, z: wz, radius });
  };
  // Cliff walls flanking the enterable behind-the-falls cave recess (leaving center lx in [-1.75, 1.75] passable)
  addWfCircleCol(0, -5.2, 2.25);    // Deep back wall behind cave
  addWfCircleCol(-3.55, -2.4, 1.85); // Left cave cliff wall
  addWfCircleCol(3.65, -2.3, 1.85);  // Right cave cliff wall
  addWfCircleCol(-5.8, 0.5, 2.1);
  addWfCircleCol(5.8, 0.7, 2.1);

  // Walkable stone ledge deck inside the waterfall recess so player stands solidly behind the curtain
  const [rcx, rcz] = localToWorldXZ(x, z, group.rotation.y, 0, -1.75);
  wfDecks.push({
    x: rcx,
    z: rcz,
    halfW: 1.85,
    halfD: 1.65,
    rotY: group.rotation.y,
    topY: baseY + 0.21,
  });

  // Lower Arched Bridge Deck
  const [lbx, lbz] = localToWorldXZ(x, z, group.rotation.y, 0, 7.6);
  wfDecks.push({
    x: lbx,
    z: lbz,
    halfW: 3.7,
    halfD: 1.15,
    rotY: group.rotation.y,
    topY: baseY + 0.52,
    archHeight: 0.56,
  });

  // High Gorge Suspension Bridge Deck + Approach Ramps
  const [sbx, sbz] = localToWorldXZ(x, z, group.rotation.y, 0, suspZ);
  wfDecks.push({
    x: sbx,
    z: sbz,
    halfW: suspSpanHalf,
    halfD: 0.95,
    rotY: group.rotation.y,
    topY: baseY + suspY + 0.06,
  });
  for (const endSide of [-1, 1] as const) {
    const [rx, rz] = localToWorldXZ(x, z, group.rotation.y, endSide * (suspSpanHalf + 1.3), suspZ);
    wfDecks.push({
      x: rx,
      z: rz,
      halfW: 1.35,
      halfD: 0.95,
      rotY: group.rotation.y,
      topY: baseY + suspY - 0.65,
      slopeX: -endSide * 0.72,
    });
    for (const railSide of [-1, 1] as const) {
      const [px, pz] = localToWorldXZ(x, z, group.rotation.y, endSide * suspSpanHalf, suspZ + railSide * 0.95);
      wfColliders.push({ shape: 'circle', x: px, z: pz, radius: 0.22 });
    }
  }

  // Gazebo Pavilion + Jetty Walkable Decks + Pillar Colliders
  const [gx, gz] = localToWorldXZ(x, z, group.rotation.y, gazX, gazZ);
  wfDecks.push({
    x: gx,
    z: gz,
    halfW: 1.65,
    halfD: 1.65,
    rotY: group.rotation.y,
    topY: baseY + 0.7,
  });
  const [jx, jz] = localToWorldXZ(x, z, group.rotation.y, gazX + 2.35, gazZ - 0.5);
  wfDecks.push({
    x: jx,
    z: jz,
    halfW: 1.1,
    halfD: 0.82,
    rotY: group.rotation.y,
    topY: baseY + 0.65,
  });
  for (const px of [-1.28, 1.28]) {
    for (const pz of [-1.28, 1.28]) {
      const [wx, wz] = localToWorldXZ(x, z, group.rotation.y, gazX + px, gazZ + pz);
      wfColliders.push({ shape: 'circle', x: wx, z: wz, radius: 0.2 });
    }
  }

  const [portalX, portalZ] = localToWorldXZ(x, z, group.rotation.y, 0, -1.55);

  return {
    group,
    focalX: x - 1.5,
    focalY: baseY + 4.8,
    focalZ: z + 1.5,
    portalZone: { x: portalX, z: portalZ, radius: 2.35 },
    colliders: wfColliders,
    decks: wfDecks,
    update,
  };
}

export interface ScenicWaterStructuresRig {
  group: THREE.Group;
  colliders: StaticCollider[];
  decks: WalkableDeck[];
  update: (elapsed: number, focusX?: number, focusZ?: number) => void;
}

/**
 * Scenic Walkable Bridges, Suspension Bridges, Stepping Stones & Lakeside Piers
 * spanning the Central Emerald Lake, West Wind Valley Pond, and North Desert Oasis.
 */
export function createScenicWaterStructures(textures?: ProceduralTexturePack): ScenicWaterStructuresRig {
  const group = new THREE.Group();
  const colliders: StaticCollider[] = [];
  const decks: WalkableDeck[] = [];

  const pal = createArchMaterialPalette(textures);
  const timberMat = pal.plank;
  const darkTimberMat = pal.darkTimber;
  const stoneMat = pal.slateStone;
  const sandstoneMat = pal.sandstone;
  const ironMat = pal.iron;
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc8a468, roughness: 0.92 });
  const lanternGlowMat = pal.warmGlow;

  const swayPlanks: Array<{
    mesh: THREE.Mesh;
    cx: number;
    cz: number;
    baseY: number;
    phase: number;
    weight: number;
  }> = [];

  const buildLakeSuspensionBridge = (
    cx: number,
    cz: number,
    waterLevel: number,
    rotY: number,
    spanHalf: number,
    plankCount: number,
    bridgeWidth = 2.2,
  ) => {
    const bg = new THREE.Group();
    const deckTopY = waterLevel + 1.18;
    bg.position.set(cx, deckTopY, cz);
    bg.rotation.y = rotY;
    group.add(bg);

    const towerX = spanHalf - 2.2;
    const railZ = bridgeWidth * 0.46;

    // Suspension Planks with UV-tiled timber grain & gentle catenary sag
    for (let i = 0; i < plankCount; i++) {
      const u = i / (plankCount - 1);
      const lx = -towerX + 0.35 + u * (towerX * 2 - 0.7);
      const sag = -Math.sin(u * Math.PI) * 0.28;
      const plank = new THREE.Mesh(makeArchBoxGeo(0.76, 0.13, bridgeWidth, 1.3), timberMat);
      plank.position.set(lx, sag - 0.06, 0);
      plank.receiveShadow = true;
      plank.castShadow = true;
      bg.add(plank);
      swayPlanks.push({
        mesh: plank,
        cx,
        cz,
        baseY: sag - 0.06,
        phase: u * 5.0 + cx * 0.1,
        weight: Math.sin(u * Math.PI),
      });
    }

    // Main bridge deck walkable bounds
    decks.push({
      x: cx,
      z: cz,
      halfW: towerX,
      halfD: bridgeWidth * 0.52,
      rotY,
      topY: deckTopY,
    });

    // Twin braced suspension pylon towers, ashlar stone piers with capstones, caged lanterns & ramps
    for (const side of [-1, 1] as const) {
      const tx = side * towerX;
      const pier = new THREE.Mesh(makeArchBoxGeo(1.45, 2.7, bridgeWidth + 0.45, 1.5), stoneMat);
      pier.position.set(tx, -1.5, 0);
      pier.receiveShadow = true;
      bg.add(pier);
      const pierCap = new THREE.Mesh(makeArchBoxGeo(1.62, 0.2, bridgeWidth + 0.65, 1.5), pal.stone);
      pierCap.position.set(tx, -0.08, 0);
      pierCap.receiveShadow = true;
      bg.add(pierCap);

      for (const rz of [-railZ, railZ] as const) {
        const post = new THREE.Mesh(
          tileCylinderUVs(new THREE.CylinderGeometry(0.12, 0.16, 2.75, 10), 0.14, 2.75, 1.4),
          darkTimberMat,
        );
        post.position.set(tx, 1.32, rz);
        post.castShadow = true;
        bg.add(post);

        const postCollar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.32), ironMat);
        postCollar.position.set(tx, 0.09, rz);
        bg.add(postCollar);

        const postCap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.22, 4), ironMat);
        postCap.rotation.y = Math.PI * 0.25;
        postCap.position.set(tx, 2.8, rz);
        bg.add(postCap);

        const [wx, wz] = localToWorldXZ(cx, cz, rotY, tx, rz);
        colliders.push({ shape: 'circle', x: wx, z: wz, radius: 0.24 });
      }
      const lintel = new THREE.Mesh(makeArchBoxGeo(0.3, 0.24, bridgeWidth + 0.45, 1.3), darkTimberMat);
      lintel.position.set(tx, 2.62, 0);
      lintel.castShadow = true;
      bg.add(lintel);

      // Diagonal timber knee braces under pylon lintel
      for (const rz of [-railZ + 0.28, railZ - 0.28]) {
        const brace = new THREE.Mesh(makeArchBoxGeo(0.14, 0.56, 0.14, 1.1), darkTimberMat);
        brace.position.set(tx, 2.34, rz);
        brace.rotation.x = rz < 0 ? 0.65 : -0.65;
        bg.add(brace);
      }

      const lampCage = createCagedLantern(ironMat, lanternGlowMat, 0.95);
      lampCage.position.set(tx, 2.24, 0);
      bg.add(lampCage);

      // Extended sloped wooden approach ramp with solid abutment stone foundation so players step seamlessly onto land
      const rampLen = 5.2;
      const rampCenterX = tx + side * (rampLen * 0.5);
      const ramp = new THREE.Mesh(makeArchBoxGeo(rampLen, 0.18, bridgeWidth, 1.4), timberMat);
      ramp.position.set(rampCenterX, -0.58, 0);
      ramp.rotation.z = -side * 0.24;
      ramp.castShadow = true;
      ramp.receiveShadow = true;
      bg.add(ramp);

      // Stone shore abutment block underneath the land side of the ramp
      const abutment = new THREE.Mesh(makeArchBoxGeo(1.6, 1.2, bridgeWidth + 0.3, 1.5), stoneMat);
      abutment.position.set(tx + side * (rampLen - 0.6), -0.98, 0);
      abutment.receiveShadow = true;
      bg.add(abutment);

      for (const rz of [-railZ, railZ] as const) {
        const curb = new THREE.Mesh(makeArchBoxGeo(rampLen, 0.14, 0.14, 1.4), darkTimberMat);
        curb.position.set(rampCenterX, -0.44, rz);
        curb.rotation.z = -side * 0.24;
        bg.add(curb);
      }

      const [rx, rz] = localToWorldXZ(cx, cz, rotY, rampCenterX, 0);
      decks.push({
        x: rx,
        z: rz,
        halfW: rampLen * 0.54,
        halfD: bridgeWidth * 0.52,
        rotY,
        topY: deckTopY - 0.46,
        slopeX: -side * 0.42,
      });
    }

    // Curved overhead suspension ropes & handrails
    for (const rz of [-railZ, railZ] as const) {
      const topCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-towerX, 2.52, rz),
        new THREE.Vector3(-towerX * 0.45, 1.35, rz),
        new THREE.Vector3(0, 0.92, rz),
        new THREE.Vector3(towerX * 0.45, 1.35, rz),
        new THREE.Vector3(towerX, 2.52, rz),
      ]);
      const mainRope = new THREE.Mesh(new THREE.TubeGeometry(topCurve, 28, 0.052, 6, false), ropeMat);
      bg.add(mainRope);

      const handCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-towerX, 1.05, rz),
        new THREE.Vector3(0, 0.68, rz),
        new THREE.Vector3(towerX, 1.05, rz),
      ]);
      const handRope = new THREE.Mesh(new THREE.TubeGeometry(handCurve, 20, 0.036, 5, false), ropeMat);
      bg.add(handRope);

      for (let i = 1; i < 8; i++) {
        const u = i / 8;
        const pTop = topCurve.getPoint(u);
        const pBot = handCurve.getPoint(u);
        const hLen = Math.max(0.2, pTop.y - pBot.y + 0.65);
        const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, hLen, 5), ropeMat);
        hanger.position.set(pTop.x, pTop.y - hLen * 0.5, rz);
        bg.add(hanger);
      }
    }
  };

  // 1) Central Emerald Lake Grand Suspension Bridge
  buildLakeSuspensionBridge(CENTRAL_LAKE_X, CENTRAL_LAKE_Z, WATER_LEVEL_LAKE, 0.28, 12.6, 22, 2.3);

  // 2) Central Lake Southern Fishing Jetty & Textured River Stepping Stones
  {
    const jettyX = CENTRAL_LAKE_X - 2.2;
    const jettyZ = CENTRAL_LAKE_Z + 10.2;
    const jettyY = WATER_LEVEL_LAKE + 0.62;
    const jettyGroup = new THREE.Group();
    jettyGroup.position.set(jettyX, jettyY, jettyZ);
    jettyGroup.rotation.y = 0.25;
    for (const sx of [-0.88, 0.88]) {
      const stringer = new THREE.Mesh(makeArchBoxGeo(0.14, 0.16, 4.1, 1.4), darkTimberMat);
      stringer.position.set(sx, -0.14, -1.7);
      jettyGroup.add(stringer);
      const curb = new THREE.Mesh(makeArchBoxGeo(0.1, 0.1, 4.0, 1.4), darkTimberMat);
      curb.position.set(sx * 1.08, 0.09, -1.7);
      jettyGroup.add(curb);
    }
    for (let i = 0; i < 6; i++) {
      const plank = new THREE.Mesh(makeArchBoxGeo(2.1, 0.14, 0.56, 1.3), timberMat);
      plank.position.set(0, 0, -i * 0.68);
      plank.receiveShadow = true;
      plank.castShadow = true;
      jettyGroup.add(plank);
    }
    for (const sx of [-0.95, 0.95]) {
      for (const sz of [-0.2, -3.4]) {
        const post = new THREE.Mesh(
          tileCylinderUVs(new THREE.CylinderGeometry(0.11, 0.13, 1.85, 8), 0.12, 1.85, 1.3),
          darkTimberMat,
        );
        post.position.set(sx, -0.35, sz);
        jettyGroup.add(post);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 8), ironMat);
        cap.position.set(sx, 0.58, sz);
        jettyGroup.add(cap);
      }
    }
    const bollardRope = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.036, 6, 10), ropeMat);
    bollardRope.rotation.x = Math.PI * 0.5;
    bollardRope.position.set(-0.95, 0.35, -3.4);
    jettyGroup.add(bollardRope);

    const jettyLamp = createCagedLantern(ironMat, lanternGlowMat, 0.9);
    jettyLamp.position.set(0.95, 0.85, -3.4);
    jettyGroup.add(jettyLamp);
    group.add(jettyGroup);

    const [jdX, jdZ] = localToWorldXZ(jettyX, jettyZ, 0.25, 0, -1.7);
    decks.push({
      x: jdX,
      z: jdZ,
      halfW: 1.15,
      halfD: 2.2,
      rotY: 0.25,
      topY: jettyY + 0.08,
    });

    const stoneCoords: Array<[number, number, number]> = [
      [CENTRAL_LAKE_X + 1.2, CENTRAL_LAKE_Z + 8.6, 0.95],
      [CENTRAL_LAKE_X + 3.2, CENTRAL_LAKE_Z + 7.9, 1.02],
      [CENTRAL_LAKE_X + 5.2, CENTRAL_LAKE_Z + 6.9, 0.92],
      [CENTRAL_LAKE_X + 7.1, CENTRAL_LAKE_Z + 5.6, 1.05],
      [CENTRAL_LAKE_X + 9.0, CENTRAL_LAKE_Z + 4.2, 0.96],
    ];
    for (let i = 0; i < stoneCoords.length; i++) {
      const [sx, sz, sr] = stoneCoords[i];
      const topY = WATER_LEVEL_LAKE + 0.38;
      const rock = new THREE.Mesh(
        tileCylinderUVs(new THREE.CylinderGeometry(sr * 0.85, sr * 1.08, 1.35, 8), sr, 1.35, 1.6),
        stoneMat,
      );
      rock.position.set(sx, topY - 0.67, sz);
      rock.rotation.y = i * 0.9;
      rock.receiveShadow = true;
      group.add(rock);
      const topSlab = new THREE.Mesh(
        tileCylinderUVs(new THREE.CylinderGeometry(sr * 0.78, sr * 0.86, 0.14, 8), sr * 0.82, 0.14, 1.4),
        pal.mossStone,
      );
      topSlab.position.set(sx, topY - 0.04, sz);
      topSlab.rotation.y = i * 0.9;
      topSlab.receiveShadow = true;
      group.add(topSlab);
      decks.push({
        x: sx,
        z: sz,
        halfW: sr * 0.92,
        halfD: sr * 0.92,
        rotY: 0,
        topY,
      });
    }
  }

  // 3) West Wind Valley Pond Suspension Bridge
  buildLakeSuspensionBridge(WEST_POND_X, WEST_POND_Z, WATER_LEVEL_VALLEY_POND, 0.16, 11.4, 19, 2.1);

  // 4) North Desert Oasis Sandstone Arch Bridge with parapet curbs & brazier pillars
  {
    const oaY = WATER_LEVEL_OASIS + 0.72;
    const rotY = -0.34;
    const og = new THREE.Group();
    og.position.set(NORTH_OASIS_X, oaY, NORTH_OASIS_Z);
    og.rotation.y = rotY;
    group.add(og);

    const spanHalf = 9.2;
    for (let i = -7; i <= 7; i++) {
      const t = i / 7.2;
      const archY = Math.cos(t * Math.PI * 0.5) * 0.85;
      const slab = new THREE.Mesh(makeArchBoxGeo(1.18, 0.26, 2.42, 1.5), sandstoneMat);
      slab.position.set(i * 1.18, archY - 0.12, 0);
      slab.rotation.z = -t * 0.12;
      slab.receiveShadow = true;
      slab.castShadow = true;
      og.add(slab);
      for (const rz of [-1.1, 1.1]) {
        const curbBlock = new THREE.Mesh(makeArchBoxGeo(1.06, 0.22, 0.18, 1.3), pal.stone);
        curbBlock.position.set(i * 1.18, archY + 0.08, rz);
        curbBlock.rotation.z = -t * 0.12;
        og.add(curbBlock);
      }
    }
    for (const sx of [-7.8, 7.8]) {
      const pier = new THREE.Mesh(makeArchBoxGeo(1.55, 2.25, 2.75, 1.6), sandstoneMat);
      pier.position.set(sx, -1.1, 0);
      og.add(pier);
      const pierTrim = new THREE.Mesh(makeArchBoxGeo(1.7, 0.22, 2.9, 1.5), pal.gold);
      pierTrim.position.set(sx, -0.05, 0);
      og.add(pierTrim);
      for (const rz of [-1.08, 1.08]) {
        const torchPost = new THREE.Mesh(makeArchBoxGeo(0.28, 1.45, 0.28, 1.2), sandstoneMat);
        torchPost.position.set(sx, 0.72, rz);
        og.add(torchPost);
        const brazier = createCagedLantern(ironMat, lanternGlowMat, 0.9);
        brazier.position.set(sx, 1.66, rz);
        og.add(brazier);
      }
    }
    decks.push({
      x: NORTH_OASIS_X,
      z: NORTH_OASIS_Z,
      halfW: spanHalf,
      halfD: 1.24,
      rotY,
      topY: oaY,
      archHeight: 0.85,
    });
  }

  const update = (elapsed: number, focusX = 0, focusZ = 0) => {
    for (let i = 0; i < swayPlanks.length; i++) {
      const sp = swayPlanks[i];
      if (Math.abs(focusX - sp.cx) > 65 || Math.abs(focusZ - sp.cz) > 65) continue;
      sp.mesh.position.y = sp.baseY + Math.sin(elapsed * 1.9 + sp.phase) * 0.03 * sp.weight;
      sp.mesh.rotation.x = Math.sin(elapsed * 1.6 + sp.phase * 0.7) * 0.024 * sp.weight;
    }
  };

  return { group, colliders, decks, update };
}

/**
 * Forest Landmark 1: Enterable Log Forest Ranger Lodge with sloped front porch stairs,
 * covered veranda, hinged wooden door, stone chimney, and cozy interior hearth/furniture.
 */
export function createForestRangerLodge(
  x: number,
  z: number,
  rotY = 0,
  textures?: ProceduralTexturePack,
): LandmarkBuildResult {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const pal = createArchMaterialPalette(textures);
  const logMat = pal.log;
  const plankMat = pal.plank;
  const trimMat = pal.darkTimber;
  const mossRoofMat = pal.roofTile.clone();
  mossRoofMat.color.setHex(0x4a7a4f);
  const stoneMat = pal.stone;
  const windowMat = pal.warmGlow;
  const ironMat = pal.iron;
  const hearthGlowMat = new THREE.MeshBasicMaterial({ color: 0xff9b38, fog: false });
  const rugMat = new THREE.MeshStandardMaterial({ color: 0x8c3a32, roughness: 0.95 });
  const shutterMat = pal.darkTimber;

  // Textured Ashlar Stone Foundation + Bevel Plinth + Interior Timber Floor & Front Veranda
  const foundation = new THREE.Mesh(makeArchBoxGeo(6.8, 0.44, 7.6, 1.5), stoneMat);
  foundation.position.set(0, 0.2, -0.2);
  group.add(foundation);
  const plinthCap = new THREE.Mesh(makeArchBoxGeo(6.95, 0.08, 7.75, 1.5), pal.slateStone);
  plinthCap.position.set(0, 0.4, -0.2);
  group.add(plinthCap);

  const floorDeck = new THREE.Mesh(makeArchBoxGeo(6.4, 0.08, 7.2, 1.4), plankMat);
  floorDeck.position.set(0, 0.43, -0.2);
  group.add(floorDeck);

  // Sloped porch ramp stairs with side stringer curbs (+Z = 3.4 -> 4.9)
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(makeArchBoxGeo(2.2, 0.12, 0.4, 1.2), plankMat);
    step.position.set(0, 0.08 + (3 - i) * 0.1, 3.58 + i * 0.36);
    group.add(step);
  }
  for (const sx of [-1.12, 1.12]) {
    const stringer = new THREE.Mesh(makeArchBoxGeo(0.12, 0.22, 1.48, 1.2), trimMat);
    stringer.position.set(sx, 0.24, 4.12);
    stringer.rotation.x = 0.27;
    group.add(stringer);
  }

  // Hollow Saddle-Notched Log Cabin Walls (with protruding corner log joinery!)
  const buildLogWallCourse = (w: number, h: number, lx: number, lz: number, ry = 0, overhang = 0.26) => {
    const wallGroup = new THREE.Group();
    wallGroup.position.set(lx, 0.46, lz);
    wallGroup.rotation.y = ry;
    const logs = Math.max(2, Math.round(h / 0.34));
    for (let i = 0; i < logs; i++) {
      const len = w + overhang;
      const log = new THREE.Mesh(
        tileCylinderUVs(new THREE.CylinderGeometry(0.17, 0.18, len, 9), 0.175, len, 1.4),
        logMat,
      );
      log.rotation.z = Math.PI / 2;
      log.position.y = 0.18 + i * 0.33;
      wallGroup.add(log);
    }
    group.add(wallGroup);
  };

  buildLogWallCourse(5.8, 2.8, 0, -3.45, 0, 0.45); // Back wall
  buildLogWallCourse(4.9, 2.8, -2.85, -1.0, Math.PI / 2, 0.45); // Left wall
  buildLogWallCourse(4.9, 2.8, 2.85, -1.0, Math.PI / 2, 0.45); // Right wall
  buildLogWallCourse(2.15, 2.8, -1.9, 1.45, 0, 0.18);
  buildLogWallCourse(2.15, 2.8, 1.9, 1.45, 0, 0.18);
  const lintel = new THREE.Mesh(makeArchBoxGeo(1.75, 0.65, 0.34, 1.4), logMat);
  lintel.position.set(0, 2.95, 1.45);
  group.add(lintel);

  // Carved timber door surround
  for (const dx of [-0.82, 0.82]) {
    const jamb = new THREE.Mesh(makeArchBoxGeo(0.16, 2.25, 0.38, 1.3), trimMat);
    jamb.position.set(dx, 1.56, 1.45);
    group.add(jamb);
  }

  // Mullioned glowing windows with shutters on side & front walls
  for (const sx of [-2.96, 2.96]) {
    const win = createMullionedWindow(1.15, 0.9, trimMat, windowMat, stoneMat, shutterMat);
    win.rotation.y = sx < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    win.position.set(sx, 1.85, -1.0);
    group.add(win);
  }
  for (const fx of [-1.9, 1.9]) {
    const win = createMullionedWindow(0.86, 0.78, trimMat, windowMat, stoneMat, shutterMat);
    win.position.set(fx, 1.85, 1.6);
    group.add(win);
  }

  // Front porch timber pillars with stone footing collars, balustrade & diagonal knee-braces
  for (const px of [-2.85, -1.05, 1.05, 2.85]) {
    const footing = new THREE.Mesh(makeArchBoxGeo(0.38, 0.22, 0.38, 1.2), pal.slateStone);
    footing.position.set(px, 0.55, 3.25);
    group.add(footing);
    const post = new THREE.Mesh(
      tileCylinderUVs(new THREE.CylinderGeometry(0.13, 0.15, 2.75, 9), 0.14, 2.75, 1.4),
      logMat,
    );
    post.position.set(px, 1.88, 3.25);
    group.add(post);
  }
  const porchHeader = new THREE.Mesh(makeArchBoxGeo(6.0, 0.22, 0.24, 1.5), trimMat);
  porchHeader.position.set(0, 3.22, 3.25);
  group.add(porchHeader);

  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(makeArchBoxGeo(1.85, 0.12, 0.14, 1.3), trimMat);
    rail.position.set(side * 1.95, 1.28, 3.25);
    group.add(rail);
    for (let b = -0.6; b <= 0.65; b += 0.4) {
      const bal = new THREE.Mesh(makeArchBoxGeo(0.08, 0.82, 0.08, 1.0), plankMat);
      bal.position.set(side * 1.95 + b, 0.86, 3.25);
      group.add(bal);
    }
  }

  // Gable attic wall triangles + bargeboard trim
  for (const gz of [-3.45, 3.25]) {
    const gable = new THREE.Mesh(makeGableTriangleGeo(5.9, 1.95, 0.26, 1.5), logMat);
    gable.position.set(0, 3.22, gz);
    group.add(gable);
    for (const side of [-1, 1]) {
      const barge = new THREE.Mesh(makeArchBoxGeo(4.25, 0.18, 0.16, 1.4), trimMat);
      barge.position.set(side * 1.72, 4.18, gz + (gz > 0 ? 0.12 : -0.12));
      barge.rotation.z = -side * 0.56;
      group.add(barge);
    }
  }

  // Pitched mossy forest shingle roof + exposed rafter tails + sculpted ridge beam & finials
  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(makeArchBoxGeo(4.32, 0.22, 8.35, 1.5), mossRoofMat);
    slope.position.set(side * 1.72, 4.18, -0.05);
    slope.rotation.z = -side * 0.56;
    group.add(slope);
    for (let rz = -3.4; rz <= 3.5; rz += 1.35) {
      const rafter = new THREE.Mesh(makeArchBoxGeo(0.68, 0.12, 0.12, 1.2), trimMat);
      rafter.position.set(side * 3.18, 3.2, rz);
      rafter.rotation.z = -side * 0.56;
      group.add(rafter);
    }
  }
  const ridge = new THREE.Mesh(makeArchBoxGeo(0.38, 0.34, 8.48, 1.4), trimMat);
  ridge.position.set(0, 5.26, -0.05);
  group.add(ridge);
  for (const fz of [-4.1, 4.0]) {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 4), trimMat);
    finial.rotation.y = Math.PI * 0.25;
    finial.position.set(0, 5.52, fz);
    group.add(finial);
  }

  // Multi-part Tapered Stone Chimney with cap & iron flue
  const chimneyBase = new THREE.Mesh(makeArchBoxGeo(1.16, 3.6, 1.16, 1.4), stoneMat);
  chimneyBase.position.set(-2.15, 2.0, -2.55);
  group.add(chimneyBase);
  const chimneyTop = new THREE.Mesh(makeArchBoxGeo(0.88, 2.2, 0.88, 1.3), stoneMat);
  chimneyTop.position.set(-2.15, 4.85, -2.55);
  group.add(chimneyTop);
  const chimneyCap = new THREE.Mesh(makeArchBoxGeo(1.06, 0.16, 1.06, 1.2), pal.slateStone);
  chimneyCap.position.set(-2.15, 5.98, -2.55);
  group.add(chimneyCap);
  const chimneyFlue = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.36, 8), ironMat);
  chimneyFlue.position.set(-2.15, 6.2, -2.55);
  group.add(chimneyFlue);

  // Hinged interactive paneled door at z = 1.45
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.76, 0.46, 1.45);
  const doorLeaf = createPaneledDoorLeaf(1.52, 2.15, plankMat, trimMat, ironMat);
  doorLeaf.position.set(0.76, 1.08, 0);
  doorPivot.add(doorLeaf);
  group.add(doorPivot);

  // Interior furnishings: bordered rug, ranger desk with lantern/map, stone fireplace surround & cot
  const rug = new THREE.Mesh(makeArchBoxGeo(2.6, 0.04, 2.8, 1.4), rugMat);
  rug.position.set(0.15, 0.49, -1.0);
  group.add(rug);
  const desk = new THREE.Mesh(makeArchBoxGeo(1.5, 0.72, 0.75, 1.2), plankMat);
  desk.position.set(1.75, 0.82, -2.4);
  group.add(desk);
  const deskLantern = createCagedLantern(ironMat, windowMat, 0.55);
  deskLantern.position.set(2.15, 1.32, -2.4);
  group.add(deskLantern);
  const mapRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.48, 8), new THREE.MeshStandardMaterial({ color: 0xf4ebd9, roughness: 0.88 }));
  mapRoll.rotation.z = Math.PI * 0.5;
  mapRoll.rotation.y = 0.22;
  mapRoll.position.set(1.5, 1.24, -2.38);
  group.add(mapRoll);
  const deskChair = new THREE.Mesh(makeArchBoxGeo(0.48, 0.44, 0.48, 1.0), trimMat);
  deskChair.position.set(1.65, 0.69, -1.72);
  group.add(deskChair);

  // Stone hearth cheeks + firewood stack around fireCore
  for (const hx of [-2.05, -1.05]) {
    const cheek = new THREE.Mesh(makeArchBoxGeo(0.28, 0.92, 0.82, 1.2), stoneMat);
    cheek.position.set(hx, 0.92, -2.55);
    group.add(cheek);
  }
  const hearthSlab = new THREE.Mesh(makeArchBoxGeo(1.36, 0.1, 1.08, 1.2), pal.slateStone);
  hearthSlab.position.set(-1.55, 0.51, -2.48);
  group.add(hearthSlab);
  const hearthMantel = new THREE.Mesh(makeArchBoxGeo(1.36, 0.16, 0.92, 1.2), trimMat);
  hearthMantel.position.set(-1.55, 1.42, -2.55);
  group.add(hearthMantel);
  const fireCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), hearthGlowMat);
  fireCore.position.set(-1.55, 0.8, -2.55);
  group.add(fireCore);

  // Ranger's cozy wooden cot with wool blanket & pillow along right wall
  const cotFrame = new THREE.Mesh(makeArchBoxGeo(0.95, 0.3, 1.65, 1.2), trimMat);
  cotFrame.position.set(2.12, 0.62, -0.55);
  group.add(cotFrame);
  const cotMattress = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 1.52), new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.9 }));
  cotMattress.position.set(2.12, 0.82, -0.55);
  group.add(cotMattress);
  const cotBlanket = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 1.02), new THREE.MeshStandardMaterial({ color: 0x3b6e4c, roughness: 0.92 }));
  cotBlanket.position.set(2.12, 0.83, -0.3);
  group.add(cotBlanket);
  const cotPillow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.32), new THREE.MeshStandardMaterial({ color: 0xfef7ea, roughness: 0.88 }));
  cotPillow.position.set(2.12, 0.92, -1.12);
  group.add(cotPillow);

  // Warm interior hanging ceiling lantern
  const intLodgeLantern = createCagedLantern(ironMat, windowMat, 0.92);
  intLodgeLantern.position.set(0, 2.95, -0.95);
  group.add(intLodgeLantern);

  const porchLantern = createCagedLantern(ironMat, hearthGlowMat, 0.9);
  porchLantern.position.set(1.05, 2.75, 3.38);
  group.add(porchLantern);

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  const colliders: StaticCollider[] = [];
  const addCol = (lx: number, lz: number, hw: number, hd: number): StaticBoxCollider => {
    const [wx, wz] = localToWorldXZ(x, z, rotY, lx, lz);
    const box: StaticBoxCollider = { shape: 'box', x: wx, z: wz, halfW: hw, halfD: hd, rotY };
    colliders.push(box);
    return box;
  };
  addCol(0, -3.45, 3.0, 0.24);
  addCol(-2.85, -1.0, 0.24, 2.45);
  addCol(2.85, -1.0, 0.24, 2.45);
  addCol(-1.9, 1.45, 1.08, 0.24);
  addCol(1.9, 1.45, 1.08, 0.24);
  const doorCol = addCol(0, 1.45, 0.8, 0.2);
  addCol(1.75, -2.4, 0.76, 0.38);
  addCol(-2.0, -2.55, 0.65, 0.58);
  for (const px of [-2.85, -1.05, 1.05, 2.85]) {
    const [wx, wz] = localToWorldXZ(x, z, rotY, px, 3.25);
    colliders.push({ shape: 'circle', x: wx, z: wz, radius: 0.24 });
  }

  const [deckWx, deckWz] = localToWorldXZ(x, z, rotY, 0, -0.2);
  const [rampWx, rampWz] = localToWorldXZ(x, z, rotY, 0, 4.1);
  const [doorWx, doorWz] = localToWorldXZ(x, z, rotY, 0, 1.45);

  return {
    group,
    colliders,
    decks: [
      { x: deckWx, z: deckWz, halfW: 3.15, halfD: 3.55, rotY, topY: y + 0.46 },
      {
        x: rampWx,
        z: rampWz,
        halfW: 0.8,
        halfD: 1.15,
        rotY: rotY + Math.PI * 0.5,
        topY: y + 0.24,
        slopeX: 0.22,
      },
    ],
    doors: [
      {
        id: 'forest_ranger_lodge_door',
        label: '숲 감시초소 산장 문',
        x: doorWx,
        z: doorWz,
        pivot: doorPivot,
        isOpen: false,
        targetAngle: 0,
        closedCollider: doorCol,
      },
    ],
  };
}

/**
 * Forest Landmark 2: Giant Ancient Oak Canopy Treehouse Complex with walkable timber
 * access ramp, elevated wooden deck platform, treehouse hut, and hanging lanterns.
 */
export function createForestTreehouseComplex(
  x: number,
  z: number,
  rotY = 0,
  textures?: ProceduralTexturePack,
): LandmarkBuildResult {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const pal = createArchMaterialPalette(textures);
  const barkMat = pal.log;
  const plankMat = pal.plank;
  const railMat = pal.darkTimber;
  const ironMat = pal.iron;
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6b36, roughness: 0.86 });
  const roofShingleMat = pal.roofTile.clone();
  roofShingleMat.color.setHex(0x3f7c46);
  const lanternMat = pal.warmGlow;

  // Giant ancient oak trunk + flared gnarled roots + major support limbs
  const trunk = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(1.08, 1.58, 11.2, 12), 1.32, 11.2, 1.8),
    barkMat,
  );
  trunk.position.set(-1.3, 5.4, -1.1);
  group.add(trunk);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const root = new THREE.Mesh(makeArchBoxGeo(0.62, 1.35, 2.25, 1.4), barkMat);
    root.position.set(-1.3 + Math.sin(a) * 1.45, 0.55, -1.1 + Math.cos(a) * 1.45);
    root.rotation.y = a;
    root.rotation.x = 0.25;
    group.add(root);
  }
  // Branching limbs under the elevated canopy deck
  for (const [bx, bz, ry, rz] of [
    [0.2, -0.5, 0.4, -0.78],
    [-0.2, 0.6, -0.5, -0.72],
  ] as const) {
    const limb = new THREE.Mesh(
      tileCylinderUVs(new THREE.CylinderGeometry(0.24, 0.36, 3.2, 8), 0.3, 3.2, 1.4),
      barkMat,
    );
    limb.position.set(bx, 2.1, bz);
    limb.rotation.y = ry;
    limb.rotation.z = rz;
    group.add(limb);
  }

  // Lush high canopy crown
  const canopyOffsets: Array<[number, number, number, number]> = [
    [-1.3, 9.6, -1.1, 4.4],
    [1.8, 8.8, -1.6, 3.2],
    [-3.4, 8.6, 1.1, 3.1],
    [-0.4, 9.1, 2.2, 3.0],
    [-1.6, 11.0, -0.5, 3.4],
  ];
  for (const [cx, cy, cz, cr] of canopyOffsets) {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(cr, 1), leafMat);
    crown.position.set(cx, cy, cz);
    crown.scale.set(1.15, 0.68, 1.15);
    group.add(crown);
  }

  // Elevated Canopy Deck at y + 3.1 with fascia trim beams & UV-tiled oak decking
  const deckY = 3.1;
  const deckSlab = new THREE.Mesh(makeArchBoxGeo(6.2, 0.22, 5.8, 1.4), plankMat);
  deckSlab.position.set(0.3, deckY - 0.11, -0.2);
  group.add(deckSlab);
  const deckFascia = new THREE.Mesh(makeArchBoxGeo(6.34, 0.18, 5.94, 1.5), railMat);
  deckFascia.position.set(0.3, deckY - 0.22, -0.2);
  group.add(deckFascia);

  // Corner support stilts with diagonal bracing & balustrade corner newels
  for (const [px, pz] of [
    [-2.5, 2.4],
    [3.1, 2.4],
    [3.1, -2.8],
    [-2.5, -2.8],
  ] as const) {
    const stilt = new THREE.Mesh(
      tileCylinderUVs(new THREE.CylinderGeometry(0.18, 0.22, deckY + 0.4, 10), 0.2, deckY + 0.4, 1.4),
      barkMat,
    );
    stilt.position.set(px, deckY * 0.5 - 0.1, pz);
    group.add(stilt);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.42), ironMat);
    collar.position.set(px, 0.15, pz);
    group.add(collar);
    const railPost = new THREE.Mesh(makeArchBoxGeo(0.18, 1.05, 0.18, 1.2), railMat);
    railPost.position.set(px, deckY + 0.52, pz);
    group.add(railPost);
  }

  // Full Balustrade Railings with vertical balusters around deck perimeter
  const addBalustrade = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ry = Math.atan2(dx, dz);
    const rail = new THREE.Mesh(makeArchBoxGeo(0.12, 0.12, len, 1.3), railMat);
    rail.position.set((x1 + x2) * 0.5, deckY + 0.92, (z1 + z2) * 0.5);
    rail.rotation.y = ry;
    group.add(rail);
    const count = Math.max(2, Math.floor(len / 0.58));
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const bal = new THREE.Mesh(makeArchBoxGeo(0.08, 0.86, 0.08, 1.0), plankMat);
      bal.position.set(THREE.MathUtils.lerp(x1, x2, t), deckY + 0.44, THREE.MathUtils.lerp(z1, z2, t));
      group.add(bal);
    }
  };
  addBalustrade(-2.5, -2.8, 3.1, -2.8);
  addBalustrade(-2.5, -2.8, -2.5, 2.4);
  addBalustrade(3.1, -2.8, 3.1, 2.4);
  addBalustrade(-2.5, 2.4, 0.85, 2.4);

  // Sloped timber stairway ramp along +Z with textured treads, stringers & handrails
  const rampSteps = 12;
  for (let i = 0; i < rampSteps; i++) {
    const t = i / (rampSteps - 1);
    const sz = 7.7 - t * 5.2;
    const sy = 0.24 + t * (deckY - 0.24);
    const tread = new THREE.Mesh(makeArchBoxGeo(1.8, 0.14, 0.56, 1.2), plankMat);
    tread.position.set(1.9, sy - 0.07, sz);
    group.add(tread);
  }
  for (const rx of [1.05, 2.75]) {
    const stringer = new THREE.Mesh(makeArchBoxGeo(0.14, 0.26, 6.2, 1.4), railMat);
    stringer.position.set(rx, deckY * 0.5, 5.1);
    stringer.rotation.x = Math.atan2(deckY, 5.4);
    group.add(stringer);
    const handRail = new THREE.Mesh(makeArchBoxGeo(0.1, 0.1, 6.2, 1.4), railMat);
    handRail.position.set(rx, deckY * 0.5 + 0.92, 5.1);
    handRail.rotation.x = Math.atan2(deckY, 5.4);
    group.add(handRail);
    for (const u of [0.08, 0.5, 0.92]) {
      const sz = 7.7 - u * 5.2;
      const sy = 0.24 + u * (deckY - 0.24);
      const hp = new THREE.Mesh(makeArchBoxGeo(0.11, 0.95, 0.11, 1.0), railMat);
      hp.position.set(rx, sy + 0.45, sz);
      group.add(hp);
    }
  }

  // Detailed Canopy Cabin Hut with enterable front doorway, hinged interactive door,
  // mullioned window, gabled shingle roof & cozy furnished treehouse interior
  const hutLocalX = 1.35;
  const hutLocalZ = -1.05;
  const hutGroup = new THREE.Group();
  hutGroup.position.set(hutLocalX, deckY, hutLocalZ);
  const hBack = new THREE.Mesh(makeArchBoxGeo(2.9, 2.35, 0.18, 1.4), plankMat);
  hBack.position.set(0, 1.18, -1.25);
  hutGroup.add(hBack);
  for (const sx of [-1.36, 1.36]) {
    const sideW = new THREE.Mesh(makeArchBoxGeo(0.18, 2.35, 2.6, 1.4), plankMat);
    sideW.position.set(sx, 1.18, 0);
    hutGroup.add(sideW);
    for (const sz of [-1.25, 1.25]) {
      const cPost = new THREE.Mesh(makeArchBoxGeo(0.24, 2.42, 0.24, 1.3), railMat);
      cPost.position.set(sx, 1.2, sz);
      hutGroup.add(cPost);
    }
  }
  // Front wall split around central 1.16m doorway (x in [-0.58, 0.58])
  for (const fx of [-0.96, 0.96]) {
    const frontSeg = new THREE.Mesh(makeArchBoxGeo(0.84, 2.35, 0.18, 1.4), plankMat);
    frontSeg.position.set(fx, 1.18, 1.25);
    hutGroup.add(frontSeg);
  }
  const hutHeader = new THREE.Mesh(makeArchBoxGeo(1.24, 0.44, 0.2, 1.4), railMat);
  hutHeader.position.set(0, 2.13, 1.25);
  hutGroup.add(hutHeader);
  for (const dx of [-0.58, 0.58]) {
    const jamb = new THREE.Mesh(makeArchBoxGeo(0.12, 1.94, 0.24, 1.2), railMat);
    jamb.position.set(dx, 0.97, 1.25);
    hutGroup.add(jamb);
  }
  // Hinged interactive treehouse door pivoted at (-0.54, 0, 1.25)
  const hutDoorPivot = new THREE.Group();
  hutDoorPivot.position.set(-0.54, 0, 1.25);
  const hutDoorLeaf = createPaneledDoorLeaf(1.08, 1.9, plankMat, railMat, ironMat);
  hutDoorLeaf.position.set(0.54, 0.95, 0);
  hutDoorPivot.add(hutDoorLeaf);
  hutGroup.add(hutDoorPivot);

  const hutWin = createMullionedWindow(0.84, 0.72, railMat, lanternMat, railMat);
  hutWin.rotation.y = -Math.PI * 0.5;
  hutWin.position.set(-1.46, 1.35, 0);
  hutGroup.add(hutWin);

  // Cozy Canopy Hut Interior Furnishings
  const hutRugMat = new THREE.MeshStandardMaterial({ color: 0x3b7a6c, roughness: 0.94 });
  const hutClothMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.88 });
  const hutRug = new THREE.Mesh(makeArchBoxGeo(1.56, 0.03, 1.42, 1.2), hutRugMat);
  hutRug.position.set(0, 0.025, 0.05);
  hutGroup.add(hutRug);

  const hutCot = new THREE.Mesh(makeArchBoxGeo(0.76, 0.26, 1.35, 1.1), railMat);
  hutCot.position.set(-0.84, 0.14, -0.35);
  hutGroup.add(hutCot);
  const hutBlanket = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.92), hutRugMat);
  hutBlanket.position.set(-0.84, 0.3, -0.18);
  hutGroup.add(hutBlanket);
  const hutPillow = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.28), hutClothMat);
  hutPillow.position.set(-0.84, 0.32, -0.82);
  hutGroup.add(hutPillow);

  const hutTableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12), plankMat);
  hutTableTop.position.set(0.74, 0.62, -0.45);
  hutGroup.add(hutTableTop);
  const hutTableStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.58, 8), railMat);
  hutTableStem.position.set(0.74, 0.3, -0.45);
  hutGroup.add(hutTableStem);
  const hutTableLantern = createCagedLantern(ironMat, lanternMat, 0.45);
  hutTableLantern.position.set(0.74, 0.78, -0.45);
  hutGroup.add(hutTableLantern);
  const hutStool = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.38, 10), plankMat);
  hutStool.position.set(0.66, 0.2, 0.18);
  hutGroup.add(hutStool);
  const hutChest = new THREE.Mesh(makeArchBoxGeo(0.62, 0.38, 0.42, 1.0), plankMat);
  hutChest.position.set(0.78, 0.2, -0.94);
  hutGroup.add(hutChest);
  const hutIntLamp = createCagedLantern(ironMat, lanternMat, 0.72);
  hutIntLamp.position.set(0, 2.25, -0.15);
  hutGroup.add(hutIntLamp);

  // Gabled shingle roof with gable triangles & ridge beam
  for (const gz of [-1.25, 1.25]) {
    const gable = new THREE.Mesh(makeGableTriangleGeo(2.9, 1.15, 0.18, 1.4), plankMat);
    gable.position.set(0, 2.35, gz);
    hutGroup.add(gable);
  }
  for (const side of [-1, 1]) {
    const roofSlope = new THREE.Mesh(makeArchBoxGeo(2.1, 0.16, 3.2, 1.4), roofShingleMat);
    roofSlope.position.set(side * 0.88, 2.9, 0);
    roofSlope.rotation.z = -side * 0.62;
    hutGroup.add(roofSlope);
  }
  const hRidge = new THREE.Mesh(makeArchBoxGeo(0.22, 0.22, 3.3, 1.3), railMat);
  hRidge.position.set(0, 3.52, 0);
  hutGroup.add(hRidge);

  const hutLantern = createCagedLantern(ironMat, lanternMat, 0.85);
  hutLantern.position.set(-1.12, 2.12, 1.38);
  hutGroup.add(hutLantern);
  group.add(hutGroup);

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  const colliders: StaticCollider[] = [];
  const [trunkWx, trunkWz] = localToWorldXZ(x, z, rotY, -1.3, -1.1);
  colliders.push({ shape: 'circle', x: trunkWx, z: trunkWz, radius: 1.42 });
  for (const [px, pz] of [
    [-2.5, 2.4],
    [3.1, 2.4],
    [3.1, -2.8],
    [-2.5, -2.8],
  ] as const) {
    const [wx, wz] = localToWorldXZ(x, z, rotY, px, pz);
    colliders.push({ shape: 'circle', x: wx, z: wz, radius: 0.25 });
  }

  // Elevated canopy hut wall colliders (minY prevents blocking forest floor below deck!)
  const addHutCol = (lx: number, lz: number, hw: number, hd: number): StaticBoxCollider => {
    const [wx, wz] = localToWorldXZ(x, z, rotY, hutLocalX + lx, hutLocalZ + lz);
    const box: StaticBoxCollider = {
      shape: 'box',
      x: wx,
      z: wz,
      halfW: hw,
      halfD: hd,
      rotY,
      minY: y + deckY - 0.35,
    };
    colliders.push(box);
    return box;
  };
  addHutCol(0, -1.25, 1.48, 0.16);
  addHutCol(-1.36, 0, 0.16, 1.32);
  addHutCol(1.36, 0, 0.16, 1.32);
  addHutCol(-0.96, 1.25, 0.45, 0.16);
  addHutCol(0.96, 1.25, 0.45, 0.16);
  const hutDoorCol = addHutCol(0, 1.25, 0.62, 0.16);

  const [hutDoorWx, hutDoorWz] = localToWorldXZ(x, z, rotY, hutLocalX, hutLocalZ + 1.25);
  const [deckWx, deckWz] = localToWorldXZ(x, z, rotY, 0.3, -0.2);
  const [rampWx, rampWz] = localToWorldXZ(x, z, rotY, 1.9, 5.15);

  return {
    group,
    colliders,
    decks: [
      { x: deckWx, z: deckWz, halfW: 3.1, halfD: 2.9, rotY, topY: y + deckY },
      {
        x: rampWx,
        z: rampWz,
        halfW: 2.75,
        halfD: 0.96,
        rotY: rotY + Math.PI * 0.5,
        topY: y + deckY * 0.5 + 0.05,
        slopeX: deckY * 0.5,
      },
    ],
    doors: [
      {
        id: 'forest_treehouse_hut_door',
        label: '트리하우스 오두막 문',
        x: hutDoorWx,
        y: y + deckY,
        z: hutDoorWz,
        pivot: hutDoorPivot,
        isOpen: false,
        targetAngle: 0,
        closedCollider: hutDoorCol,
      },
    ],
  };
}

/**
 * Forest Landmark 3: Mossy Stone Ancient Elven Forest Shrine Pavilion with stepped
 * walkable stone dais, 6 vine-wrapped columns, hipped emerald roof, and glowing crystal altar.
 */
export function createForestElvenShrine(
  x: number,
  z: number,
  rotY = 0,
  textures?: ProceduralTexturePack,
): LandmarkBuildResult {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const pal = createArchMaterialPalette(textures);
  const stoneMat = pal.stone;
  const mossMat = pal.mossStone;
  const roofMat = pal.roofTile.clone();
  roofMat.color.setHex(0x2d7a61);
  const trimGoldMat = pal.gold;
  const ironMat = pal.iron;
  const spiritCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x6ef7b2,
    emissive: 0x20d68c,
    emissiveIntensity: 1.3,
    roughness: 0.16,
    metalness: 0.22,
  });

  // Two-tier carved octagonal stone plinth with inlaid gold ring molding (walkable dais top at y + 0.46)
  const plinth1 = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(4.65, 5.05, 0.24, 8), 4.8, 0.24, 1.8),
    stoneMat,
  );
  plinth1.position.y = 0.12;
  group.add(plinth1);
  const plinth2 = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(3.82, 4.15, 0.24, 8), 4.0, 0.24, 1.7),
    mossMat,
  );
  plinth2.position.y = 0.34;
  group.add(plinth2);
  const daisRing = new THREE.Mesh(new THREE.TorusGeometry(3.58, 0.05, 6, 8), trimGoldMat);
  daisRing.rotation.x = Math.PI * 0.5;
  daisRing.position.y = 0.47;
  group.add(daisRing);

  const colliders: StaticCollider[] = [];
  // 6 fluted classical vine columns with stepped bases, capitals & architrave beams
  const colPositions: Array<[number, number]> = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const cx = Math.cos(a) * 3.1;
    const cz = Math.sin(a) * 3.1;
    colPositions.push([cx, cz]);

    const colBase = new THREE.Mesh(makeArchBoxGeo(0.72, 0.24, 0.72, 1.3), mossMat);
    colBase.position.set(cx, 0.56, cz);
    colBase.rotation.y = -a;
    group.add(colBase);

    const col = new THREE.Mesh(
      tileCylinderUVs(new THREE.CylinderGeometry(0.24, 0.28, 3.4, 12), 0.26, 3.4, 1.4),
      stoneMat,
    );
    col.position.set(cx, 2.32, cz);
    group.add(col);

    const capital = new THREE.Mesh(makeArchBoxGeo(0.74, 0.26, 0.74, 1.3), trimGoldMat);
    capital.position.set(cx, 4.08, cz);
    capital.rotation.y = -a;
    group.add(capital);

    const vineRing = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.065, 6, 12), mossMat);
    vineRing.position.set(cx, 1.55 + (i % 2) * 0.7, cz);
    vineRing.rotation.x = Math.PI * 0.5;
    group.add(vineRing);

    const [wx, wz] = localToWorldXZ(x, z, rotY, cx, cz);
    colliders.push({ shape: 'circle', x: wx, z: wz, radius: 0.34 });
  }
  // Architrave ring linking the 6 columns
  for (let i = 0; i < 6; i++) {
    const [x1, z1] = colPositions[i];
    const [x2, z2] = colPositions[(i + 1) % 6];
    const len = Math.hypot(x2 - x1, z2 - z1);
    const beam = new THREE.Mesh(makeArchBoxGeo(0.32, 0.34, len, 1.4), stoneMat);
    beam.position.set((x1 + x2) * 0.5, 4.3, (z1 + z2) * 0.5);
    beam.rotation.y = Math.atan2(x2 - x1, z2 - z1);
    group.add(beam);
  }

  // Two-tier ornate hipped emerald sanctuary roof + gilded hip ribs & crystal finial
  const lowerRoof = new THREE.Mesh(
    tileCylinderUVs(new THREE.ConeGeometry(4.65, 1.55, 6), 4.65, 1.55, 1.8),
    roofMat,
  );
  lowerRoof.position.y = 5.15;
  group.add(lowerRoof);
  const cupolaNeck = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(2.1, 2.2, 0.45, 6), 2.1, 0.45, 1.5),
    trimGoldMat,
  );
  cupolaNeck.position.y = 5.65;
  group.add(cupolaNeck);
  const upperRoof = new THREE.Mesh(
    tileCylinderUVs(new THREE.ConeGeometry(2.45, 1.45, 6), 2.45, 1.45, 1.6),
    roofMat,
  );
  upperRoof.position.y = 6.55;
  group.add(upperRoof);
  const finialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.28, 6), trimGoldMat);
  finialBase.position.y = 7.32;
  group.add(finialBase);
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), spiritCrystalMat);
  finial.position.y = 7.72;
  group.add(finial);

  // Ornate Central Forest Spirit Crystal Altar
  const altarBase = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(0.88, 1.04, 0.24, 8), 0.96, 0.24, 1.3),
    mossMat,
  );
  altarBase.position.y = 0.56;
  group.add(altarBase);
  const altar = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(0.64, 0.82, 0.86, 8), 0.72, 0.86, 1.3),
    stoneMat,
  );
  altar.position.y = 1.08;
  group.add(altar);
  const altarGold = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.68, 0.1, 8), trimGoldMat);
  altarGold.position.y = 1.54;
  group.add(altarGold);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 0), spiritCrystalMat);
  crystal.scale.set(0.85, 1.35, 0.85);
  crystal.position.y = 2.25;
  group.add(crystal);
  const [alWx, alWz] = localToWorldXZ(x, z, rotY, 0, 0);
  colliders.push({ shape: 'circle', x: alWx, z: alWz, radius: 0.82 });

  // Interior Sanctuary Stone Benches, Rear Spirit Braziers & Tome Lectern
  for (const bx of [-1.88, 1.88]) {
    const sBench = new THREE.Mesh(makeArchBoxGeo(0.52, 0.36, 1.38, 1.2), mossMat);
    sBench.position.set(bx, 0.64, 0.15);
    group.add(sBench);
  }
  for (const [rx, rz] of [
    [-1.45, -1.75],
    [1.45, -1.75],
  ] as const) {
    const brazierBase = new THREE.Mesh(makeArchBoxGeo(0.36, 0.72, 0.36, 1.1), stoneMat);
    brazierBase.position.set(rx, 0.82, rz);
    group.add(brazierBase);
    const brazierOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), spiritCrystalMat);
    brazierOrb.position.set(rx, 1.32, rz);
    group.add(brazierOrb);
  }
  const lectern = new THREE.Mesh(makeArchBoxGeo(0.56, 0.92, 0.42, 1.1), stoneMat);
  lectern.position.set(0, 0.92, -1.88);
  group.add(lectern);
  const tome = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.32), trimGoldMat);
  tome.position.set(0, 1.42, -1.85);
  tome.rotation.x = 0.25;
  group.add(tome);

  // Outer sculpted stone spirit-lantern shrines flanking approach
  for (const sx of [-2.4, 2.4]) {
    const post = new THREE.Mesh(makeArchBoxGeo(0.46, 1.32, 0.46, 1.2), mossMat);
    post.position.set(sx, 0.68, 4.35);
    group.add(post);
    const lanternCage = createCagedLantern(ironMat, spiritCrystalMat, 1.05);
    lanternCage.position.set(sx, 1.6, 4.35);
    group.add(lanternCage);
    const [lx, lz] = localToWorldXZ(x, z, rotY, sx, 4.35);
    colliders.push({ shape: 'circle', x: lx, z: lz, radius: 0.38 });
  }

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  return {
    group,
    colliders,
    decks: [{ x, z, halfW: 3.7, halfD: 3.7, rotY, topY: y + 0.46 }],
  };
}

/**
 * Forest Landmark 4: Two-Story Forest Timber Watchtower with sloped climbing ramp +
 * elevated lookout platform, paired beside an open Hexagonal Forest Gazebo & Campfire.
 */
export function createForestWatchtowerGazebo(
  x: number,
  z: number,
  rotY = 0,
  textures?: ProceduralTexturePack,
): LandmarkBuildResult {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const pal = createArchMaterialPalette(textures);
  const timberMat = pal.darkTimber;
  const plankMat = pal.plank;
  const roofMat = pal.roofTile.clone();
  roofMat.color.setHex(0x4a7343);
  const stoneMat = pal.stone;
  const ironMat = pal.iron;
  const goldMat = pal.gold;
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xffa640, fog: false });

  const colliders: StaticCollider[] = [];
  const decks: WalkableDeck[] = [];

  // 1) Watchtower (centered at local (-2.4, 0), elevated lookout deck at y + 2.8)
  const twX = -2.4;
  const twY = 2.8;
  const towerFloor = new THREE.Mesh(makeArchBoxGeo(3.55, 0.22, 3.55, 1.4), plankMat);
  towerFloor.position.set(twX, twY - 0.11, 0);
  group.add(towerFloor);
  const towerTrim = new THREE.Mesh(makeArchBoxGeo(3.68, 0.18, 3.68, 1.4), timberMat);
  towerTrim.position.set(twX, twY - 0.24, 0);
  group.add(towerTrim);

  for (const [px, pz] of [
    [-1.55, -1.55],
    [1.55, -1.55],
    [-1.55, 1.55],
    [1.55, 1.55],
  ] as const) {
    const footing = new THREE.Mesh(makeArchBoxGeo(0.44, 0.24, 0.44, 1.2), pal.slateStone);
    footing.position.set(twX + px, 0.12, pz);
    group.add(footing);
    const leg = new THREE.Mesh(
      tileCylinderUVs(new THREE.CylinderGeometry(0.16, 0.2, 5.65, 10), 0.18, 5.65, 1.4),
      timberMat,
    );
    leg.position.set(twX + px, 2.82, pz);
    group.add(leg);
    const [wx, wz] = localToWorldXZ(x, z, rotY, twX + px, pz);
    colliders.push({ shape: 'circle', x: wx, z: wz, radius: 0.25 });
  }
  // Structural horizontal girts & X-bracing on lower watchtower bays (back & left/right sides)
  for (const side of [-1, 1]) {
    const sideGirt = new THREE.Mesh(makeArchBoxGeo(0.12, 0.14, 3.1, 1.3), timberMat);
    sideGirt.position.set(twX + side * 1.55, 1.45, 0);
    group.add(sideGirt);
    // Lookout safety parapet rails + balusters
    const topSideRail = new THREE.Mesh(makeArchBoxGeo(0.12, 0.12, 3.1, 1.3), timberMat);
    topSideRail.position.set(twX + side * 1.55, twY + 0.88, 0);
    group.add(topSideRail);
    for (let bz = -1.0; bz <= 1.05; bz += 0.5) {
      const bal = new THREE.Mesh(makeArchBoxGeo(0.08, 0.84, 0.08, 1.0), plankMat);
      bal.position.set(twX + side * 1.55, twY + 0.44, bz);
      group.add(bal);
    }
  }
  const backTopRail = new THREE.Mesh(makeArchBoxGeo(3.1, 0.12, 0.12, 1.3), timberMat);
  backTopRail.position.set(twX, twY + 0.88, -1.55);
  group.add(backTopRail);
  for (let bx = -1.0; bx <= 1.05; bx += 0.5) {
    const bal = new THREE.Mesh(makeArchBoxGeo(0.08, 0.84, 0.08, 1.0), plankMat);
    bal.position.set(twX + bx, twY + 0.44, -1.55);
    group.add(bal);
  }
  // Roof eaves header frame + pyramidal shingle roof + weathervane finial
  for (const sz of [-1.55, 1.55]) {
    const eaveZ = new THREE.Mesh(makeArchBoxGeo(3.35, 0.18, 0.18, 1.3), timberMat);
    eaveZ.position.set(twX, 5.58, sz);
    group.add(eaveZ);
  }
  for (const sx of [-1.55, 1.55]) {
    const eaveX = new THREE.Mesh(makeArchBoxGeo(0.18, 0.18, 3.35, 1.3), timberMat);
    eaveX.position.set(twX + sx, 5.58, 0);
    group.add(eaveX);
  }
  const twRoof = new THREE.Mesh(
    tileCylinderUVs(new THREE.ConeGeometry(2.95, 1.85, 4), 2.95, 1.85, 1.6),
    roofMat,
  );
  twRoof.position.set(twX, 6.5, 0);
  twRoof.rotation.y = Math.PI * 0.25;
  group.add(twRoof);
  const spirePost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 6), goldMat);
  spirePost.position.set(twX, 7.65, 0);
  group.add(spirePost);
  const banner = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.03), goldMat);
  banner.position.set(twX + 0.26, 7.82, 0);
  group.add(banner);

  // Sloped access stair ramp along +Z with stringers & handrails
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const tread = new THREE.Mesh(makeArchBoxGeo(1.5, 0.14, 0.48, 1.2), plankMat);
    tread.position.set(twX, 0.24 + t * (twY - 0.24), 5.65 - t * 4.0);
    group.add(tread);
  }
  for (const rx of [twX - 0.72, twX + 0.72]) {
    const stringer = new THREE.Mesh(makeArchBoxGeo(0.12, 0.22, 4.85, 1.3), timberMat);
    stringer.position.set(rx, twY * 0.5, 3.7);
    stringer.rotation.x = Math.atan2(twY, 4.0);
    group.add(stringer);
    const handRail = new THREE.Mesh(makeArchBoxGeo(0.09, 0.09, 4.85, 1.3), timberMat);
    handRail.position.set(rx, twY * 0.5 + 0.88, 3.7);
    handRail.rotation.x = Math.atan2(twY, 4.0);
    group.add(handRail);
  }

  const [twDeckWx, twDeckWz] = localToWorldXZ(x, z, rotY, twX, 0);
  const [twRampWx, twRampWz] = localToWorldXZ(x, z, rotY, twX, 3.7);
  decks.push(
    { x: twDeckWx, z: twDeckWz, halfW: 1.75, halfD: 1.75, rotY, topY: y + twY },
    {
      x: twRampWx,
      z: twRampWz,
      halfW: 2.05,
      halfD: 0.82,
      rotY: rotY + Math.PI * 0.5,
      topY: y + twY * 0.5 + 0.05,
      slopeX: twY * 0.5,
    },
  );

  // 2) Hexagonal Forest Gazebo with plank deck, timber posts, knee braces & shingled hip roof
  const gzX = 3.2;
  const gzZ = -0.4;
  const gzBase = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(2.58, 2.78, 0.24, 6), 2.65, 0.24, 1.5),
    plankMat,
  );
  gzBase.position.set(gzX, 0.12, gzZ);
  group.add(gzBase);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = gzX + Math.cos(a) * 2.25;
    const pz = gzZ + Math.sin(a) * 2.25;
    const post = new THREE.Mesh(
      tileCylinderUVs(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 8), 0.12, 2.75, 1.4),
      timberMat,
    );
    post.position.set(px, 1.55, pz);
    group.add(post);
    // Capital & eave ring block
    const brace = new THREE.Mesh(makeArchBoxGeo(0.1, 0.55, 0.1, 1.0), timberMat);
    brace.position.set(px - Math.cos(a) * 0.18, 2.62, pz - Math.sin(a) * 0.18);
    brace.rotation.y = -a;
    brace.rotation.z = 0.65;
    group.add(brace);
    const [wx, wz] = localToWorldXZ(x, z, rotY, px, pz);
    colliders.push({ shape: 'circle', x: wx, z: wz, radius: 0.2 });
  }
  const gzEaveRing = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.09, 6, 6), timberMat);
  gzEaveRing.rotation.x = Math.PI * 0.5;
  gzEaveRing.rotation.z = Math.PI / 6;
  gzEaveRing.position.set(gzX, 2.9, gzZ);
  group.add(gzEaveRing);

  const gzRoof = new THREE.Mesh(
    tileCylinderUVs(new THREE.ConeGeometry(3.2, 1.62, 6), 3.2, 1.62, 1.6),
    roofMat,
  );
  gzRoof.position.set(gzX, 3.68, gzZ);
  group.add(gzRoof);
  const gzFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
  gzFinial.position.set(gzX, 4.6, gzZ);
  group.add(gzFinial);

  const bench = new THREE.Mesh(makeArchBoxGeo(1.6, 0.45, 0.52, 1.2), plankMat);
  bench.position.set(gzX, 0.44, gzZ - 1.15);
  group.add(bench);
  const benchBack = new THREE.Mesh(makeArchBoxGeo(1.6, 0.42, 0.1, 1.2), timberMat);
  benchBack.position.set(gzX, 0.84, gzZ - 1.38);
  group.add(benchBack);

  // Fitted masonry campfire pit with iron cooking tripod between tower & gazebo
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(makeArchBoxGeo(0.4, 0.22, 0.24, 1.0), stoneMat);
    stone.position.set(0.45 + Math.cos(a) * 0.68, 0.11, 2.5 + Math.sin(a) * 0.68);
    stone.rotation.y = -a + Math.PI * 0.5;
    group.add(stone);
  }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 6), fireMat);
  flame.position.set(0.45, 0.42, 2.5);
  group.add(flame);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 1.45, 5), ironMat);
    pole.position.set(0.45 + Math.cos(a) * 0.36, 0.64, 2.5 + Math.sin(a) * 0.36);
    pole.rotation.z = Math.cos(a) * 0.4;
    pole.rotation.x = -Math.sin(a) * 0.4;
    group.add(pole);
  }

  const [gzWx, gzWz] = localToWorldXZ(x, z, rotY, gzX, gzZ);
  decks.push({ x: gzWx, z: gzWz, halfW: 2.3, halfD: 2.3, rotY, topY: y + 0.24 });

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  return { group, colliders, decks };
}

/**
 * Forest Landmark 5: Enterable Herbalist Glass Greenhouse Cottage with half-timber frame,
 * translucent glass walls/roof, hinged door, walkable stone floor, and glowing herb planters.
 */
export function createForestHerbalistGreenhouse(
  x: number,
  z: number,
  rotY = 0,
  textures?: ProceduralTexturePack,
): LandmarkBuildResult {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const pal = createArchMaterialPalette(textures);
  const stoneMat = pal.stone;
  const sillMat = pal.slateStone;
  const timberMat = pal.darkTimber;
  const plankMat = pal.plank;
  const ironMat = pal.iron;
  const glassMat = pal.glass;
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x4b3624, roughness: 0.95 });
  const herbMat = new THREE.MeshStandardMaterial({ color: 0x49a356, roughness: 0.78 });
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xeab308,
    emissiveIntensity: 0.42,
    roughness: 0.45,
  });

  // Textured ashlar stone foundation slab + stone entry step (topY = y + 0.34)
  const floor = new THREE.Mesh(makeArchBoxGeo(6.0, 0.34, 5.2, 1.5), stoneMat);
  floor.position.set(0, 0.17, 0);
  group.add(floor);
  const entryStep = new THREE.Mesh(makeArchBoxGeo(1.75, 0.16, 0.65, 1.3), sillMat);
  entryStep.position.set(0, 0.08, 2.86);
  group.add(entryStep);

  // Textured stone knee walls + stone coping sills + glass upper walls with fine timber mullions
  const backKnee = new THREE.Mesh(makeArchBoxGeo(5.8, 0.85, 0.24, 1.5), stoneMat);
  backKnee.position.set(0, 0.76, -2.45);
  group.add(backKnee);
  const backCoping = new THREE.Mesh(makeArchBoxGeo(5.92, 0.09, 0.32, 1.5), sillMat);
  backCoping.position.set(0, 1.2, -2.45);
  group.add(backCoping);
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.85, 0.06), glassMat);
  backGlass.position.set(0, 2.1, -2.45);
  group.add(backGlass);
  // Back wall vertical mullions + horizontal transom rail
  const backTransom = new THREE.Mesh(makeArchBoxGeo(5.68, 0.08, 0.12, 1.5), timberMat);
  backTransom.position.set(0, 2.1, -2.45);
  group.add(backTransom);
  for (const mx of [-1.42, 1.42]) {
    const mullion = new THREE.Mesh(makeArchBoxGeo(0.08, 1.85, 0.12, 1.3), timberMat);
    mullion.position.set(mx, 2.1, -2.45);
    group.add(mullion);
  }

  for (const sx of [-2.85, 2.85]) {
    const sideKnee = new THREE.Mesh(makeArchBoxGeo(0.24, 0.85, 5.0, 1.5), stoneMat);
    sideKnee.position.set(sx, 0.76, 0);
    group.add(sideKnee);
    const sideCoping = new THREE.Mesh(makeArchBoxGeo(0.32, 0.09, 5.12, 1.5), sillMat);
    sideCoping.position.set(sx, 1.2, 0);
    group.add(sideCoping);
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.85, 4.8), glassMat);
    sideGlass.position.set(sx, 2.1, 0);
    group.add(sideGlass);
    const sideTransom = new THREE.Mesh(makeArchBoxGeo(0.12, 0.08, 4.9, 1.5), timberMat);
    sideTransom.position.set(sx, 2.1, 0);
    group.add(sideTransom);
    for (const mz of [-1.2, 0, 1.2]) {
      const mullion = new THREE.Mesh(makeArchBoxGeo(0.12, 1.85, 0.08, 1.3), timberMat);
      mullion.position.set(sx, 2.1, mz);
      group.add(mullion);
    }
  }
  for (const fx of [-1.85, 1.85]) {
    const frontKnee = new THREE.Mesh(makeArchBoxGeo(2.0, 0.85, 0.24, 1.5), stoneMat);
    frontKnee.position.set(fx, 0.76, 2.45);
    group.add(frontKnee);
    const frontCoping = new THREE.Mesh(makeArchBoxGeo(2.08, 0.09, 0.32, 1.5), sillMat);
    frontCoping.position.set(fx, 1.2, 2.45);
    group.add(frontCoping);
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.85, 0.06), glassMat);
    frontGlass.position.set(fx, 2.1, 2.45);
    group.add(frontGlass);
    const frontTransom = new THREE.Mesh(makeArchBoxGeo(1.96, 0.08, 0.12, 1.4), timberMat);
    frontTransom.position.set(fx, 2.1, 2.45);
    group.add(frontTransom);
  }
  // Door header beam & eave wall plates
  const doorHeader = new THREE.Mesh(makeArchBoxGeo(1.78, 0.42, 0.2, 1.4), timberMat);
  doorHeader.position.set(0, 2.86, 2.45);
  group.add(doorHeader);
  for (const sx of [-2.85, 2.85]) {
    const plate = new THREE.Mesh(makeArchBoxGeo(0.2, 0.18, 5.1, 1.5), timberMat);
    plate.position.set(sx, 3.04, 0);
    group.add(plate);
  }

  // Timber frame posts, glass gable infill & pitched glass roof with exposed timber rafters
  for (const [px, pz] of [
    [-2.85, -2.45],
    [0, -2.45],
    [2.85, -2.45],
    [-2.85, 2.45],
    [-0.82, 2.45],
    [0.82, 2.45],
    [2.85, 2.45],
  ] as const) {
    const post = new THREE.Mesh(makeArchBoxGeo(0.2, 2.82, 0.2, 1.4), timberMat);
    post.position.set(px, 1.72, pz);
    group.add(post);
  }
  for (const gz of [-2.45, 2.45]) {
    const gableGlass = new THREE.Mesh(makeGableTriangleGeo(5.7, 1.66, 0.06, 1.6), glassMat);
    gableGlass.position.set(0, 3.04, gz);
    group.add(gableGlass);
    const kingPost = new THREE.Mesh(makeArchBoxGeo(0.14, 1.62, 0.14, 1.2), timberMat);
    kingPost.position.set(0, 3.85, gz);
    group.add(kingPost);
  }
  for (const side of [-1, 1]) {
    const gSlope = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.08, 5.4), glassMat);
    gSlope.position.set(side * 1.52, 3.84, 0);
    gSlope.rotation.z = -side * 0.54;
    group.add(gSlope);
    for (let rz = -2.45; rz <= 2.5; rz += 1.225) {
      const rafter = new THREE.Mesh(makeArchBoxGeo(3.68, 0.12, 0.11, 1.4), timberMat);
      rafter.position.set(side * 1.52, 3.81, rz);
      rafter.rotation.z = -side * 0.54;
      group.add(rafter);
    }
  }
  const ridge = new THREE.Mesh(makeArchBoxGeo(0.22, 0.26, 5.55, 1.4), timberMat);
  ridge.position.set(0, 4.74, 0);
  group.add(ridge);
  for (const fz of [-2.6, 2.6]) {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 4), ironMat);
    finial.rotation.y = Math.PI * 0.25;
    finial.position.set(0, 5.02, fz);
    group.add(finial);
  }

  // Hinged glass-timber greenhouse door with iron hinges & latch
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.74, 0.34, 2.45);
  const doorBase = new THREE.Mesh(makeArchBoxGeo(1.48, 0.62, 0.1, 1.2), plankMat);
  doorBase.position.set(0.74, 0.31, 0);
  doorPivot.add(doorBase);
  const doorPane = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.54, 0.08), glassMat);
  doorPane.position.set(0.74, 1.38, 0);
  doorPivot.add(doorPane);
  for (const sx of [0.06, 1.42]) {
    const stile = new THREE.Mesh(makeArchBoxGeo(0.12, 2.2, 0.12, 1.2), timberMat);
    stile.position.set(sx, 1.1, 0);
    doorPivot.add(stile);
  }
  const topRail = new THREE.Mesh(makeArchBoxGeo(1.48, 0.12, 0.12, 1.2), timberMat);
  topRail.position.set(0.74, 2.16, 0);
  doorPivot.add(topRail);
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.15), ironMat);
  latch.position.set(1.32, 1.05, 0);
  doorPivot.add(latch);
  group.add(doorPivot);

  // Hanging wrought-iron porch lantern outside greenhouse entrance
  const porchLantern = createCagedLantern(ironMat, pal.warmGlow, 0.85);
  porchLantern.position.set(1.05, 2.65, 2.65);
  group.add(porchLantern);

  // Interior raised timber herb planter beds + central alchemy potting bench, rain barrel & hanging lantern
  const pathRug = new THREE.Mesh(makeArchBoxGeo(1.18, 0.03, 2.65, 1.2), sillMat);
  pathRug.position.set(0, 0.36, 0.55);
  group.add(pathRug);

  const alchemyBench = new THREE.Mesh(makeArchBoxGeo(1.32, 0.72, 0.66, 1.2), plankMat);
  alchemyBench.position.set(0, 0.7, -1.65);
  group.add(alchemyBench);
  const flaskCyan = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9, roughness: 0.15 });
  const flaskGreen = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.8, roughness: 0.15 });
  const vial1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.24, 8), flaskCyan);
  vial1.position.set(-0.32, 1.18, -1.65);
  group.add(vial1);
  const vial2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.2, 8), flaskGreen);
  vial2.position.set(-0.12, 1.16, -1.58);
  group.add(vial2);
  const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.14, 8), stoneMat);
  mortar.position.set(0.24, 1.13, -1.62);
  group.add(mortar);
  const benchStool = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.38, 8), plankMat);
  benchStool.position.set(0.32, 0.53, -1.04);
  group.add(benchStool);
  const rainBarrel = new THREE.Mesh(
    tileCylinderUVs(new THREE.CylinderGeometry(0.32, 0.34, 0.76, 10), 0.33, 0.76, 1.1),
    plankMat,
  );
  rainBarrel.position.set(-2.22, 0.72, -1.96);
  group.add(rainBarrel);
  const intGreenhouseLantern = createCagedLantern(ironMat, pal.warmGlow, 0.85);
  intGreenhouseLantern.position.set(0, 3.85, -0.3);
  group.add(intGreenhouseLantern);

  for (const bx of [-1.85, 1.85]) {
    const planter = new THREE.Mesh(makeArchBoxGeo(1.18, 0.55, 3.24, 1.3), plankMat);
    planter.position.set(bx, 0.62, -0.35);
    group.add(planter);
    const planterRim = new THREE.Mesh(makeArchBoxGeo(1.26, 0.08, 3.32, 1.3), timberMat);
    planterRim.position.set(bx, 0.9, -0.35);
    group.add(planterRim);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 3.05), soilMat);
    soil.position.set(bx, 0.92, -0.35);
    group.add(soil);
    for (let k = -1; k <= 1; k++) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), herbMat);
      bush.position.set(bx, 1.14, -0.35 + k * 0.95);
      group.add(bush);
      const bloom = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), flowerMat);
      bloom.position.set(bx + 0.1, 1.44, -0.35 + k * 0.95);
      group.add(bloom);
    }
  }

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  const colliders: StaticCollider[] = [];
  const addCol = (lx: number, lz: number, hw: number, hd: number): StaticBoxCollider => {
    const [wx, wz] = localToWorldXZ(x, z, rotY, lx, lz);
    const box: StaticBoxCollider = { shape: 'box', x: wx, z: wz, halfW: hw, halfD: hd, rotY };
    colliders.push(box);
    return box;
  };
  addCol(0, -2.45, 2.95, 0.22);
  addCol(-2.85, 0, 0.22, 2.5);
  addCol(2.85, 0, 0.22, 2.5);
  addCol(-1.85, 2.45, 1.05, 0.22);
  addCol(1.85, 2.45, 1.05, 0.22);
  const doorCol = addCol(0, 2.45, 0.78, 0.18);
  addCol(-1.85, -0.35, 0.62, 1.6);
  addCol(1.85, -0.35, 0.62, 1.6);
  addCol(0, -1.65, 0.66, 0.34);

  const [doorWx, doorWz] = localToWorldXZ(x, z, rotY, 0, 2.45);

  return {
    group,
    colliders,
    decks: [{ x, z, halfW: 2.9, halfD: 2.5, rotY, topY: y + 0.34 }],
    doors: [
      {
        id: 'forest_herbalist_greenhouse_door',
        label: '약초사 유리 온실 문',
        x: doorWx,
        z: doorWz,
        pivot: doorPivot,
        isOpen: false,
        targetAngle: 0,
        closedCollider: doorCol,
      },
    ],
  };
}

/**
 * Forest Landmark 6: Mossy Timber Forest Pond Pavilion Pier & Moored Rowboat
 * extending southward toward the West Wind Valley Pond.
 */
export function createForestPondBoathouse(
  x: number,
  z: number,
  rotY = 0,
  textures?: ProceduralTexturePack,
): LandmarkBuildResult {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const pal = createArchMaterialPalette(textures);
  const timberMat = pal.darkTimber;
  const plankMat = pal.plank;
  const roofMat = pal.roofTile.clone();
  roofMat.color.setHex(0x3f6e52);
  const boatMat = pal.plank.clone();
  boatMat.color.setHex(0xb87643);
  const ironMat = pal.iron;
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc8a468, roughness: 0.92 });
  const lanternMat = pal.warmGlow;

  // Pavilion & extended pier deck with edge curbs & under-deck stringers (z from -2.2 to +5.6)
  const pavDeck = new THREE.Mesh(makeArchBoxGeo(4.4, 0.2, 4.2, 1.4), plankMat);
  pavDeck.position.set(0, 0.34, -0.2);
  group.add(pavDeck);
  const pavFascia = new THREE.Mesh(makeArchBoxGeo(4.52, 0.16, 4.32, 1.5), timberMat);
  pavFascia.position.set(0, 0.22, -0.2);
  group.add(pavFascia);

  const pierArm = new THREE.Mesh(makeArchBoxGeo(2.4, 0.18, 4.0, 1.4), plankMat);
  pierArm.position.set(0, 0.34, 3.8);
  group.add(pierArm);
  for (const sx of [-1.14, 1.14]) {
    const curb = new THREE.Mesh(makeArchBoxGeo(0.12, 0.12, 3.9, 1.4), timberMat);
    curb.position.set(sx, 0.45, 3.8);
    group.add(curb);
  }

  const colliders: StaticCollider[] = [];
  for (const [px, pz] of [
    [-1.95, -2.0],
    [1.95, -2.0],
    [-1.95, 1.6],
    [1.95, 1.6],
  ] as const) {
    const post = new THREE.Mesh(
      tileCylinderUVs(new THREE.CylinderGeometry(0.14, 0.17, 3.0, 10), 0.16, 3.0, 1.4),
      timberMat,
    );
    post.position.set(px, 1.5, pz);
    group.add(post);
    const braceX = new THREE.Mesh(makeArchBoxGeo(0.55, 0.11, 0.11, 1.0), timberMat);
    braceX.position.set(px - Math.sign(px) * 0.26, 2.66, pz);
    braceX.rotation.z = Math.sign(px) * 0.65;
    group.add(braceX);
    const [wx, wz] = localToWorldXZ(x, z, rotY, px, pz);
    colliders.push({ shape: 'circle', x: wx, z: wz, radius: 0.24 });
  }
  for (const [px, pz] of [
    [-1.08, 3.8],
    [1.08, 3.8],
    [-1.08, 5.6],
    [1.08, 5.6],
  ] as const) {
    const piling = new THREE.Mesh(
      tileCylinderUVs(new THREE.CylinderGeometry(0.11, 0.14, 1.68, 8), 0.12, 1.68, 1.3),
      timberMat,
    );
    piling.position.set(px, 0.45, pz);
    group.add(piling);
    const ironCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 8), ironMat);
    ironCap.position.set(px, 1.3, pz);
    group.add(ironCap);
    if (pz > 5.0) {
      const rope = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.036, 6, 10), ropeMat);
      rope.rotation.x = Math.PI * 0.5;
      rope.position.set(px, 0.85, pz);
      group.add(rope);
    }
    const [wx, wz] = localToWorldXZ(x, z, rotY, px, pz);
    colliders.push({ shape: 'circle', x: wx, z: wz, radius: 0.18 });
  }

  // Pavilion roof header beams + hipped shingle roof + finial + caged pier lanterns
  for (const sz of [-2.0, 1.6]) {
    const beamZ = new THREE.Mesh(makeArchBoxGeo(4.1, 0.18, 0.18, 1.4), timberMat);
    beamZ.position.set(0, 2.95, sz);
    group.add(beamZ);
  }
  for (const sx of [-1.95, 1.95]) {
    const beamX = new THREE.Mesh(makeArchBoxGeo(0.18, 0.18, 3.8, 1.4), timberMat);
    beamX.position.set(sx, 2.95, -0.2);
    group.add(beamX);
  }
  const pavRoof = new THREE.Mesh(
    tileCylinderUVs(new THREE.ConeGeometry(3.55, 1.72, 4), 3.55, 1.72, 1.6),
    roofMat,
  );
  pavRoof.position.set(0, 3.8, -0.2);
  pavRoof.rotation.y = Math.PI * 0.25;
  group.add(pavRoof);
  const roofFinial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 4), ironMat);
  roofFinial.rotation.y = Math.PI * 0.25;
  roofFinial.position.set(0, 4.78, -0.2);
  group.add(roofFinial);

  for (const sx of [-1.08, 1.08]) {
    const lamp = createCagedLantern(ironMat, lanternMat, 0.9);
    lamp.position.set(sx, 1.54, 5.6);
    group.add(lamp);
  }

  // Boathouse Pavilion Interior: tackle workbench, angler chest, stool, leaning fishing rods & center lantern
  const tackleTable = new THREE.Mesh(makeArchBoxGeo(1.18, 0.66, 0.56, 1.2), plankMat);
  tackleTable.position.set(-0.98, 0.76, -1.32);
  group.add(tackleTable);
  const tackleLantern = createCagedLantern(ironMat, lanternMat, 0.48);
  tackleLantern.position.set(-1.25, 1.2, -1.32);
  group.add(tackleLantern);
  const baitChest = new THREE.Mesh(makeArchBoxGeo(0.7, 0.42, 0.46, 1.1), timberMat);
  baitChest.position.set(1.08, 0.65, -1.35);
  group.add(baitChest);
  const anglerStool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.36, 8), plankMat);
  anglerStool.position.set(-0.88, 0.62, -0.75);
  group.add(anglerStool);
  for (const fx of [0.18, 0.34]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.75, 6), plankMat);
    rod.position.set(fx, 1.26, -1.78);
    rod.rotation.x = -0.18;
    group.add(rod);
  }
  const pavCenterLamp = createCagedLantern(ironMat, lanternMat, 0.88);
  pavCenterLamp.position.set(0, 2.75, -0.2);
  group.add(pavCenterLamp);

  // Multi-part sculpted wooden rowboat (hull bottom, gunwale sides, tapered prow, 2 benches & oars)
  const boatGroup = new THREE.Group();
  boatGroup.position.set(2.15, -0.18, 4.6);
  boatGroup.rotation.y = 0.14;
  const hullFloor = new THREE.Mesh(makeArchBoxGeo(1.02, 0.1, 2.2, 1.3), boatMat);
  hullFloor.position.y = 0.04;
  boatGroup.add(hullFloor);
  for (const sx of [-0.52, 0.52]) {
    const side = new THREE.Mesh(makeArchBoxGeo(0.09, 0.42, 2.25, 1.3), boatMat);
    side.position.set(sx, 0.24, 0);
    side.rotation.z = sx < 0 ? 0.2 : -0.2;
    boatGroup.add(side);
  }
  for (const sz of [-1.24, 1.24]) {
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.65, 4), boatMat);
    prow.rotation.x = sz > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    prow.rotation.z = Math.PI * 0.25;
    prow.scale.set(1.0, 1.0, 0.48);
    prow.position.set(0, 0.22, sz);
    boatGroup.add(prow);
  }
  for (const bz of [-0.45, 0.45]) {
    const bench = new THREE.Mesh(makeArchBoxGeo(1.0, 0.07, 0.28, 1.1), timberMat);
    bench.position.set(0, 0.28, bz);
    boatGroup.add(bench);
  }
  for (const ox of [-0.36, 0.36]) {
    const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.85, 6), plankMat);
    oar.rotation.x = Math.PI * 0.5;
    oar.rotation.z = ox * 0.18;
    oar.position.set(ox, 0.33, 0.05);
    boatGroup.add(oar);
  }
  group.add(boatGroup);

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  const [pavWx, pavWz] = localToWorldXZ(x, z, rotY, 0, -0.2);
  const [pierWx, pierWz] = localToWorldXZ(x, z, rotY, 0, 3.8);

  return {
    group,
    colliders,
    decks: [
      { x: pavWx, z: pavWz, halfW: 2.2, halfD: 2.1, rotY, topY: y + 0.44 },
      { x: pierWx, z: pierWz, halfW: 1.2, halfD: 2.0, rotY, topY: y + 0.43 },
    ],
  };
}

export function createVolcanoLandmark(
  x: number,
  z: number,
  _textures?: ProceduralTexturePack,
): {
  landmark: WorldLandmark;
  colliders: StaticCollider[];
} {
  const y = getTerrainHeight(x, z);
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x332624, roughness: 0.9, metalness: 0.1, flatShading: true });
  const magmaGlowMat = new THREE.MeshStandardMaterial({
    color: 0xff4500,
    emissive: 0xff3b00,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  const cone = new THREE.Mesh(new THREE.ConeGeometry(14.0, 9.5, 12), basaltMat);
  cone.position.y = 4.75;
  cone.castShadow = true;
  cone.receiveShadow = true;
  group.add(cone);

  const crater = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3.2, 1.2, 12), magmaGlowMat);
  crater.position.y = 9.2;
  group.add(crater);

  const lavaLight = new THREE.PointLight(0xff4500, 5.5, 32, 1.2);
  lavaLight.position.set(0, 10.5, 0);
  group.add(lavaLight);

  const landmark: WorldLandmark = {
    id: `volcano_${Math.round(x)}_${Math.round(z)}`,
    kind: 'frontier_stone',
    label: '',
    actionLabel: '',
    x,
    y,
    z,
    radius: 12.0,
    interactRadius: 0,
    group,
  };

  const colliders: StaticCollider[] = [
    { shape: 'circle', x, z, radius: 12.5 },
  ];

  return { landmark, colliders };
}

export interface VolcanoCavernArenaRig {
  group: THREE.Group;
  exitPortalX: number;
  exitPortalZ: number;
  exitPortalRadius: number;
  sealRing: THREE.Mesh;
  portalRing: THREE.Mesh;
  update: (elapsed: number) => void;
}

export const VOLCANO_CAVERN_X = 12.0;
export const VOLCANO_CAVERN_Y = -22.0;
export const VOLCANO_CAVERN_Z = 340.0;
export const VOLCANO_CAVERN_RADIUS = 18.0;

export function createVolcanoCavernArena(): VolcanoCavernArenaRig {
  const group = new THREE.Group();
  group.position.set(VOLCANO_CAVERN_X, VOLCANO_CAVERN_Y, VOLCANO_CAVERN_Z);

  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1f1412, roughness: 0.85, metalness: 0.15 });
  const caveWallMat = new THREE.MeshStandardMaterial({ color: 0x3d2119, roughness: 0.9, flatShading: true });
  const lavaPoolMat = new THREE.MeshStandardMaterial({
    color: 0xff3b00,
    emissive: 0xff1a00,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  const floorDisc = new THREE.Mesh(new THREE.CylinderGeometry(VOLCANO_CAVERN_RADIUS + 2.0, VOLCANO_CAVERN_RADIUS + 3.5, 1.5, 24), floorMat);
  floorDisc.position.y = -0.75;
  floorDisc.receiveShadow = true;
  group.add(floorDisc);

  const lavaRim = new THREE.Mesh(new THREE.RingGeometry(VOLCANO_CAVERN_RADIUS - 5.0, VOLCANO_CAVERN_RADIUS + 0.5, 36), lavaPoolMat);
  lavaRim.rotation.x = -Math.PI / 2;
  lavaRim.position.y = 0.04;
  group.add(lavaRim);

  const sealRing = new THREE.Mesh(new THREE.RingGeometry(10.5, 11.5, 36), new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  sealRing.rotation.x = -Math.PI / 2;
  sealRing.position.y = 0.05;
  group.add(sealRing);

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const rx = Math.cos(ang) * (VOLCANO_CAVERN_RADIUS + 1.5);
    const rz = Math.sin(ang) * (VOLCANO_CAVERN_RADIUS + 1.5);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2 + (i % 3) * 0.8, 1), caveWallMat);
    rock.scale.set(1.3, 2.8, 1.3);
    rock.position.set(rx, 6.0, rz);
    rock.rotation.y = ang;
    group.add(rock);

    const crys = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), crystalMat);
    crys.scale.set(0.6, 2.2, 0.6);
    crys.position.set(rx * 0.88, 3.5, rz * 0.88);
    group.add(crys);
  }

  const exitPortalX = VOLCANO_CAVERN_X;
  const exitPortalZ = VOLCANO_CAVERN_Z + VOLCANO_CAVERN_RADIUS - 1.5;

  const portalRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.15, 8, 24), crystalMat);
  portalRing.position.set(0, 2.5, VOLCANO_CAVERN_RADIUS - 1.5);
  group.add(portalRing);

  const mainLight = new THREE.PointLight(0xff5500, 6.0, 56, 1.2);
  mainLight.position.set(0, 14, 0);
  group.add(mainLight);

  const update = (elapsed: number) => {
    sealRing.rotation.z = elapsed * 0.28;
    portalRing.rotation.z = -elapsed * 0.95;
  };

  return {
    group,
    exitPortalX,
    exitPortalZ,
    exitPortalRadius: 2.2,
    sealRing,
    portalRing,
    update,
  };
}

/**
 * Swirling Wind Zone Updraft Gimmick (서부 바람 협곡 상승 기류 패드)
 */
export function createWindUpdraftMesh(): THREE.Group {
  const group = new THREE.Group();

  const padMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pad = new THREE.Mesh(new THREE.CircleGeometry(2.1, 24), padMat);
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.05;
  group.add(pad);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.78,
    transparent: true,
    opacity: 0.74,
    roughness: 0.2,
  });

  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(1.55 - i * 0.24, 0.06, 8, 24),
      ringMat,
    );
    r.rotation.x = Math.PI / 2;
    r.position.y = 0.5 + i * 1.45;
    group.add(r);
    rings.push(r);
  }
  group.userData.rings = rings;
  return group;
}

/**
 * Instanced Biome Atmosphere Landmarks across Meadow & 4 Elemental Zones
 */
export function createBiomeAtmosphereDecorations(
  textures: ProceduralTexturePack,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // 1. Central Meadow: 84 Instanced Grass Tufts avoiding village core & water
  const grassGeo = new THREE.ConeGeometry(0.13, 0.38, 4);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const grassPos: Array<{ x: number; y: number; z: number; rx: number; ry: number; rz: number; sy: number; hex: number }> = [];
  for (let i = 0; i < 110 && grassPos.length < 84; i++) {
    const a = i * 2.39996 + 0.35;
    const r = 13.5 + ((i * 11) % 26);
    const gx = Math.cos(a) * r;
    const gz = Math.sin(a) * r;
    if (isWaterAt(gx, gz)) continue;
    grassPos.push({
      x: gx,
      y: getTerrainHeight(gx, gz) + 0.17,
      z: gz,
      rx: (i % 3 - 1) * 0.12,
      ry: a,
      rz: ((i + 1) % 3 - 1) * 0.14,
      sy: 0.8 + (i % 4) * 0.18,
      hex: i % 2 === 0 ? 0x65a30d : 0x4ade80,
    });
  }
  if (grassPos.length > 0) {
    const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassPos.length);
    grassPos.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.set(1, p.sy, 1);
      dummy.updateMatrix();
      grassInst.setMatrixAt(idx, dummy.matrix);
      col.setHex(p.hex);
      grassInst.setColorAt(idx, col);
    });
    grassInst.instanceMatrix.needsUpdate = true;
    if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
    grassInst.computeBoundingSphere();
    group.add(grassInst);
  }

  // 2. North Earth/Desert Zone (z < -48): Amber Earth-Crystal Spires + Granite Monoliths
  const eCrystalPos: Array<{ x: number; y: number; z: number; ry: number; h: number; rx: number; rz: number }> = [];
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const rad = 18.0 + (i % 2) * 3.8;
    const cx = Math.cos(ang) * rad;
    const cz = -66 + Math.sin(ang) * rad;
    if (isWaterAt(cx, cz)) continue;
    const h = 1.8 + (i % 3) * 0.75;
    eCrystalPos.push({
      x: cx,
      y: getTerrainHeight(cx, cz) + h * 0.44,
      z: cz,
      rx: 0.12 * Math.sin(i),
      ry: ang,
      rz: 0.14 * Math.cos(i),
      h,
    });
  }
  if (eCrystalPos.length > 0) {
    const eCrystalGeo = new THREE.OctahedronGeometry(0.46, 0);
    const eCrystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.42,
      roughness: 0.18,
      clearcoat: 0.85,
    });
    const eCrystalInst = new THREE.InstancedMesh(eCrystalGeo, eCrystalMat, eCrystalPos.length);
    eCrystalInst.castShadow = castShadow;
    eCrystalPos.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.set(0.85, p.h, 0.85);
      dummy.updateMatrix();
      eCrystalInst.setMatrixAt(idx, dummy.matrix);
    });
    eCrystalInst.instanceMatrix.needsUpdate = true;
    eCrystalInst.computeBoundingSphere();
    group.add(eCrystalInst);
  }

  const eRockPos: Array<{ x: number; y: number; z: number; ry: number; sy: number }> = [];
  for (let i = 0; i < 12; i++) {
    const ang = ((i + 0.5) / 12) * Math.PI * 2;
    const rad = 22.5;
    const rx = Math.cos(ang) * rad;
    const rz = -66 + Math.sin(ang) * rad;
    if (isWaterAt(rx, rz)) continue;
    eRockPos.push({
      x: rx,
      y: getTerrainHeight(rx, rz) + 0.45,
      z: rz,
      ry: ang,
      sy: 0.85 + (i % 2) * 0.35,
    });
  }
  if (eRockPos.length > 0) {
    const eRockGeo = new THREE.DodecahedronGeometry(0.95, 0);
    const eRockMat = new THREE.MeshStandardMaterial({
      map: textures.graniteRock,
      color: 0x7c6552,
      roughness: 0.9,
      flatShading: true,
    });
    const eRockInst = new THREE.InstancedMesh(eRockGeo, eRockMat, eRockPos.length);
    eRockInst.castShadow = castShadow;
    eRockPos.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0.2, p.ry, 0.15);
      dummy.scale.set(1.25, p.sy, 1.05);
      dummy.updateMatrix();
      eRockInst.setMatrixAt(idx, dummy.matrix);
    });
    eRockInst.instanceMatrix.needsUpdate = true;
    eRockInst.computeBoundingSphere();
    group.add(eRockInst);
  }

  // 3. Central Lake & East Coast: Floating Lily Pads + Lotus Blooms + Aquamarine Sea Crystals
  const lilyPos: Array<{ x: number; y: number; z: number; ry: number; sc: number; lotus: boolean }> = [];
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + 0.18;
    const rad = 3.2 + (i % 4) * 1.9;
    const lx = CENTRAL_LAKE_X + Math.cos(ang) * rad;
    const lz = CENTRAL_LAKE_Z + Math.sin(ang) * rad;
    const surf = getWaterSurfaceAt(lx, lz);
    if (surf === null) continue;
    lilyPos.push({
      x: lx,
      y: surf + 0.03,
      z: lz,
      ry: ang * 1.7,
      sc: 0.85 + (i % 3) * 0.22,
      lotus: i % 2 === 0,
    });
  }
  if (lilyPos.length > 0) {
    const lilyGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.04, 14, 1, false, 0, Math.PI * 1.82);
    const lilyMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.58 });
    const lilyInst = new THREE.InstancedMesh(lilyGeo, lilyMat, lilyPos.length);
    const lotusItems = lilyPos.filter((p) => p.lotus);
    const lotusGeo = new THREE.DodecahedronGeometry(0.2, 0);
    const lotusMat = new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      emissive: 0xec4899,
      emissiveIntensity: 0.22,
      roughness: 0.4,
    });
    const lotusInst = lotusItems.length > 0 ? new THREE.InstancedMesh(lotusGeo, lotusMat, lotusItems.length) : null;
    let lotusIdx = 0;
    lilyPos.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.ry, 0);
      dummy.scale.setScalar(p.sc);
      dummy.updateMatrix();
      lilyInst.setMatrixAt(idx, dummy.matrix);
      if (p.lotus && lotusInst) {
        dummy.position.set(p.x, p.y + 0.09, p.z);
        dummy.scale.set(1.1, 0.7, 1.1);
        dummy.updateMatrix();
        lotusInst.setMatrixAt(lotusIdx++, dummy.matrix);
      }
    });
    lilyInst.instanceMatrix.needsUpdate = true;
    lilyInst.computeBoundingSphere();
    group.add(lilyInst);
    if (lotusInst) {
      lotusInst.instanceMatrix.needsUpdate = true;
      lotusInst.computeBoundingSphere();
      group.add(lotusInst);
    }
  }

  const seaCryPos: Array<{ x: number; y: number; z: number; ry: number; sy: number }> = [];
  for (let i = 0; i < 14; i++) {
    const ang = ((i + 0.4) / 14) * Math.PI * 2;
    const rad = 16.0 + (i % 3) * 3.5;
    const sx = 72 + Math.cos(ang) * rad;
    const sz = Math.sin(ang) * rad;
    if (isWaterAt(sx, sz)) continue;
    seaCryPos.push({
      x: sx,
      y: getTerrainHeight(sx, sz) + 0.62,
      z: sz,
      ry: ang,
      sy: 1.7 + (i % 2) * 0.55,
    });
  }
  if (seaCryPos.length > 0) {
    const seaCryGeo = new THREE.OctahedronGeometry(0.45, 0);
    const seaCryMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.48,
      roughness: 0.14,
      clearcoat: 0.9,
    });
    const seaCryInst = new THREE.InstancedMesh(seaCryGeo, seaCryMat, seaCryPos.length);
    seaCryPos.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0.18, p.ry, -0.16);
      dummy.scale.set(0.85, p.sy, 0.85);
      dummy.updateMatrix();
      seaCryInst.setMatrixAt(idx, dummy.matrix);
    });
    seaCryInst.instanceMatrix.needsUpdate = true;
    seaCryInst.computeBoundingSphere();
    group.add(seaCryInst);
  }

  // 4. South Volcano/Fire Zone (z > 52): Basalt Spires + Glowing Magma Fissure Vents
  const basaltPos: Array<{ x: number; y: number; z: number; ang: number; sc: number }> = [];
  const fissurePos: Array<{ x: number; y: number; z: number; ang: number }> = [];
  for (let i = 0; i < 14; i++) {
    const ang = ((i + 0.5) / 14) * Math.PI * 2;
    const rad = 19.0 + (i % 2) * 3.2;
    const bx = Math.cos(ang) * rad;
    const bz = 72 + Math.sin(ang) * rad;
    if (!isWaterAt(bx, bz)) {
      const sc = 0.9 + (i % 3) * 0.3;
      basaltPos.push({
        x: bx,
        y: getTerrainHeight(bx, bz) + 1.02 * sc,
        z: bz,
        ang,
        sc,
      });
    }
    const fRad = 10.5 + (i % 3) * 3.6;
    const fx = Math.cos(ang + 0.28) * fRad;
    const fz = 72 + Math.sin(ang + 0.28) * fRad;
    if (!isWaterAt(fx, fz)) {
      fissurePos.push({
        x: fx,
        y: getTerrainHeight(fx, fz) + 0.05,
        z: fz,
        ang,
      });
    }
  }
  if (basaltPos.length > 0) {
    const basaltGeo = new THREE.ConeGeometry(0.68, 2.6, 6);
    const basaltMat = new THREE.MeshStandardMaterial({
      map: textures.graniteRock,
      color: 0x292524,
      roughness: 0.9,
      flatShading: true,
    });
    const basaltInst = new THREE.InstancedMesh(basaltGeo, basaltMat, basaltPos.length);
    basaltInst.castShadow = castShadow;
    basaltPos.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(Math.sin(p.ang) * 0.22, p.ang, -Math.cos(p.ang) * 0.22);
      dummy.scale.set(p.sc, p.sc, p.sc);
      dummy.updateMatrix();
      basaltInst.setMatrixAt(idx, dummy.matrix);
    });
    basaltInst.instanceMatrix.needsUpdate = true;
    basaltInst.computeBoundingSphere();
    group.add(basaltInst);
  }
  if (fissurePos.length > 0) {
    const fissureGeo = new THREE.CylinderGeometry(0.74, 0.92, 0.06, 6);
    const fissureMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xdc2626,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const fissureInst = new THREE.InstancedMesh(fissureGeo, fissureMat, fissurePos.length);
    fissurePos.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.ang, 0);
      dummy.scale.set(1.35, 1, 0.72);
      dummy.updateMatrix();
      fissureInst.setMatrixAt(idx, dummy.matrix);
    });
    fissureInst.instanceMatrix.needsUpdate = true;
    fissureInst.computeBoundingSphere();
    group.add(fissureInst);
  }

  // 5. West Wind Valley (x < -48): White Marble Wind Obelisks + Drifting Cloud Puffs
  const marblePos: Array<{ x: number; y: number; z: number; ang: number; sy: number }> = [];
  const cloudPos: Array<{ x: number; y: number; z: number; ang: number }> = [];
  for (let i = 0; i < 14; i++) {
    const ang = ((i + 0.5) / 14) * Math.PI * 2;
    const rad = 18.8 + (i % 2) * 2.8;
    const mx = -64 + Math.cos(ang) * rad;
    const mz = Math.sin(ang) * rad;
    if (!isWaterAt(mx, mz)) {
      const sy = 0.85 + (i % 3) * 0.25;
      marblePos.push({
        x: mx,
        y: getTerrainHeight(mx, mz) + 1.3 * sy,
        z: mz,
        ang,
        sy,
      });
    }
  }
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const rad = 12.0 + (i % 4) * 3.8;
    const cx = -64 + Math.cos(ang) * rad;
    const cz = Math.sin(ang) * rad;
    cloudPos.push({
      x: cx,
      y: getTerrainHeight(cx, cz) + 6.0 + (i % 3) * 1.2,
      z: cz,
      ang,
    });
  }
  if (marblePos.length > 0) {
    const marbleGeo = new THREE.CylinderGeometry(0.28, 0.42, 2.7, 6);
    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.16,
      roughness: 0.32,
      metalness: 0.15,
    });
    const marbleInst = new THREE.InstancedMesh(marbleGeo, marbleMat, marblePos.length);
    marbleInst.castShadow = castShadow;
    marblePos.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.ang, 0);
      dummy.scale.set(1, p.sy, 1);
      dummy.updateMatrix();
      marbleInst.setMatrixAt(idx, dummy.matrix);
    });
    marbleInst.instanceMatrix.needsUpdate = true;
    marbleInst.computeBoundingSphere();
    group.add(marbleInst);
  }
  if (cloudPos.length > 0) {
    const cloudGeo = new THREE.SphereGeometry(1.1, 12, 10);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.25,
      roughness: 0.65,
      transparent: true,
      opacity: 0.84,
    });
    const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudPos.length);
    cloudPos.forEach((p, idx) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.ang, 0);
      dummy.scale.set(1.6, 0.68, 1.15);
      dummy.updateMatrix();
      cloudInst.setMatrixAt(idx, dummy.matrix);
    });
    cloudInst.instanceMatrix.needsUpdate = true;
    cloudInst.computeBoundingSphere();
    group.add(cloudInst);
  }

  return group;
}







