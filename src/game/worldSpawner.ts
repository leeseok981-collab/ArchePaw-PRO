import * as THREE from 'three';
import { MonsterSpecies, SpiritRank, WORLD_TIERS } from './types';
import {
  CENTRAL_LAKE_X,
  CENTRAL_LAKE_Z,
  COAST_PIER_X,
  COAST_PIER_Z,
  getBiomeAt,
  getTerrainSlope,
  getWaterDepthAt,
  isWaterAt,
  NORTH_OASIS_X,
  NORTH_OASIS_Z,
  WEST_POND_X,
  WEST_POND_Z,
  WorldBiomeId,
} from './terrain';
import { MonsterLibrary, WorldMonster } from './monsters';
import {
  OtherPlayerPlot,
  StaticCollider,
  WorldAssetLibrary,
  WorldLandmark,
  WorldResourceNode,
} from './worldObjects';
import { WorldEnvironmentController } from './environment';

export interface WorldSpawnContext {
  scene: THREE.Scene;
  assets: WorldAssetLibrary;
  monsterLib: MonsterLibrary;
  environment?: WorldEnvironmentController;
  resources: WorldResourceNode[];
  monsters: WorldMonster[];
  landmarks: WorldLandmark[];
  staticColliders: StaticCollider[];
  otherPlayerPlots: OtherPlayerPlot[];
  nextNodeId: () => number;
  nextMonsterId: () => number;
  onResourcesChanged: () => void;
}

const MEADOW_AND_WIND_BIOMES: readonly WorldBiomeId[] = ['meadow', 'wind_valley'];
const DESERT_BIOME: readonly WorldBiomeId[] = ['desert'];
const COAST_BIOME: readonly WorldBiomeId[] = ['coast'];
const ALL_DRY_BIOMES: readonly WorldBiomeId[] = ['meadow', 'wind_valley', 'desert', 'volcano', 'coast'];

/**
 * Checks whether (x, z) is dry, gently sloped, clear of roads/landmarks/props,
 * and matches any required elemental biome.
 */
export function isSpawnSpotClear(
  ctx: Pick<WorldSpawnContext, 'staticColliders' | 'otherPlayerPlots' | 'landmarks' | 'resources'>,
  x: number,
  z: number,
  minDist = 4.5,
  allowedBiomes?: readonly WorldBiomeId[],
): boolean {
  if (isWaterAt(x, z) || getWaterDepthAt(x, z) > 0.04) return false;
  if (getTerrainSlope(x, z) > 0.48) return false;
  if (allowedBiomes && !allowedBiomes.includes(getBiomeAt(x, z))) return false;

  if (Math.hypot(x, z - 0.5) < 8.5) return false;
  if (Math.hypot(x, z - 6.2) < 5.0) return false;

  // Keep cardinal crossroads clean
  if (z < 2 && z > -240 && Math.abs(x - Math.sin(z * 0.032) * 5.2) < 4.2) return false;
  if (z > 2 && z < 210 && Math.abs(x - (-3.0 + Math.sin(z * 0.038) * 3.5)) < 4.0) return false;
  if (x < -2 && x > -240 && Math.abs(z - Math.sin(x * 0.032) * 5.0) < 4.0) return false;
  if (x > 2 && x < 86 && Math.abs(z - (-3.4 + Math.cos(x * 0.038) * 4.4)) < 4.0) return false;

  // Keep biome landmark centers, water vistas & Tower of Trials arena clear
  if (Math.hypot(x - -7.0, z - -72.0) < 10.5) return false;
  if (Math.hypot(x - 24.0, z - -72.0) < 12.5) return false;
  if (Math.hypot(x - 24.0, z - -61.5) < 11.0) return false;
  if (Math.hypot(x - 14.0, z - 74.0) < 11.0) return false;
  if (Math.hypot(x - 31.5, z - 13.5) < 12.5) return false;
  if (Math.hypot(x - CENTRAL_LAKE_X, z - CENTRAL_LAKE_Z) < 14.5) return false;
  if (Math.hypot(x - NORTH_OASIS_X, z - NORTH_OASIS_Z) < 16.5) return false;
  if (Math.hypot(x - WEST_POND_X, z - WEST_POND_Z) < 14.5) return false;
  if (Math.hypot(x - 98.0, z - 6.0) < 10.5) return false;
  if (Math.hypot(x - COAST_PIER_X, z - (COAST_PIER_Z + 4.0)) < 10.0) return false;

  // Keep Forest Architectural Landmark centers clear (well-spaced across Wind Valley)
  if (Math.hypot(x - -48.0, z - -36.0) < 10.5) return false;
  if (Math.hypot(x - -90.0, z - -28.0) < 12.0) return false;
  if (Math.hypot(x - -96.0, z - 24.0) < 10.5) return false;
  if (Math.hypot(x - -42.0, z - 50.0) < 10.0) return false;
  if (Math.hypot(x - -62.0, z - 10.0) < 10.0) return false;

  for (let i = 0; i < ctx.staticColliders.length; i++) {
    const sc = ctx.staticColliders[i];
    if (sc.shape === 'circle') {
      if (Math.hypot(x - sc.x, z - sc.z) < sc.radius + minDist * 0.65) return false;
    } else {
      const dx = x - sc.x;
      const dz = z - sc.z;
      const cos = Math.cos(sc.rotY);
      const sin = Math.sin(sc.rotY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) < sc.halfW + minDist * 0.65 && Math.abs(lz) < sc.halfD + minDist * 0.65) {
        return false;
      }
    }
  }
  for (let i = 0; i < ctx.otherPlayerPlots.length; i++) {
    const op = ctx.otherPlayerPlots[i];
    if (Math.abs(x - op.x) < op.halfW + 3.6 && Math.abs(z - op.z) < op.halfD + 3.6) return false;
  }
  for (let i = 0; i < ctx.landmarks.length; i++) {
    const lm = ctx.landmarks[i];
    if (Math.hypot(x - lm.x, z - lm.z) < minDist + lm.radius) return false;
  }
  for (let i = 0; i < ctx.resources.length; i++) {
    const r = ctx.resources[i];
    if (Math.hypot(x - r.x, z - r.z) < minDist) return false;
  }
  return true;
}

/**
 * Deterministic biome-matched world resource, food, monster, and elemental spirit spawner
 * across Tiers 1..10.
 */
export function spawnTierWorldContent(ctx: WorldSpawnContext, tier: number): void {
  let seed = tier * 9301 + 49297;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const spawnBatch = (
    count: number,
    minR: number,
    maxR: number,
    creator: (id: string, x: number, z: number, scale: number) => WorldResourceNode,
    angleRange?: [number, number],
    allowedBiomes: readonly WorldBiomeId[] = ALL_DRY_BIOMES,
  ) => {
    let created = 0;
    let tries = 0;
    while (created < count && tries < count * 36) {
      tries++;
      const r = minR + Math.sqrt(rand()) * (maxR - minR);
      const a = angleRange
        ? angleRange[0] + rand() * (angleRange[1] - angleRange[0])
        : rand() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!isSpawnSpotClear(ctx, x, z, 6.2, allowedBiomes)) continue;

      const scale = 0.88 + rand() * 0.36;
      const id = `res_${ctx.nextNodeId()}`;
      const node = creator(id, x, z, scale);
      ctx.resources.push(node);
      ctx.scene.add(node.group);
      created++;
    }
  };

  const spawnMonsterBatch = (
    count: number,
    minR: number,
    maxR: number,
    species: MonsterSpecies,
    angleRange?: [number, number],
    allowedBiomes: readonly WorldBiomeId[] = ALL_DRY_BIOMES,
  ) => {
    let created = 0;
    let tries = 0;
    while (created < count && tries < count * 30) {
      tries++;
      const r = minR + Math.sqrt(rand()) * (maxR - minR);
      const a = angleRange
        ? angleRange[0] + rand() * (angleRange[1] - angleRange[0])
        : rand() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!isSpawnSpotClear(ctx, x, z, 5.5, allowedBiomes)) continue;
      if (ctx.monsters.some((m) => Math.hypot(x - m.homeX, z - m.homeZ) < 11.0)) continue;

      const id = `mon_${ctx.nextMonsterId()}`;
      const m = ctx.monsterLib.createMonster(id, species, x, z, tier);
      if (m.isNightOnly) {
        const isNightNow = ctx.environment ? ctx.environment.isNightCreaturesActive() : false;
        m.group.visible = isNightNow;
      }
      ctx.monsters.push(m);
      ctx.scene.add(m.group);
      created++;
    }
  };

  const spawnSpiritBatch = (
    count: number,
    minR: number,
    maxR: number,
    species: 'water_spirit' | 'wind_spirit' | 'fire_spirit' | 'earth_spirit',
    rank: SpiritRank,
    angleRange: [number, number],
  ) => {
    let created = 0;
    let tries = 0;
    while (created < count && tries < count * 30) {
      tries++;
      const r = minR + Math.sqrt(rand()) * (maxR - minR);
      const a = angleRange[0] + rand() * (angleRange[1] - angleRange[0]);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!isSpawnSpotClear(ctx, x, z, 5.2)) continue;
      if (ctx.monsters.some((m) => Math.hypot(x - m.homeX, z - m.homeZ) < 10.5)) continue;

      const id = `spirit_${rank}_${ctx.nextMonsterId()}`;
      const m = ctx.monsterLib.createElementalSpirit(id, species, rank, x, z, tier);
      ctx.monsters.push(m);
      ctx.scene.add(m.group);
      created++;
    }
  };

  const EAST_WATER: [number, number] = [-Math.PI * 0.28, Math.PI * 0.28];
  const WEST_WIND: [number, number] = [Math.PI * 0.72, Math.PI * 1.28];
  const SOUTH_FIRE: [number, number] = [Math.PI * 0.26, Math.PI * 0.74];
  const NORTH_EARTH: [number, number] = [-Math.PI * 0.74, -Math.PI * 0.26];

  if (tier === 1) {
    const starters: Array<{ type: 'oak' | 'rock' | 'iron'; x: number; z: number; s: number }> = [
      { type: 'oak', x: 7.4, z: 2.2, s: 1.05 },
      { type: 'oak', x: -8.0, z: 2.4, s: 0.96 },
      { type: 'oak', x: 9.2, z: -7.2, s: 1.12 },
      { type: 'rock', x: -6.8, z: 7.8, s: 1.0 },
      { type: 'rock', x: 6.6, z: -3.4, s: 0.92 },
      { type: 'rock', x: -9.4, z: -8.2, s: 1.08 },
      { type: 'iron', x: 6.2, z: -38.0, s: 0.98 },
      { type: 'iron', x: -12.5, z: -46.0, s: 1.04 },
    ];
    for (const st of starters) {
      const id = `res_${ctx.nextNodeId()}`;
      const node =
        st.type === 'oak'
          ? ctx.assets.createTreeNode(id, 'oak_tree', st.x, st.z, 1, st.s)
          : st.type === 'iron'
            ? ctx.assets.createRockNode(id, 'iron_vein', st.x, st.z, 1, st.s)
            : ctx.assets.createRockNode(id, 'granite_rock', st.x, st.z, 1, st.s);
      ctx.resources.push(node);
      ctx.scene.add(node.group);
    }

    spawnBatch(16, 16, 88, (id, x, z, s) => ctx.assets.createTreeNode(id, 'oak_tree', x, z, 1, s), WEST_WIND, MEADOW_AND_WIND_BIOMES);
    spawnBatch(7, 34, 88, (id, x, z, s) => ctx.assets.createTreeNode(id, 'pine_tree', x, z, 1, s), WEST_WIND, MEADOW_AND_WIND_BIOMES);
    spawnBatch(10, 18, 86, (id, x, z, s) => ctx.assets.createRockNode(id, 'granite_rock', x, z, 1, s), NORTH_EARTH);
    spawnBatch(6, 30, 86, (id, x, z, s) => ctx.assets.createRockNode(id, 'iron_vein', x, z, 1, s), NORTH_EARTH);
    spawnBatch(6, 18, 66, (id, x, z, s) => ctx.assets.createTreeNode(id, 'oak_tree', x, z, 1, s), EAST_WATER, MEADOW_AND_WIND_BIOMES);
    spawnBatch(7, 18, 82, (id, x, z, s) => ctx.assets.createRockNode(id, 'granite_rock', x, z, 1, s), SOUTH_FIRE);

    // Curated starter Food Nodes strictly placed on dry land inside matching biomes
    const starterFoods: Array<{
      kind:
        | 'apple_tree'
        | 'berry_bush'
        | 'mushroom_patch'
        | 'wild_beehive'
        | 'coconut_palm'
        | 'cactus_pear'
        | 'carrot_patch';
      x: number;
      z: number;
      s: number;
    }> = [
      { kind: 'apple_tree', x: 11.2, z: 6.4, s: 1.02 },
      { kind: 'apple_tree', x: -11.5, z: 7.2, s: 0.96 },
      { kind: 'berry_bush', x: 5.8, z: 10.6, s: 1.05 },
      { kind: 'berry_bush', x: -5.4, z: 11.2, s: 0.98 },
      { kind: 'carrot_patch', x: -10.8, z: -2.2, s: 1.05 },
      { kind: 'carrot_patch', x: 12.6, z: -2.6, s: 1.0 },
      { kind: 'mushroom_patch', x: 13.5, z: 8.8, s: 1.05 },
      { kind: 'mushroom_patch', x: -16.2, z: -11.4, s: 1.0 },
      { kind: 'wild_beehive', x: -15.4, z: 13.8, s: 1.0 },
      { kind: 'wild_beehive', x: 17.8, z: -12.2, s: 1.0 },
      // East Coast sandy beach palms
      { kind: 'coconut_palm', x: 74.5, z: -8.0, s: 1.02 },
      { kind: 'coconut_palm', x: 85.0, z: 22.0, s: 1.08 },
      // North Golden Desert sand dune cacti (strictly in desert sand, away from meadow & oasis)
      { kind: 'cactus_pear', x: -15.0, z: -82.0, s: 1.02 },
      { kind: 'cactus_pear', x: 14.5, z: -74.0, s: 1.0 },
    ];
    for (const sf of starterFoods) {
      if (isWaterAt(sf.x, sf.z)) continue;
      const id = `food_${ctx.nextNodeId()}`;
      const node = ctx.assets.createFoodNode(id, sf.kind, sf.x, sf.z, 1, sf.s);
      ctx.resources.push(node);
      ctx.scene.add(node.group);
    }

    // Strict biome-distributed wild food batches across Tier 1 (moderate spacing)
    spawnBatch(5, 16, 78, (id, x, z, s) => ctx.assets.createFoodNode(id, 'apple_tree', x, z, 1, s), WEST_WIND, MEADOW_AND_WIND_BIOMES);
    spawnBatch(6, 16, 78, (id, x, z, s) => ctx.assets.createFoodNode(id, 'berry_bush', x, z, 1, s), undefined, MEADOW_AND_WIND_BIOMES);
    spawnBatch(5, 20, 82, (id, x, z, s) => ctx.assets.createFoodNode(id, 'mushroom_patch', x, z, 1, s), WEST_WIND, MEADOW_AND_WIND_BIOMES);
    spawnBatch(4, 22, 80, (id, x, z, s) => ctx.assets.createFoodNode(id, 'wild_beehive', x, z, 1, s), WEST_WIND, MEADOW_AND_WIND_BIOMES);
    spawnBatch(6, 66, 94, (id, x, z, s) => ctx.assets.createFoodNode(id, 'coconut_palm', x, z, 1, s), EAST_WATER, COAST_BIOME);
    spawnBatch(6, 60, 92, (id, x, z, s) => ctx.assets.createFoodNode(id, 'cactus_pear', x, z, 1, s), NORTH_EARTH, DESERT_BIOME);
    spawnBatch(5, 18, 64, (id, x, z, s) => ctx.assets.createFoodNode(id, 'carrot_patch', x, z, 1, s), undefined, MEADOW_AND_WIND_BIOMES);

    // Baby Elemental Spirits near each cardinal border
    const starterSpirits: Array<{
      species: 'water_spirit' | 'wind_spirit' | 'fire_spirit' | 'earth_spirit';
      x: number;
      z: number;
    }> = [
      { species: 'water_spirit', x: 22.0, z: -2.0 },
      { species: 'wind_spirit', x: -20.0, z: 4.5 },
      { species: 'fire_spirit', x: 4.5, z: 22.5 },
      { species: 'earth_spirit', x: -3.5, z: -22.5 },
    ];
    for (const sp of starterSpirits) {
      const m = ctx.monsterLib.createElementalSpirit(
        `spirit_baby_${ctx.nextMonsterId()}`,
        sp.species,
        'baby',
        sp.x,
        sp.z,
        1,
      );
      ctx.monsters.push(m);
      ctx.scene.add(m.group);
    }

    spawnSpiritBatch(3, 28, 84, 'water_spirit', 'baby', EAST_WATER);
    spawnSpiritBatch(3, 28, 84, 'wind_spirit', 'baby', WEST_WIND);
    spawnSpiritBatch(3, 28, 84, 'fire_spirit', 'baby', SOUTH_FIRE);
    spawnSpiritBatch(3, 28, 84, 'earth_spirit', 'baby', NORTH_EARTH);

    spawnMonsterBatch(4, 24, 82, 'water_slime', EAST_WATER);
    spawnMonsterBatch(3, 38, 86, 'coral_crab', EAST_WATER, COAST_BIOME);
    spawnMonsterBatch(4, 24, 82, 'wind_slime', WEST_WIND);
    spawnMonsterBatch(3, 24, 80, 'meadow_boar', WEST_WIND, MEADOW_AND_WIND_BIOMES);
    spawnMonsterBatch(3, 38, 88, 'gale_wolf', WEST_WIND);
    spawnMonsterBatch(4, 24, 80, 'fire_slime', SOUTH_FIRE);
    spawnMonsterBatch(3, 34, 82, 'ember_wolf', SOUTH_FIRE);
    spawnMonsterBatch(3, 38, 86, 'fire_bat', SOUTH_FIRE);
    spawnMonsterBatch(4, 24, 82, 'earth_slime', NORTH_EARTH);
    spawnMonsterBatch(3, 36, 84, 'frost_wolf', NORTH_EARTH);
    spawnMonsterBatch(3, 40, 86, 'rock_mole', NORTH_EARTH, DESERT_BIOME);

    spawnMonsterBatch(5, 18, 78, 'night_skeleton');
    spawnMonsterBatch(3, 28, 86, 'night_wraith');

    // Four Cardinal Guardian Spirits (사신수) — kept clear of landmarks, shrines, mines & ruins
    if (!ctx.monsters.some((m) => m.species === 'azure_dragon_boss')) {
      const azureDragon = ctx.monsterLib.createMonster(`boss_${ctx.nextMonsterId()}`, 'azure_dragon_boss', 72.0, -24.0, 1);
      ctx.monsters.push(azureDragon);
      ctx.scene.add(azureDragon.group);
    }
    if (!ctx.monsters.some((m) => m.species === 'white_tiger_boss')) {
      const whiteTiger = ctx.monsterLib.createMonster(`boss_${ctx.nextMonsterId()}`, 'white_tiger_boss', -118.0, -4.0, 1);
      ctx.monsters.push(whiteTiger);
      ctx.scene.add(whiteTiger.group);
    }
    if (!ctx.monsters.some((m) => m.species === 'vermilion_phoenix_boss')) {
      const phoenix = ctx.monsterLib.createMonster(`boss_${ctx.nextMonsterId()}`, 'vermilion_phoenix_boss', -16.0, 92.0, 1);
      ctx.monsters.push(phoenix);
      ctx.scene.add(phoenix.group);
    }
    if (!ctx.monsters.some((m) => m.species === 'black_tortoise_boss')) {
      const tortoise = ctx.monsterLib.createMonster(`boss_${ctx.nextMonsterId()}`, 'black_tortoise_boss', 16.0, -98.0, 1);
      ctx.monsters.push(tortoise);
      ctx.scene.add(tortoise.group);
    }
  } else {
    const prevR = WORLD_TIERS[Math.max(0, tier - 2)].radius;
    const nextR = WORLD_TIERS[Math.min(WORLD_TIERS.length - 1, tier - 1)].radius;
    const minR = prevR + 4;
    const maxR = nextR - 4;

    const spiritRank: SpiritRank =
      tier <= 3 ? 'lesser' : tier <= 5 ? 'mid' : tier <= 7 ? 'high' : tier <= 9 ? 'grand' : 'king';

    const treeKind = tier >= 5 ? 'birch_tree' : tier >= 3 ? 'pine_tree' : 'oak_tree';
    // Forest trees strictly in Meadow / Wind Valley (moderate density, zero structure clutter)
    spawnBatch(10, minR, maxR, (id, x, z, s) => ctx.assets.createTreeNode(id, treeKind, x, z, tier, s), undefined, MEADOW_AND_WIND_BIOMES);
    spawnBatch(7, minR, maxR, (id, x, z, s) => ctx.assets.createRockNode(id, 'iron_vein', x, z, tier, s));
    spawnBatch(6 + Math.min(5, tier), minR, maxR, (id, x, z, s) => ctx.assets.createRockNode(id, 'crystal_cluster', x, z, tier, s));

    // Strict biome food spawns in expanded rings
    spawnBatch(4, minR, maxR, (id, x, z, s) => ctx.assets.createFoodNode(id, 'apple_tree', x, z, tier, s), WEST_WIND, MEADOW_AND_WIND_BIOMES);
    spawnBatch(4, minR, maxR, (id, x, z, s) => ctx.assets.createFoodNode(id, 'berry_bush', x, z, tier, s), undefined, MEADOW_AND_WIND_BIOMES);
    spawnBatch(4, minR, maxR, (id, x, z, s) => ctx.assets.createFoodNode(id, 'coconut_palm', x, z, tier, s), EAST_WATER, COAST_BIOME);
    spawnBatch(6, minR, maxR, (id, x, z, s) => ctx.assets.createFoodNode(id, 'cactus_pear', x, z, tier, s), NORTH_EARTH, DESERT_BIOME);
    spawnBatch(4, minR, maxR, (id, x, z, s) => ctx.assets.createFoodNode(id, 'mushroom_patch', x, z, tier, s), WEST_WIND, MEADOW_AND_WIND_BIOMES);

    if (spiritRank === 'king') {
      const kingSpawns: Array<{
        species: 'water_spirit' | 'wind_spirit' | 'fire_spirit' | 'earth_spirit';
        x: number;
        z: number;
      }> = [
        { species: 'water_spirit', x: 382, z: 24 },
        { species: 'wind_spirit', x: -418, z: 12 },
        { species: 'fire_spirit', x: 18, z: 420 },
        { species: 'earth_spirit', x: -16, z: -420 },
      ];
      for (const ks of kingSpawns) {
        const king = ctx.monsterLib.createElementalSpirit(
          `spirit_king_${ks.species}_${ctx.nextMonsterId()}`,
          ks.species,
          'king',
          ks.x,
          ks.z,
          tier,
        );
        ctx.monsters.push(king);
        ctx.scene.add(king.group);
      }
      spawnSpiritBatch(2, minR, maxR, 'water_spirit', 'grand', EAST_WATER);
      spawnSpiritBatch(2, minR, maxR, 'wind_spirit', 'grand', WEST_WIND);
      spawnSpiritBatch(2, minR, maxR, 'fire_spirit', 'grand', SOUTH_FIRE);
      spawnSpiritBatch(2, minR, maxR, 'earth_spirit', 'grand', NORTH_EARTH);
    } else {
      const spCount = tier <= 3 ? 3 : 2;
      spawnSpiritBatch(spCount, minR, maxR, 'water_spirit', spiritRank, EAST_WATER);
      spawnSpiritBatch(spCount, minR, maxR, 'wind_spirit', spiritRank, WEST_WIND);
      spawnSpiritBatch(spCount, minR, maxR, 'fire_spirit', spiritRank, SOUTH_FIRE);
      spawnSpiritBatch(spCount, minR, maxR, 'earth_spirit', spiritRank, NORTH_EARTH);
    }

    spawnMonsterBatch(3, minR, maxR, 'ember_wolf', SOUTH_FIRE);
    spawnMonsterBatch(2, minR, maxR, 'fire_bat', SOUTH_FIRE);
    spawnMonsterBatch(3, minR, maxR, 'frost_wolf', NORTH_EARTH);
    spawnMonsterBatch(2, minR, maxR, 'rock_mole', NORTH_EARTH, DESERT_BIOME);
    spawnMonsterBatch(2, minR, maxR, 'coral_crab', EAST_WATER, COAST_BIOME);
    spawnMonsterBatch(2, minR, maxR, 'gale_wolf', WEST_WIND);
    spawnMonsterBatch(2, minR, maxR, 'night_wraith');

    if (tier === 2) {
      if (!ctx.monsters.some((m) => m.species === 'elder_tusk_boss')) {
        const bossWest = ctx.monsterLib.createMonster(`boss_${ctx.nextMonsterId()}`, 'elder_tusk_boss', -116.0, 14.0, 2);
        ctx.monsters.push(bossWest);
        ctx.scene.add(bossWest.group);
      }
      if (!ctx.monsters.some((m) => m.species === 'coastal_titan_boss')) {
        const bossEast = ctx.monsterLib.createMonster(`boss_${ctx.nextMonsterId()}`, 'coastal_titan_boss', 124.0, -18.0, 2);
        ctx.monsters.push(bossEast);
        ctx.scene.add(bossEast.group);
      }
    } else if (tier === 3) {
      if (!ctx.monsters.some((m) => m.species === 'alpha_frost_boss')) {
        const bossN = ctx.monsterLib.createMonster(`boss_${ctx.nextMonsterId()}`, 'alpha_frost_boss', -18.0, -148.0, 3);
        ctx.monsters.push(bossN);
        ctx.scene.add(bossN.group);
      }
    } else if (tier === 4) {
      if (!ctx.monsters.some((m) => m.species === 'rune_golem_boss')) {
        const bossG = ctx.monsterLib.createMonster(`boss_${ctx.nextMonsterId()}`, 'rune_golem_boss', 10.0, 188.0, 4);
        ctx.monsters.push(bossG);
        ctx.scene.add(bossG.group);
      }
    }
  }

  ctx.onResourcesChanged();
}
