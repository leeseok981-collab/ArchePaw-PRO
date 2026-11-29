import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { tr, tx } from '../i18n';
import {
  ActiveSummonHud,
  AnySkillId,
  ArmorId,
  ARMORS_CATALOG,
  ArmorSpec,
  BossHudSnapshot,
  CameraPerspectiveMode,
  CLASS_ADVANCEMENT_CATALOG,
  computeJewelBonusSummary,
  COOKING_RECIPES,
  CookingRecipeId,
  DAILY_QUESTS_CATALOG,
  DailyQuestId,
  DailyQuestsHudState,
  DEFAULT_HOTBAR_SLOTS,
  EffectiveSkillSlotHud,
  ELEMENT_META,
  ElementKind,
  EmoteId,
  EMOTES_CATALOG,
  ExtraSkillId,
  FloatingFeedback,
  FOOD_CATALOG,
  FoodId,
  GameMode,
  GamePhase,
  getAllAvailableSkillsCatalog,
  getAnySkillSpec,
  getClassSkillsCatalog,
  getClassSpec,
  getCreativeDefaultHotbarForClass,
  getDefaultHotbarForClass,
  getMonsterElementProfile,
  getProficiencyRankTitle,
  getRegionInfoAt,
  getSummonSpeciesFromSkillId,
  HotbarItemId,
  HOUSING_CATALOG,
  HOUSING_COLORS,
  HOUSING_MATERIALS,
  HOUSING_TILE_SIZE,
  HOUSING_WALL_HEIGHT,
  HousingColorId,
  HousingEdge,
  HousingKind,
  HousingMaterial,
  HousingMode,
  HousingStageId,
  HudSnapshot,
  InteractableHint,
  Inventory,
  isSummonSkillId,
  JEWEL_SOCKET_COUNT,
  JewelBonusSummary,
  JewelId,
  MapPing,
  MapPingKind,
  MATERIAL_ITEMS_CATALOG,
  MaterialItemId,
  MinimapEntity,
  MOUNT_CATALOG,
  MountSpec,
  MountType,
  MONSTER_SUMMON_SKILLS,
  MonsterSkillCastId,
  MonsterSpecies,
  NearbyMonsterOverlay,
  PlayerClassId,
  PlayerUpgrades,
  PROFICIENCY_CATALOG,
  ProficiencyId,
  ProficiencySnapshot,
  ProficiencyState,
  QuestId,
  QuestSnapshot,
  SaveMetaSummary,
  SEED_CATALOG,
  SeedId,
  SharedSpawnedMonsterPayload,
  SPAWN_EGGS_CATALOG,
  SpawnEggId,
  SpiritRank,
  SummonSkillId,
  TimePreset,
  TRIAL_TOWER_FLOORS,
  WARRIOR_SKILLS_CATALOG,
  WarriorSkillId,
  WarriorSkillSnapshot,
  WAVE_DROP_PATTERNS,
  WaveDropPatternSpec,
  WeaponId,
  WEAPONS_CATALOG,
  WeaponSpec,
  WeatherKind,
  WORLD_TIERS,
  WorldRecord,
  getHousingPieceCost,
  getHousingPieceMaxDurability,
  getHousingRepairCost,
} from './types';
import { SoundEngine } from './audio';
import { createProceduralTextures, ProceduralTexturePack } from './textures';
import {
  buildTerrainMesh,
  buildWaterMeshes,
  COAST_PIER_X,
  COAST_PIER_Z,
  getTerrainHeight,
  getBiomeAt,
  getWaterDepthAt,
  getWaterSurfaceAt,
  isWaterAt,
  WorldWaterBundle,
} from './terrain';
import { CatWarriorRig, createCatWarrior } from './catWarrior';
import { WorldEnvironmentController } from './environment';
import { MonsterLibrary, WorldMonster } from './monsters';
import {
  canonicalizeEdge,
  getHousingTileWalkableY,
  getStairsAscentGridDelta,
  getTileSlotKey,
  getTileWorldPose,
  HousingGhostRig,
  HousingLibrary,
  isFixtureKind,
  isFurnitureKind,
  isGroundDeckKind,
  isInteractiveDoorKind,
  isTopCoverKind,
  isWalkableTopKind,
  isWallKind,
  isWallMountedKind,
  neighborMaskToSig,
  PlacedHousingTile,
  TileNeighborMask,
  updateFarmPlotVisual,
  updateTileDamageVisual,
} from './housing';
import {
  clearSavedGame,
  createEmptyDailyQuestState,
  DailyQuestSaveState,
  formatSavedTime,
  GameSaveData,
  getSaveSummary,
  getTodayDateKey,
  isValidSaveData,
  isValidSavedTile,
  loadDailyQuestState,
  loadGameFromStorage,
  loadWorldData,
  saveDailyQuestState,
  saveGameToStorage,
  saveWorldData,
  VALID_HOUSING_COLORS,
} from './saveSystem';
import {
  ClaimedLandPlot,
  createBiomeAtmosphereDecorations,
  createCoastalPierLandmark,
  createForestElvenShrine,
  createForestHerbalistGreenhouse,
  createForestPondBoathouse,
  createForestRangerLodge,
  createForestTreehouseComplex,
  createLandPlotVisual,
  createWindUpdraftMesh,
  createMineEntranceLandmark,
  createOtherPlayerHouse,
  createParticlePool,
  createRuinsLandmark,
  createScenicWaterStructures,
  createScenicWaterfallLandmark,
  createTrialDungeonArena,
  createTrialTowerLandmark,
  createVolcanoCavernArena,
  createVolcanoLandmark,
  createWaterfallCavernArena,
  OtherPlayerPlot,
  ParticlePool,
  ScenicWaterStructuresRig,
  ScenicWaterfallRig,
  StaticCollider,
  TRIAL_DUNGEON_RADIUS,
  TRIAL_DUNGEON_X,
  TRIAL_DUNGEON_Y,
  TRIAL_DUNGEON_Z,
  TrialDungeonArenaRig,
  VOLCANO_CAVERN_RADIUS,
  VOLCANO_CAVERN_X,
  VOLCANO_CAVERN_Y,
  VOLCANO_CAVERN_Z,
  VolcanoCavernArenaRig,
  WalkableDeck,
  WATERFALL_CAVERN_RADIUS,
  WATERFALL_CAVERN_X,
  WATERFALL_CAVERN_Y,
  WATERFALL_CAVERN_Z,
  WaterfallCavernArenaRig,
  WorldAssetLibrary,
  WorldDoorHandle,
  WorldLandmark,
  WorldResourceNode,
} from './worldObjects';
import {
  MultiplayerClient,
  MultiplayerTransport,
  RemotePlayerPayload,
  RoomDailyQuestPayload,
  SharedHousingPayload,
  SharedPlotPayload,
} from './multiplayer';
import {
  GameSettings,
  getDefaultSettings,
  loadLocalPlayerStats,
  PlayerStatistics,
  saveLocalPlayerStats,
} from './userConfig';
import { SpatialHashGrid } from './spatialGrid';
import { spawnTierWorldContent } from './worldSpawner';
import {
  BossHazardEntry,
  clearBossHazardsPool,
  createBossHazardPool,
  executeWaveDropBossPattern,
  updateWaveDropHazards,
  WaveDropCombatHost,
} from './waveDropCombat';

// Pre-allocated module-scope scratch objects (zero GC in render loop)
const _moveDir = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camOrigin = new THREE.Vector3();
const _camRayDir = new THREE.Vector3();
const _waterSunDir = new THREE.Vector3();
const _waterSunColor = new THREE.Color();
const _waterSkyHorizon = new THREE.Color();
const _waterSkyZenith = new THREE.Color();
const _waterFogColor = new THREE.Color();
const _waterEnvPayload = {
  elapsed: 0,
  sunDir: _waterSunDir,
  sunColor: _waterSunColor,
  skyHorizon: _waterSkyHorizon,
  skyZenith: _waterSkyZenith,
  fogColor: _waterFogColor,
  fogDensity: 0.0024,
  nightFactor: 0,
};
const _camLookAt = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const WEAPON_SPEC_BY_ID = new Map<WeaponId, WeaponSpec>(WEAPONS_CATALOG.map((w) => [w.id, w]));

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface EmoteBroadcastPayload {
  emoteId: EmoteId | null;
  x: number;
  y: number;
  z: number;
  yaw: number;
  timestamp: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onFloatingFeedback: (item: FloatingFeedback) => void;
  onOpenWorkshop: (tab: 'forge' | 'armor' | 'inventory' | 'expand') => void;
  onOpenCooking?: () => void;
  onOpenTrialTower?: () => void;
  onToggleQuestLog?: () => void;
  onToggleEmoteWheel?: () => void;
  onToggleMastery?: () => void;
  onToggleWorldMap?: () => void;
  onEmoteBroadcast?: (payload: EmoteBroadcastPayload) => void;
}

interface RemotePlayerEntity {
  id: string;
  name: string;
  playerClass: PlayerClassId;
  rig: CatWarriorRig;
  nameplate: THREE.Sprite;
  nameTex: THREE.CanvasTexture;
  nameMat: THREE.SpriteMaterial;
  x: number;
  y: number;
  z: number;
  yaw: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  targetYaw: number;
  speed: number;
  isSprinting: boolean;
  isGrounded: boolean;
  swingTimer: number;
  weapon: WeaponId;
  armor: ArmorId;
  emote: EmoteId | null;
  emoteTime: number;
  heldFood: FoodId | null;
  eating: boolean;
  eatAnimTimer: number;
  hp: number;
  maxHp: number;
  level: number;
  cachedGroundY: number;
  lastGroundX: number;
  lastGroundZ: number;
}

interface SoulWispEntity {
  id: string;
  species: MonsterSpecies;
  label: string;
  x: number;
  y: number;
  z: number;
  ttl: number;
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
}

interface ActiveSummonEntity {
  uid: string;
  species: MonsterSpecies;
  label: string;
  accentHex: string;
  element: ElementKind;
  monster: WorldMonster;
  hp: number;
  maxHp: number;
  attackDamage: number;
  skillCooldowns: [number, number];
  autoAttackCd: number;
  skillAnimTimer: number;
}

interface PlayerMountRig {
  type: MountType;
  group: THREE.Group;
  bodyGroup: THREE.Group;
  legs: THREE.Group[];
  tail?: THREE.Object3D;
  hopPhase: number;
}

interface GuardianPetEntity {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  legs: THREE.Group[];
  tail?: THREE.Object3D;
  hopPhase: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  attackCd: number;
  targetMonster: WorldMonster | null;
  targetMonsterId: string | null;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private fog!: THREE.FogExp2;
  private environment!: WorldEnvironmentController;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private textures!: ProceduralTexturePack;
  private assets!: WorldAssetLibrary;
  private monsterLib!: MonsterLibrary;
  private housingLib!: HousingLibrary;
  private terrainMesh!: THREE.Mesh;
  private particles!: ParticlePool;
  private catRig!: CatWarriorRig;
  public readonly sound = new SoundEngine();

  private resources: WorldResourceNode[] = [];
  private monsters: WorldMonster[] = [];
  private landmarks: WorldLandmark[] = [];
  private placedHouses: PlacedHousingTile[] = [];
  private staticColliders: StaticCollider[] = [];
  private walkableDecks: WalkableDeck[] = [];
  private completedHouseCells = new Set<string>();
  private waterBundle: WorldWaterBundle | null = null;
  private otherPlayerPlots: OtherPlayerPlot[] = [];
  private claimedPlots: ClaimedLandPlot[] = [];
  private plotCounter = 1;
  private suppressedResourceIds = new Set<string>();
  private lanterns: Array<{ x: number; z: number; group: THREE.Group; flame: THREE.Mesh; light: THREE.PointLight }> = [];
  private windUpdrafts: Array<{ x: number; y: number; z: number; group: THREE.Group }> = [];
  private biomeDecorGroup: THREE.Group | null = null;
  private frontierRingMesh!: THREE.Mesh;
  private trialArenaRing: THREE.Mesh | null = null;
  private trialDungeonRig: TrialDungeonArenaRig | null = null;
  private inTrialDungeon = false;
  private dungeonReturnPos = { x: 24.0, z: -56.0 };
  private trialTowerActiveFloor: number | null = null;
  private trialTowerHighestCleared = 0;
  private trialTowerLastCleared: number | null = null;
  private trialBossId: string | null = null;

  // Enterable World Structure Doors & Hidden Waterfall Cavern ("웨이브 드롭")
  private worldDoors: WorldDoorHandle[] = [];
  private cameraBlockers: Array<{ x: number; z: number; radius: number; meshes: THREE.Mesh[] }> = [];
  private nearbyCameraMeshesScratch: THREE.Mesh[] = [];
  private waterfallCavernRig: WaterfallCavernArenaRig | null = null;
  private inWaterfallCavern = false;
  private waterfallDwellTimer = 0;
  private waterfallReturnPos = { x: 22.5, z: 13.5 };
  private volcanoCavernRig: VolcanoCavernArenaRig | null = null;
  private inVolcanoCavern = false;
  private volcanoDwellTimer = 0;
  private lavaDwellTimer = 0;
  private waveDropBossId: string | null = null;
  private waveDropIntroSeq = 0;
  private waveDropIntroEvent: {
    seq: number;
    title: string;
    subtitle: string;
    name: string;
  } | null = null;
  private waveDropPatternCursor = 0;
  private activeWaveDropPattern: WaveDropPatternSpec | null = null;
  private lastMonsterSoundAt = 0;
  private bossHazardGroup: THREE.Group | null = null;
  private bossHazards: BossHazardEntry[] = [];
  private resourceGrid = new SpatialHashGrid<WorldResourceNode>(14);
  private staticColliderGrid = new SpatialHashGrid<StaticCollider>(14);
  private nearbyResourceScratch: WorldResourceNode[] = [];
  private nearbyColliderScratch: StaticCollider[] = [];

  private frontierRingRadius = WORLD_TIERS[0].radius;
  private targetFrontierRadius = WORLD_TIERS[0].radius;
  private worldDeferredBooted = false;
  private isSwimming = false;
  private breath = 100;
  private maxBreath = 100;
  private swimSplashTimer = 0;
  private breathDamageTimer = 0;

  // World & Mode State (Survival vs Creative + Multi-World Registry)
  private gameMode: GameMode = 'survival';
  private currentWorldId: string | null = null;
  private currentWorldName = '아키포우 월드';
  private worldIsMultiplayer = false;
  private worldRoomCode = 'main';

  // Real-Time Multiplayer State (Unified Shared Server: WebSocket + HTTP fallback)
  private mpClient: MultiplayerClient | null = null;
  private mpConnected = false;
  private mpTransport: MultiplayerTransport = 'offline';
  private mpServerHost = '';
  private mpRoomId = 'main';
  private mpPlayerId = '';
  private mpPlayerName = '';
  private mpSendTimer = 0;
  private lastSentMpSig = '';
  private mpForceHeartbeatTimer = 0;
  private pendingNeighborsRefresh = false;
  private pendingHudEmit = false;
  private remotePlayers = new Map<string, RemotePlayerEntity>();
  // 관전 시스템 (Spectate)
  private spectatingPlayerId: string | null = null;
  // 탑승 동물 탈것 시스템 (Mount)
  private isMounted = false;
  private mountType: MountType = 'frost_wolf';
  private unlockedMounts: MountType[] = [];
  private mountRig: PlayerMountRig | null = null;
  // 주거지 가옥 수호 펫 시스템 (House Guardian Pet)
  private guardianPet: GuardianPetEntity | null = null;
  private guardianPetSpawnTimer = 0;
  // 순간이동 요청/수락 시스템 (Teleport Request)
  private pendingTeleportRequest: { fromPlayerId: string; fromPlayerName: string; expiresAt: number } | null = null;
  private mapPings: MapPing[] = [];
  private pingBeaconsGroup: THREE.Group | null = null;
  private pingBeacons = new Map<
    string,
    { group: THREE.Group; ring: THREE.Mesh; beam: THREE.Mesh; expiresAt: number }
  >();
  // 3D Footprint Decal System (발자국 시스템)
  private footprintsGroup: THREE.Group | null = null;
  private footprintMeshes: Array<{ mesh: THREE.Mesh; createdAt: number; life: number }> = [];
  private footprintLeft = false;

  // Modular Tile-Connected ArcheAge Housing State
  private housingCounter = 1;
  private housingMode: HousingMode = 'off';
  private housingActiveStage: HousingStageId = 2;
  private selectedBlueprint: HousingKind = 'floor';
  private selectedMaterial: HousingMaterial = 'wood';
  private selectedColor: HousingColorId = 'natural';
  private placingFromInventory: 'workbench' | 'cooking_counter' | null = null;
  private housingGridSnap = true;
  private housingFreeRotate = false;
  private housingFreeYawDeg = 0;
  private housingHeightOffset = 0;
  private selectedHouseId: string | null = null;
  private ghostRig: HousingGhostRig | null = null;
  private ghostGx = 0;
  private ghostGz = 0;
  private ghostLevel = 0;
  private ghostEdge: HousingEdge | null = null;
  private ghostRotationStep = 0; // 0..3 (90 deg increments)
  private ghostEffectiveRotStep = 0; // resolved rotation/side for wall_torch
  private ghostRotationY = 0;
  private ghostBaseY = 0;
  private ghostEffectiveHeightOffset = 0;
  private ghostX = 0;
  private ghostY = 0;
  private ghostZ = 0;
  private ghostSnapped = false;
  private ghostValid = false;
  private ghostInvalidReason: string | null = null;
  private movingOriginalPose: {
    gx: number;
    gz: number;
    level: number;
    edge: HousingEdge | null;
    rotationStep: number;
    rotationY: number;
    gridSnapped: boolean;
    heightOffset: number;
    x: number;
    z: number;
    baseY: number;
  } | null = null;
  private hasHoveredTerrain = false;
  private lastHoverNdcX = 0;
  private lastHoverNdcY = 0;

  // Save / Persistence State
  private lastSavedAt: number | null = null;
  private saveSummary: SaveMetaSummary | null = null;
  private autoSaveTimer = 0;

  // Game & Inventory / Forge state
  private phase: GamePhase = 'title';
  private playerClass: PlayerClassId = 'warrior';
  private worldTier = 1;
  private inventory: Inventory = {
    wood: 3,
    stone: 2,
    iron: 0,
    crystal: 0,
    leather: 0,
    fang: 0,
    essence: 0,
    water_jewel: 0,
    flame_stone: 0,
    potion: 1,
    apple: 2,
    berry: 2,
    mushroom: 0,
    honey: 0,
    coconut: 0,
    cactus_fruit: 0,
    carrot: 0,
    meat: 0,
    wheat: 0,
    carrot_soup: 0,
    berry_jam: 0,
    honey_wheat_bread: 0,
    grilled_skewer: 0,
    royal_steak: 0,
    carrot_seed: 2,
    berry_seed: 2,
    wheat_seed: 2,
    workbench: 0,
    cooking_counter: 0,
  };
  private hunger = 100;
  private maxHunger = 100;
  private selectedFood: FoodId = 'apple';
  private heldFoodMode = false;
  private eatAnimTimer = 0;
  private readonly eatAnimDuration = 0.72;
  private starvationTickTimer = 0;
  private cameraMode: CameraPerspectiveMode = 'third_back';
  private isFullscreen = false;
  private upgrades: PlayerUpgrades = { toolLevel: 1, bootsLevel: 1, armorLevel: 1 };
  private ownedWeapons: WeaponId[] = ['crystal_sword'];
  private equippedWeapon: WeaponId = 'crystal_sword';
  private ownedArmors: ArmorId[] = ['pioneer_denim'];
  private equippedArmor: ArmorId = 'pioneer_denim';
  private equippedJewels: Array<JewelId | null> = Array.from({ length: JEWEL_SOCKET_COUNT }, () => null);
  private autoEquipTool = true;
  private manualEquipHoldTimer = 0;
  private autoIdleReturnTimer = 0;
  private hotbarSlots: HotbarItemId[] = [...DEFAULT_HOTBAR_SLOTS];
  private level = 1;
  private exp = 0;
  private nextExp = 40;
  private harvestedTotal = 0;
  private plantedSaplings = 0;
  private woodGathered = 0;
  private stoneGathered = 0;
  private ironGathered = 0;
  private leatherGathered = 0;
  private monstersDefeated = 0;
  private bossesDefeated = 0;
  private observedNightWildlife = false;
  private playerStats: PlayerStatistics = loadLocalPlayerStats();
  private statsSaveTimer = 0;
  private claimedQuests = new Set<QuestId>();
  private notifiedQuests = new Set<QuestId>();
  private dailyQuestState: DailyQuestSaveState = loadDailyQuestState();
  private roomDailyProgress: Partial<Record<DailyQuestId, number>> = {};
  private roomDailyContributors: Partial<Record<DailyQuestId, string>> = {};
  private notifiedDailyQuests = new Set<DailyQuestId>();
  private mpRoomGameMode: GameMode = 'survival';

  // Warrior Skill Mastery, Extra Water Skills, Skill Slots & 4-Branch Proficiency System
  private skillMasteryPoints = 1;
  private skillRanks: Record<WarriorSkillId, number> = {
    whirlwind: 1,
    vanguard_dash: 1,
    earthbreaker: 1,
    warcry: 1,
  };
  private extraSkillRanks: Record<ExtraSkillId, number> = {
    tidal_slash: 1,
    abyssal_vortex: 1,
  };
  private equippedSkillSlots: [AnySkillId, AnySkillId, AnySkillId, AnySkillId] = [
    'whirlwind',
    'vanguard_dash',
    'earthbreaker',
    'warcry',
  ];
  private skillCooldowns: Record<WarriorSkillId, number> = {
    whirlwind: 0,
    vanguard_dash: 0,
    earthbreaker: 0,
    warcry: 0,
  };
  private extraSkillCooldowns: Record<ExtraSkillId, number> = {
    tidal_slash: 0,
    abyssal_vortex: 0,
  };
  private activeSkillAnim: WarriorSkillId | null = null;
  private skillAnimTimer = 0;
  private skillAnimDuration = 0.5;
  private warcryBuffRemaining = 0;
  private warcryBuffDuration = 8;
  private advancementTier: 0 | 1 | 2 = 0;
  private capturedMonsters: MonsterSpecies[] = [];
  private summonCooldowns: Record<string, number> = {};
  private soulWisps: SoulWispEntity[] = [];
  private activeSummons: ActiveSummonEntity[] = [];
  private soulWispCounter = 1;
  private summonUidCounter = 1;
  private proficiencies: Record<ProficiencyId, ProficiencyState> = {
    combat: { level: 1, exp: 0, nextExp: 60 },
    logging: { level: 1, exp: 0, nextExp: 60 },
    mining: { level: 1, exp: 0, nextExp: 60 },
    craft: { level: 1, exp: 0, nextExp: 60 },
  };

  // Player kinematics & survival
  private playerX = 0;
  private playerY = 0;
  private playerZ = 6.2;
  private playerYaw = Math.PI;
  private prevPlayerYaw = Math.PI;
  private velX = 0;
  private velY = 0;
  private velZ = 0;
  private isGrounded = true;
  private isFlying = false;
  private lastJumpTapMs = 0;
  private mobileFlyDir: -1 | 0 | 1 = 0;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private hp = 100;
  private maxHp = 100;
  private playerHurtCooldown = 0;
  private stamina = 100;
  private maxStamina = 100;
  private staminaExhausted = false;
  private landSquash = 0;
  private footstepTimer = 0;

  // Emote state (multiplayer-broadcastable)
  private activeEmote: EmoteId | null = null;
  private emoteTime = 0;
  private emoteDuration = 0;
  private monsterCounter = 1;

  // Gathering / interaction state
  private swingTimer = 0;
  private gatherCooldown = 0;
  private activeGatherNode: WorldResourceNode | null = null;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private bannerMessage: string | null = null;
  private bannerTimer = 0;
  private feedbackCounter = 1;
  private nodeCounter = 1;
  private wasNightUndeadActive = false;

  // Camera state
  private cameraYaw = 0;
  private cameraPitch = 0.36;
  private cameraDist = 7.6;
  private targetCameraDist = 7.6;
  private cameraShoulderOffset = 0;
  private titleOrbitAngle = 0.45;
  private titleCameraMode: 'scenic' | 'character' = 'scenic';
  private waterfallRig: ScenicWaterfallRig | null = null;
  private waterStructuresRig: ScenicWaterStructuresRig | null = null;
  private meadowGrassMesh: THREE.InstancedMesh | null = null;
  private meadowGrassMaxCount = 1200;

  // Optimization & Settings state
  private settings: GameSettings = getDefaultSettings();
  private cullDistance = 125;
  private frustum = new THREE.Frustum();
  private frustumMatrix = new THREE.Matrix4();
  private cullSphere = new THREE.Sphere();
  private frameCounter = 0;
  private fpsAccumTime = 0;
  private fpsAccumFrames = 0;
  private currentFps = 60;
  private lastRenderTimeMs = 0;

  // Input state (Keyboard + Mouse + Multi-Touch Mobile Joystick/Camera/Pinch)
  private heldKeys = new Set<string>();
  private mobileMoveX = 0;
  private mobileMoveZ = 0;
  private mobileSprint = false;
  private isDraggingCamera = false;
  private cameraLocked = false;
  private pointerLockActive = false;
  private ctrlLockToggledAt = 0;
  private ctrlDownWithoutCombo = false;
  private activeCamPointerId: number | null = null;
  private activePointers = new Map<number, { x: number; y: number }>();
  private pinchLastDist = 0;
  private dragMovedDist = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private raycaster = new THREE.Raycaster();

  // Loop & lifecycle
  private running = false;
  private disposed = false;
  private frameId = 0;
  private lastTimeMs = 0;
  private elapsedTime = 0;
  private hudEmitTimer = 0;
  private cachedStaticMinimap: MinimapEntity[] = [];
  private staticMinimapCacheTimer = 0;
  private webglError: string | null = null;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      52,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.06,
      580,
    );

    this.initScene();
    this.bindEvents();
    this.startLoop();
  }

  private getEquippedSpec(): WeaponSpec {
    return WEAPON_SPEC_BY_ID.get(this.equippedWeapon) || WEAPONS_CATALOG[0];
  }

  private getEquippedArmorSpec(): ArmorSpec {
    return ARMORS_CATALOG.find((a) => a.id === this.equippedArmor) || ARMORS_CATALOG[0];
  }

  public getJewelBonusSummary(): JewelBonusSummary {
    return computeJewelBonusSummary(this.equippedJewels);
  }

  public equipJewelSocket(socketIndex: number, jewelId: JewelId = 'water_jewel'): boolean {
    if (socketIndex < 0 || socketIndex >= JEWEL_SOCKET_COUNT) return false;
    this.sound.unlock();
    const current = this.equippedJewels[socketIndex];
    if (current === jewelId) {
      return this.unequipJewelSocket(socketIndex);
    }
    if (this.gameMode !== 'creative' && (this.inventory[jewelId] ?? 0) <= 0) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('보유한 물 보석이 부족합니다', 'Not enough Water Jewels', '水の宝石が不足しています'),
        '#f87171',
        this.playerX,
        this.playerY + 2.1,
        this.playerZ,
      );
      return false;
    }
    const prevKey = current as keyof typeof this.inventory | null;
    if (prevKey && this.gameMode !== 'creative') {
      this.inventory[prevKey] = (this.inventory[prevKey] ?? 0) + 1;
    }
    if (this.gameMode !== 'creative') {
      this.inventory[jewelId] = Math.max(0, (this.inventory[jewelId] ?? 0) - 1);
    }
    this.equippedJewels[socketIndex] = jewelId;
    this.recalcPlayerStats(false);
    this.sound.playMasteryUp();
    this.particles.spawnRing(this.playerX, this.playerY + 0.15, this.playerZ, 0x38bdf8, 2.8);
    this.particles.spawnBurst(this.playerX, this.playerY + 1.15, this.playerZ, 0x67e8f9, 18, 4.4);
    const summary = this.getJewelBonusSummary();
    this.spawnFeedback(
      tx(
        `월륜 ${socketIndex + 1}번 소켓 장착 · 공 +${summary.atkPct}% · HP +${summary.maxHp}`,
        `Moon Socket #${socketIndex + 1} Equipped · ATK +${summary.atkPct}% · HP +${summary.maxHp}`,
        `月輪ソケット${socketIndex + 1}装着 · 攻撃 +${summary.atkPct}% · HP +${summary.maxHp}`,
      ),
      '#67e8f9',
      this.playerX,
      this.playerY + 2.3,
      this.playerZ,
    );
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public unequipJewelSocket(socketIndex: number): boolean {
    if (socketIndex < 0 || socketIndex >= JEWEL_SOCKET_COUNT) return false;
    const prev = this.equippedJewels[socketIndex];
    if (!prev) return false;
    this.sound.unlock();
    this.equippedJewels[socketIndex] = null;
    if (this.gameMode !== 'creative') {
      this.inventory[prev] = (this.inventory[prev] ?? 0) + 1;
    }
    this.recalcPlayerStats(false);
    this.sound.playEquipSwap();
    this.spawnFeedback(
      tx(
        `월륜 ${socketIndex + 1}번 보석 해제`,
        `Moon Socket #${socketIndex + 1} Unequipped`,
        `月輪ソケット${socketIndex + 1}解除`,
      ),
      '#cbd5e1',
      this.playerX,
      this.playerY + 2.1,
      this.playerZ,
    );
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public toggleWorldDoor(doorId: string): boolean {
    const door = this.worldDoors.find((d) => d.id === doorId);
    if (!door) return false;
    this.sound.unlock();
    door.isOpen = !door.isOpen;
    door.targetAngle = door.isOpen ? Math.PI * 0.56 : 0;
    door.closedCollider.disabled = door.isOpen;
    this.sound.playDoorToggle(door.isOpen);
    this.spawnFeedback(
      `${tr(door.label)} ${door.isOpen ? tx('열림', 'Opened', '開') : tx('닫힘', 'Closed', '閉')}`,
      door.isOpen ? '#86efac' : '#cbd5e1',
      door.x,
      this.playerY + 2.0,
      door.z,
    );
    this.emitHudSnapshot();
    return true;
  }

  private recalcPlayerStats(refillVitals = false): void {
    const cls = getClassSpec(this.playerClass);
    const armor = this.getEquippedArmorSpec();
    const craftBonusLevels = Math.max(0, this.proficiencies.craft.level - 1);
    const jewelBonuses = this.getJewelBonusSummary();
    const advSpec =
      this.advancementTier > 0 ? CLASS_ADVANCEMENT_CATALOG[this.playerClass][this.advancementTier - 1] : null;
    const prevMaxHp = this.maxHp;
    this.maxHp = cls.baseHp + armor.bonusHp + craftBonusLevels * 6 + jewelBonuses.maxHp + (advSpec?.hpBonus ?? 0);
    this.maxStamina =
      cls.baseStamina +
      (this.upgrades.bootsLevel - 1) * 30 +
      armor.bonusStamina +
      craftBonusLevels * 5 +
      (advSpec?.staminaBonus ?? 0);
    if (refillVitals) {
      this.hp = this.maxHp;
      this.stamina = this.maxStamina;
    } else {
      if (this.maxHp > prevMaxHp) {
        this.hp = Math.min(this.maxHp, this.hp + (this.maxHp - prevMaxHp));
      } else {
        this.hp = Math.min(this.maxHp, this.hp);
      }
      this.stamina = Math.min(this.maxStamina, this.stamina);
    }
    const classArmors = ARMORS_CATALOG.filter((a) => !a.classId || a.classId === this.playerClass);
    const tierIdx = classArmors.findIndex((a) => a.id === this.equippedArmor);
    this.upgrades.armorLevel = Math.min(3, Math.max(1, tierIdx + 1));
  }

  private initScene(): void {
    try {
      const renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.22;
      const isMobile = /Mobi|Android|iPhone|iPad|Tablet/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
      renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2.0));
      renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
      renderer.shadowMap.enabled = !this.isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = false;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      this.container.appendChild(renderer.domElement);
      this.renderer = renderer;

      const pmrem = new THREE.PMREMGenerator(renderer);
      this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      pmrem.dispose();

      renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    } catch {
      this.webglError = tx(
        'WebGL 렌더링 컨텍스트를 초기화할 수 없습니다.',
        'Unable to initialize WebGL rendering context.',
        'WebGLレンダリングコンテキストを初期化できません。',
      );
      this.emitHudSnapshot();
      return;
    }

    const skyColor = new THREE.Color(0xc5e1f5);
    this.scene.background = skyColor;
    this.fog = new THREE.FogExp2(0xc5e1f5, 0.0029);
    this.scene.fog = this.fog;

    const hemi = new THREE.HemisphereLight(0xbbe0ff, 0x5c6e44, 0.92);
    hemi.position.set(0, 60, 0);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    const isMobileShadow = /Mobi|Android|iPhone|iPad|Tablet/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.15);
    sun.position.set(28, 42, 22);
    sun.castShadow = !this.isSoftwareGl;
    sun.shadow.mapSize.width = isMobileShadow ? 512 : 1024;
    sun.shadow.mapSize.height = isMobileShadow ? 512 : 1024;
    const d = 22;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 125;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sunLight = sun;

    const rim = new THREE.DirectionalLight(0xa3d4ff, 0.55);
    rim.position.set(-24, 18, -28);
    this.scene.add(rim);
    this.rimLight = rim;

    this.environment = new WorldEnvironmentController(
      this.scene,
      this.fog,
      this.sunLight,
      this.hemiLight,
      this.rimLight,
      this.sound,
    );

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.assets = new WorldAssetLibrary(this.textures);
    this.monsterLib = new MonsterLibrary();
    this.housingLib = new HousingLibrary(this.textures);

    const terrain = buildTerrainMesh(this.textures.grassGround);
    this.terrainMesh = terrain;
    this.scene.add(terrain);

    this.saveSummary = getSaveSummary();
    if (this.saveSummary) {
      this.lastSavedAt = this.saveSummary.savedAt;
    }

    this.waterBundle = buildWaterMeshes();
    this.scene.add(this.waterBundle.group);

    const ringGeo = new THREE.RingGeometry(0.992, 1.0, 128);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x62e5ff,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    });
    this.frontierRingMesh = new THREE.Mesh(ringGeo, ringMat);
    this.frontierRingMesh.position.y = 0.45;
    this.frontierRingMesh.scale.setScalar(this.frontierRingRadius);
    this.scene.add(this.frontierRingMesh);

    const camp = this.assets.createCampfireWorkbench(0, 0.5);
    this.landmarks.push(camp);
    this.scene.add(camp.group);

    const signpost = this.assets.createSignpost(-2.6, -4.2);
    this.landmarks.push(signpost);
    this.scene.add(signpost.group);

    const monolith = this.assets.createFrontierMonolith(0, -88.0);
    this.landmarks.push(monolith);
    this.scene.add(monolith.group);

    // Northern Tower of Trials (시련의 탑 1~30층)
    const trialTower = createTrialTowerLandmark(24.0, -72.0, this.textures);
    this.landmarks.push(trialTower.landmark);
    this.scene.add(trialTower.landmark.group);
    this.staticColliders.push(...trialTower.colliders);

    // Southern Volcano Landmark at (12, 215) with zero interaction prompts (secret space)
    const volcano = createVolcanoLandmark(12.0, 215.0, this.textures);
    this.landmarks.push(volcano.landmark);
    this.scene.add(volcano.landmark.group);
    this.staticColliders.push(...volcano.colliders);

    // Scenic Waterfall Cliff & Plunge Pool Vista (featured on rotating Title screen & open world)
    this.waterfallRig = createScenicWaterfallLandmark();
    this.scene.add(this.waterfallRig.group);
    this.staticColliders.push(...this.waterfallRig.colliders);
    this.walkableDecks.push(...this.waterfallRig.decks);

    // Scenic Suspension Bridges, Arched Bridges, Stepping Stones & Pier across Background Water Bodies
    this.waterStructuresRig = createScenicWaterStructures(this.textures);
    this.scene.add(this.waterStructuresRig.group);
    this.staticColliders.push(...this.waterStructuresRig.colliders);
    this.walkableDecks.push(...this.waterStructuresRig.decks);
    this.rebuildStaticColliderGrid();

    this.catRig = createCatWarrior(this.textures);
    this.playerY = getTerrainHeight(this.playerX, this.playerZ);
    this.catRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.catRig.root.rotation.y = this.playerYaw;
    this.catRig.setEquippedWeapon(this.equippedWeapon);
    this.catRig.setEquippedArmor(this.equippedArmor);
    this.scene.add(this.catRig.root);

    this.particles = createParticlePool(180);
    this.scene.add(this.particles.group);

    this.applySettings(this.settings);
    try {
      const savedName = window.localStorage.getItem('archepaw_player_name_v1');
      if (savedName && savedName.trim().length > 0) {
        this.mpPlayerName = savedName.trim().slice(0, 16);
      }
    } catch {
      // ignore storage errors
    }
    this.emitHudSnapshot();

    // Stage 2 Deferred World Hydration (keeps shared-link first paint under ~1 frame!)
    requestAnimationFrame(() => {
      if (this.disposed) return;
      this.ensureWorldBooted();
      if (!this.isSoftwareGl && this.renderer) {
        requestAnimationFrame(() => {
          if (!this.disposed && this.renderer) {
            this.renderer.compile(this.scene, this.camera);
          }
        });
      }
    });
  }

  private registerWorldDoors(doors?: WorldDoorHandle[]): void {
    if (!doors || doors.length === 0) return;
    for (const wd of doors) {
      wd.pivot.traverse((obj) => {
        obj.userData.worldDoorId = wd.id;
        obj.userData.noCameraBlock = true;
      });
      this.worldDoors.push(wd);
    }
  }

  private registerCameraBlocker(root: THREE.Object3D, x: number, z: number, radius: number): void {
    const meshes: THREE.Mesh[] = [];
    root.traverse((obj) => {
      if (obj.userData?.noCameraBlock || obj.userData?.worldDoorId) return;
      let p: THREE.Object3D | null = obj.parent;
      while (p && p !== root) {
        if (p.userData?.noCameraBlock || p.userData?.worldDoorId) return;
        p = p.parent;
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const isTransparent = mats.some((m) => Boolean((m as THREE.Material | undefined)?.transparent));
        if (!isTransparent) {
          meshes.push(mesh);
        }
      }
    });
    if (meshes.length > 0) {
      this.cameraBlockers.push({ x, z, radius, meshes });
    }
  }

  private ensureWorldBooted(): void {
    if (this.worldDeferredBooted) return;
    this.worldDeferredBooted = true;

    const grass = this.assets.createMeadowGrassInstanced(this.meadowGrassMaxCount, 210);
    this.meadowGrassMesh = grass;
    grass.count = Math.floor(this.meadowGrassMaxCount * this.settings.grassDensity);
    grass.visible = grass.count > 0;
    this.scene.add(grass);

    const neighbor1 = createOtherPlayerHouse(
      'other_luna',
      tx('모험가 루나', 'Adventurer Luna', '冒険者ルナ'),
      tx('루나의 통나무집', "Luna's Log Cabin", 'ルナのログハウス'),
      -24.0,
      16.0,
      0.42,
      0x9b4634,
      0xeae0cb,
      this.textures,
    );
    const neighbor2 = createOtherPlayerHouse(
      'other_tor',
      tx('제작장인 토르', 'Master Smith Tor', '製作職人トール'),
      tx('토르의 석조 작업장', "Tor's Stone Workshop", 'トールの石造作業場'),
      26.0,
      -15.0,
      -0.65,
      0x43668f,
      0xd5dae0,
      this.textures,
    );
    this.otherPlayerPlots.push(neighbor1, neighbor2);
    this.scene.add(neighbor1.group);
    this.scene.add(neighbor2.group);
    this.staticColliders.push(...neighbor1.colliders, ...neighbor2.colliders);
    this.registerWorldDoors(neighbor1.doors);
    this.registerWorldDoors(neighbor2.doors);
    this.registerCameraBlocker(neighbor1.group, neighbor1.x, neighbor1.z, 12);
    this.registerCameraBlocker(neighbor2.group, neighbor2.x, neighbor2.z, 12);
    if (neighbor1.decks) this.walkableDecks.push(...neighbor1.decks);
    if (neighbor2.decks) this.walkableDecks.push(...neighbor2.decks);

    // 5-Biome Landmarks (North Desert Mine, West Wind Valley Landmarks, South Volcano Ruins, East Ocean Pier)
    const mineLandmark = createMineEntranceLandmark(-7.0, -72.0, 0.14, this.textures);
    this.scene.add(mineLandmark.group);
    this.staticColliders.push(...mineLandmark.colliders);
    this.registerWorldDoors(mineLandmark.doors);
    this.registerCameraBlocker(mineLandmark.group, -7.0, -72.0, 14);
    if (mineLandmark.decks) this.walkableDecks.push(...mineLandmark.decks);

    // 5 Spacious Forest Architectural Landmarks (33m-52m apart, zero overlap)
    const forestConfigs: Array<{ x: number; z: number; lm: ReturnType<typeof createForestRangerLodge> }> = [
      { x: -48.0, z: -36.0, lm: createForestRangerLodge(-48.0, -36.0, 0.35, this.textures) },
      { x: -90.0, z: -28.0, lm: createForestTreehouseComplex(-90.0, -28.0, -0.25, this.textures) },
      { x: -96.0, z: 24.0, lm: createForestElvenShrine(-96.0, 24.0, 0.45, this.textures) },
      { x: -42.0, z: 50.0, lm: createForestHerbalistGreenhouse(-42.0, 50.0, 0.2, this.textures) },
      { x: -62.0, z: 4.8, lm: createForestPondBoathouse(-62.0, 4.8, 0.0, this.textures) },
    ];
    for (const entry of forestConfigs) {
      const flm = entry.lm;
      this.scene.add(flm.group);
      this.staticColliders.push(...flm.colliders);
      this.registerWorldDoors(flm.doors);
      this.registerCameraBlocker(flm.group, entry.x, entry.z, 15);
      if (flm.decks) this.walkableDecks.push(...flm.decks);
    }

    const ruinsLandmark = createRuinsLandmark(14.0, 74.0, Math.PI, this.textures);
    this.scene.add(ruinsLandmark.group);
    this.staticColliders.push(...ruinsLandmark.colliders);
    this.registerWorldDoors(ruinsLandmark.doors);
    this.registerCameraBlocker(ruinsLandmark.group, 14.0, 74.0, 14);
    if (ruinsLandmark.decks) this.walkableDecks.push(...ruinsLandmark.decks);

    // Eastern Ocean Pier extending eastward (+X) from shore
    const coastPier = createCoastalPierLandmark(COAST_PIER_X, COAST_PIER_Z, Math.PI / 2, this.textures);
    this.scene.add(coastPier.group);
    this.staticColliders.push(...coastPier.colliders);
    if (coastPier.decks) {
      this.walkableDecks.push(...coastPier.decks);
    }

    // Dedicated Isolated 3D Trial Tower Dungeon Chamber at (640, 56, -640)
    this.trialDungeonRig = createTrialDungeonArena();
    this.scene.add(this.trialDungeonRig.group);

    // Dedicated Isolated Hidden Waterfall Cavern at (-640, 48, -640) & Reusable Boss Hazard Pool
    this.waterfallCavernRig = createWaterfallCavernArena();
    this.scene.add(this.waterfallCavernRig.group);
    this.initBossHazardPool();

    // Instanced Biome Atmosphere Decorations & Western Wind Valley Updraft Pads
    this.biomeDecorGroup = createBiomeAtmosphereDecorations(this.textures, !this.isSoftwareGl);
    this.scene.add(this.biomeDecorGroup);

    // Load CC0 3D Models (Khronos Fox Spirit & Duck Toy) into the Open World
    this.loadOpenWorldGltfModels();

    const updraftCoords: Array<[number, number]> = [
      [-52, -8],
      [-74, -12],
      [-78, 16],
      [-56, 28],
    ];
    for (const [ux, uz] of updraftCoords) {
      if (isWaterAt(ux, uz)) continue;
      const uy = getTerrainHeight(ux, uz);
      const uGroup = createWindUpdraftMesh();
      uGroup.position.set(ux, uy, uz);
      this.scene.add(uGroup);
      this.windUpdrafts.push({ x: ux, y: uy, z: uz, group: uGroup });
    }

    this.rebuildStaticColliderGrid();
    this.spawnTierResources(1);
    this.emitHudSnapshot();
  }

  private rebuildResourceSpatialGrid(): void {
    this.resourceGrid.rebuild(this.resources, (r) => ({
      x: r.x,
      z: r.z,
      radius: r.radius + 1.0,
    }));
  }

  private rebuildStaticColliderGrid(): void {
    this.staticColliderGrid.rebuild(this.staticColliders, (sc) => ({
      x: sc.x,
      z: sc.z,
      radius: sc.shape === 'circle' ? sc.radius : sc.halfW + sc.halfD,
    }));
  }

  private spawnTierResources(tier: number): void {
    spawnTierWorldContent(
      {
        scene: this.scene,
        assets: this.assets,
        monsterLib: this.monsterLib,
        environment: this.environment,
        resources: this.resources,
        monsters: this.monsters,
        landmarks: this.landmarks,
        staticColliders: this.staticColliders,
        otherPlayerPlots: this.otherPlayerPlots,
        nextNodeId: () => this.nodeCounter++,
        nextMonsterId: () => this.monsterCounter++,
        onResourcesChanged: () => this.rebuildResourceSpatialGrid(),
      },
      tier,
    );
  }

  // CC0 3D Models Loader & Open-World Placement (저작권 무료 CC0 glTF 3D 모델)
  private loadOpenWorldGltfModels(): void {
    const loader = new GLTFLoader();

    // 1. 신비로운 여우 정령 3D 모델 (Khronos CC0 Fox.glb)
    loader.load(
      '/assets/models/fox_spirit.glb',
      (gltf) => {
        const fox = gltf.scene;
        fox.scale.setScalar(0.018); // 적절한 크기로 스케일링
        const fx = 8.5;
        const fz = 14.2;
        const fy = getTerrainHeight(fx, fz);
        fox.position.set(fx, fy, fz);
        fox.rotation.y = -Math.PI / 3;

        // Shadow & lighting materials
        fox.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        this.scene.add(fox);

        // 정령 빛 오라 이펙트
        const auraLight = new THREE.PointLight(0xf97316, 2.2, 8);
        auraLight.position.set(fx, fy + 0.8, fz);
        this.scene.add(auraLight);
      },
      undefined,
      (err) => {
        console.warn('Could not load fox_spirit.glb (fallback to procedural):', err);
      },
    );

    // 2. 호수 수면 위의 귀여운 오리 3D 모델 (Khronos CC0 Duck.glb)
    loader.load(
      '/assets/models/duck_toy.glb',
      (gltf) => {
        const duck = gltf.scene;
        duck.scale.setScalar(0.65);
        const dx = -18.5;
        const dz = 32.4;
        const dy = getTerrainHeight(dx, dz);
        duck.position.set(dx, dy + 0.15, dz);
        duck.rotation.y = Math.PI / 4;

        duck.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        this.scene.add(duck);
      },
      undefined,
      (err) => {
        console.warn('Could not load duck_toy.glb (fallback to procedural):', err);
      },
    );
  }

  // ---------------- PUBLIC ACTIONS ----------------

  public previewClass(classId: PlayerClassId): void {
    const spec = getClassSpec(classId);
    this.playerClass = spec.id;
    this.equippedWeapon = spec.starterWeapon;
    this.equippedArmor = spec.starterArmor;
    if (this.catRig) {
      this.catRig.setClass(spec.id);
      this.catRig.setEquippedWeapon(spec.starterWeapon);
      this.catRig.setEquippedArmor(spec.starterArmor);
    }
    if (this.particles) {
      this.particles.spawnRing(this.playerX, this.playerY + 0.12, this.playerZ, parseInt(spec.accentHex.replace('#', ''), 16), 1.9);
    }
    this.sound.playEquipSwap();
    this.emitHudSnapshot();
  }

  public startWorld(world: WorldRecord, customName?: string): void {
    this.ensureWorldBooted();
    this.sound.unlock();
    this.sound.startBgm();

    this.currentWorldId = world.id;
    this.currentWorldName = world.name;
    this.gameMode = world.gameMode;
    this.worldIsMultiplayer = world.isMultiplayer;
    this.worldRoomCode = world.roomCode || 'main';

    const existingSave = loadWorldData(world.id);
    if (existingSave) {
      this.applySaveData({
        ...existingSave,
        worldId: world.id,
        worldName: world.name,
        gameMode: world.gameMode,
        isMultiplayer: world.isMultiplayer,
        roomCode: world.roomCode,
      });
      if (world.playerClass && this.playerClass !== world.playerClass) {
        this.changeClass(world.playerClass);
      }
    } else {
      this.resetWorldStateInPlace(world.playerClass, world.gameMode);
    }

    if (this.gameMode === 'creative') {
      this.applyCreativeUnlocks();
    }

    const cls = getClassSpec(this.playerClass);
    if (customName && customName.trim().length > 0) {
      this.setMultiplayerName(customName.trim());
    } else if (!this.mpPlayerName) {
      this.setMultiplayerName(cls.defaultNickname);
    }

    // Apply Multiplayer Room if enabled for this world
    if (world.isMultiplayer && world.roomCode && !this.isOffline) {
      this.joinMultiplayerRoom(world.roomCode, world.gameMode);
    } else if (!world.isMultiplayer) {
      this.mpClient?.dispose();
      this.mpClient = null;
      this.mpConnected = false;
      this.mpTransport = 'offline';
      this.mpRoomGameMode = world.gameMode;
      this.roomDailyProgress = {};
      this.roomDailyContributors = {};
      for (const id of Array.from(this.remotePlayers.keys())) {
        this.removeRemotePlayer(id);
      }
    }

    this.isFlying = false;
    this.mobileFlyDir = 0;
    this.heldFoodMode = false;
    this.eatAnimTimer = 0;
    this.catRig?.setHeldFood(null);
    this.staticMinimapCacheTimer = 0;
    this.phase = 'playing';
    this.playerStats.sessionsCount += 1;
    this.playerStats.highestLevel = Math.max(this.playerStats.highestLevel, this.level);
    this.playerStats.highestWorldTier = Math.max(this.playerStats.highestWorldTier, this.worldTier);
    saveLocalPlayerStats(this.playerStats);
    this.saveGame(true);

    if (this.gameMode === 'creative') {
      this.showBanner(
        tx(
          `[크리에이티브 · ${tr(world.name)}] 무적·무한 달리기·배고픔·체력 활성 · 가방(I)에서 모든 아이템과 몹 생성알을 하단 9칸 바에 배치하세요!`,
          `[Creative · ${tr(world.name)}] Invincibility, Infinite Stamina & Hunger Active · Drag items & spawn eggs from Bag (I) to the 9-slot bar!`,
          `[クリエイティブ · ${tr(world.name)}] 無敵・無限スタミナ有効 · バッグ(I)からアイテムやスポーンエッグを9枠バーに配置できます！`,
        ),
      );
    } else {
      this.showBanner(
        tx(
          `[서바이벌 · ${tr(world.name)}] ${tr(cls.name)}(으)로 모험을 시작합니다!${world.isMultiplayer && world.roomCode ? ` · 멀티 코드: ${world.roomCode}` : ''}`,
          `[Survival · ${tr(world.name)}] Starting your adventure as ${tr(cls.name)}!${world.isMultiplayer && world.roomCode ? ` · Room: ${world.roomCode}` : ''}`,
          `[サバイバル · ${tr(world.name)}] ${tr(cls.name)}で冒険を開始します！${world.isMultiplayer && world.roomCode ? ` · ルーム: ${world.roomCode}` : ''}`,
        ),
      );
    }
    this.emitHudSnapshot();
  }

  private applyCreativeUnlocks(): void {
    this.ownedWeapons = WEAPONS_CATALOG.map((w) => w.id);
    this.ownedArmors = ARMORS_CATALOG.map((a) => a.id);
    this.inventory = {
      wood: Math.max(this.inventory.wood, 999),
      stone: Math.max(this.inventory.stone, 999),
      iron: Math.max(this.inventory.iron, 999),
      crystal: Math.max(this.inventory.crystal, 999),
      leather: Math.max(this.inventory.leather, 999),
      fang: Math.max(this.inventory.fang, 999),
      essence: Math.max(this.inventory.essence, 999),
      water_jewel: Math.max(this.inventory.water_jewel, 6),
      flame_stone: Math.max(this.inventory.flame_stone, 6),
      potion: Math.max(this.inventory.potion, 99),
      apple: Math.max(this.inventory.apple, 99),
      berry: Math.max(this.inventory.berry, 99),
      mushroom: Math.max(this.inventory.mushroom, 99),
      honey: Math.max(this.inventory.honey, 99),
      coconut: Math.max(this.inventory.coconut, 99),
      cactus_fruit: Math.max(this.inventory.cactus_fruit, 99),
      carrot: Math.max(this.inventory.carrot, 99),
      meat: Math.max(this.inventory.meat, 99),
      wheat: Math.max(this.inventory.wheat ?? 0, 99),
      carrot_soup: Math.max(this.inventory.carrot_soup ?? 0, 99),
      berry_jam: Math.max(this.inventory.berry_jam ?? 0, 99),
      honey_wheat_bread: Math.max(this.inventory.honey_wheat_bread ?? 0, 99),
      grilled_skewer: Math.max(this.inventory.grilled_skewer ?? 0, 99),
      royal_steak: Math.max(this.inventory.royal_steak ?? 0, 99),
      carrot_seed: Math.max(this.inventory.carrot_seed ?? 0, 99),
      berry_seed: Math.max(this.inventory.berry_seed ?? 0, 99),
      wheat_seed: Math.max(this.inventory.wheat_seed ?? 0, 99),
      workbench: Math.max(this.inventory.workbench ?? 0, 99),
      cooking_counter: Math.max(this.inventory.cooking_counter ?? 0, 99),
    };
    const creativeDefaults = getCreativeDefaultHotbarForClass(this.playerClass);
    if (this.hotbarSlots.length < 9) {
      const padded = [...this.hotbarSlots];
      for (const item of creativeDefaults) {
        if (padded.length >= 9) break;
        if (!padded.includes(item)) padded.push(item);
      }
      while (padded.length < 9) padded.push('egg:forest_slime');
      this.hotbarSlots = padded.slice(0, 9);
    }
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.hunger = this.maxHunger;
    this.breath = this.maxBreath;
  }

  private resetWorldStateInPlace(classId: PlayerClassId, mode: GameMode): void {
    this.exitHousingMode();
    for (const h of this.placedHouses) this.scene.remove(h.group);
    this.placedHouses = [];
    for (const p of this.claimedPlots) this.scene.remove(p.group);
    this.claimedPlots = [];
    this.suppressedResourceIds.clear();
    for (const l of this.lanterns) this.scene.remove(l.group);
    this.lanterns = [];
    for (const r of this.resources) this.scene.remove(r.group);
    this.resources = [];
    for (const m of this.monsters) {
      m.hpBar?.dispose();
      this.scene.remove(m.group);
    }
    this.monsters = [];

    this.worldTier = 1;
    this.frontierRingRadius = WORLD_TIERS[0].radius;
    this.targetFrontierRadius = WORLD_TIERS[0].radius;
    this.frontierRingMesh.scale.setScalar(this.frontierRingRadius);
    const monolith = this.landmarks.find((l) => l.kind === 'frontier_stone');
    if (monolith) {
      const my = getTerrainHeight(0, -31.5);
      monolith.x = 0;
      monolith.y = my;
      monolith.z = -31.5;
      monolith.group.position.set(0, my, -31.5);
    }

    const cls = getClassSpec(classId);
    this.playerClass = cls.id;
    this.gameMode = mode;
    this.inventory = {
      wood: 3,
      stone: 2,
      iron: 0,
      crystal: 0,
      leather: 0,
      fang: 0,
      essence: 0,
      water_jewel: 0,
      flame_stone: 0,
      potion: 1,
      apple: 2,
      berry: 2,
      mushroom: 0,
      honey: 0,
      coconut: 0,
      cactus_fruit: 0,
      carrot: 0,
      meat: 0,
      wheat: 0,
      carrot_soup: 0,
      berry_jam: 0,
      honey_wheat_bread: 0,
      grilled_skewer: 0,
      royal_steak: 0,
      carrot_seed: 2,
      berry_seed: 2,
      wheat_seed: 2,
      workbench: 0,
      cooking_counter: 0,
    };
    this.hunger = this.maxHunger;
    this.selectedFood = 'apple';
    this.starvationTickTimer = 0;
    this.upgrades = { toolLevel: 1, bootsLevel: 1, armorLevel: 1 };
    this.ownedWeapons = [cls.starterWeapon];
    this.equippedWeapon = cls.starterWeapon;
    this.ownedArmors = [cls.starterArmor];
    this.equippedArmor = cls.starterArmor;
    this.equippedJewels = Array.from({ length: JEWEL_SOCKET_COUNT }, () => null);
    this.hotbarSlots =
      mode === 'creative' ? getCreativeDefaultHotbarForClass(cls.id) : getDefaultHotbarForClass(cls.id);
    this.catRig.setClass(cls.id);
    this.catRig.setEquippedWeapon(this.equippedWeapon);
    this.catRig.setEquippedArmor(this.equippedArmor);

    this.level = 1;
    this.exp = 0;
    this.nextExp = 40;
    this.harvestedTotal = 0;
    this.plantedSaplings = 0;
    this.woodGathered = 0;
    this.stoneGathered = 0;
    this.ironGathered = 0;
    this.leatherGathered = 0;
    this.monstersDefeated = 0;
    this.bossesDefeated = 0;
    this.observedNightWildlife = false;
    this.skillMasteryPoints = 1;
    this.skillRanks = { whirlwind: 1, vanguard_dash: 1, earthbreaker: 1, warcry: 1 };
    this.extraSkillRanks = { tidal_slash: 1, abyssal_vortex: 1 };
    this.equippedSkillSlots = ['whirlwind', 'vanguard_dash', 'earthbreaker', 'warcry'];
    this.skillCooldowns = { whirlwind: 0, vanguard_dash: 0, earthbreaker: 0, warcry: 0 };
    this.extraSkillCooldowns = { tidal_slash: 0, abyssal_vortex: 0 };
    this.summonCooldowns = {};
    this.advancementTier = 0;
    this.capturedMonsters = [];
    this.unlockedMounts = [];
    this.clearSoulWisps();
    this.clearActiveSummons();
    this.activeSkillAnim = null;
    this.skillAnimTimer = 0;
    this.warcryBuffRemaining = 0;
    this.inWaterfallCavern = false;
    this.waterfallDwellTimer = 0;
    this.waveDropBossId = null;
    this.waveDropIntroEvent = null;
    this.activeWaveDropPattern = null;
    this.clearBossHazards();
    this.proficiencies = {
      combat: { level: 1, exp: 0, nextExp: 60 },
      logging: { level: 1, exp: 0, nextExp: 60 },
      mining: { level: 1, exp: 0, nextExp: 60 },
      craft: { level: 1, exp: 0, nextExp: 60 },
    };
    this.recalcPlayerStats(true);
    this.claimedQuests.clear();
    this.notifiedQuests.clear();

    this.playerX = 0;
    this.playerZ = 6.2;
    this.playerY = getTerrainHeight(0, 6.2);
    this.playerYaw = Math.PI;
    this.velX = 0;
    this.velY = 0;
    this.velZ = 0;
    this.isFlying = false;
    this.mobileFlyDir = 0;
    this.heldFoodMode = false;
    this.eatAnimTimer = 0;
    this.catRig.setHeldFood(null);
    this.catRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.catRig.root.rotation.y = this.playerYaw;

    this.spawnTierResources(1);
    if (mode === 'creative') {
      this.applyCreativeUnlocks();
    }
  }

  public startGame(loadExistingSave = false, selectedClass?: PlayerClassId, customName?: string): void {
    this.sound.unlock();
    this.sound.startBgm();
    if (loadExistingSave && loadGameFromStorage()) {
      this.loadSavedGame(true);
      this.phase = 'playing';
      const cls = getClassSpec(this.playerClass);
      this.showBanner(
        tx(
          `[${tr(cls.name)}] 저장된 월드를 불러왔습니다 · H 키로 하우징 건축, K 키로 스킬 마스터리 확인`,
          `[${tr(cls.name)}] Saved world loaded · Press H for Housing, K for Skill Mastery`,
          `[${tr(cls.name)}] セーブワールドを読み込みました · Hキーで建築、Kキーでスキル確認`,
        ),
      );
    } else {
      const cls = getClassSpec(selectedClass || this.playerClass);
      this.playerClass = cls.id;
      this.gameMode = 'survival';
      this.advancementTier = 0;
      this.capturedMonsters = [];
      this.summonCooldowns = {};
      this.clearSoulWisps();
      this.clearActiveSummons();
      this.equippedSkillSlots = ['whirlwind', 'vanguard_dash', 'earthbreaker', 'warcry'];
      this.ownedWeapons = [cls.starterWeapon];
      this.equippedWeapon = cls.starterWeapon;
      this.ownedArmors = [cls.starterArmor];
      this.equippedArmor = cls.starterArmor;
      this.hotbarSlots = getDefaultHotbarForClass(cls.id);
      this.catRig.setClass(cls.id);
      this.catRig.setEquippedWeapon(cls.starterWeapon);
      this.catRig.setEquippedArmor(cls.starterArmor);
      this.recalcPlayerStats(true);
      if (customName && customName.trim().length > 0) {
        this.setMultiplayerName(customName.trim());
      } else if (!this.mpPlayerName) {
        this.setMultiplayerName(cls.defaultNickname);
      }
      this.phase = 'playing';
      this.showBanner(
        tx(
          `[${tr(cls.name)} · ${tr(cls.catTitle)}] 모험을 시작합니다! Q/E/R/T 전용 스킬과 제작 작업대 장비를 활용해보세요`,
          `[${tr(cls.name)} · ${tr(cls.catTitle)}] Adventure begins! Use Q/E/R/T skills and craft gear at a Workbench`,
          `[${tr(cls.name)} · ${tr(cls.catTitle)}] 冒険を始めましょう！Q/E/R/T専用スキルと作業台の装備を活用してください`,
        ),
      );
    }
    this.playerStats.sessionsCount += 1;
    this.playerStats.highestLevel = Math.max(this.playerStats.highestLevel, this.level);
    this.playerStats.highestWorldTier = Math.max(this.playerStats.highestWorldTier, this.worldTier);
    saveLocalPlayerStats(this.playerStats);
    this.emitHudSnapshot();
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase !== 'playing') {
      this.heldKeys.clear();
      this.mobileFlyDir = 0;
      if (this.cameraLocked) {
        this.setCameraLocked(false, true);
      }
    }
    if (this.catRig) {
      this.catRig.root.visible = true;
      this.catRig.headGroup.visible = phase !== 'playing' || this.cameraMode !== 'first';
    }
    this.sound.updateBgm(this.environment ? this.environment.nightFactor : 0, phase === 'playing');
    this.emitHudSnapshot();
  }

  /**
   * Saves progress cleanly and returns to the scenic Main Menu title screen.
   */
  public returnToTitle(): void {
    saveLocalPlayerStats(this.playerStats);
    if (this.phase === 'playing' || this.phase === 'paused') {
      this.saveGame(true);
    }
    if (this.housingMode !== 'off') {
      this.exitHousingMode();
    }
    if (this.trialTowerActiveFloor !== null) {
      this.exitTrialTower(true);
    }
    if (this.inWaterfallCavern) {
      this.exitWaterfallCavern(true);
    }
    this.heldKeys.clear();
    this.mobileMoveX = 0;
    this.mobileMoveZ = 0;
    this.mobileSprint = false;
    this.mobileFlyDir = 0;
    this.isFlying = false;
    this.heldFoodMode = false;
    this.eatAnimTimer = 0;
    this.catRig?.setHeldFood(null);
    this.clearSoulWisps();
    this.clearActiveSummons();
    this.mpClient?.dispose();
    this.mpClient = null;
    this.mpConnected = false;
    this.mpTransport = 'offline';
    this.lastSentMpSig = '';
    this.pendingNeighborsRefresh = false;
    this.pendingHudEmit = false;
    for (const id of Array.from(this.remotePlayers.keys())) {
      this.removeRemotePlayer(id);
    }
    this.phase = 'title';
    if (this.catRig) {
      this.catRig.root.visible = true;
      this.catRig.headGroup.visible = true;
    }
    this.titleCameraMode = 'scenic';
    this.sound.updateBgm(this.environment ? this.environment.nightFactor : 0, false);
    this.emitHudSnapshot();
  }

  public toggleMute(): boolean {
    const next = !this.sound.isMuted();
    this.sound.setMuted(next);
    return next;
  }

  public toggleBgm(): boolean {
    this.sound.unlock();
    const enabled = this.sound.toggleBgm();
    this.showBanner(
      enabled
        ? tx('배경음악 ON (낮/밤 테마 자동 전환)', 'BGM ON (Auto Day/Night Theme)', 'BGM ON（昼夜テーマ自動切替）')
        : tx('배경음악 OFF', 'BGM OFF', 'BGM OFF'),
    );
    this.emitHudSnapshot();
    return enabled;
  }

  // ---------------- SPECTATE SYSTEM (관전 시스템) ----------------

  public spectatePlayer(playerId: string | null): void {
    if (this.phase !== 'playing') return;
    if (!playerId) {
      if (this.spectatingPlayerId) {
        this.spectatingPlayerId = null;
        this.showBanner(tx('내 캐릭터 시점으로 복귀했습니다', 'Returned to own character view', '自キャラクター視点に復帰しました'));
        this.emitHudSnapshot();
      }
      return;
    }
    const target = this.remotePlayers.get(playerId);
    if (!target) {
      this.showBanner(tx('관전할 플레이어를 찾을 수 없습니다', 'Cannot find player to spectate', '観戦するプレイヤーが見つかりません'));
      return;
    }
    this.spectatingPlayerId = playerId;
    this.showBanner(tx(`[관전 모드] ${target.name} 님을 관전 중입니다`, `[Spectate] Spectating ${target.name}`, `[観戦モード] ${target.name}を観戦中`));
    this.emitHudSnapshot();
  }

  public stopSpectating(): void {
    this.spectatePlayer(null);
  }

  // ---------------- TELEPORT SYSTEM (플레이어 순간이동 요청/수락 시스템) ----------------

  public requestTeleportToPlayer(targetPlayerId: string): boolean {
    if (this.phase !== 'playing') return false;
    const target = this.remotePlayers.get(targetPlayerId);
    if (!target) {
      this.showBanner(tx('순간이동을 요청할 대상을 찾을 수 없습니다', 'Target player not found', 'テレポートを要請する対象が見つかりません'));
      return false;
    }
    this.mpClient?.sendTeleportRequest(targetPlayerId);
    this.showBanner(tx(`[순간이동] ${target.name}님에게 순간이동을 요청했습니다...`, `[Teleport] Requested teleport to ${target.name}...`, `[テレポート] ${target.name}さんにテレポートを要請しました...`));
    this.sound.playSkillDash();
    return true;
  }

  public acceptTeleportRequest(fromPlayerId?: string): boolean {
    if (this.phase !== 'playing') return false;
    const req = this.pendingTeleportRequest;
    if (!req || (fromPlayerId && req.fromPlayerId !== fromPlayerId)) {
      this.showBanner(tx('수락할 순간이동 요청이 없습니다', 'No pending teleport request', '承認するテレポート要請がありません'));
      return false;
    }
    const requesterName = req.fromPlayerName;
    const reqId = req.fromPlayerId;
    this.pendingTeleportRequest = null;
    this.mpClient?.sendTeleportAccept(reqId);
    this.showBanner(tx(`[순간이동] ${requesterName}님의 순간이동 요청을 수락했습니다!`, `[Teleport] Accepted teleport request from ${requesterName}!`, `[テレポート] ${requesterName}さんのテレポート要請を承認しました！`));
    this.sound.playSkillSlam();
    this.particles?.spawnRing(this.playerX, this.playerY + 0.15, this.playerZ, 0x38f2c8, 2.5);
    this.emitHudSnapshot();
    return true;
  }

  public declineTeleportRequest(): void {
    if (this.pendingTeleportRequest) {
      const name = this.pendingTeleportRequest.fromPlayerName;
      this.pendingTeleportRequest = null;
      this.showBanner(tx(`[순간이동] ${name}님의 요청을 거절했습니다`, `[Teleport] Declined teleport request from ${name}`, `[テレポート] ${name}さんの要請を拒否しました`));
      this.emitHudSnapshot();
    }
  }

  public teleportTo(x: number, y: number, z: number): void {
    this.playerX = x;
    this.playerZ = z;
    this.playerY = Math.max(y, getTerrainHeight(x, z));
    this.velX = 0;
    this.velY = 0;
    this.velZ = 0;
    this.catRig.root.position.set(this.playerX, this.playerY + (this.isMounted ? 0.72 : 0), this.playerZ);
    this.particles?.spawnBurst(this.playerX, this.playerY + 0.8, this.playerZ, 0x38f2c8, 24, 4.5);
    this.sound.playSkillSlam();
    this.emitHudSnapshot();
  }

  // ---------------- MOUNT SYSTEM (탑승 동물 탈것 시스템) ----------------

  public getUnlockedMounts(): MountType[] {
    if (this.gameMode === 'creative') {
      return ['frost_wolf', 'white_tiger', 'shadow_horse', 'golden_stag'];
    }
    return [...this.unlockedMounts];
  }

  public unlockMount(type: MountType, silent = false): boolean {
    if (this.unlockedMounts.includes(type)) return false;
    this.unlockedMounts.push(type);
    this.mountType = type;
    const spec = MOUNT_CATALOG.find((m) => m.id === type);
    const name = spec?.name || type;
    if (!silent) {
      this.sound.playSkillSlam();
      this.particles?.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, 0xfacc15, 25, 4.5);
      this.showBanner(
        tx(
          `[탈것 해금] 신규 탈것 '${name}'을(를) 길들여 획득했습니다! (단축키 Y 탑승)`,
          `[Mount Unlocked] You tamed & unlocked '${name}'! (Press Y to ride)`,
          `[騎乗解禁] 新規騎乗 '${name}' を手懐けました！（Yキーで騎乗）`,
        ),
      );
    }
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public toggleMount(preferredType?: MountType): boolean {
    if (this.phase !== 'playing') return false;
    this.sound.unlock();
    if (this.isMounted) {
      this.dismount();
      return false;
    } else {
      const unlocked = this.getUnlockedMounts();
      if (unlocked.length === 0) {
        this.sound.playWoodChop(false);
        this.showBanner(
          tx(
            '[탈것 미보유] 길들인 탈것이 없습니다! 야생 동물에게 먹이(F)를 주거나 제작대에서 안장을 제작하세요.',
            '[No Mounts] You have not tamed any mounts yet! Feed wild animals (F) or craft a saddle at a workbench.',
            '[騎乗未所持] 手懐けた騎乗がいません！野生動物に餌(F)をあげるか製作台で鞍を作ってください。',
          ),
        );
        return false;
      }
      const targetType = preferredType && unlocked.includes(preferredType)
        ? preferredType
        : unlocked.includes(this.mountType)
          ? this.mountType
          : unlocked[0];
      return this.mount(targetType);
    }
  }

  public mount(type: MountType = 'frost_wolf'): boolean {
    if (this.phase !== 'playing') return false;
    const unlocked = this.getUnlockedMounts();
    if (!unlocked.includes(type)) {
      this.showBanner(
        tx(
          '[탈것 미해금] 아직 획득하지 않은 탈것입니다. 야생 길들이기 또는 안장 제작으로 해금하세요!',
          '[Mount Locked] This mount is not yet unlocked! Tame wild animals or craft a saddle!',
          '[未解禁] まだ獲得していない騎乗です。手懐けるか鞍を作って解禁しましょう！',
        ),
      );
      return false;
    }
    this.isMounted = true;
    this.mountType = type;
    this.buildMountRig(type);
    const spec = MOUNT_CATALOG.find((m) => m.id === type);
    const burstColor = type === 'frost_wolf' ? 0x67e8f9 : type === 'white_tiger' ? 0xfef08a : type === 'shadow_horse' ? 0xc084fc : 0xfde047;
    this.particles.spawnBurst(this.playerX, this.playerY + 0.6, this.playerZ, burstColor, 20, 4.2);
    this.sound.playSkillDash();
    const mountLabel = spec?.name ?? type;
    const speedText = spec?.speedLabel ?? '+85%';
    this.showBanner(
      tx(
        `[탈것] ${mountLabel}에 탑승했습니다! (이동 속도 ${speedText})`,
        `[Mount] Mounted ${mountLabel}! (${speedText} Move Speed)`,
        `[騎乗] ${mountLabel}に乗りました！（移動速度 ${speedText}）`,
      ),
    );
    this.emitHudSnapshot();
    return true;
  }

  public dismount(): void {
    if (!this.isMounted) return;
    this.isMounted = false;
    if (this.mountRig) {
      this.scene.remove(this.mountRig.group);
      this.disposeObject3D(this.mountRig.group);
      this.mountRig = null;
    }
    if (this.catRig) {
      this.catRig.root.position.y = this.playerY;
    }
    this.particles.spawnBurst(this.playerX, this.playerY + 0.4, this.playerZ, 0xffffff, 12, 3.2);
    this.showBanner(tx('탈것에서 내렸습니다', 'Dismounted', '降りました'));
    this.emitHudSnapshot();
  }

  private buildMountRig(type: MountType): void {
    if (this.mountRig) {
      this.scene.remove(this.mountRig.group);
      this.disposeObject3D(this.mountRig.group);
      this.mountRig = null;
    }
    const group = new THREE.Group();
    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);

    let mainColor = 0xd0e8ff;
    let accentColor = 0x38bdf8;
    let saddleColor = 0x854d0e;
    let goldColor = 0xf59e0b;

    if (type === 'white_tiger') {
      mainColor = 0xf8fafc;
      accentColor = 0x1e293b;
      saddleColor = 0x991b1b;
      goldColor = 0xfbbf24;
    } else if (type === 'shadow_horse') {
      mainColor = 0x18181b;
      accentColor = 0x581c87;
      saddleColor = 0x3f3f46;
      goldColor = 0xa855f7;
    } else if (type === 'golden_stag') {
      mainColor = 0xfef08a;
      accentColor = 0xd97706;
      saddleColor = 0x78350f;
      goldColor = 0xfef08a;
    }

    const bodyMat = new THREE.MeshStandardMaterial({
      color: mainColor,
      roughness: 0.6,
      metalness: 0.1,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.7,
      metalness: 0.05,
    });
    const saddleMat = new THREE.MeshStandardMaterial({
      color: saddleColor,
      roughness: 0.5,
      metalness: 0.2,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: goldColor,
      roughness: 0.3,
      metalness: 0.8,
    });

    // 1. Torso
    const torsoGeo = new THREE.BoxGeometry(0.72, 0.65, 1.4);
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.position.set(0, 0.7, 0);
    bodyGroup.add(torso);

    // Saddle on back
    const saddleGeo = new THREE.BoxGeometry(0.76, 0.12, 0.65);
    const saddle = new THREE.Mesh(saddleGeo, saddleMat);
    saddle.position.set(0, 1.04, -0.05);
    bodyGroup.add(saddle);

    const saddleRimGeo = new THREE.BoxGeometry(0.78, 0.06, 0.68);
    const saddleRim = new THREE.Mesh(saddleRimGeo, goldMat);
    saddleRim.position.set(0, 1.02, -0.05);
    bodyGroup.add(saddleRim);

    // 2. Neck & Head
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.85, 0.7);
    bodyGroup.add(headPivot);

    const headGeo = new THREE.BoxGeometry(0.48, 0.44, 0.58);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.set(0, 0.2, 0.25);
    headPivot.add(head);

    // Snout
    const snoutGeo = new THREE.BoxGeometry(0.32, 0.24, 0.38);
    const snout = new THREE.Mesh(snoutGeo, bodyMat);
    snout.position.set(0, 0.12, 0.6);
    headPivot.add(snout);

    // Nose
    const noseGeo = new THREE.BoxGeometry(0.12, 0.08, 0.1);
    const nose = new THREE.Mesh(noseGeo, darkMat);
    nose.position.set(0, 0.22, 0.78);
    headPivot.add(nose);

    // Ears / Antlers
    if (type === 'golden_stag') {
      // Golden Antlers
      const antlerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 });
      const mainAntlerGeo = new THREE.CylinderGeometry(0.04, 0.06, 0.7, 5);
      const branchGeo = new THREE.CylinderGeometry(0.03, 0.04, 0.35, 4);
      for (const side of [-1, 1]) {
        const aPivot = new THREE.Group();
        aPivot.position.set(side * 0.18, 0.45, 0.15);
        aPivot.rotation.z = side * -0.35;
        aPivot.rotation.x = -0.25;
        const mainHorn = new THREE.Mesh(mainAntlerGeo, antlerMat);
        mainHorn.position.y = 0.35;
        aPivot.add(mainHorn);
        const branch = new THREE.Mesh(branchGeo, antlerMat);
        branch.position.set(side * 0.08, 0.45, 0.05);
        branch.rotation.z = side * 0.6;
        aPivot.add(branch);
        headPivot.add(aPivot);
      }
    } else {
      const earGeo = new THREE.ConeGeometry(0.12, 0.28, 4);
      earGeo.rotateY(Math.PI / 4);
      const leftEar = new THREE.Mesh(earGeo, darkMat);
      leftEar.position.set(-0.2, 0.5, 0.18);
      headPivot.add(leftEar);
      const rightEar = new THREE.Mesh(earGeo, darkMat);
      rightEar.position.set(0.2, 0.5, 0.18);
      headPivot.add(rightEar);
    }

    // Mane / Fur crest
    const crestGeo = new THREE.ConeGeometry(0.08, 0.25, 4);
    for (let k = 0; k < 3; k++) {
      const crest = new THREE.Mesh(crestGeo, darkMat);
      crest.rotation.x = -0.4;
      crest.position.set(0, 0.98 - k * 0.08, 0.35 - k * 0.25);
      bodyGroup.add(crest);
    }

    // 3. 4 Legs with articulated pivots
    const legs: THREE.Group[] = [];
    const legGeo = new THREE.BoxGeometry(0.2, 0.65, 0.22);
    const legOffsets = [
      { x: -0.32, z: 0.45 },
      { x: 0.32, z: 0.45 },
      { x: -0.32, z: -0.45 },
      { x: 0.32, z: -0.45 },
    ];
    for (let i = 0; i < 4; i++) {
      const legPivot = new THREE.Group();
      legPivot.position.set(legOffsets[i].x, 0.58, legOffsets[i].z);
      const legMesh = new THREE.Mesh(legGeo, bodyMat);
      legMesh.position.set(0, -0.28, 0);
      legPivot.add(legMesh);
      // Paws / Hooves
      const pawGeo = new THREE.BoxGeometry(0.22, 0.12, 0.26);
      const paw = new THREE.Mesh(pawGeo, darkMat);
      paw.position.set(0, -0.58, 0.02);
      legPivot.add(paw);

      bodyGroup.add(legPivot);
      legs.push(legPivot);
    }

    // 4. Tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.8, -0.7);
    const tailGeo = new THREE.CylinderGeometry(0.08, 0.14, 0.72, 6);
    tailGeo.rotateX(-0.5);
    const tail = new THREE.Mesh(tailGeo, darkMat);
    tail.position.set(0, -0.18, -0.25);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);

    group.position.set(this.playerX, this.playerY, this.playerZ);
    group.rotation.y = this.playerYaw;
    this.scene.add(group);

    this.mountRig = {
      type,
      group,
      bodyGroup,
      legs,
      tail: tailPivot,
      hopPhase: 0,
    };
  }

  // 야생 동물 탈것 매핑 및 길들이기 판정
  public getTameMountTypeForSpecies(species: MonsterSpecies): MountType | null {
    if (species === 'frost_wolf' || species === 'gale_wolf') {
      return 'frost_wolf';
    }
    if (species === 'ember_wolf') {
      return 'white_tiger';
    }
    if (species === 'meadow_boar') {
      return 'shadow_horse';
    }
    if (species === 'rock_mole') {
      return 'golden_stag';
    }
    return null;
  }

  public canTameWildMount(m: WorldMonster): boolean {
    const targetType = this.getTameMountTypeForSpecies(m.species);
    if (!targetType) return false;
    if (this.getUnlockedMounts().includes(targetType)) return false;
    const hasFood = this.inventory.meat >= 1 || this.inventory.apple >= 1 || this.inventory.berry >= 1 || this.inventory.carrot >= 1;
    return hasFood;
  }

  public tameWildMount(m: WorldMonster): boolean {
    const targetType = this.getTameMountTypeForSpecies(m.species);
    if (!targetType) return false;
    if (this.unlockedMounts.includes(targetType)) {
      this.showBanner(tx('이미 길들여 해금된 탈것입니다!', 'You have already unlocked this mount!', '既に手懐けている騎乗です！'));
      return false;
    }
    // 먹이 소모 (고기 > 당근 > 사과 > 산딸기 순)
    let foodUsed = '';
    if (this.inventory.meat >= 1) {
      this.inventory.meat -= 1;
      foodUsed = '고기';
    } else if (this.inventory.carrot >= 1) {
      this.inventory.carrot -= 1;
      foodUsed = '당근';
    } else if (this.inventory.apple >= 1) {
      this.inventory.apple -= 1;
      foodUsed = '사과';
    } else if (this.inventory.berry >= 1) {
      this.inventory.berry -= 1;
      foodUsed = '산딸기';
    } else {
      this.showBanner(tx('길들일 먹이가 부족합니다! (고기/사과/당근/베리 필요)', 'Not enough food to tame! (Need Meat/Apple/Carrot/Berry)', '餌が足りません！'));
      return false;
    }

    const success = Math.random() < 0.65;
    if (success) {
      this.unlockMount(targetType);
      this.sound.playSkillSlam();
      this.particles?.spawnBurst(m.x, m.y + 0.8, m.z, 0xfacc15, 30, 4.8);
      // 길들인 몬스터는 온순해져 필드에서 퇴장
      this.disposeMonsterInstance(m);
      const idx = this.monsters.indexOf(m);
      if (idx >= 0) this.monsters.splice(idx, 1);
      return true;
    } else {
      this.sound.playWoodChop(false);
      this.particles?.spawnBurst(m.x, m.y + 0.5, m.z, 0xef4444, 12, 2.5);
      this.showBanner(
        tx(
          `[길들이기 실패] 야생 ${tr(m.label)}이(가) ${foodUsed}만 먹고 경계합니다! 다시 시도해보세요.`,
          `[Taming Failed] The wild beast ate ${foodUsed} and fled slightly! Try again!`,
          `[手懐け失敗] 野生生物が警戒しています！もう一度お試しください。`,
        ),
      );
      this.emitHudSnapshot();
      return false;
    }
  }

  // ---------------- GUARDIAN PET SYSTEM (가옥 수호 펫 시스템) ----------------

  private updateGuardianPet(dt: number): void {
    if (this.placedHouses.length === 0) {
      if (this.guardianPet) {
        this.scene.remove(this.guardianPet.group);
        this.disposeObject3D(this.guardianPet.group);
        this.guardianPet = null;
      }
      return;
    }

    // Find center of player's houses
    let sumX = 0;
    let sumZ = 0;
    let validCount = 0;
    for (const h of this.placedHouses) {
      if (h.group.visible) {
        sumX += h.x;
        sumZ += h.z;
        validCount++;
      }
    }
    if (validCount === 0) return;
    const homeX = sumX / validCount;
    const homeZ = sumZ / validCount;
    const homeY = getTerrainHeight(homeX, homeZ);

    if (!this.guardianPet) {
      this.guardianPetSpawnTimer += dt;
      if (this.guardianPetSpawnTimer >= 1.5) {
        this.guardianPetSpawnTimer = 0;
        this.spawnGuardianPet(homeX, homeY, homeZ);
      }
      return;
    }

    const pet = this.guardianPet;
    pet.attackCd = Math.max(0, pet.attackCd - dt);

    // Target detection: prioritize monsters within 22m of the house
    let nearestEnemy: WorldMonster | null = null;
    let nearestDist = Infinity;
    for (const m of this.monsters) {
      if (m.isDead || !m.group.visible) continue;
      const dHouse = Math.hypot(m.x - homeX, m.z - homeZ);
      if (dHouse <= 24.0) {
        const dPet = Math.hypot(m.x - pet.x, m.z - pet.z);
        if (dPet < nearestDist) {
          nearestDist = dPet;
          nearestEnemy = m;
        }
      }
    }

    pet.targetMonster = nearestEnemy;
    pet.targetMonsterId = nearestEnemy ? nearestEnemy.id : null;

    let targetX = homeX;
    let targetZ = homeZ;
    const isChasing = Boolean(nearestEnemy);

    if (nearestEnemy) {
      targetX = nearestEnemy.x;
      targetZ = nearestEnemy.z;
    } else {
      // Gentle patrol around home
      const patrolAng = this.elapsedTime * 0.45;
      targetX = homeX + Math.cos(patrolAng) * 4.5;
      targetZ = homeZ + Math.sin(patrolAng) * 4.5;
    }

    const dx = targetX - pet.x;
    const dz = targetZ - pet.z;
    const distToTarget = Math.hypot(dx, dz);
    const stopDist = isChasing ? 1.6 : 0.4;

    if (distToTarget > stopDist) {
      const speed = isChasing ? 8.2 : 3.4;
      const moveStep = Math.min(distToTarget, speed * dt);
      const moveDirX = dx / distToTarget;
      const moveDirZ = dz / distToTarget;
      pet.x += moveDirX * moveStep;
      pet.z += moveDirZ * moveStep;
      const desiredYaw = Math.atan2(moveDirX, moveDirZ);
      let yDiff = desiredYaw - pet.yaw;
      while (yDiff > Math.PI) yDiff -= Math.PI * 2;
      while (yDiff < -Math.PI) yDiff += Math.PI * 2;
      pet.yaw += yDiff * Math.min(1, 14 * dt);

      pet.hopPhase += dt * (isChasing ? 14 : 7);
      const stride = Math.sin(pet.hopPhase) * 0.48;
      if (pet.legs.length >= 4) {
        pet.legs[0].rotation.x = stride;
        pet.legs[1].rotation.x = -stride;
        pet.legs[2].rotation.x = -stride;
        pet.legs[3].rotation.x = stride;
      }
      pet.bodyGroup.position.y = Math.abs(Math.sin(pet.hopPhase)) * 0.12;
    } else {
      if (pet.legs.length >= 4) {
        pet.legs[0].rotation.x *= 0.8;
        pet.legs[1].rotation.x *= 0.8;
        pet.legs[2].rotation.x *= 0.8;
        pet.legs[3].rotation.x *= 0.8;
      }
      pet.bodyGroup.position.y = 0;
    }

    pet.y = getTerrainHeight(pet.x, pet.z);
    pet.group.position.set(pet.x, pet.y, pet.z);
    pet.group.rotation.y = pet.yaw;

    // Attack near target
    if (nearestEnemy && distToTarget <= 2.4 && pet.attackCd <= 0) {
      pet.attackCd = 0.95;
      const dmg = 24 + Math.round(this.worldTier * 8);
      this.damageMonster(nearestEnemy, dmg, 4.8, tx('수호 펫 공격', 'Guardian Pet Strike', '守護ペット攻撃'));
      this.particles.spawnBurst(nearestEnemy.x, nearestEnemy.y + 0.8, nearestEnemy.z, 0x38bdf8, 12, 3.8);
      this.sound.playSkillSlam();
      this.spawnFeedback(`펫 공격! -${dmg}`, '#7dd3fc', nearestEnemy.x, nearestEnemy.y + 2.0, nearestEnemy.z);
    }
  }

  private spawnGuardianPet(x: number, y: number, z: number): void {
    const group = new THREE.Group();
    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);

    // Cute Guardian Lynx / Arctic Cat Pet model
    const furMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.5,
      metalness: 0.1,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: 0xf0f9ff,
      roughness: 0.6,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      roughness: 0.7,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
    });

    // Body
    const bodyGeo = new THREE.BoxGeometry(0.42, 0.38, 0.72);
    const body = new THREE.Mesh(bodyGeo, furMat);
    body.position.set(0, 0.42, 0);
    bodyGroup.add(body);

    const bellyGeo = new THREE.BoxGeometry(0.38, 0.16, 0.64);
    const belly = new THREE.Mesh(bellyGeo, bellyMat);
    belly.position.set(0, 0.32, 0);
    bodyGroup.add(belly);

    // Head
    const headGeo = new THREE.BoxGeometry(0.36, 0.32, 0.36);
    const head = new THREE.Mesh(headGeo, furMat);
    head.position.set(0, 0.58, 0.42);
    bodyGroup.add(head);

    // Ears
    const earGeo = new THREE.ConeGeometry(0.09, 0.22, 4);
    earGeo.rotateY(Math.PI / 4);
    const lEar = new THREE.Mesh(earGeo, darkMat);
    lEar.position.set(-0.14, 0.8, 0.38);
    bodyGroup.add(lEar);
    const rEar = new THREE.Mesh(earGeo, darkMat);
    rEar.position.set(0.14, 0.8, 0.38);
    bodyGroup.add(rEar);

    // Glowing Rune Core (Float above back)
    const runeGeo = new THREE.OctahedronGeometry(0.12, 0);
    const rune = new THREE.Mesh(runeGeo, glowMat);
    rune.position.set(0, 0.82, -0.05);
    bodyGroup.add(rune);

    // 4 Little Legs
    const legs: THREE.Group[] = [];
    const legGeo = new THREE.BoxGeometry(0.14, 0.34, 0.14);
    const legCoords = [
      { x: -0.16, z: 0.22 },
      { x: 0.16, z: 0.22 },
      { x: -0.16, z: -0.22 },
      { x: 0.16, z: -0.22 },
    ];
    for (let i = 0; i < 4; i++) {
      const legPivot = new THREE.Group();
      legPivot.position.set(legCoords[i].x, 0.34, legCoords[i].z);
      const leg = new THREE.Mesh(legGeo, furMat);
      leg.position.set(0, -0.15, 0);
      legPivot.add(leg);
      bodyGroup.add(legPivot);
      legs.push(legPivot);
    }

    // Tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.45, -0.36);
    const tailGeo = new THREE.CylinderGeometry(0.05, 0.08, 0.44, 6);
    tailGeo.rotateX(-0.6);
    const tail = new THREE.Mesh(tailGeo, darkMat);
    tail.position.set(0, 0.08, -0.14);
    tailPivot.add(tail);
    bodyGroup.add(tailPivot);

    group.position.set(x, y, z);
    this.scene.add(group);

    this.guardianPet = {
      group,
      bodyGroup,
      legs,
      tail: tailPivot,
      hopPhase: 0,
      x,
      y,
      z,
      yaw: 0,
      hp: 120,
      maxHp: 120,
      attackCd: 0,
      targetMonster: null,
      targetMonsterId: null,
    };

    this.particles.spawnBurst(x, y + 0.6, z, 0x67e8f9, 20, 3.5);
    this.showBanner(tx('가옥 수호 펫이 소환되었습니다! 집 근처 몬스터를 자동 요격합니다', 'House Guardian Pet summoned! Guards against nearby monsters', '家屋守護ペットが召喚されました！周辺のモンスターを迎撃します'));
  }

  public claimQuestReward(id: QuestId): boolean {
    if (this.claimedQuests.has(id)) return false;
    const list = this.buildQuestsSnapshot();
    const q = list.find((item) => item.id === id);
    if (!q || !q.completed) return false;

    this.sound.unlock();
    this.claimedQuests.add(id);

    const rewardMap: Record<QuestId, { exp: number; inv: Partial<Inventory>; masteryPoints?: number }> = {
      gather_wood_10: { exp: 35, inv: { stone: 3 } },
      mine_stone_8: { exp: 35, inv: { wood: 3 } },
      hunt_leather_4: { exp: 45, inv: { potion: 2 } },
      defeat_mid_boss: { exp: 110, inv: { essence: 3, iron: 3 }, masteryPoints: 1 },
      forge_first_tool: { exp: 45, inv: { wood: 2, stone: 2 } },
      plant_saplings_2: { exp: 35, inv: { wood: 2 } },
      expand_tier_2: { exp: 70, inv: { iron: 2 } },
      mine_iron_6: { exp: 60, inv: { wood: 4 } },
      night_lantern_watch: { exp: 55, inv: { stone: 3 } },
      expand_tier_3: { exp: 120, inv: { crystal: 2 } },
    };

    const r = rewardMap[id];
    if (r.inv.wood) this.inventory.wood += r.inv.wood;
    if (r.inv.stone) this.inventory.stone += r.inv.stone;
    if (r.inv.iron) this.inventory.iron += r.inv.iron;
    if (r.inv.crystal) this.inventory.crystal += r.inv.crystal;
    if (r.inv.leather) this.inventory.leather += r.inv.leather;
    if (r.inv.fang) this.inventory.fang += r.inv.fang;
    if (r.inv.essence) this.inventory.essence += r.inv.essence;
    if (r.inv.potion) this.inventory.potion += r.inv.potion;
    if (r.masteryPoints) this.skillMasteryPoints += r.masteryPoints;

    this.playerStats.questsCompleted += 1;
    saveLocalPlayerStats(this.playerStats);
    this.gainExp(r.exp);
    this.sound.playQuestComplete();
    this.particles.spawnBurst(this.playerX, this.playerY + 1.4, this.playerZ, 0xfde047, 22, 4.8);
    this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0x62e5ff, 3.0);
    this.spawnFeedback(
      tx(`퀘스트 완료! (${tr(q.rewardText)})`, `Quest Clear! (${tr(q.rewardText)})`, `クエスト完了！(${tr(q.rewardText)})`),
      '#fde047',
      this.playerX,
      this.playerY + 2.3,
      this.playerZ,
    );
    this.showBanner(
      tx(
        `퀘스트 보상 수령: [${tr(q.title)}] (${tr(q.rewardText)})`,
        `Quest Reward Claimed: [${tr(q.title)}] (${tr(q.rewardText)})`,
        `クエスト報酬受取: [${tr(q.title)}] (${tr(q.rewardText)})`,
      ),
    );
    this.emitHudSnapshot();
    return true;
  }

  private buildQuestsSnapshot(): QuestSnapshot[] {
    const raw: Array<{
      id: QuestId;
      title: string;
      description: string;
      current: number;
      target: number;
      rewardText: string;
    }> = [
      {
        id: 'gather_wood_10',
        title: tx('원목 10개 채집하기', 'Gather 10 Timber', '原木10個を採集する'),
        description: tx(
          '초원의 나무를 벌목해 건축·제련용 원목을 모으세요.',
          'Chop meadow trees to gather timber for building and crafting.',
          '草原の木を伐採して建築・精錬用の原木を集めましょう。',
        ),
        current: Math.min(this.woodGathered, 10),
        target: 10,
        rewardText: tr('+35 EXP · 석재 +3'),
      },
      {
        id: 'mine_stone_8',
        title: tx('화강암 석재 8개 채광하기', 'Mine 8 Granite Stone', '花崗岩石材8個を採掘する'),
        description: tx(
          '필드 곳곳의 화강암 바위를 채광해 석재를 확보하세요.',
          'Mine granite rocks across the field to collect stone.',
          'フィールド各地の花崗岩を採掘して石材を確保しましょう。',
        ),
        current: Math.min(this.stoneGathered, 8),
        target: 8,
        rewardText: tr('+35 EXP · 원목 +3'),
      },
      {
        id: 'hunt_leather_4',
        title: tx('초원 몬스터 사냥 · 가죽 4개 획득', 'Hunt Meadow Beasts · 4 Hide', '草原モンスター狩猟 · 革4個獲得'),
        description: tx(
          '초원 멧돼지·이끼 슬라임을 사냥해 가죽과 전리품을 얻으세요.',
          'Hunt Meadow Boars and Moss Slimes for hide and loot.',
          '草原イノシシ・森スライムを狩って革と戦利品を得ましょう。',
        ),
        current: Math.min(this.leatherGathered, 4),
        target: 4,
        rewardText: tr('+45 EXP · 치유 물약 +2'),
      },
      {
        id: 'defeat_mid_boss',
        title: tx('중간 보스 토벌하기', 'Defeat a Field Mid-Boss', '地域中ボスを討伐する'),
        description: tx(
          '초원 북쪽의 고대 철갑 멧돼지 군주 등 구역 중간 보스를 Q/E/R/T 전사 스킬로 토벌하세요.',
          'Defeat a regional mid-boss such as the Elder Iron-Tusk Boar using Q/E/R/T skills.',
          '草原北部の古代鉄甲イノシシ君主など地域中ボスをQ/E/R/Tスキルで討伐しましょう。',
        ),
        current: Math.min(this.bossesDefeated, 1),
        target: 1,
        rewardText: tr('+110 EXP · 정수 +3 · 철광석 +3 · 스킬 +1P'),
      },
      {
        id: 'forge_first_tool',
        title: tx('제작에서 채집 도구 만들기', 'Craft a Gathering Tool', '製作で採集道具を作る'),
        description: tx(
          '제작(6번 슬롯)에서 도끼·곡괭이·사냥검을 제작하세요.',
          'Craft an axe, pickaxe, or hunting blade at your Workbench.',
          '作業台で斧・つるはし・狩猟剣を製作しましょう。',
        ),
        current: Math.min(Math.max(0, this.ownedWeapons.length - 1), 1),
        target: 1,
        rewardText: tr('+45 EXP · 원목 +2 · 석재 +2'),
      },
      {
        id: 'plant_saplings_2',
        title: tx('초원에 묘목 2그루 심기', 'Plant 2 Saplings', '草原に苗木を2本植える'),
        description: tx(
          '단축바 4번(묘목)으로 나만의 숲을 가꿔보세요.',
          'Use Sapling (Slot 4) to grow your own forest.',
          'ショートカット4番（苗木）で自分だけの森を育てましょう。',
        ),
        current: Math.min(this.plantedSaplings, 2),
        target: 2,
        rewardText: tr('+35 EXP · 원목 +2'),
      },
      {
        id: 'expand_tier_2',
        title: tx('월드 2단계 확장: 소나무 언덕', 'World Tier 2: Pine Hills', 'ワールド段階2拡張：松の丘'),
        description: tx(
          '원목 6·석재 5를 모아 북쪽 고대 경계석을 개방하세요.',
          'Gather Timber 6 & Stone 5 to unlock the Ancient Frontier Stone.',
          '原木6・石材5を集めて北の古代境界石を開放しましょう。',
        ),
        current: this.worldTier >= 2 ? 1 : 0,
        target: 1,
        rewardText: tr('+70 EXP · 철광석 +2'),
      },
      {
        id: 'mine_iron_6',
        title: tx('철광석 6개 채광하기', 'Mine 6 Iron Ore', '鉄鉱石を6個採掘する'),
        description: tx(
          '2단계 소나무 언덕의 철광맥에서 철광석을 채광하세요.',
          'Mine iron ore from Tier 2 iron veins.',
          '段階2の鉄鉱脈から鉄鉱石を採掘しましょう。',
        ),
        current: Math.min(this.ironGathered, 6),
        target: 6,
        rewardText: tr('+60 EXP · 원목 +4'),
      },
      {
        id: 'night_lantern_watch',
        title: tx('밤(20~04시) 횃불 설치 및 관찰', 'Night Watch & Place Torch (20–04h)', '夜(20~04時)の松明設置と観察'),
        description: tx(
          '횃불(5번)을 밝히고 야간 반딧불이·달빛 나방을 만나보세요.',
          'Place a Frontier Torch at night to spot fireflies & moon moths.',
          '松明（5番）を灯して夜のホタルや月光蛾を観察しましょう。',
        ),
        current: (this.lanterns.length >= 1 ? 1 : 0) + (this.observedNightWildlife ? 1 : 0),
        target: 2,
        rewardText: tr('+55 EXP · 석재 +3'),
      },
      {
        id: 'expand_tier_3',
        title: tx('월드 3단계 확장: 푸른 수정 고원', 'World Tier 3: Crystal Plateau', 'ワールド段階3拡張：蒼水晶高原'),
        description: tx(
          '원목 14·석재 10·철광석 6으로 최종 고원을 개방하세요.',
          'Unlock Tier 3 using Timber 14 · Stone 10 · Iron 6.',
          '原木14・石材10・鉄鉱石6で段階3を開放しましょう。',
        ),
        current: this.worldTier >= 3 ? 1 : 0,
        target: 1,
        rewardText: tr('+120 EXP · 마력 수정 +2'),
      },
    ];

    return raw.map((q) => ({
      ...q,
      completed: q.current >= q.target,
      claimed: this.claimedQuests.has(q.id),
    }));
  }

  private checkQuestNotifications(): void {
    const quests = this.buildQuestsSnapshot();
    for (const q of quests) {
      if (q.completed && !q.claimed && !this.notifiedQuests.has(q.id)) {
        this.notifiedQuests.add(q.id);
        this.sound.playQuestComplete();
        this.showBanner(
          tx(
            `퀘스트 달성! [${q.title}] — 우측 퀘스트 일지에서 보상을 수령하세요`,
            `Quest Complete! [${q.title}] — Claim reward in Quest Journal (J)`,
            `クエスト達成！[${q.title}] — 右側の日誌から報酬を受け取ってください`,
          ),
        );
      }
    }

    const daily = this.buildDailyQuestsSnapshot();
    for (const dq of daily.quests) {
      if (dq.completed && !dq.claimed && !this.notifiedDailyQuests.has(dq.id)) {
        this.notifiedDailyQuests.add(dq.id);
        this.sound.playQuestComplete();
        this.showBanner(
          tx(
            `일일 퀘스트 달성! [${tr(dq.title)}] — 우측 퀘스트 일지(J)에서 보상을 받으세요`,
            `Daily Quest Complete! [${tr(dq.title)}] — Claim reward in Journal (J)`,
            `デイリー達成！[${tr(dq.title)}] — 日誌(J)から報酬を受け取ってください`,
          ),
        );
      }
    }
  }

  private ensureDailyQuestDate(): void {
    const today = getTodayDateKey();
    if (this.dailyQuestState.dateKey !== today) {
      this.dailyQuestState = createEmptyDailyQuestState(today);
      this.notifiedDailyQuests.clear();
      this.roomDailyProgress = {};
      this.roomDailyContributors = {};
      saveDailyQuestState(this.dailyQuestState);
    }
  }

  private recordDailyProgress(id: DailyQuestId, delta = 1): void {
    if (delta <= 0) return;
    this.ensureDailyQuestDate();
    const spec = DAILY_QUESTS_CATALOG.find((q) => q.id === id);
    if (!spec) return;
    const prev = this.dailyQuestState.progress[id] ?? 0;
    const next = Math.min(spec.target * 2, prev + delta);
    this.dailyQuestState.progress[id] = next;
    saveDailyQuestState(this.dailyQuestState);

    if (this.mpClient && this.mpConnected) {
      this.mpClient.sendDailyProgress(id, delta);
    }
  }

  private applyRemoteDailyState(daily: RoomDailyQuestPayload): void {
    this.ensureDailyQuestDate();
    if (!daily || daily.dateKey !== this.dailyQuestState.dateKey) return;
    const nextProgress: Partial<Record<DailyQuestId, number>> = {};
    for (const spec of DAILY_QUESTS_CATALOG) {
      const rv = Number(daily.progress?.[spec.id] ?? 0);
      if (Number.isFinite(rv) && rv > 0) {
        nextProgress[spec.id] = rv;
      }
    }
    this.roomDailyProgress = nextProgress;
    this.roomDailyContributors = { ...(daily.contributors || {}) };
  }

  private buildDailyQuestsSnapshot(): DailyQuestsHudState {
    this.ensureDailyQuestDate();
    const coopSynced = Boolean(this.mpConnected);
    const quests = DAILY_QUESTS_CATALOG.map((spec) => {
      const localVal = this.dailyQuestState.progress[spec.id] ?? 0;
      const roomVal = coopSynced ? (this.roomDailyProgress[spec.id] ?? 0) : 0;
      const current = Math.min(spec.target, Math.max(localVal, roomVal));
      const claimed = this.dailyQuestState.claimed.includes(spec.id);
      return {
        id: spec.id,
        title: spec.title,
        description: spec.description,
        current,
        target: spec.target,
        completed: current >= spec.target,
        claimed,
        rewardText: spec.rewardText,
        lastContributor: coopSynced ? this.roomDailyContributors[spec.id] : undefined,
      };
    });
    const completedCount = quests.filter((q) => q.completed || q.claimed).length;
    return {
      dateKey: this.dailyQuestState.dateKey,
      quests,
      coopSynced,
      completedCount,
      totalCount: quests.length,
      allClearClaimed: this.dailyQuestState.allClearClaimed,
    };
  }

  public claimDailyQuestReward(id: DailyQuestId): boolean {
    this.ensureDailyQuestDate();
    if (this.dailyQuestState.claimed.includes(id)) return false;
    const snap = this.buildDailyQuestsSnapshot();
    const q = snap.quests.find((item) => item.id === id);
    const spec = DAILY_QUESTS_CATALOG.find((item) => item.id === id);
    if (!q || !spec || !q.completed) return false;

    this.sound.unlock();
    this.dailyQuestState.claimed.push(id);
    saveDailyQuestState(this.dailyQuestState);

    for (const [key, amount] of Object.entries(spec.invReward) as Array<[keyof Inventory, number]>) {
      if (amount && amount > 0) {
        this.inventory[key] = (this.inventory[key] ?? 0) + amount;
      }
    }
    if (spec.masteryPoints && spec.masteryPoints > 0) {
      this.skillMasteryPoints += spec.masteryPoints;
    }

    this.playerStats.questsCompleted += 1;
    this.gainExp(spec.expReward);
    this.sound.playQuestComplete();
    this.particles.spawnBurst(this.playerX, this.playerY + 1.4, this.playerZ, 0x38bdf8, 22, 4.8);
    this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0xfde047, 3.0);
    this.spawnFeedback(
      tx(
        `일일 퀘스트 완료! (${tr(spec.rewardText)})`,
        `Daily Quest Clear! (${tr(spec.rewardText)})`,
        `デイリー達成！(${tr(spec.rewardText)})`,
      ),
      '#62e5ff',
      this.playerX,
      this.playerY + 2.35,
      this.playerZ,
    );
    this.showBanner(
      tx(
        `일일 퀘스트 보상 수령: [${tr(spec.title)}] (${tr(spec.rewardText)})`,
        `Daily Reward Claimed: [${tr(spec.title)}] (${tr(spec.rewardText)})`,
        `デイリー報酬受取: [${tr(spec.title)}] (${tr(spec.rewardText)})`,
      ),
    );

    if (this.mpClient && this.mpConnected) {
      this.mpClient.sendPlayerEvent('daily_complete', spec.title);
    }

    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public claimDailyAllClearBonus(): boolean {
    this.ensureDailyQuestDate();
    if (this.dailyQuestState.allClearClaimed) return false;
    const snap = this.buildDailyQuestsSnapshot();
    if (snap.completedCount < snap.totalCount) return false;

    this.sound.unlock();
    this.dailyQuestState.allClearClaimed = true;
    saveDailyQuestState(this.dailyQuestState);

    this.inventory.crystal += 5;
    this.inventory.potion += 3;
    this.skillMasteryPoints += 1;
    this.playerStats.questsCompleted += 1;
    this.gainExp(200);
    this.sound.playMasteryUp();
    this.particles.spawnBurst(this.playerX, this.playerY + 1.5, this.playerZ, 0xfde047, 36, 6.2);
    this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0x62e5ff, 4.2);
    this.spawnFeedback(
      tx(
        '일일 올클리어 보너스! (+200 EXP · 수정 +5 · 물약 +3 · 스킬 +1P)',
        'Daily All-Clear Bonus! (+200 EXP · Crystal +5 · Potion +3 · Skill +1P)',
        'デイリー全達成ボーナス！(+200 EXP · 水晶 +5 · 回復薬 +3 · スキル +1P)',
      ),
      '#fde047',
      this.playerX,
      this.playerY + 2.5,
      this.playerZ,
    );
    this.showBanner(
      tx(
        '오늘의 일일 퀘스트 6종 전체 완료 보너스를 수령했습니다! (+200 EXP · 마력 수정 +5 · 치유 물약 +3 · 스킬 +1P)',
        'Claimed Daily All-Clear Bonus! (+200 EXP · Crystal +5 · Potion +3 · Skill +1P)',
        '本日のデイリー6種全達成ボーナスを受け取りました！(+200 EXP · 魔力水晶 +5 · 回復薬 +3 · スキル +1P)',
      ),
    );

    if (this.mpClient && this.mpConnected) {
      this.mpClient.sendPlayerEvent('daily_complete', '일일 퀘스트 올클리어 보너스');
    }

    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public setTimePreset(preset: TimePreset): void {
    this.sound.unlock();
    this.environment?.setTimePreset(preset);
    if (preset === 'night') {
      this.showBanner(
        tx(
          '밤(20:00~04:00)이 되어 반딧불이와 달빛 나방이 초원에 깨어납니다',
          'Night falls (20:00–04:00): fireflies and moon moths awaken in the meadow',
          '夜(20:00~04:00)になり、草原にホタルと月光蛾が目覚めます',
        ),
      );
    }
    this.emitHudSnapshot();
  }

  public setTimeOfDay(hours: number): void {
    this.environment?.setTimeOfDay(hours);
    this.emitHudSnapshot();
  }

  public toggleTimePaused(): void {
    this.environment?.toggleTimePaused();
    this.emitHudSnapshot();
  }

  public setWeather(weather: WeatherKind): void {
    this.sound.unlock();
    this.environment?.setWeather(weather, true);
    if (weather === 'rain' || weather === 'storm') {
      this.showBanner(
        tx(
          `날씨 변경: ${this.environment.getWeatherLabel()} · 비가 내려 묘목 성장 속도가 빨라집니다`,
          `Weather: ${this.environment.getWeatherLabel()} · Rain speeds up sapling growth`,
          `天気変更: ${this.environment.getWeatherLabel()} · 雨で苗木の成長速度が上がります`,
        ),
      );
    } else {
      this.showBanner(
        tx(
          `날씨 변경: ${this.environment.getWeatherLabel()}`,
          `Weather: ${this.environment.getWeatherLabel()}`,
          `天気変更: ${this.environment.getWeatherLabel()}`,
        ),
      );
    }
    this.emitHudSnapshot();
  }

  public toggleAutoWeather(): void {
    this.environment?.toggleAutoWeather();
    this.emitHudSnapshot();
  }

  // ---------------- EMOTES (MULTIPLAYER-READY) ----------------

  private broadcastEmoteState(emoteId: EmoteId | null): void {
    const payload: EmoteBroadcastPayload = {
      emoteId,
      x: this.playerX,
      y: this.playerY,
      z: this.playerZ,
      yaw: this.playerYaw,
      timestamp: Date.now(),
    };
    this.callbacks.onEmoteBroadcast?.(payload);
    window.dispatchEvent(new CustomEvent('archepaw:emote', { detail: payload }));
  }

  public triggerEmote(emoteId: EmoteId): void {
    if (this.phase !== 'playing') return;
    const spec = EMOTES_CATALOG.find((e) => e.id === emoteId);
    if (!spec) return;
    this.sound.unlock();
    this.activeEmote = emoteId;
    this.emoteTime = 0;
    this.emoteDuration = spec.looping ? 0 : 2.6;
    this.sound.playEmoteChime();
    this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0x62e5ff, 1.8);
    this.spawnFeedback(
      tx(`감정표현 · ${tr(spec.label)}`, `Emote · ${tr(spec.label)}`, `エモート · ${tr(spec.label)}`),
      '#67e8f9',
      this.playerX,
      this.playerY + 2.15,
      this.playerZ,
    );
    this.broadcastEmoteState(emoteId);
    this.emitHudSnapshot();
  }

  public cancelEmote(silent = false): void {
    if (!this.activeEmote) return;
    this.activeEmote = null;
    this.emoteTime = 0;
    this.emoteDuration = 0;
    this.broadcastEmoteState(null);
    if (!silent) {
      this.emitHudSnapshot();
    }
  }

  // ---------------- FORGING, CONSUMABLES & ARMOR ----------------

  private hasMaterials(cost: Partial<Inventory>): boolean {
    if (this.gameMode === 'creative') return true;
    return (
      this.inventory.wood >= (cost.wood ?? 0) &&
      this.inventory.stone >= (cost.stone ?? 0) &&
      this.inventory.iron >= (cost.iron ?? 0) &&
      this.inventory.crystal >= (cost.crystal ?? 0) &&
      this.inventory.leather >= (cost.leather ?? 0) &&
      this.inventory.fang >= (cost.fang ?? 0) &&
      this.inventory.essence >= (cost.essence ?? 0)
    );
  }

  private deductMaterials(cost: Partial<Inventory>): void {
    if (this.gameMode === 'creative') return;
    this.inventory.wood -= cost.wood ?? 0;
    this.inventory.stone -= cost.stone ?? 0;
    this.inventory.iron -= cost.iron ?? 0;
    this.inventory.crystal -= cost.crystal ?? 0;
    this.inventory.leather -= cost.leather ?? 0;
    this.inventory.fang -= cost.fang ?? 0;
    this.inventory.essence -= cost.essence ?? 0;
  }

  public forgeWeapon(weaponId: WeaponId): boolean {
    const spec = WEAPONS_CATALOG.find((w) => w.id === weaponId);
    if (!spec) return false;
    this.sound.unlock();

    if (this.ownedWeapons.includes(weaponId)) {
      this.equipWeapon(weaponId);
      return true;
    }

    if (!this.hasMaterials(spec.cost)) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('제련 재료가 부족합니다', 'Not enough forging materials', '精錬素材が不足しています'),
        '#f87171',
        this.playerX,
        this.playerY + 2.0,
        this.playerZ,
      );
      return false;
    }

    this.deductMaterials(spec.cost);

    this.ownedWeapons.push(weaponId);
    this.equippedWeapon = weaponId;
    this.catRig.setEquippedWeapon(weaponId);

    // Keep hotbar seamlessly synced when upgrading to a higher tier weapon
    const upgradeMap: Partial<Record<WeaponId, HotbarItemId[]>> = {
      iron_axe: ['weapon:stone_axe'],
      essence_battleaxe: ['weapon:stone_axe', 'weapon:iron_axe'],
      iron_pickaxe: ['weapon:stone_pickaxe'],
      hunter_blade: ['weapon:crystal_sword'],
      rune_greatsword: ['weapon:hunter_blade', 'weapon:crystal_sword'],
      windstrider_bow: ['weapon:recurve_bow'],
      azure_star_bow: ['weapon:windstrider_bow', 'weapon:recurve_bow'],
      sanctuary_staff: ['weapon:emerald_wing_staff'],
      seraphic_staff: ['weapon:sanctuary_staff', 'weapon:emerald_wing_staff'],
      amethyst_wand: ['weapon:crystal_wand'],
      astral_nova_staff: ['weapon:amethyst_wand', 'weapon:crystal_wand'],
      viper_dagger: ['weapon:tactical_dagger'],
      eclipse_dagger: ['weapon:viper_dagger', 'weapon:tactical_dagger'],
      iron_knuckles: ['weapon:cloth_wraps'],
      dragon_fist_wraps: ['weapon:iron_knuckles', 'weapon:cloth_wraps'],
      astral_spellblade: ['weapon:arcane_rune_sword'],
      sovereign_magic_sword: ['weapon:astral_spellblade', 'weapon:arcane_rune_sword'],
      phantom_pact_staff: ['weapon:soul_flame_staff'],
      abyssal_sovereign_staff: ['weapon:phantom_pact_staff', 'weapon:soul_flame_staff'],
    };
    const prevTargets = upgradeMap[weaponId];
    if (prevTargets) {
      for (const prevTarget of prevTargets) {
        const idx = this.hotbarSlots.indexOf(prevTarget);
        if (idx !== -1) {
          this.hotbarSlots[idx] = `weapon:${weaponId}`;
          break;
        }
      }
    }

    this.sound.playForgeAnvil();
    this.particles.spawnBurst(this.playerX, this.playerY + 1.15, this.playerZ, 0xffc857, 24, 5.2);
    this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0xffa94d, 2.8);
    this.spawnFeedback(
      tx(`${tr(spec.name)} 제작 완료!`, `${tr(spec.name)} Crafted!`, `${tr(spec.name)} 製作完了！`),
      '#fde047',
      this.playerX,
      this.playerY + 2.2,
      this.playerZ,
    );
    this.showBanner(
      tx(
        `제작 성공: [${tr(spec.name)}] 자동 장착 완료!`,
        `Crafted & Equipped: [${tr(spec.name)}]!`,
        `製作成功: [${tr(spec.name)}] 自動装備完了！`,
      ),
    );
    this.playerStats.weaponsCrafted += 1;
    this.gainExp(28);
    this.gainProficiencyExp('craft', 32);
    this.emitHudSnapshot();
    return true;
  }

  public craftPotion(): boolean {
    this.sound.unlock();
    const cost: Partial<Inventory> = { essence: 1, wood: 1 };
    if (!this.hasMaterials(cost)) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('마력 정수 1 · 원목 1 필요', 'Requires Essence 1 · Timber 1', '魔力精髄1 · 原木1が必要'),
        '#f87171',
        this.playerX,
        this.playerY + 2.0,
        this.playerZ,
      );
      return false;
    }
    this.deductMaterials(cost);
    this.inventory.potion += 2;
    this.playerStats.potionsCrafted += 2;
    this.sound.playCollectChime();
    this.particles.spawnBurst(this.playerX, this.playerY + 1.1, this.playerZ, 0x34d399, 14, 3.6);
    this.spawnFeedback(
      tx('치유 물약 +2 제작!', 'Crafted Potion +2!', '回復薬 +2 製作！'),
      '#6ee7b7',
      this.playerX,
      this.playerY + 2.1,
      this.playerZ,
    );
    this.gainExp(12);
    this.gainProficiencyExp('craft', 12);
    this.emitHudSnapshot();
    return true;
  }

  public usePotion(): boolean {
    if (this.gameMode !== 'creative') {
      if (this.inventory.potion <= 0) {
        this.sound.playUiError();
        this.spawnFeedback(
          tx('보유한 치유 물약이 없습니다', 'No Healing Potions left', '回復薬を持っていません'),
          '#f87171',
          this.playerX,
          this.playerY + 2.0,
          this.playerZ,
        );
        return false;
      }
      if (this.hp >= this.maxHp && this.stamina >= this.maxStamina) {
        this.spawnFeedback(
          tx('체력과 기력이 이미 가득합니다', 'HP & Stamina already full', 'HPとスタミナは満タンです'),
          '#cbd5e1',
          this.playerX,
          this.playerY + 2.0,
          this.playerZ,
        );
        return false;
      }
      this.inventory.potion -= 1;
    }
    this.sound.unlock();
    this.hp = Math.min(this.maxHp, this.hp + 50);
    this.stamina = Math.min(this.maxStamina, this.stamina + 40);
    this.sound.playHealPotion();
    this.particles.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, 0x4ade80, 18, 4.0);
    this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0x4ade80, 2.4);
    this.spawnFeedback(
      this.gameMode === 'creative'
        ? tx('치유 물약 사용 (크리에이티브 무한)', 'Potion Used (Creative Infinite)', '回復薬使用（クリエイティブ無限）')
        : tx('HP +50 · 기력 +40 회복!', 'HP +50 · Stamina +40!', 'HP +50 · スタミナ +40回復！'),
      '#4ade80',
      this.playerX,
      this.playerY + 2.1,
      this.playerZ,
    );
    this.emitHudSnapshot();
    return true;
  }

  public selectFood(foodId: FoodId): void {
    this.selectedFood = foodId;
    const hasCount = this.gameMode === 'creative' || (this.inventory[foodId] ?? 0) > 0;
    this.heldFoodMode = hasCount;
    this.catRig?.setHeldFood(hasCount ? foodId : null);
    this.sound.unlock();
    this.sound.playEquipSwap();
    const spec = FOOD_CATALOG.find((f) => f.id === foodId);
    if (hasCount && spec) {
      this.spawnFeedback(
        tx(
          `${tr(spec.name)} 손에 들기 (클릭/F로 섭취)`,
          `Holding ${tr(spec.name)} (Click/F to eat)`,
          `${tr(spec.name)}を手に持つ（クリック/Fで食べる）`,
        ),
        '#fde047',
        this.playerX,
        this.playerY + 2.05,
        this.playerZ,
      );
    }
    this.emitHudSnapshot();
  }

  public eatFood(foodId?: FoodId): boolean {
    let targetId: FoodId = foodId || this.selectedFood;
    if (this.gameMode !== 'creative' && (this.inventory[targetId] ?? 0) <= 0) {
      const fallback = FOOD_CATALOG.find((f) => (this.inventory[f.id] ?? 0) > 0);
      if (!fallback) {
        this.sound.playUiError();
        this.spawnFeedback(
          tx(
            '보유한 음식이 없습니다 (사과나무·베리덤불 등에서 채집)',
            'No food in inventory (forage apples/berries)',
            '食料がありません（リンゴの木やベリーから採集）',
          ),
          '#f87171',
          this.playerX,
          this.playerY + 2.0,
          this.playerZ,
        );
        return false;
      }
      targetId = fallback.id;
    }

    const spec = FOOD_CATALOG.find((f) => f.id === targetId);
    if (!spec) return false;

    if (this.gameMode !== 'creative' && this.hunger >= this.maxHunger - 0.5 && this.hp >= this.maxHp - 0.5) {
      this.selectedFood = targetId;
      this.heldFoodMode = true;
      this.catRig?.setHeldFood(targetId);
      this.spawnFeedback(
        tx('배가 이미 든든합니다!', 'Already full!', 'お腹はいっぱいです！'),
        '#cbd5e1',
        this.playerX,
        this.playerY + 2.0,
        this.playerZ,
      );
      this.emitHudSnapshot();
      return false;
    }

    this.sound.unlock();
    this.selectedFood = targetId;
    this.heldFoodMode = true;
    this.eatAnimTimer = this.eatAnimDuration;
    this.catRig?.setHeldFood(targetId);

    if (this.gameMode !== 'creative') {
      this.inventory[targetId] = Math.max(0, (this.inventory[targetId] ?? 0) - 1);
    }
    this.hunger = Math.min(this.maxHunger, this.hunger + spec.hungerRestore);
    if (spec.hpRestore > 0) {
      this.hp = Math.min(this.maxHp, this.hp + spec.hpRestore);
    }
    if (spec.staminaRestore > 0) {
      this.stamina = Math.min(this.maxStamina, this.stamina + spec.staminaRestore);
    }

    this.playerStats.foodEaten += 1;
    this.sound.playEatFood();
    this.particles.spawnBurst(this.playerX, this.playerY + 1.15, this.playerZ, 0xfbbf24, 14, 3.4);
    this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0xfb923c, 1.9);
    const parts = [tx(`배고픔 +${spec.hungerRestore}`, `Hunger +${spec.hungerRestore}`, `空腹 +${spec.hungerRestore}`)];
    if (spec.hpRestore > 0) parts.push(`HP +${spec.hpRestore}`);
    if (spec.staminaRestore > 0) {
      parts.push(tx(`기력 +${spec.staminaRestore}`, `Stamina +${spec.staminaRestore}`, `スタミナ +${spec.staminaRestore}`));
    }
    this.spawnFeedback(
      `${tr(spec.name)} · ${parts.join(' · ')}`,
      '#fde047',
      this.playerX,
      this.playerY + 2.15,
      this.playerZ,
    );
    if (this.mpClient && this.mpConnected) {
      this.mpClient.sendPlayerEvent('eat_food', spec.name);
    }
    this.emitHudSnapshot();
    return true;
  }

  public cycleCameraMode(): void {
    const order: CameraPerspectiveMode[] = ['third_back', 'first', 'third_front'];
    const idx = order.indexOf(this.cameraMode);
    this.cameraMode = order[(idx + 1) % order.length];
    if (this.catRig) {
      this.catRig.root.visible = true;
      this.catRig.headGroup.visible = this.phase !== 'playing' || this.cameraMode !== 'first';
    }
    const labelMap: Record<CameraPerspectiveMode, string> = {
      third_back: tx('3인칭 후면 시점', '3rd-Person Back', '三人称後方視点'),
      first: tx('1인칭 시점', '1st-Person View', '一人称視点'),
      third_front: tx('3인칭 전면 시점', '3rd-Person Front', '三人称前面視点'),
    };
    this.sound.unlock();
    this.sound.playEquipSwap();
    this.spawnFeedback(
      tx(`카메라: ${labelMap[this.cameraMode]} (F5)`, `Camera: ${labelMap[this.cameraMode]} (F5)`, `カメラ: ${labelMap[this.cameraMode]} (F5)`),
      '#93c5fd',
      this.playerX,
      this.playerY + 2.15,
      this.playerZ,
    );
    this.emitHudSnapshot();
  }

  public toggleCameraLock(): void {
    if (this.phase !== 'playing') return;
    this.setCameraLocked(!this.cameraLocked, false);
  }

  public setCameraLocked(locked: boolean, silent = false): void {
    const next = locked && this.phase === 'playing';
    const changed = this.cameraLocked !== next;
    this.cameraLocked = next;
    this.isDraggingCamera = false;
    this.activeCamPointerId = null;

    const dom = this.renderer?.domElement;
    if (next) {
      this.lastPointerX = -1;
      this.lastPointerY = -1;
      if (dom && typeof dom.requestPointerLock === 'function' && document.pointerLockElement !== dom) {
        try {
          const maybePromise = dom.requestPointerLock() as unknown as Promise<void> | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // Fallback mouse-follow mode remains active if pointer lock is blocked
        }
      }
      if (changed && !silent) {
        this.sound.unlock();
        this.sound.playEquipSwap();
        this.spawnFeedback(
          tx(
            'RPG 화면 고정 ON · 마우스 회전 / 좌클릭 공격 (Ctrl 해제)',
            'Camera Lock ON · Mouse Turn / Left-Click Attack (Ctrl to unlock)',
            'RPG視点固定 ON · マウス回転 / 左クリック攻撃 (Ctrl解除)',
          ),
          '#67e8f9',
          this.playerX,
          this.playerY + 2.2,
          this.playerZ,
        );
      }
    } else {
      this.pointerLockActive = false;
      if (typeof document !== 'undefined' && document.pointerLockElement) {
        try {
          document.exitPointerLock?.();
        } catch {
          // ignore
        }
      }
      if (changed && !silent) {
        this.sound.unlock();
        this.sound.playEquipSwap();
        this.spawnFeedback(
          tx(
            '화면 고정 해제 · 자유 커서 모드 (Ctrl 고정)',
            'Camera Unlocked · Free Cursor Mode (Ctrl to lock)',
            '視点固定解除 · 自由カーソルモード (Ctrl固定)',
          ),
          '#cbd5e1',
          this.playerX,
          this.playerY + 2.1,
          this.playerZ,
        );
      }
    }
    if (changed) {
      this.emitHudSnapshot();
    }
  }

  public toggleFullscreen(): void {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen()
        .then(() => {
          this.isFullscreen = true;
          this.emitHudSnapshot();
        })
        .catch(() => {
          this.spawnFeedback(
            tx(
              '이 환경에서는 전체화면 전환이 제한되어 있습니다',
              'Fullscreen is restricted in this environment',
              'この環境ではフルスクリーン切替が制限されています',
            ),
            '#fbbf24',
            this.playerX,
            this.playerY + 2.0,
            this.playerZ,
          );
        });
    } else {
      document
        .exitFullscreen()
        .then(() => {
          this.isFullscreen = false;
          this.emitHudSnapshot();
        })
        .catch(() => {});
    }
  }

  public craftArmor(armorId: ArmorId): boolean {
    const spec = ARMORS_CATALOG.find((a) => a.id === armorId);
    if (!spec) return false;
    this.sound.unlock();

    if (this.ownedArmors.includes(armorId)) {
      return this.equipArmor(armorId);
    }

    if (!this.hasMaterials(spec.cost)) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('방어구 제작 재료가 부족합니다', 'Not enough armor crafting materials', '防具の製作素材が不足しています'),
        '#f87171',
        this.playerX,
        this.playerY + 2.0,
        this.playerZ,
      );
      return false;
    }

    this.deductMaterials(spec.cost);
    this.ownedArmors.push(armorId);
    this.equippedArmor = armorId;
    this.catRig.setEquippedArmor(armorId);
    this.recalcPlayerStats(true);

    this.sound.playForgeAnvil();
    this.particles.spawnBurst(this.playerX, this.playerY + 1.15, this.playerZ, 0xfbbf24, 26, 5.2);
    this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0x62e5ff, 3.0);
    this.spawnFeedback(
      tx(`${tr(spec.name)} 제작 및 착용!`, `${tr(spec.name)} Crafted & Equipped!`, `${tr(spec.name)} 製作＆装備！`),
      '#fde047',
      this.playerX,
      this.playerY + 2.25,
      this.playerZ,
    );
    this.showBanner(
      tx(
        `방어구 제작 완료: [${tr(spec.name)}] 착용 (최대 HP ${this.maxHp} · 피해 감소 ${Math.round(spec.damageReduction * 100)}%)`,
        `Armor Crafted: [${tr(spec.name)}] Equipped (Max HP ${this.maxHp} · DMG Red. ${Math.round(spec.damageReduction * 100)}%)`,
        `防具製作完了: [${tr(spec.name)}] 装備（最大HP ${this.maxHp} · 被ダメ軽減 ${Math.round(spec.damageReduction * 100)}%）`,
      ),
    );
    this.playerStats.armorsCrafted += 1;
    this.gainExp(28);
    this.gainProficiencyExp('craft', 32);
    this.emitHudSnapshot();
    return true;
  }

  public equipArmor(armorId: ArmorId): boolean {
    if (!this.ownedArmors.includes(armorId)) {
      if (this.gameMode === 'creative') {
        this.ownedArmors.push(armorId);
      } else {
        return false;
      }
    }
    const spec = ARMORS_CATALOG.find((a) => a.id === armorId);
    if (!spec) return false;
    if (this.equippedArmor === armorId) return true;

    this.sound.unlock();
    this.equippedArmor = armorId;
    this.catRig.setEquippedArmor(armorId);
    this.recalcPlayerStats(false);
    this.sound.playEquipSwap();
    this.particles.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, 0x62e5ff, 14, 3.6);
    this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0x62e5ff, 2.2);
    this.spawnFeedback(
      tx(`방어구 변경 · ${tr(spec.name)}`, `Equipped · ${tr(spec.name)}`, `防具変更 · ${tr(spec.name)}`),
      '#7dd3fc',
      this.playerX,
      this.playerY + 2.15,
      this.playerZ,
    );
    this.emitHudSnapshot();
    return true;
  }

  public upgradeArmor(): boolean {
    const nextUnowned = ARMORS_CATALOG.find((a) => !this.ownedArmors.includes(a.id));
    return nextUnowned ? this.craftArmor(nextUnowned.id) : false;
  }

  public equipWeapon(weaponId: WeaponId, silent = false, isManual = true): boolean {
    if (!this.ownedWeapons.includes(weaponId)) {
      if (this.gameMode === 'creative') {
        this.ownedWeapons.push(weaponId);
      } else {
        return false;
      }
    }
    if (isManual) {
      this.manualEquipHoldTimer = 4.5;
      this.heldFoodMode = false;
      this.eatAnimTimer = 0;
      this.catRig?.setHeldFood(null);
    }
    if (this.equippedWeapon === weaponId) {
      if (isManual) this.emitHudSnapshot();
      return true;
    }
    this.sound.unlock();
    this.equippedWeapon = weaponId;
    this.catRig.setEquippedWeapon(weaponId);
    this.sound.playEquipSwap();
    const spec = this.getEquippedSpec();
    if (!silent) {
      this.spawnFeedback(
        isManual
          ? tx(`${tr(spec.name)} 장착`, `Equipped ${tr(spec.name)}`, `${tr(spec.name)} 装備`)
          : tx(`자동 전환 · ${tr(spec.name)}`, `Auto-Swap · ${tr(spec.name)}`, `自動切替 · ${tr(spec.name)}`),
        isManual ? '#93c5fd' : '#67e8f9',
        this.playerX,
        this.playerY + 2.05,
        this.playerZ,
      );
    }
    this.emitHudSnapshot();
    return true;
  }

  public toggleAutoEquipTool(): boolean {
    this.autoEquipTool = !this.autoEquipTool;
    this.manualEquipHoldTimer = 0;
    this.showBanner(
      this.autoEquipTool
        ? tx(
            '상황별 무기 자동 변경 ON (벌목→도끼 · 채광→곡괭이 · 이동→검)',
            'Auto Tool Swap ON (Chop→Axe · Mine→Pick · Combat→Weapon)',
            '自動武器切替 ON（伐採→斧 · 採掘→つるはし · 戦闘→武器）',
          )
        : tx(
            '상황별 무기 자동 변경 OFF (수동 장착 유지)',
            'Auto Tool Swap OFF (Manual equip kept)',
            '自動武器切替 OFF（手動装備維持）',
          ),
    );
    this.emitHudSnapshot();
    return this.autoEquipTool;
  }

  public spawnMonsterFromEgg(eggId: SpawnEggId): boolean {
    const spec = SPAWN_EGGS_CATALOG.find((e) => e.id === eggId);
    if (!spec) return false;
    this.ensureWorldBooted();
    this.sound.unlock();

    const spawnDist = spec.category === 'boss' ? 5.6 : 4.2;
    let sx = this.playerX + Math.sin(this.playerYaw) * spawnDist;
    let sz = this.playerZ + Math.cos(this.playerYaw) * spawnDist;

    if (!this.inTrialDungeon) {
      const maxR = Math.max(12, this.frontierRingRadius - 2.5);
      const rDist = Math.hypot(sx, sz);
      if (rDist > maxR) {
        sx = (sx / rDist) * maxR;
        sz = (sz / rDist) * maxR;
      }
    }

    const id = `egg_${eggId}_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
    const isSpirit =
      spec.species === 'water_spirit' ||
      spec.species === 'wind_spirit' ||
      spec.species === 'fire_spirit' ||
      spec.species === 'earth_spirit';

    const m =
      isSpirit && spec.spiritRank
        ? this.monsterLib.createElementalSpirit(
            id,
            spec.species as 'water_spirit' | 'wind_spirit' | 'fire_spirit' | 'earth_spirit',
            spec.spiritRank,
            sx,
            sz,
            this.worldTier,
          )
        : this.monsterLib.createMonster(id, spec.species, sx, sz, this.worldTier);

    m.isNightOnly = false;
    m.aggroTimer = 0;
    if (this.inTrialDungeon) {
      m.y = TRIAL_DUNGEON_Y;
      m.group.position.set(sx, TRIAL_DUNGEON_Y, sz);
    }

    this.scene.add(m.group);
    this.monsters.push(m);

    const accentInt = parseInt(spec.accentHex.replace('#', ''), 16) || 0xfacc15;
    this.sound.playCollectChime();
    this.particles.spawnRing(m.x, m.y + 0.12, m.z, accentInt, spec.category === 'boss' ? 3.8 : 2.3);
    this.particles.spawnBurst(m.x, m.y + 1.0, m.z, accentInt, spec.category === 'boss' ? 24 : 14, 4.6);
    this.spawnFeedback(
      tx(`${tr(m.label)} 소환!`, `Summoned ${tr(m.label)}!`, `${tr(m.label)} 召喚！`),
      spec.accentHex,
      m.x,
      m.y + m.headHeight + 0.4,
      m.z,
    );

    if (this.mpClient && this.mpConnected) {
      this.mpClient.sendSpawnEgg(id, eggId, sx, sz, this.worldTier);
    }

    this.emitHudSnapshot();
    return true;
  }

  private spawnRemoteEggMonster(payload: SharedSpawnedMonsterPayload): void {
    if (!payload || !payload.id) return;
    if (this.monsters.some((existing) => existing.id === payload.id)) return;
    const spec = SPAWN_EGGS_CATALOG.find((e) => e.id === payload.eggId);
    if (!spec) return;
    this.ensureWorldBooted();

    const tier = Math.max(1, Math.min(WORLD_TIERS.length, payload.worldTier || this.worldTier));
    const isSpirit =
      spec.species === 'water_spirit' ||
      spec.species === 'wind_spirit' ||
      spec.species === 'fire_spirit' ||
      spec.species === 'earth_spirit';

    const m =
      isSpirit && spec.spiritRank
        ? this.monsterLib.createElementalSpirit(
            payload.id,
            spec.species as 'water_spirit' | 'wind_spirit' | 'fire_spirit' | 'earth_spirit',
            spec.spiritRank,
            payload.x,
            payload.z,
            tier,
          )
        : this.monsterLib.createMonster(payload.id, spec.species, payload.x, payload.z, tier);

    m.isNightOnly = false;
    m.aggroTimer = 0;
    this.scene.add(m.group);
    this.monsters.push(m);

    const accentInt = parseInt(spec.accentHex.replace('#', ''), 16) || 0xfacc15;
    this.particles.spawnRing(m.x, m.y + 0.12, m.z, accentInt, spec.category === 'boss' ? 3.8 : 2.3);
    this.particles.spawnBurst(m.x, m.y + 1.0, m.z, accentInt, spec.category === 'boss' ? 20 : 12, 4.2);
    if (payload.summonerName) {
      this.showBanner(
        tx(
          `[멀티플레이] ${payload.summonerName}님이 생성알로 ${tr(m.label)}을(를) 소환했습니다!`,
          `[Multiplayer] ${payload.summonerName} summoned ${tr(m.label)} with a Spawn Egg!`,
          `[マルチプレイ] ${payload.summonerName}さんがスポーンエッグで${tr(m.label)}を召喚しました！`,
        ),
      );
    }
    this.emitHudSnapshot();
  }

  public setHotbarSlot(slotIndex: number, itemId: HotbarItemId): void {
    if (slotIndex < 0 || slotIndex >= this.hotbarSlots.length) return;
    this.hotbarSlots[slotIndex] = itemId;
    this.sound.playEquipSwap();
    this.emitHudSnapshot();
  }

  public activateHotbarSlot(slotIndex: number): void {
    if (this.phase !== 'playing') return;
    const item = this.hotbarSlots[slotIndex];
    if (!item) return;
    this.sound.unlock();

    if (item.startsWith('weapon:')) {
      const wId = item.slice(7) as WeaponId;
      if (this.gameMode === 'creative' || this.ownedWeapons.includes(wId)) {
        this.equipWeapon(wId, false, true);
      } else {
        const spec = WEAPONS_CATALOG.find((w) => w.id === wId);
        this.sound.playUiError();
        if (this.isNearPlacedWorkbench()) {
          this.spawnFeedback(
            tx(
              `${spec ? tr(spec.name) : '무기'} 미보유 — 제작대에서 만드세요`,
              `${spec ? tr(spec.name) : 'Weapon'} not owned — craft at Workbench`,
              `${spec ? tr(spec.name) : '武器'}未所持 — 作業台で製作してください`,
            ),
            '#fbbf24',
            this.playerX,
            this.playerY + 2.0,
            this.playerZ,
          );
          this.callbacks.onOpenWorkshop('forge');
        } else {
          this.spawnFeedback(
            tx(
              '제작은 하우징 가구 [제작대] (원목 2·돌 3) 앞에서만 가능합니다',
              'Crafting requires standing at a placed [Workbench] (Wood 2·Stone 3)',
              '製作はハウジング家具の[作業台](原木2・石材3)の前でのみ可能です',
            ),
            '#fbbf24',
            this.playerX,
            this.playerY + 2.0,
            this.playerZ,
          );
        }
      }
      return;
    }

    if (item.startsWith('armor:')) {
      const aId = item.slice(6) as ArmorId;
      if (this.gameMode === 'creative' || this.ownedArmors.includes(aId)) {
        this.equipArmor(aId);
      } else {
        this.sound.playUiError();
        if (this.isNearPlacedWorkbench()) {
          this.callbacks.onOpenWorkshop('armor');
        } else {
          this.spawnFeedback(
            tx(
              '방어구 제작은 하우징 가구 [제작대] 앞에서만 가능합니다',
              'Armor crafting requires standing near a [Workbench]',
              '防具製作はハウジング家具[作業台]の前でのみ可能です',
            ),
            '#fbbf24',
            this.playerX,
            this.playerY + 2.0,
            this.playerZ,
          );
        }
      }
      return;
    }

    if (item.startsWith('food:')) {
      const fId = item.slice(5) as FoodId;
      this.eatFood(fId);
      return;
    }

    if (item.startsWith('egg:')) {
      const eId = item.slice(4) as SpawnEggId;
      this.spawnMonsterFromEgg(eId);
      return;
    }

    if (item.startsWith('material:')) {
      const mId = item.slice(9) as MaterialItemId;
      const spec = MATERIAL_ITEMS_CATALOG.find((m) => m.id === mId);
      const label = spec ? tr(spec.name) : mId;
      if (this.gameMode === 'creative') {
        this.inventory[mId] = (this.inventory[mId] ?? 0) + 10;
        this.sound.playCollectChime();
        this.spawnFeedback(
          tx(
            `${label} +10 지급 (보유 ${this.inventory[mId]})`,
            `${label} +10 Added (Total ${this.inventory[mId]})`,
            `${label} +10獲得（所持 ${this.inventory[mId]}）`,
          ),
          spec ? spec.accentHex : '#fde047',
          this.playerX,
          this.playerY + 2.05,
          this.playerZ,
        );
        this.emitHudSnapshot();
      } else {
        this.spawnFeedback(
          tx(
            `${label}: ${this.inventory[mId] ?? 0}개 보유`,
            `${label}: ${this.inventory[mId] ?? 0} owned`,
            `${label}: ${this.inventory[mId] ?? 0}個所持`,
          ),
          spec ? spec.accentHex : '#e2e8f0',
          this.playerX,
          this.playerY + 2.0,
          this.playerZ,
        );
      }
      return;
    }

    if (item === 'action:gather') {
      this.performInteractOrGather();
    } else if (item === 'action:sapling') {
      this.plantSapling();
    } else if (item === 'action:lantern') {
      this.placeLantern();
    } else if (item === 'action:potion') {
      this.usePotion();
    } else if (item === 'action:food') {
      // Toggle holding food in hand, or eat if already holding
      if (!this.heldFoodMode) {
        this.selectFood(this.selectedFood);
      } else {
        this.eatFood();
      }
    } else if (item === 'action:forge') {
      if (this.isNearPlacedWorkbench()) {
        this.callbacks.onOpenWorkshop('forge');
      } else {
        this.sound.playUiError();
        this.showBanner(
          tx(
            '제작은 하우징(H → 5.가구·정원)에서 [제작대](나무 2 · 돌 3)를 설치한 뒤 앞에서만 가능합니다',
            'Place a [Workbench] (Wood 2 · Stone 3) via Housing (H → 5.Decor) and interact near it to craft!',
            'ハウジング(H → 5.家具・農園)で[作業台](原木2・石材3)を設置し、その前で製作できます！',
          ),
        );
      }
    } else if (item === 'action:housing') {
      this.toggleHousingMode();
    } else if (item === 'action:inventory') {
      this.callbacks.onOpenWorkshop('inventory');
    } else if (item === 'action:expand') {
      this.callbacks.onOpenWorkshop('expand');
    }
  }

  private selectBestWeaponForContext(context: 'tree' | 'rock' | 'monster' | 'idle'): WeaponId {
    const starter = getClassSpec(this.playerClass).starterWeapon;
    let bestId: WeaponId = this.ownedWeapons[0] || starter;
    let bestScore = -1;

    for (const id of this.ownedWeapons) {
      const spec = WEAPONS_CATALOG.find((w) => w.id === id);
      if (!spec) continue;
      const isCombatCat =
        spec.category === 'sword' ||
        spec.category === 'bow' ||
        spec.category === 'staff' ||
        spec.category === 'wand' ||
        spec.category === 'dagger' ||
        spec.category === 'knuckles';
      const matchesClass = spec.classId === this.playerClass;
      let score = 0;
      if (context === 'tree') {
        score = spec.treeDamage * 12 + spec.woodBonus * 6 + (spec.category === 'axe' ? 4 : 0);
      } else if (context === 'rock') {
        score = spec.rockDamage * 12 + spec.mineralBonus * 6 + (spec.category === 'pickaxe' ? 4 : 0);
      } else if (context === 'monster') {
        score = spec.monsterDamage * 3 + (isCombatCat ? 8 : 0) + (matchesClass ? 10 : 0);
      } else {
        score = (isCombatCat ? 30 : 0) + (matchesClass ? 14 : 0) + spec.monsterDamage * 0.5;
      }
      if (score > bestScore) {
        bestScore = score;
        bestId = id;
      }
    }
    return bestId;
  }

  private updateContextualAutoEquip(dt: number): void {
    if (this.heldFoodMode || this.eatAnimTimer > 0) return;
    if (!this.autoEquipTool || this.ownedWeapons.length <= 1) return;
    if (this.manualEquipHoldTimer > 0) {
      this.manualEquipHoldTimer = Math.max(0, this.manualEquipHoldTimer - dt);
    }

    // Prioritize combat weapon when a live monster is nearby
    let nearestMonster: WorldMonster | null = null;
    let nearestMonsterDist = Infinity;
    for (const m of this.monsters) {
      if (m.isDead || !m.group.visible) continue;
      const d = Math.hypot(m.x - this.playerX, m.z - this.playerZ);
      if (d <= m.interactRadius + 2.4 && d < nearestMonsterDist) {
        nearestMonsterDist = d;
        nearestMonster = m;
      }
    }

    if (nearestMonster) {
      this.autoIdleReturnTimer = 0;
      const combatWeapon = this.selectBestWeaponForContext('monster');
      if (combatWeapon !== this.equippedWeapon && this.manualEquipHoldTimer <= 0) {
        this.equipWeapon(combatWeapon, false, false);
      }
      return;
    }

    let nearestActive: WorldResourceNode | null = null;
    let nearestDist = Infinity;
    for (const n of this.resources) {
      if (n.isDepleted) continue;
      const d = Math.hypot(n.x - this.playerX, n.z - this.playerZ);
      if (d <= n.interactRadius + 1.5 && d < nearestDist) {
        nearestDist = d;
        nearestActive = n;
      }
    }

    if (nearestActive) {
      this.autoIdleReturnTimer = 0;
      const isTree =
        nearestActive.kind === 'oak_tree' ||
        nearestActive.kind === 'pine_tree' ||
        nearestActive.kind === 'birch_tree';
      const targetWeapon = this.selectBestWeaponForContext(isTree ? 'tree' : 'rock');
      if (targetWeapon !== this.equippedWeapon && this.manualEquipHoldTimer <= 0) {
        this.equipWeapon(targetWeapon, false, false);
      }
    } else if (this.manualEquipHoldTimer <= 0 && this.swingTimer <= 0) {
      this.autoIdleReturnTimer += dt;
      if (this.autoIdleReturnTimer >= 1.8) {
        const idleWeapon = this.selectBestWeaponForContext('idle');
        if (idleWeapon !== this.equippedWeapon) {
          this.equipWeapon(idleWeapon, true, false);
        }
      }
    }
  }

  public cycleEquippedWeapon(): void {
    if (this.ownedWeapons.length <= 1) return;
    const idx = this.ownedWeapons.indexOf(this.equippedWeapon);
    const next = this.ownedWeapons[(idx + 1) % this.ownedWeapons.length];
    this.equipWeapon(next, false, true);
  }

  public triggerPrimaryInteract(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    this.performInteractOrGather();
  }

  public plantSapling(): boolean {
    if (this.phase !== 'playing') return false;
    this.sound.unlock();
    if (this.gameMode !== 'creative' && this.inventory.wood < 1) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('원목 1개가 필요합니다', 'Requires 1 Timber', '原木1個が必要です'),
        '#f87171',
        this.playerX,
        this.playerY + 1.9,
        this.playerZ,
      );
      return false;
    }

    const px = this.playerX + Math.sin(this.playerYaw) * 2.2;
    const pz = this.playerZ + Math.cos(this.playerYaw) * 2.2;
    const curMaxR = WORLD_TIERS[this.worldTier - 1].radius - 2.0;
    if (Math.hypot(px, pz) > curMaxR) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('현재 월드 경계 안쪽에 심어주세요', 'Plant inside the world boundary', 'ワールド境界の内側に植えてください'),
        '#fbbf24',
        px,
        this.playerY + 1.8,
        pz,
      );
      return false;
    }

    for (const r of this.resources) {
      if (Math.hypot(px - r.x, pz - r.z) < 2.2) {
        this.sound.playUiError();
        this.spawnFeedback(
          tx('주변에 다른 자원이 너무 가깝습니다', 'Too close to another resource', '周囲の資源に近すぎます'),
          '#fbbf24',
          px,
          this.playerY + 1.8,
          pz,
        );
        return false;
      }
    }

    if (this.gameMode !== 'creative') {
      this.inventory.wood -= 1;
    }
    this.plantedSaplings += 1;
    this.playerStats.saplingsPlanted += 1;
    const treeKind = this.worldTier === 3 ? 'birch_tree' : this.worldTier === 2 ? 'pine_tree' : 'oak_tree';
    const id = `sapling_${this.nodeCounter++}`;
    const node = this.assets.createTreeNode(id, treeKind, px, pz, this.worldTier, 0.95 + Math.random() * 0.2, true);
    this.resources.push(node);
    this.rebuildResourceSpatialGrid();
    this.scene.add(node.group);

    this.sound.playPlantOrPlace();
    this.particles.spawnBurst(px, node.y + 0.3, pz, 0x76c859, 14, 3.2);
    this.particles.spawnRing(px, node.y, pz, 0x76c859, 2.2);
    const rainNote = this.environment.isRaining()
      ? tx(' (빗물 성장 가속!)', ' (Rain growth boost!)', '（雨で成長加速！）')
      : tx(' (16초 후 성장)', ' (Matures in 16s)', '（16秒後に成長）');
    this.spawnFeedback(
      `${tx('묘목 심기 완료!', 'Sapling Planted!', '苗木を植えました！')}${rainNote}`,
      '#86efac',
      px,
      node.y + 1.6,
      pz,
    );
    this.gainExp(8);
    this.gainProficiencyExp('logging', 10);
    this.recordDailyProgress('daily_build_or_plant', 1);
    if (this.mpConnected && this.remotePlayers.size > 0) {
      this.recordDailyProgress('daily_coop_challenge', 1);
    }
    this.emitHudSnapshot();
    return true;
  }

  public placeLantern(): boolean {
    if (this.phase !== 'playing') return false;
    this.sound.unlock();
    if (this.gameMode !== 'creative' && (this.inventory.wood < 2 || this.inventory.stone < 1)) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('원목 2 · 석재 1 필요', 'Requires Timber 2 · Stone 1', '原木2 · 石材1が必要'),
        '#f87171',
        this.playerX,
        this.playerY + 1.9,
        this.playerZ,
      );
      return false;
    }
    const px = this.playerX + Math.sin(this.playerYaw) * 2.1;
    const pz = this.playerZ + Math.cos(this.playerYaw) * 2.1;
    const curMaxR = WORLD_TIERS[this.worldTier - 1].radius - 2.0;
    if (Math.hypot(px, pz) > curMaxR) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('월드 경계 안쪽에 설치하세요', 'Place inside the world boundary', 'ワールド境界の内側に設置してください'),
        '#fbbf24',
        px,
        this.playerY + 1.8,
        pz,
      );
      return false;
    }

    if (this.gameMode !== 'creative') {
      this.inventory.wood -= 2;
      this.inventory.stone -= 1;
    }

    const lantern = this.assets.createLanternPost(px, pz);
    lantern.group.rotation.y = this.playerYaw + Math.PI * 0.5;
    this.scene.add(lantern.group);
    this.lanterns.push({ x: px, z: pz, ...lantern });

    const y = getTerrainHeight(px, pz);
    this.sound.playPlantOrPlace();
    this.particles.spawnBurst(px, y + 1.5, pz, 0xffd166, 16, 3.6);
    this.particles.spawnRing(px, y, pz, 0xffc857, 2.5);
    this.spawnFeedback(
      tx('개척지 횃불 설치 완료!', 'Frontier Torch Placed!', '開拓地の松明を設置！'),
      '#fde047',
      px,
      y + 2.2,
      pz,
    );
    this.gainExp(12);
    this.emitHudSnapshot();
    return true;
  }

  public upgradeBoots(): boolean {
    if (this.upgrades.bootsLevel >= 3) return false;
    this.sound.unlock();
    const cost =
      this.upgrades.bootsLevel === 1
        ? { wood: 3, stone: 3, iron: 0 }
        : { wood: 6, stone: 4, iron: 3 };

    if (
      this.inventory.wood < cost.wood ||
      this.inventory.stone < cost.stone ||
      this.inventory.iron < cost.iron
    ) {
      this.sound.playUiError();
      return false;
    }

    this.inventory.wood -= cost.wood;
    this.inventory.stone -= cost.stone;
    this.inventory.iron -= cost.iron;
    this.upgrades.bootsLevel += 1;
    this.recalcPlayerStats(false);
    this.stamina = this.maxStamina;

    this.sound.playForgeAnvil();
    this.particles.spawnBurst(this.playerX, this.playerY + 0.5, this.playerZ, 0xfbbf24, 20, 4.2);
    this.spawnFeedback(
      tx(
        `개척자 장화 Lv.${this.upgrades.bootsLevel} 강화!`,
        `Pioneer Boots Lv.${this.upgrades.bootsLevel} Upgraded!`,
        `開拓者ブーツ Lv.${this.upgrades.bootsLevel} 強化！`,
      ),
      '#fde047',
      this.playerX,
      this.playerY + 2.1,
      this.playerZ,
    );
    this.gainExp(20);
    this.gainProficiencyExp('craft', 18);
    this.emitHudSnapshot();
    return true;
  }

  public expandWorld(): boolean {
    if (this.worldTier >= WORLD_TIERS.length) return false;
    this.sound.unlock();
    const nextTierCfg = WORLD_TIERS[this.worldTier];
    const c = nextTierCfg.unlockCost;

    if (
      this.inventory.wood < c.wood ||
      this.inventory.stone < c.stone ||
      this.inventory.iron < c.iron ||
      this.inventory.crystal < c.crystal
    ) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('월드 확장 재료가 부족합니다', 'Not enough world expansion materials', 'ワールド拡張素材が不足しています'),
        '#f87171',
        this.playerX,
        this.playerY + 2.0,
        this.playerZ,
      );
      return false;
    }

    this.inventory.wood -= c.wood;
    this.inventory.stone -= c.stone;
    this.inventory.iron -= c.iron;
    this.inventory.crystal -= c.crystal;

    this.worldTier = nextTierCfg.tier;
    this.playerStats.highestWorldTier = Math.max(this.playerStats.highestWorldTier, this.worldTier);
    this.targetFrontierRadius = nextTierCfg.radius;
    this.spawnTierResources(this.worldTier);

    const monolith = this.landmarks.find((l) => l.kind === 'frontier_stone');
    if (monolith) {
      const oldX = monolith.x;
      const oldY = monolith.y;
      const oldZ = monolith.z;
      this.particles.spawnBurst(oldX, oldY + 2.2, oldZ, 0x62e5ff, 36, 7.5);
      this.particles.spawnRing(oldX, oldY, oldZ, 0x62e5ff, 22);

      if (this.worldTier < WORLD_TIERS.length) {
        const nextZ = -(nextTierCfg.radius - 6.0);
        const nextY = getTerrainHeight(0, nextZ);
        monolith.x = 0;
        monolith.y = nextY;
        monolith.z = nextZ;
        monolith.group.position.set(0, nextY, nextZ);
      }
    }

    this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0xfbbf24, 18);
    this.shakeIntensity = 0.28;
    this.sound.playWorldExpand();
    this.gainExp(50);
    this.showBanner(
      tx(
        `월드 ${this.worldTier}단계 확장 완료! [${tr(nextTierCfg.name)}] 개방`,
        `World Tier ${this.worldTier} Unlocked! [${tr(nextTierCfg.name)}] Open`,
        `ワールド段階${this.worldTier}拡張完了！[${tr(nextTierCfg.name)}] 開放`,
      ),
    );
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  // ---------------- MODULAR TILE-CONNECTED ARCHEAGE HOUSING SYSTEM ----------------

  private destroyGhostPreview(): void {
    if (this.ghostRig) {
      this.scene.remove(this.ghostRig.group);
      this.ghostRig.dispose();
      this.ghostRig = null;
    }
  }

  private rebuildGhostPreview(kind: HousingKind): void {
    this.destroyGhostPreview();
    this.ghostRig = this.housingLib.createGhostPreview(kind);
    this.scene.add(this.ghostRig.group);
    this.updateGhostTransformAndValidity();
  }

  private updateSelectedHouseHighlight(): void {
    for (const h of this.placedHouses) {
      h.selectionBox.visible = h.id === this.selectedHouseId && this.housingMode !== 'moving';
    }
  }

  private getActiveGhostKind(): HousingKind {
    if (this.housingMode === 'moving' && this.selectedHouseId) {
      const h = this.placedHouses.find((item) => item.id === this.selectedHouseId);
      if (h) return h.kind;
    }
    return this.selectedBlueprint;
  }

  private findNeighborBaseY(
    gx: number,
    gz: number,
    ignoreId: string | null,
    isPillar = false,
  ): { baseY: number; snapped: boolean } {
    if (isPillar) {
      // Corner vertex (gx, gz) meets cells (gx, gz), (gx-1, gz), (gx, gz-1), (gx-1, gz-1)
      for (const h of this.placedHouses) {
        if (h.id === ignoreId) continue;
        if (h.kind === 'pillar' && h.gx === gx && h.gz === gz) {
          return { baseY: h.baseY, snapped: true };
        }
      }
      for (const h of this.placedHouses) {
        if (h.id === ignoreId) continue;
        if (h.kind === 'pillar') {
          if (Math.abs(h.gx - gx) <= 1 && Math.abs(h.gz - gz) <= 1) {
            return { baseY: h.baseY, snapped: true };
          }
        } else {
          const dx = gx - h.gx;
          const dz = gz - h.gz;
          if (dx >= 0 && dx <= 1 && dz >= 0 && dz <= 1) {
            return { baseY: h.baseY, snapped: true };
          }
        }
      }
      const wx = (gx - 0.5) * HOUSING_TILE_SIZE;
      const wz = (gz - 0.5) * HOUSING_TILE_SIZE;
      const ground = getTerrainHeight(wx, wz);
      return { baseY: Math.round((ground + 0.34) * 4) / 4, snapped: false };
    }

    // 1. Exact same grid cell (walls/ceilings/floors stacked on same footprint)
    for (const h of this.placedHouses) {
      if (h.id === ignoreId) continue;
      if (h.kind === 'pillar') {
        if ((h.gx === gx || h.gx === gx + 1) && (h.gz === gz || h.gz === gz + 1)) {
          return { baseY: h.baseY, snapped: true };
        }
      } else if (h.gx === gx && h.gz === gz) {
        return { baseY: h.baseY, snapped: true };
      }
    }
    // 2. Cardinal adjacent grid cell (seamless horizontal tile chaining!)
    for (const h of this.placedHouses) {
      if (h.id === ignoreId) continue;
      if (Math.abs(h.gx - gx) + Math.abs(h.gz - gz) === 1) {
        return { baseY: h.baseY, snapped: true };
      }
    }
    // 3. Diagonal neighbor (corner chaining)
    for (const h of this.placedHouses) {
      if (h.id === ignoreId) continue;
      if (Math.abs(h.gx - gx) <= 1 && Math.abs(h.gz - gz) <= 1) {
        return { baseY: h.baseY, snapped: true };
      }
    }
    // Fresh standalone foundation: raise slightly above local terrain so piers ground cleanly
    const wx = gx * HOUSING_TILE_SIZE;
    const wz = gz * HOUSING_TILE_SIZE;
    const ground = getTerrainHeight(wx, wz);
    return { baseY: Math.round((ground + 0.34) * 4) / 4, snapped: false };
  }

  private hasSlotOccupied(slotKey: string, ignoreId: string | null): boolean {
    return this.placedHouses.some((h) => h.id !== ignoreId && h.slotKey === slotKey);
  }

  private hasSupportingWallOrPillarOnCell(
    gx: number,
    gz: number,
    level: number,
    ignoreId: string | null,
  ): boolean {
    const edges: HousingEdge[] = ['n', 's', 'e', 'w'];
    for (const ed of edges) {
      const c = canonicalizeEdge(gx, gz, ed);
      const key = `edge:${c.gx},${c.gz},${level},${c.edge}`;
      if (this.hasSlotOccupied(key, ignoreId)) return true;
    }
    const corners: Array<[number, number]> = [
      [gx, gz],
      [gx + 1, gz],
      [gx, gz + 1],
      [gx + 1, gz + 1],
    ];
    for (const [vx, vz] of corners) {
      if (this.hasSlotOccupied(`pillar:${vx},${vz},${level}`, ignoreId)) return true;
    }
    return false;
  }

  private hasFloorOrCeilingSurface(
    gx: number,
    gz: number,
    surfaceLevel: number,
    ignoreId: string | null,
  ): boolean {
    if (surfaceLevel <= 0) return true;
    const floorKey = `floor:${gx},${gz},${surfaceLevel}`;
    const belowTopKey = `top:${gx},${gz},${surfaceLevel - 1}`;
    return this.placedHouses.some(
      (h) => h.id !== ignoreId && (h.slotKey === floorKey || h.slotKey === belowTopKey),
    );
  }

  private hasPillarSupportAtCorner(
    vx: number,
    vz: number,
    level: number,
    ignoreId: string | null,
  ): boolean {
    if (level <= 0) return true;
    if (this.hasSlotOccupied(`pillar:${vx},${vz},${level - 1}`, ignoreId)) return true;
    const adjEdges: Array<[number, number, 'n' | 'w']> = [
      [vx, vz, 'n'],
      [vx - 1, vz, 'n'],
      [vx, vz, 'w'],
      [vx, vz - 1, 'w'],
    ];
    for (const [ex, ez, ee] of adjEdges) {
      if (this.hasSlotOccupied(`edge:${ex},${ez},${level - 1},${ee}`, ignoreId)) return true;
    }
    const adjCells: Array<[number, number]> = [
      [vx, vz],
      [vx - 1, vz],
      [vx, vz - 1],
      [vx - 1, vz - 1],
    ];
    for (const [cx, cz] of adjCells) {
      if (this.hasFloorOrCeilingSurface(cx, cz, level, ignoreId)) return true;
    }
    return false;
  }

  private evaluateLandPlotClaim(x: number, z: number): { valid: boolean; reason: string | null } {
    const plotRadius = 9.5;
    if (Math.hypot(x, z) > this.frontierRingRadius - plotRadius) {
      return { valid: false, reason: tx('월드 경계선 안쪽에서 부지를 확보하세요', 'Claim plot inside the world border', 'ワールド境界の内側で敷地を確保してください') };
    }
    if (isWaterAt(x, z)) {
      return { valid: false, reason: tx('호수·바다 위에는 부지를 확보할 수 없습니다', 'Cannot claim a plot over water', '湖や海の上には敷地を確保できません') };
    }
    if (Math.hypot(x, z - 0.5) < 9.5) {
      return { valid: false, reason: tx('시작 마을 모닥불 광장 보호구역입니다', 'Protected Campfire Plaza zone', '始まりの焚き火広場保護区域です') };
    }
    for (const lm of this.landmarks) {
      if (Math.hypot(x - lm.x, z - lm.z) < lm.radius + plotRadius) {
        return { valid: false, reason: tx('주요 구조물과 너무 가깝습니다', 'Too close to a landmark', '主要構造物に近すぎます') };
      }
    }
    for (const op of this.otherPlayerPlots) {
      if (
        Math.abs(x - op.x) < op.halfW + plotRadius * 0.78 &&
        Math.abs(z - op.z) < op.halfD + plotRadius * 0.78
      ) {
        return {
          valid: false,
          reason: tx(
            `다른 플레이어 부지(${op.ownerName})와 충돌`,
            `Overlaps ${op.ownerName}'s plot`,
            `他のプレイヤー敷地(${op.ownerName})と衝突`,
          ),
        };
      }
    }
    for (const cp of this.claimedPlots) {
      if (Math.hypot(x - cp.x, z - cp.z) < cp.radius + plotRadius * 0.75) {
        return { valid: false, reason: tx('이미 확보한 내 부지와 겹칩니다', 'Overlaps your existing plot', '既に確保した自分の敷地と重なります') };
      }
    }
    return { valid: true, reason: null };
  }

  private suppressOverlappingDepletedResources(x: number, z: number, radius: number): void {
    for (const r of this.resources) {
      if (r.isDepleted && !r.isSapling && Math.hypot(r.x - x, r.z - z) <= radius) {
        r.suppressedByHousing = true;
        this.suppressedResourceIds.add(r.id);
      }
    }
  }

  public claimLandPlot(): boolean {
    if (this.phase !== 'playing') return false;
    this.sound.unlock();
    const check = this.evaluateLandPlotClaim(this.playerX, this.playerZ);
    if (!check.valid) {
      this.sound.playUiError();
      this.spawnFeedback(
        check.reason || tx('부지 확보 불가', 'Cannot claim plot', '敷地確保不可'),
        '#f87171',
        this.playerX,
        this.playerY + 2.0,
        this.playerZ,
      );
      return false;
    }
    const id = `plot_${this.plotCounter++}`;
    const plot = createLandPlotVisual(id, this.playerX, this.playerZ, 9.5);
    this.claimedPlots.push(plot);
    this.scene.add(plot.group);
    this.suppressOverlappingDepletedResources(plot.x, plot.z, plot.radius);

    this.sound.playQuestComplete();
    this.particles.spawnBurst(plot.x, this.playerY + 0.8, plot.z, 0x34d399, 22, 4.5);
    this.particles.spawnRing(plot.x, this.playerY + 0.1, plot.z, 0x34d399, 9.0);
    this.spawnFeedback(
      tx('건축 부지 확보 완료! (자원 리셋 방지)', 'Land Plot Claimed! (Prevents regrow)', '建築敷地を確保！（資源リポップ防止）'),
      '#6ee7b7',
      this.playerX,
      this.playerY + 2.3,
      this.playerZ,
    );
    this.showBanner(
      tx(
        `건축 부지 #${this.claimedPlots.length} 확보 완료 · 부지 위 자원을 채집 후 건축하면 다시 자라지 않습니다`,
        `Plot #${this.claimedPlots.length} claimed · Resources cleared inside won't regrow once built upon`,
        `建築敷地 #${this.claimedPlots.length} 確保完了 · 敷地上の資源を採集後に建築すると再生しません`,
      ),
    );
    this.mpClient?.sendPlotClaim({
      id: plot.id,
      x: plot.x,
      z: plot.z,
      radius: plot.radius,
    });
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  private isInsideClaimedPlot(x: number, z: number): boolean {
    for (const p of this.claimedPlots) {
      const half = p.radius * 0.82;
      if (Math.abs(x - p.x) <= half && Math.abs(z - p.z) <= half) return true;
    }
    return false;
  }

  private checkOtherPlayerCollision(x: number, z: number, margin = 1.45): string | null {
    for (const op of this.otherPlayerPlots) {
      if (Math.abs(x - op.x) < op.halfW + margin && Math.abs(z - op.z) < op.halfD + margin) {
        return tx(
          `다른 플레이어 건축물(${op.ownerName})과 충돌`,
          `Collides with ${op.ownerName}'s structure`,
          `他のプレイヤー建築物(${op.ownerName})と衝突`,
        );
      }
    }
    return null;
  }

  private evaluateTilePlacement(
    kind: HousingKind,
    material: HousingMaterial,
    gx: number,
    gz: number,
    level: number,
    edge: HousingEdge | null,
    rotationStep: number,
    baseY: number,
    ignoreId: string | null,
    requireMaterials: boolean,
    overridePos?: { x: number; z: number; gridSnapped: boolean; heightOffset?: number },
  ): { valid: boolean; reason: string | null } {
    if (requireMaterials && this.placingFromInventory === kind) {
      if (this.gameMode !== 'creative' && (this.inventory[kind] ?? 0) <= 0) {
        return {
          valid: false,
          reason: tx('인벤토리에 설치할 가구가 없습니다', 'No furniture item in inventory', 'インベントリに家具がありません'),
        };
      }
    } else if (requireMaterials) {
      const cost = getHousingPieceCost(kind, material);
      if (!this.hasMaterials(cost)) {
        const parts: string[] = [];
        if (cost.wood && this.inventory.wood < cost.wood) parts.push(`${tr('원목')} ${cost.wood - this.inventory.wood}`);
        if (cost.stone && this.inventory.stone < cost.stone) parts.push(`${tr('석재')} ${cost.stone - this.inventory.stone}`);
        if (cost.iron && this.inventory.iron < cost.iron) parts.push(`${tr('철광석')} ${cost.iron - this.inventory.iron}`);
        return {
          valid: false,
          reason: tx(`자재 부족 (${parts.join(' · ')})`, `Missing (${parts.join(' · ')})`, `素材不足 (${parts.join(' · ')})`),
        };
      }
    }

    if (level > 6) {
      return { valid: false, reason: tx('최대 건축 높이에 도달했습니다', 'Maximum build height reached', '最大建築高度に達しました') };
    }

    const H = HOUSING_WALL_HEIGHT;
    const gridSnapped = overridePos ? overridePos.gridSnapped : this.housingGridSnap;
    const effectiveHeightOffset = overridePos?.heightOffset ?? this.housingHeightOffset;
    const pose = getTileWorldPose(kind, gx, gz, level, edge, rotationStep, baseY);
    const checkX = overridePos ? overridePos.x : pose.x;
    const checkZ = overridePos ? overridePos.z : pose.z;
    const targetY = pose.y + effectiveHeightOffset;
    const slotKey = getTileSlotKey(kind, gx, gz, level, edge, rotationStep, effectiveHeightOffset);
    const isFurn = isFurnitureKind(kind);

    const hasWallOrPillarTopAtY = (cellGx: number, cellGz: number, wantY: number): boolean => {
      const edges: HousingEdge[] = ['n', 's', 'e', 'w'];
      for (const h of this.placedHouses) {
        if (h.id === ignoreId || !h.group.visible) continue;
        if (isWallKind(h.kind) && h.edge) {
          const topY = h.y + (h.kind === 'half_wall' ? H * 0.5 : H);
          if (Math.abs(topY - wantY) <= 0.48) {
            for (const ed of edges) {
              const c = canonicalizeEdge(cellGx, cellGz, ed);
              if (h.gx === c.gx && h.gz === c.gz && h.edge === c.edge) return true;
            }
          }
        } else if (h.kind === 'pillar') {
          const topY = h.y + H;
          if (
            Math.abs(topY - wantY) <= 0.48 &&
            (h.gx === cellGx || h.gx === cellGx + 1) &&
            (h.gz === cellGz || h.gz === cellGz + 1)
          ) {
            return true;
          }
        }
      }
      return false;
    };

    const getDeckSurfaceElevation = (h: PlacedHousingTile) =>
      h.kind === 'treehouse_deck' ? h.y + H : h.y;

    const hasDeckSurfaceAtY = (cellGx: number, cellGz: number, wantY: number): boolean => {
      return this.placedHouses.some(
        (h) =>
          h.id !== ignoreId &&
          h.group.visible &&
          (isGroundDeckKind(h.kind) || isTopCoverKind(h.kind)) &&
          h.gx === cellGx &&
          h.gz === cellGz &&
          Math.abs(getDeckSurfaceElevation(h) - wantY) <= 0.48,
      );
    };

    const hasAdjacentDeckAtY = (cellGx: number, cellGz: number, wantY: number): boolean => {
      return this.placedHouses.some(
        (h) =>
          h.id !== ignoreId &&
          h.group.visible &&
          (isGroundDeckKind(h.kind) || isTopCoverKind(h.kind)) &&
          Math.abs(h.gx - cellGx) + Math.abs(h.gz - cellGz) === 1 &&
          Math.abs(getDeckSurfaceElevation(h) - wantY) <= 0.48,
      );
    };

    if (!isFixtureKind(kind)) {
      if (Math.hypot(checkX, checkZ) > this.frontierRingRadius - 2.0) {
        return { valid: false, reason: tx('월드 경계선 밖', 'Outside world border', 'ワールド境界の外') };
      }
      if (isWaterAt(checkX, checkZ) && kind !== 'bridge_deck') {
        return { valid: false, reason: tx('호수·바다 위에는 건축할 수 없습니다 (다리 덱은 가능)', 'Cannot build over water (use Bridge)', '湖や海の上には建築不可（橋デッキのみ可）') };
      }
      if (Math.hypot(checkX, checkZ - 0.5) < 5.1) {
        return { valid: false, reason: tx('모닥불 캠프 보호구역', 'Protected Campfire Plaza', '焚き火キャンプ保護区域') };
      }
      const otherCollision = this.checkOtherPlayerCollision(checkX, checkZ, isFurn ? 0.65 : 1.45);
      if (otherCollision) {
        return { valid: false, reason: otherCollision };
      }
      for (const lm of this.landmarks) {
        if (Math.hypot(checkX - lm.x, checkZ - lm.z) < lm.radius + (isFurn ? 0.9 : 1.5)) {
          return { valid: false, reason: tx('주요 구조물과 겹침', 'Overlaps a landmark', '主要構造物と重なっています') };
        }
      }
    }

    if (gridSnapped && !isFurn && this.hasSlotOccupied(slotKey, ignoreId)) {
      return {
        valid: false,
        reason: isFixtureKind(kind)
          ? tx('이미 같은 자리에 장식/조명이 설치됨', 'Fixture already placed here', '同じ場所に装飾・照明が既に設置済み')
          : tx('이미 같은 자리에 타일이 설치됨', 'Tile already placed here', '同じ場所にタイルが既に設置済み'),
      };
    }

    if (
      (isGroundDeckKind(kind) || kind === 'stairs' || isFurn || !gridSnapped) &&
      level === 0 &&
      Math.abs(effectiveHeightOffset) < 0.35
    ) {
      const clearRad = isFurn ? 0.85 : 1.45;
      for (const r of this.resources) {
        if (!r.isDepleted && Math.hypot(checkX - r.x, checkZ - r.z) < r.radius + clearRad) {
          return {
            valid: false,
            reason: tx('자재 채집 후 설치하세요 (설치 후 리셋 방지)', 'Clear nearby resource first', '周囲の資源を採集してから設置してください'),
          };
        }
      }
    }

    if (isFurn) {
      return { valid: true, reason: null };
    }

    if (!gridSnapped) {
      return { valid: true, reason: null };
    }

    if (isWallMountedKind(kind)) {
      const c = canonicalizeEdge(gx, gz, edge ?? 'n');
      const hasWall = this.placedHouses.some(
        (h) =>
          h.id !== ignoreId &&
          isWallKind(h.kind) &&
          h.gx === c.gx &&
          h.gz === c.gz &&
          h.edge === c.edge &&
          Math.abs(h.y - targetY) <= 0.5,
      );
      if (!hasWall) {
        return { valid: false, reason: tx('설치된 벽면에 조준해 부착하세요', 'Aim at an existing wall to attach', '設置済みの壁に狙いを定めて取り付けてください') };
      }
      return { valid: true, reason: null };
    }

    if (kind === 'ceiling_light') {
      const hasTop = this.placedHouses.some(
        (h) =>
          h.id !== ignoreId &&
          (isTopCoverKind(h.kind) || isGroundDeckKind(h.kind)) &&
          h.gx === gx &&
          h.gz === gz &&
          Math.abs(getDeckSurfaceElevation(h) - targetY) <= 0.5,
      );
      if (!hasTop) {
        return { valid: false, reason: tx('설치된 천장·지붕 아래에 배치하세요', 'Place beneath a ceiling or roof', '設置済みの天井・屋根の下に配置してください') };
      }
      return { valid: true, reason: null };
    }

    if (isTopCoverKind(kind)) {
      const hasSupportHere =
        this.hasSupportingWallOrPillarOnCell(gx, gz, level, ignoreId) ||
        hasWallOrPillarTopAtY(gx, gz, targetY);
      const hasAdjacentTop =
        hasAdjacentDeckAtY(gx, gz, targetY) ||
        this.placedHouses.some(
          (h) =>
            h.id !== ignoreId &&
            isTopCoverKind(h.kind) &&
            h.level === level &&
            Math.abs(h.y - targetY) <= 0.48 &&
            Math.abs(h.gx - gx) + Math.abs(h.gz - gz) === 1,
        );
      if (!hasSupportHere && !hasAdjacentTop) {
        return {
          valid: false,
          reason: tx('벽·반벽·기둥 위 또는 인접 천장·바닥에 연결하세요', 'Connect to wall, pillar, or adjacent ceiling', '壁・半壁・柱の上または隣接天井・床に連結してください'),
        };
      }
    } else if (isGroundDeckKind(kind) && (level > 0 || effectiveHeightOffset > 0.35)) {
      const hasSupportBelow =
        (level > 0 && this.hasSupportingWallOrPillarOnCell(gx, gz, level - 1, ignoreId)) ||
        hasWallOrPillarTopAtY(gx, gz, targetY);
      const hasAdjFloor = hasAdjacentDeckAtY(gx, gz, targetY);
      if (!hasSupportBelow && !hasAdjFloor) {
        return {
          valid: false,
          reason: tx('아래 벽·반벽·기둥 또는 인접 천장·바닥에 연결하세요', 'Connect to support below or adjacent floor', '下の壁・半壁・柱または隣接天井・床に連結してください'),
        };
      }
    } else if (isWallKind(kind) && (level > 0 || effectiveHeightOffset > 0.35)) {
      const c = canonicalizeEdge(gx, gz, edge ?? 'n');
      const hasBelowWall = this.placedHouses.some((h) => {
        if (h.id === ignoreId || !isWallKind(h.kind) || h.gx !== c.gx || h.gz !== c.gz || h.edge !== c.edge) {
          return false;
        }
        const topY = h.y + (h.kind === 'half_wall' ? H * 0.5 : H);
        return Math.abs(topY - targetY) <= 0.48;
      });
      const p1 = level > 0 && this.hasSlotOccupied(`pillar:${c.gx},${c.gz},${level - 1}`, ignoreId);
      const p2 =
        level > 0 &&
        (c.edge === 'n'
          ? this.hasSlotOccupied(`pillar:${c.gx + 1},${c.gz},${level - 1}`, ignoreId)
          : this.hasSlotOccupied(`pillar:${c.gx},${c.gz + 1},${level - 1}`, ignoreId));
      const cellAOk =
        (level > 0 && this.hasFloorOrCeilingSurface(c.gx, c.gz, level, ignoreId)) ||
        hasDeckSurfaceAtY(c.gx, c.gz, targetY);
      const cellBOk =
        c.edge === 'n'
          ? (level > 0 && this.hasFloorOrCeilingSurface(c.gx, c.gz - 1, level, ignoreId)) ||
            hasDeckSurfaceAtY(c.gx, c.gz - 1, targetY)
          : (level > 0 && this.hasFloorOrCeilingSurface(c.gx - 1, c.gz, level, ignoreId)) ||
            hasDeckSurfaceAtY(c.gx - 1, c.gz, targetY);
      if (!hasBelowWall && !p1 && !p2 && !cellAOk && !cellBOk) {
        return {
          valid: false,
          reason: tx('벽·반벽·기둥 또는 천장·바닥 위에 세우세요', 'Place atop a wall, pillar, ceiling, or floor', '壁・半壁・柱または天井・床の上に立ててください'),
        };
      }
    } else if (kind === 'pillar' && level > 0) {
      if (!this.hasPillarSupportAtCorner(gx, gz, level, ignoreId) && !hasDeckSurfaceAtY(gx, gz, targetY)) {
        return {
          valid: false,
          reason: tx('아래 기둥·벽 또는 천장 위에 세우세요', 'Place atop a lower pillar, wall, or ceiling', '下の柱・壁または天井の上に立ててください'),
        };
      }
    } else if (kind === 'stairs' && level > 0) {
      const hasChainedLowerStair = this.placedHouses.some((h) => {
        if (h.id === ignoreId || !h.group.visible || h.kind !== 'stairs' || h.level !== level - 1) return false;
        const [dgx, dgz] = getStairsAscentGridDelta(h.rotationStep);
        return h.gx + dgx === gx && h.gz + dgz === gz;
      });
      if (!this.hasFloorOrCeilingSurface(gx, gz, level, ignoreId) && !hasChainedLowerStair && !hasDeckSurfaceAtY(gx, gz, targetY)) {
        return {
          valid: false,
          reason: tx('계단 아래 바닥·천장 또는 연속 계단에 연결하세요', 'Connect to floor, ceiling, or lower stairs', '階段下の床・天井または連続階段に連結してください'),
        };
      }
    }

    return { valid: true, reason: null };
  }

  private updateGhostTransformAndValidity(): void {
    if (!this.ghostRig || (this.housingMode !== 'placing' && this.housingMode !== 'moving')) return;

    const MAX_STACK_LEVEL = 6;
    const S = HOUSING_TILE_SIZE;
    const H = HOUSING_WALL_HEIGHT;
    const half = S * 0.5;

    const kind = this.getActiveGhostKind();
    const isMoving = this.housingMode === 'moving';
    const ignoreId = isMoving ? this.selectedHouseId : null;
    const activeMaterial =
      isMoving && this.selectedHouseId
        ? this.placedHouses.find((h) => h.id === this.selectedHouseId)?.material || this.selectedMaterial
        : this.selectedMaterial;

    let aimX = this.playerX + Math.sin(this.playerYaw) * 4.5;
    let aimZ = this.playerZ + Math.cos(this.playerYaw) * 4.5;
    let hitTile: PlacedHousingTile | null = null;
    let hitPt: THREE.Vector3 | null = null;

    if (this.hasHoveredTerrain && this.terrainMesh) {
      _rayMouse.set(this.lastHoverNdcX, this.lastHoverNdcY);
      this.raycaster.setFromCamera(_rayMouse, this.camera);

      // Raycast both existing placed tiles (for organic stacking!) and terrain
      const rayTargets: THREE.Object3D[] = [this.terrainMesh];
      for (const h of this.placedHouses) {
        if (h.id === ignoreId || !h.group.visible) continue;
        rayTargets.push(...h.hitMeshes);
      }
      const hits = this.raycaster.intersectObjects(rayTargets, false);
      if (hits.length > 0) {
        const firstHit = hits[0];
        const pt = firstHit.point;
        const dx = pt.x - this.playerX;
        const dz = pt.z - this.playerZ;
        const dist = Math.hypot(dx, dz);
        const maxPlaceDist = 26;
        if (dist > maxPlaceDist) {
          aimX = this.playerX + (dx / dist) * maxPlaceDist;
          aimZ = this.playerZ + (dz / dist) * maxPlaceDist;
        } else {
          aimX = pt.x;
          aimZ = pt.z;
          hitPt = pt;
          const hid = firstHit.object.userData?.housingId as string | undefined;
          if (hid) {
            hitTile = this.placedHouses.find((h) => h.id === hid) || null;
          }
        }
      } else if (isTopCoverKind(kind) || kind === 'ceiling_light') {
        // When looking upward at the open sky above walls, project onto the active ceiling plane
        const ray = this.raycaster.ray;
        if (Math.abs(ray.direction.y) > 0.04) {
          const planeY = this.playerY + H;
          const t = (planeY - ray.origin.y) / ray.direction.y;
          if (t > 0.4 && t < 26) {
            aimX = ray.origin.x + ray.direction.x * t;
            aimZ = ray.origin.z + ray.direction.z * t;
          }
        }
      }
    }

    let gx = Math.round(aimX / S);
    let gz = Math.round(aimZ / S);
    let edge: HousingEdge | null = null;
    let level = 0;

    const pickCellEdge = (cx: number, cz: number, wx: number, wz: number) => {
      const lx = wx - cx * S;
      const lz = wz - cz * S;
      const dN = Math.abs(lz + half);
      const dS = Math.abs(lz - half);
      const dW = Math.abs(lx + half);
      const dE = Math.abs(lx - half);
      const minD = Math.min(dN, dS, dW, dE);
      const rawEdge: HousingEdge =
        minD === dN ? 'n' : minD === dS ? 's' : minD === dW ? 'w' : 'e';
      return canonicalizeEdge(cx, cz, rawEdge);
    };

    const pickCellBesideWall = (wall: PlacedHousingTile, wx: number, wz: number): [number, number] => {
      if (wall.edge === 'n') {
        const southCell: [number, number] = [wall.gx, wall.gz];
        const northCell: [number, number] = [wall.gx, wall.gz - 1];
        const zDiff = wz - wall.z;
        if (Math.abs(zDiff) > 0.16) return zDiff >= 0 ? southCell : northCell;
        const sHas = this.hasFloorOrCeilingSurface(southCell[0], southCell[1], wall.level, ignoreId);
        const nHas = this.hasFloorOrCeilingSurface(northCell[0], northCell[1], wall.level, ignoreId);
        if (sHas && !nHas) return southCell;
        if (nHas && !sHas) return northCell;
        return southCell;
      } else {
        const eastCell: [number, number] = [wall.gx, wall.gz];
        const westCell: [number, number] = [wall.gx - 1, wall.gz];
        const xDiff = wx - wall.x;
        if (Math.abs(xDiff) > 0.16) return xDiff >= 0 ? eastCell : westCell;
        const eHas = this.hasFloorOrCeilingSurface(eastCell[0], eastCell[1], wall.level, ignoreId);
        const wHas = this.hasFloorOrCeilingSurface(westCell[0], westCell[1], wall.level, ignoreId);
        if (eHas && !wHas) return eastCell;
        if (wHas && !eHas) return westCell;
        return eastCell;
      }
    };

    let effectiveRotStep = this.ghostRotationStep;
    let autoHeightOffset = 0;

    // ---------------- ORGANIC AUTO-STACKING & FIXTURE SNAPPING ----------------
    if (isWallMountedKind(kind)) {
      const computeWallSide = (wallEdge: HousingEdge, wallWorldX: number, wallWorldZ: number): number => {
        if (wallEdge === 'n' || wallEdge === 's') {
          const dz = hitPt ? hitPt.z - wallWorldZ : this.camera.position.z - wallWorldZ;
          const ref = Math.abs(dz) > 0.06 ? dz : this.camera.position.z - wallWorldZ;
          return ref >= 0 ? 0 : 1;
        } else {
          const dx = hitPt ? hitPt.x - wallWorldX : this.camera.position.x - wallWorldX;
          const ref = Math.abs(dx) > 0.06 ? dx : this.camera.position.x - wallWorldX;
          return ref >= 0 ? 0 : 1;
        }
      };

      if (hitTile && isWallKind(hitTile.kind) && hitTile.edge) {
        gx = hitTile.gx;
        gz = hitTile.gz;
        edge = hitTile.edge;
        level = hitTile.level;
        const autoSide = computeWallSide(hitTile.edge, hitTile.x, hitTile.z);
        effectiveRotStep = (autoSide + (this.ghostRotationStep % 2)) % 2;
      } else if (hitTile && isWallMountedKind(hitTile.kind) && hitTile.edge) {
        gx = hitTile.gx;
        gz = hitTile.gz;
        edge = hitTile.edge;
        level = hitTile.level;
        effectiveRotStep = (hitTile.rotationStep + 1) % 2;
      } else {
        const c = pickCellEdge(gx, gz, aimX, aimZ);
        gx = c.gx;
        gz = c.gz;
        edge = c.edge;
        level = 0;
        let matchedWall: PlacedHousingTile | undefined;
        for (let l = 0; l <= MAX_STACK_LEVEL; l++) {
          const w = this.placedHouses.find(
            (h) => h.id !== ignoreId && h.slotKey === `edge:${gx},${gz},${l},${edge}`,
          );
          if (w) {
            matchedWall = w;
            level = l;
            break;
          }
        }
        if (matchedWall) {
          const autoSide = computeWallSide(c.edge, matchedWall.x, matchedWall.z);
          effectiveRotStep = (autoSide + (this.ghostRotationStep % 2)) % 2;
        }
      }
    } else if (kind === 'ceiling_light') {
      const hasCeilingAt = (cx: number, cz: number, lvl: number) =>
        this.hasSlotOccupied(`top:${cx},${cz},${lvl}`, ignoreId) ||
        this.hasSlotOccupied(`floor:${cx},${cz},${lvl + 1}`, ignoreId);

      if (hitTile && isTopCoverKind(hitTile.kind)) {
        gx = hitTile.gx;
        gz = hitTile.gz;
        level = hitTile.level;
      } else if (hitTile && isGroundDeckKind(hitTile.kind)) {
        gx = hitTile.gx;
        gz = hitTile.gz;
        const deckLvl = hitTile.kind === 'treehouse_deck' ? hitTile.level + 1 : hitTile.level;
        if (hasCeilingAt(gx, gz, deckLvl)) {
          level = deckLvl;
        } else if (deckLvl > 0 && hasCeilingAt(gx, gz, deckLvl - 1)) {
          level = deckLvl - 1;
        } else {
          level = deckLvl;
        }
      } else if (hitTile && isWallKind(hitTile.kind) && hitPt) {
        const [cx, cz] = pickCellBesideWall(hitTile, hitPt.x, hitPt.z);
        if (hasCeilingAt(cx, cz, hitTile.level)) {
          gx = cx;
          gz = cz;
          level = hitTile.level;
        } else {
          const altX = hitTile.edge === 'w' ? (cx === hitTile.gx ? hitTile.gx - 1 : hitTile.gx) : cx;
          const altZ = hitTile.edge === 'n' ? (cz === hitTile.gz ? hitTile.gz - 1 : hitTile.gz) : cz;
          gx = hasCeilingAt(altX, altZ, hitTile.level) ? altX : cx;
          gz = hasCeilingAt(altX, altZ, hitTile.level) ? altZ : cz;
          level = hitTile.level;
        }
      } else {
        level = 0;
        for (let l = 0; l <= MAX_STACK_LEVEL; l++) {
          if (hasCeilingAt(gx, gz, l) && !this.hasSlotOccupied(`cfix:${gx},${gz},${l}`, ignoreId)) {
            level = l;
            break;
          }
        }
      }
    } else if (isWallKind(kind)) {
      if (hitTile && isWallKind(hitTile.kind) && hitTile.edge) {
        gx = hitTile.gx;
        gz = hitTile.gz;
        edge = hitTile.edge;
        if (hitTile.kind === 'half_wall') {
          const topOffset = hitTile.heightOffset + H * 0.5;
          if (Math.abs(topOffset - H) < 0.1) {
            level = hitTile.level + 1;
            autoHeightOffset = 0;
          } else {
            level = hitTile.level;
            autoHeightOffset = topOffset;
          }
        } else {
          level = hitTile.level + 1;
          autoHeightOffset = hitTile.heightOffset;
        }
        while (
          level <= MAX_STACK_LEVEL &&
          this.hasSlotOccupied(getTileSlotKey(kind, gx, gz, level, edge, 0, autoHeightOffset), ignoreId)
        ) {
          level++;
        }
      } else if (hitTile && hitTile.kind === 'pillar' && hitPt) {
        const dx = hitPt.x - hitTile.x;
        const dz = hitPt.z - hitTile.z;
        const raw =
          Math.abs(dx) >= Math.abs(dz)
            ? dx >= 0
              ? { gx: hitTile.gx, gz: hitTile.gz, edge: 'n' as const }
              : { gx: hitTile.gx - 1, gz: hitTile.gz, edge: 'n' as const }
            : dz >= 0
              ? { gx: hitTile.gx, gz: hitTile.gz, edge: 'w' as const }
              : { gx: hitTile.gx, gz: hitTile.gz - 1, edge: 'w' as const };
        gx = raw.gx;
        gz = raw.gz;
        edge = raw.edge;
        level = hitPt.y > hitTile.y + H - 0.35 ? hitTile.level + 1 : hitTile.level;
        autoHeightOffset = hitTile.heightOffset;
        while (
          level <= MAX_STACK_LEVEL &&
          this.hasSlotOccupied(getTileSlotKey(kind, gx, gz, level, edge, 0, autoHeightOffset), ignoreId)
        ) {
          level++;
        }
      } else if (
        hitTile &&
        (isGroundDeckKind(hitTile.kind) || hitTile.kind === 'ceiling' || hitTile.kind === 'flat_roof') &&
        hitPt
      ) {
        const c = pickCellEdge(hitTile.gx, hitTile.gz, hitPt.x, hitPt.z);
        gx = c.gx;
        gz = c.gz;
        edge = c.edge;
        level =
          hitTile.kind === 'treehouse_deck' || hitTile.kind === 'ceiling' || hitTile.kind === 'flat_roof'
            ? hitTile.level + 1
            : hitTile.level;
        autoHeightOffset = hitTile.heightOffset;
        while (
          level <= MAX_STACK_LEVEL &&
          this.hasSlotOccupied(getTileSlotKey(kind, gx, gz, level, edge, 0, autoHeightOffset), ignoreId)
        ) {
          level++;
        }
      } else {
        const c = pickCellEdge(gx, gz, aimX, aimZ);
        gx = c.gx;
        gz = c.gz;
        edge = c.edge;
        level = 0;
        while (level <= MAX_STACK_LEVEL && this.hasSlotOccupied(`edge:${gx},${gz},${level},${edge}`, ignoreId)) {
          level++;
        }
      }
    } else if (kind === 'pillar') {
      if (hitTile && hitTile.kind === 'pillar') {
        gx = hitTile.gx;
        gz = hitTile.gz;
        level = hitTile.level + 1;
        while (level <= MAX_STACK_LEVEL && this.hasSlotOccupied(`pillar:${gx},${gz},${level}`, ignoreId)) {
          level++;
        }
      } else {
        gx = Math.round(aimX / S + 0.5);
        gz = Math.round(aimZ / S + 0.5);
        if (hitTile && (hitTile.kind === 'ceiling' || hitTile.kind === 'flat_roof' || hitTile.kind === 'treehouse_deck')) {
          level = hitTile.level + 1;
          autoHeightOffset = hitTile.heightOffset;
        } else if (hitTile && isGroundDeckKind(hitTile.kind)) {
          level = hitTile.level;
          autoHeightOffset = hitTile.heightOffset;
        } else if (hitTile && isWallKind(hitTile.kind) && hitPt) {
          level = hitPt.y > hitTile.y + H * 0.65 ? hitTile.level + 1 : hitTile.level;
          autoHeightOffset = hitTile.heightOffset;
        } else {
          level = 0;
        }
        while (
          level <= MAX_STACK_LEVEL &&
          this.hasSlotOccupied(getTileSlotKey(kind, gx, gz, level, null, 0, autoHeightOffset), ignoreId)
        ) {
          level++;
        }
      }
    } else if (isTopCoverKind(kind)) {
      if (hitTile && isWallKind(hitTile.kind) && hitPt) {
        const [cx, cz] = pickCellBesideWall(hitTile, hitPt.x, hitPt.z);
        gx = cx;
        gz = cz;
        level = hitTile.level;
        autoHeightOffset =
          hitTile.kind === 'half_wall' ? hitTile.heightOffset - H * 0.5 : hitTile.heightOffset;
      } else if (hitTile && hitTile.kind === 'pillar' && hitPt) {
        gx = hitPt.x >= hitTile.x ? hitTile.gx : hitTile.gx - 1;
        gz = hitPt.z >= hitTile.z ? hitTile.gz : hitTile.gz - 1;
        level = hitTile.level;
        autoHeightOffset = hitTile.heightOffset;
      } else if (hitTile && (isTopCoverKind(hitTile.kind) || isGroundDeckKind(hitTile.kind)) && hitPt) {
        const dx = hitPt.x - hitTile.x;
        const dz = hitPt.z - hitTile.z;
        const isHitDeck = isGroundDeckKind(hitTile.kind);
        const hasUpperSupport =
          !isHitDeck &&
          this.hasSupportingWallOrPillarOnCell(hitTile.gx, hitTile.gz, hitTile.level + 1, ignoreId);
        if (hasUpperSupport && Math.hypot(dx, dz) < 0.85) {
          gx = hitTile.gx;
          gz = hitTile.gz;
          level = hitTile.level + 1;
          autoHeightOffset = hitTile.heightOffset;
        } else {
          if (Math.abs(dx) >= Math.abs(dz)) {
            gx = hitTile.gx + (dx >= 0 ? 1 : -1);
            gz = hitTile.gz;
          } else {
            gx = hitTile.gx;
            gz = hitTile.gz + (dz >= 0 ? 1 : -1);
          }
          if (isHitDeck) {
            const targetDeckY = hitTile.kind === 'treehouse_deck' ? hitTile.y + H : hitTile.y;
            level = hitTile.kind === 'treehouse_deck' ? hitTile.level : Math.max(0, hitTile.level - 1);
            autoHeightOffset = targetDeckY - (hitTile.baseY + (level + 1) * H);
          } else {
            level = hitTile.level;
            autoHeightOffset = hitTile.heightOffset;
          }
        }
      } else {
        const cellEdges: HousingEdge[] = ['n', 's', 'e', 'w'];
        let foundHalfWall: PlacedHousingTile | null = null;
        let foundFullWall = false;
        for (const h of this.placedHouses) {
          if (h.id === ignoreId || !isWallKind(h.kind) || !h.edge) continue;
          for (const ed of cellEdges) {
            const c = canonicalizeEdge(gx, gz, ed);
            if (h.gx === c.gx && h.gz === c.gz && h.edge === c.edge) {
              if (h.kind === 'half_wall') foundHalfWall = h;
              else foundFullWall = true;
            }
          }
        }
        if (foundHalfWall && !foundFullWall) {
          level = foundHalfWall.level;
          autoHeightOffset = foundHalfWall.heightOffset - H * 0.5;
        } else {
          let chosenLevel = 0;
          for (let l = MAX_STACK_LEVEL; l >= 0; l--) {
            if (
              !this.hasSlotOccupied(`top:${gx},${gz},${l}`, ignoreId) &&
              (this.hasSupportingWallOrPillarOnCell(gx, gz, l, ignoreId) ||
                this.placedHouses.some(
                  (h) =>
                    h.id !== ignoreId &&
                    isTopCoverKind(h.kind) &&
                    h.level === l &&
                    Math.abs(h.gx - gx) + Math.abs(h.gz - gz) === 1,
                ))
            ) {
              chosenLevel = l;
              break;
            }
          }
          level = chosenLevel;
        }
      }
    } else if (isGroundDeckKind(kind)) {
      if (hitTile && isGroundDeckKind(hitTile.kind) && hitPt) {
        const dx = hitPt.x - hitTile.x;
        const dz = hitPt.z - hitTile.z;
        if (Math.abs(dx) >= Math.abs(dz)) {
          gx = hitTile.gx + (dx >= 0 ? 1 : -1);
          gz = hitTile.gz;
        } else {
          gx = hitTile.gx;
          gz = hitTile.gz + (dz >= 0 ? 1 : -1);
        }
        level = hitTile.kind === 'treehouse_deck' && kind !== 'treehouse_deck' ? hitTile.level + 1 : hitTile.level;
        autoHeightOffset = hitTile.heightOffset;
      } else if (hitTile && isWallKind(hitTile.kind) && hitPt) {
        const [cx, cz] = pickCellBesideWall(hitTile, hitPt.x, hitPt.z);
        gx = cx;
        gz = cz;
        if (hitTile.kind === 'half_wall') {
          level = hitTile.level;
          autoHeightOffset = hitTile.heightOffset + H * 0.5;
        } else {
          level = hitTile.level + 1;
          autoHeightOffset = hitTile.heightOffset;
        }
      } else if (hitTile && hitTile.kind === 'pillar' && hitPt) {
        gx = hitPt.x >= hitTile.x ? hitTile.gx : hitTile.gx - 1;
        gz = hitPt.z >= hitTile.z ? hitTile.gz : hitTile.gz - 1;
        level = hitTile.level + 1;
        autoHeightOffset = hitTile.heightOffset;
      } else if (hitTile && (hitTile.kind === 'ceiling' || hitTile.kind === 'flat_roof') && hitPt) {
        const dx = hitPt.x - hitTile.x;
        const dz = hitPt.z - hitTile.z;
        if (Math.abs(dx) >= Math.abs(dz)) {
          gx = hitTile.gx + (dx >= 0 ? 1 : -1);
          gz = hitTile.gz;
        } else {
          gx = hitTile.gx;
          gz = hitTile.gz + (dz >= 0 ? 1 : -1);
        }
        level = hitTile.level + 1;
        autoHeightOffset = hitTile.heightOffset;
      } else {
        level = 0;
      }
    } else if (isFurnitureKind(kind)) {
      if (hitTile && isGroundDeckKind(hitTile.kind)) {
        gx = hitTile.gx;
        gz = hitTile.gz;
        level = hitTile.kind === 'treehouse_deck' ? hitTile.level + 1 : hitTile.level;
        autoHeightOffset = hitTile.heightOffset;
      } else if (hitTile && (hitTile.kind === 'ceiling' || hitTile.kind === 'flat_roof')) {
        gx = hitTile.gx;
        gz = hitTile.gz;
        level = hitTile.level + 1;
        autoHeightOffset = hitTile.heightOffset;
      } else {
        level = 0;
      }
    } else {
      // kind === 'stairs'
      if (hitTile && hitTile.kind === 'stairs' && hitPt) {
        const dx = hitPt.x - hitTile.x;
        const dz = hitPt.z - hitTile.z;
        const localZ = dx * Math.sin(hitTile.rotationY) + dz * Math.cos(hitTile.rotationY);
        const [dgx, dgz] = getStairsAscentGridDelta(hitTile.rotationStep);
        effectiveRotStep = hitTile.rotationStep;
        if (localZ <= 0.18) {
          gx = hitTile.gx + dgx;
          gz = hitTile.gz + dgz;
          level = Math.min(MAX_STACK_LEVEL, hitTile.level + 1);
        } else if (hitTile.level > 0) {
          gx = hitTile.gx - dgx;
          gz = hitTile.gz - dgz;
          level = hitTile.level - 1;
        } else {
          gx = hitTile.gx + dgx;
          gz = hitTile.gz + dgz;
          level = Math.min(MAX_STACK_LEVEL, hitTile.level + 1);
        }
        autoHeightOffset = hitTile.heightOffset;
      } else if (hitTile && (hitTile.kind === 'ceiling' || hitTile.kind === 'flat_roof' || hitTile.kind === 'treehouse_deck')) {
        gx = hitTile.gx;
        gz = hitTile.gz;
        level = hitTile.level + 1;
        autoHeightOffset = hitTile.heightOffset;
      } else if (hitTile && isGroundDeckKind(hitTile.kind)) {
        gx = hitTile.gx;
        gz = hitTile.gz;
        level = hitTile.level;
        autoHeightOffset = hitTile.heightOffset;
      } else {
        level = 0;
      }
    }

    const isFurn = isFurnitureKind(kind);
    const useGridSnap = this.housingGridSnap && !isFurn;
    const { baseY: snappedBaseY, snapped } = this.findNeighborBaseY(gx, gz, ignoreId, kind === 'pillar');
    let baseY = snappedBaseY;
    if (hitTile && (isGroundDeckKind(hitTile.kind) || hitTile.kind === 'ceiling' || hitTile.kind === 'flat_roof' || hitTile.kind === 'half_wall')) {
      baseY = hitTile.baseY;
    } else if (!useGridSnap && !hitTile) {
      baseY = getTerrainHeight(aimX, aimZ);
    }

    const effectiveHeightOffset = autoHeightOffset + this.housingHeightOffset;
    const pose = getTileWorldPose(kind, gx, gz, level, edge, effectiveRotStep, baseY);
    const finalX = useGridSnap ? pose.x : aimX;
    const finalZ = useGridSnap ? pose.z : aimZ;
    const finalY = pose.y + effectiveHeightOffset;
    const finalRotY =
      this.housingFreeRotate || !useGridSnap
        ? THREE.MathUtils.degToRad(this.housingFreeYawDeg)
        : pose.rotationY;

    this.ghostGx = gx;
    this.ghostGz = gz;
    this.ghostLevel = level;
    this.ghostEdge = useGridSnap ? edge : null;
    this.ghostEffectiveRotStep = effectiveRotStep;
    this.ghostRotationY = finalRotY;
    this.ghostBaseY = baseY;
    this.ghostEffectiveHeightOffset = effectiveHeightOffset;
    this.ghostX = finalX;
    this.ghostY = finalY;
    this.ghostZ = finalZ;
    this.ghostSnapped = useGridSnap && (snapped || !!hitTile);

    const gridY =
      (isTopCoverKind(kind) || kind === 'ceiling_light'
        ? baseY + (level + 1) * H
        : baseY + level * H) + effectiveHeightOffset;
    const gridCellX = useGridSnap ? (kind === 'pillar' ? (gx - 0.5) * S : gx * S) : finalX;
    const gridCellZ = useGridSnap ? (kind === 'pillar' ? (gz - 0.5) * S : gz * S) : finalZ;
    this.ghostRig.group.position.set(gridCellX, gridY, gridCellZ);
    this.ghostRig.group.rotation.set(0, 0, 0);
    this.ghostRig.gridLines.visible = useGridSnap && !isFixtureKind(kind);

    this.ghostRig.tileContainer.position.set(
      finalX - gridCellX,
      finalY - gridY,
      finalZ - gridCellZ,
    );
    this.ghostRig.tileContainer.rotation.set(0, finalRotY, 0);

    const check = this.evaluateTilePlacement(
      kind,
      activeMaterial,
      gx,
      gz,
      level,
      useGridSnap ? edge : null,
      effectiveRotStep,
      baseY,
      ignoreId,
      !isMoving,
      { x: finalX, z: finalZ, gridSnapped: useGridSnap, heightOffset: effectiveHeightOffset },
    );
    this.ghostValid = check.valid;
    this.ghostInvalidReason = check.reason;
    this.housingLib.setGhostValidity(this.ghostRig, check.valid, this.ghostSnapped, this.elapsedTime);
  }

  public toggleHousingMode(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.housingMode !== 'off') {
      this.exitHousingMode();
    } else {
      this.cancelEmote(true);
      this.housingMode = 'placing';
      this.selectedHouseId = null;
      this.movingOriginalPose = null;
      this.rebuildGhostPreview(this.selectedBlueprint);
      this.updateSelectedHouseHighlight();
      this.showBanner(
        tx(
          '모듈 하우징: 벽 위에 벽을 조준하면 자동 증설됩니다 (기둥·문·색상 지원 · R 90° 회전 · ESC 종료)',
          'Modular Housing: Aim above walls to stack stories (R Rotate · ESC Exit)',
          'モジュール建築：壁の上に壁を狙うと自動増設されます（R回転 · ESC終了）',
        ),
      );
      this.emitHudSnapshot();
    }
  }

  public exitHousingMode(): void {
    if (this.housingMode === 'moving' && this.selectedHouseId && this.movingOriginalPose) {
      this.cancelMovingSelectedHouse();
    }
    this.placingFromInventory = null;
    this.housingMode = 'off';
    this.selectedHouseId = null;
    this.destroyGhostPreview();
    this.updateSelectedHouseHighlight();
    this.emitHudSnapshot();
  }

  public setHousingBlueprint(kind: HousingKind): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.housingMode === 'moving') {
      this.cancelMovingSelectedHouse();
    }
    this.placingFromInventory = null;
    this.selectedBlueprint = kind;
    const spec = HOUSING_CATALOG.find((c) => c.kind === kind);
    if (spec) {
      this.housingActiveStage = spec.stage;
    }
    this.selectedHouseId = null;
    this.housingMode = 'placing';
    this.rebuildGhostPreview(kind);
    this.updateSelectedHouseHighlight();
    this.sound.playEquipSwap();
    this.emitHudSnapshot();
  }

  public startInventoryHousingPlacement(kind: 'workbench' | 'cooking_counter'): boolean {
    if (this.gameMode !== 'creative' && (this.inventory[kind] ?? 0) <= 0) {
      this.sound.playUiError();
      this.showBanner(tx('인벤토리에 설치할 가구가 없습니다', 'No furniture item in inventory', 'インベントリに家具がありません'));
      return false;
    }
    this.sound.unlock();
    if (this.housingMode === 'moving') {
      this.cancelMovingSelectedHouse();
    }
    this.cancelEmote(true);
    this.phase = 'playing';
    this.selectedBlueprint = kind;
    this.housingActiveStage = 5;
    this.selectedHouseId = null;
    this.placingFromInventory = kind;
    this.housingMode = 'placing';
    this.rebuildGhostPreview(kind);
    this.updateSelectedHouseHighlight();
    this.sound.playEquipSwap();
    const spec = HOUSING_CATALOG.find((c) => c.kind === kind);
    this.showBanner(
      tx(
        `[${spec ? tr(spec.name) : kind}] 반투명 미리보기 배치 모드 · 클릭하여 설치 (R 회전 · ESC/우클릭 취소)`,
        `[${spec ? tr(spec.name) : kind}] Placement Preview · Click to Place (R Rotate · ESC/Right-Click Cancel)`,
        `[${spec ? tr(spec.name) : kind}] プレビュー配置モード · クリックで設置（R回転 · ESC/右クリック取消）`,
      ),
    );
    this.emitHudSnapshot();
    return true;
  }

  public setHousingMaterial(material: HousingMaterial): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.housingMode === 'edit' && this.selectedHouseId) {
      this.changeSelectedTileMaterial(material);
      return;
    }
    this.selectedMaterial = material;
    this.updateGhostTransformAndValidity();
    this.sound.playEquipSwap();
    this.emitHudSnapshot();
  }

  public setHousingColor(color: HousingColorId): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    this.selectedColor = color;
    if (this.housingMode === 'edit' && this.selectedHouseId) {
      this.changeSelectedTileColor(color);
      return;
    }
    this.sound.playEquipSwap();
    this.emitHudSnapshot();
  }

  public enterHousingEditMode(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.housingMode === 'moving') {
      this.cancelMovingSelectedHouse();
    }
    this.destroyGhostPreview();
    this.housingMode = 'edit';
    this.housingActiveStage = 6;
    this.updateSelectedHouseHighlight();
    this.showBanner(
      tx(
        '타일 편집 모드: 부품을 클릭해 복사(C)·회전·높이·자재 업그레이드·색상·이동·철거할 수 있습니다',
        'Edit Mode: Click any piece to Duplicate (C), Rotate, Adjust Height, Repaint, Move, or Remove',
        '編集モード：パーツをクリックして複製(C)・回転・高さ・資材・色・移動・撤去ができます',
      ),
    );
    this.emitHudSnapshot();
  }

  public setHousingStage(stage: HousingStageId): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.housingMode === 'moving') {
      this.cancelMovingSelectedHouse();
    }
    this.housingActiveStage = stage;
    if (stage === 6) {
      this.enterHousingEditMode();
      return;
    }
    if (stage === 1) {
      this.destroyGhostPreview();
      this.selectedHouseId = null;
      this.housingMode = 'placing';
      this.updateSelectedHouseHighlight();
      this.sound.playEquipSwap();
      this.emitHudSnapshot();
      return;
    }
    const stagePieces = HOUSING_CATALOG.filter((c) => c.stage === stage);
    const targetKind =
      stagePieces.find((c) => c.kind === this.selectedBlueprint)?.kind ??
      stagePieces[0]?.kind ??
      this.selectedBlueprint;
    this.setHousingBlueprint(targetKind);
  }

  public toggleGridSnap(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    this.housingGridSnap = !this.housingGridSnap;
    this.updateGhostTransformAndValidity();
    this.sound.playEquipSwap();
    this.showBanner(
      this.housingGridSnap
        ? tx('그리드 스냅 ON (3m 모듈 자동 연결)', 'Grid Snap ON (3m Modular Auto-Snap)', 'グリッドスナップ ON（3m自動連結）')
        : tx('그리드 스냅 OFF (자유 좌표 배치 모드)', 'Grid Snap OFF (Free Placement)', 'グリッドスナップ OFF（自由配置モード）'),
    );
    this.emitHudSnapshot();
  }

  public toggleFreeRotate(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    this.housingFreeRotate = !this.housingFreeRotate;
    if (!this.housingFreeRotate) {
      this.ghostRotationStep = ((Math.round(this.housingFreeYawDeg / 90) % 4) + 4) % 4;
      this.housingFreeYawDeg = this.ghostRotationStep * 90;
    }
    this.updateGhostTransformAndValidity();
    this.sound.playEquipSwap();
    this.showBanner(
      this.housingFreeRotate
        ? tx('자유 회전 ON (15° 정밀 회전)', 'Free Rotate ON (15° Precision)', '自由回転 ON（15°精密回転）')
        : tx('90° 단위 회전 모드', '90° Snap Rotation Mode', '90°単位回転モード'),
    );
    this.emitHudSnapshot();
  }

  public adjustHousingHeight(delta: number): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.housingMode === 'edit' && this.selectedHouseId) {
      const idx = this.placedHouses.findIndex((item) => item.id === this.selectedHouseId);
      if (idx !== -1) {
        const h = this.placedHouses[idx];
        const nextOffset = THREE.MathUtils.clamp(
          Math.round((h.heightOffset + delta) * 100) / 100,
          -1.5,
          3.0,
        );
        const rebuilt = this.replacePlacedTileVisual(
          idx,
          h.kind,
          h.material,
          h.color,
          h.gx,
          h.gz,
          h.level,
          h.edge,
          h.rotationStep,
          h.baseY,
          h.isDoorOpen,
          {},
          {
            customRotationY: h.rotationY,
            gridSnapped: h.gridSnapped,
            freeX: h.x,
            freeZ: h.z,
            heightOffset: nextOffset,
          },
        );
        this.housingHeightOffset = nextOffset;
        this.refreshAllSeamlessHousingNeighbors();
        this.updateSelectedHouseHighlight();
        this.sound.playEquipSwap();
        this.spawnFeedback(
          tx(
            `높이 ${nextOffset >= 0 ? '+' : ''}${nextOffset.toFixed(2)}m`,
            `Height ${nextOffset >= 0 ? '+' : ''}${nextOffset.toFixed(2)}m`,
            `高さ ${nextOffset >= 0 ? '+' : ''}${nextOffset.toFixed(2)}m`,
          ),
          '#67e8f9',
          rebuilt.x,
          rebuilt.y + 1.4,
          rebuilt.z,
        );
        this.saveGame(true);
        this.emitHudSnapshot();
        return;
      }
    }
    this.housingHeightOffset = THREE.MathUtils.clamp(
      Math.round((this.housingHeightOffset + delta) * 100) / 100,
      -1.5,
      3.0,
    );
    this.updateGhostTransformAndValidity();
    this.sound.playEquipSwap();
    this.emitHudSnapshot();
  }

  public resetHousingHeight(): void {
    if (this.phase !== 'playing') return;
    this.housingHeightOffset = 0;
    if (this.housingMode === 'edit' && this.selectedHouseId) {
      const idx = this.placedHouses.findIndex((item) => item.id === this.selectedHouseId);
      if (idx !== -1) {
        const h = this.placedHouses[idx];
        this.replacePlacedTileVisual(
          idx,
          h.kind,
          h.material,
          h.color,
          h.gx,
          h.gz,
          h.level,
          h.edge,
          h.rotationStep,
          h.baseY,
          h.isDoorOpen,
          {},
          {
            customRotationY: h.rotationY,
            gridSnapped: h.gridSnapped,
            freeX: h.x,
            freeZ: h.z,
            heightOffset: 0,
          },
        );
        this.refreshAllSeamlessHousingNeighbors();
        this.updateSelectedHouseHighlight();
        this.saveGame(true);
      }
    }
    this.updateGhostTransformAndValidity();
    this.emitHudSnapshot();
  }

  public duplicateSelectedHouse(): boolean {
    if (this.phase !== 'playing' || !this.selectedHouseId) return false;
    const h = this.placedHouses.find((item) => item.id === this.selectedHouseId);
    if (!h) return false;
    this.sound.unlock();
    this.selectedBlueprint = h.kind;
    this.selectedMaterial = h.material;
    this.selectedColor = h.color;
    this.housingGridSnap = h.gridSnapped;
    this.housingHeightOffset = h.heightOffset;
    this.ghostRotationStep = h.rotationStep;
    this.housingFreeYawDeg = ((Math.round(THREE.MathUtils.radToDeg(h.rotationY)) % 360) + 360) % 360;
    const spec = HOUSING_CATALOG.find((c) => c.kind === h.kind);
    if (spec) this.housingActiveStage = spec.stage;
    this.selectedHouseId = null;
    this.housingMode = 'placing';
    this.rebuildGhostPreview(h.kind);
    this.updateSelectedHouseHighlight();
    this.sound.playCollectChime();
    this.showBanner(
      tx(
        `[${tr(h.label)}] 부품 복사 완료 · 원하는 위치에 클릭하여 설치하세요`,
        `[${tr(h.label)}] Copied · Click anywhere valid to place`,
        `[${tr(h.label)}] パーツ複製完了 · 配置したい位置をクリックしてください`,
      ),
    );
    this.emitHudSnapshot();
    return true;
  }

  public rotateHousingPreview(deltaSteps = 1): void {
    if (this.housingMode === 'placing' || this.housingMode === 'moving') {
      if (this.housingFreeRotate || !this.housingGridSnap || isFurnitureKind(this.getActiveGhostKind())) {
        const stepDeg = this.housingFreeRotate ? 15 : 90;
        this.housingFreeYawDeg = (((this.housingFreeYawDeg + deltaSteps * stepDeg) % 360) + 360) % 360;
        this.ghostRotationStep = ((Math.round(this.housingFreeYawDeg / 90) % 4) + 4) % 4;
      } else {
        this.ghostRotationStep = (((this.ghostRotationStep + deltaSteps) % 4) + 4) % 4;
        this.housingFreeYawDeg = this.ghostRotationStep * 90;
      }
      this.updateGhostTransformAndValidity();
      this.sound.playEquipSwap();
      this.emitHudSnapshot();
    } else if (this.selectedHouseId) {
      this.rotateSelectedHouse(deltaSteps);
    }
  }

  private localDirToWorldGrid(lx: number, lz: number, rotationY: number): { dx: number; dz: number } {
    const c = Math.cos(rotationY);
    const s = Math.sin(rotationY);
    return {
      dx: Math.round(lx * c + lz * s),
      dz: Math.round(-lx * s + lz * c),
    };
  }

  private computeTileNeighborMask(tile: PlacedHousingTile): TileNeighborMask {
    const mask: TileNeighborMask = {};
    if (!tile.group.visible) return mask;

    const sameStyle = (other: PlacedHousingTile) =>
      other.id !== tile.id &&
      other.group.visible &&
      other.material === tile.material &&
      other.color === tile.color &&
      Math.abs(other.baseY - tile.baseY) < 0.08;

    if (isWalkableTopKind(tile.kind)) {
      const nDir = this.localDirToWorldGrid(0, -1, tile.rotationY);
      const sDir = this.localDirToWorldGrid(0, 1, tile.rotationY);
      const wDir = this.localDirToWorldGrid(-1, 0, tile.rotationY);
      const eDir = this.localDirToWorldGrid(1, 0, tile.rotationY);
      for (const o of this.placedHouses) {
        if (!sameStyle(o) || !isWalkableTopKind(o.kind)) continue;
        // Seamless connection across floors, ceilings, and flat roofs at matching elevation (including half-wall decks!)
        if (Math.abs(o.y - tile.y) > 0.24) continue;
        const dx = o.gx - tile.gx;
        const dz = o.gz - tile.gz;
        if (dx === nDir.dx && dz === nDir.dz) mask.n = true;
        else if (dx === sDir.dx && dz === sDir.dz) mask.s = true;
        else if (dx === wDir.dx && dz === wDir.dz) mask.w = true;
        else if (dx === eDir.dx && dz === eDir.dz) mask.e = true;
      }
    } else if (isWallKind(tile.kind) && tile.edge) {
      const leftDir = this.localDirToWorldGrid(-1, 0, tile.rotationY);
      const rightDir = this.localDirToWorldGrid(1, 0, tile.rotationY);
      const wallMergeGroup = (k: HousingKind) =>
        k === 'fence' || k === 'fence_gate' ? 'fence' : k === 'half_wall' ? 'half_wall' : 'full';
      const myGroup = wallMergeGroup(tile.kind);
      for (const o of this.placedHouses) {
        if (!sameStyle(o) || !isWallKind(o.kind) || o.edge !== tile.edge) continue;
        if (wallMergeGroup(o.kind) !== myGroup) continue;
        const dx = o.gx - tile.gx;
        const dz = o.gz - tile.gz;
        if (Math.abs(o.y - tile.y) < 0.24) {
          if (dx === leftDir.dx && dz === leftDir.dz) mask.left = true;
          else if (dx === rightDir.dx && dz === rightDir.dz) mask.right = true;
        } else if (myGroup === 'full' && dx === 0 && dz === 0) {
          if (o.level === tile.level + 1) mask.up = true;
          else if (o.level === tile.level - 1) mask.down = true;
        }
      }
    } else if (tile.kind === 'roof') {
      const leftDir = this.localDirToWorldGrid(-1, 0, tile.rotationY);
      const rightDir = this.localDirToWorldGrid(1, 0, tile.rotationY);
      for (const o of this.placedHouses) {
        if (
          !sameStyle(o) ||
          o.kind !== 'roof' ||
          o.level !== tile.level ||
          o.rotationStep !== tile.rotationStep
        ) {
          continue;
        }
        const dx = o.gx - tile.gx;
        const dz = o.gz - tile.gz;
        if (dx === leftDir.dx && dz === leftDir.dz) mask.left = true;
        else if (dx === rightDir.dx && dz === rightDir.dz) mask.right = true;
      }
    }

    return mask;
  }

  private refreshAllSeamlessHousingNeighbors(): void {
    let anyRebuilt = false;
    for (let i = 0; i < this.placedHouses.length; i++) {
      const h = this.placedHouses[i];
      if (!h.group.visible) continue;
      const mask = this.computeTileNeighborMask(h);
      const sig = neighborMaskToSig(mask);
      if (sig !== h.neighborSig) {
        this.replacePlacedTileVisual(
          i,
          h.kind,
          h.material,
          h.color,
          h.gx,
          h.gz,
          h.level,
          h.edge,
          h.rotationStep,
          h.baseY,
          h.isDoorOpen,
          mask,
        );
        anyRebuilt = true;
      }
    }
    if (anyRebuilt) {
      this.updateSelectedHouseHighlight();
    }
    this.recomputeCompletedHouses();
  }

  private replacePlacedTileVisual(
    idx: number,
    newKind: HousingKind,
    newMaterial: HousingMaterial,
    newColor: HousingColorId,
    gx: number,
    gz: number,
    level: number,
    edge: HousingEdge | null,
    rotationStep: number,
    baseY: number,
    isDoorOpen?: boolean,
    neighbors: TileNeighborMask = {},
    options?: {
      customRotationY?: number;
      gridSnapped?: boolean;
      freeX?: number;
      freeZ?: number;
      heightOffset?: number;
      durability?: number;
      ownerId?: string;
      farmSeed?: SeedId | null;
      farmProgress?: number;
      farmWatered?: boolean;
    },
  ): PlacedHousingTile {
    const oldTile = this.placedHouses[idx];
    this.scene.remove(oldTile.group);
    const nextMaxDur = getHousingPieceMaxDurability(newKind, newMaterial);
    let nextDur: number;
    if (typeof options?.durability === 'number') {
      nextDur = Math.max(0, Math.min(nextMaxDur, Math.round(options.durability)));
    } else if (newMaterial !== oldTile.material) {
      // Upgrading or changing material restores full durability of the new material
      nextDur = nextMaxDur;
    } else {
      const ratio = oldTile.maxDurability > 0 ? oldTile.durability / oldTile.maxDurability : 1;
      nextDur = Math.max(1, Math.min(nextMaxDur, Math.round(ratio * nextMaxDur)));
    }
    const mergedOptions = {
      customRotationY: options?.customRotationY ?? (oldTile.gridSnapped && !isFurnitureKind(oldTile.kind) ? undefined : oldTile.rotationY),
      gridSnapped: options?.gridSnapped ?? oldTile.gridSnapped,
      freeX: options?.freeX ?? oldTile.x,
      freeZ: options?.freeZ ?? oldTile.z,
      heightOffset: options?.heightOffset ?? oldTile.heightOffset,
      durability: nextDur,
      ownerId: options?.ownerId ?? oldTile.ownerId,
      farmSeed: options?.farmSeed !== undefined ? options.farmSeed : oldTile.farmSeed,
      farmProgress: options?.farmProgress !== undefined ? options.farmProgress : oldTile.farmProgress,
      farmWatered: options?.farmWatered !== undefined ? options.farmWatered : oldTile.farmWatered,
    };
    const rebuilt = this.housingLib.createPlacedTile(
      oldTile.id,
      newKind,
      newMaterial,
      newColor,
      gx,
      gz,
      level,
      edge,
      rotationStep,
      baseY,
      isDoorOpen ?? oldTile.isDoorOpen,
      neighbors,
      mergedOptions,
    );
    rebuilt.damageFlashTimer = oldTile.damageFlashTimer;
    this.placedHouses[idx] = rebuilt;
    this.syncSingleTileLighting(rebuilt);
    this.scene.add(rebuilt.group);
    return rebuilt;
  }

  private getHousingLampPower(): number {
    const nf = this.environment ? this.environment.nightFactor : 0;
    // Automatically OFF in bright daytime (nightFactor <= 0.16), smoothly ignites at dusk/sunset -> full warm glow at night!
    return THREE.MathUtils.smoothstep(nf, 0.16, 0.54);
  }

  private updateHousingTileLighting(h: PlacedHousingTile, lampPower: number, time: number): void {
    const isLit = lampPower > 0.01;
    const seed = h.x * 1.37 + h.z * 2.13 + h.level * 0.91;

    if (h.porchLight) {
      h.porchLight.visible = isLit;
      h.porchLight.intensity = isLit
        ? 2.65 * lampPower * (0.94 + Math.sin(time * 7.5 + seed) * 0.06)
        : 0;
    }

    for (const wm of h.windowMats) {
      wm.emissiveIntensity = isLit ? 1.65 * lampPower : 0.0;
    }

    if (h.kind === 'wall_torch' || h.kind === 'fireplace' || h.kind === 'campfire_pit') {
      const flick =
        0.88 +
        Math.sin(time * 13.5 + seed) * 0.075 +
        Math.cos(time * 22.8 + seed * 1.7) * 0.045;
      const baseIntensity = h.kind === 'wall_torch' ? 3.55 : 4.25;

      if (h.fixtureLight) {
        h.fixtureLight.visible = isLit;
        h.fixtureLight.intensity = isLit ? baseIntensity * lampPower * flick : 0;
      }
      if (h.fixtureFlameGroup) {
        h.fixtureFlameGroup.visible = isLit;
        if (isLit) {
          const sx = 0.92 + Math.sin(time * 18.2 + seed) * 0.1;
          const sy = (0.86 + Math.sin(time * 15.6 + seed * 1.4) * 0.18) * (0.45 + 0.55 * lampPower);
          const sz = 0.92 + Math.cos(time * 17.1 + seed) * 0.1;
          h.fixtureFlameGroup.scale.set(sx, sy, sz);
          h.fixtureFlameGroup.rotation.z = Math.sin(time * 9.8 + seed) * 0.085;
        }
      }
      if (h.fixtureHaloMesh) {
        h.fixtureHaloMesh.visible = isLit;
        if (isLit) {
          const hMat = h.fixtureHaloMesh.material as THREE.MeshBasicMaterial;
          hMat.opacity = 0.24 * lampPower * flick;
          h.fixtureHaloMesh.scale.setScalar(0.88 + 0.16 * flick);
        }
      }
      for (const gm of h.fixtureGlowMats) {
        gm.emissiveIntensity = isLit ? 1.85 * lampPower * flick : 0.0;
      }
    } else if (h.kind === 'ceiling_light' || h.kind === 'garden_lantern') {
      const shimmer = 0.97 + Math.sin(time * 3.8 + seed) * 0.03;
      const baseIntensity = h.kind === 'ceiling_light' ? 4.45 : 3.35;
      if (h.fixtureLight) {
        h.fixtureLight.visible = isLit;
        h.fixtureLight.intensity = isLit ? baseIntensity * lampPower * shimmer : 0;
      }
      if (h.fixtureHaloMesh) {
        h.fixtureHaloMesh.visible = isLit;
        if (isLit) {
          const hMat = h.fixtureHaloMesh.material as THREE.MeshBasicMaterial;
          hMat.opacity = 0.19 * lampPower * shimmer;
        }
      }
      for (const gm of h.fixtureGlowMats) {
        gm.emissiveIntensity = isLit ? 2.25 * lampPower * shimmer : 0.0;
      }
    }
  }

  private syncSingleTileLighting(h: PlacedHousingTile): void {
    this.updateHousingTileLighting(h, this.getHousingLampPower(), this.elapsedTime);
  }

  public confirmHousingPlacement(): boolean {
    if (this.phase !== 'playing') return false;
    if (this.housingMode !== 'placing' && this.housingMode !== 'moving') return false;

    this.updateGhostTransformAndValidity();
    if (!this.ghostValid) {
      this.sound.playUiError();
      this.spawnFeedback(
        this.ghostInvalidReason || tx('설치할 수 없는 위치입니다', 'Cannot place here', 'ここには設置できません'),
        '#f87171',
        this.ghostX,
        this.ghostY + 1.8,
        this.ghostZ,
      );
      return false;
    }

    if (this.housingMode === 'moving' && this.selectedHouseId) {
      const idx = this.placedHouses.findIndex((h) => h.id === this.selectedHouseId);
      if (idx === -1) return false;
      const old = this.placedHouses[idx];
      const useGridSnap = this.housingGridSnap && !isFurnitureKind(old.kind);
      const moved = this.replacePlacedTileVisual(
        idx,
        old.kind,
        old.material,
        old.color,
        this.ghostGx,
        this.ghostGz,
        this.ghostLevel,
        this.ghostEdge,
        this.ghostEffectiveRotStep,
        this.ghostBaseY,
        old.isDoorOpen,
        {},
        {
          customRotationY: this.housingFreeRotate || !useGridSnap ? this.ghostRotationY : undefined,
          gridSnapped: useGridSnap,
          freeX: this.ghostX,
          freeZ: this.ghostZ,
          heightOffset: this.ghostEffectiveHeightOffset,
        },
      );
      this.suppressOverlappingDepletedResources(moved.x, moved.z, 2.4);
      this.syncSingleTileLighting(moved);
      this.refreshAllSeamlessHousingNeighbors();

      this.movingOriginalPose = null;
      this.destroyGhostPreview();
      this.housingMode = 'edit';
      this.updateSelectedHouseHighlight();

      this.sound.playPlantOrPlace();
      this.particles.spawnBurst(moved.x, moved.y + 0.8, moved.z, 0x62e5ff, 18, 4.0);
      this.spawnFeedback(
        tx(`${tr(moved.label)} 이동 완료!`, `${tr(moved.label)} Moved!`, `${tr(moved.label)} 移動完了！`),
        '#67e8f9',
        moved.x,
        moved.y + 2.2,
        moved.z,
      );
      this.broadcastHousingTile(moved);
      this.saveGame(true);
      this.emitHudSnapshot();
      return true;
    }

    const spec = HOUSING_CATALOG.find((c) => c.kind === this.selectedBlueprint);
    if (!spec) return false;
    const invFurnitureKey = this.placingFromInventory;
    const placingOwnedItem =
      invFurnitureKey !== null && invFurnitureKey === spec.kind;
    const cost = getHousingPieceCost(spec.kind, this.selectedMaterial);

    if (placingOwnedItem && invFurnitureKey) {
      if (this.gameMode !== 'creative' && (this.inventory[invFurnitureKey] ?? 0) <= 0) {
        this.sound.playUiError();
        this.spawnFeedback(
          tx('보유한 가구가 없습니다', 'No furniture item in inventory', '家具を所持していません'),
          '#f87171',
          this.ghostX,
          this.ghostY + 1.8,
          this.ghostZ,
        );
        return false;
      }
      if (this.gameMode !== 'creative') {
        this.inventory[invFurnitureKey] = Math.max(0, (this.inventory[invFurnitureKey] ?? 0) - 1);
      }
    } else {
      if (!this.hasMaterials(cost)) {
        this.sound.playUiError();
        this.spawnFeedback(
          tx('건축 자재가 부족합니다', 'Not enough building materials', '建築資材が不足しています'),
          '#f87171',
          this.ghostX,
          this.ghostY + 1.8,
          this.ghostZ,
        );
        return false;
      }
      this.deductMaterials(cost);
    }

    const id = this.mpPlayerId
      ? `tile_${this.mpPlayerId.slice(0, 6)}_${Date.now().toString(36)}_${this.housingCounter++}`
      : `tile_${this.housingCounter++}`;
    const useGridSnap = this.housingGridSnap && !isFurnitureKind(spec.kind);
    const built = this.housingLib.createPlacedTile(
      id,
      spec.kind,
      this.selectedMaterial,
      this.selectedColor,
      this.ghostGx,
      this.ghostGz,
      this.ghostLevel,
      this.ghostEdge,
      this.ghostEffectiveRotStep,
      this.ghostBaseY,
      false,
      {},
      {
        customRotationY: this.housingFreeRotate || !useGridSnap ? this.ghostRotationY : undefined,
        gridSnapped: useGridSnap,
        freeX: this.ghostX,
        freeZ: this.ghostZ,
        heightOffset: this.ghostEffectiveHeightOffset,
        ownerId: this.mpPlayerId || undefined,
      },
    );
    // Permanently suppress natural resource respawn beneath built structures
    this.suppressOverlappingDepletedResources(built.x, built.z, 2.4);
    this.syncSingleTileLighting(built);
    const prevRooms = this.completedHouseCells.size;
    this.placedHouses.push(built);
    this.scene.add(built.group);
    this.refreshAllSeamlessHousingNeighbors();
    this.broadcastHousingTile(built);

    if (this.completedHouseCells.size > prevRooms && prevRooms === 0) {
      this.sound.playQuestComplete();
      this.showBanner(
        tx(
          '집 완성! 내부가 몬스터 침입 차단 안전 구역으로 활성화되었습니다 (외벽은 몬스터 공격 시 내구도 소모)',
          'House Complete! Interior is now a safe zone against monsters (outer walls absorb siege hits)',
          '家完成！内部がモンスター侵入防止の安全区域になりました（外壁は攻撃で耐久消費）',
        ),
      );
    }

    const matSpec = HOUSING_MATERIALS.find((m) => m.id === this.selectedMaterial);
    this.sound.playForgeAnvil();
    this.particles.spawnBurst(
      built.x,
      built.y + (built.kind === 'ceiling_light' ? -0.45 : isWallMountedKind(built.kind) ? 1.7 : 0.9),
      built.z,
      isFixtureKind(built.kind) ? 0xffc861 : 0x38f2c8,
      20,
      4.4,
    );
    const stackLabel =
      !isFixtureKind(built.kind) && built.level > 0
        ? tx(` (${built.level + 1}단 증설)`, ` (Floor ${built.level + 1})`, `（${built.level + 1}段増設）`)
        : '';
    const fixtureHint =
      built.kind === 'wall_torch' || built.kind === 'ceiling_light'
        ? this.environment && this.environment.nightFactor > 0.18
          ? tx(' · 야간 자동 점등!', ' · Auto-lit at night!', ' · 夜間自動点灯！')
          : tx(' · 밤이 되면 자동 점등', ' · Auto-lights at dusk', ' · 夜になると自動点灯')
        : '';
    this.spawnFeedback(
      `${isFixtureKind(built.kind) ? '' : matSpec ? `${tr(matSpec.shortLabel)} ` : ''}${tr(spec.name)} ${tx('설치', 'Placed', '設置')}${stackLabel}${fixtureHint}`,
      isFixtureKind(built.kind) ? '#fde68a' : '#86efac',
      built.x,
      built.y + (built.kind === 'ceiling_light' ? -0.2 : 2.2),
      built.z,
    );
    this.playerStats.housingPlaced += 1;
    this.gainExp(12);
    this.gainProficiencyExp('craft', 16);
    this.recordDailyProgress('daily_build_or_plant', 1);
    if (this.mpConnected && this.remotePlayers.size > 0) {
      this.recordDailyProgress('daily_coop_challenge', 1);
    }
    this.saveGame(true);

    if (placingOwnedItem) {
      this.placingFromInventory = null;
      this.exitHousingMode();
      return true;
    }

    this.updateGhostTransformAndValidity();
    this.emitHudSnapshot();
    return true;
  }

  public selectHouse(houseId: string | null): void {
    if (this.housingMode === 'moving') {
      this.cancelMovingSelectedHouse();
    }
    this.destroyGhostPreview();
    this.selectedHouseId = houseId;
    if (houseId) {
      this.housingMode = 'edit';
      const h = this.placedHouses.find((item) => item.id === houseId);
      if (h) {
        this.selectedMaterial = h.material;
        this.selectedColor = h.color;
        this.sound.playEquipSwap();
      }
    }
    this.updateSelectedHouseHighlight();
    this.emitHudSnapshot();
  }

  public startMovingSelectedHouse(): void {
    if (!this.selectedHouseId) return;
    const h = this.placedHouses.find((item) => item.id === this.selectedHouseId);
    if (!h) return;
    this.sound.unlock();
    this.movingOriginalPose = {
      gx: h.gx,
      gz: h.gz,
      level: h.level,
      edge: h.edge,
      rotationStep: h.rotationStep,
      rotationY: h.rotationY,
      gridSnapped: h.gridSnapped,
      heightOffset: h.heightOffset,
      x: h.x,
      z: h.z,
      baseY: h.baseY,
    };
    this.ghostGx = h.gx;
    this.ghostGz = h.gz;
    this.ghostLevel = h.level;
    this.ghostEdge = h.edge;
    this.ghostRotationStep = h.rotationStep;
    this.housingFreeYawDeg = ((Math.round(THREE.MathUtils.radToDeg(h.rotationY)) % 360) + 360) % 360;
    this.housingGridSnap = h.gridSnapped;
    this.housingHeightOffset = h.heightOffset;
    this.ghostBaseY = h.baseY;
    h.group.visible = false;
    this.housingMode = 'moving';
    this.rebuildGhostPreview(h.kind);
    this.updateSelectedHouseHighlight();
    this.showBanner(
      tx(
        `[${tr(h.label)}] 이동 모드: 반투명 미리보기로 새 위치를 지정해 클릭하세요`,
        `[${tr(h.label)}] Moving: Click a new location to relocate`,
        `[${tr(h.label)}] 移動モード：新しい位置を指定してクリックしてください`,
      ),
    );
    this.emitHudSnapshot();
  }

  public cancelMovingSelectedHouse(): void {
    if (this.housingMode !== 'moving' || !this.selectedHouseId || !this.movingOriginalPose) return;
    const idx = this.placedHouses.findIndex((item) => item.id === this.selectedHouseId);
    if (idx !== -1) {
      const h = this.placedHouses[idx];
      h.group.visible = true;
    }
    this.movingOriginalPose = null;
    this.destroyGhostPreview();
    this.housingMode = 'edit';
    this.updateSelectedHouseHighlight();
    this.emitHudSnapshot();
  }

  public rotateSelectedHouse(deltaSteps = 1): void {
    if (!this.selectedHouseId) return;
    const idx = this.placedHouses.findIndex((item) => item.id === this.selectedHouseId);
    if (idx === -1) return;
    const h = this.placedHouses[idx];
    const useFree = this.housingFreeRotate || !h.gridSnapped || isFurnitureKind(h.kind);
    const stepDeg = this.housingFreeRotate ? 15 : 90;
    const nextStep =
      isWallMountedKind(h.kind)
        ? (((h.rotationStep + deltaSteps) % 2) + 2) % 2
        : (((h.rotationStep + deltaSteps) % 4) + 4) % 4;
    const nextRotY = useFree
      ? h.rotationY + THREE.MathUtils.degToRad(deltaSteps * stepDeg)
      : undefined;
    if (isWallMountedKind(h.kind) && h.gridSnapped) {
      const targetSlot = getTileSlotKey(h.kind, h.gx, h.gz, h.level, h.edge, nextStep);
      if (this.hasSlotOccupied(targetSlot, h.id)) {
        this.sound.playUiError();
        this.spawnFeedback(
          tx('반대쪽 벽면에 이미 장식이 있습니다', 'Fixture already exists on the opposite side', '反対側の壁面に既に装飾があります'),
          '#f87171',
          h.x,
          h.y + 1.8,
          h.z,
        );
        return;
      }
    }
    const rebuilt = this.replacePlacedTileVisual(
      idx,
      h.kind,
      h.material,
      h.color,
      h.gx,
      h.gz,
      h.level,
      h.edge,
      nextStep,
      h.baseY,
      h.isDoorOpen,
      {},
      {
        customRotationY: nextRotY,
        gridSnapped: h.gridSnapped,
        freeX: h.x,
        freeZ: h.z,
        heightOffset: h.heightOffset,
      },
    );
    this.refreshAllSeamlessHousingNeighbors();
    this.updateSelectedHouseHighlight();
    this.sound.playEquipSwap();
    this.particles.spawnBurst(rebuilt.x, rebuilt.y + 1.0, rebuilt.z, 0x62e5ff, 10, 3.0);
    this.broadcastHousingTile(rebuilt);
    this.saveGame(true);
    this.emitHudSnapshot();
  }

  public changeSelectedTileMaterial(newMaterial: HousingMaterial): boolean {
    if (!this.selectedHouseId) return false;
    const idx = this.placedHouses.findIndex((item) => item.id === this.selectedHouseId);
    if (idx === -1) return false;
    const h = this.placedHouses[idx];
    if (h.material === newMaterial) return true;

    const oldCost = getHousingPieceCost(h.kind, h.material);
    const newCost = getHousingPieceCost(h.kind, newMaterial);

    const needWood = Math.max(0, (newCost.wood ?? 0) - (oldCost.wood ?? 0));
    const needStone = Math.max(0, (newCost.stone ?? 0) - (oldCost.stone ?? 0));
    const needIron = Math.max(0, (newCost.iron ?? 0) - (oldCost.iron ?? 0));

    if (
      this.inventory.wood < needWood ||
      this.inventory.stone < needStone ||
      this.inventory.iron < needIron
    ) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('자재 변경에 필요한 재료가 부족합니다', 'Not enough materials to upgrade', '資材変更に必要な素材が不足しています'),
        '#f87171',
        h.x,
        h.y + 2.0,
        h.z,
      );
      return false;
    }

    this.inventory.wood += (oldCost.wood ?? 0) - (newCost.wood ?? 0);
    this.inventory.stone += (oldCost.stone ?? 0) - (newCost.stone ?? 0);
    this.inventory.iron += (oldCost.iron ?? 0) - (newCost.iron ?? 0);

    const rebuilt = this.replacePlacedTileVisual(
      idx,
      h.kind,
      newMaterial,
      h.color,
      h.gx,
      h.gz,
      h.level,
      h.edge,
      h.rotationStep,
      h.baseY,
      h.isDoorOpen,
    );
    this.selectedMaterial = newMaterial;
    this.refreshAllSeamlessHousingNeighbors();
    this.updateSelectedHouseHighlight();
    const matSpec = HOUSING_MATERIALS.find((m) => m.id === newMaterial);
    const matLabel = matSpec ? tr(matSpec.label) : newMaterial;
    this.sound.playForgeAnvil();
    this.particles.spawnBurst(rebuilt.x, rebuilt.y + 1.2, rebuilt.z, 0xfde047, 18, 4.0);
    this.spawnFeedback(
      tx(`${matLabel} 자재로 변경 완료!`, `Upgraded to ${matLabel}!`, `${matLabel} 資材に変更完了！`),
      '#fde68a',
      rebuilt.x,
      rebuilt.y + 2.2,
      rebuilt.z,
    );
    this.broadcastHousingTile(rebuilt);
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public changeSelectedTileColor(newColor: HousingColorId): boolean {
    if (!this.selectedHouseId) return false;
    const idx = this.placedHouses.findIndex((item) => item.id === this.selectedHouseId);
    if (idx === -1) return false;
    const h = this.placedHouses[idx];
    if (h.color === newColor) return true;

    const rebuilt = this.replacePlacedTileVisual(
      idx,
      h.kind,
      h.material,
      newColor,
      h.gx,
      h.gz,
      h.level,
      h.edge,
      h.rotationStep,
      h.baseY,
      h.isDoorOpen,
    );
    this.selectedColor = newColor;
    this.refreshAllSeamlessHousingNeighbors();
    this.updateSelectedHouseHighlight();
    const colorSpec = HOUSING_COLORS.find((c) => c.id === newColor);
    const colorLabel = colorSpec ? tr(colorSpec.label) : newColor;
    this.sound.playPlantOrPlace();
    this.particles.spawnBurst(
      rebuilt.x,
      rebuilt.y + 1.2,
      rebuilt.z,
      colorSpec && newColor !== 'natural' ? colorSpec.tintHex : 0xfde68a,
      16,
      3.8,
    );
    this.spawnFeedback(
      tx(`${colorLabel} 색상 도색 완료!`, `Painted ${colorLabel}!`, `${colorLabel} に塗装完了！`),
      '#fde68a',
      rebuilt.x,
      rebuilt.y + 2.2,
      rebuilt.z,
    );
    this.broadcastHousingTile(rebuilt);
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public paintConnectedStructure(newColor: HousingColorId): number {
    if (!this.selectedHouseId) return 0;
    const startIdx = this.placedHouses.findIndex((item) => item.id === this.selectedHouseId);
    if (startIdx === -1) return 0;

    const visited = new Set<number>([startIdx]);
    const queue: number[] = [startIdx];
    while (queue.length > 0) {
      const curIdx = queue.shift()!;
      const cur = this.placedHouses[curIdx];
      for (let i = 0; i < this.placedHouses.length; i++) {
        if (visited.has(i)) continue;
        const other = this.placedHouses[i];
        const hd = Math.hypot(cur.x - other.x, cur.z - other.z);
        const vd = Math.abs(cur.y - other.y);
        if (hd <= HOUSING_TILE_SIZE * 1.15 && vd <= HOUSING_WALL_HEIGHT + 0.5) {
          visited.add(i);
          queue.push(i);
        }
      }
    }

    let changed = 0;
    for (const idx of visited) {
      const h = this.placedHouses[idx];
      if (h.color !== newColor) {
        const rebuilt = this.replacePlacedTileVisual(
          idx,
          h.kind,
          h.material,
          newColor,
          h.gx,
          h.gz,
          h.level,
          h.edge,
          h.rotationStep,
          h.baseY,
          h.isDoorOpen,
        );
        this.broadcastHousingTile(rebuilt);
        changed++;
      }
    }

    this.selectedColor = newColor;
    this.refreshAllSeamlessHousingNeighbors();
    this.updateSelectedHouseHighlight();
    const colorSpec = HOUSING_COLORS.find((c) => c.id === newColor);
    const colorLabel = colorSpec ? tr(colorSpec.label) : newColor;
    const center = this.placedHouses[startIdx];
    this.sound.playCollectChime();
    this.particles.spawnBurst(
      center.x,
      center.y + 1.5,
      center.z,
      colorSpec && newColor !== 'natural' ? colorSpec.tintHex : 0x38f2c8,
      26,
      5.5,
    );
    this.spawnFeedback(
      tx(
        `연결 건축물 ${visited.size}개 타일 [${colorLabel}] 일괄 도색!`,
        `Painted ${visited.size} connected tiles [${colorLabel}]!`,
        `連結建築 ${visited.size}タイルを [${colorLabel}] で一括塗装！`,
      ),
      '#7cf7dc',
      center.x,
      center.y + 2.4,
      center.z,
    );
    this.saveGame(true);
    this.emitHudSnapshot();
    return changed;
  }

  public toggleDoorTile(tileId?: string): boolean {
    const targetId = tileId ?? this.selectedHouseId;
    if (!targetId) return false;
    const h = this.placedHouses.find((item) => item.id === targetId);
    if (!h || !isInteractiveDoorKind(h.kind)) return false;
    h.isDoorOpen = !h.isDoorOpen;
    this.sound.playEquipSwap();
    this.spawnFeedback(
      h.isDoorOpen
        ? tx('문을 열었습니다', 'Door Opened', '扉を開けました')
        : tx('문을 닫았습니다', 'Door Closed', '扉を閉めました'),
      '#7cf7dc',
      h.x,
      h.y + 2.15,
      h.z,
    );
    this.broadcastHousingTile(h);
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public swapSelectedTileKind(newKind: HousingKind): boolean {
    if (!this.selectedHouseId) return false;
    const idx = this.placedHouses.findIndex((item) => item.id === this.selectedHouseId);
    if (idx === -1) return false;
    const h = this.placedHouses[idx];
    if (h.kind === newKind) return true;

    const wallSwap = isWallKind(h.kind) && isWallKind(newKind);
    const topSwap = isTopCoverKind(h.kind) && isTopCoverKind(newKind);
    if (!wallSwap && !topSwap) return false;

    const rebuilt = this.replacePlacedTileVisual(
      idx,
      newKind,
      h.material,
      h.color,
      h.gx,
      h.gz,
      h.level,
      h.edge,
      h.rotationStep,
      h.baseY,
      isInteractiveDoorKind(newKind) ? false : h.isDoorOpen,
    );
    this.refreshAllSeamlessHousingNeighbors();
    this.updateSelectedHouseHighlight();
    this.sound.playPlantOrPlace();
    this.particles.spawnBurst(rebuilt.x, rebuilt.y + 1.2, rebuilt.z, 0x38f2c8, 14, 3.5);
    this.spawnFeedback(
      tx(`${tr(rebuilt.label)} 형태로 전환 완료!`, `Converted to ${tr(rebuilt.label)}!`, `${tr(rebuilt.label)} へ形状変更完了！`),
      '#67e8f9',
      rebuilt.x,
      rebuilt.y + 2.2,
      rebuilt.z,
    );
    this.broadcastHousingTile(rebuilt);
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public demolishSelectedHouse(): boolean {
    if (!this.selectedHouseId) return false;
    const idx = this.placedHouses.findIndex((item) => item.id === this.selectedHouseId);
    if (idx === -1) return false;
    const h = this.placedHouses[idx];
    const refund = getHousingPieceCost(h.kind, h.material);

    if (h.kind === 'farm_plot' && (h.farmProgress ?? 0) >= 1 && h.farmSeed) {
      this.harvestFarmPlot(h);
    }

    this.scene.remove(h.group);
    this.placedHouses.splice(idx, 1);
    this.selectedHouseId = null;
    this.movingOriginalPose = null;
    this.destroyGhostPreview();
    this.refreshAllSeamlessHousingNeighbors();

    if (h.kind === 'workbench' || h.kind === 'cooking_counter') {
      this.inventory[h.kind] = (this.inventory[h.kind] ?? 0) + 1;
      this.sound.playCollectChime();
      this.particles.spawnBurst(h.x, h.y + 1.0, h.z, 0x38bdf8, 20, 4.4);
      this.spawnFeedback(
        tx(`${tr(h.label)} 회수 · 인벤토리에 보관됨`, `${tr(h.label)} packed into Bag`, `${tr(h.label)} 回収 · バッグに保管`),
        '#67e8f9',
        h.x,
        h.y + 2.0,
        h.z,
      );
    } else {
      if (refund.wood) this.inventory.wood += refund.wood;
      if (refund.stone) this.inventory.stone += refund.stone;
      if (refund.iron) this.inventory.iron += refund.iron;
      if (refund.crystal) this.inventory.crystal += refund.crystal;

      this.sound.playWoodChop(true);
      this.particles.spawnBurst(h.x, h.y + 1.0, h.z, 0xd8b48a, 22, 4.5);
      this.spawnFeedback(
        tx(`${tr(h.label)} 철거 · 자재 100% 반환`, `${tr(h.label)} Removed · 100% Refunded`, `${tr(h.label)} 撤去 · 資材100%返却`),
        '#fde68a',
        h.x,
        h.y + 2.0,
        h.z,
      );
    }

    this.playerStats.housingRemoved += 1;
    this.mpClient?.sendHousingDelete(h.id);
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  // ---------------- COMPLETED HOUSE DETECTION, DURABILITY & REPAIR ----------------

  private recomputeCompletedHouses(): void {
    this.completedHouseCells.clear();
    if (this.placedHouses.length < 4) return;

    const wallEdges = new Set<string>();
    const coveredCells = new Map<string, { gx: number; gz: number; level: number; baseY: number }>();

    const hasFloorAt = new Set<string>();
    const hasTopAt = new Set<string>();
    const cellBaseY = new Map<string, number>();

    for (const h of this.placedHouses) {
      if (!h.group.visible) continue;
      if (
        isWallKind(h.kind) &&
        h.kind !== 'fence' &&
        h.kind !== 'fence_gate' &&
        h.kind !== 'half_wall' &&
        h.kind !== 'arch_wall' &&
        h.kind !== 'gable_wall' &&
        h.edge
      ) {
        const c = canonicalizeEdge(h.gx, h.gz, h.edge);
        wallEdges.add(`${c.gx},${c.gz},${h.level},${c.edge}`);
      } else if (isGroundDeckKind(h.kind)) {
        const floorLvl = h.kind === 'treehouse_deck' ? h.level + 1 : h.level;
        hasFloorAt.add(`${h.gx},${h.gz},${floorLvl}`);
        cellBaseY.set(`${h.gx},${h.gz},${floorLvl}`, h.baseY);
        if (floorLvl > 0) {
          hasTopAt.add(`${h.gx},${h.gz},${floorLvl - 1}`);
        }
        if (h.kind === 'gazebo') {
          hasTopAt.add(`${h.gx},${h.gz},${h.level}`);
        }
      } else if (isTopCoverKind(h.kind)) {
        hasTopAt.add(`${h.gx},${h.gz},${h.level}`);
        if (!cellBaseY.has(`${h.gx},${h.gz},${h.level}`)) {
          cellBaseY.set(`${h.gx},${h.gz},${h.level}`, h.baseY);
        }
        if (h.kind === 'ceiling' || h.kind === 'flat_roof') {
          hasFloorAt.add(`${h.gx},${h.gz},${h.level + 1}`);
          cellBaseY.set(`${h.gx},${h.gz},${h.level + 1}`, h.baseY);
        }
      }
    }

    // Collect every cell that has a roof/ceiling cover (plus floor or level 0 ground)
    for (const key of hasTopAt) {
      const [gxStr, gzStr, lvlStr] = key.split(',');
      const gx = Number(gxStr);
      const gz = Number(gzStr);
      const level = Number(lvlStr);
      if (level === 0 || hasFloorAt.has(key)) {
        coveredCells.set(key, {
          gx,
          gz,
          level,
          baseY: cellBaseY.get(key) ?? getTerrainHeight(gx * HOUSING_TILE_SIZE, gz * HOUSING_TILE_SIZE),
        });
      }
    }

    const hasWallBetween = (gx: number, gz: number, dir: 'n' | 's' | 'w' | 'e', level: number): boolean => {
      const c = canonicalizeEdge(gx, gz, dir);
      return wallEdges.has(`${c.gx},${c.gz},${level},${c.edge}`);
    };

    const visited = new Set<string>();
    const dirs: Array<{ dir: 'n' | 's' | 'w' | 'e'; dx: number; dz: number }> = [
      { dir: 'n', dx: 0, dz: -1 },
      { dir: 's', dx: 0, dz: 1 },
      { dir: 'w', dx: -1, dz: 0 },
      { dir: 'e', dx: 1, dz: 0 },
    ];

    for (const [startKey, startCell] of coveredCells) {
      if (visited.has(startKey)) continue;
      const component: string[] = [];
      const queue = [startCell];
      visited.add(startKey);
      let enclosed = true;

      while (queue.length > 0) {
        const cur = queue.shift()!;
        const ck = `${cur.gx},${cur.gz},${cur.level}`;
        component.push(ck);
        if (component.length > 96) {
          enclosed = false;
          break;
        }
        for (const d of dirs) {
          if (hasWallBetween(cur.gx, cur.gz, d.dir, cur.level)) continue;
          const nk = `${cur.gx + d.dx},${cur.gz + d.dz},${cur.level}`;
          const nextCell = coveredCells.get(nk);
          if (!nextCell) {
            // Opened directly to exterior without a wall or roof!
            enclosed = false;
          } else if (!visited.has(nk)) {
            visited.add(nk);
            queue.push(nextCell);
          }
        }
      }

      if (enclosed && component.length > 0) {
        for (const ck of component) {
          this.completedHouseCells.add(ck);
        }
      }
    }
  }

  private isPointInCompletedHouse(x: number, z: number, y: number): boolean {
    if (this.completedHouseCells.size === 0) return false;
    const gx = Math.round(x / HOUSING_TILE_SIZE);
    const gz = Math.round(z / HOUSING_TILE_SIZE);
    for (let lvl = 0; lvl <= 6; lvl++) {
      const key = `${gx},${gz},${lvl}`;
      if (!this.completedHouseCells.has(key)) continue;
      // Verify vertical elevation roughly matches this story
      const refTile = this.placedHouses.find(
        (h) =>
          h.group.visible &&
          h.gx === gx &&
          h.gz === gz &&
          (h.level === lvl || ((h.kind === 'ceiling' || h.kind === 'flat_roof') && h.level === lvl - 1)),
      );
      const storyBase = refTile ? refTile.baseY + lvl * HOUSING_WALL_HEIGHT : getTerrainHeight(x, z) + lvl * HOUSING_WALL_HEIGHT;
      if (y >= storyBase - 1.2 && y <= storyBase + HOUSING_WALL_HEIGHT + 0.4) {
        return true;
      }
    }
    return false;
  }

  public repairSelectedHouse(): boolean {
    if (!this.selectedHouseId) return false;
    return this.repairHousingTile(this.selectedHouseId);
  }

  public repairHousingTile(tileId: string): boolean {
    if (this.phase !== 'playing') return false;
    const tile = this.placedHouses.find((h) => h.id === tileId);
    if (!tile) return false;
    if (tile.durability >= tile.maxDurability) {
      this.spawnFeedback(
        tx('이미 내구도가 최대입니다', 'Durability is already full', '耐久度は既に最大です'),
        '#86efac',
        tile.x,
        tile.y + 2.0,
        tile.z,
      );
      return false;
    }

    const cost = getHousingRepairCost(tile.material);
    if (!this.hasMaterials(cost)) {
      const parts: string[] = [];
      if (cost.wood) parts.push(`${tr('원목')} ${cost.wood}`);
      if (cost.stone) parts.push(`${tr('석재')} ${cost.stone}`);
      if (cost.iron) parts.push(`${tr('철광석')} ${cost.iron}`);
      this.sound.playUiError();
      this.spawnFeedback(
        tx(`수리 자재 부족 (${parts.join(' · ')})`, `Missing repair materials (${parts.join(' · ')})`, `修理素材不足 (${parts.join(' · ')})`),
        '#f87171',
        tile.x,
        tile.y + 2.0,
        tile.z,
      );
      return false;
    }

    this.deductMaterials(cost);
    tile.durability = tile.maxDurability;
    tile.damageFlashTimer = 0;
    updateTileDamageVisual(tile, 0.016);
    this.sound.playForgeAnvil();
    this.particles.spawnBurst(tile.x, tile.y + 1.2, tile.z, 0x34d399, 18, 4.0);
    this.spawnFeedback(
      tx(
        `${tr(tile.label)} 수리 완료! (${tile.maxDurability}/${tile.maxDurability})`,
        `${tr(tile.label)} Repaired! (${tile.maxDurability}/${tile.maxDurability})`,
        `${tr(tile.label)} 修理完了！(${tile.maxDurability}/${tile.maxDurability})`,
      ),
      '#6ee7b7',
      tile.x,
      tile.y + 2.2,
      tile.z,
    );
    this.playerStats.housingRepaired += 1;
    this.broadcastHousingTile(tile);
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  private damageHousingTile(tile: PlacedHousingTile, dmg: number, attacker?: WorldMonster): void {
    const applied = Math.max(1, Math.round(dmg));
    tile.durability = Math.max(0, tile.durability - applied);
    tile.damageFlashTimer = 0.3;
    updateTileDamageVisual(tile, 0);

    const isStoneOrIron = tile.material === 'stone' || tile.material === 'iron_fort';
    if (isStoneOrIron) {
      this.sound.playStoneMine(false, tile.durability <= 0);
    } else {
      this.sound.playWoodChop(tile.durability <= 0);
    }
    this.particles.spawnBurst(
      tile.x,
      tile.y + 1.2,
      tile.z,
      isStoneOrIron ? 0xcbd5e1 : 0xd6a674,
      tile.durability <= 0 ? 28 : 10,
      tile.durability <= 0 ? 5.8 : 3.2,
    );
    this.spawnFeedback(
      tx(
        `-${applied} 내구도 (${tile.durability}/${tile.maxDurability})`,
        `-${applied} Durability (${tile.durability}/${tile.maxDurability})`,
        `-${applied} 耐久度 (${tile.durability}/${tile.maxDurability})`,
      ),
      tile.durability <= tile.maxDurability * 0.3 ? '#f87171' : '#fbbf24',
      tile.x,
      tile.y + 2.1,
      tile.z,
    );

    if (tile.durability <= 0) {
      const idx = this.placedHouses.findIndex((h) => h.id === tile.id);
      if (idx !== -1) {
        this.scene.remove(tile.group);
        this.placedHouses.splice(idx, 1);
        if (this.selectedHouseId === tile.id) {
          this.selectedHouseId = null;
          this.updateSelectedHouseHighlight();
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.22);
        this.particles.spawnRing(tile.x, tile.y + 0.35, tile.z, 0xf87171, 3.6);
        this.sound.playBossRoar();
        this.refreshAllSeamlessHousingNeighbors();
        this.mpClient?.sendHousingDelete(tile.id);

        if (attacker && !attacker.isDead) {
          attacker.btState = 'celebrate_break';
          attacker.breakReactTimer = 1.55;
          attacker.siegeTargetId = null;
          attacker.attackCooldown = 1.55;
          this.particles.spawnRing(attacker.x, attacker.y + 0.2, attacker.z, 0xef4444, 2.8);
          this.spawnFeedback(
            tx(`${tr(attacker.label)}: 구조물 파괴!`, `${tr(attacker.label)}: Structure Destroyed!`, `${tr(attacker.label)}: 構造物破壊！`),
            '#f87171',
            attacker.x,
            attacker.y + 2.4,
            attacker.z,
          );
        }
        for (const ally of this.monsters) {
          if (ally.isDead || !ally.group.visible || ally === attacker) continue;
          if (Math.hypot(ally.x - tile.x, ally.z - tile.z) <= 8.5) {
            ally.btState = 'celebrate_break';
            ally.breakReactTimer = Math.max(ally.breakReactTimer, 1.2);
            ally.siegeTargetId = null;
          }
        }

        const atkName = attacker ? tr(attacker.label) : tx('몬스터', 'Monster', 'モンスター');
        this.showBanner(
          tx(
            `${atkName}의 공격으로 [${tr(tile.label)}]이(가) 파손되었습니다!`,
            `${atkName} destroyed [${tr(tile.label)}]!`,
            `${atkName}の攻撃で[${tr(tile.label)}]が破壊されました！`,
          ),
        );
        this.saveGame(true);
        this.emitHudSnapshot();
      }
    } else {
      this.mpClient?.sendHousingDamage(tile.id, tile.durability);
    }
  }

  // ---------------- REAL-TIME MULTIPLAYER (SHARED LINK SYNC) ----------------

  private serializeTileForNetwork(tile: PlacedHousingTile): SharedHousingPayload {
    return {
      id: tile.id,
      kind: tile.kind,
      material: tile.material,
      color: tile.color,
      gx: tile.gx,
      gz: tile.gz,
      level: tile.level,
      edge: tile.edge,
      rotationStep: tile.rotationStep,
      rotationY: tile.rotationY,
      gridSnapped: tile.gridSnapped,
      freeX: tile.gridSnapped ? undefined : tile.x,
      freeZ: tile.gridSnapped ? undefined : tile.z,
      heightOffset: tile.heightOffset || undefined,
      baseY: tile.baseY,
      isDoorOpen: isInteractiveDoorKind(tile.kind) ? tile.isDoorOpen : undefined,
      durability: tile.durability,
      maxDurability: tile.maxDurability,
      ownerId: tile.ownerId || this.mpPlayerId || undefined,
      farmSeed: tile.kind === 'farm_plot' ? (tile.farmSeed ?? null) : undefined,
      farmProgress: tile.kind === 'farm_plot' ? (tile.farmProgress ?? 0) : undefined,
      farmWatered: tile.kind === 'farm_plot' ? Boolean(tile.farmWatered) : undefined,
    };
  }

  private broadcastHousingTile(tile: PlacedHousingTile): void {
    this.mpClient?.sendHousingUpsert(this.serializeTileForNetwork(tile));
  }

  public getMultiplayerShareUrl(): string {
    return this.mpClient ? this.mpClient.getShareUrl() : window.location.href;
  }

  public setMultiplayerName(name: string): void {
    const cleaned = name.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 16);
    if (!cleaned) return;
    this.mpPlayerName = cleaned;
    try {
      window.localStorage.setItem('archepaw_player_name_v1', cleaned);
    } catch {
      // ignore storage errors
    }
    if (this.mpClient) {
      this.mpClient.setPlayerName(cleaned);
      this.mpPlayerName = this.mpClient.playerName;
    }
    this.emitHudSnapshot();
  }

  public joinMultiplayerRoom(nextRoomId: string, preferredMode?: GameMode): void {
    if (!this.mpClient) {
      this.initMultiplayer();
    }
    if (!this.mpClient) return;
    for (const id of Array.from(this.remotePlayers.keys())) {
      this.removeRemotePlayer(id);
    }
    this.roomDailyProgress = {};
    this.roomDailyContributors = {};
    const targetMode = preferredMode ?? this.gameMode;
    this.mpRoomGameMode = targetMode;
    this.mpClient.joinRoom(nextRoomId, targetMode);
    this.mpRoomId = this.mpClient.roomId;
    this.showBanner(
      tx(
        `[멀티플레이] "${this.mpRoomId}" 공유 월드 방에 접속합니다...`,
        `[Multiplayer] Joining shared world room "${this.mpRoomId}"...`,
        `[マルチプレイ] "${this.mpRoomId}" 共有ワールドルームに接続します...`,
      ),
    );
    this.emitHudSnapshot();
  }

  private applyRoomGameModeSync(mode: GameMode): void {
    this.mpRoomGameMode = mode;
    if (this.gameMode === mode) {
      this.emitHudSnapshot();
      return;
    }
    this.gameMode = mode;
    if (mode === 'creative') {
      this.applyCreativeUnlocks();
      const defaults = getCreativeDefaultHotbarForClass(this.playerClass);
      const nextSlots = [...this.hotbarSlots];
      for (const item of defaults) {
        if (nextSlots.length >= 9) break;
        if (!nextSlots.includes(item)) nextSlots.push(item);
      }
      this.hotbarSlots = nextSlots.slice(0, 9);
      this.showBanner(
        tx(
          '[멀티 방 동기화] 크리에이티브 모드로 전환되었습니다 (무한 체력·배고픔·달리기 · 9칸 바 활성)',
          '[Room Sync] Switched to Creative Mode (Infinite HP/Hunger/Sprint · 9-slot bar active)',
          '[ルーム同期] クリエイティブモードに切替ました（無限HP・満腹・ダッシュ・9スロット有効）',
        ),
      );
    } else {
      const defaults = getDefaultHotbarForClass(this.playerClass);
      this.hotbarSlots = this.hotbarSlots.slice(0, 7);
      if (this.hotbarSlots.length < 7) {
        this.hotbarSlots = [...defaults];
      }
      this.showBanner(
        tx(
          '[멀티 방 동기화] 서바이벌 모드로 전환되었습니다',
          '[Room Sync] Switched to Survival Mode',
          '[ルーム同期] サバイバルモードに切替ました',
        ),
      );
    }
    this.emitHudSnapshot();
  }

  private isOffline = typeof navigator !== 'undefined' ? !navigator.onLine : false;

  public setOfflineMode(offline: boolean): void {
    this.isOffline = offline;
    this.mpClient?.setOfflineMode(offline);
    if (offline) {
      for (const id of Array.from(this.remotePlayers.keys())) {
        this.removeRemotePlayer(id);
      }
      this.mpConnected = false;
      this.mpTransport = 'offline';
      this.emitHudSnapshot();
    }
  }

  public setTitleCameraMode(mode: 'scenic' | 'character'): void {
    this.titleCameraMode = mode;
  }

  public applySettings(next: GameSettings): void {
    this.settings = { ...next };

    if (this.renderer) {
      const isMobile = /Mobi|Android|iPhone|iPad|Tablet/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
      const baseDpr = this.isSoftwareGl ? 0.85 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.2 : 1.35);
      const targetDpr = THREE.MathUtils.clamp(baseDpr * next.resolutionScale, 0.55, 1.5);
      this.renderer.setPixelRatio(targetDpr);
      this.renderer.setSize(
        this.container.clientWidth || window.innerWidth,
        this.container.clientHeight || window.innerHeight,
      );

      const allowShadows = next.shadowsEnabled && !this.isSoftwareGl;
      this.renderer.shadowMap.enabled = allowShadows;
      if (this.sunLight) {
        this.sunLight.castShadow = allowShadows;
        const requestedDim =
          next.shadowQuality === 'low' ? 512 : next.shadowQuality === 'medium' ? 1024 : 1536;
        const mapDim = isMobile ? Math.min(requestedDim, 1024) : requestedDim;
        if (this.sunLight.shadow.mapSize.width !== mapDim) {
          this.sunLight.shadow.mapSize.set(mapDim, mapDim);
          if (this.sunLight.shadow.map) {
            this.sunLight.shadow.map.dispose();
            this.sunLight.shadow.map = null;
          }
        }
      }
      this.renderer.shadowMap.needsUpdate = true;
    }

    const farPlane = next.viewDistance === 'near' ? 155 : next.viewDistance === 'medium' ? 245 : 460;
    this.cullDistance = next.viewDistance === 'near' ? 76 : next.viewDistance === 'medium' ? 124 : 210;
    if (this.camera && Math.abs(this.camera.far - farPlane) > 1) {
      this.camera.far = farPlane;
      this.camera.updateProjectionMatrix();
    }

    if (this.meadowGrassMesh) {
      const count = Math.floor(this.meadowGrassMaxCount * THREE.MathUtils.clamp(next.grassDensity, 0, 1));
      this.meadowGrassMesh.count = count;
      this.meadowGrassMesh.visible = count > 0;
    }

    if (this.environment) {
      const pScale =
        next.particlesLevel === 'off'
          ? 0
          : next.particlesLevel === 'low'
            ? 0.32
            : next.particlesLevel === 'medium'
              ? 0.65
              : 1.0;
      this.environment.applyOptimization({
        particleScale: pScale,
        weatherEffects: next.weatherEffects,
        viewDistance: next.viewDistance,
      });
    }

    this.sound.setVolumes(next.masterVolume, next.bgmVolume, next.sfxVolume);
  }

  private initMultiplayer(): void {
    this.mpClient = new MultiplayerClient({
      onStatusChange: (connected, roomId, playerId, playerName, transport, serverHost) => {
        const wasConnected = this.mpConnected;
        this.mpConnected = connected;
        this.mpTransport = transport ?? (connected ? 'ws' : 'offline');
        this.mpServerHost = serverHost ?? '';
        this.mpRoomId = roomId;
        if (playerId !== null) this.mpPlayerId = playerId;
        this.mpPlayerName = playerName;
        if (wasConnected && !connected) {
          for (const id of Array.from(this.remotePlayers.keys())) {
            this.removeRemotePlayer(id);
          }
        }
        this.emitHudSnapshot();
      },
      onInitRoom: (info) => {
        this.mpConnected = true;
        this.mpRoomId = info.roomId;
        this.mpPlayerId = info.playerId;
        this.mpPlayerName = info.playerName;
        this.mpRoomGameMode = info.roomGameMode || 'survival';

        // Sync room game mode when joining an active room hosted by someone else
        if (info.players.length > 0 && info.roomGameMode && info.roomGameMode !== this.gameMode) {
          this.applyRoomGameModeSync(info.roomGameMode);
        } else if (info.players.length === 0 && this.gameMode === 'creative' && info.roomGameMode !== 'creative') {
          this.mpClient?.sendRoomMode('creative');
          this.mpRoomGameMode = 'creative';
        }

        // Hydrate shared room daily quest progress
        if (info.dailyQuests) {
          this.applyRemoteDailyState(info.dailyQuests);
        }
        // Seed empty room with any local daily progress already earned today
        if (info.players.length === 0) {
          this.ensureDailyQuestDate();
          for (const spec of DAILY_QUESTS_CATALOG) {
            const lv = this.dailyQuestState.progress[spec.id] ?? 0;
            const rv = this.roomDailyProgress[spec.id] ?? 0;
            if (lv > rv) {
              this.mpClient?.sendDailyProgress(spec.id, lv - rv);
            }
          }
        }

        // Hydrate remote players already in room
        for (const rp of info.players) {
          this.spawnOrUpdateRemotePlayer(rp);
        }
        // Hydrate shared plots and housing from room
        for (const p of info.plots) {
          this.applyRemotePlotClaim(p);
        }
        if (info.housing.length > 0) {
          for (const h of info.housing) {
            this.applyRemoteHousingUpsert(h);
          }
          this.refreshAllSeamlessHousingNeighbors();
        } else if (this.placedHouses.length > 0) {
          // Seed empty room with our locally saved houses so joining friends see them immediately
          for (const h of this.placedHouses) {
            this.broadcastHousingTile(h);
          }
        }
        // Hydrate spawn-egg monsters already summoned in this room
        if (info.spawnedMonsters && info.spawnedMonsters.length > 0) {
          for (const sm of info.spawnedMonsters) {
            this.spawnRemoteEggMonster({ ...sm, summonerName: '' });
          }
        }
        // Hydrate active shared map pings
        if (info.pings && info.pings.length > 0) {
          this.syncIncomingPings(info.pings);
        }
        this.emitHudSnapshot();
      },
      onPlayerJoin: (player) => {
        this.spawnOrUpdateRemotePlayer(player);
        this.showBanner(
          tx(
            `[멀티플레이] ${player.name}님이 월드에 접속했습니다!`,
            `[Multiplayer] ${player.name} joined the world!`,
            `[マルチプレイ] ${player.name}さんがワールドに参加しました！`,
          ),
        );
        this.pendingHudEmit = true;
      },
      onPlayerState: (player) => {
        this.spawnOrUpdateRemotePlayer(player);
      },
      onPlayerLeave: (playerId) => {
        const existing = this.remotePlayers.get(playerId);
        if (existing) {
          this.showBanner(
            tx(
              `[멀티플레이] ${existing.name}님이 퇴장했습니다`,
              `[Multiplayer] ${existing.name} left the world`,
              `[マルチプレイ] ${existing.name}さんが退出しました`,
            ),
          );
        }
        this.removeRemotePlayer(playerId);
        this.pendingHudEmit = true;
      },
      onHousingUpsert: (tile) => {
        this.applyRemoteHousingUpsert(tile);
        this.pendingNeighborsRefresh = true;
        this.staticMinimapCacheTimer = 0;
        this.pendingHudEmit = true;
      },
      onHousingDelete: (tileId) => {
        this.applyRemoteHousingDelete(tileId);
        this.pendingHudEmit = true;
      },
      onHousingDamage: (tileId, durability) => {
        this.applyRemoteHousingDamage(tileId, durability);
      },
      onPlotClaim: (plot) => {
        this.applyRemotePlotClaim(plot);
        this.staticMinimapCacheTimer = 0;
        this.pendingHudEmit = true;
      },
      onDailyQuestState: (daily) => {
        this.applyRemoteDailyState(daily);
        this.pendingHudEmit = true;
      },
      onRemoteSpawnEgg: (monster) => {
        this.spawnRemoteEggMonster(monster);
      },
      onRoomModeChange: (gameMode) => {
        this.applyRoomGameModeSync(gameMode);
      },
      onMapPing: (ping) => {
        this.upsertIncomingPing(ping, true);
      },
      onPingsSync: (pings) => {
        this.syncIncomingPings(pings);
      },
      onPlayerEvent: (event) => {
        const evLabel = tr(event.label);
        if (event.kind === 'eat_food') {
          this.showBanner(
            tx(
              `[멀티 협동] ${event.playerName}님이 ${evLabel}을(를) 맛있게 먹었습니다`,
              `[Co-op] ${event.playerName} enjoyed ${evLabel}`,
              `[協力] ${event.playerName}さんが ${evLabel} を美味しく食べました`,
            ),
          );
        } else if (event.kind === 'daily_complete') {
          this.sound.playCollectChime();
          this.showBanner(
            tx(
              `[멀티 일일 퀘스트] ${event.playerName}님이 [${evLabel}] 보상을 완료했습니다!`,
              `[Daily Co-op] ${event.playerName} claimed [${evLabel}]!`,
              `[マルチデイリー] ${event.playerName}さんが [${evLabel}] 報酬を完了しました！`,
            ),
          );
        } else if (event.kind === 'boss_defeat') {
          this.sound.playQuestComplete();
          this.showBanner(
            tx(
              `[멀티 보스 토벌] ${event.playerName}님이 [${evLabel}]을(를) 격파했습니다!`,
              `[Boss Raid] ${event.playerName} defeated [${evLabel}]!`,
              `[マルチボス討伐] ${event.playerName}さんが [${evLabel}] を撃破しました！`,
            ),
          );
        }
      },
      onTeleportRequest: (req) => {
        this.pendingTeleportRequest = {
          fromPlayerId: req.fromPlayerId,
          fromPlayerName: req.fromPlayerName,
          expiresAt: Date.now() + 25000,
        };
        this.sound.playSkillDash();
        this.showBanner(
          tx(
            `[순간이동 요청] ${req.fromPlayerName}님이 내 위치로 순간이동을 요청했습니다! (지도 또는 화면 상단에서 수락 가능)`,
            `[Teleport Request] ${req.fromPlayerName} wants to teleport to you!`,
            `[テレポート要請] ${req.fromPlayerName}さんがあなたの位置へのテレポートを要請しました！`,
          ),
        );
        this.emitHudSnapshot();
      },
      onTeleportAccept: (acc) => {
        this.showBanner(
          tx(
            `[순간이동 성공] ${acc.acceptorPlayerName}님이 요청을 수락하여 위치로 순간이동했습니다!`,
            `[Teleport Success] ${acc.acceptorPlayerName} accepted your request! Teleported!`,
            `[テレポート成功] ${acc.acceptorPlayerName}さんが要請を承認しました！`,
          ),
        );
        this.teleportTo(acc.x, acc.y, acc.z);
      },
    });
    this.mpRoomId = this.mpClient.roomId;
    if (this.mpPlayerName) {
      this.mpClient.playerName = this.mpPlayerName;
    } else {
      this.mpPlayerName = this.mpClient.playerName;
    }
    this.mpClient.connect();
  }

  private createNameplateSprite(name: string): {
    sprite: THREE.Sprite;
    tex: THREE.CanvasTexture;
    mat: THREE.SpriteMaterial;
  } {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 64);

    ctx.fillStyle = 'rgba(13, 18, 28, 0.78)';
    ctx.beginPath();
    ctx.roundRect(14, 12, 228, 40, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(98, 229, 255, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(name.slice(0, 14), 128, 33);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      fog: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.1, 0.52, 1);
    sprite.position.set(0, 2.25, 0);
    return { sprite, tex, mat };
  }

  private spawnOrUpdateRemotePlayer(p: RemotePlayerPayload): void {
    if (!p.id || p.id === this.mpPlayerId) return;
    const remoteClass: PlayerClassId = p.playerClass || 'warrior';
    let entity = this.remotePlayers.get(p.id);
    if (!entity) {
      const rig = createCatWarrior(this.textures, { isRemote: true });
      rig.setClass(remoteClass);
      rig.setEquippedWeapon(p.weapon);
      rig.setEquippedArmor(p.armor);
      const initFood = p.heldFood ?? null;
      rig.setHeldFood(initFood);
      const { sprite, tex, mat } = this.createNameplateSprite(p.name);
      rig.root.add(sprite);
      rig.root.position.set(p.x, p.y, p.z);
      rig.root.rotation.y = p.yaw;
      this.scene.add(rig.root);

      entity = {
        id: p.id,
        name: p.name,
        playerClass: remoteClass,
        rig,
        nameplate: sprite,
        nameTex: tex,
        nameMat: mat,
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.yaw,
        targetX: p.x,
        targetY: p.y,
        targetZ: p.z,
        targetYaw: p.yaw,
        speed: p.speed,
        isSprinting: p.isSprinting,
        isGrounded: p.isGrounded,
        swingTimer: p.swinging ? 1 : 0,
        weapon: p.weapon,
        armor: p.armor,
        emote: p.emote,
        emoteTime: 0,
        heldFood: initFood,
        eating: Boolean(p.eating),
        eatAnimTimer: p.eating ? this.eatAnimDuration : 0,
        hp: typeof p.hp === 'number' ? p.hp : 100,
        maxHp: typeof p.maxHp === 'number' ? p.maxHp : 100,
        level: typeof p.level === 'number' ? p.level : 1,
        cachedGroundY: getTerrainHeight(p.x, p.z),
        lastGroundX: p.x,
        lastGroundZ: p.z,
      };
      this.remotePlayers.set(p.id, entity);
      return;
    }

    if (entity.playerClass !== remoteClass) {
      entity.playerClass = remoteClass;
      entity.rig.setClass(remoteClass);
    }
    if (entity.name !== p.name) {
      entity.name = p.name;
      entity.rig.root.remove(entity.nameplate);
      entity.nameTex.dispose();
      entity.nameMat.dispose();
      const { sprite, tex, mat } = this.createNameplateSprite(p.name);
      entity.nameplate = sprite;
      entity.nameTex = tex;
      entity.nameMat = mat;
      entity.rig.root.add(sprite);
    }
    if (entity.weapon !== p.weapon) {
      entity.weapon = p.weapon;
      entity.rig.setEquippedWeapon(p.weapon);
    }
    if (entity.armor !== p.armor) {
      entity.armor = p.armor;
      entity.rig.setEquippedArmor(p.armor);
    }
    const nextFood = p.heldFood ?? null;
    if (entity.heldFood !== nextFood) {
      entity.heldFood = nextFood;
      entity.rig.setHeldFood(nextFood);
    }
    if (p.eating && !entity.eating) {
      entity.eatAnimTimer = this.eatAnimDuration;
    }
    entity.eating = Boolean(p.eating);
    if (entity.emote !== p.emote) {
      entity.emote = p.emote;
      entity.emoteTime = 0;
    }
    entity.targetX = p.x;
    entity.targetY = p.y;
    entity.targetZ = p.z;
    entity.targetYaw = p.yaw;
    entity.speed = p.speed;
    entity.isSprinting = p.isSprinting;
    entity.isGrounded = p.isGrounded;
    if (typeof p.hp === 'number') entity.hp = p.hp;
    if (typeof p.maxHp === 'number') entity.maxHp = p.maxHp;
    if (typeof p.level === 'number') entity.level = p.level;
    if (p.swinging) {
      entity.swingTimer = Math.max(entity.swingTimer, 0.85);
    }
  }

  private removeRemotePlayer(playerId: string): void {
    const entity = this.remotePlayers.get(playerId);
    if (!entity) return;
    this.scene.remove(entity.rig.root);
    entity.nameTex.dispose();
    entity.nameMat.dispose();
    entity.rig.dispose();
    this.remotePlayers.delete(playerId);
  }

  private updateRemotePlayers(dt: number): void {
    if (this.remotePlayers.size === 0) return;
    const nightFactor = this.environment ? this.environment.nightFactor : 0;
    const maxRenderDistSq = Math.min(115, Math.max(78, this.cullDistance)) ** 2;
    let idx = 0;
    for (const rp of this.remotePlayers.values()) {
      idx++;
      // Always synchronize server-authoritative position, yaw & action timers
      // even when outside local render distance (never delete or halt simulation).
      rp.x = THREE.MathUtils.damp(rp.x, rp.targetX, 12, dt);
      rp.y = THREE.MathUtils.damp(rp.y, rp.targetY, 14, dt);
      rp.z = THREE.MathUtils.damp(rp.z, rp.targetZ, 12, dt);
      let diff = rp.targetYaw - rp.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      rp.yaw += diff * (1 - Math.exp(-12 * dt));
      rp.swingTimer = Math.max(0, rp.swingTimer - dt * 3.0);
      if (rp.emote) rp.emoteTime += dt;
      if (rp.eatAnimTimer > 0) {
        rp.eatAnimTimer = Math.max(0, rp.eatAnimTimer - dt);
      } else if (rp.eating) {
        rp.eatAnimTimer = this.eatAnimDuration;
      }

      const dx = rp.x - this.playerX;
      const dz = rp.z - this.playerZ;
      const distSq = dx * dx + dz * dz;
      const visible =
        distSq < maxRenderDistSq &&
        (distSq < 26 * 26 || this.isPointInFrustum(rp.x, rp.y + 1.1, rp.z, 2.5));
      if (rp.rig.root.visible !== visible) {
        rp.rig.root.visible = visible;
      }
      if (!visible) continue;

      const showNameplate = distSq < 55 * 55;
      if (rp.nameplate.visible !== showNameplate) {
        rp.nameplate.visible = showNameplate;
      }

      rp.rig.root.position.set(rp.x, rp.y, rp.z);
      rp.rig.root.rotation.y = rp.yaw;

      // Throttle full skeletal animation to every 2nd frame for distant players (>48m)
      if (distSq > 48 * 48 && ((this.frameCounter + idx) & 1) === 1) {
        continue;
      }

      if (Math.abs(rp.x - rp.lastGroundX) > 0.35 || Math.abs(rp.z - rp.lastGroundZ) > 0.35) {
        rp.lastGroundX = rp.x;
        rp.lastGroundZ = rp.z;
        rp.cachedGroundY = getTerrainHeight(rp.x, rp.z);
      }

      const wSpec = WEAPON_SPEC_BY_ID.get(rp.weapon) || WEAPONS_CATALOG[0];
      const eatProg =
        rp.eatAnimTimer > 0 ? 1 - rp.eatAnimTimer / this.eatAnimDuration : 0;
      rp.rig.updateAnimation({
        dt,
        time: this.elapsedTime,
        speed: rp.speed,
        maxSpeed: 6.2,
        turnRate: 0,
        isSprinting: rp.isSprinting,
        isGrounded: rp.isGrounded,
        verticalVel: 0,
        swingTimer: rp.swingTimer,
        swingCategory: wSpec.category,
        landSquash: 0,
        heightAboveGround: Math.max(0, rp.y - rp.cachedGroundY),
        nightFactor,
        activeEmote: rp.emote,
        emoteTime: rp.emoteTime,
        heldFood: rp.heldFood,
        eatAnimProgress: eatProg,
      });
    }
  }

  private applyRemoteHousingUpsert(h: SharedHousingPayload): void {
    if (!isValidSavedTile(h)) return;
    const savedColor: HousingColorId =
      h.color && VALID_HOUSING_COLORS.includes(h.color) ? h.color : 'natural';
    const existingIdx = this.placedHouses.findIndex((item) => item.id === h.id);
    if (existingIdx !== -1) {
      this.replacePlacedTileVisual(
        existingIdx,
        h.kind,
        h.material,
        savedColor,
        h.gx,
        h.gz,
        h.level,
        h.edge ?? null,
        h.rotationStep,
        h.baseY,
        !!h.isDoorOpen,
        {},
        {
          customRotationY: typeof h.rotationY === 'number' ? h.rotationY : undefined,
          gridSnapped: h.gridSnapped ?? true,
          freeX: h.freeX,
          freeZ: h.freeZ,
          heightOffset: h.heightOffset ?? 0,
          durability: h.durability,
          ownerId: h.ownerId,
          farmSeed: h.farmSeed ?? null,
          farmProgress: h.farmProgress ?? 0,
          farmWatered: h.farmWatered ?? false,
        },
      );
      return;
    }

    const built = this.housingLib.createPlacedTile(
      h.id,
      h.kind,
      h.material,
      savedColor,
      h.gx,
      h.gz,
      h.level,
      h.edge ?? null,
      h.rotationStep,
      h.baseY,
      !!h.isDoorOpen,
      {},
      {
        customRotationY: typeof h.rotationY === 'number' ? h.rotationY : undefined,
        gridSnapped: h.gridSnapped ?? true,
        freeX: h.freeX,
        freeZ: h.freeZ,
        heightOffset: h.heightOffset ?? 0,
        durability: h.durability,
        ownerId: h.ownerId,
        farmSeed: h.farmSeed ?? null,
        farmProgress: h.farmProgress ?? 0,
        farmWatered: h.farmWatered ?? false,
      },
    );
    this.suppressOverlappingDepletedResources(built.x, built.z, 2.4);
    this.syncSingleTileLighting(built);
    this.placedHouses.push(built);
    this.scene.add(built.group);
  }

  private applyRemoteHousingDelete(tileId: string): void {
    const idx = this.placedHouses.findIndex((h) => h.id === tileId);
    if (idx === -1) return;
    const tile = this.placedHouses[idx];
    this.scene.remove(tile.group);
    this.placedHouses.splice(idx, 1);
    if (this.selectedHouseId === tileId) {
      this.selectedHouseId = null;
      this.updateSelectedHouseHighlight();
    }
    this.pendingNeighborsRefresh = true;
    this.staticMinimapCacheTimer = 0;
  }

  private applyRemoteHousingDamage(tileId: string, durability: number): void {
    const tile = this.placedHouses.find((h) => h.id === tileId);
    if (!tile) return;
    tile.durability = Math.max(0, Math.min(tile.maxDurability, Math.round(durability)));
    tile.damageFlashTimer = 0.25;
    updateTileDamageVisual(tile, 0);
  }

  private applyRemotePlotClaim(p: SharedPlotPayload): void {
    if (this.claimedPlots.some((cp) => cp.id === p.id)) return;
    const plot = createLandPlotVisual(p.id, p.x, p.z, p.radius || 6.5);
    this.claimedPlots.push(plot);
    this.scene.add(plot.group);
    this.suppressOverlappingDepletedResources(plot.x, plot.z, plot.radius);
  }

  // ---------------- COMPLETE WORLD & HOUSING SAVE / LOAD SYSTEM ----------------

  private buildSavePayload(): GameSaveData {
    const saplings = this.resources
      .filter((r) => r.id.startsWith('sapling_'))
      .map((r) => ({
        kind: (r.kind === 'pine_tree' || r.kind === 'birch_tree' ? r.kind : 'oak_tree') as
          | 'oak_tree'
          | 'pine_tree'
          | 'birch_tree',
        x: r.x,
        z: r.z,
        tier: r.tier,
        scale: r.group.scale.x || 1,
        isDepleted: r.isDepleted,
        regrowTimer: r.regrowTimer,
      }));

    return {
      version: 2,
      savedAt: Date.now(),
      worldId: this.currentWorldId || undefined,
      worldName: this.currentWorldName,
      gameMode: this.gameMode,
      isMultiplayer: this.worldIsMultiplayer,
      roomCode: this.worldRoomCode,
      worldTier: this.worldTier,
      playerClass: this.playerClass,
      player: {
        x: this.playerX,
        z: this.playerZ,
        yaw: this.playerYaw,
        hp: Math.round(this.hp),
        stamina: Math.round(this.stamina),
        hunger: Math.round(this.hunger),
        selectedFood: this.selectedFood,
        level: this.level,
        exp: this.exp,
        nextExp: this.nextExp,
      },
      inventory: { ...this.inventory },
      upgrades: { ...this.upgrades },
      ownedWeapons: [...this.ownedWeapons],
      equippedWeapon: this.equippedWeapon,
      ownedArmors: [...this.ownedArmors],
      equippedArmor: this.equippedArmor,
      equippedJewels: [...this.equippedJewels],
      autoEquipTool: this.autoEquipTool,
      hotbarSlots: [...this.hotbarSlots],
      stats: {
        harvestedTotal: this.harvestedTotal,
        plantedSaplings: this.plantedSaplings,
        woodGathered: this.woodGathered,
        stoneGathered: this.stoneGathered,
        ironGathered: this.ironGathered,
        leatherGathered: this.leatherGathered,
        monstersDefeated: this.monstersDefeated,
        bossesDefeated: this.bossesDefeated,
        trialTowerMaxFloor: this.trialTowerHighestCleared,
        observedNightWildlife: this.observedNightWildlife,
        detailedStats: { ...this.playerStats },
      },
      skillMastery: {
        points: this.skillMasteryPoints,
        ranks: { ...this.skillRanks },
        extraRanks: { ...this.extraSkillRanks },
        equippedSlots: [...this.equippedSkillSlots],
      },
      advancementTier: this.advancementTier,
      capturedMonsters: [...this.capturedMonsters],
      unlockedMounts: [...this.unlockedMounts],
      proficiencies: {
        combat: { ...this.proficiencies.combat },
        logging: { ...this.proficiencies.logging },
        mining: { ...this.proficiencies.mining },
        craft: { ...this.proficiencies.craft },
      },
      claimedQuests: Array.from(this.claimedQuests),
      dailyQuests: {
        dateKey: this.dailyQuestState.dateKey,
        progress: { ...this.dailyQuestState.progress },
        claimed: [...this.dailyQuestState.claimed],
        allClearClaimed: this.dailyQuestState.allClearClaimed,
      },
      environment: {
        timeOfDay: this.environment ? this.environment.timeOfDay : 9.5,
        timePaused: this.environment ? this.environment.timePaused : false,
        weather: this.environment ? this.environment.weather : 'clear',
        autoWeather: this.environment ? this.environment.autoWeather : true,
        bgmEnabled: this.sound.isBgmEnabled(),
      },
      housing: this.placedHouses.map((h) => ({
        id: h.id,
        kind: h.kind,
        material: h.material,
        color: h.color,
        gx: h.gx,
        gz: h.gz,
        level: h.level,
        edge: h.edge,
        rotationStep: h.rotationStep,
        rotationY: h.rotationY,
        gridSnapped: h.gridSnapped,
        freeX: h.gridSnapped ? undefined : h.x,
        freeZ: h.gridSnapped ? undefined : h.z,
        heightOffset: h.heightOffset || undefined,
        baseY: h.baseY,
        isDoorOpen: isInteractiveDoorKind(h.kind) ? h.isDoorOpen : undefined,
        durability: h.durability,
        maxDurability: h.maxDurability,
        ownerId: h.ownerId,
        farmSeed: h.kind === 'farm_plot' ? (h.farmSeed ?? null) : undefined,
        farmProgress: h.kind === 'farm_plot' ? (h.farmProgress ?? 0) : undefined,
        farmWatered: h.kind === 'farm_plot' ? Boolean(h.farmWatered) : undefined,
      })),
      claimedPlots: this.claimedPlots.map((p) => ({
        id: p.id,
        x: p.x,
        z: p.z,
        radius: p.radius,
      })),
      suppressedResourceIds: Array.from(this.suppressedResourceIds),
      lanterns: this.lanterns.map((l) => ({
        x: l.x,
        z: l.z,
        rotationY: l.group.rotation.y,
      })),
      saplings,
    };
  }

  public saveGame(silent = false): boolean {
    saveLocalPlayerStats(this.playerStats);
    const payload = this.buildSavePayload();
    const ok = this.currentWorldId
      ? saveWorldData(this.currentWorldId, payload)
      : saveGameToStorage(payload);
    if (ok) {
      this.lastSavedAt = payload.savedAt;
      this.saveSummary = {
        savedAt: payload.savedAt,
        worldTier: payload.worldTier,
        level: payload.player.level,
        housingCount: payload.housing.length,
        playerClass: this.playerClass,
      };
      if (!silent) {
        this.sound.unlock();
        this.sound.playCollectChime();
        const t = formatSavedTime(payload.savedAt);
        this.spawnFeedback(
          tx(`저장 완료 (${t})`, `Saved (${t})`, `保存完了 (${t})`),
          '#86efac',
          this.playerX,
          this.playerY + 2.25,
          this.playerZ,
        );
        this.showBanner(
          tx(
            `월드·건축 타일(${payload.housing.length}개)·장비 저장 완료 (${t})`,
            `World, ${payload.housing.length} building tiles & gear saved (${t})`,
            `ワールド・建築タイル(${payload.housing.length}個)・装備を保存 (${t})`,
          ),
        );
      }
      this.emitHudSnapshot();
    } else if (!silent) {
      this.sound.playUiError();
      this.showBanner(
        tx(
          '브라우저 저장 공간에 기록할 수 없습니다',
          'Unable to write to browser storage',
          'ブラウザのストレージに保存できませんでした',
        ),
      );
    }
    return ok;
  }

  private applySaveData(data: GameSaveData): void {
    this.ensureWorldBooted();
    this.exitHousingMode();
    this.clearSoulWisps();
    this.clearActiveSummons();
    this.summonCooldowns = {};

    // Clear existing player-placed houses, lanterns, and planted saplings
    for (const h of this.placedHouses) this.scene.remove(h.group);
    this.placedHouses = [];

    for (const l of this.lanterns) this.scene.remove(l.group);
    this.lanterns = [];

    const keptResources: WorldResourceNode[] = [];
    for (const r of this.resources) {
      if (r.id.startsWith('sapling_')) {
        this.scene.remove(r.group);
      } else {
        keptResources.push(r);
      }
    }
    this.resources = keptResources;

    // Expand world tiers up to saved tier cleanly
    while (this.worldTier < data.worldTier && this.worldTier < WORLD_TIERS.length) {
      this.worldTier += 1;
      this.spawnTierResources(this.worldTier);
    }
    const tierCfg = WORLD_TIERS[Math.min(this.worldTier - 1, WORLD_TIERS.length - 1)];
    this.frontierRingRadius = tierCfg.radius;
    this.targetFrontierRadius = tierCfg.radius;
    this.frontierRingMesh.scale.setScalar(this.frontierRingRadius);

    const monolith = this.landmarks.find((l) => l.kind === 'frontier_stone');
    if (monolith) {
      const mz = this.worldTier < WORLD_TIERS.length ? -(tierCfg.radius - 6.0) : -(WORLD_TIERS[1].radius - 6.0);
      const my = getTerrainHeight(0, mz);
      monolith.x = 0;
      monolith.y = my;
      monolith.z = mz;
      monolith.group.position.set(0, my, mz);
    }

    // Restore inventory, equipment, upgrades & stats
    this.inventory = {
      wood: data.inventory.wood ?? 3,
      stone: data.inventory.stone ?? 2,
      iron: data.inventory.iron ?? 0,
      crystal: data.inventory.crystal ?? 0,
      leather: data.inventory.leather ?? 0,
      fang: data.inventory.fang ?? 0,
      essence: data.inventory.essence ?? 0,
      water_jewel: data.inventory.water_jewel ?? 0,
      flame_stone: data.inventory.flame_stone ?? 0,
      potion: data.inventory.potion ?? 1,
      apple: data.inventory.apple ?? 2,
      berry: data.inventory.berry ?? 2,
      mushroom: data.inventory.mushroom ?? 0,
      honey: data.inventory.honey ?? 0,
      coconut: data.inventory.coconut ?? 0,
      cactus_fruit: data.inventory.cactus_fruit ?? 0,
      carrot: data.inventory.carrot ?? 0,
      meat: data.inventory.meat ?? 0,
      wheat: data.inventory.wheat ?? 0,
      carrot_soup: data.inventory.carrot_soup ?? 0,
      berry_jam: data.inventory.berry_jam ?? 0,
      honey_wheat_bread: data.inventory.honey_wheat_bread ?? 0,
      grilled_skewer: data.inventory.grilled_skewer ?? 0,
      royal_steak: data.inventory.royal_steak ?? 0,
      carrot_seed: data.inventory.carrot_seed ?? 2,
      berry_seed: data.inventory.berry_seed ?? 2,
      wheat_seed: data.inventory.wheat_seed ?? 2,
      workbench: data.inventory.workbench ?? 0,
      cooking_counter: data.inventory.cooking_counter ?? 0,
    };
    this.upgrades = {
      toolLevel: data.upgrades?.toolLevel ?? 1,
      bootsLevel: data.upgrades?.bootsLevel ?? 1,
      armorLevel: data.upgrades?.armorLevel ?? 1,
    };
    const restoredClass = getClassSpec(data.playerClass || 'warrior');
    this.playerClass = restoredClass.id;
    this.ownedWeapons =
      Array.isArray(data.ownedWeapons) && data.ownedWeapons.length > 0
        ? [...data.ownedWeapons]
        : [restoredClass.starterWeapon];
    this.equippedWeapon = this.ownedWeapons.includes(data.equippedWeapon)
      ? data.equippedWeapon
      : this.ownedWeapons[0];

    this.ownedArmors =
      Array.isArray(data.ownedArmors) && data.ownedArmors.length > 0
        ? [...data.ownedArmors]
        : [restoredClass.starterArmor];
    this.equippedArmor = this.ownedArmors.includes(data.equippedArmor)
      ? data.equippedArmor
      : restoredClass.starterArmor;

    if (Array.isArray(data.equippedJewels)) {
      this.equippedJewels = Array.from({ length: JEWEL_SOCKET_COUNT }, (_, idx) => {
        const j = data.equippedJewels?.[idx];
        return j === 'water_jewel' ? 'water_jewel' : null;
      });
    } else {
      this.equippedJewels = Array.from({ length: JEWEL_SOCKET_COUNT }, () => null);
    }

    this.gameMode = data.gameMode === 'creative' ? 'creative' : 'survival';
    if (data.worldId) this.currentWorldId = data.worldId;
    if (data.worldName) this.currentWorldName = data.worldName;
    if (typeof data.isMultiplayer === 'boolean') this.worldIsMultiplayer = data.isMultiplayer;
    if (data.roomCode) this.worldRoomCode = data.roomCode;

    this.autoEquipTool = data.autoEquipTool ?? true;
    if (Array.isArray(data.hotbarSlots) && data.hotbarSlots.length >= 6) {
      const restoredSlots = [...data.hotbarSlots];
      if (this.gameMode === 'creative') {
        const defaults = getCreativeDefaultHotbarForClass(this.playerClass);
        for (const item of defaults) {
          if (restoredSlots.length >= 9) break;
          if (!restoredSlots.includes(item)) restoredSlots.push(item);
        }
        this.hotbarSlots = restoredSlots.slice(0, 9);
      } else {
        if (!restoredSlots.includes('action:food')) {
          restoredSlots.splice(Math.min(5, restoredSlots.length), 0, 'action:food');
        }
        this.hotbarSlots = restoredSlots.slice(0, 7);
      }
    }

    this.catRig.setClass(this.playerClass);
    this.catRig.setEquippedWeapon(this.equippedWeapon);
    this.catRig.setEquippedArmor(this.equippedArmor);
    this.recalcPlayerStats(false);

    // Restore player transform & vitals
    this.playerX = data.player.x ?? 0;
    this.playerZ = data.player.z ?? 6.2;
    this.playerY = getTerrainHeight(this.playerX, this.playerZ);
    this.playerYaw = data.player.yaw ?? Math.PI;
    this.velX = 0;
    this.velY = 0;
    this.velZ = 0;
    this.level = data.player.level ?? 1;
    this.exp = data.player.exp ?? 0;
    this.nextExp = data.player.nextExp ?? 40;
    this.hp = THREE.MathUtils.clamp(data.player.hp ?? this.maxHp, 10, this.maxHp);
    this.stamina = THREE.MathUtils.clamp(data.player.stamina ?? this.maxStamina, 0, this.maxStamina);
    this.hunger = THREE.MathUtils.clamp(data.player.hunger ?? this.maxHunger, 0, this.maxHunger);
    this.selectedFood = data.player.selectedFood ?? 'apple';
    this.catRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.catRig.root.rotation.y = this.playerYaw;

    // Restore stats & quests
    if (data.stats) {
      this.harvestedTotal = data.stats.harvestedTotal ?? 0;
      this.plantedSaplings = data.stats.plantedSaplings ?? 0;
      this.woodGathered = data.stats.woodGathered ?? 0;
      this.stoneGathered = data.stats.stoneGathered ?? 0;
      this.ironGathered = data.stats.ironGathered ?? 0;
      this.leatherGathered = data.stats.leatherGathered ?? 0;
      this.monstersDefeated = data.stats.monstersDefeated ?? 0;
      this.bossesDefeated = data.stats.bossesDefeated ?? 0;
      this.trialTowerHighestCleared = data.stats.trialTowerMaxFloor ?? 0;
      this.observedNightWildlife = !!data.stats.observedNightWildlife;
      if (data.stats.detailedStats) {
        (Object.keys(this.playerStats) as Array<keyof PlayerStatistics>).forEach((k) => {
          const v = data.stats.detailedStats?.[k];
          if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
            this.playerStats[k] = Math.max(this.playerStats[k], v);
          }
        });
      }
      this.playerStats.highestLevel = Math.max(this.playerStats.highestLevel, this.level);
      this.playerStats.highestWorldTier = Math.max(this.playerStats.highestWorldTier, this.worldTier);
      this.playerStats.trialTowerMaxFloor = Math.max(
        this.playerStats.trialTowerMaxFloor,
        this.trialTowerHighestCleared,
      );
      saveLocalPlayerStats(this.playerStats);
    }
    if (data.skillMastery) {
      this.skillMasteryPoints = Math.max(0, data.skillMastery.points ?? 1);
      for (const spec of WARRIOR_SKILLS_CATALOG) {
        const sid = spec.id as WarriorSkillId;
        const savedRank = data.skillMastery.ranks?.[sid];
        this.skillRanks[sid] =
          typeof savedRank === 'number' && Number.isFinite(savedRank)
            ? THREE.MathUtils.clamp(Math.round(savedRank), 1, spec.maxRank)
            : 1;
      }
      const savedExtra = data.skillMastery.extraRanks;
      this.extraSkillRanks = {
        tidal_slash:
          typeof savedExtra?.tidal_slash === 'number' && Number.isFinite(savedExtra.tidal_slash)
            ? THREE.MathUtils.clamp(Math.round(savedExtra.tidal_slash), 1, 5)
            : 1,
        abyssal_vortex:
          typeof savedExtra?.abyssal_vortex === 'number' && Number.isFinite(savedExtra.abyssal_vortex)
            ? THREE.MathUtils.clamp(Math.round(savedExtra.abyssal_vortex), 1, 5)
            : 1,
      };
      const validIds = new Set<string>([
        'whirlwind',
        'vanguard_dash',
        'earthbreaker',
        'warcry',
        'tidal_slash',
        'abyssal_vortex',
      ]);
      const isAllowedSkill = (val: unknown): val is AnySkillId =>
        typeof val === 'string' && (validIds.has(val) || isSummonSkillId(val));
      const savedSlots = data.skillMastery.equippedSlots;
      if (Array.isArray(savedSlots) && savedSlots.length >= 4) {
        this.equippedSkillSlots = [
          isAllowedSkill(savedSlots[0]) ? savedSlots[0] : 'whirlwind',
          isAllowedSkill(savedSlots[1]) ? savedSlots[1] : 'vanguard_dash',
          isAllowedSkill(savedSlots[2]) ? savedSlots[2] : 'earthbreaker',
          isAllowedSkill(savedSlots[3]) ? savedSlots[3] : 'warcry',
        ];
      } else {
        this.equippedSkillSlots = ['whirlwind', 'vanguard_dash', 'earthbreaker', 'warcry'];
      }
    }
    this.advancementTier = data.advancementTier === 1 || data.advancementTier === 2 ? data.advancementTier : 0;
    this.capturedMonsters = Array.isArray(data.capturedMonsters)
      ? Array.from(new Set(data.capturedMonsters.filter((s): s is MonsterSpecies => Boolean(MONSTER_SUMMON_SKILLS[s]))))
      : [];
    this.unlockedMounts = Array.isArray(data.unlockedMounts)
      ? Array.from(new Set(data.unlockedMounts.filter((m): m is MountType => MOUNT_CATALOG.some((spec) => spec.id === m))))
      : [];
    if (data.proficiencies) {
      for (const spec of PROFICIENCY_CATALOG) {
        const saved = data.proficiencies[spec.id];
        if (saved && typeof saved.level === 'number' && saved.level >= 1) {
          this.proficiencies[spec.id] = {
            level: Math.max(1, Math.round(saved.level)),
            exp: Math.max(0, Math.round(saved.exp ?? 0)),
            nextExp: Math.max(60, Math.round(saved.nextExp ?? 60)),
          };
        }
      }
      this.recalcPlayerStats(false);
    }
    this.claimedQuests = new Set(data.claimedQuests || []);
    this.notifiedQuests = new Set(data.claimedQuests || []);
    this.ensureDailyQuestDate();
    if (data.dailyQuests && data.dailyQuests.dateKey === this.dailyQuestState.dateKey) {
      for (const spec of DAILY_QUESTS_CATALOG) {
        const savedVal = data.dailyQuests.progress?.[spec.id] ?? 0;
        const currVal = this.dailyQuestState.progress[spec.id] ?? 0;
        if (savedVal > currVal) {
          this.dailyQuestState.progress[spec.id] = savedVal;
        }
      }
      const mergedClaimed = new Set<DailyQuestId>([
        ...this.dailyQuestState.claimed,
        ...(data.dailyQuests.claimed || []),
      ]);
      this.dailyQuestState.claimed = Array.from(mergedClaimed);
      this.dailyQuestState.allClearClaimed =
        this.dailyQuestState.allClearClaimed || Boolean(data.dailyQuests.allClearClaimed);
      saveDailyQuestState(this.dailyQuestState);
    }

    // Restore environment
    if (data.environment && this.environment) {
      this.environment.setTimeOfDay(data.environment.timeOfDay ?? 9.5);
      if (this.environment.timePaused !== !!data.environment.timePaused) {
        this.environment.toggleTimePaused();
      }
      this.environment.setWeather(data.environment.weather ?? 'clear', true);
      if (this.environment.autoWeather !== !!data.environment.autoWeather) {
        this.environment.toggleAutoWeather();
      }
    }

    // Clear existing claimed land plots & restore saved plots
    for (const p of this.claimedPlots) this.scene.remove(p.group);
    this.claimedPlots = [];
    this.suppressedResourceIds = new Set(data.suppressedResourceIds || []);

    let maxPlotNum = 1;
    for (const p of data.claimedPlots || []) {
      const pm = p.id.match(/(\d+)$/);
      if (pm) maxPlotNum = Math.max(maxPlotNum, parseInt(pm[1], 10) + 1);
      const plot = createLandPlotVisual(p.id, p.x, p.z, p.radius || 6.5);
      this.claimedPlots.push(plot);
      this.scene.add(plot.group);
    }
    this.plotCounter = Math.max(this.plotCounter, maxPlotNum);

    // Restore placed modular housing tiles (per-piece independent records)
    let maxHouseNum = 1;
    for (const h of data.housing || []) {
      if (!isValidSavedTile(h)) continue;
      const m = h.id.match(/(\d+)$/);
      if (m) maxHouseNum = Math.max(maxHouseNum, parseInt(m[1], 10) + 1);
      const savedColor: HousingColorId =
        h.color && VALID_HOUSING_COLORS.includes(h.color) ? h.color : 'natural';
      const built = this.housingLib.createPlacedTile(
        h.id,
        h.kind,
        h.material,
        savedColor,
        h.gx,
        h.gz,
        h.level,
        h.edge ?? null,
        h.rotationStep,
        h.baseY,
        !!h.isDoorOpen,
        {},
        {
          customRotationY: typeof h.rotationY === 'number' ? h.rotationY : undefined,
          gridSnapped: h.gridSnapped ?? true,
          freeX: h.freeX,
          freeZ: h.freeZ,
          heightOffset: h.heightOffset ?? 0,
          durability: typeof h.durability === 'number' ? h.durability : undefined,
          ownerId: h.ownerId,
          farmSeed: h.farmSeed ?? null,
          farmProgress: h.farmProgress ?? 0,
          farmWatered: h.farmWatered ?? false,
        },
      );
      this.syncSingleTileLighting(built);
      this.placedHouses.push(built);
      this.scene.add(built.group);
    }
    this.housingCounter = Math.max(this.housingCounter, maxHouseNum);
    this.refreshAllSeamlessHousingNeighbors();

    // Suppress any natural resources covered by restored housing/plots so they never regrow
    for (const r of this.resources) {
      if (this.suppressedResourceIds.has(r.id)) {
        r.isDepleted = true;
        r.suppressedByHousing = true;
        r.activeVisual.visible = false;
        if (r.stumpVisual) r.stumpVisual.visible = false;
        if (r.saplingVisual) r.saplingVisual.visible = false;
      }
    }

    // Restore lanterns
    for (const l of data.lanterns || []) {
      const lantern = this.assets.createLanternPost(l.x, l.z);
      lantern.group.rotation.y = l.rotationY ?? 0;
      this.scene.add(lantern.group);
      this.lanterns.push({ x: l.x, z: l.z, ...lantern });
    }

    // Restore planted saplings
    for (const s of data.saplings || []) {
      const id = `sapling_${this.nodeCounter++}`;
      const node = this.assets.createTreeNode(id, s.kind, s.x, s.z, s.tier, s.scale, s.isDepleted);
      if (s.isDepleted) {
        node.regrowTimer = Math.max(1, s.regrowTimer);
      }
      this.resources.push(node);
      this.scene.add(node.group);
    }
    this.rebuildResourceSpatialGrid();

    this.lastSavedAt = data.savedAt;
    this.saveSummary = {
      savedAt: data.savedAt,
      worldTier: this.worldTier,
      level: this.level,
      housingCount: this.placedHouses.length,
      playerClass: this.playerClass,
    };
  }

  public loadSavedGame(silent = false): boolean {
    const data = loadGameFromStorage();
    if (!data) {
      if (!silent) {
        this.sound.playUiError();
        this.showBanner(
          tx('저장된 월드 데이터가 없습니다', 'No saved world data found', '保存されたワールドデータがありません'),
        );
      }
      return false;
    }
    this.applySaveData(data);
    if (!silent) {
      this.sound.unlock();
      this.sound.playCollectChime();
      this.showBanner(
        tx(
          `저장 데이터 불러오기 완료 (건축 타일 ${this.placedHouses.length}개 복원)`,
          `Save loaded (${this.placedHouses.length} building tiles restored)`,
          `セーブデータ読込完了（建築タイル ${this.placedHouses.length}個復元）`,
        ),
      );
    }
    this.emitHudSnapshot();
    return true;
  }

  public resetWorldAndClearSave(): void {
    clearSavedGame();
    this.exitHousingMode();

    for (const h of this.placedHouses) this.scene.remove(h.group);
    this.placedHouses = [];
    for (const p of this.claimedPlots) this.scene.remove(p.group);
    this.claimedPlots = [];
    this.suppressedResourceIds.clear();
    for (const l of this.lanterns) this.scene.remove(l.group);
    this.lanterns = [];
    for (const r of this.resources) this.scene.remove(r.group);
    this.resources = [];
    for (const m of this.monsters) {
      m.hpBar?.dispose();
      this.scene.remove(m.group);
    }
    this.monsters = [];

    this.worldTier = 1;
    this.frontierRingRadius = WORLD_TIERS[0].radius;
    this.targetFrontierRadius = WORLD_TIERS[0].radius;
    this.frontierRingMesh.scale.setScalar(this.frontierRingRadius);
    const monolith = this.landmarks.find((l) => l.kind === 'frontier_stone');
    if (monolith) {
      const my = getTerrainHeight(0, -31.5);
      monolith.x = 0;
      monolith.y = my;
      monolith.z = -31.5;
      monolith.group.position.set(0, my, -31.5);
    }

    this.inventory = {
      wood: 3,
      stone: 2,
      iron: 0,
      crystal: 0,
      leather: 0,
      fang: 0,
      essence: 0,
      water_jewel: 0,
      flame_stone: 0,
      potion: 1,
      apple: 2,
      berry: 2,
      mushroom: 0,
      honey: 0,
      coconut: 0,
      cactus_fruit: 0,
      carrot: 0,
      meat: 0,
      wheat: 0,
      carrot_soup: 0,
      berry_jam: 0,
      honey_wheat_bread: 0,
      grilled_skewer: 0,
      royal_steak: 0,
      carrot_seed: 2,
      berry_seed: 2,
      wheat_seed: 2,
      workbench: 0,
      cooking_counter: 0,
    };
    this.hunger = this.maxHunger;
    this.selectedFood = 'apple';
    this.starvationTickTimer = 0;
    const clsReset = getClassSpec(this.playerClass);
    this.upgrades = { toolLevel: 1, bootsLevel: 1, armorLevel: 1 };
    this.ownedWeapons = [clsReset.starterWeapon];
    this.equippedWeapon = clsReset.starterWeapon;
    this.ownedArmors = [clsReset.starterArmor];
    this.equippedArmor = clsReset.starterArmor;
    this.equippedJewels = Array.from({ length: JEWEL_SOCKET_COUNT }, () => null);
    this.hotbarSlots = getDefaultHotbarForClass(clsReset.id);
    this.catRig.setClass(clsReset.id);
    this.catRig.setEquippedWeapon(this.equippedWeapon);
    this.catRig.setEquippedArmor(this.equippedArmor);
    this.recalcPlayerStats(true);

    this.level = 1;
    this.exp = 0;
    this.nextExp = 40;
    this.harvestedTotal = 0;
    this.plantedSaplings = 0;
    this.woodGathered = 0;
    this.stoneGathered = 0;
    this.ironGathered = 0;
    this.leatherGathered = 0;
    this.monstersDefeated = 0;
    this.bossesDefeated = 0;
    this.observedNightWildlife = false;
    this.skillMasteryPoints = 1;
    this.skillRanks = { whirlwind: 1, vanguard_dash: 1, earthbreaker: 1, warcry: 1 };
    this.extraSkillRanks = { tidal_slash: 1, abyssal_vortex: 1 };
    this.equippedSkillSlots = ['whirlwind', 'vanguard_dash', 'earthbreaker', 'warcry'];
    this.skillCooldowns = { whirlwind: 0, vanguard_dash: 0, earthbreaker: 0, warcry: 0 };
    this.extraSkillCooldowns = { tidal_slash: 0, abyssal_vortex: 0 };
    this.summonCooldowns = {};
    this.advancementTier = 0;
    this.capturedMonsters = [];
    this.unlockedMounts = [];
    this.clearSoulWisps();
    this.clearActiveSummons();
    this.activeSkillAnim = null;
    this.skillAnimTimer = 0;
    this.warcryBuffRemaining = 0;
    this.inWaterfallCavern = false;
    this.waterfallDwellTimer = 0;
    this.waveDropBossId = null;
    this.waveDropIntroEvent = null;
    this.activeWaveDropPattern = null;
    this.clearBossHazards();
    this.proficiencies = {
      combat: { level: 1, exp: 0, nextExp: 60 },
      logging: { level: 1, exp: 0, nextExp: 60 },
      mining: { level: 1, exp: 0, nextExp: 60 },
      craft: { level: 1, exp: 0, nextExp: 60 },
    };
    this.recalcPlayerStats(true);
    this.claimedQuests.clear();
    this.notifiedQuests.clear();

    this.playerX = 0;
    this.playerZ = 6.2;
    this.playerY = getTerrainHeight(0, 6.2);
    this.playerYaw = Math.PI;
    this.velX = 0;
    this.velY = 0;
    this.velZ = 0;
    this.catRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.catRig.root.rotation.y = this.playerYaw;

    this.spawnTierResources(1);
    this.lastSavedAt = null;
    this.saveSummary = null;
    this.showBanner(
      tx(
        '저장 데이터를 초기화하고 새로운 월드를 시작했습니다',
        'Save cleared and started a fresh world',
        'セーブを初期化して新しいワールドを開始しました',
      ),
    );
    this.emitHudSnapshot();
  }

  public exportSaveJson(): string {
    return JSON.stringify(this.buildSavePayload(), null, 2);
  }

  public importSaveJson(raw: string): boolean {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!isValidSaveData(parsed)) {
        this.sound.playUiError();
        this.showBanner(
          tx('올바르지 않은 저장 파일 형식입니다', 'Invalid save file format', '無効なセーブファイル形式です'),
        );
        return false;
      }
      saveGameToStorage(parsed);
      this.applySaveData(parsed);
      this.sound.unlock();
      this.sound.playQuestComplete();
      this.showBanner(
        tx(
          `백업 불러오기 완료 (건축 타일 ${this.placedHouses.length}개 복원)`,
          `Backup imported (${this.placedHouses.length} building tiles restored)`,
          `バックアップ読込完了（建築タイル ${this.placedHouses.length}個復元）`,
        ),
      );
      this.emitHudSnapshot();
      return true;
    } catch {
      this.sound.playUiError();
      this.showBanner(
        tx('저장 파일을 읽는 중 오류가 발생했습니다', 'Error reading save file', 'セーブファイルの読込中にエラーが発生しました'),
      );
      return false;
    }
  }

  // ---------------- INPUT HANDLING ----------------

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    document.addEventListener('fullscreenchange', this.handleFullscreenChange);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);

    const dom = this.renderer?.domElement;
    if (dom) {
      dom.addEventListener('pointerdown', this.handlePointerDown);
      window.addEventListener('pointermove', this.handlePointerMove);
      window.addEventListener('pointerup', this.handlePointerUp);
      window.addEventListener('pointercancel', this.handlePointerUp);
      dom.addEventListener('wheel', this.handleWheel, { passive: false });
      dom.addEventListener('contextmenu', this.handleContextMenu);
    }
  }

  private handleFullscreenChange = () => {
    this.isFullscreen = Boolean(document.fullscreenElement);
    this.emitHudSnapshot();
  };

  public setMobileMoveInput(right: number, forward: number, sprint: boolean): void {
    this.mobileMoveX = THREE.MathUtils.clamp(right, -1, 1);
    this.mobileMoveZ = THREE.MathUtils.clamp(forward, -1, 1);
    this.mobileSprint = sprint;
  }

  private toggleCreativeFlight(): void {
    if (this.gameMode !== 'creative') return;
    this.isFlying = !this.isFlying;
    this.mobileFlyDir = 0;
    if (this.isFlying) {
      this.isGrounded = false;
      this.isSwimming = false;
      this.velY = Math.max(this.velY, 3.6);
      this.sound.playJump();
      this.particles.spawnRing(this.playerX, this.playerY + 0.12, this.playerZ, 0x38bdf8, 2.1);
      this.spawnFeedback(
        tx(
          '비행 모드 ON · Space 상승 / Ctrl 하강',
          'Flight Mode ON · Space Ascend / Ctrl Descend',
          '飛行モード ON · Space 上昇 / Ctrl 下降',
        ),
        '#7dd3fc',
        this.playerX,
        this.playerY + 2.2,
        this.playerZ,
      );
    } else {
      this.spawnFeedback(
        tx('비행 모드 OFF', 'Flight Mode OFF', '飛行モード OFF'),
        '#cbd5e1',
        this.playerX,
        this.playerY + 2.0,
        this.playerZ,
      );
    }
    this.emitHudSnapshot();
  }

  public setMobileFlyDir(dir: -1 | 0 | 1): void {
    this.mobileFlyDir = dir;
  }

  public triggerMobileJump(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.gameMode === 'creative' && this.housingMode === 'off') {
      const nowMs = performance.now();
      if (nowMs - this.lastJumpTapMs <= 340) {
        this.lastJumpTapMs = 0;
        this.toggleCreativeFlight();
        return;
      }
      this.lastJumpTapMs = nowMs;
      if (this.isFlying) return;
    }
    this.jumpBufferTimer = 0.16;
  }

  public triggerMobileAction(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.housingMode === 'placing' || this.housingMode === 'moving') {
      this.confirmHousingPlacement();
    } else {
      this.performInteractOrGather();
    }
  }

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handlePointerLockChange = () => {
    const dom = this.renderer?.domElement;
    const lockedNow = Boolean(dom && document.pointerLockElement === dom);
    if (this.pointerLockActive && !lockedNow) {
      this.pointerLockActive = false;
      if (this.cameraLocked) {
        this.cameraLocked = false;
        this.isDraggingCamera = false;
        this.activeCamPointerId = null;
        this.emitHudSnapshot();
      }
    } else if (lockedNow) {
      this.pointerLockActive = true;
    }
  };

  private handlePointerLockError = () => {
    this.pointerLockActive = false;
  };

  private handleBlur = () => {
    this.heldKeys.clear();
    this.ctrlDownWithoutCombo = false;
    this.mobileMoveX = 0;
    this.mobileMoveZ = 0;
    this.mobileSprint = false;
    this.mobileFlyDir = 0;
    this.isDraggingCamera = false;
    this.activeCamPointerId = null;
    this.activePointers.clear();
    this.pinchLastDist = 0;
    if (this.cameraLocked) {
      this.setCameraLocked(false, true);
    }
  };

  private handleResize = () => {
    if (!this.renderer) return;
    const isMobile = /Mobi|Android|iPhone|iPad|Tablet/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
    const baseDpr = this.isSoftwareGl ? 0.85 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.2 : 1.35);
    const targetDpr = THREE.MathUtils.clamp(baseDpr * this.settings.resolutionScale, 0.55, 1.5);
    this.renderer.setPixelRatio(targetDpr);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(h, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      (e.target instanceof HTMLElement && e.target.isContentEditable)
    ) {
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS' && !this.isFlying) {
      e.preventDefault();
      if (this.ctrlDownWithoutCombo && performance.now() - this.ctrlLockToggledAt < 900) {
        this.setCameraLocked(!this.cameraLocked, true);
        this.ctrlDownWithoutCombo = false;
      }
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.saveGame(false);
      }
      return;
    }

    if (e.ctrlKey && e.code !== 'ControlLeft' && e.code !== 'ControlRight') {
      this.ctrlDownWithoutCombo = false;
    }

    if (e.code === 'F2') {
      e.preventDefault();
      this.toggleFullscreen();
      return;
    }

    if (e.code === 'F5') {
      e.preventDefault();
      if (this.phase === 'playing') {
        this.cycleCameraMode();
      }
      return;
    }

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }

    if (this.phase === 'title') {
      return;
    }

    if (e.code === 'Escape') {
      if (this.cameraLocked) {
        this.setCameraLocked(false, true);
      }
      if (this.phase === 'playing' && this.housingMode !== 'off') {
        if (this.housingMode === 'moving') {
          this.cancelMovingSelectedHouse();
        } else {
          this.exitHousingMode();
        }
        return;
      }
      this.setPhase(this.phase === 'playing' ? 'paused' : 'playing');
      return;
    }

    if (this.phase !== 'playing') return;

    const alreadyHeld = this.heldKeys.has(e.code);
    this.heldKeys.add(e.code);

    if (!alreadyHeld) {
      this.sound.unlock();
      if ((e.code === 'ControlLeft' || e.code === 'ControlRight') && !this.isFlying) {
        e.preventDefault();
        this.ctrlLockToggledAt = performance.now();
        this.ctrlDownWithoutCombo = true;
        this.toggleCameraLock();
      } else if (e.code === 'KeyH') {
        this.toggleHousingMode();
      } else if (e.code === 'KeyK') {
        if (this.cameraLocked) this.setCameraLocked(false, true);
        this.callbacks.onToggleMastery?.();
      } else if (e.code === 'KeyR') {
        if (this.housingMode !== 'off') {
          this.rotateHousingPreview(e.shiftKey ? -1 : 1);
        } else {
          this.activateSkillSlot(2);
        }
      } else if (e.code === 'KeyG' && this.housingMode !== 'off') {
        this.toggleGridSnap();
      } else if (e.code === 'KeyV' && this.housingMode !== 'off') {
        this.toggleFreeRotate();
      } else if (e.code === 'KeyC' && this.housingMode === 'edit' && this.selectedHouseId) {
        this.duplicateSelectedHouse();
      } else if (e.code === 'KeyC' && this.housingMode === 'off' && this.playerClass === 'summoner' && this.activeSummons.length > 0) {
        this.dismissSummon();
      } else if (e.code === 'BracketLeft' && this.housingMode !== 'off') {
        this.adjustHousingHeight(-0.25);
      } else if (e.code === 'BracketRight' && this.housingMode !== 'off') {
        this.adjustHousingHeight(0.25);
      } else if ((e.code === 'Delete' || e.code === 'Backspace') && this.housingMode === 'edit' && this.selectedHouseId) {
        this.demolishSelectedHouse();
      } else if (e.code === 'Enter' && (this.housingMode === 'placing' || this.housingMode === 'moving')) {
        this.confirmHousingPlacement();
      } else if (e.code === 'Space') {
        if (this.gameMode === 'creative' && this.housingMode === 'off') {
          const nowMs = performance.now();
          if (nowMs - this.lastJumpTapMs <= 340) {
            this.lastJumpTapMs = 0;
            this.toggleCreativeFlight();
          } else {
            this.lastJumpTapMs = nowMs;
            if (!this.isFlying) {
              this.jumpBufferTimer = 0.13;
            }
          }
        } else {
          this.jumpBufferTimer = 0.13;
        }
      } else if (e.code === 'KeyF') {
        if (this.housingMode === 'placing' || this.housingMode === 'moving') {
          this.confirmHousingPlacement();
        } else {
          this.performInteractOrGather();
        }
      } else if (e.code === 'KeyQ' && this.housingMode === 'off') {
        this.activateSkillSlot(0);
      } else if (e.code === 'KeyE') {
        if (this.housingMode === 'placing' || this.housingMode === 'moving') {
          this.confirmHousingPlacement();
        } else if (this.housingMode === 'off') {
          this.activateSkillSlot(1);
        }
      } else if (e.code === 'KeyT' && this.housingMode === 'off') {
        this.activateSkillSlot(3);
      } else if (e.code === 'Tab') {
        e.preventDefault();
        this.cycleEquippedWeapon();
      } else if (e.code === 'KeyI') {
        if (this.cameraLocked) this.setCameraLocked(false, true);
        this.callbacks.onOpenWorkshop('inventory');
      } else if (e.code === 'KeyJ') {
        if (this.cameraLocked) this.setCameraLocked(false, true);
        this.callbacks.onToggleQuestLog?.();
      } else if (e.code === 'KeyB') {
        if (this.cameraLocked) this.setCameraLocked(false, true);
        this.callbacks.onToggleEmoteWheel?.();
      } else if (e.code === 'KeyM') {
        if (this.cameraLocked) this.setCameraLocked(false, true);
        this.callbacks.onToggleWorldMap?.();
      } else if (e.code === 'KeyY') {
        this.toggleMount();
      } else if (e.code === 'Digit1') {
        this.activateHotbarSlot(0);
      } else if (e.code === 'Digit2') {
        this.activateHotbarSlot(1);
      } else if (e.code === 'Digit3') {
        this.activateHotbarSlot(2);
      } else if (e.code === 'Digit4') {
        this.activateHotbarSlot(3);
      } else if (e.code === 'Digit5') {
        this.activateHotbarSlot(4);
      } else if (e.code === 'Digit6') {
        this.activateHotbarSlot(5);
      } else if (e.code === 'Digit7') {
        this.activateHotbarSlot(6);
      } else if (e.code === 'Digit8') {
        this.activateHotbarSlot(7);
      } else if (e.code === 'Digit9') {
        this.activateHotbarSlot(8);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
    if (e.code === 'ControlLeft' || e.code === 'ControlRight') {
      this.ctrlDownWithoutCombo = false;
    }
  };

  private handleWorldClickAtNdc(ndcX: number, ndcY: number): void {
    if (this.phase !== 'playing' || !this.renderer) return;
    _rayMouse.set(ndcX, ndcY);
    this.raycaster.setFromCamera(_rayMouse, this.camera);

    // In Housing placing/moving mode: left-click confirms placement!
    if (this.housingMode === 'placing' || this.housingMode === 'moving') {
      this.lastHoverNdcX = ndcX;
      this.lastHoverNdcY = ndcY;
      this.hasHoveredTerrain = true;
      this.confirmHousingPlacement();
      return;
    }

    // If holding food in hand, clicking on screen eats the food with eating animation!
    if (this.heldFoodMode && this.housingMode === 'off') {
      this.eatFood(this.selectedFood);
      return;
    }

    // In Housing edit mode: clicking any placed structure selects it for move/rotate/style/demolish!
    if (this.housingMode === 'edit') {
      const houseMeshes: THREE.Object3D[] = [];
      for (const h of this.placedHouses) {
        houseMeshes.push(...h.hitMeshes);
      }
      const houseHits = this.raycaster.intersectObjects(houseMeshes, false);
      if (houseHits.length > 0) {
        const hid = houseHits[0].object.userData?.housingId as string | undefined;
        if (hid) {
          this.selectHouse(hid);
          return;
        }
      }
      this.selectHouse(null);
      return;
    }

    const candidateMeshes: THREE.Object3D[] = [];
    for (const m of this.monsters) {
      if (!m.isDead && m.group.visible && Math.hypot(m.x - this.playerX, m.z - this.playerZ) <= m.interactRadius + 2.5) {
        candidateMeshes.push(...m.hitMeshes);
      }
    }
    for (const n of this.resources) {
      if (!n.isDepleted && Math.hypot(n.x - this.playerX, n.z - this.playerZ) <= n.interactRadius + 2.2) {
        candidateMeshes.push(...n.hitMeshes);
      }
    }
    for (const h of this.placedHouses) {
      if (!h.group.visible) continue;
      if (
        (isInteractiveDoorKind(h.kind) ||
          h.kind === 'workbench' ||
          h.kind === 'cooking_counter' ||
          h.kind === 'farm_plot') &&
        Math.hypot(h.x - this.playerX, h.z - this.playerZ) <= 4.4 &&
        Math.abs(h.y - this.playerY) <= 2.8
      ) {
        candidateMeshes.push(...h.hitMeshes);
      }
    }
    for (const wd of this.worldDoors) {
      const doorY = wd.y ?? this.playerY;
      if (Math.hypot(wd.x - this.playerX, wd.z - this.playerZ) <= 4.4 && Math.abs(doorY - this.playerY) <= 2.6) {
        candidateMeshes.push(wd.pivot);
      }
    }

    const hits = this.raycaster.intersectObjects(candidateMeshes, true);
    if (hits.length > 0) {
      let curObj: THREE.Object3D | null = hits[0].object;
      let worldDoorId: string | undefined;
      while (curObj) {
        if (typeof curObj.userData?.worldDoorId === 'string') {
          worldDoorId = curObj.userData.worldDoorId as string;
          break;
        }
        curObj = curObj.parent;
      }
      if (worldDoorId) {
        this.toggleWorldDoor(worldDoorId);
        return;
      }
      const housingId = hits[0].object.userData?.housingId as string | undefined;
      if (housingId) {
        const targetTile = this.placedHouses.find((h) => h.id === housingId);
        if (targetTile && Math.hypot(targetTile.x - this.playerX, targetTile.z - this.playerZ) <= 4.4) {
          if (isInteractiveDoorKind(targetTile.kind)) {
            this.toggleDoorTile(targetTile.id);
            return;
          }
          if (
            targetTile.kind === 'workbench' ||
            targetTile.kind === 'cooking_counter' ||
            targetTile.kind === 'farm_plot'
          ) {
            this.hitMineableHousingTile(targetTile);
            return;
          }
        }
      }
      const monsterId = hits[0].object.userData?.monsterId;
      if (monsterId) {
        const targetMonster = this.monsters.find((m) => m.id === monsterId);
        if (
          targetMonster &&
          !targetMonster.isDead &&
          targetMonster.group.visible &&
          Math.hypot(targetMonster.x - this.playerX, targetMonster.z - this.playerZ) <= targetMonster.interactRadius + 1.1
        ) {
          this.hitMonster(targetMonster);
          return;
        }
      }
      const nodeId = hits[0].object.userData?.nodeId;
      const target = this.resources.find((r) => r.id === nodeId);
      if (target && Math.hypot(target.x - this.playerX, target.z - this.playerZ) <= target.interactRadius + 0.8) {
        this.hitResourceNode(target);
        return;
      }
    }

    this.performInteractOrGather();
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (e.button === 2 && this.housingMode !== 'off') {
      if (this.housingMode === 'moving') {
        this.cancelMovingSelectedHouse();
      } else {
        this.exitHousingMode();
      }
      return;
    }

    if (this.cameraLocked && e.pointerType === 'mouse') {
      const dom = this.renderer?.domElement;
      if (dom && !this.pointerLockActive && typeof dom.requestPointerLock === 'function') {
        try {
          const maybePromise = dom.requestPointerLock() as unknown as Promise<void> | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // ignore
        }
      }
      if (e.button === 0 && dom) {
        if (this.pointerLockActive) {
          this.handleWorldClickAtNdc(0, 0);
        } else {
          const rect = dom.getBoundingClientRect();
          const ndcX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
          const ndcY = -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
          this.handleWorldClickAtNdc(ndcX, ndcY);
        }
      }
      return;
    }

    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      this.pinchLastDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      this.isDraggingCamera = false;
      this.activeCamPointerId = null;
      return;
    }

    if (this.activeCamPointerId === null) {
      this.activeCamPointerId = e.pointerId;
      this.isDraggingCamera = true;
      this.dragMovedDist = 0;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.phase !== 'playing') return;

    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch-to-zoom on touch screens
    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.pinchLastDist > 0) {
        const delta = this.pinchLastDist - dist;
        this.targetCameraDist = THREE.MathUtils.clamp(this.targetCameraDist + delta * 0.024, 3.8, 17.5);
      }
      this.pinchLastDist = dist;
      return;
    }

    if (this.cameraLocked && e.pointerType === 'mouse') {
      let dx = 0;
      let dy = 0;
      if (this.pointerLockActive) {
        dx = e.movementX || 0;
        dy = e.movementY || 0;
      } else {
        if (this.lastPointerX >= 0 && this.lastPointerY >= 0) {
          dx = e.clientX - this.lastPointerX;
          dy = e.clientY - this.lastPointerY;
        }
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
      const sensMult = this.settings.cameraSensitivity || 1.0;
      const sens = 0.0046 * sensMult;
      const pitchSens = 0.0038 * sensMult;
      this.cameraYaw -= dx * sens;
      this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * pitchSens, -0.95, 1.38);

      if (this.renderer && (this.housingMode === 'placing' || this.housingMode === 'moving')) {
        if (this.pointerLockActive) {
          this.lastHoverNdcX = 0;
          this.lastHoverNdcY = 0;
          this.hasHoveredTerrain = true;
          this.updateGhostTransformAndValidity();
        } else {
          const rect = this.renderer.domElement.getBoundingClientRect();
          if (
            e.clientX >= rect.left &&
            e.clientX <= rect.right &&
            e.clientY >= rect.top &&
            e.clientY <= rect.bottom
          ) {
            this.lastHoverNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            this.lastHoverNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            this.hasHoveredTerrain = true;
            this.updateGhostTransformAndValidity();
          }
        }
      }
      return;
    }

    // Continuously track terrain aim for translucent housing placement / relocation preview
    if (this.renderer && (this.housingMode === 'placing' || this.housingMode === 'moving')) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        this.lastHoverNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.lastHoverNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.hasHoveredTerrain = true;
        this.updateGhostTransformAndValidity();
      }
    }

    if (!this.isDraggingCamera || this.activeCamPointerId !== e.pointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.dragMovedDist += Math.hypot(dx, dy);
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    const sensMult = this.settings.cameraSensitivity || 1.0;
    const sens = (e.pointerType === 'touch' ? 0.0072 : 0.0058) * sensMult;
    const pitchSens = (e.pointerType === 'touch' ? 0.0055 : 0.0046) * sensMult;
    this.cameraYaw -= dx * sens;
    // Allow looking down to 1.38 rad (~79 deg) so 1st-person body view is crisp & natural
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * pitchSens, -0.95, 1.38);
  };

  private handlePointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.pinchLastDist = 0;
    }
    if (this.cameraLocked && e.pointerType === 'mouse') {
      return;
    }
    if (!this.isDraggingCamera || this.activeCamPointerId !== e.pointerId) return;
    this.isDraggingCamera = false;
    this.activeCamPointerId = null;

    const tapLimit = e.pointerType === 'touch' ? 13 : 7;
    if ((e.button === 0 || e.pointerType === 'touch') && this.dragMovedDist < tapLimit && this.phase === 'playing' && this.renderer) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.handleWorldClickAtNdc(ndcX, ndcY);
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing') return;
    e.preventDefault();
    if (e.shiftKey && (this.housingMode === 'placing' || this.housingMode === 'moving')) {
      this.rotateHousingPreview(e.deltaY > 0 ? 1 : -1);
      return;
    }
    this.targetCameraDist = THREE.MathUtils.clamp(this.targetCameraDist + e.deltaY * 0.006, 3.6, 15.5);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.running = false;
  };

  private handleContextRestored = () => {
    if (!this.disposed && !this.running) {
      this.startLoop();
    }
  };

  // ---------------- INTERACTION & GATHERING LOGIC ----------------

  private findNearestInteractable():
    | { type: 'soul_wisp'; wisp: SoulWispEntity }
    | { type: 'monster'; monster: WorldMonster }
    | { type: 'resource'; node: WorldResourceNode }
    | { type: 'landmark'; landmark: WorldLandmark }
    | { type: 'housing'; house: PlacedHousingTile }
    | { type: 'world_door'; door: WorldDoorHandle }
    | { type: 'cavern_exit' }
    | null {
    let bestDist = Infinity;
    let best:
      | { type: 'soul_wisp'; wisp: SoulWispEntity }
      | { type: 'monster'; monster: WorldMonster }
      | { type: 'resource'; node: WorldResourceNode }
      | { type: 'landmark'; landmark: WorldLandmark }
      | { type: 'housing'; house: PlacedHousingTile }
      | { type: 'world_door'; door: WorldDoorHandle }
      | { type: 'cavern_exit' }
      | null = null;

    if (this.inWaterfallCavern && this.waterfallCavernRig) {
      const ed = Math.hypot(
        this.waterfallCavernRig.exitPortalX - this.playerX,
        this.waterfallCavernRig.exitPortalZ - this.playerZ,
      );
      if (ed <= 2.95) {
        return { type: 'cavern_exit' };
      }
    }
    if (this.inVolcanoCavern && this.volcanoCavernRig) {
      const ed = Math.hypot(
        this.volcanoCavernRig.exitPortalX - this.playerX,
        this.volcanoCavernRig.exitPortalZ - this.playerZ,
      );
      if (ed <= 2.95) {
        return { type: 'cavern_exit' };
      }
    }

    if (this.playerClass === 'summoner' && this.soulWisps.length > 0) {
      let bestWispDist = Infinity;
      let bestWisp: SoulWispEntity | null = null;
      for (const w of this.soulWisps) {
        const wd = Math.hypot(w.x - this.playerX, w.z - this.playerZ);
        if (wd <= 4.8 && wd < bestWispDist) {
          bestWispDist = wd;
          bestWisp = w;
        }
      }
      if (bestWisp) {
        return { type: 'soul_wisp', wisp: bestWisp };
      }
    }

    const clsSpec = getClassSpec(this.playerClass);
    const activeWepSpec = this.getEquippedSpec();
    const combatRange = Math.max(activeWepSpec.attackRange ?? clsSpec.attackRange, 3.4);

    for (const m of this.monsters) {
      if (m.isDead || !m.group.visible) continue;
      const d = Math.hypot(m.x - this.playerX, m.z - this.playerZ);
      const effectiveRadius = Math.max(m.interactRadius, combatRange + m.radius * 0.45);
      if (d <= effectiveRadius && d < bestDist) {
        bestDist = d;
        best = { type: 'monster', monster: m };
      }
    }

    if (!this.inTrialDungeon && !this.inWaterfallCavern) {
      for (const lm of this.landmarks) {
        const d = Math.hypot(lm.x - this.playerX, lm.z - this.playerZ);
        if (d <= lm.interactRadius && d < bestDist) {
          bestDist = d;
          best = { type: 'landmark', landmark: lm };
        }
      }

      for (const wd of this.worldDoors) {
        const d = Math.hypot(wd.x - this.playerX, wd.z - this.playerZ);
        const dy = Math.abs((wd.y ?? this.playerY) - this.playerY);
        if (d <= 3.1 && dy <= 2.6 && d < bestDist) {
          bestDist = d;
          best = { type: 'world_door', door: wd };
        }
      }

      const nearNodes = this.resourceGrid.queryInto(this.playerX, this.playerZ, 6.0, this.nearbyResourceScratch);
      for (let i = 0; i < nearNodes.length; i++) {
        const n = nearNodes[i];
        const d = Math.hypot(n.x - this.playerX, n.z - this.playerZ);
        if (d <= n.interactRadius && d < bestDist) {
          bestDist = d;
          best = { type: 'resource', node: n };
        }
      }

      // Prioritize nearby interactive doors, workbenches, cooking counters & farm plots
      for (const h of this.placedHouses) {
        if (!h.group.visible) continue;
        const isPriorityInteract =
          isInteractiveDoorKind(h.kind) ||
          h.kind === 'workbench' ||
          h.kind === 'cooking_counter' ||
          h.kind === 'farm_plot';
        if (!isPriorityInteract) continue;
        const d = Math.hypot(h.x - this.playerX, h.z - this.playerZ);
        const dy = Math.abs(h.y - this.playerY);
        const reach = h.kind === 'farm_plot' ? 2.4 : 2.85;
        if (d <= reach && dy <= 2.4 && d < bestDist) {
          bestDist = d;
          best = { type: 'housing', house: h };
        }
      }

      // Only prompt generic housing tile editing via F if no resource/monster/landmark/door/station is closer
      if (!best) {
        for (const h of this.placedHouses) {
          if (!h.group.visible) continue;
          const d = Math.hypot(h.x - this.playerX, h.z - this.playerZ);
          const dy = Math.abs(h.y - this.playerY);
          if (d <= 2.9 && dy <= 2.6 && d < bestDist) {
            bestDist = d;
            best = { type: 'housing', house: h };
          }
        }
      }
    }

    return best;
  }

  private isNearPlacedWorkbench(): boolean {
    for (const h of this.placedHouses) {
      if (!h.group.visible || h.kind !== 'workbench') continue;
      if (
        Math.hypot(h.x - this.playerX, h.z - this.playerZ) <= 4.5 &&
        Math.abs(h.y - this.playerY) <= 2.8
      ) {
        return true;
      }
    }
    return false;
  }

  private hitMineableHousingTile(tile: PlacedHousingTile): void {
    if (this.gatherCooldown > 0) return;
    this.cancelEmote(true);
    this.heldFoodMode = false;
    this.eatAnimTimer = 0;
    this.catRig?.setHeldFood(null);

    this.playerYaw = Math.atan2(tile.x - this.playerX, tile.z - this.playerZ);
    const spec = this.getEquippedSpec();
    this.gatherCooldown = 0.36 / spec.swingSpeedMult;
    this.swingTimer = 1.0;

    tile.mineHits = (tile.mineHits ?? 0) + 1;
    tile.damageFlashTimer = 0.16;
    updateTileDamageVisual(tile, 0);
    this.sound.playStoneMine(false, tile.mineHits >= 3);
    this.particles.spawnBurst(tile.x, tile.y + 0.65, tile.z, 0xfde047, tile.mineHits >= 3 ? 20 : 8, 4.2);
    this.shakeIntensity = Math.max(this.shakeIntensity, tile.mineHits >= 3 ? 0.12 : 0.05);

    if (tile.mineHits < 3) {
      this.spawnFeedback(
        tx(
          `${tr(tile.label)} 회수 중 (${tile.mineHits}/3)`,
          `Packing ${tr(tile.label)} (${tile.mineHits}/3)`,
          `${tr(tile.label)} 回収中 (${tile.mineHits}/3)`,
        ),
        '#fde68a',
        tile.x,
        tile.y + 1.65,
        tile.z,
      );
      this.emitHudSnapshot();
      return;
    }

    const idx = this.placedHouses.findIndex((item) => item.id === tile.id);
    if (idx === -1) return;
    if (tile.kind === 'farm_plot' && (tile.farmProgress ?? 0) >= 1 && tile.farmSeed) {
      this.harvestFarmPlot(tile);
    }

    this.scene.remove(tile.group);
    this.placedHouses.splice(idx, 1);
    if (this.selectedHouseId === tile.id) {
      this.selectedHouseId = null;
      this.updateSelectedHouseHighlight();
    }
    this.refreshAllSeamlessHousingNeighbors();

    if (tile.kind === 'workbench' || tile.kind === 'cooking_counter') {
      this.inventory[tile.kind] = (this.inventory[tile.kind] ?? 0) + 1;
      this.sound.playCollectChime();
      this.spawnFeedback(
        tx(
          `${tr(tile.label)} 인벤토리에 들어옴! (가방 우클릭 → 설치)`,
          `${tr(tile.label)} added to Bag! (Right-click in Bag to place)`,
          `${tr(tile.label)} をバッグに回収！（バッグ右クリックで設置）`,
        ),
        '#38bdf8',
        tile.x,
        tile.y + 1.9,
        tile.z,
      );
    } else if (tile.kind === 'farm_plot') {
      this.inventory.wood += 2;
      this.inventory.stone += 1;
      this.sound.playCollectChime();
      this.spawnFeedback(
        tx(
          '경작 토지 해체 · 원목 2 · 석재 1 반환',
          'Farm Plot dismantled · +2 Wood · +1 Stone',
          '耕作地を解体 · 原木2 · 石材1返却',
        ),
        '#fde68a',
        tile.x,
        tile.y + 1.9,
        tile.z,
      );
    }
    this.playerStats.housingRemoved += 1;
    this.mpClient?.sendHousingDelete(tile.id);
    this.saveGame(true);
    this.emitHudSnapshot();
  }

  private interactFarmPlot(tile: PlacedHousingTile): void {
    if (tile.kind !== 'farm_plot') return;
    if (tile.farmSeed && (tile.farmProgress ?? 0) >= 1) {
      this.harvestFarmPlot(tile);
      return;
    }
    if (!tile.farmSeed) {
      const availableSeed =
        this.gameMode === 'creative'
          ? SEED_CATALOG[0]
          : SEED_CATALOG.find((s) => (this.inventory[s.id] ?? 0) > 0);
      if (!availableSeed) {
        this.sound.playUiError();
        this.spawnFeedback(
          tx(
            '심을 씨앗이 없습니다 (당근·베리·나무 채집 시 획득)',
            'No seeds to plant (found by gathering carrots, berries, or trees)',
            '植える種がありません（ニンジン・ベリー・木から入手）',
          ),
          '#f87171',
          tile.x,
          tile.y + 1.35,
          tile.z,
        );
        return;
      }
      if (this.gameMode !== 'creative') {
        this.inventory[availableSeed.id] = Math.max(0, (this.inventory[availableSeed.id] ?? 0) - 1);
      }
      tile.farmSeed = availableSeed.id;
      tile.farmProgress = 0;
      tile.farmWatered = Boolean(this.environment?.isRaining());
      updateFarmPlotVisual(tile);
      this.sound.playPlantOrPlace();
      this.particles.spawnBurst(tile.x, tile.y + 0.35, tile.z, 0x84cc16, 14, 3.2);
      this.spawnFeedback(
        tx(
          `${tr(availableSeed.name)} 파종 완료!`,
          `Planted ${tr(availableSeed.name)}!`,
          `${tr(availableSeed.name)} を植えました！`,
        ),
        '#86efac',
        tile.x,
        tile.y + 1.35,
        tile.z,
      );
      this.gainExp(6);
      this.playerStats.seedsPlanted += 1;
      this.recordDailyProgress('daily_build_or_plant', 1);
      this.broadcastHousingTile(tile);
      this.saveGame(true);
      this.emitHudSnapshot();
      return;
    }
    if (!tile.farmWatered) {
      tile.farmWatered = true;
      this.playerStats.cropsWatered += 1;
      updateFarmPlotVisual(tile);
      this.sound.playWaterSplash(0.75);
      this.particles.spawnBurst(tile.x, tile.y + 0.45, tile.z, 0x38bdf8, 16, 3.5);
      this.spawnFeedback(
        tx('물 주기 완료! (성장 속도 2.1배)', 'Watered! (2.1x growth)', '水やり完了！（成長速度2.1倍）'),
        '#38bdf8',
        tile.x,
        tile.y + 1.35,
        tile.z,
      );
      this.broadcastHousingTile(tile);
      this.saveGame(true);
      this.emitHudSnapshot();
      return;
    }
    const pct = Math.round((tile.farmProgress ?? 0) * 100);
    const seedSpec = SEED_CATALOG.find((s) => s.id === tile.farmSeed);
    const cropFoodSpec = seedSpec ? FOOD_CATALOG.find((f) => f.id === seedSpec.harvestFoodId) : null;
    const cropLabel = cropFoodSpec ? tr(cropFoodSpec.shortLabel) : tx('작물', 'Crop', '作物');
    this.spawnFeedback(
      tx(`${cropLabel} 성장 중 (${pct}%)`, `${cropLabel} growing (${pct}%)`, `${cropLabel} 成長中 (${pct}%)`),
      '#bef264',
      tile.x,
      tile.y + 1.35,
      tile.z,
    );
  }

  public plantSeedOnFarm(tileId: string, seedId: SeedId): boolean {
    const tile = this.placedHouses.find((h) => h.id === tileId && h.kind === 'farm_plot');
    if (!tile || tile.farmSeed) return false;
    if (this.gameMode !== 'creative' && (this.inventory[seedId] ?? 0) <= 0) {
      this.sound.playUiError();
      this.showBanner(tx('보유한 씨앗이 부족합니다', 'Not enough seeds', '所持している種が不足しています'));
      return false;
    }
    const spec = SEED_CATALOG.find((s) => s.id === seedId);
    if (!spec) return false;
    if (this.gameMode !== 'creative') {
      this.inventory[seedId] = Math.max(0, (this.inventory[seedId] ?? 0) - 1);
    }
    tile.farmSeed = seedId;
    tile.farmProgress = 0;
    tile.farmWatered = Boolean(this.environment?.isRaining());
    this.playerStats.seedsPlanted += 1;
    updateFarmPlotVisual(tile);
    this.sound.playPlantOrPlace();
    this.particles.spawnBurst(tile.x, tile.y + 0.35, tile.z, 0x84cc16, 14, 3.2);
    this.spawnFeedback(
      tx(`${tr(spec.name)} 파종!`, `Planted ${tr(spec.name)}!`, `${tr(spec.name)} 播種！`),
      '#86efac',
      tile.x,
      tile.y + 1.35,
      tile.z,
    );
    this.broadcastHousingTile(tile);
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public waterFarmTile(tileId: string): boolean {
    const tile = this.placedHouses.find((h) => h.id === tileId && h.kind === 'farm_plot');
    if (!tile || !tile.farmSeed || tile.farmWatered) return false;
    tile.farmWatered = true;
    this.playerStats.cropsWatered += 1;
    updateFarmPlotVisual(tile);
    this.sound.playWaterSplash(0.75);
    this.particles.spawnBurst(tile.x, tile.y + 0.45, tile.z, 0x38bdf8, 16, 3.5);
    this.spawnFeedback(
      tx('물 주기 완료!', 'Watered!', '水やり完了！'),
      '#38bdf8',
      tile.x,
      tile.y + 1.35,
      tile.z,
    );
    this.broadcastHousingTile(tile);
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  private harvestFarmPlot(tile: PlacedHousingTile): boolean {
    if (tile.kind !== 'farm_plot' || !tile.farmSeed) return false;
    const spec = SEED_CATALOG.find((s) => s.id === tile.farmSeed);
    const cropFood = spec?.harvestFoodId ?? 'carrot';
    const cropFoodSpec = FOOD_CATALOG.find((f) => f.id === cropFood);
    const cropAmt = spec
      ? spec.harvestMin + Math.floor(Math.random() * (spec.harvestMax - spec.harvestMin + 1))
      : 3;
    const seedAmt = 2;
    this.inventory[cropFood] = (this.inventory[cropFood] ?? 0) + cropAmt;
    this.inventory[tile.farmSeed] = (this.inventory[tile.farmSeed] ?? 0) + seedAmt;
    this.harvestedTotal += 1;
    this.playerStats.cropsHarvested += 1;

    tile.farmSeed = null;
    tile.farmProgress = 0;
    tile.farmWatered = false;
    updateFarmPlotVisual(tile);

    this.sound.playCollectChime();
    this.particles.spawnRing(tile.x, tile.y + 0.25, tile.z, 0xfacc15, 1.9);
    this.particles.spawnBurst(tile.x, tile.y + 0.65, tile.z, 0x4ade80, 18, 4.0);
    const cropLabel = cropFoodSpec ? tr(cropFoodSpec.shortLabel) : tx('작물', 'Crop', '作物');
    this.spawnFeedback(
      tx(
        `수확! ${cropLabel} +${cropAmt} · 씨앗 +${seedAmt}`,
        `Harvest! ${cropLabel} +${cropAmt} · Seeds +${seedAmt}`,
        `収穫！ ${cropLabel} +${cropAmt} · 種 +${seedAmt}`,
      ),
      '#fde047',
      tile.x,
      tile.y + 1.6,
      tile.z,
    );
    this.gainExp(14);
    this.gainProficiencyExp('logging', 14);
    this.recordDailyProgress('daily_harvest_food', cropAmt);
    this.broadcastHousingTile(tile);
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public harvestFarmTile(tileId: string): boolean {
    const tile = this.placedHouses.find((h) => h.id === tileId && h.kind === 'farm_plot');
    if (!tile || (tile.farmProgress ?? 0) < 1) return false;
    return this.harvestFarmPlot(tile);
  }

  private updateFarmPlots(dt: number): void {
    const isRain = Boolean(this.environment?.isRaining());
    let anyMatured = false;
    for (const h of this.placedHouses) {
      if (h.kind !== 'farm_plot' || !h.farmSeed) continue;
      if (isRain && !h.farmWatered) {
        h.farmWatered = true;
        updateFarmPlotVisual(h);
      }
      const cur = h.farmProgress ?? 0;
      if (cur >= 1) continue;
      const rate = (1 / 42) * (h.farmWatered ? 2.1 : 1.0);
      const next = Math.min(1, cur + rate * dt);
      h.farmProgress = next;
      updateFarmPlotVisual(h);
      if (cur < 1 && next >= 1) {
        anyMatured = true;
        this.particles.spawnBurst(h.x, h.y + 0.65, h.z, 0xfacc15, 14, 3.4);
        this.spawnFeedback(
          tx('작물이 다 자랐습니다! (F 수확)', 'Crops ready to harvest! (Press F)', '作物が育ちきりました！（Fで収穫）'),
          '#facc15',
          h.x,
          h.y + 1.5,
          h.z,
        );
      }
    }
    if (anyMatured) {
      this.pendingHudEmit = true;
    }
  }

  public cookRecipe(recipeId: CookingRecipeId): boolean {
    const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    if (this.gameMode !== 'creative') {
      for (const [k, need] of Object.entries(recipe.ingredients) as Array<[FoodId, number]>) {
        if ((this.inventory[k] ?? 0) < (need ?? 0)) {
          this.sound.playUiError();
          this.showBanner(
            tx(
              `[${tr(recipe.name)}] 조리 재료가 부족합니다`,
              `Not enough ingredients for [${tr(recipe.name)}]`,
              `[${tr(recipe.name)}] の調理素材が不足しています`,
            ),
          );
          return false;
        }
      }
      for (const [k, need] of Object.entries(recipe.ingredients) as Array<[FoodId, number]>) {
        this.inventory[k] = Math.max(0, (this.inventory[k] ?? 0) - (need ?? 0));
      }
    }
    this.inventory[recipe.foodId] = (this.inventory[recipe.foodId] ?? 0) + 1;
    this.playerStats.dishesCooked += 1;
    this.sound.playCollectChime();
    this.particles.spawnBurst(this.playerX, this.playerY + 1.25, this.playerZ, 0xfb923c, 18, 4.0);
    this.spawnFeedback(
      tx(`조리 완료! ${tr(recipe.name)} ×1`, `Cooked! ${tr(recipe.name)} ×1`, `料理完了！ ${tr(recipe.name)} ×1`),
      recipe.accentHex,
      this.playerX,
      this.playerY + 2.15,
      this.playerZ,
    );
    this.gainExp(16);
    this.gainProficiencyExp('craft', 18);
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  private performInteractOrGather(): void {
    this.cancelEmote(true);
    const nearest = this.findNearestInteractable();
    if (!nearest) {
      if (this.heldFoodMode) {
        this.eatFood(this.selectedFood);
        return;
      }
      if (this.gatherCooldown <= 0) {
        const spec = this.getEquippedSpec();
        this.swingTimer = 1.0;
        this.gatherCooldown = 0.36 / spec.swingSpeedMult;
        this.sound.playWoodChop(false);
      }
      return;
    }
    this.heldFoodMode = false;
    this.eatAnimTimer = 0;
    this.catRig?.setHeldFood(null);

    if (nearest.type === 'cavern_exit') {
      if (this.inWaterfallCavern) {
        this.exitWaterfallCavern(false);
      } else if (this.inVolcanoCavern) {
        this.exitVolcanoCavern(false);
      }
      return;
    }

    if (nearest.type === 'soul_wisp') {
      this.captureSoulWisp(nearest.wisp);
      return;
    }

    if (nearest.type === 'world_door') {
      this.toggleWorldDoor(nearest.door.id);
      return;
    }

    if (nearest.type === 'housing') {
      if (isInteractiveDoorKind(nearest.house.kind)) {
        this.toggleDoorTile(nearest.house.id);
        return;
      }
      if (nearest.house.kind === 'workbench') {
        this.callbacks.onOpenWorkshop('forge');
        return;
      }
      if (nearest.house.kind === 'cooking_counter') {
        this.callbacks.onOpenCooking?.();
        return;
      }
      if (nearest.house.kind === 'farm_plot') {
        this.interactFarmPlot(nearest.house);
        return;
      }
      if (nearest.house.durability < nearest.house.maxDurability) {
        this.repairHousingTile(nearest.house.id);
        return;
      }
      this.selectHouse(nearest.house.id);
      this.showBanner(
        tx(
          `[${tr(nearest.house.label)}] 선택됨 · 색상·자재 변경, 형태 전환, 이동, 수리, 철거가 가능합니다`,
          `Selected [${tr(nearest.house.label)}] · Change color/material, swap form, move, repair, or remove`,
          `[${tr(nearest.house.label)}] 選択中 · 色・素材変更、形状切替、移動、修理、撤去が可能`,
        ),
      );
      return;
    }

    if (nearest.type === 'monster') {
      const m = nearest.monster;
      // 1. 야생 동물 탈것 길들이기 상호작용 (F 먹이 주기)
      if (this.canTameWildMount(m)) {
        this.tameWildMount(m);
        return;
      }
      if (
        this.playerClass === 'summoner' &&
        m.hp <= m.maxHp * 0.5 &&
        !m.isTrialBoss &&
        m.species !== 'wave_drop_boss'
      ) {
        this.captureLiveWeakenedMonster(m);
        return;
      }
      this.hitMonster(m);
      return;
    }

    if (nearest.type === 'landmark') {
      const lm = nearest.landmark;
      if (lm.kind === 'workbench') {
        this.sound.playCollectChime();
        this.showBanner(
          tx(
            '모험가 모닥불입니다! 무기·도구·방어구 제작은 하우징(H → 5.가구)에서 [제작대](원목 2·석재 3)를 설치한 뒤 앞에서 이용하세요!',
            'Adventurer Campfire! Craft gear at a [Crafting Bench] (2 Wood · 3 Stone) placed via Housing (H → 5. Furniture).',
            '冒険者の焚き火です！装備の製作はハウジング（H→5.家具）から[製作台]（原木2・石材3）を設置してご利用ください！',
          ),
        );
      } else if (lm.kind === 'frontier_stone') {
        if (this.worldTier >= WORLD_TIERS.length) {
          this.showBanner(
            tx(
              '모든 월드 구역이 개방되었습니다! 자유롭게 채집하고 개척해보세요',
              'All world zones unlocked! Explore and gather freely',
              'すべてのワールドエリアが開放されました！自由に採集・開拓しましょう',
            ),
          );
        } else {
          const next = WORLD_TIERS[this.worldTier];
          const canAfford =
            this.inventory.wood >= next.unlockCost.wood &&
            this.inventory.stone >= next.unlockCost.stone &&
            this.inventory.iron >= next.unlockCost.iron;
          if (canAfford) {
            this.expandWorld();
          } else {
            this.callbacks.onOpenWorkshop('expand');
          }
        }
      } else if (lm.kind === 'signpost') {
        this.sound.playCollectChime();
        this.showBanner(
          tx(
            '이정표: 몬스터를 사냥해 가죽·송곳니·정수를 얻고, 북쪽 시련의 탑(1~10층)에 도전해보세요!',
            'Signpost: Hunt monsters for Leather, Fangs & Essence, then challenge the Northern Trial Tower!',
            '道標：モンスターを討伐して革・牙・精髄を集め、北の試練の塔に挑戦しましょう！',
          ),
        );
      } else if (lm.kind === 'trial_tower') {
        this.sound.playCollectChime();
        this.callbacks.onOpenTrialTower?.();
      }
      return;
    }

    const node = nearest.node;
    if (node.isDepleted) {
      const sec = Math.ceil(node.regrowTimer);
      this.spawnFeedback(
        node.isSapling
          ? tx(`묘목 성장 중 (${sec}초 남음)`, `Sapling growing (${sec}s)`, `苗木成長中 (${sec}秒)`)
          : tx(`자원 재생 중 (${sec}초 남음)`, `Respawning (${sec}s)`, `資源再生中 (${sec}秒)`),
        '#cbd5e1',
        node.x,
        node.y + 1.4,
        node.z,
      );
      return;
    }

    this.hitResourceNode(node);
  }

  // ---------------- CLASS SKILL MASTERY & PROFICIENCY SYSTEM ----------------

  private spawnProjectileTrail(
    fromX: number,
    fromY: number,
    fromZ: number,
    toX: number,
    toY: number,
    toZ: number,
    colorHex: number,
  ): void {
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const px = THREE.MathUtils.lerp(fromX, toX, t);
      const py = THREE.MathUtils.lerp(fromY, toY, t) + Math.sin(t * Math.PI) * 0.35;
      const pz = THREE.MathUtils.lerp(fromZ, toZ, t);
      this.particles.spawnBurst(px, py, pz, colorHex, i === steps ? 10 : 3, i === steps ? 4.2 : 1.6);
    }
    this.particles.spawnRing(toX, toY - 0.5, toZ, colorHex, 1.55);
  }

  private getSkillRank(skillId: AnySkillId): number {
    if (isSummonSkillId(skillId)) return 1;
    if (skillId === 'tidal_slash' || skillId === 'abyssal_vortex') {
      return this.extraSkillRanks[skillId] || 1;
    }
    return this.skillRanks[skillId] || 1;
  }

  private setSkillRank(skillId: AnySkillId, rank: number): void {
    if (isSummonSkillId(skillId)) return;
    if (skillId === 'tidal_slash' || skillId === 'abyssal_vortex') {
      this.extraSkillRanks[skillId] = rank;
    } else {
      this.skillRanks[skillId] = rank;
    }
  }

  private getSkillCooldown(skillId: AnySkillId): number {
    if (isSummonSkillId(skillId)) {
      return this.summonCooldowns[skillId] || 0;
    }
    if (skillId === 'tidal_slash' || skillId === 'abyssal_vortex') {
      return this.extraSkillCooldowns[skillId] || 0;
    }
    return this.skillCooldowns[skillId] || 0;
  }

  private setSkillCooldown(skillId: AnySkillId, value: number): void {
    if (isSummonSkillId(skillId)) {
      this.summonCooldowns[skillId] = value;
    } else if (skillId === 'tidal_slash' || skillId === 'abyssal_vortex') {
      this.extraSkillCooldowns[skillId] = value;
    } else {
      this.skillCooldowns[skillId] = value;
    }
  }

  public setEquippedSkillSlot(slotIndex: number, skillId: AnySkillId): boolean {
    if (slotIndex < 0 || slotIndex >= 4) return false;
    this.sound.unlock();
    const existingIdx = this.equippedSkillSlots.indexOf(skillId);
    if (existingIdx === slotIndex) return true;
    const prevInTarget = this.equippedSkillSlots[slotIndex];
    this.equippedSkillSlots[slotIndex] = skillId;
    if (existingIdx >= 0 && existingIdx < 4) {
      this.equippedSkillSlots[existingIdx] = prevInTarget;
    }
    const spec = getAnySkillSpec(this.playerClass, skillId);
    const keyLabels = ['Q', 'E', 'R', 'T'];
    this.sound.playEquipSwap();
    this.spawnFeedback(
      tx(
        `[${keyLabels[slotIndex]}] 슬롯에 ${tr(spec.name)} 장착!`,
        `Equipped ${tr(spec.name)} in [${keyLabels[slotIndex]}]!`,
        `[${keyLabels[slotIndex]}] スロットに ${tr(spec.name)} を装備！`,
      ),
      spec.accentHex,
      this.playerX,
      this.playerY + 2.2,
      this.playerZ,
    );
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public promoteClass(): boolean {
    if (this.advancementTier >= 2) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('이미 최고 전직 단계(2차 각성)입니다!', 'Already at max awakening (Tier 2)!', 'すでに最高転職段階（2次覚醒）です！'),
        '#fde047',
        this.playerX,
        this.playerY + 2.1,
        this.playerZ,
      );
      return false;
    }
    const nextTier = (this.advancementTier + 1) as 1 | 2;
    const advSpec = CLASS_ADVANCEMENT_CATALOG[this.playerClass][nextTier - 1];
    if (this.gameMode !== 'creative' && this.level < advSpec.requiredLevel) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx(
          `Lv.${advSpec.requiredLevel} 도달 시 전직 가능 (현재 Lv.${this.level})`,
          `Unlocks at Lv.${advSpec.requiredLevel} (Current Lv.${this.level})`,
          `Lv.${advSpec.requiredLevel} 到達で転職可能 (現在 Lv.${this.level})`,
        ),
        '#f87171',
        this.playerX,
        this.playerY + 2.1,
        this.playerZ,
      );
      return false;
    }
    this.sound.unlock();
    this.advancementTier = nextTier;
    this.skillMasteryPoints += 1;
    this.recalcPlayerStats(true);
    const accentInt = parseInt(advSpec.accentHex.replace('#', ''), 16) || 0xfde047;
    this.sound.playMasteryUp();
    this.particles.spawnRing(this.playerX, this.playerY + 0.15, this.playerZ, accentInt, 4.2);
    this.particles.spawnBurst(this.playerX, this.playerY + 1.4, this.playerZ, accentInt, 36, 6.4);
    this.spawnFeedback(
      tx(
        `${nextTier}차 전직 완료! [${tr(advSpec.title)}] (+스킬 포인트 1P)`,
        `Tier ${nextTier} Promotion! [${tr(advSpec.title)}] (+1 Skill Pt)`,
        `${nextTier}次転職完了！[${tr(advSpec.title)}] (+スキルP 1)`,
      ),
      advSpec.accentHex,
      this.playerX,
      this.playerY + 2.45,
      this.playerZ,
    );
    this.showBanner(
      tx(
        `전직 성공! [${tr(advSpec.title)}] — ${tr(advSpec.subtitle)}`,
        `Promoted! [${tr(advSpec.title)}] — ${tr(advSpec.subtitle)}`,
        `転職成功！[${tr(advSpec.title)}] — ${tr(advSpec.subtitle)}`,
      ),
    );
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  public changeClass(newClassId: PlayerClassId): boolean {
    if (this.playerClass === newClassId) return false;
    const spec = getClassSpec(newClassId);
    this.sound.unlock();
    this.playerClass = spec.id;
    if (spec.id !== 'summoner' && this.activeSummons.length > 0) {
      this.clearActiveSummons();
    }
    if (!this.ownedWeapons.includes(spec.starterWeapon)) {
      this.ownedWeapons.push(spec.starterWeapon);
    }
    if (!this.ownedArmors.includes(spec.starterArmor)) {
      this.ownedArmors.push(spec.starterArmor);
    }
    this.equippedWeapon = spec.starterWeapon;
    this.equippedArmor = spec.starterArmor;
    this.catRig.setClass(spec.id);
    this.catRig.setEquippedWeapon(spec.starterWeapon);
    this.catRig.setEquippedArmor(spec.starterArmor);
    this.recalcPlayerStats(false);

    const accentInt = parseInt(spec.accentHex.replace('#', ''), 16) || 0x38bdf8;
    this.sound.playMasteryUp();
    this.particles.spawnRing(this.playerX, this.playerY + 0.15, this.playerZ, accentInt, 3.0);
    this.particles.spawnBurst(this.playerX, this.playerY + 1.2, this.playerZ, accentInt, 22, 5.0);
    this.spawnFeedback(
      tx(`직업 변경 · ${tr(spec.name)}`, `Class Changed · ${tr(spec.name)}`, `職業変更 · ${tr(spec.name)}`),
      spec.accentHex,
      this.playerX,
      this.playerY + 2.3,
      this.playerZ,
    );
    this.showBanner(
      tx(
        `직업 전환 완료: [${tr(spec.name)} · ${tr(spec.catTitle)}]`,
        `Switched Class: [${tr(spec.name)} · ${tr(spec.catTitle)}]`,
        `職業切替完了: [${tr(spec.name)} · ${tr(spec.catTitle)}]`,
      ),
    );
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  private getSkillComputedStats(skillId: AnySkillId) {
    const spec = getAnySkillSpec(this.playerClass, skillId);
    const rank = THREE.MathUtils.clamp(this.getSkillRank(skillId), 1, spec.maxRank);
    const rDelta = rank - 1;
    const jewelCdr = this.getJewelBonusSummary().cooldownPct / 100;
    const rawCd = Math.max(2.2, spec.baseCooldown - rDelta * spec.cooldownPerRank);
    const cooldownTotal = Math.max(1.5, Number((rawCd * (1 - jewelCdr)).toFixed(2)));
    const damageMult =
      spec.baseDamageMult > 0
        ? Number((spec.baseDamageMult + rDelta * spec.damageMultPerRank).toFixed(2))
        : 0;
    const radius = Number((spec.baseRadius + rDelta * spec.radiusPerRank).toFixed(2));
    const buffDuration = skillId === 'warcry' ? Number((7.5 + rDelta * 1.2).toFixed(1)) : 0;
    const healPct =
      skillId === 'warcry'
        ? (this.playerClass === 'healer' ? 40 : 22) + rDelta * 6
        : skillId === 'abyssal_vortex'
          ? 12 + rDelta * 3
          : this.playerClass === 'healer' && (skillId === 'vanguard_dash' || skillId === 'earthbreaker')
            ? 24 + rDelta * 5
            : 0;
    const atkBonusPct =
      skillId === 'warcry'
        ? (this.playerClass === 'archer' || this.playerClass === 'rogue' || this.playerClass === 'martial_artist' || this.playerClass === 'spellblade' ? 32 : 26) + rDelta * 6
        : 0;
    const defBonusPct =
      skillId === 'warcry'
        ? (this.playerClass === 'mage' || this.playerClass === 'healer' || this.playerClass === 'summoner' ? 30 : 22) + rDelta * 5
        : 0;
    return {
      spec,
      rank,
      cooldownTotal,
      damageMult,
      radius,
      buffDuration,
      healPct,
      atkBonusPct,
      defBonusPct,
    };
  }

  private getCombatAtkMultiplier(): number {
    const clsMult = getClassSpec(this.playerClass).baseAttackMult;
    const profMult = 1 + Math.max(0, this.proficiencies.combat.level - 1) * 0.06;
    const warcryMult =
      this.warcryBuffRemaining > 0 ? 1 + this.getSkillComputedStats('warcry').atkBonusPct / 100 : 1;
    const jewelMult = 1 + this.getJewelBonusSummary().atkPct / 100;
    const advSpec =
      this.advancementTier > 0 ? CLASS_ADVANCEMENT_CATALOG[this.playerClass][this.advancementTier - 1] : null;
    const advMult = 1 + (advSpec?.atkBonusPct ?? 0) / 100;
    return clsMult * profMult * warcryMult * jewelMult * advMult;
  }

  private getCombatCritChance(): number {
    const clsCrit = getClassSpec(this.playerClass).baseCritChance;
    const wepCrit = this.getEquippedSpec().critBonus ?? 0;
    const buffCrit =
      this.warcryBuffRemaining > 0 &&
      (this.playerClass === 'archer' || this.playerClass === 'rogue' || this.playerClass === 'martial_artist')
        ? 0.18
        : 0;
    const advSpec =
      this.advancementTier > 0 ? CLASS_ADVANCEMENT_CATALOG[this.playerClass][this.advancementTier - 1] : null;
    const advCrit = (advSpec?.critBonusPct ?? 0) / 100;
    return Math.min(0.8, clsCrit + wepCrit + buffCrit + advCrit + Math.max(0, this.proficiencies.combat.level - 1) * 0.025);
  }

  private getPlayerDamageReduction(): number {
    const armorSpec = this.getEquippedArmorSpec();
    const warcryDef =
      this.warcryBuffRemaining > 0 ? this.getSkillComputedStats('warcry').defBonusPct / 100 : 0;
    return Math.min(0.78, armorSpec.damageReduction + warcryDef);
  }

  private gainProficiencyExp(id: ProficiencyId, amount: number): void {
    const state = this.proficiencies[id];
    const spec = PROFICIENCY_CATALOG.find((p) => p.id === id);
    if (!state || !spec || amount <= 0) return;

    state.exp += amount;
    let leveledUp = false;
    let earnedPoints = 0;

    while (state.exp >= state.nextExp) {
      state.exp -= state.nextExp;
      state.level += 1;
      state.nextExp = Math.round(state.nextExp * 1.38);
      leveledUp = true;
      if (state.level % 2 === 0) {
        this.skillMasteryPoints += 1;
        earnedPoints += 1;
      }
    }

    if (leveledUp) {
      if (id === 'craft') {
        this.recalcPlayerStats(false);
      }
      const rankTitle = tr(getProficiencyRankTitle(state.level));
      this.sound.playMasteryUp();
      this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0x38bdf8, 2.8);
      const ptSuffix =
        earnedPoints > 0
          ? tx(` · 스킬 포인트 +${earnedPoints}`, ` · Skill Pt +${earnedPoints}`, ` · スキルP +${earnedPoints}`)
          : '';
      this.spawnFeedback(
        `${tr(spec.name)} Lv.${state.level} (${rankTitle})${ptSuffix}`,
        spec.accentHex,
        this.playerX,
        this.playerY + 2.45,
        this.playerZ,
      );
      this.showBanner(
        tx(
          `${tr(spec.name)} 상승! Lv.${state.level} [${rankTitle}]${ptSuffix}`,
          `${tr(spec.name)} Up! Lv.${state.level} [${rankTitle}]${ptSuffix}`,
          `${tr(spec.name)} 上昇！ Lv.${state.level} [${rankTitle}]${ptSuffix}`,
        ),
      );
    }
  }

  public upgradeWarriorSkill(skillId: AnySkillId): boolean {
    const stats = this.getSkillComputedStats(skillId);
    if (this.skillMasteryPoints <= 0) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('스킬 마스터리 포인트가 부족합니다', 'Not enough skill mastery points', 'スキルマスタリーポイントが不足しています'),
        '#f87171',
        this.playerX,
        this.playerY + 2.1,
        this.playerZ,
      );
      return false;
    }
    if (stats.rank >= stats.spec.maxRank) {
      this.sound.playUiError();
      return false;
    }

    this.sound.unlock();
    this.skillMasteryPoints -= 1;
    this.setSkillRank(skillId, stats.rank + 1);
    this.sound.playMasteryUp();
    this.particles.spawnBurst(this.playerX, this.playerY + 1.25, this.playerZ, 0xfde047, 22, 4.8);
    this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0xf59e0b, 3.0);
    const cls = getClassSpec(this.playerClass);
    this.spawnFeedback(
      tx(
        `${tr(stats.spec.name)} 마스터리 Lv.${stats.rank + 1} 강화!`,
        `${tr(stats.spec.name)} Mastery Lv.${stats.rank + 1}!`,
        `${tr(stats.spec.name)} マスタリー Lv.${stats.rank + 1} 強化！`,
      ),
      '#fde047',
      this.playerX,
      this.playerY + 2.35,
      this.playerZ,
    );
    this.showBanner(
      tx(
        `${tr(cls.name)} 스킬 마스터리 강화: [${tr(stats.spec.name)} Lv.${stats.rank + 1}]`,
        `${tr(cls.name)} Skill Upgraded: [${tr(stats.spec.name)} Lv.${stats.rank + 1}]`,
        `${tr(cls.name)} スキル強化: [${tr(stats.spec.name)} Lv.${stats.rank + 1}]`,
      ),
    );
    this.saveGame(true);
    this.emitHudSnapshot();
    return true;
  }

  private interruptBossTelegraph(m: WorldMonster): void {
    if (m.isBoss && m.telegraphTimer > 0) {
      m.telegraphTimer = 0;
      m.telegraphLabel = null;
      if (m.telegraphGroup) m.telegraphGroup.visible = false;
      m.attackCooldown = 2.4;
      m.bossSpecialCooldown = 4.6;
      this.particles.spawnRing(m.x, m.y + 0.2, m.z, 0x38bdf8, 3.6);
      this.spawnFeedback(
        tx('시전 차단! (보스 경직)', 'Cast Interrupted! (Boss Stunned)', '詠唱遮断！（ボス硬直）'),
        '#67e8f9',
        m.x,
        m.y + 2.8,
        m.z,
      );
    }
  }

  public activateSkillSlot(slotIndex: number): boolean {
    if (this.phase !== 'playing' || this.housingMode !== 'off') return false;
    const effective = this.computeEffectiveSkillSlots();
    const slot = effective[slotIndex];
    if (!slot) return false;
    if (slot.mode === 'monster_skill' && typeof slot.summonSlotIdx === 'number') {
      const mIdx: 0 | 1 = slotIndex % 2 === 0 ? 0 : 1;
      return this.castSummonMonsterSkill(slot.summonSlotIdx, mIdx);
    }
    return this.castWarriorSkill(slot.skillId as AnySkillId);
  }

  private computeEffectiveSkillSlots(): EffectiveSkillSlotHud[] {
    const hotkeys = ['Q', 'E', 'R', 'T'];
    const makePlayerSlot = (slotIndex: number): EffectiveSkillSlotHud => {
      const id = this.equippedSkillSlots[slotIndex] || 'whirlwind';
      const st = this.getSkillComputedStats(id);
      const isSummonCard = isSummonSkillId(id);
      return {
        slotIndex,
        hotkey: hotkeys[slotIndex],
        mode: isSummonCard ? 'summon_card' : 'player',
        skillId: id,
        name: st.spec.name,
        shortName: st.spec.shortName,
        description: st.spec.description,
        accentHex: st.spec.accentHex,
        staminaCost: st.spec.staminaCost,
        cooldownRemaining: Number(this.getSkillCooldown(id).toFixed(1)),
        cooldownTotal: st.cooldownTotal,
      };
    };

    const makeMonsterSlot = (slotIndex: number, summonIdx: number, mSkillIdx: 0 | 1): EffectiveSkillSlotHud => {
      const s = this.activeSummons[summonIdx];
      const pair = MONSTER_SUMMON_SKILLS[s.species];
      const meta = pair[mSkillIdx];
      return {
        slotIndex,
        hotkey: hotkeys[slotIndex],
        mode: 'monster_skill',
        skillId: `mobskill:${s.species}:${mSkillIdx}` as MonsterSkillCastId,
        name: meta.name,
        shortName: meta.shortName,
        description: meta.description,
        accentHex: meta.accentHex,
        staminaCost: meta.staminaCost,
        cooldownRemaining: Number(s.skillCooldowns[mSkillIdx].toFixed(1)),
        cooldownTotal: meta.cooldown,
        summonName: s.label,
        summonSlotIdx: summonIdx,
      };
    };

    if (this.playerClass === 'summoner' && this.activeSummons.length === 1) {
      return [
        makeMonsterSlot(0, 0, 0),
        makeMonsterSlot(1, 0, 1),
        makePlayerSlot(2),
        makePlayerSlot(3),
      ];
    }
    if (this.playerClass === 'summoner' && this.activeSummons.length >= 2) {
      return [
        makeMonsterSlot(0, 0, 0),
        makeMonsterSlot(1, 0, 1),
        makeMonsterSlot(2, 1, 0),
        makeMonsterSlot(3, 1, 1),
      ];
    }
    return [makePlayerSlot(0), makePlayerSlot(1), makePlayerSlot(2), makePlayerSlot(3)];
  }

  public castWarriorSkill(skillId: AnySkillId): boolean {
    if (this.phase !== 'playing' || this.housingMode !== 'off') return false;
    this.sound.unlock();

    if (isSummonSkillId(skillId)) {
      const species = getSummonSpeciesFromSkillId(skillId);
      if (!species) return false;
      const stats = this.getSkillComputedStats(skillId);
      const cd = this.getSkillCooldown(skillId);
      if (cd > 0.05) {
        this.sound.playUiError();
        this.spawnFeedback(
          tx(
            `${tr(stats.spec.shortName)} 소환 대기 (${cd.toFixed(1)}초)`,
            `${tr(stats.spec.shortName)} Summon CD (${cd.toFixed(1)}s)`,
            `${tr(stats.spec.shortName)} 召喚待機 (${cd.toFixed(1)}秒)`,
          ),
          '#94a3b8',
          this.playerX,
          this.playerY + 2.0,
          this.playerZ,
        );
        return false;
      }
      if (this.gameMode !== 'creative' && this.stamina < stats.spec.staminaCost) {
        this.sound.playUiError();
        this.spawnFeedback(
          tx('기력이 부족합니다', 'Not enough Stamina', '気力が不足しています'),
          '#f87171',
          this.playerX,
          this.playerY + 2.0,
          this.playerZ,
        );
        return false;
      }
      if (this.gameMode !== 'creative') {
        this.stamina = Math.max(0, this.stamina - stats.spec.staminaCost);
      }
      this.setSkillCooldown(skillId, stats.cooldownTotal);
      this.activeSkillAnim = 'warcry';
      this.skillAnimDuration = 0.45;
      this.skillAnimTimer = 0.45;
      const summoned = this.spawnSummonCompanion(species);
      if (summoned) this.playerStats.skillsCast += 1;
      return summoned;
    }

    const stats = this.getSkillComputedStats(skillId);
    const cd = this.getSkillCooldown(skillId);
    if (cd > 0.05) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx(
          `${tr(stats.spec.shortName)} 재사용 대기 (${cd.toFixed(1)}초)`,
          `${tr(stats.spec.shortName)} Cooldown (${cd.toFixed(1)}s)`,
          `${tr(stats.spec.shortName)} クールタイム (${cd.toFixed(1)}秒)`,
        ),
        '#94a3b8',
        this.playerX,
        this.playerY + 2.0,
        this.playerZ,
      );
      return false;
    }

    if (this.gameMode !== 'creative' && this.stamina < stats.spec.staminaCost) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('기력이 부족합니다', 'Not enough Stamina', '気力が不足しています'),
        '#f87171',
        this.playerX,
        this.playerY + 2.0,
        this.playerZ,
      );
      return false;
    }

    this.cancelEmote(true);
    this.heldFoodMode = false;
    this.eatAnimTimer = 0;
    this.catRig?.setHeldFood(null);
    if (this.gameMode !== 'creative') {
      this.stamina = Math.max(0, this.stamina - stats.spec.staminaCost);
    }
    this.setSkillCooldown(skillId, stats.cooldownTotal);
    this.playerStats.skillsCast += 1;
    const animKind: WarriorSkillId =
      skillId === 'tidal_slash'
        ? 'whirlwind'
        : skillId === 'abyssal_vortex'
          ? 'earthbreaker'
          : (skillId as WarriorSkillId);
    this.activeSkillAnim = animKind;
    this.skillAnimDuration =
      animKind === 'whirlwind'
        ? 0.54
        : animKind === 'vanguard_dash'
          ? 0.36
          : animKind === 'earthbreaker'
            ? 0.58
            : 0.5;
    this.skillAnimTimer = this.skillAnimDuration;

    if (this.autoEquipTool && this.ownedWeapons.length > 1) {
      const combatWeapon = this.selectBestWeaponForContext('monster');
      if (combatWeapon !== this.equippedWeapon) {
        this.equipWeapon(combatWeapon, true, false);
      }
      this.manualEquipHoldTimer = 0;
    }

    const baseWeaponDmg = this.getEquippedSpec().monsterDamage;
    const rawSkillDmg = Math.round(baseWeaponDmg * stats.damageMult);
    const accentInt = parseInt(stats.spec.accentHex.replace('#', ''), 16);
    const cls = this.playerClass;

    const getEnemiesInRange = (maxRange: number) =>
      this.monsters
        .filter((m) => !m.isDead && m.group.visible && Math.hypot(m.x - this.playerX, m.z - this.playerZ) <= maxRange + m.radius)
        .sort((a, b) => Math.hypot(a.x - this.playerX, a.z - this.playerZ) - Math.hypot(b.x - this.playerX, b.z - this.playerZ));

    if (skillId === 'whirlwind') {
      this.sound.playSkillWhirlwind();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);

      if (cls === 'archer' || cls === 'mage' || cls === 'healer' || cls === 'summoner') {
        const targets = getEnemiesInRange(stats.radius).slice(0, cls === 'healer' ? 2 : 3);
        this.particles.spawnRing(this.playerX, this.playerY + 0.35, this.playerZ, accentInt, 2.2);
        let hits = 0;
        for (const m of targets) {
          this.playerYaw = Math.atan2(m.x - this.playerX, m.z - this.playerZ);
          this.spawnProjectileTrail(
            this.playerX,
            this.playerY + 1.05,
            this.playerZ,
            m.x,
            m.y + 0.9,
            m.z,
            accentInt,
          );
          this.damageMonster(m, rawSkillDmg, 5.2, stats.spec.shortName);
          hits++;
          if (cls === 'healer') {
            const splashHeal = Math.round(this.maxHp * 0.08);
            this.hp = Math.min(this.maxHp, this.hp + splashHeal);
          }
        }
        this.gainProficiencyExp('combat', hits > 0 ? 14 + hits * 4 : 8);
        if (hits === 0) {
          const fx = this.playerX + Math.sin(this.playerYaw) * 6.5;
          const fz = this.playerZ + Math.cos(this.playerYaw) * 6.5;
          this.spawnProjectileTrail(this.playerX, this.playerY + 1.05, this.playerZ, fx, this.playerY + 1.0, fz, accentInt);
          this.spawnFeedback(`${stats.spec.name}!`, stats.spec.accentHex, this.playerX, this.playerY + 2.15, this.playerZ);
        }
      } else {
        this.particles.spawnRing(this.playerX, this.playerY + 0.3, this.playerZ, accentInt, stats.radius * 1.05);
        this.particles.spawnRing(this.playerX, this.playerY + 0.65, this.playerZ, 0xfde047, stats.radius * 0.82);
        this.particles.spawnBurst(this.playerX, this.playerY + 0.9, this.playerZ, accentInt, 24, 5.8);
        if (cls === 'spellblade') {
          const fx = this.playerX + Math.sin(this.playerYaw) * 7.0;
          const fz = this.playerZ + Math.cos(this.playerYaw) * 7.0;
          this.spawnProjectileTrail(this.playerX, this.playerY + 1.05, this.playerZ, fx, this.playerY + 0.95, fz, 0x38bdf8);
        }

        let hits = 0;
        for (const m of getEnemiesInRange(stats.radius)) {
          const bonusMult = cls === 'rogue' ? 1.18 : cls === 'martial_artist' || cls === 'spellblade' ? 1.12 : 1.0;
          this.damageMonster(m, Math.round(rawSkillDmg * bonusMult), 6.2, stats.spec.shortName);
          hits++;
        }
        this.gainProficiencyExp('combat', hits > 0 ? 14 + hits * 4 : 8);
        if (hits === 0) {
          this.spawnFeedback(`${stats.spec.name}!`, stats.spec.accentHex, this.playerX, this.playerY + 2.15, this.playerZ);
        }
      }
    } else if (skillId === 'vanguard_dash') {
      this.sound.playSkillDash();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);

      if (cls === 'archer') {
        const targets = getEnemiesInRange(stats.radius);
        const primary = targets[0] || null;
        if (primary) {
          this.playerYaw = Math.atan2(primary.x - this.playerX, primary.z - this.playerZ);
        }
        const fwdX = Math.sin(this.playerYaw);
        const fwdZ = Math.cos(this.playerYaw);
        const backX = this.playerX - fwdX * 3.8;
        const backZ = this.playerZ - fwdZ * 3.8;
        const maxR = this.frontierRingRadius - 1.2;
        const clampedR = Math.hypot(backX, backZ);
        this.playerX = clampedR > maxR ? (backX / clampedR) * maxR : backX;
        this.playerZ = clampedR > maxR ? (backZ / clampedR) * maxR : backZ;
        this.velX = -fwdX * 9.0;
        this.velZ = -fwdZ * 9.0;
        if (this.isGrounded) {
          this.velY = 4.6;
          this.isGrounded = false;
        }
        this.particles.spawnRing(this.playerX, this.playerY + 0.2, this.playerZ, accentInt, 2.2);
        if (primary) {
          this.spawnProjectileTrail(this.playerX, this.playerY + 1.05, this.playerZ, primary.x, primary.y + 0.9, primary.z, accentInt);
          this.interruptBossTelegraph(primary);
          primary.slowTimer = Math.max(primary.slowTimer, 3.0);
          this.damageMonster(primary, rawSkillDmg, 8.8, stats.spec.shortName);
          this.gainProficiencyExp('combat', 18);
        } else {
          this.spawnFeedback(`${stats.spec.name}!`, stats.spec.accentHex, this.playerX, this.playerY + 2.15, this.playerZ);
          this.gainProficiencyExp('combat', 8);
        }
      } else if (cls === 'healer') {
        const healAmt = Math.round((this.maxHp * stats.healPct) / 100);
        this.hp = Math.min(this.maxHp, this.hp + healAmt);
        this.sound.playHealPotion();
        this.particles.spawnRing(this.playerX, this.playerY + 0.25, this.playerZ, 0x34d399, stats.radius);
        this.particles.spawnBurst(this.playerX, this.playerY + 1.1, this.playerZ, 0x6ee7b7, 26, 5.4);
        let hits = 0;
        for (const m of getEnemiesInRange(stats.radius)) {
          this.interruptBossTelegraph(m);
          this.damageMonster(m, rawSkillDmg, 9.2, stats.spec.shortName);
          hits++;
        }
        this.spawnFeedback(`${stats.spec.name}! HP +${healAmt}`, '#34d399', this.playerX, this.playerY + 2.35, this.playerZ);
        this.gainProficiencyExp('combat', 14 + hits * 4);
      } else if (cls === 'mage' || cls === 'summoner') {
        this.particles.spawnRing(this.playerX, this.playerY + 0.25, this.playerZ, accentInt, stats.radius * 1.1);
        this.particles.spawnBurst(this.playerX, this.playerY + 0.85, this.playerZ, accentInt, 28, 6.0);
        let hits = 0;
        for (const m of getEnemiesInRange(stats.radius)) {
          this.interruptBossTelegraph(m);
          m.slowTimer = Math.max(m.slowTimer, 4.0);
          this.damageMonster(m, rawSkillDmg, 7.6, stats.spec.shortName);
          hits++;
        }
        this.gainProficiencyExp('combat', hits > 0 ? 15 + hits * 4 : 8);
        if (hits === 0) {
          this.spawnFeedback(`${stats.spec.name}!`, stats.spec.accentHex, this.playerX, this.playerY + 2.15, this.playerZ);
        }
      } else {
        // Warrior Vanguard Dash / Rogue Phantom Step / Martial Spin-Kick / Spellblade Blink-Slash
        const searchRange = cls === 'rogue' || cls === 'spellblade' ? 11.5 : 9.5;
        const targetMonster = getEnemiesInRange(searchRange)[0] || null;
        if (targetMonster) {
          this.playerYaw = Math.atan2(targetMonster.x - this.playerX, targetMonster.z - this.playerZ);
        }
        const fwdX = Math.sin(this.playerYaw);
        const fwdZ = Math.cos(this.playerYaw);
        const targetDist = targetMonster ? Math.hypot(targetMonster.x - this.playerX, targetMonster.z - this.playerZ) : 4.2;
        const dashDist = targetMonster
          ? cls === 'rogue'
            ? Math.min(11.0, targetDist + targetMonster.radius + 1.15)
            : Math.min(5.6, Math.max(1.8, targetDist - targetMonster.radius - 0.7))
          : 4.5;

        this.particles.spawnBurst(this.playerX, this.playerY + 0.8, this.playerZ, accentInt, 16, 4.4);
        const nextX = this.playerX + fwdX * dashDist;
        const nextZ = this.playerZ + fwdZ * dashDist;
        const maxR = this.frontierRingRadius - 1.2;
        const clampedR = Math.hypot(nextX, nextZ);
        this.playerX = clampedR > maxR ? (nextX / clampedR) * maxR : nextX;
        this.playerZ = clampedR > maxR ? (nextZ / clampedR) * maxR : nextZ;
        if (cls === 'rogue' && targetMonster) {
          this.playerYaw = Math.atan2(targetMonster.x - this.playerX, targetMonster.z - this.playerZ);
        } else {
          this.velX = fwdX * 11.5;
          this.velZ = fwdZ * 11.5;
        }
        if (cls === 'martial_artist' && this.isGrounded) {
          this.velY = 4.4;
          this.isGrounded = false;
        }

        this.particles.spawnRing(this.playerX, this.playerY + 0.25, this.playerZ, accentInt, stats.radius * 0.95);
        this.particles.spawnBurst(this.playerX, this.playerY + 0.9, this.playerZ, 0xfde047, 22, 5.4);

        let hits = 0;
        for (const m of getEnemiesInRange(stats.radius)) {
          this.interruptBossTelegraph(m);
          this.damageMonster(m, rawSkillDmg, 8.2, stats.spec.shortName);
          hits++;
        }
        this.gainProficiencyExp('combat', hits > 0 ? 15 + hits * 4 : 8);
        if (hits === 0) {
          this.spawnFeedback(`${stats.spec.name}!`, stats.spec.accentHex, this.playerX, this.playerY + 2.15, this.playerZ);
        }
      }
    } else if (skillId === 'earthbreaker') {
      this.sound.playSkillSlam();
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.25);

      if (cls === 'archer' || cls === 'mage' || cls === 'spellblade') {
        const target = getEnemiesInRange(12.5)[0] || null;
        const cx = target ? target.x : this.playerX + Math.sin(this.playerYaw) * 6.5;
        const cz = target ? target.z : this.playerZ + Math.cos(this.playerYaw) * 6.5;
        const cy = getTerrainHeight(cx, cz);
        if (target) {
          this.playerYaw = Math.atan2(cx - this.playerX, cz - this.playerZ);
        }
        this.spawnProjectileTrail(cx, cy + 7.5, cz, cx, cy + 0.5, cz, accentInt);
        this.particles.spawnRing(cx, cy + 0.18, cz, accentInt, stats.radius * 1.12);
        this.particles.spawnRing(cx, cy + 0.28, cz, 0xf59e0b, stats.radius * 0.72);
        this.particles.spawnBurst(cx, cy + 0.8, cz, accentInt, 34, 7.0);

        let hits = 0;
        for (const m of this.monsters) {
          if (m.isDead || !m.group.visible) continue;
          const d = Math.hypot(m.x - cx, m.z - cz);
          if (d <= stats.radius + m.radius) {
            m.slowTimer = Math.max(m.slowTimer, 3.5);
            this.damageMonster(m, rawSkillDmg, 9.5, stats.spec.shortName);
            hits++;
          }
        }
        this.gainProficiencyExp('combat', hits > 0 ? 18 + hits * 5 : 9);
        if (hits === 0) {
          this.spawnFeedback(`${stats.spec.name}!`, stats.spec.accentHex, cx, cy + 2.15, cz);
        }
      } else {
        if (this.isGrounded && (cls === 'warrior' || cls === 'martial_artist')) {
          this.velY = 4.2;
          this.isGrounded = false;
        }
        this.particles.spawnRing(this.playerX, this.playerY + 0.15, this.playerZ, accentInt, stats.radius * 1.15);
        this.particles.spawnRing(this.playerX, this.playerY + 0.25, this.playerZ, 0xf59e0b, stats.radius * 0.78);
        this.particles.spawnBurst(this.playerX, this.playerY + 0.6, this.playerZ, accentInt, 30, 6.8);

        if (cls === 'healer') {
          const healAmt = Math.round((this.maxHp * stats.healPct) / 100);
          this.hp = Math.min(this.maxHp, this.hp + healAmt);
          this.spawnFeedback(`${stats.spec.name}! HP +${healAmt}`, '#fde047', this.playerX, this.playerY + 2.35, this.playerZ);
        } else if (cls === 'summoner' && this.activeSummons.length > 0) {
          for (const s of this.activeSummons) {
            s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.3));
            this.particles.spawnBurst(s.monster.x, s.monster.y + 0.9, s.monster.z, 0xc084fc, 10, 3.6);
          }
        }

        let hits = 0;
        for (const m of getEnemiesInRange(stats.radius)) {
          m.slowTimer = Math.max(m.slowTimer, cls === 'rogue' ? 4.5 : 3.5);
          this.damageMonster(m, rawSkillDmg, 10.2, stats.spec.shortName);
          hits++;
        }
        this.gainProficiencyExp('combat', hits > 0 ? 18 + hits * 5 : 9);
        if (hits === 0 && cls !== 'healer') {
          this.spawnFeedback(`${tr(stats.spec.name)}!`, stats.spec.accentHex, this.playerX, this.playerY + 2.15, this.playerZ);
        }
      }
    } else if (skillId === 'warcry') {
      this.sound.playSkillWarcry();
      const healAmt = Math.round((this.maxHp * stats.healPct) / 100);
      this.hp = Math.min(this.maxHp, this.hp + healAmt);
      this.stamina = Math.min(this.maxStamina, this.stamina + (cls === 'archer' || cls === 'rogue' || cls === 'martial_artist' ? 42 : 30));
      this.warcryBuffDuration = stats.buffDuration;
      this.warcryBuffRemaining = stats.buffDuration;

      if (cls === 'summoner' && this.activeSummons.length > 0) {
        for (const s of this.activeSummons) {
          s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.45));
          s.skillCooldowns[0] = Math.max(0, s.skillCooldowns[0] - 2.0);
          s.skillCooldowns[1] = Math.max(0, s.skillCooldowns[1] - 2.0);
          this.particles.spawnRing(s.monster.x, s.monster.y + 0.2, s.monster.z, 0xe879f9, 2.4);
        }
      }

      this.particles.spawnRing(this.playerX, this.playerY + 0.2, this.playerZ, accentInt, stats.radius);
      this.particles.spawnBurst(this.playerX, this.playerY + 1.1, this.playerZ, accentInt, 26, 5.2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.12);
      this.spawnFeedback(
        tx(
          `${tr(stats.spec.name)}! HP +${healAmt} · 공 +${stats.atkBonusPct}% · 방 +${stats.defBonusPct}%`,
          `${tr(stats.spec.name)}! HP +${healAmt} · ATK +${stats.atkBonusPct}% · DEF +${stats.defBonusPct}%`,
          `${tr(stats.spec.name)}! HP +${healAmt} · 攻撃 +${stats.atkBonusPct}% · 防御 +${stats.defBonusPct}%`,
        ),
        stats.spec.accentHex,
        this.playerX,
        this.playerY + 2.35,
        this.playerZ,
      );
      this.gainProficiencyExp('combat', 12);
    } else if (skillId === 'tidal_slash') {
      this.sound.playWaterSkill('tidal_slash');
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.18);
      const nearest = getEnemiesInRange(stats.radius + 3.0)[0] || null;
      if (nearest) {
        this.playerYaw = Math.atan2(nearest.x - this.playerX, nearest.z - this.playerZ);
      }
      const fwdX = Math.sin(this.playerYaw);
      const fwdZ = Math.cos(this.playerYaw);
      const waveX = this.playerX + fwdX * 3.0;
      const waveZ = this.playerZ + fwdZ * 3.0;
      this.particles.spawnRing(this.playerX, this.playerY + 0.25, this.playerZ, 0x38bdf8, stats.radius * 0.95);
      this.particles.spawnRing(waveX, this.playerY + 0.35, waveZ, 0x0ea5e9, stats.radius * 0.85);
      this.particles.spawnBurst(waveX, this.playerY + 1.0, waveZ, 0x7dd3fc, 28, 6.2);
      this.spawnProjectileTrail(
        this.playerX,
        this.playerY + 1.0,
        this.playerZ,
        this.playerX + fwdX * (stats.radius + 2.2),
        this.playerY + 0.8,
        this.playerZ + fwdZ * (stats.radius + 2.2),
        0x38bdf8,
      );

      let hits = 0;
      for (const m of this.monsters) {
        if (m.isDead || !m.group.visible) continue;
        const dPlayer = Math.hypot(m.x - this.playerX, m.z - this.playerZ);
        const dWave = Math.hypot(m.x - waveX, m.z - waveZ);
        if (dPlayer <= stats.radius + m.radius || dWave <= stats.radius * 0.9 + m.radius) {
          m.slowTimer = Math.max(m.slowTimer, 3.2);
          this.damageMonster(m, rawSkillDmg, 8.0, stats.spec.shortName);
          hits++;
        }
      }
      this.gainProficiencyExp('combat', hits > 0 ? 16 + hits * 4 : 9);
      if (hits === 0) {
        this.spawnFeedback(`${tr(stats.spec.name)}!`, stats.spec.accentHex, this.playerX, this.playerY + 2.2, this.playerZ);
      }
    } else if (skillId === 'abyssal_vortex') {
      this.sound.playWaterSkill('abyssal_vortex');
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
      const target = getEnemiesInRange(11.0)[0] || null;
      const vx = target ? target.x : this.playerX + Math.sin(this.playerYaw) * 4.5;
      const vz = target ? target.z : this.playerZ + Math.cos(this.playerYaw) * 4.5;
      const vy = this.inWaterfallCavern
        ? WATERFALL_CAVERN_Y
        : this.inTrialDungeon
          ? TRIAL_DUNGEON_Y
          : getTerrainHeight(vx, vz);
      this.particles.spawnRing(vx, vy + 0.16, vz, 0x0284c7, stats.radius * 1.15);
      this.particles.spawnRing(vx, vy + 0.42, vz, 0x67e8f9, stats.radius * 0.72);
      this.particles.spawnBurst(vx, vy + 0.95, vz, 0x38bdf8, 34, 6.8);

      const healAmt = Math.round((this.maxHp * stats.healPct) / 100);
      if (healAmt > 0) {
        this.hp = Math.min(this.maxHp, this.hp + healAmt);
      }

      let hits = 0;
      for (const m of this.monsters) {
        if (m.isDead || !m.group.visible) continue;
        const d = Math.hypot(m.x - vx, m.z - vz);
        if (d <= stats.radius + m.radius) {
          m.x = THREE.MathUtils.lerp(m.x, vx, 0.28);
          m.z = THREE.MathUtils.lerp(m.z, vz, 0.28);
          m.slowTimer = Math.max(m.slowTimer, 4.5);
          this.interruptBossTelegraph(m);
          this.damageMonster(m, rawSkillDmg, 6.2, stats.spec.shortName);
          hits++;
        }
      }
      this.gainProficiencyExp('combat', hits > 0 ? 18 + hits * 5 : 10);
      this.spawnFeedback(
        healAmt > 0 ? `${tr(stats.spec.name)}! HP +${healAmt}` : `${tr(stats.spec.name)}!`,
        stats.spec.accentHex,
        vx,
        vy + 2.35,
        vz,
      );
    }

    this.emitHudSnapshot();
    return true;
  }

  private disposeObject3D(obj: THREE.Object3D | null | undefined): void {
    if (!obj) return;
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.geometry?.dispose?.();
        if (Array.isArray(mesh.material)) {
          for (const mat of mesh.material) mat?.dispose?.();
        } else if (mesh.material && typeof mesh.material.dispose === 'function') {
          mesh.material.dispose();
        }
      }
    });
  }

  private clearSoulWisps(): void {
    for (const w of this.soulWisps) {
      this.scene.remove(w.group);
      this.disposeObject3D(w.group);
    }
    this.soulWisps = [];
  }

  private clearActiveSummons(): void {
    for (const s of this.activeSummons) {
      this.scene.remove(s.monster.group);
      this.disposeObject3D(s.monster.group);
    }
    this.activeSummons = [];
  }

  private spawnSoulWisp(species: MonsterSpecies, label: string, x: number, y: number, z: number): void {
    if (this.soulWisps.length >= 8) {
      const oldest = this.soulWisps.shift();
      if (oldest) {
        this.scene.remove(oldest.group);
        this.disposeObject3D(oldest.group);
      }
    }
    const group = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 1),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0xc084fc,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    );
    core.position.y = 0.85;
    group.add(core);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.045, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xe879f9, transparent: true, opacity: 0.85 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    group.add(ring);

    group.position.set(x, y, z);
    this.scene.add(group);
    this.soulWisps.push({
      id: `wisp_${this.soulWispCounter++}`,
      species,
      label,
      x,
      y,
      z,
      ttl: 35,
      group,
      core,
      ring,
    });
    this.spawnFeedback(
      tx(`[F] ${tr(label)} 망령 포획 가능!`, `[F] Capture ${tr(label)} Wraith!`, `[F] ${tr(label)} 亡霊捕獲可能！`),
      '#d8b4fe',
      x,
      y + 1.65,
      z,
    );
  }

  private captureSoulWisp(wisp: SoulWispEntity): void {
    const idx = this.soulWisps.indexOf(wisp);
    if (idx >= 0) {
      this.soulWisps.splice(idx, 1);
    }
    this.scene.remove(wisp.group);
    this.disposeObject3D(wisp.group);
    this.captureMonsterWraith(wisp.species, wisp.label, wisp.x, wisp.y, wisp.z);
  }

  private captureLiveWeakenedMonster(m: WorldMonster): void {
    m.isDead = true;
    m.respawnTimer = m.respawnDuration;
    m.group.visible = false;
    m.aggroTimer = 0;
    m.telegraphTimer = 0;
    m.telegraphLabel = null;
    if (m.telegraphGroup) m.telegraphGroup.visible = false;
    this.monstersDefeated += 1;
    this.gainExp(Math.max(12, Math.round(m.expReward * 0.8)));
    this.captureMonsterWraith(m.species, m.label, m.x, m.y, m.z);
  }

  private captureMonsterWraith(species: MonsterSpecies, label: string, wx: number, wy: number, wz: number): void {
    this.sound.unlock();
    const alreadyHad = this.capturedMonsters.includes(species);
    if (!alreadyHad) {
      this.capturedMonsters.push(species);
    }
    const summonId: SummonSkillId = `summon:${species}`;
    // Auto-equip into first non-summon slot so player can immediately cast to summon!
    if (!this.equippedSkillSlots.includes(summonId)) {
      const replaceIdx = this.equippedSkillSlots.findIndex((s) => !isSummonSkillId(s));
      const targetSlot = replaceIdx >= 0 ? replaceIdx : 0;
      this.equippedSkillSlots[targetSlot] = summonId;
    }
    this.sound.playMasteryUp();
    this.particles.spawnRing(wx, wy + 0.15, wz, 0xa855f7, 2.8);
    this.particles.spawnBurst(wx, wy + 0.9, wz, 0xe879f9, 24, 5.0);
    const keyIdx = this.equippedSkillSlots.indexOf(summonId);
    const keyLabel =
      keyIdx >= 0 ? ['Q', 'E', 'R', 'T'][keyIdx] : tx('스킬 인벤토리', 'Skill Inventory', 'スキルインベントリ');
    const dispLabel = tr(label);
    this.spawnFeedback(
      alreadyHad
        ? tx(`${dispLabel} 영혼 흡수! (${keyLabel} 소환)`, `${dispLabel} Soul Absorbed! (${keyLabel})`, `${dispLabel} 魂吸収！(${keyLabel})`)
        : tx(`[${dispLabel}] 망령 포획 완료! (${keyLabel} 장착)`, `Captured [${dispLabel}]! (${keyLabel})`, `[${dispLabel}] 亡霊捕獲！（${keyLabel}装備）`),
      '#e879f9',
      this.playerX,
      this.playerY + 2.35,
      this.playerZ,
    );
    this.showBanner(
      alreadyHad
        ? tx(
            `[소환사] ${dispLabel}의 영혼을 추가로 흡수했습니다 · 스킬 창 [${keyLabel}]로 소환하세요!`,
            `[Summoner] Absorbed another soul of ${dispLabel} · Cast [${keyLabel}] to summon!`,
            `[召喚士] ${dispLabel} の魂を追加吸収 · スキル [${keyLabel}] で召喚！`,
          )
        : tx(
            `[소환사 망령 포획!] ${dispLabel}이(가) 스킬 인벤토리와 [${keyLabel}] 슬롯에 장착되었습니다 (최대 2마리 동시 소환)`,
            `[Wraith Captured!] ${dispLabel} equipped in [${keyLabel}] slot (Max 2 active summons)`,
            `[亡霊捕獲！] ${dispLabel} がスキルインベントリと [${keyLabel}] スロットに装備（最大2体同時召喚）`,
          ),
    );
    this.playerStats.spiritsCaptured += 1;
    this.saveGame(true);
    this.emitHudSnapshot();
  }

  private spawnSummonCompanion(species: MonsterSpecies): boolean {
    if (this.activeSummons.length >= 2) {
      // Dismiss oldest summon cleanly to make room for the newly summoned companion
      this.dismissSummon(0, true);
    }
    const egg = SPAWN_EGGS_CATALOG.find((e) => e.species === species);
    const rawName = egg ? egg.name.replace(/\s*생성알$/, '') : species;
    const isSpirit =
      species === 'water_spirit' ||
      species === 'wind_spirit' ||
      species === 'fire_spirit' ||
      species === 'earth_spirit';
    const sideOffset = this.activeSummons.length === 0 ? -1.8 : 1.8;
    const sx = this.playerX + Math.cos(this.playerYaw) * sideOffset - Math.sin(this.playerYaw) * 1.4;
    const sz = this.playerZ - Math.sin(this.playerYaw) * sideOffset - Math.cos(this.playerYaw) * 1.4;
    const uid = `summon_${this.summonUidCounter++}`;
    const monster = isSpirit
      ? this.monsterLib.createElementalSpirit(
          uid,
          species as 'water_spirit' | 'wind_spirit' | 'fire_spirit' | 'earth_spirit',
          'mid',
          sx,
          sz,
          Math.max(this.worldTier, 3),
        )
      : this.monsterLib.createMonster(uid, species, sx, sz, Math.max(this.worldTier, 2));

    if (monster.isBoss) {
      monster.group.scale.multiplyScalar(0.76);
    }
    monster.y = this.inWaterfallCavern
      ? WATERFALL_CAVERN_Y
      : this.inTrialDungeon
        ? TRIAL_DUNGEON_Y
        : getTerrainHeight(sx, sz);
    monster.group.position.set(sx, monster.y, sz);
    monster.group.visible = true;
    this.scene.add(monster.group);

    const profile = getMonsterElementProfile(species);
    const advMult = this.advancementTier === 2 ? 1.45 : this.advancementTier === 1 ? 1.2 : 1.0;
    const staffMult =
      this.equippedWeapon === 'abyssal_sovereign_staff'
        ? 1.4
        : this.equippedWeapon === 'phantom_pact_staff'
          ? 1.2
          : 1.0;
    const maxHp = Math.round((140 + this.level * 28 + monster.maxHp * 0.45) * advMult);
    const attackDamage = Math.round((this.getEquippedSpec().monsterDamage * 0.85 + monster.attackDamage * 0.6) * advMult * staffMult);
    const accentHex = egg?.accentHex || '#a855f7';

    this.activeSummons.push({
      uid,
      species,
      label: rawName,
      accentHex,
      element: profile.element,
      monster,
      hp: maxHp,
      maxHp,
      attackDamage,
      skillCooldowns: [0, 0],
      autoAttackCd: 0.4,
      skillAnimTimer: 0,
    });

    const accentInt = parseInt(accentHex.replace('#', ''), 16) || 0xa855f7;
    this.sound.playMasteryUp();
    this.particles.spawnRing(sx, monster.y + 0.15, sz, accentInt, 2.8);
    this.particles.spawnBurst(sx, monster.y + 0.9, sz, accentInt, 20, 4.5);
    const dispName = tr(rawName);
    const countLabel =
      this.activeSummons.length === 1
        ? tx('Q·E가 소환수 1 스킬로 전환됨', 'Q·E switched to Summon 1 skills', 'Q·E が召喚獣1スキルに切替')
        : tx('Q·E / R·T가 2마리 스킬로 균등 배분됨!', 'Q·E / R·T split across 2 summons!', 'Q·E / R·T が2体のスキルに均等配分！');
    this.spawnFeedback(
      tx(`[소환] ${dispName}! (${countLabel})`, `[Summon] ${dispName}! (${countLabel})`, `[召喚] ${dispName}! (${countLabel})`),
      accentHex,
      sx,
      monster.y + 2.0,
      sz,
    );
    this.showBanner(
      tx(
        `소환수 [${dispName}] 소환 (${this.activeSummons.length}/2) — ${countLabel}`,
        `Summoned [${dispName}] (${this.activeSummons.length}/2) — ${countLabel}`,
        `召喚獣 [${dispName}] 召喚 (${this.activeSummons.length}/2) — ${countLabel}`,
      ),
    );
    this.emitHudSnapshot();
    return true;
  }

  public dismissSummon(index?: number, silent = false): void {
    if (this.activeSummons.length === 0) return;
    if (typeof index === 'number') {
      const target = this.activeSummons[index];
      if (!target) return;
      this.particles.spawnBurst(target.monster.x, target.monster.y + 0.8, target.monster.z, 0xa855f7, 14, 3.8);
      this.scene.remove(target.monster.group);
      this.disposeObject3D(target.monster.group);
      this.activeSummons.splice(index, 1);
      if (!silent) {
        this.sound.playEquipSwap();
        this.spawnFeedback(
          tx(`${tr(target.label)} 귀환`, `${tr(target.label)} dismissed`, `${tr(target.label)} 帰還`),
          '#d8b4fe',
          this.playerX,
          this.playerY + 2.0,
          this.playerZ,
        );
      }
    } else {
      for (const s of this.activeSummons) {
        this.particles.spawnBurst(s.monster.x, s.monster.y + 0.8, s.monster.z, 0xa855f7, 14, 3.8);
      }
      this.clearActiveSummons();
      if (!silent) {
        this.sound.playEquipSwap();
        this.spawnFeedback(
          tx('모든 소환수 귀환', 'All summons dismissed', '全召喚獣が帰還'),
          '#d8b4fe',
          this.playerX,
          this.playerY + 2.0,
          this.playerZ,
        );
      }
    }
    if (!silent) this.emitHudSnapshot();
  }

  private castSummonMonsterSkill(summonIdx: number, skillIdx: 0 | 1): boolean {
    const summon = this.activeSummons[summonIdx];
    if (!summon) return false;
    this.sound.unlock();
    const meta = MONSTER_SUMMON_SKILLS[summon.species][skillIdx];
    const cd = summon.skillCooldowns[skillIdx];
    if (cd > 0.05) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx(
          `${tr(meta.shortName)} 대기 (${cd.toFixed(1)}초)`,
          `${tr(meta.shortName)} CD (${cd.toFixed(1)}s)`,
          `${tr(meta.shortName)} 待機 (${cd.toFixed(1)}秒)`,
        ),
        '#94a3b8',
        summon.monster.x,
        summon.monster.y + 2.0,
        summon.monster.z,
      );
      return false;
    }
    if (this.gameMode !== 'creative' && this.stamina < meta.staminaCost) {
      this.sound.playUiError();
      this.spawnFeedback(
        tx('기력이 부족합니다', 'Not enough Stamina', '気力が不足しています'),
        '#f87171',
        this.playerX,
        this.playerY + 2.0,
        this.playerZ,
      );
      return false;
    }
    if (this.gameMode !== 'creative') {
      this.stamina = Math.max(0, this.stamina - meta.staminaCost);
    }
    const cdr = this.getJewelBonusSummary().cooldownPct / 100;
    summon.skillCooldowns[skillIdx] = Math.max(1.5, Number((meta.cooldown * (1 - cdr)).toFixed(2)));
    summon.skillAnimTimer = 0.7;
    summon.monster.attackAnimDuration = 0.55;
    summon.monster.attackAnimTimer = 0.55;

    // Pick closest live hostile monster near the summon or player
    let target: WorldMonster | null = null;
    let bestD = Infinity;
    for (const m of this.monsters) {
      if (m.isDead || !m.group.visible) continue;
      const d = Math.hypot(m.x - summon.monster.x, m.z - summon.monster.z);
      if (d <= 15.5 && d < bestD) {
        bestD = d;
        target = m;
      }
    }

    const sm = summon.monster;
    const accentInt = parseInt(meta.accentHex.replace('#', ''), 16) || 0xa855f7;
    const staffBonus =
      this.equippedWeapon === 'abyssal_sovereign_staff'
        ? 1.4
        : this.equippedWeapon === 'phantom_pact_staff'
          ? 1.2
          : 1.0;
    const advBonus = this.advancementTier === 2 ? 1.45 : this.advancementTier === 1 ? 1.2 : 1.0;
    const baseDmg = Math.max(this.getEquippedSpec().monsterDamage, summon.attackDamage);
    const dmg = Math.round(baseDmg * meta.damageMult * staffBonus * advBonus);

    this.sound.playMonsterAttack(summon.species, sm.isBoss);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);

    let impactX = sm.x + Math.sin(this.playerYaw) * 3.5;
    let impactZ = sm.z + Math.cos(this.playerYaw) * 3.5;
    if (target) {
      sm.yaw = Math.atan2(target.x - sm.x, target.z - sm.z);
      sm.group.rotation.y = sm.yaw;
      impactX = target.x;
      impactZ = target.z;
    }

    if (meta.kind === 'dash' && target) {
      const dist = Math.hypot(target.x - sm.x, target.z - sm.z);
      const step = Math.max(0, dist - target.radius - 0.8);
      const nx = sm.x + Math.sin(sm.yaw) * step;
      const nz = sm.z + Math.cos(sm.yaw) * step;
      this.particles.spawnBurst(sm.x, sm.y + 0.7, sm.z, accentInt, 12, 4.0);
      sm.x = nx;
      sm.z = nz;
      sm.y = this.inWaterfallCavern
        ? WATERFALL_CAVERN_Y
        : this.inTrialDungeon
          ? TRIAL_DUNGEON_Y
          : getTerrainHeight(nx, nz);
      sm.group.position.set(sm.x, sm.y, sm.z);
      impactX = sm.x;
      impactZ = sm.z;
    } else if (meta.kind === 'projectile') {
      const endY = target ? target.y + 0.85 : sm.y + 0.9;
      this.spawnProjectileTrail(sm.x, sm.y + 0.95, sm.z, impactX, endY, impactZ, accentInt);
    } else {
      impactX = target && meta.kind === 'vortex' ? target.x : sm.x;
      impactZ = target && meta.kind === 'vortex' ? target.z : sm.z;
    }

    const impactY = this.inWaterfallCavern
      ? WATERFALL_CAVERN_Y
      : this.inTrialDungeon
        ? TRIAL_DUNGEON_Y
        : getTerrainHeight(impactX, impactZ);
    this.particles.spawnRing(impactX, impactY + 0.16, impactZ, accentInt, Math.min(6.8, meta.radius));
    this.particles.spawnBurst(impactX, impactY + 0.85, impactZ, accentInt, 24, 5.6);

    if (meta.kind === 'buff_heal') {
      const healAmt = Math.round(this.maxHp * 0.16);
      this.hp = Math.min(this.maxHp, this.hp + healAmt);
      summon.hp = Math.min(summon.maxHp, summon.hp + Math.round(summon.maxHp * 0.25));
      this.particles.spawnRing(this.playerX, this.playerY + 0.15, this.playerZ, 0x34d399, 2.5);
    }

    const hitRadius = meta.kind === 'projectile' ? 3.8 : meta.radius;
    let hits = 0;
    for (const m of this.monsters) {
      if (m.isDead || !m.group.visible) continue;
      const d = Math.hypot(m.x - impactX, m.z - impactZ);
      if (d <= hitRadius + m.radius) {
        if (meta.kind === 'vortex') {
          m.x = THREE.MathUtils.lerp(m.x, impactX, 0.32);
          m.z = THREE.MathUtils.lerp(m.z, impactZ, 0.32);
          m.slowTimer = Math.max(m.slowTimer, 3.5);
          this.interruptBossTelegraph(m);
        } else if (meta.kind === 'dash') {
          this.interruptBossTelegraph(m);
        }
        this.damageMonster(m, dmg, meta.kind === 'dash' ? 7.8 : 5.4, `${tr(summon.label)}·${tr(meta.shortName)}`);
        hits++;
      }
    }
    if (hits === 0) {
      this.spawnFeedback(`${tr(summon.label)}: ${tr(meta.name)}!`, meta.accentHex, sm.x, sm.y + 1.9, sm.z);
    }
    this.gainProficiencyExp('combat', hits > 0 ? 12 + hits * 4 : 6);
    this.emitHudSnapshot();
    return true;
  }

  private updateSoulWisps(dt: number): void {
    for (let i = this.soulWisps.length - 1; i >= 0; i--) {
      const w = this.soulWisps[i];
      w.ttl -= dt;
      if (w.ttl <= 0) {
        this.scene.remove(w.group);
        this.disposeObject3D(w.group);
        this.soulWisps.splice(i, 1);
        continue;
      }
      w.core.rotation.y += dt * 2.4;
      w.core.position.y = 0.88 + Math.sin(this.elapsedTime * 3.5 + i) * 0.18;
      w.ring.rotation.z -= dt * 1.8;
    }
  }

  private updateActiveSummons(dt: number): void {
    if (this.activeSummons.length === 0) return;
    const isPlaying = this.phase === 'playing';
    for (let i = 0; i < this.activeSummons.length; i++) {
      const s = this.activeSummons[i];
      const sm = s.monster;
      if (s.skillCooldowns[0] > 0) s.skillCooldowns[0] = Math.max(0, s.skillCooldowns[0] - dt);
      if (s.skillCooldowns[1] > 0) s.skillCooldowns[1] = Math.max(0, s.skillCooldowns[1] - dt);
      if (s.autoAttackCd > 0) s.autoAttackCd = Math.max(0, s.autoAttackCd - dt);
      if (s.skillAnimTimer > 0) s.skillAnimTimer = Math.max(0, s.skillAnimTimer - dt);
      if (sm.attackAnimTimer > 0) sm.attackAnimTimer = Math.max(0, sm.attackAnimTimer - dt);

      // Find nearby enemy to assist owner
      let nearestEnemy: WorldMonster | null = null;
      let nearestDist = Infinity;
      if (isPlaying) {
        for (const m of this.monsters) {
          if (m.isDead || !m.group.visible) continue;
          const dOwner = Math.hypot(m.x - this.playerX, m.z - this.playerZ);
          if (dOwner <= 13.5 && dOwner < nearestDist) {
            nearestDist = dOwner;
            nearestEnemy = m;
          }
        }
      }

      const flankAngle = this.playerYaw + (i === 0 ? -2.25 : 2.25);
      const anchorX = this.playerX + Math.sin(flankAngle) * 2.4;
      const anchorZ = this.playerZ + Math.cos(flankAngle) * 2.4;

      let targetX = anchorX;
      let targetZ = anchorZ;
      let stopDist = 0.45;
      if (nearestEnemy) {
        targetX = nearestEnemy.x;
        targetZ = nearestEnemy.z;
        stopDist = Math.max(1.3, nearestEnemy.radius + sm.radius * 0.75);
      }

      const dx = targetX - sm.x;
      const dz = targetZ - sm.z;
      const d = Math.hypot(dx, dz);
      let moving = false;

      if (d > 24) {
        // Teleport to player side if too far behind
        sm.x = anchorX;
        sm.z = anchorZ;
      } else if (d > stopDist) {
        moving = true;
        const moveSpd = nearestEnemy ? Math.max(6.8, sm.moveSpeed * 1.35) : Math.min(10.5, Math.max(5.8, d * 2.1));
        sm.x += (dx / Math.max(d, 0.001)) * moveSpd * dt;
        sm.z += (dz / Math.max(d, 0.001)) * moveSpd * dt;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - sm.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        sm.yaw += diff * (1 - Math.exp(-10 * dt));
      } else if (nearestEnemy) {
        sm.yaw = Math.atan2(nearestEnemy.x - sm.x, nearestEnemy.z - sm.z);
        if (s.autoAttackCd <= 0 && s.skillAnimTimer <= 0) {
          s.autoAttackCd = 1.35;
          sm.attackAnimDuration = 0.45;
          sm.attackAnimTimer = 0.45;
          this.particles.spawnBurst(nearestEnemy.x, nearestEnemy.y + 0.7, nearestEnemy.z, parseInt(s.accentHex.replace('#', ''), 16) || 0xa855f7, 7, 3.2);
          this.damageMonster(nearestEnemy, Math.round(s.attackDamage * 0.72), 3.6, s.label);
        }
      } else {
        let diff = this.playerYaw - sm.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        sm.yaw += diff * (1 - Math.exp(-6 * dt));
      }

      sm.y = this.inWaterfallCavern
        ? WATERFALL_CAVERN_Y
        : this.inTrialDungeon
          ? TRIAL_DUNGEON_Y
          : getTerrainHeight(sm.x, sm.z);
      sm.group.position.set(sm.x, sm.y, sm.z);
      sm.group.rotation.y = sm.yaw;

      // Simple articulation & hop animation for summoned monsters
      sm.hopPhase += dt * (moving ? 7.6 : 2.5);
      const bounce = moving ? Math.abs(Math.sin(sm.hopPhase)) * 0.1 : Math.sin(sm.hopPhase) * 0.025;
      sm.bodyGroup.position.y = bounce;
      if (sm.legs.length >= 2) {
        const stride = moving ? Math.sin(sm.hopPhase) * 0.52 : 0;
        sm.legs[0].rotation.x = stride;
        sm.legs[1].rotation.x = -stride;
        if (sm.legs.length >= 4) {
          sm.legs[2].rotation.x = -stride;
          sm.legs[3].rotation.x = stride;
        }
      }
      if (sm.orbitalGroup) {
        sm.orbitalGroup.rotation.y += dt * 2.4;
      }
    }
  }

  private buildWarriorSkillsSnapshot(): WarriorSkillSnapshot[] {
    return this.equippedSkillSlots.map((id, idx) => {
      const s = this.getSkillComputedStats(id);
      return {
        id: s.spec.id,
        rank: s.rank,
        maxRank: s.spec.maxRank,
        cooldownRemaining: Number(this.getSkillCooldown(id).toFixed(1)),
        cooldownTotal: s.cooldownTotal,
        staminaCost: s.spec.staminaCost,
        damageMult: s.damageMult,
        radius: s.radius,
        buffDuration: s.buffDuration,
        healPct: s.healPct,
        atkBonusPct: s.atkBonusPct,
        defBonusPct: s.defBonusPct,
        equippedSlot: idx,
      };
    });
  }

  private buildAllSkillsSnapshot(): WarriorSkillSnapshot[] {
    return getAllAvailableSkillsCatalog(this.playerClass, this.capturedMonsters).map((spec) => {
      const s = this.getSkillComputedStats(spec.id);
      const slotIdx = this.equippedSkillSlots.indexOf(spec.id);
      return {
        id: spec.id,
        rank: s.rank,
        maxRank: s.spec.maxRank,
        cooldownRemaining: Number(this.getSkillCooldown(spec.id).toFixed(1)),
        cooldownTotal: s.cooldownTotal,
        staminaCost: s.spec.staminaCost,
        damageMult: s.damageMult,
        radius: s.radius,
        buffDuration: s.buffDuration,
        healPct: s.healPct,
        atkBonusPct: s.atkBonusPct,
        defBonusPct: s.defBonusPct,
        equippedSlot: slotIdx >= 0 ? slotIdx : undefined,
      };
    });
  }

  private buildProficienciesSnapshot(): ProficiencySnapshot[] {
    return PROFICIENCY_CATALOG.map((spec) => {
      const st = this.proficiencies[spec.id];
      const lvlDelta = Math.max(0, st.level - 1);
      let bonusSummary = '';
      if (spec.id === 'combat') {
        bonusSummary = tx(
          `공격력 +${lvlDelta * 6}% · 치명타 ${(5 + lvlDelta * 2.5).toFixed(1)}%`,
          `ATK +${lvlDelta * 6}% · Crit ${(5 + lvlDelta * 2.5).toFixed(1)}%`,
          `攻撃力 +${lvlDelta * 6}% · 会心 ${(5 + lvlDelta * 2.5).toFixed(1)}%`,
        );
      } else if (spec.id === 'logging') {
        bonusSummary = tx(
          `벌목 위력 +${lvlDelta * 10}% · 추가 원목 ${Math.min(100, lvlDelta * 12)}%`,
          `Logging Power +${lvlDelta * 10}% · Bonus Wood ${Math.min(100, lvlDelta * 12)}%`,
          `伐採威力 +${lvlDelta * 10}% · 追加原木 ${Math.min(100, lvlDelta * 12)}%`,
        );
      } else if (spec.id === 'mining') {
        bonusSummary = tx(
          `채광 위력 +${lvlDelta * 10}% · 추가 광물 ${Math.min(100, lvlDelta * 12)}%`,
          `Mining Power +${lvlDelta * 10}% · Bonus Ore ${Math.min(100, lvlDelta * 12)}%`,
          `採掘威力 +${lvlDelta * 10}% · 追加鉱物 ${Math.min(100, lvlDelta * 12)}%`,
        );
      } else {
        bonusSummary = tx(
          `최대 HP +${lvlDelta * 6} · 기력 +${lvlDelta * 5}`,
          `Max HP +${lvlDelta * 6} · Stamina +${lvlDelta * 5}`,
          `最大HP +${lvlDelta * 6} · 気力 +${lvlDelta * 5}`,
        );
      }
      return {
        id: spec.id,
        level: st.level,
        exp: st.exp,
        nextExp: st.nextExp,
        rankTitle: tr(getProficiencyRankTitle(st.level)),
        bonusSummary,
      };
    });
  }

  private applyPlayerDamage(rawDamage: number, sourceLabel?: string): void {
    if (this.gameMode === 'creative') return;
    const reduction = this.getPlayerDamageReduction();
    const taken = Math.max(2, Math.round(rawDamage * (1 - reduction)));
    this.hp = Math.max(0, this.hp - taken);
    this.playerStats.damageTaken += taken;
    this.sound.playPlayerHurt();
    this.shakeIntensity = Math.max(this.shakeIntensity, rawDamage > 22 ? 0.22 : 0.14);
    this.particles.spawnBurst(this.playerX, this.playerY + 0.9, this.playerZ, 0xf87171, 12, 3.6);
    this.spawnFeedback(
      sourceLabel ? `${tr(sourceLabel)} -${taken} HP` : `-${taken} HP`,
      '#f87171',
      this.playerX,
      this.playerY + 2.05,
      this.playerZ,
    );

    if (this.hp <= 0) {
      this.playerStats.deathsCount += 1;
      if (this.trialTowerActiveFloor !== null) {
        this.exitTrialTower(true);
      }
      if (this.inWaterfallCavern) {
        this.exitWaterfallCavern(true);
      }
      this.hp = this.maxHp;
      this.stamina = this.maxStamina;
      this.playerX = 0;
      this.playerZ = 6.2;
      this.playerY = getTerrainHeight(0, 6.2);
      this.velX = 0;
      this.velY = 0;
      this.velZ = 0;
      for (const other of this.monsters) {
        other.aggroTimer = 0;
        other.telegraphTimer = 0;
        other.telegraphLabel = null;
        if (other.telegraphGroup) other.telegraphGroup.visible = false;
      }
      this.showBanner(
        tx(
          '체력이 소진되어 모닥불 캠프로 안전하게 복귀했습니다 (HP 회복 완료)',
          'Exhausted! Safely returned to the Campfire (HP Restored)',
          '体力が尽きたため焚き火キャンプへ帰還しました（HP全回復）',
        ),
      );
    }
    this.emitHudSnapshot();
  }

  private damageMonster(m: WorldMonster, baseDamage: number, knockForce: number, skillLabel?: string): void {
    if (m.isDead) return;

    const isCrit = Math.random() < this.getCombatCritChance();
    const jewelBonuses = this.getJewelBonusSummary();
    const scaled = Math.max(
      1,
      Math.round(baseDamage * this.getCombatAtkMultiplier() * (isCrit ? 1.65 : 1.0)) +
        jewelBonuses.waterBonusDmg,
    );

    m.hp = Math.max(0, m.hp - scaled);
    this.playerStats.damageDealt += scaled;
    m.hitFlashTimer = 0.16;
    if (this.gameMode !== 'creative') {
      m.aggroTimer = m.isBoss ? 15.0 : 9.0;
    }

    const dx = m.x - this.playerX;
    const dz = m.z - this.playerZ;
    const dist = Math.max(Math.hypot(dx, dz), 0.001);
    const bossResist = m.isBoss ? 0.42 : m.species === 'earth_slime' ? 0.45 : 1.0;
    m.knockVelX = (dx / dist) * knockForce * bossResist;
    m.knockVelZ = (dz / dist) * knockForce * bossResist;

    if (!skillLabel) {
      this.sound.playMonsterHit();
    }
    this.particles.spawnBurst(
      m.x,
      m.y + (m.isBoss ? 1.35 : 0.75),
      m.z,
      isCrit ? 0xfde047 : m.species === 'forest_slime' ? 0x34d399 : 0xfbbf24,
      isCrit ? 18 : 12,
      isCrit ? 5.2 : 4.4,
    );
    if (jewelBonuses.waterCount > 0) {
      this.particles.spawnBurst(m.x, m.y + 0.9, m.z, 0x38bdf8, 5, 3.1);
    }
    this.shakeIntensity = Math.max(this.shakeIntensity, m.hp <= 0 ? (m.isBoss ? 0.3 : 0.15) : isCrit ? 0.11 : 0.075);

    if (m.hp <= 0) {
      this.hitstopTimer = m.isBoss ? 0.08 : 0.04;
      m.isDead = true;
      m.respawnTimer = m.respawnDuration;
      m.group.visible = false;
      m.aggroTimer = 0;
      m.telegraphTimer = 0;
      m.telegraphLabel = null;
      if (m.telegraphGroup) m.telegraphGroup.visible = false;

      this.monstersDefeated += 1;
      this.playerStats.monstersDefeated += 1;
      if (m.species.endsWith('_spirit')) {
        this.playerStats.spiritsDefeated += 1;
      }
      if (m.isBoss) {
        this.playerStats.bossesDefeated += 1;
      }
      this.recordDailyProgress('daily_hunt_monsters', 1);
      if (this.mpConnected && this.remotePlayers.size > 0) {
        this.recordDailyProgress('daily_coop_challenge', 1);
      }
      const lootParts: string[] = [];
      if (m.drops.leather > 0) {
        this.inventory.leather += m.drops.leather;
        this.leatherGathered += m.drops.leather;
        lootParts.push(`${tr('가죽')} +${m.drops.leather}`);
      }
      if (m.drops.fang > 0) {
        this.inventory.fang += m.drops.fang;
        lootParts.push(`${tr('송곳니')} +${m.drops.fang}`);
      }
      if (m.drops.essence > 0) {
        this.inventory.essence += m.drops.essence;
        lootParts.push(`${tr('정수')} +${m.drops.essence}`);
      }
      if (m.drops.iron && m.drops.iron > 0) {
        this.inventory.iron += m.drops.iron;
        this.ironGathered += m.drops.iron;
        lootParts.push(`${tr('철광석')} +${m.drops.iron}`);
      }
      if (m.drops.crystal && m.drops.crystal > 0) {
        this.inventory.crystal += m.drops.crystal;
        lootParts.push(`${tr('마력 수정')} +${m.drops.crystal}`);
      }
      if ((m.drops as any).flame_stone && (m.drops as any).flame_stone > 0) {
        this.inventory.flame_stone = (this.inventory.flame_stone || 0) + (m.drops as any).flame_stone;
        lootParts.push(`${tr('불의 돌')} +${(m.drops as any).flame_stone}`);
      }
      // Wild beasts & bosses also drop hearty Roasted Meat for hunger survival
      const meatDrop = m.isBoss
        ? 3
        : m.species === 'meadow_boar' || m.species === 'ember_wolf' || m.species === 'frost_wolf'
          ? 2
          : Math.random() < 0.55
            ? 1
            : 0;
      if (meatDrop > 0) {
        this.inventory.meat += meatDrop;
        lootParts.push(`${tr('구운 고기')} +${meatDrop}`);
      }

      const mobLabel = tr(m.label);
      if (m.isTrialBoss && m.trialFloor) {
        const clearedFloor = m.trialFloor;
        const firstClear = clearedFloor > this.trialTowerHighestCleared;
        if (m.trialPotionDrop && m.trialPotionDrop > 0) {
          this.inventory.potion += m.trialPotionDrop;
          lootParts.push(`${tr('치유 물약')} +${m.trialPotionDrop}`);
        }
        this.bossesDefeated += 1;
        this.trialTowerHighestCleared = Math.max(this.trialTowerHighestCleared, clearedFloor);
        this.playerStats.trialTowerMaxFloor = Math.max(
          this.playerStats.trialTowerMaxFloor,
          this.trialTowerHighestCleared,
        );
        this.trialTowerLastCleared = clearedFloor;
        this.trialTowerActiveFloor = null;
        this.trialBossId = null;
        if (this.trialArenaRing) this.trialArenaRing.visible = false;
        m.hpBar?.dispose();
        this.scene.remove(m.group);
        const idx = this.monsters.indexOf(m);
        if (idx >= 0) this.monsters.splice(idx, 1);

        let masteryNote = '';
        if (firstClear && clearedFloor % 5 === 0) {
          this.skillMasteryPoints += 1;
          masteryNote = tx(' · 스킬 마스터리 +1P', ' · Skill Mastery +1P', ' · スキルマスタリー +1P');
        }
        this.sound.playMasteryUp();
        this.particles.spawnBurst(m.x, m.y + 1.5, m.z, 0x62e5ff, 40, 7.6);
        this.particles.spawnRing(m.x, m.y + 0.12, m.z, 0xfde047, 5.8);
        this.particles.spawnRing(m.x, m.y + 0.32, m.z, 0x38bdf8, 4.2);
        this.spawnFeedback(
          tx(
            `[시련의 탑 ${clearedFloor}층 클리어!] ${mobLabel}${masteryNote}`,
            `[Trial Tower F${clearedFloor} Cleared!] ${mobLabel}${masteryNote}`,
            `[試練の塔 ${clearedFloor}階クリア！] ${mobLabel}${masteryNote}`,
          ),
          '#62e5ff',
          m.x,
          m.y + 2.6,
          m.z,
        );
        const nextUnlockText =
          clearedFloor < TRIAL_TOWER_FLOORS.length
            ? tx(` · ${clearedFloor + 1}층 상층 포털 개방!`, ` · F${clearedFloor + 1} Portal Unlocked!`, ` · ${clearedFloor + 1}階ポータル開放！`)
            : tx(' · 시련의 탑 30층 완전 정복!', ' · Trial Tower 30F Conquered!', ' · 試練の塔30階完全制覇！');
        this.showBanner(
          tx(
            `시련의 탑 ${clearedFloor}층 [${mobLabel}] 격파! (${lootParts.join(' · ')}${masteryNote})${nextUnlockText}`,
            `Trial Tower F${clearedFloor} [${mobLabel}] Defeated! (${lootParts.join(' · ')}${masteryNote})${nextUnlockText}`,
            `試練の塔 ${clearedFloor}階 [${mobLabel}] 撃破！（${lootParts.join(' · ')}${masteryNote}）${nextUnlockText}`,
          ),
        );
        this.gainProficiencyExp('combat', 110);
        this.recordDailyProgress('daily_coop_challenge', 1);
        if (this.mpClient && this.mpConnected) {
          this.mpClient.sendPlayerEvent('boss_defeat', `시련의 탑 ${clearedFloor}층 ${m.label}`);
        }
        this.saveGame(true);
      } else if (m.species === 'wave_drop_boss') {
        this.bossesDefeated += 1;
        this.skillMasteryPoints += 1;
        this.inventory.water_jewel = (this.inventory.water_jewel ?? 0) + 2;
        this.inventory.crystal += 3;
        this.inventory.essence += 5;
        lootParts.push(`${tr('물 보석')} +2`, `${tr('마력 수정')} +3`, `${tr('정수')} +5`);

        if (m.id === this.waveDropBossId) {
          this.waveDropBossId = null;
        }
        this.activeWaveDropPattern = null;
        this.clearBossHazards();
        if (this.inWaterfallCavern) {
          m.hpBar?.dispose();
          this.scene.remove(m.group);
          const idx = this.monsters.indexOf(m);
          if (idx >= 0) this.monsters.splice(idx, 1);
        }

        this.sound.playMasteryUp();
        this.sound.playWaterSplash(1.0);
        this.particles.spawnBurst(m.x, m.y + 1.6, m.z, 0x38bdf8, 46, 8.2);
        this.particles.spawnRing(m.x, m.y + 0.15, m.z, 0x67e8f9, 6.2);
        this.particles.spawnRing(m.x, m.y + 0.35, m.z, 0xfde047, 4.4);
        this.spawnFeedback(
          tx(
            `[폭포의 수호자 토벌!] 물 보석 +2 · 스킬 포인트 +1`,
            `[Waterfall Guardian Slain!] Water Jewel +2 · Skill Pt +1`,
            `[滝の守護者討伐！] 水の宝石 +2 · スキルP +1`,
          ),
          '#67e8f9',
          m.x,
          m.y + 2.7,
          m.z,
        );
        this.showBanner(
          tx(
            `[폭포의 수호자 · 웨이브 드롭] 격파! 물 보석 +2 획득 — 가방(I) 방어구 아래 월륜 마스터리에 장착하세요!`,
            `[Guardian · Wave Drop] Defeated! +2 Water Jewels — Equip in Moon Jewel Mastery under Armor in Bag (I)!`,
            `[滝の守護者 · ウェイブドロップ] 撃破！水の宝石+2獲得 — バッグ(I)の月輪マスタリーに装着しよう！`,
          ),
        );
        this.gainProficiencyExp('combat', 120);
        this.recordDailyProgress('daily_coop_challenge', 1);
        if (this.mpClient && this.mpConnected) {
          this.mpClient.sendPlayerEvent('boss_defeat', '폭포의 수호자 · 웨이브 드롭');
        }
        this.saveGame(true);
      } else if (m.isBoss) {
        this.bossesDefeated += 1;
        this.skillMasteryPoints += 1;
        this.sound.playMasteryUp();
        this.particles.spawnBurst(m.x, m.y + 1.4, m.z, 0xfde047, 36, 7.2);
        this.particles.spawnRing(m.x, m.y + 0.1, m.z, 0xf59e0b, 5.2);
        this.particles.spawnRing(m.x, m.y + 0.3, m.z, 0x38bdf8, 3.8);
        this.spawnFeedback(
          tx(
            `[중간 보스 토벌!] ${mobLabel} · 스킬 포인트 +1`,
            `[Mid-Boss Slain!] ${mobLabel} · Skill Pt +1`,
            `[中ボス討伐！] ${mobLabel} · スキルP +1`,
          ),
          '#fde047',
          m.x,
          m.y + 2.5,
          m.z,
        );
        this.showBanner(
          tx(
            `중간 보스 [${mobLabel}] 토벌 성공! (${lootParts.join(' · ')} · 스킬 마스터리 +1P)`,
            `Defeated Mid-Boss [${mobLabel}]! (${lootParts.join(' · ')} · Mastery +1P)`,
            `中ボス [${mobLabel}] 討伐成功！（${lootParts.join(' · ')} · マスタリー +1P）`,
          ),
        );
        this.gainProficiencyExp('combat', 90);
        this.recordDailyProgress('daily_coop_challenge', 1);
        if (this.mpClient && this.mpConnected) {
          this.mpClient.sendPlayerEvent('boss_defeat', m.label);
        }
        this.saveGame(true);
      } else {
        this.sound.playMonsterDefeat();
        this.particles.spawnBurst(m.x, m.y + 0.85, m.z, 0xfde047, 22, 5.4);
        this.particles.spawnRing(m.x, m.y, m.z, 0xf59e0b, 2.4);
        this.spawnFeedback(
          tx(
            `${mobLabel} 처치! ${lootParts.join(' · ')}`,
            `${mobLabel} defeated! ${lootParts.join(' · ')}`,
            `${mobLabel} 撃破！ ${lootParts.join(' · ')}`,
          ),
          '#fde047',
          m.x,
          m.y + 1.85,
          m.z,
        );
        this.gainProficiencyExp('combat', 28);
      }
      if (this.playerClass === 'summoner' && !m.isTrialBoss && m.species !== 'wave_drop_boss') {
        this.spawnSoulWisp(m.species, m.label, m.x, m.y, m.z);
      }
      this.gainExp(m.expReward);
    } else {
      const prefix = skillLabel ? `${tr(skillLabel)} ` : '';
      const critTag = isCrit ? tx(' 치명타!', ' CRIT!', ' 会心！') : '';
      this.spawnFeedback(
        `${prefix}-${scaled}${critTag} (${m.hp}/${m.maxHp})`,
        isCrit ? '#fde047' : skillLabel ? '#7dd3fc' : '#fca5a5',
        m.x,
        m.y + (m.isBoss ? 2.2 : 1.55),
        m.z,
      );
      if (!skillLabel) {
        this.gainProficiencyExp('combat', 8);
      }
    }
  }

  public startTrialTowerFloor(floor: number): boolean {
    this.ensureWorldBooted();
    const spec = TRIAL_TOWER_FLOORS.find((f) => f.floor === floor);
    if (!spec) return false;
    if (floor > this.trialTowerHighestCleared + 1) {
      this.showBanner(
        tx(
          `${floor - 1}층 보스를 먼저 격파해야 도전할 수 있습니다.`,
          `Defeat the Floor ${floor - 1} boss first to unlock this floor.`,
          `${floor - 1}階のボスを先に撃破すると挑戦できます。`,
        ),
      );
      return false;
    }

    // Save overworld return position only when entering from outside the dungeon
    if (!this.inTrialDungeon) {
      const distTower = Math.hypot(this.playerX - 24.0, this.playerZ - -72.0);
      this.dungeonReturnPos =
        distTower < 35
          ? { x: this.playerX, z: this.playerZ }
          : { x: 24.0, z: -56.0 };
    }

    // Clear any lingering trial boss without leaving the dungeon
    if (this.trialBossId) {
      const idx = this.monsters.findIndex((m) => m.id === this.trialBossId);
      if (idx >= 0) {
        this.disposeMonsterInstance(this.monsters[idx]);
        this.monsters.splice(idx, 1);
      }
      this.trialBossId = null;
    }

    if (!this.trialDungeonRig) {
      this.trialDungeonRig = createTrialDungeonArena();
      this.scene.add(this.trialDungeonRig.group);
    }
    this.trialDungeonRig.setFloorTheme(spec.floor, spec.accentHex);

    // Teleport player into the isolated 3D Trial Tower Dungeon Chamber facing North toward the Boss & Ascending Stairs
    this.inTrialDungeon = true;
    this.isSwimming = false;
    this.breath = this.maxBreath;
    this.playerX = TRIAL_DUNGEON_X;
    this.playerZ = TRIAL_DUNGEON_Z + 10.5;
    this.playerY = TRIAL_DUNGEON_Y;
    this.velX = 0;
    this.velY = 0;
    this.velZ = 0;
    this.playerYaw = Math.PI;
    this.cameraYaw = 0;
    this.hp = Math.max(this.hp, Math.round(this.maxHp * 0.85));
    this.stamina = this.maxStamina;

    const bossX = TRIAL_DUNGEON_X;
    const bossZ = TRIAL_DUNGEON_Z - 6.2;
    const boss = this.monsterLib.createTrialBoss(spec, bossX, bossZ, TRIAL_DUNGEON_Y);
    boss.aggroTimer = 60.0;
    this.monsters.push(boss);
    this.scene.add(boss.group);

    this.trialTowerActiveFloor = spec.floor;
    this.trialTowerLastCleared = null;
    this.trialBossId = boss.id;

    const weakLabel = tr(ELEMENT_META[spec.weakness].label);
    this.sound.playBossRoar();
    this.particles.spawnRing(bossX, TRIAL_DUNGEON_Y + 0.15, bossZ, Number(spec.accentHex.replace('#', '0x')), 6.2);
    this.particles.spawnBurst(bossX, TRIAL_DUNGEON_Y + 1.6, bossZ, Number(spec.accentHex.replace('#', '0x')), 32, 6.5);
    this.showBanner(
      tx(
        `시련의 탑 던전 ${spec.floor}층 입장! [${tr(spec.bossName)}] 출현 · 약점 속성: ${weakLabel}`,
        `Entered Trial Tower F${spec.floor}! [${tr(spec.bossName)}] Appeared · Weakness: ${weakLabel}`,
        `試練の塔ダンジョン ${spec.floor}階入場！[${tr(spec.bossName)}] 出現 · 弱点属性: ${weakLabel}`,
      ),
    );
    this.emitHudSnapshot();
    return true;
  }

  public exitTrialTower(silent = false): void {
    if (this.trialBossId) {
      const idx = this.monsters.findIndex((m) => m.id === this.trialBossId);
      if (idx >= 0) {
        this.disposeMonsterInstance(this.monsters[idx]);
        this.monsters.splice(idx, 1);
      }
      this.trialBossId = null;
    }
    this.trialTowerActiveFloor = null;
    if (this.inTrialDungeon) {
      this.inTrialDungeon = false;
      this.playerX = this.dungeonReturnPos.x;
      this.playerZ = this.dungeonReturnPos.z;
      this.playerY = getTerrainHeight(this.playerX, this.playerZ);
      this.velX = 0;
      this.velY = 0;
      this.velZ = 0;
    }
    if (this.trialArenaRing) {
      this.trialArenaRing.visible = false;
    }
    if (!silent) {
      this.showBanner(
        tx(
          '시련의 탑 던전에서 필드로 귀환했습니다.',
          'Returned from Trial Tower Dungeon to the overworld.',
          '試練の塔ダンジョンからフィールドへ帰還しました。',
        ),
      );
      this.emitHudSnapshot();
    }
  }

  private getWaveDropHost(): WaveDropCombatHost {
    return {
      playerX: this.playerX,
      playerZ: this.playerZ,
      elapsedTime: this.elapsedTime,
      playerHurtCooldown: this.playerHurtCooldown,
      sound: this.sound,
      particles: this.particles,
      addShake: (amt) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, amt);
      },
      drainStamina: (amt) => {
        this.stamina = Math.max(0, this.stamina - amt);
      },
      movePlayerBy: (dx, dz) => {
        this.playerX += dx;
        this.playerZ += dz;
      },
      applyPlayerDamage: (dmg, src) => {
        this.applyPlayerDamage(dmg, src);
      },
    };
  }

  private initBossHazardPool(): void {
    if (this.bossHazardGroup) return;
    const pool = createBossHazardPool(this.scene);
    this.bossHazardGroup = pool.group;
    this.bossHazards = pool.hazards;
  }

  private clearBossHazards(): void {
    clearBossHazardsPool(this.bossHazards);
  }

  private executeWaveDropPattern(boss: WorldMonster, pat: WaveDropPatternSpec): void {
    executeWaveDropBossPattern(this.getWaveDropHost(), this.bossHazards, boss, pat);
  }

  private updateBossHazards(dt: number): void {
    if (!this.bossHazardGroup) return;
    if (!this.inWaterfallCavern || this.phase !== 'playing') {
      this.clearBossHazards();
      return;
    }
    const host = this.getWaveDropHost();
    updateWaveDropHazards(host, this.bossHazards, dt);
    this.playerHurtCooldown = host.playerHurtCooldown;
  }

  public enterWaterfallCavern(): void {
    this.ensureWorldBooted();
    if (!this.waterfallCavernRig) {
      this.waterfallCavernRig = createWaterfallCavernArena();
      this.scene.add(this.waterfallCavernRig.group);
    }
    this.initBossHazardPool();

    if (!this.inWaterfallCavern) {
      this.waterfallReturnPos = { x: 22.5, z: 13.5 };
    }
    this.inWaterfallCavern = true;
    this.waterfallDwellTimer = 0;
    this.isSwimming = false;
    this.isFlying = false;
    this.breath = this.maxBreath;
    this.playerX = WATERFALL_CAVERN_X;
    this.playerZ = WATERFALL_CAVERN_Z + 12.2;
    this.playerY = WATERFALL_CAVERN_Y;
    this.velX = 0;
    this.velY = 0;
    this.velZ = 0;
    this.playerYaw = Math.PI;
    this.cameraYaw = 0;
    this.hp = Math.max(this.hp, Math.round(this.maxHp * 0.88));
    this.stamina = this.maxStamina;

    if (this.waveDropBossId) {
      const idx = this.monsters.findIndex((m) => m.id === this.waveDropBossId);
      if (idx >= 0) {
        this.disposeMonsterInstance(this.monsters[idx]);
        this.monsters.splice(idx, 1);
      }
      this.waveDropBossId = null;
    }
    this.clearBossHazards();

    const bossX = WATERFALL_CAVERN_X;
    const bossZ = WATERFALL_CAVERN_Z - 5.2;
    const boss = this.monsterLib.createMonster(
      `wave_drop_boss_${Date.now()}`,
      'wave_drop_boss',
      bossX,
      bossZ,
      10,
    );
    boss.y = WATERFALL_CAVERN_Y;
    boss.group.position.set(bossX, WATERFALL_CAVERN_Y, bossZ);
    boss.aggroTimer = 999;
    boss.bossSpecialCooldown = 2.4;
    this.monsters.push(boss);
    this.scene.add(boss.group);
    this.waveDropBossId = boss.id;
    this.waveDropPatternCursor = 0;
    this.activeWaveDropPattern = null;

    this.waveDropIntroSeq += 1;
    this.waveDropIntroEvent = {
      seq: this.waveDropIntroSeq,
      title: tx('폭포의 수호자', 'Guardian of the Waterfall', '滝の守護者'),
      subtitle: tx(
        '천년의 물결이 빚어낸 심연의 결정 · 27격류의 시련이 깨어난다',
        'Abyssal Crystal forged by millennia of tides · 27-Current Trial awakens',
        '千年の波が紡ぐ深淵の結晶 · 27激流の試練が目覚める',
      ),
      name: tx('웨이브 드롭', 'Wave Drop', 'ウェイブドロップ'),
    };

    this.sound.playCavernEnter();
    this.sound.playWaveDropIntro();
    this.particles.spawnRing(bossX, WATERFALL_CAVERN_Y + 0.2, bossZ, 0x38bdf8, 7.2);
    this.particles.spawnBurst(bossX, WATERFALL_CAVERN_Y + 1.8, bossZ, 0x67e8f9, 42, 7.6);
    this.showBanner(
      tx(
        '숨겨진 폭포 동굴 진입! [폭포의 수호자 · 웨이브 드롭] 출현 (총 27가지 공격 패턴)',
        'Entered Hidden Waterfall Cavern! [Guardian · Wave Drop] Appears (27 Attack Patterns)',
        '隠された滝の洞窟へ進入！[滝の守護者 · ウェイブドロップ] 出現（全27攻撃パターン）',
      ),
    );
    this.emitHudSnapshot();
  }

  public exitWaterfallCavern(silent = false): void {
    this.clearBossHazards();
    if (this.waveDropBossId) {
      const idx = this.monsters.findIndex((m) => m.id === this.waveDropBossId);
      if (idx >= 0) {
        this.disposeMonsterInstance(this.monsters[idx]);
        this.monsters.splice(idx, 1);
      }
      this.waveDropBossId = null;
    }
    this.activeWaveDropPattern = null;
    this.waveDropIntroEvent = null;
    this.waterfallDwellTimer = 0;

    if (this.inWaterfallCavern) {
      this.inWaterfallCavern = false;
      this.playerX = this.waterfallReturnPos.x;
      this.playerZ = this.waterfallReturnPos.z;
      this.playerY = getTerrainHeight(this.playerX, this.playerZ);
      this.velX = 0;
      this.velY = 0;
      this.velZ = 0;
    }
    if (!silent) {
      this.sound.playCavernEnter();
      this.showBanner(
        tx(
          '숨겨진 폭포 동굴에서 호숫가로 귀환했습니다.',
          'Returned from Hidden Waterfall Cavern to the lakeside.',
          '隠された滝の洞窟から湖畔へ帰還しました。',
        ),
      );
      this.emitHudSnapshot();
    }
  }

  private volcanoBossId: string | null = null;

  public enterVolcanoCavern(): void {
    this.ensureWorldBooted();
    if (!this.volcanoCavernRig) {
      this.volcanoCavernRig = createVolcanoCavernArena();
      this.scene.add(this.volcanoCavernRig.group);
    }
    this.inVolcanoCavern = true;
    this.volcanoDwellTimer = 0;
    this.isSwimming = false;
    this.isFlying = false;
    this.breath = this.maxBreath;
    this.playerX = VOLCANO_CAVERN_X;
    this.playerZ = VOLCANO_CAVERN_Z + 12.2;
    this.playerY = VOLCANO_CAVERN_Y;
    this.velX = 0;
    this.velY = 0;
    this.velZ = 0;
    this.playerYaw = Math.PI;
    this.cameraYaw = 0;
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;

    if (this.volcanoBossId) {
      const idx = this.monsters.findIndex((m) => m.id === this.volcanoBossId);
      if (idx >= 0) {
        this.disposeMonsterInstance(this.monsters[idx]);
        this.monsters.splice(idx, 1);
      }
      this.volcanoBossId = null;
    }

    const bossX = VOLCANO_CAVERN_X;
    const bossZ = VOLCANO_CAVERN_Z - 5.2;
    const boss = this.monsterLib.createMonster(
      `volcano_boss_${Date.now()}`,
      'vermilion_phoenix_boss',
      bossX,
      bossZ,
      12,
    );
    boss.y = VOLCANO_CAVERN_Y;
    boss.group.position.set(bossX, VOLCANO_CAVERN_Y, bossZ);
    boss.aggroTimer = 999;
    boss.bossSpecialCooldown = 2.0;
    this.monsters.push(boss);
    this.scene.add(boss.group);
    this.volcanoBossId = boss.id;

    this.sound.playCavernEnter();
    this.particles.spawnRing(bossX, VOLCANO_CAVERN_Y + 0.2, bossZ, 0xff4500, 7.2);
    this.particles.spawnBurst(bossX, VOLCANO_CAVERN_Y + 1.8, bossZ, 0xfbbf24, 42, 7.6);
    this.showBanner(
      tx(
        '비밀 화산 동굴 진입! [남방의 수호신 · 불사조] 출현!',
        'Entered Secret Volcano Cavern! [Southern Guardian · Vermilion Phoenix] Appears!',
        '秘密の火山洞窟へ進入！[南方の守護神 · 朱雀] 出現！',
      ),
    );
    this.emitHudSnapshot();
  }

  public exitVolcanoCavern(silent = false): void {
    if (this.volcanoBossId) {
      const idx = this.monsters.findIndex((m) => m.id === this.volcanoBossId);
      if (idx >= 0) {
        this.disposeMonsterInstance(this.monsters[idx]);
        this.monsters.splice(idx, 1);
      }
      this.volcanoBossId = null;
    }
    this.volcanoDwellTimer = 0;
    if (this.inVolcanoCavern) {
      this.inVolcanoCavern = false;
      this.playerX = 12.0;
      this.playerZ = 215.0;
      this.playerY = getTerrainHeight(12.0, 215.0);
      this.velX = 0;
      this.velY = 0;
      this.velZ = 0;
    }
    if (!silent) {
      this.sound.playCavernEnter();
      this.showBanner(
        tx(
          '비밀 화산 동굴에서 화산 지대로 귀환했습니다.',
          'Returned from Secret Volcano Cavern to the Volcanic Highlands.',
          '秘密の火山洞窟から火山地帯へ帰還しました。',
        ),
      );
      this.emitHudSnapshot();
    }
  }

  private hitMonster(m: WorldMonster): void {
    if (this.gatherCooldown > 0 || m.isDead) return;
    this.cancelEmote(true);
    this.heldFoodMode = false;
    this.eatAnimTimer = 0;
    this.catRig?.setHeldFood(null);

    this.playerYaw = Math.atan2(m.x - this.playerX, m.z - this.playerZ);

    if (this.autoEquipTool && this.ownedWeapons.length > 1) {
      const combatWeapon = this.selectBestWeaponForContext('monster');
      if (combatWeapon !== this.equippedWeapon) {
        this.equipWeapon(combatWeapon, false, false);
      }
      this.manualEquipHoldTimer = 0;
    }

    const spec = this.getEquippedSpec();
    this.gatherCooldown = 0.38 / spec.swingSpeedMult;
    this.swingTimer = 1.0;

    if (spec.category === 'bow' || spec.category === 'staff' || spec.category === 'wand') {
      const trailColor =
        spec.category === 'bow'
          ? 0xa3e635
          : this.playerClass === 'summoner' || spec.id === 'soul_flame_staff' || spec.id === 'phantom_pact_staff' || spec.id === 'abyssal_sovereign_staff'
            ? 0xa855f7
            : spec.category === 'staff'
              ? 0x34d399
              : 0x38bdf8;
      this.spawnProjectileTrail(
        this.playerX,
        this.playerY + 1.02,
        this.playerZ,
        m.x,
        m.y + 0.85,
        m.z,
        trailColor,
      );
    } else if (
      this.playerClass === 'spellblade' ||
      spec.id === 'arcane_rune_sword' ||
      spec.id === 'astral_spellblade' ||
      spec.id === 'sovereign_magic_sword'
    ) {
      // 마도사: 근접 검격과 함께 푸른 마법 검기 탄환 + 주변 광역 검기 동시 발동!
      this.spawnProjectileTrail(
        this.playerX,
        this.playerY + 1.0,
        this.playerZ,
        m.x,
        m.y + 0.85,
        m.z,
        0x38bdf8,
      );
      this.particles.spawnRing(m.x, m.y + 0.25, m.z, 0x38bdf8, 2.8);
      let cleaveHits = 0;
      for (const other of this.monsters) {
        if (other === m || other.isDead || !other.group.visible) continue;
        if (Math.hypot(other.x - m.x, other.z - m.z) <= 4.2 + other.radius) {
          this.damageMonster(
            other,
            Math.round(spec.monsterDamage * 0.42),
            3.2,
            tx('마법 검기', 'Arcane Blade', '魔法剣気'),
          );
          cleaveHits++;
          if (cleaveHits >= 2) break;
        }
      }
    }

    if (spec.healOnHit && spec.healOnHit > 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + spec.healOnHit);
      this.spawnFeedback(`+${spec.healOnHit} HP`, '#6ee7b7', this.playerX, this.playerY + 1.9, this.playerZ);
    }

    this.damageMonster(m, spec.monsterDamage, spec.category === 'dagger' || spec.category === 'knuckles' ? 4.2 : 5.6);
    this.emitHudSnapshot();
  }

  private hitResourceNode(node: WorldResourceNode): void {
    if (this.gatherCooldown > 0 || node.isDepleted) return;
    this.cancelEmote(true);
    this.heldFoodMode = false;
    this.eatAnimTimer = 0;
    this.catRig?.setHeldFood(null);

    this.playerYaw = Math.atan2(node.x - this.playerX, node.z - this.playerZ);

    const isFoodNode = Boolean(node.foodYield);
    const isTree = node.kind === 'oak_tree' || node.kind === 'pine_tree' || node.kind === 'birch_tree';
    const isCrystal = node.kind === 'crystal_cluster';

    // Context-aware auto weapon switch right before striking a resource
    if (!isFoodNode && this.autoEquipTool && this.ownedWeapons.length > 1) {
      const optimal = this.selectBestWeaponForContext(isTree ? 'tree' : 'rock');
      if (optimal !== this.equippedWeapon) {
        this.equipWeapon(optimal, false, false);
      }
      this.manualEquipHoldTimer = 0;
    }

    const spec = this.getEquippedSpec();
    this.gatherCooldown = (isFoodNode ? 0.34 : 0.42) / spec.swingSpeedMult;
    this.swingTimer = 1.0;
    this.activeGatherNode = node;

    const profLvlDelta = Math.max(0, (isTree || isFoodNode ? this.proficiencies.logging.level : this.proficiencies.mining.level) - 1);
    const baseDmg = isFoodNode ? 1 : isTree ? spec.treeDamage : spec.rockDamage;
    const dmg = isFoodNode ? 1 : Math.max(1, Math.round(baseDmg * (1 + profLvlDelta * 0.1)));

    node.hp = Math.max(0, node.hp - dmg);
    this.assets.isolateNodeMaterials(node);
    node.shakeTimer = 0.28;
    node.hitFlashTimer = 0.12;

    const isFinal = node.hp <= 0;

    if (isFoodNode) {
      this.sound.playWoodChop(false);
      const foodBurstColor =
        node.foodYield === 'apple'
          ? 0xef4444
          : node.foodYield === 'berry'
            ? 0xec4899
            : node.foodYield === 'honey'
              ? 0xfacc15
              : node.foodYield === 'carrot'
                ? 0xf97316
                : node.foodYield === 'cactus_fruit'
                  ? 0xe11d48
                  : node.foodYield === 'coconut'
                    ? 0x84cc16
                    : 0xf59e0b;
      this.particles.spawnBurst(node.x, node.y + 1.1, node.z, foodBurstColor, isFinal ? 18 : 8, isFinal ? 4.4 : 3.0);
      this.particles.spawnBurst(node.x, node.y + 1.3, node.z, 0x4ade80, isFinal ? 12 : 5, 3.2);
      this.gainProficiencyExp('logging', isFinal ? 12 : 4);
    } else if (isTree) {
      this.sound.playWoodChop(isFinal);
      this.particles.spawnBurst(node.x, node.y + 1.35, node.z, 0xc8935a, isFinal ? 20 : 9, isFinal ? 5.2 : 3.6);
      this.particles.spawnBurst(node.x, node.y + 2.6, node.z, node.kind === 'birch_tree' ? 0xeab308 : 0x5ca848, isFinal ? 16 : 6, 3.8);
      this.gainProficiencyExp('logging', isFinal ? 16 : 6);
    } else {
      this.sound.playStoneMine(isCrystal, isFinal);
      this.particles.spawnBurst(
        node.x,
        node.y + 0.85,
        node.z,
        isCrystal ? 0x62e5ff : node.kind === 'iron_vein' ? 0xcbd5e1 : 0x9ca3af,
        isFinal ? 22 : 10,
        isFinal ? 5.6 : 4.1,
      );
      this.gainProficiencyExp('mining', isFinal ? 18 : 7);
    }

    this.shakeIntensity = Math.max(this.shakeIntensity, isFinal ? (isFoodNode ? 0.08 : 0.16) : 0.055);
    if (isFinal) {
      this.hitstopTimer = isFoodNode ? 0.025 : 0.045;
      this.playerStats.blocksMinedTotal += 1;
      if (isFoodNode) {
        this.playerStats.foragedTotal += 1;
      } else if (isTree) {
        this.playerStats.treesChopped += 1;
      } else {
        this.playerStats.rocksMined += 1;
      }
      node.isDepleted = true;
      node.regrowTimer = node.regrowDuration;
      node.fallProgress = isFoodNode ? 1.0 : 0.001;
      node.fallDirAngle = Math.atan2(node.z - this.playerZ, node.x - this.playerX);
      if (isFoodNode) {
        node.activeVisual.visible = false;
      }

      if (node.foodYield) {
        const foodId = node.foodYield;
        const specFood = FOOD_CATALOG.find((f) => f.id === foodId);
        const totalAmt = node.yieldAmount + (Math.random() < 0.25 ? 1 : 0);
        this.inventory[foodId] = (this.inventory[foodId] ?? 0) + totalAmt;
        this.harvestedTotal += 1;
        if ((this.inventory[this.selectedFood] ?? 0) <= 0) {
          this.selectedFood = foodId;
        }
        if (node.foodYield === 'carrot') {
          this.inventory.carrot_seed = (this.inventory.carrot_seed ?? 0) + 1;
        } else if (node.foodYield === 'berry') {
          this.inventory.berry_seed = (this.inventory.berry_seed ?? 0) + 1;
        }
        this.spawnFeedback(
          `+${totalAmt} ${specFood ? tr(specFood.name) : tx('음식', 'Food', '食べ物')}`,
          specFood ? specFood.colorHex : '#fde047',
          node.x,
          node.y + 1.7,
          node.z,
        );
        this.sound.playCollectChime();
        this.particles.spawnRing(node.x, node.y, node.z, 0x86efac, 1.8);
        this.gainExp(8);
        this.recordDailyProgress('daily_harvest_food', totalAmt);
      } else if (node.resourceYield) {
        if (isTree && Math.random() < 0.45) {
          this.inventory.wheat_seed = (this.inventory.wheat_seed ?? 0) + 1;
        }
        if (isTree && Math.random() < 0.25) {
          this.inventory.carrot_seed = (this.inventory.carrot_seed ?? 0) + 1;
        }
        const toolBonus = isTree ? spec.woodBonus : spec.mineralBonus;
        const profBonusChance = Math.min(1.0, profLvlDelta * 0.12);
        const profBonus = profBonusChance > 0 && Math.random() < profBonusChance ? 1 : 0;
        const totalAmt = node.yieldAmount + toolBonus + profBonus;
        this.inventory[node.resourceYield] += totalAmt;
        this.harvestedTotal += 1;
        if (node.resourceYield === 'wood') {
          this.woodGathered += totalAmt;
          this.recordDailyProgress('daily_gather_wood', totalAmt);
        } else if (node.resourceYield === 'stone') {
          this.stoneGathered += totalAmt;
          this.recordDailyProgress('daily_mine_ore', totalAmt);
        } else if (node.resourceYield === 'iron') {
          this.ironGathered += totalAmt;
          this.recordDailyProgress('daily_mine_ore', totalAmt);
        } else if (node.resourceYield === 'crystal') {
          this.recordDailyProgress('daily_mine_ore', totalAmt);
        }

        const nameMap = {
          wood: { label: tr('원목'), color: '#f3c37a' },
          stone: { label: tr('석재'), color: '#cbd5e1' },
          iron: { label: tr('철광석'), color: '#93c5fd' },
          crystal: { label: tr('마력 수정'), color: '#67e8f9' },
        }[node.resourceYield];

        const bonusTags: string[] = [];
        if (toolBonus > 0) {
          const toolCatLabel =
            spec.category === 'axe'
              ? tx('도끼', 'Axe', '斧')
              : spec.category === 'pickaxe'
                ? tx('곡괭이', 'Pick', 'ツルハシ')
                : tx('대검', 'Sword', '大剣');
          bonusTags.push(`${toolCatLabel} +${toolBonus}`);
        }
        if (profBonus > 0) {
          bonusTags.push(`${tx('숙련', 'Mastery', '熟練')} +${profBonus}`);
        }
        const bonusTag = bonusTags.length > 0 ? ` (${bonusTags.join(', ')})` : '';
        this.spawnFeedback(`+${totalAmt} ${nameMap.label}${bonusTag}`, nameMap.color, node.x, node.y + 1.9, node.z);
        this.sound.playCollectChime();
        this.particles.spawnRing(node.x, node.y, node.z, isCrystal ? 0x62e5ff : 0xfde047, 2.1);
        this.gainExp(isCrystal ? 22 : node.kind === 'iron_vein' ? 16 : 10);
      }
    } else {
      this.spawnFeedback(
        tx(
          `채집 (${node.maxHp - node.hp}/${node.maxHp})`,
          `Gather (${node.maxHp - node.hp}/${node.maxHp})`,
          `採集 (${node.maxHp - node.hp}/${node.maxHp})`,
        ),
        '#f3efe6',
        node.x,
        node.y + 1.5,
        node.z,
      );
    }

    this.emitHudSnapshot();
  }

  private gainExp(amount: number): void {
    this.exp += amount;
    while (this.exp >= this.nextExp) {
      this.exp -= this.nextExp;
      this.level += 1;
      this.playerStats.highestLevel = Math.max(this.playerStats.highestLevel, this.level);
      this.skillMasteryPoints += 1;
      this.nextExp = Math.floor(this.nextExp * 1.45);
      this.stamina = this.maxStamina;
      this.hp = this.maxHp;
      this.sound.playMasteryUp();
      this.particles.spawnRing(this.playerX, this.playerY, this.playerZ, 0xfbbf24, 3.6);
      this.spawnFeedback(
        tx(
          `레벨 업! Lv.${this.level} · 스킬 포인트 +1`,
          `Level Up! Lv.${this.level} · Skill Pt +1`,
          `レベルアップ！ Lv.${this.level} · スキルP +1`,
        ),
        '#fde047',
        this.playerX,
        this.playerY + 2.35,
        this.playerZ,
      );
    }
  }

  private showBanner(msg: string): void {
    this.bannerMessage = msg;
    this.bannerTimer = 4.8;
  }

  private spawnFeedback(text: string, color: string, wx: number, wy: number, wz: number): void {
    _projVec.set(wx, wy, wz).project(this.camera);
    const sx = THREE.MathUtils.clamp((_projVec.x * 0.5 + 0.5) * 100, 14, 86);
    const sy = THREE.MathUtils.clamp((-_projVec.y * 0.5 + 0.5) * 100, 16, 78);
    this.callbacks.onFloatingFeedback({
      id: this.feedbackCounter++,
      text,
      color,
      screenX: sx,
      screenY: sy,
    });
  }

  // ---------------- MAIN 60FPS SIMULATION LOOP ----------------

  private startLoop(): void {
    this.running = true;
    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  private scheduleNextFrame(): void {
    if (this.disposed || !this.running) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    if (!this.renderer) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick(): void {
    if (this.disposed || !this.running || !this.renderer) return;

    const now = performance.now();
    // Optional FPS limiter for battery & thermal optimization
    if (!this.isSoftwareGl && this.settings.fpsLimit > 0) {
      const minFrameMs = 1000 / this.settings.fpsLimit - 1.2;
      if (this.lastRenderTimeMs > 0 && now - this.lastRenderTimeMs < minFrameMs) {
        this.scheduleNextFrame();
        return;
      }
    }
    this.lastRenderTimeMs = now;

    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.frameCounter++;
    this.fpsAccumTime += rawDt;
    this.fpsAccumFrames++;
    if (this.fpsAccumTime >= 0.5) {
      this.currentFps = Math.round(this.fpsAccumFrames / this.fpsAccumTime);
      this.fpsAccumTime = 0;
      this.fpsAccumFrames = 0;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.renderer.render(this.scene, this.camera);
      this.scheduleNextFrame();
      return;
    }

    this.elapsedTime += dt;

    if (this.phase === 'title') {
      this.updateTitleScene(dt);
    } else if (this.phase === 'playing') {
      this.updatePlayer(dt);
      this.updateCamera(dt);
    }
    this.updateCameraFrustum();

    const focusX =
      this.phase === 'title' && this.titleCameraMode === 'scenic' && this.waterfallRig
        ? this.waterfallRig.focalX
        : this.playerX;
    const focusY =
      this.phase === 'title' && this.titleCameraMode === 'scenic' && this.waterfallRig
        ? this.waterfallRig.focalY - 3.5
        : this.playerY;
    const focusZ =
      this.phase === 'title' && this.titleCameraMode === 'scenic' && this.waterfallRig
        ? this.waterfallRig.focalZ
        : this.playerZ;

    this.environment.update(dt, this.elapsedTime, focusX, focusY, focusZ);
    // Sync live sun direction, sun color, sky reflection & fog into water & waterfall shaders (zero GC)
    this.environment.getSunDirection(_waterSunDir);
    this.environment.getSunColor(_waterSunColor);
    this.environment.getSkyHorizonColor(_waterSkyHorizon);
    this.environment.getSkyZenithColor(_waterSkyZenith);
    _waterFogColor.copy(this.fog.color);
    _waterEnvPayload.elapsed = this.elapsedTime;
    _waterEnvPayload.fogDensity = this.environment.getFogDensity();
    _waterEnvPayload.nightFactor = this.environment.nightFactor;

    const wfDist = this.waterfallRig
      ? Math.hypot(
          this.camera.position.x - this.waterfallRig.focalX,
          this.camera.position.y - this.waterfallRig.focalY,
          this.camera.position.z - this.waterfallRig.focalZ,
        )
      : 999;

    if (this.waterBundle) {
      this.waterBundle.update(_waterEnvPayload);
    }
    if (this.waterfallRig && ((!this.inTrialDungeon && !this.inWaterfallCavern && wfDist < 115) || this.phase === 'title')) {
      const reducedVfx =
        this.settings.particlesLevel === 'off' || this.settings.particlesLevel === 'low';
      this.waterfallRig.update(dt, this.elapsedTime, reducedVfx, _waterEnvPayload);
    }
    if (this.waterfallCavernRig && this.inWaterfallCavern) {
      this.waterfallCavernRig.update(this.elapsedTime);
    }
    if (this.volcanoCavernRig && this.inVolcanoCavern) {
      this.volcanoCavernRig.update(this.elapsedTime);
    }
    if (this.waterStructuresRig && this.phase !== 'title' && (this.frameCounter & 1) === 0) {
      this.waterStructuresRig.update(this.elapsedTime, focusX, focusZ);
    }
    if (!this.inTrialDungeon && !this.inWaterfallCavern && !this.inVolcanoCavern) {
      for (const u of this.windUpdrafts) {
        const rings = u.group.userData.rings as THREE.Mesh[] | undefined;
        if (!rings) continue;
        for (let ri = 0; ri < rings.length; ri++) {
          const ring = rings[ri];
          ring.rotation.z += dt * (2.6 + ri * 0.55);
          const cycle = (this.elapsedTime * 1.45 + ri * 0.25) % 1;
          ring.position.y = 0.4 + cycle * 5.8;
          const scl = 1.0 - cycle * 0.35;
          ring.scale.set(scl, scl, 1);
        }
      }
      for (const h of this.placedHouses) {
        if (!h.group.visible) continue;
        if (h.kind !== 'workbench' && h.kind !== 'cooking_counter') continue;
        if (Math.hypot(h.x - focusX, h.z - focusZ) > 42) continue;
        const vis = h.group.children[0];
        if (!vis) continue;
        if (h.kind === 'workbench') {
          const crystal = vis.userData.fusionCrystal as THREE.Mesh | undefined;
          if (crystal) {
            crystal.rotation.y += dt * 1.85;
            crystal.position.y = 1.28 + Math.sin(this.elapsedTime * 2.8 + h.x) * 0.08;
          }
        } else if (h.kind === 'cooking_counter') {
          const puffs = vis.userData.steamPuffs as THREE.Mesh[] | undefined;
          if (puffs) {
            for (let pi = 0; pi < puffs.length; pi++) {
              const p = puffs[pi];
              const cycle = (this.elapsedTime * 0.72 + pi * 0.33 + Math.abs(h.x) * 0.1) % 1;
              p.position.y = 1.38 + cycle * 0.62;
              p.position.x = -0.52 + Math.sin(this.elapsedTime * 2.1 + pi * 1.7) * 0.08;
              const sc = 0.75 + cycle * 0.75;
              p.scale.setScalar(sc);
            }
          }
        }
      }
    }
    if (this.phase === 'playing' && this.environment.isNightCreaturesActive()) {
      this.observedNightWildlife = true;
    }
    this.sound.updateBgm(this.environment.nightFactor, this.phase === 'playing');
    // Update 3D Audio Listener with camera position & orientation
    const camFwd = new THREE.Vector3();
    this.camera.getWorldDirection(camFwd);
    this.sound.updateListener(
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      camFwd.x,
      camFwd.y,
      camFwd.z,
      this.camera.up.x,
      this.camera.up.y,
      this.camera.up.z,
    );
    this.sound.updateNatureAmbience({
      dt,
      elapsed: this.elapsedTime,
      waterfallDist: this.inTrialDungeon ? 999 : wfDist,
      windStrength: this.environment.windStrength,
      nightFactor: this.environment.nightFactor,
      rainBlend: this.environment.isRaining()
        ? this.environment.weather === 'storm'
          ? 1.0
          : 0.65
        : 0,
      active: !this.inTrialDungeon && this.phase !== 'paused',
      inWaterfallCavern: this.inWaterfallCavern,
    });
    this.updateWorldEntities(dt);
    this.updateFarmPlots(dt);
    if (this.phase === 'playing') {
      this.updateGuardianPet(dt);
    }
    if (this.phase !== 'title' || this.frameCounter % 4 === 0) {
      this.updateMonsters(dt);
    }
    this.updateSoulWisps(dt);
    this.updateActiveSummons(dt);
    this.updateBossHazards(dt);
    this.updateRemotePlayers(dt);
    if (this.pendingNeighborsRefresh) {
      this.pendingNeighborsRefresh = false;
      this.refreshAllSeamlessHousingNeighbors();
    }
    this.particles.update(dt);
    if (this.phase === 'playing') {
      this.checkQuestNotifications();
      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 45) {
        this.autoSaveTimer = 0;
        this.saveGame(true);
      }
      if (this.mpClient && this.mpConnected) {
        this.mpSendTimer += dt;
        this.mpForceHeartbeatTimer += dt;
        if (this.mpSendTimer >= 0.12) {
          this.mpSendTimer = 0;
          const horizSpd = Math.hypot(this.velX, this.velZ);
          const sprinting =
            (this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight')) && horizSpd > 6.5;
          const swinging = this.swingTimer > 0.25;
          const eating = this.eatAnimTimer > 0;
          const heldFood = this.heldFoodMode || eating ? this.selectedFood : null;
          const sig = [
            Math.round(this.playerX * 50),
            Math.round(this.playerY * 50),
            Math.round(this.playerZ * 50),
            Math.round(this.playerYaw * 30),
            Math.round(horizSpd * 10),
            sprinting ? 1 : 0,
            this.isGrounded ? 1 : 0,
            swinging ? 1 : 0,
            this.playerClass,
            this.gameMode,
            this.equippedWeapon,
            this.equippedArmor,
            this.activeEmote || '',
            heldFood || '',
            eating ? 1 : 0,
          ].join('|');

          if (sig !== this.lastSentMpSig || this.mpForceHeartbeatTimer >= 2.0) {
            this.lastSentMpSig = sig;
            this.mpForceHeartbeatTimer = 0;
            this.mpClient.sendPlayerState({
              playerClass: this.playerClass,
              gameMode: this.gameMode,
              x: this.playerX,
              y: this.playerY,
              z: this.playerZ,
              yaw: this.playerYaw,
              speed: horizSpd,
              isSprinting: sprinting,
              isGrounded: this.isGrounded,
              swinging,
              weapon: this.equippedWeapon,
              armor: this.equippedArmor,
              emote: this.activeEmote,
              heldFood,
              eating,
              hp: Math.round(this.hp),
              maxHp: this.maxHp,
              level: this.level,
            });
          }
        }
      }
    }

    if (this.renderer.shadowMap.enabled && this.sunLight?.castShadow && this.frameCounter % 3 === 0) {
      this.renderer.shadowMap.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);

    this.hudEmitTimer += dt;
    const hudInterval = this.phase === 'title' ? 0.35 : 0.18;
    if (this.pendingHudEmit || this.hudEmitTimer >= hudInterval) {
      this.pendingHudEmit = false;
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }

    this.scheduleNextFrame();
  }

  private updateTitleScene(dt: number): void {
    if (this.catRig) {
      this.catRig.root.visible = true;
      this.catRig.headGroup.visible = true;
    }
    if (this.titleCameraMode === 'scenic' && this.waterfallRig) {
      // Cinematic sweeping lakefront orbit framing the glittering sunlit lake, wooden arch bridge,
      // cascading waterfall + rainbow mist, glowing morning sun, and soaring sky bird flocks
      this.titleOrbitAngle += dt * 0.13;
      const fx = this.waterfallRig.focalX - 4.2;
      const fz = this.waterfallRig.focalZ + 4.4;
      const fy = this.waterfallRig.focalY - 0.5;
      // Orbit smoothly across the southwest/west lake edge looking east-northeast toward waterfall & sunlit sky
      const sweep = -1.28 + Math.sin(this.titleOrbitAngle) * 0.68;
      const radius = 21.5 + Math.cos(this.titleOrbitAngle * 0.65) * 3.4;
      const tx = fx + Math.sin(sweep) * radius;
      const tz = fz + Math.cos(sweep) * radius;
      const groundAtCam = getTerrainHeight(tx, tz);
      const ty = Math.max(groundAtCam + 3.4, fy + 2.6 + Math.sin(this.titleOrbitAngle * 1.1) * 1.25);

      const k = 1 - Math.exp(-3.2 * dt);
      _camDesired.set(tx, ty, tz);
      if (this.camera.position.distanceToSquared(_camDesired) > 2500) {
        this.camera.position.copy(_camDesired);
      } else {
        this.camera.position.lerp(_camDesired, k);
      }
      _camLookAt.set(
        this.waterfallRig.focalX + Math.sin(this.titleOrbitAngle * 0.45) * 2.4,
        this.waterfallRig.focalY + 0.35 + Math.cos(this.titleOrbitAngle * 0.6) * 0.45,
        this.waterfallRig.focalZ + Math.cos(this.titleOrbitAngle * 0.45) * 1.8,
      );
      this.camera.lookAt(_camLookAt);
      return;
    }

    // Character Select closeup showcase camera
    this.titleOrbitAngle += dt * 0.24;
    const r = 4.35;
    const tx = this.playerX + Math.sin(this.titleOrbitAngle) * r;
    const tz = this.playerZ + Math.cos(this.titleOrbitAngle) * r;
    const ty = this.playerY + 1.92 + Math.sin(this.elapsedTime * 0.65) * 0.12;

    const k = 1 - Math.exp(-5.0 * dt);
    _camDesired.set(tx, ty, tz);
    if (this.camera.position.distanceToSquared(_camDesired) > 200) {
      this.camera.position.copy(_camDesired);
    } else {
      this.camera.position.lerp(_camDesired, k);
    }
    this.camera.lookAt(this.playerX - 0.85, this.playerY + 0.98, this.playerZ);

    this.catRig.updateAnimation({
      dt,
      time: this.elapsedTime,
      speed: 0,
      maxSpeed: 6,
      turnRate: 0,
      isSprinting: false,
      isGrounded: true,
      verticalVel: 0,
      swingTimer: 0,
      swingCategory: 'sword',
      landSquash: 0,
      heightAboveGround: 0,
      nightFactor: this.environment.nightFactor,
    });
  }

  private updatePlayer(dt: number): void {
    let inputForward = this.mobileMoveZ;
    let inputRight = this.mobileMoveX;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) inputForward += 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) inputForward -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) inputRight += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) inputRight -= 1;
    inputForward = THREE.MathUtils.clamp(inputForward, -1, 1);
    inputRight = THREE.MathUtils.clamp(inputRight, -1, 1);

    _camForward.set(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw));
    _camRight.set(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw));
    _moveDir.set(0, 0, 0).addScaledVector(_camForward, inputForward).addScaledVector(_camRight, inputRight);

    const hasMoveInput = _moveDir.lengthSq() > 0.0001;
    if (hasMoveInput) {
      _moveDir.normalize();
      if (this.activeEmote) {
        this.cancelEmote(true);
      }
    }

    const jewelBonuses = this.getJewelBonusSummary();
    // Emote timer & resting HP/stamina boost while sitting + jewel passive regen
    if (this.activeEmote) {
      this.emoteTime += dt;
      if (this.activeEmote === 'sit') {
        this.hp = Math.min(this.maxHp, this.hp + 14 * dt);
        this.stamina = Math.min(this.maxStamina, this.stamina + 35 * dt);
      }
      if (this.emoteDuration > 0 && this.emoteTime >= this.emoteDuration) {
        this.cancelEmote(true);
      }
    } else if (this.hp < this.maxHp && this.playerHurtCooldown <= 0) {
      // Gentle out-of-combat passive regeneration + moon jewel HP regen
      this.hp = Math.min(this.maxHp, this.hp + (2.4 + jewelBonuses.hpRegenPerSec) * dt);
    } else if (this.hp < this.maxHp && jewelBonuses.hpRegenPerSec > 0) {
      this.hp = Math.min(this.maxHp, this.hp + jewelBonuses.hpRegenPerSec * dt);
    }

    if (this.playerHurtCooldown > 0) {
      this.playerHurtCooldown = Math.max(0, this.playerHurtCooldown - dt);
    }

    for (const s of WARRIOR_SKILLS_CATALOG) {
      const sid = s.id as WarriorSkillId;
      if (this.skillCooldowns[sid] > 0) {
        this.skillCooldowns[sid] = Math.max(0, this.skillCooldowns[sid] - dt);
      }
    }
    if (this.extraSkillCooldowns.tidal_slash > 0) {
      this.extraSkillCooldowns.tidal_slash = Math.max(0, this.extraSkillCooldowns.tidal_slash - dt);
    }
    if (this.extraSkillCooldowns.abyssal_vortex > 0) {
      this.extraSkillCooldowns.abyssal_vortex = Math.max(0, this.extraSkillCooldowns.abyssal_vortex - dt);
    }
    for (const sk of Object.keys(this.summonCooldowns)) {
      if (this.summonCooldowns[sk] > 0) {
        this.summonCooldowns[sk] = Math.max(0, this.summonCooldowns[sk] - dt);
      }
    }
    if (this.warcryBuffRemaining > 0) {
      this.warcryBuffRemaining = Math.max(0, this.warcryBuffRemaining - dt);
    }
    if (this.skillAnimTimer > 0) {
      this.skillAnimTimer = Math.max(0, this.skillAnimTimer - dt);
      if (this.skillAnimTimer <= 0) {
        this.activeSkillAnim = null;
      }
    }

    const isCreative = this.gameMode === 'creative';
    const wantsSprint =
      (this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight') || this.mobileSprint) &&
      hasMoveInput;
    if (isCreative) {
      this.staminaExhausted = false;
      this.stamina = this.maxStamina;
      this.hp = this.maxHp;
      this.hunger = this.maxHunger;
      this.breath = this.maxBreath;
      this.starvationTickTimer = 0;
    } else if (this.staminaExhausted && this.stamina > 22) {
      this.staminaExhausted = false;
    }
    const isSprinting = isCreative
      ? wantsSprint
      : wantsSprint && !this.staminaExhausted && this.stamina > 0.5;
    const staminaDrain = Math.max(11, 21 - (this.upgrades.bootsLevel - 1) * 4);
    const craftRegenBonus = Math.max(0, this.proficiencies.craft.level - 1) * 1.6;
    const hungerStaminaMult = this.hunger <= 15 ? 0.52 : this.hunger >= 75 ? 1.18 : 1.0;
    const staminaRegen = (22 + (this.upgrades.bootsLevel - 1) * 6 + craftRegenBonus) * hungerStaminaMult;

    if (!isCreative) {
      if (isSprinting) {
        this.stamina = Math.max(0, this.stamina - staminaDrain * dt);
        if (this.stamina <= 0.5) this.staminaExhausted = true;
      } else {
        this.stamina = Math.min(this.maxStamina, this.stamina + staminaRegen * dt);
      }

      // Hunger survival loop: slower drain rate (덜 달게), rapid lethal starvation damage when 0
      const hungerDrainRate = isSprinting
        ? 0.22
        : this.isSwimming
          ? 0.18
          : hasMoveInput
            ? 0.095
            : 0.035;
      this.hunger = Math.max(0, this.hunger - hungerDrainRate * dt);
      if (this.hunger >= 75 && this.hp < this.maxHp && this.playerHurtCooldown <= 0) {
        this.hp = Math.min(this.maxHp, this.hp + 1.2 * dt);
      }
      if (this.hunger <= 0.01) {
        this.starvationTickTimer += dt;
        if (this.starvationTickTimer >= 1.5) {
          this.starvationTickTimer = 0;
          // Substantial damage on starvation: 8 HP per 1.5s down to 0 (death possible!)
          this.hp = Math.max(0, this.hp - 8);
          this.sound.playPlayerHurt();
          this.particles.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, 0xef4444, 8, 2.0);
          this.spawnFeedback(
            tx('기아 상태! 체력이 크게 감소합니다! 음식을 드세요!', 'Starving! Losing health rapidly! Eat food!', '飢餓状態！体力が激減しています！食べ物を食べよう！'),
            '#ef4444',
            this.playerX,
            this.playerY + 2.05,
            this.playerZ,
          );
          if (this.hp <= 0) {
            this.playerStats.deathsCount += 1;
            if (this.trialTowerActiveFloor !== null) {
              this.exitTrialTower(true);
            }
            if (this.inWaterfallCavern) {
              this.exitWaterfallCavern(true);
            }
            if (this.inVolcanoCavern) {
              this.exitVolcanoCavern(true);
            }
            this.hp = this.maxHp;
            this.hunger = 45;
            this.stamina = this.maxStamina;
            this.playerX = 0;
            this.playerZ = 6.2;
            this.playerY = getTerrainHeight(0, 6.2);
            this.velX = 0;
            this.velY = 0;
            this.velZ = 0;
            for (const other of this.monsters) {
              other.aggroTimer = 0;
              other.telegraphTimer = 0;
              other.telegraphLabel = null;
              if (other.telegraphGroup) other.telegraphGroup.visible = false;
            }
            this.showBanner(
              tx(
                '굶주림으로 탈진하여 중앙 마을 모닥불로 후송되었습니다! (HP·배고픔 긴급 구호)',
                'Collapsed from starvation! Rescued back to the Meadow Campfire!',
                '飢餓で倒れ、中央キャンプの焚き火に搬送されました！',
              ),
            );
          }
        }
      } else {
        this.starvationTickTimer = 0;
      }
    }

    const classMoveMult = getClassSpec(this.playerClass).moveSpeedMult;
    const buffSpeedMult = this.warcryBuffRemaining > 0 && (this.playerClass === 'rogue' || this.playerClass === 'archer') ? 1.15 : 1.0;
    const jewelSpeedMult = 1 + jewelBonuses.moveSpeedPct / 100;
    const bootsBoost = (1 + (this.upgrades.bootsLevel - 1) * 0.14) * classMoveMult * buffSpeedMult * jewelSpeedMult;
    if (!isCreative && this.isFlying) {
      this.isFlying = false;
      this.mobileFlyDir = 0;
    }
    const currentMountSpec = this.isMounted ? MOUNT_CATALOG.find((m) => m.id === this.mountType) : null;
    const mountSpeedMult = this.isMounted ? (currentMountSpec?.speedMultiplier ?? 1.85) : 1.0;
    const walkSpeed = (this.isFlying
      ? 9.4 * bootsBoost
      : (this.isSwimming ? 4.85 : 5.8) * bootsBoost) * mountSpeedMult;
    const sprintSpeed = (this.isFlying
      ? 15.6 * bootsBoost
      : (this.isSwimming ? 7.25 : 9.4) * bootsBoost) * mountSpeedMult;
    const targetSpeed = hasMoveInput ? (isSprinting ? sprintSpeed : walkSpeed) : 0;

    const accel = this.isFlying ? 11 : this.isSwimming ? 8.5 : this.isGrounded ? 15 : 6.5;
    this.velX = THREE.MathUtils.damp(this.velX, _moveDir.x * targetSpeed, accel, dt);
    this.velZ = THREE.MathUtils.damp(this.velZ, _moveDir.z * targetSpeed, accel, dt);

    this.prevPlayerYaw = this.playerYaw;
    if ((this.cameraMode === 'first' || (this.cameraLocked && this.cameraMode === 'third_back')) && this.activeSkillAnim !== 'whirlwind') {
      const targetYaw = this.cameraYaw + Math.PI;
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-20 * dt));
    } else if (hasMoveInput && this.swingTimer <= 0.1) {
      const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * (1 - Math.exp(-14 * dt));
    }
    let yawDelta = this.playerYaw - this.prevPlayerYaw;
    while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
    while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
    const turnRate = yawDelta / Math.max(dt, 0.001);

    let flyVertInput = 0;
    if (this.isFlying) {
      this.isGrounded = false;
      this.isSwimming = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      if (this.heldKeys.has('Space') || this.mobileFlyDir > 0) flyVertInput += 1;
      if (this.heldKeys.has('ControlLeft') || this.heldKeys.has('ControlRight') || this.mobileFlyDir < 0) {
        flyVertInput -= 1;
      }
      const targetFlyVelY = flyVertInput * (isSprinting ? 11.8 : 8.4);
      this.velY = THREE.MathUtils.damp(this.velY, targetFlyVelY, 10, dt);
    } else {
      if (this.isGrounded) {
        this.coyoteTimer = 0.12;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

      if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || this.isSwimming)) {
        this.cancelEmote(true);
        this.velY = this.isSwimming ? 6.8 : 8.4 + (this.upgrades.bootsLevel - 1) * 0.45;
        this.isGrounded = false;
        this.isSwimming = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.playerStats.jumpsCount += 1;
        this.sound.playJump();
        this.particles.spawnBurst(
          this.playerX,
          this.playerY + 0.25,
          this.playerZ,
          this.environment.isRaining() || getWaterDepthAt(this.playerX, this.playerZ) > 0.1 ? 0x7dd3fc : 0xd9cbb8,
          7,
          2.4,
        );
      }

      this.velY -= (this.isSwimming ? 6.0 : 22.5) * dt;
    }

    if (!this.isFlying && !this.isSwimming && !this.inTrialDungeon && !this.inWaterfallCavern && !this.inVolcanoCavern) {
      for (const u of this.windUpdrafts) {
        if (
          Math.hypot(this.playerX - u.x, this.playerZ - u.z) <= 2.2 &&
          this.playerY >= u.y - 0.5 &&
          this.playerY <= u.y + 5.8
        ) {
          this.velY = Math.max(this.velY, 10.5);
          this.isGrounded = false;
          break;
        }
      }
    }

    const prevX = this.playerX;
    const prevZ = this.playerZ;
    this.playerX += this.velX * dt;
    this.playerZ += this.velZ * dt;
    this.playerY += this.velY * dt;
    if (this.isFlying && this.playerY > 86) {
      this.playerY = 86;
      if (this.velY > 0) this.velY = 0;
    }

    if (!this.inTrialDungeon && !this.inWaterfallCavern) {
      // Unified solid collision resolution (resources, landmarks, cottages, ruins, mine, pier pilings, mushrooms, furniture, walls, closed doors)
      const resolved = this.resolveEntityStaticCollisions(
        this.playerX,
        this.playerZ,
        this.playerY,
        0.42,
        false,
        prevX,
        prevZ,
      );
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      const maxPlayableR = this.frontierRingRadius - 0.8;
      const distFromOrigin = Math.hypot(this.playerX, this.playerZ);
      if (distFromOrigin > maxPlayableR) {
        const s = maxPlayableR / distFromOrigin;
        this.playerX *= s;
        this.playerZ *= s;
      }
    } else if (this.inWaterfallCavern) {
      const cdx = this.playerX - WATERFALL_CAVERN_X;
      const cdz = this.playerZ - WATERFALL_CAVERN_Z;
      const distC = Math.hypot(cdx, cdz);
      const maxC = WATERFALL_CAVERN_RADIUS - 1.35;
      if (distC > maxC) {
        const s = maxC / distC;
        this.playerX = WATERFALL_CAVERN_X + cdx * s;
        this.playerZ = WATERFALL_CAVERN_Z + cdz * s;
      }
    } else {
      // Clamp player cleanly inside the 3D Trial Tower Dungeon Sanctuary
      const ddx = this.playerX - TRIAL_DUNGEON_X;
      const ddz = this.playerZ - TRIAL_DUNGEON_Z;
      const distD = Math.hypot(ddx, ddz);
      const maxD = TRIAL_DUNGEON_RADIUS - 1.35;
      if (distD > maxD) {
        const s = maxD / distD;
        this.playerX = TRIAL_DUNGEON_X + ddx * s;
        this.playerZ = TRIAL_DUNGEON_Z + ddz * s;
      }
    }

    // Compute walkable support surface: Cavern/Dungeon floor OR terrain + walkable decks + placed housing
    let groundY = this.inWaterfallCavern
      ? WATERFALL_CAVERN_Y
      : this.inTrialDungeon
        ? TRIAL_DUNGEON_Y
        : getTerrainHeight(this.playerX, this.playerZ);
    let onStairsOrFloor = false;
    if (!this.inTrialDungeon && !this.inWaterfallCavern) {
      for (const deck of this.walkableDecks) {
        const dx = this.playerX - deck.x;
        const dz = this.playerZ - deck.z;
        const cos = Math.cos(deck.rotY);
        const sin = Math.sin(deck.rotY);
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        if (Math.abs(lx) <= deck.halfW && Math.abs(lz) <= deck.halfD) {
          let surfY = deck.topY;
          if (deck.slopeX || deck.archHeight) {
            const u = deck.halfW > 0.001 ? lx / deck.halfW : 0;
            if (deck.slopeX) surfY += u * deck.slopeX;
            if (deck.archHeight) surfY += Math.cos(u * Math.PI * 0.5) * deck.archHeight;
          }
          if (surfY <= this.playerY + 1.15 && surfY > groundY) {
            groundY = surfY;
            onStairsOrFloor = true;
          }
        }
      }
      for (const h of this.placedHouses) {
        const sy = getHousingTileWalkableY(h, this.playerX, this.playerZ);
        if (sy !== null && sy <= this.playerY + 1.1 && sy > groundY) {
          groundY = sy;
          onStairsOrFloor = true;
        }
      }
    }

    // Smooth Hill Traversal, Shallow Puddle Wading & Deep-Water Swimming + Breath Gauge
    const waterSurf =
      this.inTrialDungeon || this.inWaterfallCavern || onStairsOrFloor
        ? null
        : getWaterSurfaceAt(this.playerX, this.playerZ);
    const waterDepth = waterSurf !== null ? waterSurf - groundY : 0;
    const inDeepWater =
      !this.isFlying && waterSurf !== null && waterDepth > 0.68 && this.playerY <= waterSurf + 0.12;

    const horizSpeed = Math.hypot(this.velX, this.velZ);

    if (inDeepWater && waterSurf !== null) {
      this.isSwimming = true;
      this.isGrounded = false;
      const swimSurfaceY = waterSurf - 0.52;
      this.playerY = THREE.MathUtils.damp(this.playerY, swimSurfaceY, 10, dt);
      this.velY = 0;

      // Breath Gauge drain while swimming (infinite in Creative Mode)
      if (isCreative) {
        this.breath = this.maxBreath;
        this.breathDamageTimer = 0;
      } else {
        const drainRate = isSprinting ? 12.5 : horizSpeed > 0.5 ? 7.2 : 3.2;
        this.breath = Math.max(0, this.breath - drainRate * dt);
        if (this.breath <= 0) {
          this.breathDamageTimer += dt;
          if (this.breathDamageTimer >= 1.15) {
            this.breathDamageTimer = 0;
            if (this.hp > 6) {
              this.hp = Math.max(5, this.hp - 4);
              this.spawnFeedback(
                tx('숨 부족! -4 HP', 'Out of Breath! -4 HP', '息切れ！ -4 HP'),
                '#38bdf8',
                this.playerX,
                this.playerY + 1.9,
                this.playerZ,
              );
            }
          }
        } else {
          this.breathDamageTimer = 0;
        }
      }

      // Swimming splash rings & water droplets
      this.swimSplashTimer -= dt * (horizSpeed > 0.5 ? 1.4 : 0.6);
      if (this.swimSplashTimer <= 0) {
        this.swimSplashTimer = 0.45;
        this.particles.spawnRing(this.playerX, waterSurf + 0.04, this.playerZ, 0xbae6fd, horizSpeed > 0.5 ? 1.85 : 1.25);
        if (horizSpeed > 0.6) {
          this.particles.spawnBurst(this.playerX, waterSurf + 0.08, this.playerZ, 0xe0f2fe, 4, 1.9);
        }
      }
    } else {
      this.isSwimming = false;
      this.breathDamageTimer = 0;
      if (this.breath < this.maxBreath) {
        this.breath = Math.min(this.maxBreath, this.breath + 34 * dt);
      }

      const wasGrounded = this.isGrounded;
      if (this.playerY <= groundY) {
        this.playerY = groundY;
        if (this.isFlying) {
          if (flyVertInput < 0) {
            this.isFlying = false;
            this.isGrounded = true;
            this.velY = 0;
            this.sound.playLand();
          } else if (this.velY < 0) {
            this.velY = 0;
          }
        } else {
          if (!wasGrounded && this.velY < -3.5) {
            this.landSquash = 1.0;
            this.sound.playLand();
            this.particles.spawnBurst(
              this.playerX,
              groundY + 0.08,
              this.playerZ,
              waterDepth > 0.08 || this.environment.isRaining() ? 0xaedbf5 : 0xc7bba8,
              9,
              2.8,
            );
          }
          this.velY = 0;
          this.isGrounded = true;
        }
      } else if (
        !this.isFlying &&
        wasGrounded &&
        this.velY <= 0 &&
        this.playerY - groundY <= (onStairsOrFloor ? 0.78 : 0.56)
      ) {
        // Smooth downhill hill & stair stickiness (zero bouncing on hills or slopes!)
        this.playerY = groundY;
        this.velY = 0;
        this.isGrounded = true;
      } else if (this.isFlying || this.playerY > groundY + 0.08) {
        this.isGrounded = false;
      }

      if (this.isGrounded && horizSpeed > 0.75) {
        this.footstepTimer -= dt * (isSprinting ? 1.55 : 1.0);
        if (this.footstepTimer <= 0) {
          this.footstepTimer = 0.34;
          const wading = waterDepth > 0.08;
          const wet = wading || this.environment.isRaining();
          const stepSurface: 'grass' | 'wood' | 'stone' | 'water' = wading
            ? 'water'
            : this.inWaterfallCavern || this.inTrialDungeon
              ? 'stone'
              : onStairsOrFloor
                ? 'wood'
                : this.environment.isRaining()
                  ? 'water'
                  : 'grass';
          this.sound.playFootstep(isSprinting, stepSurface, { x: this.playerX, y: groundY, z: this.playerZ });
          this.spawnFootprintDecal(this.playerX, groundY, this.playerZ, this.playerYaw, stepSurface);
          if (isSprinting || wet) {
            this.particles.spawnBurst(
              this.playerX,
              groundY + 0.08,
              this.playerZ,
              wading ? 0x7dd3fc : wet ? 0xbce6ff : 0xd8c8a8,
              wading ? 5 : 3,
              wading ? 2.0 : 1.4,
            );
          }
        }
      } else {
        this.footstepTimer = Math.min(this.footstepTimer, 0.05);
      }
    }

    // Silent 5-second waterfall curtain dwell trigger (ZERO hints/VFX/SFX until triggered)
    if (!this.inTrialDungeon && !this.inWaterfallCavern && this.waterfallRig && this.phase === 'playing') {
      const pz = this.waterfallRig.portalZone;
      const distPortal = Math.hypot(this.playerX - pz.x, this.playerZ - pz.z);
      const basePoolY = getTerrainHeight(pz.x, pz.z);
      const insideRecess =
        distPortal <= pz.radius &&
        !this.isFlying &&
        this.playerY >= basePoolY - 0.6 &&
        this.playerY <= basePoolY + 3.4;
      if (insideRecess) {
        this.waterfallDwellTimer += dt;
        if (this.waterfallDwellTimer >= 5.0) {
          this.waterfallDwellTimer = 0;
          this.enterWaterfallCavern();
        }
      } else {
        this.waterfallDwellTimer = 0;
      }
    } else {
      this.waterfallDwellTimer = 0;
    }

    // Volcano secret entrance dwell trigger (3 seconds at (12, 215) with ZERO interactive prompts)
    if (!this.inTrialDungeon && !this.inWaterfallCavern && !this.inVolcanoCavern && this.phase === 'playing') {
      const vdist = Math.hypot(this.playerX - 12.0, this.playerZ - 215.0);
      const vBaseH = getTerrainHeight(12.0, 215.0);
      const insideVolcano =
        vdist <= 12.5 &&
        !this.isFlying &&
        this.playerY >= vBaseH - 0.6 &&
        this.playerY <= vBaseH + 6.0;
      if (insideVolcano) {
        this.volcanoDwellTimer += dt;
        if (this.volcanoDwellTimer >= 3.0) {
          this.volcanoDwellTimer = 0;
          this.enterVolcanoCavern();
        }
      } else {
        this.volcanoDwellTimer = 0;
      }
    } else {
      this.volcanoDwellTimer = 0;
    }

    // Lava damage & 6-second kill check
    let inLava = false;
    if (!this.inTrialDungeon && !this.inWaterfallCavern) {
      const craterDist = Math.hypot(this.playerX - 12.0, this.playerZ - 215.0);
      const volcanoH = getTerrainHeight(12.0, 215.0);
      const inCraterLava = craterDist < 4.5 && this.playerY <= volcanoH + 3.2;
      const inCavernLava = this.inVolcanoCavern && this.volcanoCavernRig && Math.hypot(this.playerX, this.playerZ) >= VOLCANO_CAVERN_RADIUS - 5.0 && Math.hypot(this.playerX, this.playerZ) <= VOLCANO_CAVERN_RADIUS + 0.5;
      const inBiomeLava = getBiomeAt(this.playerX, this.playerZ) === 'volcano' && this.playerY <= getTerrainHeight(this.playerX, this.playerZ) + 0.15;

      if (inCraterLava || inCavernLava || inBiomeLava) {
        inLava = true;
      }
    }

    if (inLava && this.gameMode !== 'creative') {
      this.lavaDwellTimer += dt;
      this.hp = Math.max(0, this.hp - dt * (this.maxHp / 6.0));
      if (this.lavaDwellTimer >= 6.0 || this.hp <= 0) {
        this.lavaDwellTimer = 0;
        this.playerStats.deathsCount += 1;
        if (this.trialTowerActiveFloor !== null) {
          this.exitTrialTower(true);
        }
        if (this.inWaterfallCavern) {
          this.exitWaterfallCavern(true);
        }
        if (this.inVolcanoCavern) {
          this.exitVolcanoCavern(true);
        }
        this.hp = this.maxHp;
        this.stamina = this.maxStamina;
        this.playerX = 0;
        this.playerZ = 6.2;
        this.playerY = getTerrainHeight(0, 6.2);
        this.velX = 0;
        this.velY = 0;
        this.velZ = 0;
        this.showBanner(
          tx(
            '용암 열기에 휩쓸려 소멸했습니다. 모닥불 캠프로 복귀합니다.',
            'Consumed by lava heat! Returning to the Campfire.',
            '溶岩の熱に飲み込まれました。焚き火キャンプへ帰還します。',
          ),
        );
        this.emitHudSnapshot();
      }
    } else {
      this.lavaDwellTimer = Math.max(0, this.lavaDwellTimer - dt * 2.0);
    }

    this.landSquash = Math.max(0, this.landSquash - dt * 5.2);
    this.gatherCooldown = Math.max(0, this.gatherCooldown - dt);
    this.swingTimer = Math.max(0, this.swingTimer - dt * 3.1);
    if (this.eatAnimTimer > 0) {
      this.eatAnimTimer = Math.max(0, this.eatAnimTimer - dt);
      if (this.eatAnimTimer <= 0 && this.gameMode !== 'creative' && (this.inventory[this.selectedFood] ?? 0) <= 0) {
        this.heldFoodMode = false;
        this.catRig?.setHeldFood(null);
      }
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerMessage = null;
    }

    this.updateContextualAutoEquip(dt);

    const spec = this.getEquippedSpec();
    const riderHeightOffset = this.isMounted ? 0.72 : 0;
    this.catRig.root.position.set(this.playerX, this.playerY + riderHeightOffset, this.playerZ);
    this.catRig.root.rotation.y = this.playerYaw;

    // Update Mount Rig positioning and animation
    if (this.isMounted && this.mountRig) {
      this.mountRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.mountRig.group.rotation.y = this.playerYaw;
      const isMoving = hasMoveInput;
      if (isMoving) {
        this.mountRig.hopPhase += dt * (isSprinting ? 16 : 9.5);
        const stride = Math.sin(this.mountRig.hopPhase) * 0.52;
        if (this.mountRig.legs.length >= 4) {
          this.mountRig.legs[0].rotation.x = stride;
          this.mountRig.legs[1].rotation.x = -stride;
          this.mountRig.legs[2].rotation.x = -stride;
          this.mountRig.legs[3].rotation.x = stride;
        }
        this.mountRig.bodyGroup.position.y = Math.abs(Math.sin(this.mountRig.hopPhase)) * 0.14;
        if (this.mountRig.tail) {
          this.mountRig.tail.rotation.y = Math.sin(this.mountRig.hopPhase * 0.5) * 0.35;
        }
      } else {
        if (this.mountRig.legs.length >= 4) {
          this.mountRig.legs[0].rotation.x *= 0.8;
          this.mountRig.legs[1].rotation.x *= 0.8;
          this.mountRig.legs[2].rotation.x *= 0.8;
          this.mountRig.legs[3].rotation.x *= 0.8;
        }
        this.mountRig.bodyGroup.position.y = 0;
      }
    }
    const skillProgress =
      this.activeSkillAnim && this.skillAnimDuration > 0
        ? 1 - this.skillAnimTimer / this.skillAnimDuration
        : 0;
    const eatAnimProgress =
      this.eatAnimTimer > 0 ? 1 - this.eatAnimTimer / this.eatAnimDuration : 0;
    this.playerStats.playTimeSec += dt;
    const stepDist = Math.hypot(this.playerX - prevX, this.playerZ - prevZ);
    if (stepDist > 0 && stepDist < 8) {
      if (this.isFlying) {
        this.playerStats.flyDistanceM += stepDist;
      } else if (this.isSwimming) {
        this.playerStats.swimDistanceM += stepDist;
      } else if (isSprinting) {
        this.playerStats.sprintDistanceM += stepDist;
      } else {
        this.playerStats.walkDistanceM += stepDist;
      }
    }
    this.playerStats.highestLevel = Math.max(this.playerStats.highestLevel, this.level);
    this.playerStats.highestWorldTier = Math.max(this.playerStats.highestWorldTier, this.worldTier);
    this.statsSaveTimer += dt;
    if (this.statsSaveTimer >= 5) {
      this.statsSaveTimer = 0;
      saveLocalPlayerStats(this.playerStats);
    }

    this.catRig.updateAnimation({
      dt,
      time: this.elapsedTime,
      speed: horizSpeed,
      maxSpeed: walkSpeed,
      turnRate,
      isSprinting,
      isGrounded: this.isGrounded,
      isSwimming: this.isSwimming,
      isFlying: this.isFlying,
      verticalVel: this.velY,
      swingTimer: this.swingTimer,
      swingCategory: spec.category,
      landSquash: this.landSquash,
      heightAboveGround: Math.max(0, this.playerY - groundY),
      nightFactor: this.environment.nightFactor,
      activeEmote: this.activeEmote,
      emoteTime: this.emoteTime,
      activeSkill: this.activeSkillAnim,
      skillAnimProgress: skillProgress,
      warcryActive: this.warcryBuffRemaining > 0,
      isMounted: this.isMounted,
      heldFood: this.heldFoodMode || this.eatAnimTimer > 0 ? this.selectedFood : null,
      eatAnimProgress,
    });

    const targetFov = isSprinting ? 57 : 52;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private updateCamera(dt: number): void {
    if (this.catRig) {
      this.catRig.root.visible = true;
      this.catRig.headGroup.visible = this.cameraMode !== 'first';
    }

    // 관전 모드 처리 (Spectate camera targeting remote player)
    if (this.spectatingPlayerId) {
      const sp = this.remotePlayers.get(this.spectatingPlayerId);
      if (sp) {
        const specDist = 6.4;
        const camX = sp.x + Math.sin(sp.yaw) * -specDist;
        const camZ = sp.z + Math.cos(sp.yaw) * -specDist;
        const camY = Math.max(sp.y + 2.4, getTerrainHeight(camX, camZ) + 1.2);
        _camDesired.set(camX, camY, camZ);
        this.camera.position.lerp(_camDesired, 1 - Math.exp(-12 * dt));
        _camLookAt.set(sp.x, sp.y + 1.35, sp.z);
        this.camera.lookAt(_camLookAt);
        return;
      } else {
        this.spectatingPlayerId = null;
      }
    }

    if (this.cameraMode === 'first') {
      // 1인칭 시점: keep cat body/arms/legs/held-item visible when looking down while hiding headGroup
      const eyeY = this.playerY + (this.isSwimming ? 1.12 : 1.56);
      _camDesired.set(
        this.playerX - Math.sin(this.cameraYaw) * 0.24,
        eyeY,
        this.playerZ - Math.cos(this.cameraYaw) * 0.24,
      );
      const kFirst = 1 - Math.exp(-26 * dt);
      this.camera.position.lerp(_camDesired, kFirst);

      if (this.shakeIntensity > 0.001) {
        this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity * 0.45;
        this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.45;
        this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.4);
      }

      const pitchClamped = THREE.MathUtils.clamp(this.cameraPitch, -1.12, 1.38);
      const cosP = Math.cos(pitchClamped);
      _camLookAt.set(
        this.camera.position.x - Math.sin(this.cameraYaw) * cosP * 12,
        this.camera.position.y - Math.sin(pitchClamped) * 12,
        this.camera.position.z - Math.cos(this.cameraYaw) * cosP * 12,
      );
      this.camera.lookAt(_camLookAt);
      return;
    }

    this.cameraDist = THREE.MathUtils.damp(this.cameraDist, this.targetCameraDist, 10, dt);

    // Smoothly support looking UP at ceilings (negative cameraPitch) without ground-clipping or wall occlusion
    const lookUp = Math.max(0, -this.cameraPitch);
    const lookUpNorm = Math.min(1, lookUp / 0.95);
    const effectiveDist =
      lookUpNorm > 0
        ? Math.max(2.6, this.cameraDist * (1 - lookUpNorm * 0.48))
        : this.cameraDist;

    const horizDist = Math.cos(this.cameraPitch) * effectiveDist;
    const vertDist = Math.sin(this.cameraPitch) * effectiveDist;
    const frontSign = this.cameraMode === 'third_front' ? -1 : 1;

    // Action RPG over-the-shoulder right offset when cameraLocked in third_back mode
    const targetShoulder = this.cameraMode === 'third_back' && this.cameraLocked ? 0.78 : 0;
    this.cameraShoulderOffset = THREE.MathUtils.damp(this.cameraShoulderOffset, targetShoulder, 10, dt);
    const rightX = Math.cos(this.cameraYaw) * this.cameraShoulderOffset;
    const rightZ = -Math.sin(this.cameraYaw) * this.cameraShoulderOffset;

    _camDesired.set(
      this.playerX + Math.sin(this.cameraYaw) * horizDist * frontSign + rightX,
      this.playerY + 1.35 + vertDist,
      this.playerZ + Math.cos(this.cameraYaw) * horizDist * frontSign + rightZ,
    );

    const floorClearance = lookUpNorm > 0 ? 0.34 : 0.85;
    const terrainFloor = this.inWaterfallCavern
      ? WATERFALL_CAVERN_Y
      : this.inTrialDungeon
        ? TRIAL_DUNGEON_Y
        : getTerrainHeight(_camDesired.x, _camDesired.z);
    const camGround = Math.max(
      terrainFloor + floorClearance,
      lookUpNorm > 0 ? this.playerY + 0.38 : -999,
    );
    if (_camDesired.y < camGround) _camDesired.y = camGround;

    if (!this.inTrialDungeon && !this.inWaterfallCavern) {
      _camOrigin.set(this.playerX + rightX * 0.45, this.playerY + 1.42, this.playerZ + rightZ * 0.45);
      _camRayDir.subVectors(_camDesired, _camOrigin);
      const targetDist = _camRayDir.length();
      if (targetDist > 0.45) {
        _camRayDir.divideScalar(targetDist);
        this.nearbyCameraMeshesScratch.length = 0;
        for (let i = 0; i < this.cameraBlockers.length; i++) {
          const cb = this.cameraBlockers[i];
          const maxCheck = targetDist + cb.radius + 2.0;
          const dx = cb.x - this.playerX;
          const dz = cb.z - this.playerZ;
          if (dx * dx + dz * dz <= maxCheck * maxCheck) {
            for (let j = 0; j < cb.meshes.length; j++) {
              this.nearbyCameraMeshesScratch.push(cb.meshes[j]);
            }
          }
        }
        const hMaxDist = targetDist + 4.0;
        const hMaxDistSq = hMaxDist * hMaxDist;
        for (let i = 0; i < this.placedHouses.length; i++) {
          const h = this.placedHouses[i];
          if (isFurnitureKind(h.kind) || isInteractiveDoorKind(h.kind)) continue;
          const dx = h.x - this.playerX;
          const dz = h.z - this.playerZ;
          if (dx * dx + dz * dz <= hMaxDistSq) {
            for (let j = 0; j < h.hitMeshes.length; j++) {
              this.nearbyCameraMeshesScratch.push(h.hitMeshes[j]);
            }
          }
        }
        if (this.nearbyCameraMeshesScratch.length > 0) {
          this.raycaster.set(_camOrigin, _camRayDir);
          this.raycaster.near = 0.25;
          this.raycaster.far = targetDist;
          const camHits = this.raycaster.intersectObjects(this.nearbyCameraMeshesScratch, false);
          this.raycaster.near = 0;
          this.raycaster.far = Infinity;
          if (camHits.length > 0 && camHits[0].distance < targetDist) {
            const safeDist = Math.max(1.15, camHits[0].distance - 0.34);
            _camDesired.copy(_camOrigin).addScaledVector(_camRayDir, safeDist);
          }
        }
      }
    }

    const k = 1 - Math.exp(-12 * dt);
    this.camera.position.lerp(_camDesired, k);

    if (this.shakeIntensity > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.4);
    }

    if (this.cameraMode === 'third_front') {
      // 3인칭 전면 시점: look back directly at the character's face & upper body
      _camLookAt.set(this.playerX, this.playerY + 1.18, this.playerZ);
    } else {
      // 3인칭 후면 시점: keep character slightly left of reticle when shoulder-locked
      _camLookAt.set(
        this.playerX + rightX - Math.sin(this.cameraYaw) * lookUp * 2.1,
        this.playerY + 1.2 + lookUp * 4.2,
        this.playerZ + rightZ - Math.cos(this.cameraYaw) * lookUp * 2.1,
      );
    }
    this.camera.lookAt(_camLookAt);
  }

  private updateWorldEntities(dt: number): void {
    const nightBoost = 1 + this.environment.nightFactor * 1.65;
    const rainGrowthMult = this.environment.isRaining() ? 1.8 : 1.0;

    if (Math.abs(this.frontierRingRadius - this.targetFrontierRadius) > 0.05) {
      this.frontierRingRadius = THREE.MathUtils.damp(this.frontierRingRadius, this.targetFrontierRadius, 3.2, dt);
      this.frontierRingMesh.scale.setScalar(this.frontierRingRadius);
    }
    this.frontierRingMesh.position.y = 0.5 + Math.sin(this.elapsedTime * 1.8) * 0.08;

    // Water wave displacement, shoreline foam, and sun reflections are animated smoothly
    // inside the depth-aware water shader via this.waterBundle.update(_waterEnvPayload).
    if (this.trialDungeonRig) {
      this.trialDungeonRig.sealRing.rotation.z = this.elapsedTime * 0.25;
      this.trialDungeonRig.portalRing.rotation.z = -this.elapsedTime * 0.85;
    }

    const lightMaxSq = 58 * 58;
    for (const lm of this.landmarks) {
      const ldx = lm.x - this.playerX;
      const ldz = lm.z - this.playerZ;
      if (ldx * ldx + ldz * ldz > lightMaxSq) {
        if (lm.light && lm.light.visible) lm.light.visible = false;
        continue;
      }
      if (lm.light && !lm.light.visible) lm.light.visible = true;
      if (lm.kind === 'workbench' && lm.animatedPart) {
        const flick = 0.92 + Math.sin(this.elapsedTime * 13) * 0.1 + Math.cos(this.elapsedTime * 21) * 0.06;
        lm.animatedPart.scale.set(flick, 0.88 + Math.sin(this.elapsedTime * 16) * 0.16, flick);
        if (lm.light) {
          lm.light.intensity = (2.8 + Math.sin(this.elapsedTime * 14) * 0.55) * nightBoost;
        }
      } else if (lm.kind === 'frontier_stone' && lm.animatedPart) {
        lm.animatedPart.rotation.y += dt * 1.1;
        lm.animatedPart.position.y = 2.65 + Math.sin(this.elapsedTime * 2.2) * 0.18;
        if (lm.light) {
          lm.light.intensity = 3.2 * nightBoost;
        }
      } else if (lm.kind === 'trial_tower' && lm.animatedPart) {
        lm.animatedPart.rotation.y += dt * 0.95;
        lm.animatedPart.position.y = 14.1 + Math.sin(this.elapsedTime * 1.9) * 0.25;
        if (lm.light) {
          lm.light.intensity = (3.4 + Math.sin(this.elapsedTime * 3.1) * 0.6) * nightBoost;
        }
      }
    }
    if (this.trialArenaRing && this.trialArenaRing.visible) {
      this.trialArenaRing.rotation.z += dt * 0.48;
    }

    for (const l of this.lanterns) {
      const lx = l.x - this.playerX;
      const lz = l.z - this.playerZ;
      if (lx * lx + lz * lz > lightMaxSq) {
        if (l.light.visible) l.light.visible = false;
        continue;
      }
      if (!l.light.visible) l.light.visible = true;
      l.flame.rotation.y += dt * 2.4;
      l.light.intensity = (2.2 + Math.sin(this.elapsedTime * 11 + l.x) * 0.35) * nightBoost;
    }

    // Update placed modular housing automatic day/night lights, durability damage tint, animated hinged doors, frustum visibility & snap ghost
    const houseRefX =
      this.phase === 'title' && this.titleCameraMode === 'scenic' && this.waterfallRig
        ? this.waterfallRig.focalX
        : this.playerX;
    const houseRefZ =
      this.phase === 'title' && this.titleCameraMode === 'scenic' && this.waterfallRig
        ? this.waterfallRig.focalZ
        : this.playerZ;
    const houseCullSq = this.cullDistance * this.cullDistance;
    const lampPower = this.getHousingLampPower();
    for (const h of this.placedHouses) {
      const hdx = h.x - houseRefX;
      const hdz = h.z - houseRefZ;
      const hDistSq = hdx * hdx + hdz * hdz;
      const showHouse =
        hDistSq <= houseCullSq &&
        (hDistSq <= 24 * 24 || this.isPointInFrustum(h.x, h.y + 1.5, h.z, 4.2));
      if (h.group.visible !== showHouse) {
        h.group.visible = showHouse;
      }
      if (showHouse) {
        this.updateHousingTileLighting(h, lampPower, this.elapsedTime);
        if (h.durability < h.maxDurability || h.damageFlashTimer > 0) {
          updateTileDamageVisual(h, dt);
        }
      }
      if (h.doorPivot) {
        const targetAngle = h.isDoorOpen ? Math.PI * 0.56 : 0;
        if (Math.abs(h.doorAngle - targetAngle) > 0.002) {
          h.doorAngle = THREE.MathUtils.damp(h.doorAngle, targetAngle, 10, dt);
          h.doorPivot.rotation.y = h.doorAngle;
          if (h.doorPivot2) {
            h.doorPivot2.rotation.y = -h.doorAngle;
          }
        }
      }
    }
    this.updatePingBeacons(dt);
    this.updateFootprints(dt);
    for (const wd of this.worldDoors) {
      if (Math.abs(wd.pivot.rotation.y - wd.targetAngle) > 0.002) {
        wd.pivot.rotation.y = THREE.MathUtils.damp(wd.pivot.rotation.y, wd.targetAngle, 11, dt);
      }
    }
    if (this.ghostRig && (this.housingMode === 'placing' || this.housingMode === 'moving')) {
      this.updateGhostTransformAndValidity();
    }

    const liveWind = this.environment ? this.environment.windStrength : 0.25;
    const windSwayAmp = 0.008 + liveWind * 0.036;

    // Identify the primary closest gatherable tree/rock within proximity highlight range
    const isPlaying = this.phase === 'playing';
    const refX = houseRefX;
    const refZ = houseRefZ;
    const cullDistSq = houseCullSq;
    const swayDistSq = 32 * 32;
    const doCullPass = (this.frameCounter & 1) === 0;
    const doSwayPass = (this.frameCounter & 1) === 0;

    let primaryOutlineNode: WorldResourceNode | null = null;
    let primaryOutlineDist = Infinity;
    if (isPlaying) {
      for (const n of this.resources) {
        if (n.isDepleted || !n.group.visible) continue;
        const dx = n.x - this.playerX;
        const dz = n.z - this.playerZ;
        const dSq = dx * dx + dz * dz;
        const maxR = n.interactRadius + 2.8;
        if (dSq <= maxR * maxR) {
          const d = Math.sqrt(dSq);
          if (d < primaryOutlineDist) {
            primaryOutlineDist = d;
            primaryOutlineNode = n;
          }
        }
      }
    }

    for (const n of this.resources) {
      const dxR = n.x - refX;
      const dzR = n.z - refZ;
      const distSq = dxR * dxR + dzR * dzR;

      if (doCullPass && !n.suppressedByHousing) {
        const shouldShow =
          distSq <= cullDistSq &&
          (distSq <= 18 * 18 || this.isPointInFrustum(n.x, n.y + 2.5, n.z, 4.6));
        if (n.group.visible !== shouldShow) {
          n.group.visible = shouldShow;
        }
      }

      if (!n.group.visible && !n.isDepleted) {
        continue;
      }

      const isTree = n.kind === 'oak_tree' || n.kind === 'pine_tree' || n.kind === 'birch_tree';

      if (n.shakeTimer > 0) {
        n.shakeTimer = Math.max(0, n.shakeTimer - dt);
        const s = Math.sin(n.shakeTimer * 52) * n.shakeTimer * 0.35;
        n.activeVisual.rotation.z = s;
        n.activeVisual.rotation.x = s * 0.6;
      } else if (!n.isDepleted) {
        if (doSwayPass && isTree && distSq <= swayDistSq && this.settings.weatherEffects) {
          n.activeVisual.rotation.z = Math.sin(this.elapsedTime * 1.9 + n.x * 0.3) * windSwayAmp;
          n.activeVisual.rotation.x = Math.cos(this.elapsedTime * 1.5 + n.z * 0.3) * windSwayAmp * 0.6;
        }
      }

      // Subtle proximity outline highlight for gatherable trees & rocks
      let targetOutline = 0;
      const isPrimary = n === primaryOutlineNode;
      if (isPlaying && !n.isDepleted && distSq <= 81) {
        const highlightMax = n.interactRadius + 2.8;
        const d = Math.hypot(n.x - this.playerX, n.z - this.playerZ);
        if (d <= highlightMax) {
          const proximity = THREE.MathUtils.clamp(
            1 - (d - n.interactRadius * 0.65) / Math.max(highlightMax - n.interactRadius * 0.65, 0.5),
            0.25,
            1.0,
          );
          targetOutline = isPrimary ? Math.max(0.8, proximity) : proximity * 0.42;
        }
      }
      if (n.outlineStrength > 0.005 || targetOutline > 0) {
        n.outlineStrength = THREE.MathUtils.damp(n.outlineStrength, targetOutline, 10, dt);
      }

      if (n.outlineGroup && n.outlineMaterial) {
        if (n.outlineStrength > 0.015 && !n.isDepleted && n.activeVisual.visible) {
          n.outlineGroup.visible = true;
          const pulse = isPrimary ? 0.54 + Math.sin(this.elapsedTime * 4.8) * 0.1 : 0.32;
          n.outlineMaterial.uniforms.uOpacity.value = THREE.MathUtils.clamp(n.outlineStrength * pulse, 0, 0.72);
        } else {
          n.outlineGroup.visible = false;
        }
      }

      if (n.groundHalo) {
        if (isPrimary && !n.isDepleted && n.outlineStrength > 0.05) {
          n.groundHalo.visible = true;
          const hMat = n.groundHalo.material as THREE.MeshBasicMaterial;
          hMat.opacity = n.outlineStrength * (0.36 + Math.sin(this.elapsedTime * 4.2) * 0.08);
          n.groundHalo.rotation.z += dt * 0.48;
        } else {
          n.groundHalo.visible = false;
        }
      }

      if (n.hitFlashTimer > 0) {
        n.hitFlashTimer = Math.max(0, n.hitFlashTimer - dt);
        const flashVal = n.hitFlashTimer > 0 ? 0.45 : 0;
        for (const m of n.hitMeshes) {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat.emissive && n.kind !== 'crystal_cluster') {
            mat.emissive.setRGB(flashVal, flashVal * 0.95, flashVal * 0.8);
          }
        }
      }

      if (n.isDepleted) {
        if (isTree && !n.isSapling && n.fallProgress > 0 && n.fallProgress < 1) {
          n.fallProgress = Math.min(1, n.fallProgress + dt * 1.6);
          const ease = n.fallProgress * n.fallProgress;
          n.activeVisual.rotation.z = Math.cos(n.fallDirAngle) * ease * 1.48;
          n.activeVisual.rotation.x = Math.sin(n.fallDirAngle) * ease * 1.48;
          n.activeVisual.scale.setScalar(1 - Math.max(0, (n.fallProgress - 0.72) / 0.28));
          if (n.fallProgress >= 1) {
            n.activeVisual.visible = false;
            n.activeVisual.rotation.set(0, 0, 0);
            n.activeVisual.scale.setScalar(1);
          }
        } else if (!isTree && n.activeVisual.visible) {
          n.activeVisual.visible = false;
        }

        if (n.suppressedByHousing) {
          if (n.stumpVisual) n.stumpVisual.visible = false;
          if (n.saplingVisual) n.saplingVisual.visible = false;
          continue;
        }

        if (n.saplingVisual) {
          const prog = 1 - n.regrowTimer / Math.max(n.regrowDuration, 1);
          if (n.isSapling || prog > 0.35) {
            n.saplingVisual.visible = true;
            n.saplingVisual.scale.setScalar(0.45 + prog * 0.85);
          } else {
            n.saplingVisual.visible = false;
          }
        }

        n.regrowTimer -= dt * (isTree ? rainGrowthMult : 1.0);
        if (n.regrowTimer <= 0) {
          // Final safety check: never regrow if a building or claimed plot was placed here after harvesting!
          const blockedByHouse = this.placedHouses.some((h) => Math.hypot(h.x - n.x, h.z - n.z) < 2.45);
          if (blockedByHouse || (!n.isSapling && this.isInsideClaimedPlot(n.x, n.z))) {
            n.suppressedByHousing = true;
            this.suppressedResourceIds.add(n.id);
            if (n.stumpVisual) n.stumpVisual.visible = false;
            if (n.saplingVisual) n.saplingVisual.visible = false;
            continue;
          }
          n.isDepleted = false;
          n.isSapling = false;
          n.hp = n.maxHp;
          n.fallProgress = 0;
          n.activeVisual.visible = true;
          n.activeVisual.scale.setScalar(1);
          if (n.saplingVisual) n.saplingVisual.visible = false;
          this.particles.spawnBurst(n.x, n.y + 1.0, n.z, 0x86efac, 8, 2.4);
        }
      }
    }
  }

  private isOnAnyWalkableDeckOrFloor(x: number, z: number): boolean {
    for (const deck of this.walkableDecks) {
      const dx = x - deck.x;
      const dz = z - deck.z;
      const cos = Math.cos(deck.rotY);
      const sin = Math.sin(deck.rotY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= deck.halfW + 0.15 && Math.abs(lz) <= deck.halfD + 0.15) {
        return true;
      }
    }
    for (const h of this.placedHouses) {
      if (!h.group.visible) continue;
      if (getHousingTileWalkableY(h, x, z) !== null) {
        return true;
      }
    }
    return false;
  }

  private resolveEntityStaticCollisions(
    x: number,
    z: number,
    y: number,
    radius: number,
    isMonster: boolean,
    prevX?: number,
    prevZ?: number,
  ): { x: number; z: number; blockedTile: PlacedHousingTile | null } {
    let cx = x;
    let cz = z;
    let blockedTile: PlacedHousingTile | null = null;

    // 1. Resources (trees, boulders, iron veins, crystals) via SpatialHashGrid
    const nearRes = this.resourceGrid.queryInto(cx, cz, radius + 3.0, this.nearbyResourceScratch);
    for (let i = 0; i < nearRes.length; i++) {
      const r = nearRes[i];
      if (r.suppressedByHousing) continue;
      const dx = cx - r.x;
      const dz = cz - r.z;
      const collR = r.isDepleted ? r.radius * 0.55 : r.radius;
      const minDist = radius + collR;
      const distSq = dx * dx + dz * dz;
      if (distSq > 0.000001 && distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        const push = (minDist - dist) / dist;
        cx += dx * push;
        cz += dz * push;
      }
    }

    // 2. Interactive Landmarks (Campfire/Workbench, Signpost, Frontier Monolith)
    for (let i = 0; i < this.landmarks.length; i++) {
      const lm = this.landmarks[i];
      const dx = cx - lm.x;
      const dz = cz - lm.z;
      if (dx > 6.5 || dx < -6.5 || dz > 6.5 || dz < -6.5) continue;
      const dist = Math.hypot(dx, dz);
      const minDist = radius + lm.radius;
      if (dist > 0.0001 && dist < minDist) {
        const push = (minDist - dist) / dist;
        cx += dx * push;
        cz += dz * push;
      }
    }

    // 3. Static World Props & Biome Landmarks via SpatialHashGrid
    const nearStatic = this.staticColliderGrid.queryInto(cx, cz, radius + 4.0, this.nearbyColliderScratch);
    for (let i = 0; i < nearStatic.length; i++) {
      const sc = nearStatic[i];
      if (sc.disabled) continue;
      if (sc.minY !== undefined && y + 1.5 < sc.minY) continue;
      if (sc.maxY !== undefined && y > sc.maxY) continue;
      const dx = cx - sc.x;
      const dz = cz - sc.z;
      if (sc.shape === 'circle') {
        const maxRange = radius + sc.radius;
        if (dx > maxRange || dx < -maxRange || dz > maxRange || dz < -maxRange) continue;
        const distSq = dx * dx + dz * dz;
        if (distSq > 0.000001 && distSq < maxRange * maxRange) {
          const dist = Math.sqrt(distSq);
          const push = (maxRange - dist) / dist;
          cx += dx * push;
          cz += dz * push;
        }
      } else {
        const bound = sc.halfW + sc.halfD + radius;
        if (dx > bound || dx < -bound || dz > bound || dz < -bound) continue;
        const cos = Math.cos(sc.rotY);
        const sin = Math.sin(sc.rotY);
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        const extX = sc.halfW + radius;
        const extZ = sc.halfD + radius;
        if (Math.abs(lx) < extX && Math.abs(lz) < extZ) {
          const penX = extX - Math.abs(lx);
          const penZ = extZ - Math.abs(lz);
          let pushLx = 0;
          let pushLz = 0;
          if (penX < penZ) {
            pushLx = lx >= 0 ? penX : -penX;
          } else {
            pushLz = lz >= 0 ? penZ : -penZ;
          }
          cx += pushLx * cos + pushLz * sin;
          cz += -pushLx * sin + pushLz * cos;
        }
      }
    }

    // 4. Placed Modular Housing (Walls, Closed Doors, Pillars, Furniture — independent of frustum visibility)
    for (const h of this.placedHouses) {
      const dx = cx - h.x;
      const dz = cz - h.z;
      if (dx > 3.5 || dx < -3.5 || dz > 3.5 || dz < -3.5) continue;
      if (isFurnitureKind(h.kind)) {
        if (h.kind === 'rug' || h.kind === 'farm_plot') continue;
        if (y + 1.3 < h.y || y > h.y + 1.45) continue;
        const halfW =
          h.kind === 'bed'
            ? 0.66
            : h.kind === 'sofa' || h.kind === 'cooking_counter' || h.kind === 'workbench'
              ? 0.94
              : h.kind === 'table' || h.kind === 'fireplace'
                ? 0.84
                : h.kind === 'planter'
                  ? 0.74
                  : h.kind === 'cabinet' || h.kind === 'bookshelf'
                    ? 0.68
                    : h.kind === 'campfire_pit'
                      ? 0.56
                      : h.kind === 'garden_lantern'
                        ? 0.26
                        : 0.34;
        const halfD =
          h.kind === 'bed'
            ? 1.02
            : h.kind === 'table' || h.kind === 'fireplace' || h.kind === 'cooking_counter' || h.kind === 'workbench'
              ? 0.46
              : h.kind === 'sofa'
                ? 0.42
                : h.kind === 'planter'
                  ? 0.36
                  : h.kind === 'cabinet' || h.kind === 'bookshelf'
                    ? 0.28
                    : h.kind === 'campfire_pit'
                      ? 0.56
                      : h.kind === 'garden_lantern'
                        ? 0.26
                        : 0.34;
        const cos = Math.cos(h.rotationY);
        const sin = Math.sin(h.rotationY);
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        const extX = halfW + radius;
        const extZ = halfD + radius;
        if (Math.abs(lx) < extX && Math.abs(lz) < extZ) {
          const penX = extX - Math.abs(lx);
          const penZ = extZ - Math.abs(lz);
          const pushLx = penX < penZ ? (lx >= 0 ? penX : -penX) : 0;
          const pushLz = penX < penZ ? 0 : (lz >= 0 ? penZ : -penZ);
          cx += pushLx * cos + pushLz * sin;
          cz += -pushLx * sin + pushLz * cos;
          if (isMonster) blockedTile = h;
        }
        continue;
      }

      if (y + 1.55 < h.y + 0.08 || y > h.y + HOUSING_WALL_HEIGHT - 0.15) {
        continue;
      }

      if (h.kind === 'pillar') {
        const dist = Math.hypot(dx, dz);
        const minDist = radius + 0.24;
        if (dist > 0.0001 && dist < minDist) {
          const push = (minDist - dist) / dist;
          cx += dx * push;
          cz += dz * push;
          if (isMonster) blockedTile = h;
        }
        continue;
      }

      if (!isWallKind(h.kind)) continue;
      // Defensive Fence, Fence Gate & Half Wall: block ALL monsters completely, while players can jump cleanly over them
      if ((h.kind === 'fence' || h.kind === 'fence_gate') && !isMonster && y > h.y + 1.38) continue;
      if (h.kind === 'half_wall' && !isMonster && y > h.y + 1.28) continue;

      const cos = Math.cos(h.rotationY);
      const sin = Math.sin(h.rotationY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;

      const halfW = HOUSING_TILE_SIZE * 0.5 + 0.08;
      const halfT = (h.kind === 'fence' || h.kind === 'fence_gate' ? 0.2 : 0.16) + radius;

      if (Math.abs(lx) < halfW && Math.abs(lz) < halfT) {
        // Players can walk through doorways, arch walls & opened doors/gates; monsters are ALWAYS blocked!
        const openDoorWidth =
          h.kind === 'double_gate' ? 0.96 : h.kind === 'arch_wall' ? 0.78 : 0.54;
        const passableForPlayer =
          !isMonster &&
          (h.kind === 'doorway' ||
            h.kind === 'arch_wall' ||
            (isInteractiveDoorKind(h.kind) && (h.isDoorOpen || h.doorAngle > 0.48)));
        if (passableForPlayer && Math.abs(lx) < openDoorWidth && y + 1.48 < h.y + 2.25) {
          continue;
        }
        const pushZ = lz >= 0 ? halfT - lz : -halfT - lz;
        cx += pushZ * sin;
        cz += pushZ * cos;
        if (isMonster) blockedTile = h;
      }
    }

    // 5. Completed House Monster Intrusion Barrier (Monsters can NEVER enter enclosed houses!)
    if (isMonster && this.isPointInCompletedHouse(cx, cz, y)) {
      if (prevX !== undefined && prevZ !== undefined && !this.isPointInCompletedHouse(prevX, prevZ, y)) {
        cx = prevX;
        cz = prevZ;
      } else {
        // Push outward away from cell center
        const gx = Math.round(cx / HOUSING_TILE_SIZE);
        const gz = Math.round(cz / HOUSING_TILE_SIZE);
        const cellX = gx * HOUSING_TILE_SIZE;
        const cellZ = gz * HOUSING_TILE_SIZE;
        const ddx = cx - cellX;
        const ddz = cz - cellZ;
        const dLen = Math.hypot(ddx, ddz) || 1;
        cx = cellX + (ddx / dLen) * (HOUSING_TILE_SIZE * 0.55 + radius);
        cz = cellZ + (ddz / dLen) * (HOUSING_TILE_SIZE * 0.55 + radius);
      }
      // Find nearest wall/door on this house to attack
      if (!blockedTile) {
        let bestD = Infinity;
        for (const h of this.placedHouses) {
          if (isFixtureKind(h.kind)) continue;
          const d = Math.hypot(h.x - cx, h.z - cz);
          if (d < bestD && d < 4.5) {
            bestD = d;
            blockedTile = h;
          }
        }
      }
    }

    // 6. Deep Water Shore Boundary (land monsters stay out of deep water; players can wade & swim freely!)
    if (isMonster && isWaterAt(cx, cz) && !this.isOnAnyWalkableDeckOrFloor(cx, cz)) {
      if (prevX !== undefined && prevZ !== undefined && (!isWaterAt(prevX, prevZ) || this.isOnAnyWalkableDeckOrFloor(prevX, prevZ))) {
        cx = prevX;
        cz = prevZ;
      }
    }

    return { x: cx, z: cz, blockedTile };
  }

  private findNearestTargetableHousing(
    mx: number,
    mz: number,
    maxDist: number,
  ): PlacedHousingTile | null {
    let best: PlacedHousingTile | null = null;
    let bestScore = Infinity;
    for (const h of this.placedHouses) {
      if (isFixtureKind(h.kind)) continue;
      const dx = h.x - mx;
      const dz = h.z - mz;
      if (dx > maxDist || dx < -maxDist || dz > maxDist || dz < -maxDist) continue;
      const d = Math.hypot(dx, dz);
      if (d > maxDist) continue;
      // Prefer high-durability defensive fences first, then exterior walls/doors/windows/pillars over floors
      const priorityBias =
        h.kind === 'fence' || h.kind === 'fence_gate'
          ? -0.35
          : isWallKind(h.kind)
            ? 0
            : h.kind === 'pillar' || h.kind === 'stairs'
              ? 0.5
              : 1.4;
      const score = d + priorityBias;
      if (score < bestScore) {
        bestScore = score;
        best = h;
      }
    }
    return best;
  }

  private updateMonsters(dt: number): void {
    const isPlaying = this.phase === 'playing';
    const maxPlayableR = this.frontierRingRadius - 1.5;
    const playerInSafeHouse =
      isPlaying && this.isPointInCompletedHouse(this.playerX, this.playerZ, this.playerY);
    const isNightNow = this.environment ? this.environment.isNightCreaturesActive() : false;

    // Nightfall / Dawn transition for Nocturnal Aggressive Undead packs
    if (isNightNow !== this.wasNightUndeadActive) {
      this.wasNightUndeadActive = isNightNow;
      for (const m of this.monsters) {
        if (!m.isNightOnly) continue;
        if (isNightNow) {
          m.isDead = false;
          m.hp = m.maxHp;
          m.x = m.homeX;
          m.z = m.homeZ;
          m.y = getTerrainHeight(m.x, m.z);
          m.aggroTimer = 0;
          m.btState = 'idle_patrol';
          m.siegeTargetId = null;
          m.breakReactTimer = 0;
          m.attackAnimTimer = 0;
          m.group.position.set(m.x, m.y, m.z);
          m.group.visible = true;
          this.particles.spawnBurst(m.x, m.y + 0.9, m.z, 0x34f5c5, 14, 3.6);
        } else {
          if (m.group.visible) {
            this.particles.spawnBurst(m.x, m.y + 0.9, m.z, 0xa855f7, 12, 3.2);
          }
          m.group.visible = false;
          m.aggroTimer = 0;
          m.btState = 'idle_patrol';
          m.siegeTargetId = null;
        }
      }
      if (isPlaying) {
        if (isNightNow) {
          this.showBanner(
            tx(
              '밤이 깊어지며 선공 언데드 무리가 깨어났습니다! 완성 가옥으로 대피하거나 처치하세요',
              'Night deepens and hostile undead awaken! Take shelter or defeat them',
              '夜が更け、先制攻撃するアンデッドが目覚めました！完成した家屋に避難するか撃退しよう',
            ),
          );
        } else {
          this.showBanner(
            tx(
              '새벽빛이 밝아지며 야간 언데드 무리가 안개 속으로 사라졌습니다',
              'Dawn breaks and nocturnal undead vanish into the mist',
              '夜明けとともに夜のアンデッドが霧の中へ消えました',
            ),
          );
        }
      }
    }

    const monsterCullDist = Math.max(68, this.cullDistance * 0.88);
    const monsterCullSq = monsterCullDist * monsterCullDist;
    const monsterSleepSq = (this.settings.distanceLod ? 48 : 88) ** 2;

    for (let mi = 0; mi < this.monsters.length; mi++) {
      const m = this.monsters[mi];
      // Night-only undead remain dormant & hidden during daytime
      if (m.isNightOnly && !isNightNow) {
        if (m.group.visible) m.group.visible = false;
        continue;
      }

      // Frustum & Distance Culling for non-boss monsters (visual-only; simulation state is always preserved)
      if (!m.isDead && !m.isTrialBoss && m.species !== 'wave_drop_boss') {
        const mdx = m.x - this.playerX;
        const mdz = m.z - this.playerZ;
        const mDistSq = mdx * mdx + mdz * mdz;
        const withinSimRange = mDistSq <= monsterCullSq;
        const inView =
          withinSimRange &&
          (mDistSq <= 22 * 22 || this.isPointInFrustum(m.x, m.y + 1.2, m.z, 3.4));
        if (m.group.visible !== inView) {
          m.group.visible = inView;
        }
        if (!withinSimRange && m.aggroTimer <= 0) continue;
        if (this.settings.distanceLod && mDistSq > monsterSleepSq && m.aggroTimer <= 0) {
          if ((this.frameCounter + mi) % 6 !== 0) continue;
        }
      } else if (!m.isDead) {
        if (!m.group.visible) m.group.visible = true;
      }

      if (m.isDead) {
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          m.isDead = false;
          m.hp = m.maxHp;
          m.x = m.homeX;
          m.z = m.homeZ;
          m.y = getTerrainHeight(m.x, m.z);
          m.aggroTimer = 0;
          m.knockVelX = 0;
          m.knockVelZ = 0;
          m.slowTimer = 0;
          m.btState = 'idle_patrol';
          m.siegeTargetId = null;
          m.attackAnimTimer = 0;
          m.breakReactTimer = 0;
          m.phase = 1;
          m.enrageTriggered = false;
          m.bossSpecialCooldown = 3.8;
          m.telegraphTimer = 0;
          m.telegraphLabel = null;
          if (m.telegraphGroup) m.telegraphGroup.visible = false;
          if (m.auraRing) {
            const aMat = m.auraRing.material as THREE.MeshBasicMaterial;
            aMat.color.setHex(
              m.species === 'alpha_frost_boss'
                ? 0x38bdf8
                : m.species === 'rune_golem_boss'
                  ? 0x22d3ee
                  : m.species === 'night_skeleton'
                    ? 0x34f5c5
                    : m.species === 'night_wraith'
                      ? 0xa855f7
                      : 0xf59e0b,
            );
          }
          m.group.position.set(m.x, m.y, m.z);
          m.group.visible = true;
          this.particles.spawnBurst(
            m.x,
            m.y + 0.8,
            m.z,
            m.isNightOnly ? 0x34f5c5 : 0x86efac,
            10,
            3.0,
          );
        }
        continue;
      }

      // Hit-flash emissive decay
      if (m.hitFlashTimer > 0) {
        m.hitFlashTimer = Math.max(0, m.hitFlashTimer - dt);
        const f = m.hitFlashTimer > 0 ? 0.65 : 0;
        for (const mesh of m.hitMeshes) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (mat.emissive && m.species !== 'forest_slime' && !m.isNightOnly) {
            mat.emissive.setRGB(f, f * 0.2, f * 0.15);
          }
        }
      }

      if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      if (m.aggroTimer > 0) m.aggroTimer = Math.max(0, m.aggroTimer - dt);
      if (m.slowTimer > 0) m.slowTimer = Math.max(0, m.slowTimer - dt);
      if (m.attackAnimTimer > 0) m.attackAnimTimer = Math.max(0, m.attackAnimTimer - dt);
      if (m.breakReactTimer > 0) m.breakReactTimer = Math.max(0, m.breakReactTimer - dt);
      if (m.traitCooldown > 0) m.traitCooldown = Math.max(0, m.traitCooldown - dt);
      if (m.chargeTimer > 0) m.chargeTimer = Math.max(0, m.chargeTimer - dt);
      if (m.isBoss && m.bossSpecialCooldown > 0) {
        m.bossSpecialCooldown = Math.max(0, m.bossSpecialCooldown - dt);
      }

      // Ground aura ring pulse (Bosses & Nocturnal Undead)
      if (m.auraRing) {
        m.auraRing.rotation.z += dt * (m.phase === 2 ? 1.85 : m.isNightOnly ? 1.25 : 0.85);
        const pulse =
          1 + Math.sin(this.elapsedTime * (m.phase === 2 ? 7.2 : m.isNightOnly ? 4.4 : 3.2)) * 0.06;
        m.auraRing.scale.setScalar(pulse);
      }

      const prevMx = m.x;
      const prevMz = m.z;

      // Apply knockback
      if (Math.abs(m.knockVelX) > 0.04 || Math.abs(m.knockVelZ) > 0.04) {
        m.x += m.knockVelX * dt;
        m.z += m.knockVelZ * dt;
        const damp = Math.exp(-8.5 * dt);
        m.knockVelX *= damp;
        m.knockVelZ *= damp;
      }

      let movingSpeed = 0;
      const distToPlayer = Math.hypot(this.playerX - m.x, this.playerZ - m.z);
      const distToHome = Math.hypot(m.x - m.homeX, m.z - m.homeZ);

      if (m.hpBar) {
        const showHpBar =
          !m.isDead &&
          ((m.isBoss && distToPlayer < 34) ||
            ((m.hp < m.maxHp || m.aggroTimer > 0) && distToPlayer < 22));
        m.hpBar.sprite.visible = showHpBar;
        if (showHpBar && m.hpBar.lastRenderedHp !== m.hp) {
          m.hpBar.update(m.hp, m.maxHp);
        }
      }

      // Aggressive Auto-Aggro (Disabled completely in Creative Mode unless Wave Drop inside Cavern!)
      const isCreativeMode = this.gameMode === 'creative';
      const prevAggroTimer = m.aggroTimer;
      if (isCreativeMode && m.species !== 'wave_drop_boss') {
        m.aggroTimer = 0;
        m.telegraphTimer = 0;
        m.telegraphLabel = null;
        if (m.telegraphGroup) m.telegraphGroup.visible = false;
      }
      const autoAggroRange = m.isNightOnly ? 18.0 : m.isBoss ? 11.5 : m.isAggressive ? 10.0 : 0;
      if (
        !isCreativeMode &&
        isPlaying &&
        autoAggroRange > 0 &&
        distToPlayer < autoAggroRange &&
        distToHome < (m.isNightOnly ? 36 : 26) &&
        !playerInSafeHouse
      ) {
        m.aggroTimer = Math.max(m.aggroTimer, m.isNightOnly ? 7.5 : 6.0);
      }
      if (m.species === 'wave_drop_boss' && this.inWaterfallCavern) {
        m.aggroTimer = 99;
      }
      if (isPlaying && prevAggroTimer <= 0 && m.aggroTimer > 0 && this.elapsedTime - this.lastMonsterSoundAt > 0.9) {
        this.lastMonsterSoundAt = this.elapsedTime;
        this.sound.playMonsterAggro(m.species);
      }

      // Boss Phase 2 Enrage trigger (< 50% HP)
      if (m.isBoss && !m.enrageTriggered && m.hp <= m.maxHp * 0.5) {
        m.enrageTriggered = true;
        m.phase = 2;
        m.bossSpecialCooldown = Math.min(m.bossSpecialCooldown, 1.5);
        if (m.auraRing) {
          const aMat = m.auraRing.material as THREE.MeshBasicMaterial;
          aMat.color.setHex(0xef4444);
        }
        this.sound.playBossRoar();
        this.particles.spawnBurst(m.x, m.y + 1.5, m.z, 0xef4444, 28, 6.2);
        this.particles.spawnRing(m.x, m.y + 0.2, m.z, 0xef4444, 4.8);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
        this.showBanner(
          tx(
            `[중간 보스 광폭화] ${tr(m.label)} 2페이즈 돌입! 강타 시전을 E(전사의 돌진)로 차단하세요!`,
            `[Boss Enraged] ${tr(m.label)} Phase 2! Interrupt its slam cast with E!`,
            `[中ボス狂暴化] ${tr(m.label)} 第2フェーズ突入！強打詠唱をEで遮断しよう！`,
          ),
        );
      }

      // Leash back if too far from home (Wave Drop inside Cavern never leashes)
      const leashDist = m.species === 'wave_drop_boss' ? 999 : m.isBoss ? 36 : m.isNightOnly ? 40 : 28;
      if (distToHome > leashDist) {
        m.aggroTimer = 0;
        m.siegeTargetId = null;
        m.telegraphTimer = 0;
        m.telegraphLabel = null;
        m.btState = 'return_home';
        if (m.telegraphGroup) m.telegraphGroup.visible = false;
      }

      const slowFactor = m.slowTimer > 0 ? 0.65 : 1.0;

      // ================================================================
      // BEHAVIOR TREE EVALUATION
      // Priority 1: Structure-Break Reaction Animation (`celebrate_break`)
      // Priority 2: Boss Telegraphed AoE Slam Cast
      // Priority 3: Housing Proximity Siege (`approach_structure` / `siege_structure`)
      // Priority 4: Player Chase & Melee (`chase_player` / `attack_player`)
      // Priority 5: Patrol / Return Home (`idle_patrol` / `return_home`)
      // ================================================================
      const steerToward = (tx: number, tz: number, turnRate = 8): void => {
        const targetYaw = Math.atan2(tx - m.x, tz - m.z);
        let diff = targetYaw - m.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        m.yaw += diff * (1 - Math.exp(-turnRate * dt));
      };

      if (m.breakReactTimer > 0) {
        // Priority 1: Structure-Break Celebration / Roar Reaction Animation!
        m.btState = 'celebrate_break';
        if (isPlaying) steerToward(this.playerX, this.playerZ, 6);
      } else if (isPlaying && m.isBoss && m.telegraphTimer > 0) {
        // Priority 2: Active Boss Telegraphed AoE Slam Casting
        m.btState = 'attack_player';
        m.telegraphTimer = Math.max(0, m.telegraphTimer - dt);
        const prog = 1 - m.telegraphTimer / Math.max(m.telegraphDuration, 0.1);
        if (m.telegraphGroup && m.telegraphFill) {
          m.telegraphGroup.visible = true;
          m.telegraphGroup.scale.setScalar(m.telegraphRadius);
          m.telegraphFill.scale.setScalar(0.08 + prog * 0.92);
        }
        if (m.telegraphOuter) {
          m.telegraphOuter.rotation.z -= dt * 2.4;
        }

        if (m.telegraphTimer <= 0) {
          if (m.telegraphGroup) m.telegraphGroup.visible = false;
          if (m.species === 'wave_drop_boss') {
            const pat = this.activeWaveDropPattern ?? WAVE_DROP_PATTERNS[this.waveDropPatternCursor % WAVE_DROP_PATTERNS.length];
            this.waveDropPatternCursor = (this.waveDropPatternCursor + 1) % WAVE_DROP_PATTERNS.length;
            this.activeWaveDropPattern = null;
            m.telegraphLabel = null;
            m.bossSpecialCooldown = m.phase === 2 ? 2.4 : 3.2;
            m.attackCooldown = 1.05;
            m.attackAnimDuration = 0.55;
            m.attackAnimTimer = 0.55;
            this.executeWaveDropPattern(m, pat);
          } else {
            const slamName = m.telegraphLabel
              ? tr(m.telegraphLabel).replace(/\s*(시전 중!|Casting!|詠唱中！)$/, '')
              : tx('보스 강타', 'Boss Slam', 'ボス強打');
            m.telegraphLabel = null;
            m.bossSpecialCooldown = m.phase === 2 ? 3.9 : 5.3;
            m.attackCooldown = 1.4;
            m.attackAnimDuration = 0.55;
            m.attackAnimTimer = 0.55;

            this.sound.playBossSlam();
            this.particles.spawnRing(m.x, m.y + 0.15, m.z, 0xef4444, m.telegraphRadius);
            this.particles.spawnBurst(m.x, m.y + 0.7, m.z, 0xf59e0b, 28, 6.8);
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.26);

            // Damage nearby housing structures within boss slam radius without copying the full placedHouses array
            const slamStructDmg = Math.round(m.attackDamage * 2.2);
            const slamRange = m.telegraphRadius + 1.1;
            for (let hi = this.placedHouses.length - 1; hi >= 0; hi--) {
              const h = this.placedHouses[hi];
              if (!h || isFixtureKind(h.kind)) continue;
              if (Math.hypot(h.x - m.x, h.z - m.z) <= slamRange) {
                this.damageHousingTile(h, slamStructDmg, m);
              }
            }

            const liveDist = Math.hypot(this.playerX - m.x, this.playerZ - m.z);
            if (!playerInSafeHouse && liveDist <= m.telegraphRadius && this.playerHurtCooldown <= 0) {
              this.playerHurtCooldown = 0.95;
              const slamDmg = Math.round(m.attackDamage * (m.phase === 2 ? 1.65 : 1.45));
              this.applyPlayerDamage(slamDmg, slamName);
            }
          }
        }
      } else {
        // Check Priority 3: Housing Proximity Siege Selector
        let activeSiegeTarget: PlacedHousingTile | null = m.siegeTargetId
          ? this.placedHouses.find((h) => h.id === m.siegeTargetId) || null
          : null;

        if (isPlaying && !isCreativeMode && this.placedHouses.length > 0) {
          const houseDetectRadius = m.isNightOnly
            ? 17.5
            : m.isBoss || m.aggroTimer > 0
              ? 14.0
              : 8.5;
          if (!activeSiegeTarget) {
            const candidate = this.findNearestTargetableHousing(m.x, m.z, houseDetectRadius);
            if (candidate) {
              const candDist = Math.hypot(candidate.x - m.x, candidate.z - m.z);
              // Engage housing when player is sheltered inside, when undead/aggressive spots a house, or when a monster approaches housing closer than the player
              const shouldSiege =
                playerInSafeHouse ||
                m.isNightOnly ||
                candDist < Math.min(distToPlayer - 0.5, houseDetectRadius);
              if (shouldSiege) {
                activeSiegeTarget = candidate;
                m.siegeTargetId = candidate.id;
              }
            }
          } else {
            const targetDist = Math.hypot(activeSiegeTarget.x - m.x, activeSiegeTarget.z - m.z);
            if (targetDist > houseDetectRadius + 5.0 || (!playerInSafeHouse && distToPlayer < 3.6 && targetDist > 3.2)) {
              activeSiegeTarget = null;
              m.siegeTargetId = null;
            }
          }
        } else {
          activeSiegeTarget = null;
          m.siegeTargetId = null;
        }

        if (isPlaying && activeSiegeTarget && (playerInSafeHouse || m.isNightOnly || distToPlayer > 4.2)) {
          // Priority 3: Approach & Siege Player Housing Structure!
          const sdx = activeSiegeTarget.x - m.x;
          const sdz = activeSiegeTarget.z - m.z;
          const sDist = Math.hypot(sdx, sdz);
          const siegeReach = m.radius + 2.05;
          steerToward(activeSiegeTarget.x, activeSiegeTarget.z, 9);

          if (sDist > siegeReach) {
            m.btState = 'approach_structure';
            const spd = m.moveSpeed * (m.isNightOnly ? 1.08 : 0.96) * slowFactor;
            m.x += (sdx / Math.max(sDist, 0.001)) * spd * dt;
            m.z += (sdz / Math.max(sDist, 0.001)) * spd * dt;
            movingSpeed = spd;
          } else {
            m.btState = 'siege_structure';
            if (m.attackCooldown <= 0) {
              m.attackCooldown = m.isBoss ? 1.4 : m.isNightOnly ? 1.35 : 1.7;
              m.attackAnimDuration = 0.52;
              m.attackAnimTimer = 0.52;
              const siegeDmg = Math.round(
                m.attackDamage * (m.isBoss ? 1.85 : m.isNightOnly ? 1.35 : 1.05),
              );
              this.damageHousingTile(activeSiegeTarget, siegeDmg, m);
            }
          }
        } else if (isPlaying && m.aggroTimer > 0 && distToPlayer < (m.isBoss ? 24 : 20)) {
          // Priority 4: Chase & Attack Player
          const dx = this.playerX - m.x;
          const dz = this.playerZ - m.z;
          steerToward(this.playerX, this.playerZ, 8.5);

          // Trigger Boss Telegraphed AoE Slam or Wave Drop 27-Pattern Sequence when ready
          if (m.isBoss && m.bossSpecialCooldown <= 0 && (distToPlayer <= 7.2 || m.species === 'wave_drop_boss')) {
            m.btState = 'attack_player';
            if (m.species === 'wave_drop_boss') {
              const pat = WAVE_DROP_PATTERNS[this.waveDropPatternCursor % WAVE_DROP_PATTERNS.length];
              this.activeWaveDropPattern = pat;
              m.telegraphDuration = m.phase === 2 ? Math.max(0.48, pat.telegraphSec * 0.82) : pat.telegraphSec;
              m.telegraphTimer = m.telegraphDuration;
              m.telegraphRadius = 4.6;
              m.telegraphLabel = tx(
                `[패턴 ${pat.id}/27] ${tr(pat.name)}`,
                `[Pattern ${pat.id}/27] ${tr(pat.name)}`,
                `[パターン ${pat.id}/27] ${tr(pat.name)}`,
              );
              if (m.telegraphGroup && m.telegraphFill) {
                m.telegraphGroup.visible = true;
                m.telegraphGroup.scale.setScalar(m.telegraphRadius);
                m.telegraphFill.scale.setScalar(0.08);
              }
              this.sound.playWaterSplash(0.85);
            } else {
              m.telegraphDuration = m.phase === 2 ? 1.15 : 1.35;
              m.telegraphTimer = m.telegraphDuration;
              m.telegraphRadius = m.phase === 2 ? 5.2 : 4.5;
              m.telegraphLabel =
                m.species === 'elder_tusk_boss'
                  ? tx('대지 강타 시전 중!', 'Earth Slam Casting!', '大地強打 詠唱中！')
                  : m.species === 'coastal_titan_boss'
                    ? tx('해일 집게 강타 시전 중!', 'Tidal Claw Slam Casting!', '海嘯ハサミ強打 詠唱中！')
                    : m.species === 'alpha_frost_boss'
                      ? tx('혹한의 파동 시전 중!', 'Frost Nova Casting!', '極寒の波動 詠唱中！')
                      : tx('룬 지진파 시전 중!', 'Rune Quake Casting!', 'ルーン地震波 詠唱中！');
              if (m.telegraphGroup && m.telegraphFill) {
                m.telegraphGroup.visible = true;
                m.telegraphGroup.scale.setScalar(m.telegraphRadius);
                m.telegraphFill.scale.setScalar(0.08);
              }
              this.sound.playBossRoar();
              this.spawnFeedback(
                tx(`${m.telegraphLabel} (E 차단 가능)`, `${m.telegraphLabel} (E to Interrupt)`, `${m.telegraphLabel} (Eで遮断可能)`),
                '#fca5a5',
                m.x,
                m.y + 2.6,
                m.z,
              );
            }
          } else if (distToPlayer > m.radius + 1.05) {
            m.btState = 'chase_player';
            const canDashSpecies =
              m.species === 'meadow_boar' ||
              m.species === 'elder_tusk_boss' ||
              m.species === 'frost_wolf' ||
              m.species === 'ember_wolf' ||
              m.species === 'wind_slime';
            if (
              canDashSpecies &&
              m.chargeTimer <= 0 &&
              m.traitCooldown <= 0 &&
              distToPlayer > 3.2 &&
              distToPlayer < 10.5
            ) {
              const invD = 1 / Math.max(distToPlayer, 0.001);
              m.chargeDirX = dx * invD;
              m.chargeDirZ = dz * invD;
              m.chargeTimer = m.species === 'wind_slime' ? 0.44 : 0.56;
              m.traitCooldown = m.isBoss ? 4.4 : 5.4;
              const dashHex =
                m.species === 'frost_wolf'
                  ? 0x7dd3fc
                  : m.species === 'ember_wolf'
                    ? 0xf97316
                    : m.species === 'wind_slime'
                      ? 0x99f6e4
                      : 0xfbbf24;
              this.particles.spawnRing(m.x, m.y + 0.14, m.z, dashHex, 2.2);
              this.particles.spawnBurst(m.x, m.y + 0.6, m.z, dashHex, 10, 4.2);
            }
            if (m.chargeTimer > 0) {
              const dashSpd = m.moveSpeed * 1.85 * slowFactor;
              m.x += m.chargeDirX * dashSpd * dt;
              m.z += m.chargeDirZ * dashSpd * dt;
              movingSpeed = dashSpd;
            } else {
              const spd = m.moveSpeed * (m.phase === 2 ? 1.28 : 1.15) * slowFactor;
              m.x += (dx / Math.max(distToPlayer, 0.001)) * spd * dt;
              m.z += (dz / Math.max(distToPlayer, 0.001)) * spd * dt;
              movingSpeed = spd;
            }
          } else if (!playerInSafeHouse && m.attackCooldown <= 0 && this.playerHurtCooldown <= 0) {
            m.btState = 'attack_player';
            m.attackCooldown = m.isBoss ? (m.phase === 2 ? 1.25 : 1.55) : m.isNightOnly ? 1.35 : 1.65;
            m.attackAnimDuration = 0.48;
            m.attackAnimTimer = 0.48;
            this.playerHurtCooldown = 0.85;
            const hitDmg = Math.round(m.attackDamage * (m.phase === 2 ? 1.2 : 1.0));
            let traitLabel: string | undefined = m.isNightOnly ? m.label : undefined;
            if (m.species === 'water_slime') {
              this.stamina = Math.max(0, this.stamina - 10);
              this.particles.spawnRing(this.playerX, this.playerY + 0.15, this.playerZ, 0x38bdf8, 2.3);
              traitLabel = tx('냉기 물보라', 'Frost Splash', '冷気の水しぶき');
            } else if (m.species === 'fire_slime' || m.species === 'ember_wolf') {
              this.particles.spawnBurst(this.playerX, this.playerY + 0.8, this.playerZ, 0xf97316, 12, 4.6);
              traitLabel = tx('화염 작열', 'Flame Scorch', '火炎灼熱');
            } else if (m.species === 'earth_slime') {
              this.particles.spawnRing(this.playerX, this.playerY + 0.1, this.playerZ, 0xd97706, 2.6);
              traitLabel = tx('대지 진동', 'Earth Tremor', '大地振動');
            } else if (m.species === 'frost_wolf') {
              this.particles.spawnBurst(this.playerX, this.playerY + 0.8, this.playerZ, 0xbae6fd, 12, 4.2);
              traitLabel = tx('서리 송곳니', 'Frost Fang', '氷の牙');
            } else if (m.species === 'wind_slime') {
              this.particles.spawnRing(this.playerX, this.playerY + 0.2, this.playerZ, 0x99f6e4, 2.5);
              traitLabel = tx('질풍 강타', 'Gale Strike', '疾風強打');
            }
            this.sound.playMonsterAttack(m.species, m.isBoss);
            this.applyPlayerDamage(hitDmg, traitLabel);
          }
        } else {
          // Priority 5: Patrol Wander / Return Home
          m.btState = distToHome > leashDist * 0.85 ? 'return_home' : 'idle_patrol';
          const wx = m.wanderTargetX - m.x;
          const wz = m.wanderTargetZ - m.z;
          const wd = Math.hypot(wx, wz);
          if (wd < 0.7) {
            m.wanderWait -= dt;
            if (m.wanderWait <= 0) {
              const ang = Math.random() * Math.PI * 2;
              const rad = 2.5 + Math.random() * 7.5;
              m.wanderTargetX = m.homeX + Math.cos(ang) * rad;
              m.wanderTargetZ = m.homeZ + Math.sin(ang) * rad;
              m.wanderWait = 1.6 + Math.random() * 2.6;
            }
          } else {
            const spd = m.moveSpeed * (m.isNightOnly ? 0.62 : 0.48) * slowFactor;
            m.x += (wx / wd) * spd * dt;
            m.z += (wz / wd) * spd * dt;
            steerToward(m.wanderTargetX, m.wanderTargetZ, 5);
            movingSpeed = spd;
          }
        }
      }

      const movedOrKnocked =
        movingSpeed > 0.001 ||
        Math.abs(m.knockVelX) > 0.04 ||
        Math.abs(m.knockVelZ) > 0.04 ||
        Math.abs(m.x - prevMx) > 0.0001 ||
        Math.abs(m.z - prevMz) > 0.0001;

      if (movedOrKnocked) {
        // Resolve static landmarks, cottages, trees, water, walls, AND completed-house intrusion barriers!
        const mResolved = this.resolveEntityStaticCollisions(
          m.x,
          m.z,
          m.y,
          m.radius,
          true,
          prevMx,
          prevMz,
        );
        m.x = mResolved.x;
        m.z = mResolved.z;

        // Fallback Siege Hook: if blocked mid-chase by any housing wall/door, lock onto it and strike immediately
        if (isPlaying && mResolved.blockedTile && m.breakReactTimer <= 0) {
          m.siegeTargetId = mResolved.blockedTile.id;
          if (m.attackCooldown <= 0 && (m.aggroTimer > 0 || m.isAggressive)) {
            m.btState = 'siege_structure';
            m.attackCooldown = m.isBoss ? 1.45 : m.isNightOnly ? 1.35 : 1.7;
            m.attackAnimDuration = 0.52;
            m.attackAnimTimer = 0.52;
            const siegeDmg = Math.round(
              m.attackDamage * (m.isBoss ? 1.85 : m.isNightOnly ? 1.35 : 1.05),
            );
            this.damageHousingTile(mResolved.blockedTile, siegeDmg, m);
          }
        }

        // Clamp monster cleanly inside either Waterfall Cavern, Trial Tower Dungeon, OR Overworld ring
        if (m.species === 'wave_drop_boss' && this.inWaterfallCavern) {
          const wdx = m.x - WATERFALL_CAVERN_X;
          const wdz = m.z - WATERFALL_CAVERN_Z;
          const distW = Math.hypot(wdx, wdz);
          const maxW = WATERFALL_CAVERN_RADIUS - 2.1;
          if (distW > maxW) {
            const s = maxW / distW;
            m.x = WATERFALL_CAVERN_X + wdx * s;
            m.z = WATERFALL_CAVERN_Z + wdz * s;
          }
          m.y = WATERFALL_CAVERN_Y;
        } else if (m.isTrialBoss) {
          const ddx = m.x - TRIAL_DUNGEON_X;
          const ddz = m.z - TRIAL_DUNGEON_Z;
          const distD = Math.hypot(ddx, ddz);
          const maxD = TRIAL_DUNGEON_RADIUS - 1.9;
          if (distD > maxD) {
            const s = maxD / distD;
            m.x = TRIAL_DUNGEON_X + ddx * s;
            m.z = TRIAL_DUNGEON_Z + ddz * s;
          }
          m.y = TRIAL_DUNGEON_Y;
        } else {
          const rOrigin = Math.hypot(m.x, m.z);
          if (rOrigin > maxPlayableR) {
            const s = maxPlayableR / rOrigin;
            m.x *= s;
            m.z *= s;
          }
          const campDist = Math.hypot(m.x, m.z - 0.5);
          if (campDist < 6.8 && campDist > 0.01) {
            m.x = (m.x / campDist) * 6.8;
            m.z = 0.5 + ((m.z - 0.5) / campDist) * 6.8;
          }
          m.y = getTerrainHeight(m.x, m.z);
        }

        m.group.position.set(m.x, m.y, m.z);
      }
      m.group.rotation.y = m.yaw;

      // Skip skeletal mesh & orbital animation when culled out of camera view (simulation remains active)
      if (!m.group.visible) continue;

      // ================================================================
      // SPECIES ARTICULATED LOCOMOTION, SIEGE STRIKE & BREAK-REACTION ANIMATIONS
      // ================================================================
      const isMoving = movingSpeed > 0.2;
      const isSlimeLike =
        m.species === 'forest_slime' ||
        m.species === 'water_slime' ||
        m.species === 'fire_slime' ||
        m.species === 'wind_slime' ||
        m.species === 'earth_slime';
      const isWolfLike =
        m.species === 'frost_wolf' ||
        m.species === 'ember_wolf' ||
        m.species === 'gale_wolf' ||
        m.species === 'alpha_frost_boss' ||
        m.species === 'white_tiger_boss';
      const isBoarLike = m.species === 'meadow_boar' || m.species === 'elder_tusk_boss';
      const isUndead = m.species === 'night_skeleton' || m.species === 'night_wraith';
      const isFireBat = m.species === 'fire_bat';
      const isRockMole = m.species === 'rock_mole';
      const isCoralCrab = m.species === 'coral_crab';
      const isFlyingSpirit =
        m.species === 'azure_dragon_boss' ||
        m.species === 'vermilion_phoenix_boss' ||
        m.species === 'water_spirit' ||
        m.species === 'wind_spirit' ||
        m.species === 'fire_spirit' ||
        m.species === 'earth_spirit';
      m.hopPhase +=
        dt *
        (isMoving
          ? isWolfLike
            ? 8.2
            : m.species === 'rune_golem_boss' || m.species === 'black_tortoise_boss'
              ? 4.6
              : isUndead || isFlyingSpirit
                ? 7.2
                : 6.8
          : 2.3);

      // Normalized strike & break-reaction envelopes (0..1)
      const atkNorm =
        m.attackAnimTimer > 0 && m.attackAnimDuration > 0
          ? 1 - m.attackAnimTimer / m.attackAnimDuration
          : 0;
      const atkLunge = atkNorm > 0 ? Math.sin(atkNorm * Math.PI) : 0;
      const reactNorm = m.breakReactTimer > 0 ? 1 - Math.min(1, m.breakReactTimer / 1.55) : 0;
      const isReacting = m.breakReactTimer > 0;

      // Reset transient body offsets smoothly before species overrides
      m.bodyGroup.position.x = 0;
      m.bodyGroup.position.z = atkLunge * 0.36;
      m.bodyGroup.rotation.x = m.chargeTimer > 0 ? 0.24 : 0;
      m.bodyGroup.rotation.z = 0;

      if (isSlimeLike) {
        if (isReacting) {
          // Slime break reaction: high jubilant bounce + spin!
          const hop = Math.abs(Math.sin(reactNorm * Math.PI * 3));
          const stretch = 1 + hop * 0.42;
          const squash = 1 / Math.sqrt(stretch);
          m.bodyGroup.scale.set(squash, stretch, squash);
          m.bodyGroup.position.y = hop * 0.68;
          m.bodyGroup.rotation.y = reactNorm * Math.PI * 4;
        } else {
          m.bodyGroup.rotation.y = 0;
          const bounce = Math.abs(Math.sin(m.hopPhase));
          const stretch = 1 + bounce * (isMoving ? 0.24 : 0.08) + atkLunge * 0.28;
          const squash = 1 / Math.sqrt(stretch);
          m.bodyGroup.scale.set(squash, stretch, squash);
          m.bodyGroup.position.y = (isMoving ? bounce * 0.26 : 0) + atkLunge * 0.22;
        }
        if (m.tail) {
          const spinRate = m.species === 'wind_slime' ? 5.2 : 1.9;
          m.tail.rotation.y += dt * (isReacting ? 7.5 : spinRate);
          m.tail.rotation.x = Math.sin(this.elapsedTime * 2.1 + m.homeX) * 0.28;
        }
        if (m.headPivot) {
          m.headPivot.rotation.z = Math.sin(m.hopPhase * 1.1) * (isMoving ? 0.18 : 0.07);
          m.headPivot.rotation.x = Math.cos(m.hopPhase * 0.9) * (isMoving ? 0.14 : 0.05);
        }
      } else if (isFlyingSpirit) {
        // Hovering Eastern Azure Dragon & Southern Vermilion Phoenix Guardian Spirits
        const isPhoenix = m.species === 'vermilion_phoenix_boss';
        const hover = Math.sin(this.elapsedTime * (isPhoenix ? 3.4 : 2.6) + m.homeX) * 0.28;
        m.bodyGroup.position.y = hover + (isReacting ? Math.sin(reactNorm * Math.PI) * 0.55 : 0);
        m.bodyGroup.rotation.x = atkLunge * 0.26 - (isReacting ? Math.sin(reactNorm * Math.PI) * 0.25 : 0);

        if (isPhoenix && m.legs.length >= 2) {
          // Majestic sweeping wingbeat!
          const flap = Math.sin(this.elapsedTime * (isMoving || atkNorm > 0 ? 7.2 : 4.2)) * 0.56;
          m.legs[0].rotation.z = flap;
          m.legs[1].rotation.z = -flap;
        } else if (!isPhoenix && m.legs.length >= 4) {
          // Dragon claw gesture
          const clawWave = Math.sin(this.elapsedTime * 3.4) * 0.24;
          m.legs[0].rotation.x = clawWave - atkLunge * 0.85;
          m.legs[1].rotation.x = -clawWave - atkLunge * 0.85;
        }
        if (m.tail) {
          if (isPhoenix) {
            // Spinning Solar Sunburst Halo behind Phoenix
            m.tail.rotation.z += dt * 1.65;
          } else {
            // Orbiting Sacred Dragon Pearl (여의주)
            m.tail.rotation.y += dt * 2.2;
          }
        }
        if (m.tailSegments && m.tailSegments.length > 0) {
          for (let ti = 0; ti < m.tailSegments.length; ti++) {
            if (isPhoenix) {
              m.tailSegments[ti].rotation.x = Math.sin(this.elapsedTime * 4.5 - ti * 0.6) * 0.22;
            } else {
              m.tailSegments[ti].rotation.y = Math.sin(this.elapsedTime * 3.6 - ti * 0.72) * 0.28;
              m.tailSegments[ti].rotation.x = Math.cos(this.elapsedTime * 2.8 - ti * 0.55) * 0.1;
            }
          }
        }
        if (m.headPivot) {
          m.headPivot.rotation.y = Math.sin(this.elapsedTime * 2.2) * 0.18;
          m.headPivot.rotation.x = atkLunge * 0.35;
        }
      } else if (isUndead) {
        // Bipedal Nocturnal Undead (Skeleton Knight & Levitating Wraith Reaper)
        const isWraith = m.species === 'night_wraith';
        const stride = isMoving ? Math.sin(m.hopPhase) * 0.58 : 0;

        if (isReacting) {
          // Dramatic Undead Structure-Break Reaction: raise weapon skyward, levitate/rear back & spectral roar!
          const wave = Math.sin(reactNorm * Math.PI);
          m.bodyGroup.position.y = (isWraith ? 0.42 : 0.08) + wave * 0.34;
          m.bodyGroup.rotation.x = -0.26 * wave;
          if (m.legs.length >= 2) {
            m.legs[0].rotation.x = -2.1 * wave + Math.sin(this.elapsedTime * 16) * 0.18;
            m.legs[1].rotation.x = -2.35 * wave - Math.sin(this.elapsedTime * 16) * 0.18;
          }
          if (m.headPivot) {
            m.headPivot.rotation.x = -0.45 * wave;
            m.headPivot.rotation.y = Math.sin(this.elapsedTime * 14) * 0.25;
          }
        } else if (atkNorm > 0) {
          // Overhead weapon slash / scythe cleave animation!
          const swingCurve = atkNorm < 0.35 ? -(atkNorm / 0.35) * 1.95 : -1.95 + ((atkNorm - 0.35) / 0.65) * 3.1;
          m.bodyGroup.position.y = isWraith ? 0.22 + Math.sin(this.elapsedTime * 3.6) * 0.12 : 0.04;
          m.bodyGroup.rotation.x = atkLunge * 0.24;
          if (m.legs.length >= 2) {
            m.legs[1].rotation.x = swingCurve; // Right weapon arm cleaves down!
            m.legs[0].rotation.x = -0.5 * atkLunge; // Left shield/guard arm braces
          }
        } else {
          m.bodyGroup.position.y = isWraith
            ? 0.22 + Math.sin(this.elapsedTime * 3.2 + m.homeX) * 0.14
            : isMoving
              ? Math.abs(Math.sin(m.hopPhase)) * 0.075
              : Math.sin(m.hopPhase) * 0.02;
          if (isWraith) {
            m.bodyGroup.position.x = Math.sin(this.elapsedTime * 2.2 + m.homeX) * 0.16;
          }
          if (m.legs.length >= 4) {
            if (isWraith) {
              m.legs[0].rotation.x = -0.28 + Math.sin(this.elapsedTime * 2.8) * 0.14;
              m.legs[1].rotation.x = -0.45 + Math.cos(this.elapsedTime * 2.8) * 0.18;
              // Orbit spectral soul wisps
              m.legs[2].position.y = 0.95 + Math.sin(this.elapsedTime * 4.2) * 0.18;
              m.legs[3].position.y = 0.95 + Math.cos(this.elapsedTime * 4.2) * 0.18;
            } else {
              // Skeleton arms & legs walk cycle
              m.legs[0].rotation.x = -stride * 0.55 - 0.2;
              m.legs[1].rotation.x = stride * 0.55 - 0.35;
              m.legs[2].rotation.x = stride;
              m.legs[3].rotation.x = -stride;
            }
          }
          if (m.headPivot) {
            m.headPivot.rotation.x = THREE.MathUtils.damp(
              m.headPivot.rotation.x,
              m.aggroTimer > 0 ? 0.12 : 0.02,
              8,
              dt,
            );
            m.headPivot.rotation.y = Math.sin(m.hopPhase * 0.5) * 0.16;
          }
        }

        if (m.tailSegments && m.tailSegments.length > 0) {
          for (let ti = 0; ti < m.tailSegments.length; ti++) {
            m.tailSegments[ti].rotation.x =
              0.16 + Math.sin(this.elapsedTime * 4.5 - ti * 0.7) * (0.14 + ti * 0.05);
          }
        } else if (m.tail) {
          m.tail.rotation.x = 0.16 + Math.sin(this.elapsedTime * 3.8) * 0.12;
        }
      } else if (isFireBat) {
        const hover = 0.24 + Math.sin(this.elapsedTime * 4.4 + m.homeX) * 0.16;
        m.bodyGroup.position.y = hover + (isReacting ? Math.sin(reactNorm * Math.PI) * 0.4 : 0);
        m.bodyGroup.rotation.x = atkLunge * 0.34 + (isMoving ? 0.16 : 0);
        const flap = Math.sin(this.elapsedTime * (isMoving || atkNorm > 0 ? 13.5 : 8.5) + m.homeX) * 0.58;
        if (m.leftWing) m.leftWing.rotation.z = flap;
        if (m.rightWing) m.rightWing.rotation.z = -flap;
        if (m.tail) {
          m.tail.rotation.x = -0.95 + Math.sin(this.elapsedTime * 11) * 0.2;
        }
        if (m.headPivot) {
          m.headPivot.rotation.y = Math.sin(this.elapsedTime * 3.1 + m.homeZ) * 0.14;
          m.headPivot.rotation.x = atkLunge * 0.32;
        }
      } else if (isCoralCrab) {
        m.bodyGroup.position.y = isMoving ? Math.abs(Math.sin(m.hopPhase * 1.4)) * 0.05 : 0;
        const pinch = Math.sin(this.elapsedTime * (atkNorm > 0 ? 12 : m.aggroTimer > 0 ? 6.5 : 3.2) + m.homeX);
        if (m.leftClaw) {
          m.leftClaw.rotation.x = -0.14 + pinch * 0.18 - atkLunge * 0.75;
          m.leftClaw.rotation.z = Math.max(0, pinch) * 0.12;
        }
        if (m.rightClaw) {
          m.rightClaw.rotation.x = -0.14 - pinch * 0.18 - atkLunge * 0.75;
          m.rightClaw.rotation.z = -Math.max(0, -pinch) * 0.12;
        }
        if (m.legs.length >= 6) {
          for (let li = 0; li < 6; li++) {
            const sideSign = li < 3 ? -1 : 1;
            const trip = (li % 2 === 0 ? 1 : -1) * sideSign * (isMoving ? Math.sin(m.hopPhase * 1.6) * 0.28 : 0);
            m.legs[li].rotation.y = trip;
            m.legs[li].rotation.z = Math.abs(trip) * 0.45 * sideSign;
          }
        }
        if (m.headPivot) {
          m.headPivot.rotation.y = Math.sin(this.elapsedTime * 2.4 + m.homeX) * 0.14;
        }
      } else if (isRockMole) {
        m.bodyGroup.position.y = isMoving ? Math.abs(Math.sin(m.hopPhase * 1.6)) * 0.05 : 0;
        m.bodyGroup.rotation.x = atkLunge * 0.22;
        if (m.drillNose) {
          m.drillNose.rotation.y += dt * (m.aggroTimer > 0 ? 18 : 8);
        }
        if (m.legs.length >= 2) {
          const dig = isMoving || atkNorm > 0 ? Math.sin(m.hopPhase * 1.8) * 0.55 : 0;
          m.legs[0].rotation.x = dig - atkLunge * 0.8;
          m.legs[1].rotation.x = -dig - atkLunge * 0.8;
        }
        if (m.headPivot) {
          m.headPivot.rotation.x = atkLunge * 0.35 + (m.aggroTimer > 0 ? 0.12 : 0);
          m.headPivot.rotation.y = Math.sin(m.hopPhase * 0.8) * 0.12;
        }
      } else {
        // Quadrupeds & Heavy Golem Boss
        const isCasting = m.telegraphTimer > 0;
        const stride = isMoving ? Math.sin(m.hopPhase) * (isWolfLike ? 0.62 : 0.5) : 0;
        const cosStride = isMoving ? Math.cos(m.hopPhase) : 0;

        if (isReacting) {
          // Quadruped / Boss Structure-Break Reaction: rear up on hind legs, stomp & roar/howl skyward!
          const wave = Math.sin(reactNorm * Math.PI);
          m.bodyGroup.rotation.x = -0.34 * wave;
          m.bodyGroup.position.y = wave * 0.26 + Math.abs(Math.sin(reactNorm * Math.PI * 3)) * 0.08;
          if (m.legs.length >= 4) {
            m.legs[0].rotation.x = -1.35 * wave + Math.sin(this.elapsedTime * 15) * 0.22;
            m.legs[1].rotation.x = -1.35 * wave - Math.sin(this.elapsedTime * 15) * 0.22;
            m.legs[2].rotation.x = 0.25 * wave;
            m.legs[3].rotation.x = 0.25 * wave;
          }
          if (m.headPivot) {
            m.headPivot.rotation.x = m.breakReactKind === 'howl' ? -0.68 * wave : -0.42 * wave;
            m.headPivot.rotation.y = Math.sin(this.elapsedTime * 14) * 0.24;
          }
        } else {
          if (m.legs.length >= 4) {
            if (isCasting && m.species === 'rune_golem_boss') {
              const windup = 1 - m.telegraphTimer / Math.max(m.telegraphDuration, 0.1);
              m.legs[0].rotation.x = -2.2 * windup;
              m.legs[1].rotation.x = -2.2 * windup;
              m.legs[2].rotation.x = 0;
              m.legs[3].rotation.x = 0;
            } else if (atkNorm > 0) {
              // Siege/melee lunge strike!
              m.bodyGroup.rotation.x = atkLunge * 0.22;
              m.legs[0].rotation.x = -1.1 * atkLunge;
              m.legs[1].rotation.x = -1.1 * atkLunge;
              m.legs[2].rotation.x = 0.35 * atkLunge;
              m.legs[3].rotation.x = 0.35 * atkLunge;
            } else {
              m.legs[0].rotation.x = stride;
              m.legs[1].rotation.x = -stride;
              m.legs[2].rotation.x = -stride;
              m.legs[3].rotation.x = stride;
            }
          }
          if (m.lowerLegs && m.lowerLegs.length >= 4) {
            const bendAmp = isWolfLike ? 0.45 : 0.32;
            m.lowerLegs[0].rotation.x = Math.max(0, -cosStride) * bendAmp;
            m.lowerLegs[1].rotation.x = Math.max(0, cosStride) * bendAmp;
            m.lowerLegs[2].rotation.x = Math.max(0, cosStride) * bendAmp;
            m.lowerLegs[3].rotation.x = Math.max(0, -cosStride) * bendAmp;
          }
          m.bodyGroup.position.y = isCasting
            ? Math.sin(this.elapsedTime * 18) * 0.04
            : isMoving
              ? Math.abs(Math.sin(m.hopPhase)) * (isWolfLike ? 0.085 : 0.06)
              : Math.sin(m.hopPhase) * 0.014;

          if (m.headPivot) {
            if (atkNorm > 0) {
              // Headbutt / bite snap forward during siege/melee strike
              m.headPivot.rotation.x = 0.38 * atkLunge;
            } else if (isBoarLike) {
              const chargePitch = m.aggroTimer > 0 ? 0.24 : Math.sin(m.hopPhase * 0.7) * 0.08;
              m.headPivot.rotation.x = THREE.MathUtils.damp(m.headPivot.rotation.x, chargePitch, 8, dt);
              m.headPivot.rotation.y = Math.sin(m.hopPhase * 0.45) * (isMoving ? 0.08 : 0.16);
            } else {
              const stalkPitch = m.aggroTimer > 0 ? 0.2 : -0.04 + Math.sin(m.hopPhase * 0.6) * 0.05;
              m.headPivot.rotation.x = THREE.MathUtils.damp(m.headPivot.rotation.x, stalkPitch, 9, dt);
              m.headPivot.rotation.y = Math.sin(m.hopPhase * 0.55) * (isMoving ? 0.07 : 0.2);
            }
          }
        }

        if (m.tailSegments && m.tailSegments.length > 0) {
          for (let ti = 0; ti < m.tailSegments.length; ti++) {
            m.tailSegments[ti].rotation.y =
              Math.sin(m.hopPhase * 1.25 - ti * 0.6) * (0.18 + ti * 0.06);
          }
        } else if (m.tail) {
          m.tail.rotation.y = Math.sin(m.hopPhase * 1.5) * 0.36;
        }
      }

      // Spin elemental shards / orbiting soul wisps / dorsal energy crests
      if (m.orbitalGroup) {
        const orbitSpd = m.chargeTimer > 0 ? 7.2 : m.aggroTimer > 0 ? 3.8 : 1.7;
        m.orbitalGroup.rotation.y += dt * orbitSpd;
        m.orbitalGroup.position.y = Math.sin(this.elapsedTime * 2.8 + m.homeX) * 0.055;
      }
    }
  }

  private emitHudSnapshot(): void {
    const tierCfg = WORLD_TIERS[this.worldTier - 1];
    const nearest = this.phase === 'playing' ? this.findNearestInteractable() : null;
    let nearbyHint: InteractableHint | null = null;

    if (nearest?.type === 'soul_wisp') {
      const w = nearest.wisp;
      nearbyHint = {
        id: w.id,
        kind: 'soul_wisp',
        label: tx(`${tr(w.label)} 망령`, `${tr(w.label)} Wraith`, `${tr(w.label)} の亡霊`),
        actionLabel: tx('망령 포획 (F)', 'Capture Wraith (F)', '亡霊捕獲 (F)'),
        hp: 1,
        maxHp: 1,
        isDepleted: false,
        regrowProgress: 1,
        detailText: tx(
          'F 키로 포획하면 스킬 인벤토리·슬롯에 장착됩니다',
          'Press F to capture and equip into Skill Inventory / Slot',
          'Fキーで捕獲するとスキルインベントリ・スロットに装備されます',
        ),
      };
    } else if (nearest?.type === 'monster') {
      const m = nearest.monster;
      const tameTarget = this.getTameMountTypeForSpecies(m.species);
      const isAlreadyUnlocked = tameTarget ? this.getUnlockedMounts().includes(tameTarget) : false;
      const canTame = Boolean(tameTarget && !isAlreadyUnlocked && (this.inventory.meat >= 1 || this.inventory.apple >= 1 || this.inventory.berry >= 1 || this.inventory.carrot >= 1));

      const canCaptureLive =
        this.playerClass === 'summoner' &&
        m.hp <= m.maxHp * 0.5 &&
        !m.isTrialBoss &&
        m.species !== 'wave_drop_boss';
      const dropHint =
        m.species === 'meadow_boar'
          ? tx('드롭: 가죽 · 송곳니', 'Drops: Leather · Fangs', 'ドロップ：革・牙')
          : m.species === 'forest_slime'
            ? tx('드롭: 가죽 · 마력 정수', 'Drops: Leather · Essence', 'ドロップ：革・精髄')
            : tx('드롭: 가죽 · 송곳니 · 마력 정수', 'Drops: Leather · Fangs · Essence', 'ドロップ：革・牙・精髄');
      nearbyHint = {
        id: m.id,
        kind: 'monster',
        label: tr(m.label),
        actionLabel: canTame
          ? tx(`탈것 길들이기 (F 먹이 주기)`, `Tame Mount (F Feed)`, `騎乗手懐け (F 餌やり)`)
          : canCaptureLive
            ? tx('망령 포획 (F) · 좌클릭 공격', 'Capture (F) · Left-Click Attack', '亡霊捕獲 (F) · 左クリック攻撃')
            : tx('공격하기', 'Attack', '攻撃する'),
        hp: m.hp,
        maxHp: m.maxHp,
        isDepleted: false,
        regrowProgress: 1,
        detailText: canTame
          ? tx(
              `먹이(고기/사과/당근/베리)를 주어 신규 탈것으로 길들입니다! (성공 확률 65%)`,
              `Feed food to tame as a mount! (65% chance)`,
              `餌をあげて騎乗として手懐けます！（成功率65%）`,
            )
          : canCaptureLive
            ? tx('HP 50% 이하! F 키로 즉시 망령 포획 가능', 'HP ≤ 50%! Press F to capture wraith now', 'HP 50%以下！Fキーで即座に亡霊捕獲可能')
            : dropHint,
      };
    } else if (nearest?.type === 'resource') {
      const n = nearest.node;
      nearbyHint = {
        id: n.id,
        kind: n.kind,
        label:
          n.isSapling && n.isDepleted
            ? tx(`${tr(n.label)} 묘목`, `${tr(n.label)} Sapling`, `${tr(n.label)}の苗木`)
            : tr(n.label),
        actionLabel: n.isDepleted
          ? n.isSapling
            ? tx('성장 중...', 'Growing...', '成長中...')
            : tx('재생 대기 중', 'Respawning...', '再生待機中')
          : tr(n.actionLabel),
        hp: n.hp,
        maxHp: n.maxHp,
        isDepleted: n.isDepleted,
        regrowProgress: n.isDepleted ? 1 - n.regrowTimer / Math.max(n.regrowDuration, 1) : 1,
      };
    } else if (nearest?.type === 'landmark') {
      const lm = nearest.landmark;
      let detailText: string | undefined;
      let canAfford = true;
      if (lm.kind === 'frontier_stone') {
        if (this.worldTier >= WORLD_TIERS.length) {
          detailText = tx('최대 단계까지 확장 완료', 'Expanded to max tier', '最大段階まで拡張完了');
        } else {
          const next = WORLD_TIERS[this.worldTier];
          const c = next.unlockCost;
          canAfford =
            this.inventory.wood >= c.wood &&
            this.inventory.stone >= c.stone &&
            this.inventory.iron >= c.iron &&
            this.inventory.crystal >= c.crystal;
          const parts = [];
          if (c.wood > 0) parts.push(`${tr('원목')} ${c.wood}`);
          if (c.stone > 0) parts.push(`${tr('석재')} ${c.stone}`);
          if (c.iron > 0) parts.push(`${tr('철광석')} ${c.iron}`);
          if (c.crystal > 0) parts.push(`${tr('마력 수정')} ${c.crystal}`);
          detailText = tx(
            `${tr(next.name)} 개방 (${parts.join(' · ')})`,
            `Unlock ${tr(next.name)} (${parts.join(' · ')})`,
            `${tr(next.name)} 開放 (${parts.join(' · ')})`,
          );
        }
      } else if (lm.kind === 'trial_tower') {
        detailText = tx(
          `최고 ${this.trialTowerHighestCleared}/${TRIAL_TOWER_FLOORS.length}층 클리어 · 전용 3D 던전 보스 도전`,
          `Best F${this.trialTowerHighestCleared}/${TRIAL_TOWER_FLOORS.length} · 3D Dungeon Boss Challenge`,
          `最高 ${this.trialTowerHighestCleared}/${TRIAL_TOWER_FLOORS.length}階クリア · 専用3Dダンジョンボス挑戦`,
        );
      }
      nearbyHint = {
        id: lm.id,
        kind: lm.kind,
        label: tr(lm.label),
        actionLabel:
          lm.kind === 'workbench'
            ? tx('모닥불 안내 보기', 'View Campfire Guide', '焚き火案内を見る')
            : tr(lm.actionLabel),
        hp: 1,
        maxHp: 1,
        isDepleted: false,
        regrowProgress: 1,
        canAfford,
        detailText:
          lm.kind === 'workbench'
            ? tx(
                '제작은 하우징(H → 5.가구)에서 [제작대](원목 2·석재 3)를 설치한 뒤 앞에서만 가능합니다',
                'Crafting requires placing a [Crafting Bench] (2 Wood · 3 Stone) via Housing (H → 5. Furniture)',
                '製作はハウジング(H→5.家具)で[製作台](原木2·石材3)を設置した前でのみ可能です',
              )
            : detailText,
      };
    } else if (nearest?.type === 'housing' && this.housingMode === 'off') {
      const h = nearest.house;
      const isDamaged = h.durability < h.maxDurability;
      if (isInteractiveDoorKind(h.kind)) {
        nearbyHint = {
          id: h.id,
          kind: 'housing',
          label: tr(h.label),
          actionLabel: h.isDoorOpen ? tx('문 닫기', 'Close Door', '扉を閉める') : tx('문 열기', 'Open Door', '扉を開ける'),
          hp: h.durability,
          maxHp: h.maxDurability,
          isDepleted: false,
          regrowProgress: 1,
          detailText: isDamaged
            ? tx(
                `내구도 ${h.durability}/${h.maxDurability} · 클릭/F 여닫기 · H 편집·수리`,
                `Durability ${h.durability}/${h.maxDurability} · Click/F Toggle · H Edit/Repair`,
                `耐久 ${h.durability}/${h.maxDurability} · クリック/F 開閉 · H 編集/修理`,
              )
            : tx(
                `내구도 ${h.durability}/${h.maxDurability} · 클릭 또는 F 키로 여닫기`,
                `Durability ${h.durability}/${h.maxDurability} · Click or Press F to Toggle`,
                `耐久 ${h.durability}/${h.maxDurability} · クリックまたはFで開閉`,
              ),
        };
      } else if (h.kind === 'workbench') {
        nearbyHint = {
          id: h.id,
          kind: 'housing',
          label: tr(h.label),
          actionLabel: tx('제작대 열기', 'Open Crafting Bench', '製作台を開く'),
          hp: h.durability,
          maxHp: h.maxDurability,
          isDepleted: false,
          regrowProgress: 1,
          detailText: tx(
            'F 키: 무기·도구·방어구 제작 · 좌클릭 3회: 인벤토리로 회수',
            'Press F: Craft Gear · Left-Click 3x: Pack into Bag',
            'Fキー：装備製作 · 左クリック3回：バッグに回収',
          ),
        };
      } else if (h.kind === 'cooking_counter') {
        nearbyHint = {
          id: h.id,
          kind: 'housing',
          label: tr(h.label),
          actionLabel: tx('요리 조리대 열기', 'Open Cooking Counter', '調理台を開く'),
          hp: h.durability,
          maxHp: h.maxDurability,
          isDepleted: false,
          regrowProgress: 1,
          detailText: tx(
            'F 키: 음식 조리/요리 · 좌클릭 3회: 인벤토리로 회수',
            'Press F: Cook Food · Left-Click 3x: Pack into Bag',
            'Fキー：料理 · 左クリック3回：バッグに回収',
          ),
        };
      } else if (h.kind === 'farm_plot') {
        const seedSpec = h.farmSeed ? SEED_CATALOG.find((s) => s.id === h.farmSeed) : null;
        const cropFoodSpec = seedSpec ? FOOD_CATALOG.find((f) => f.id === seedSpec.harvestFoodId) : null;
        const cropLabel = cropFoodSpec ? tr(cropFoodSpec.shortLabel) : tx('작물', 'Crop', '作物');
        const pct = Math.round((h.farmProgress ?? 0) * 100);
        const ready = Boolean(h.farmSeed && (h.farmProgress ?? 0) >= 1);
        const farmAction = !h.farmSeed
          ? tx('씨앗 심기', 'Plant Seed', '種を植える')
          : ready
            ? tx('작물 수확하기', 'Harvest Crop', '作物を収穫')
            : !h.farmWatered
              ? tx('물 주기 (2.1배 성장)', 'Water (2.1x Growth)', '水やり (2.1倍成長)')
              : tx(`${cropLabel} 성장 중 (${pct}%)`, `${cropLabel} Growing (${pct}%)`, `${cropLabel} 成長中 (${pct}%)`);
        const farmDetail = !h.farmSeed
          ? tx(
              `보유 씨앗: 당근 ${this.inventory.carrot_seed ?? 0} · 베리 ${this.inventory.berry_seed ?? 0} · 황금밀 ${this.inventory.wheat_seed ?? 0}`,
              `Seeds: Carrot ${this.inventory.carrot_seed ?? 0} · Berry ${this.inventory.berry_seed ?? 0} · Wheat ${this.inventory.wheat_seed ?? 0}`,
              `所持種：ニンジン ${this.inventory.carrot_seed ?? 0} · ベリー ${this.inventory.berry_seed ?? 0} · 小麦 ${this.inventory.wheat_seed ?? 0}`,
            )
          : ready
            ? tx(`${cropLabel} 수확 가능 · F 키로 수확하세요`, `${cropLabel} ready · Press F to harvest`, `${cropLabel} 収穫可能 · Fキーで収穫`)
            : tx(
                `성장률 ${pct}%${h.farmWatered ? ' · 수분 공급됨 (2.1배)' : ' · F 키로 물 주기'}`,
                `Growth ${pct}%${h.farmWatered ? ' · Watered (2.1x)' : ' · Press F to Water'}`,
                `成長率 ${pct}%${h.farmWatered ? ' · 給水済み (2.1倍)' : ' · Fキーで水やり'}`,
              );
        nearbyHint = {
          id: h.id,
          kind: 'housing',
          label: tr(h.label),
          actionLabel: farmAction,
          hp: h.farmSeed ? pct : 0,
          maxHp: 100,
          isDepleted: false,
          regrowProgress: h.farmSeed ? (h.farmProgress ?? 0) : 0,
          detailText: farmDetail,
        };
      } else if (isDamaged) {
        nearbyHint = {
          id: h.id,
          kind: 'housing',
          label: tx(`${tr(h.label)} (파손됨)`, `${tr(h.label)} (Damaged)`, `${tr(h.label)} (破損)`),
          actionLabel: tx('즉시 수리하기', 'Repair Now', '今すぐ修理'),
          hp: h.durability,
          maxHp: h.maxDurability,
          isDepleted: false,
          regrowProgress: 1,
          detailText: tx(
            `내구도 ${h.durability}/${h.maxDurability} · F 키로 수리 또는 H 키로 편집`,
            `Durability ${h.durability}/${h.maxDurability} · F to Repair or H to Edit`,
            `耐久 ${h.durability}/${h.maxDurability} · Fで修理 または Hで編集`,
          ),
        };
      } else {
        nearbyHint = {
          id: h.id,
          kind: 'housing',
          label: tr(h.label),
          actionLabel: tx('타일 편집하기', 'Edit Tile', 'タイル編集'),
          hp: h.durability,
          maxHp: h.maxDurability,
          isDepleted: false,
          regrowProgress: 1,
          detailText: tx(
            `내구도 ${h.durability}/${h.maxDurability} · 색상·자재·형태·이동·철거`,
            `Durability ${h.durability}/${h.maxDurability} · Color·Mat·Form·Move·Remove`,
            `耐久 ${h.durability}/${h.maxDurability} · 色·素材·形状·移動·撤去`,
          ),
        };
      }
    } else if (nearest?.type === 'world_door') {
      const wd = nearest.door;
      nearbyHint = {
        id: wd.id,
        kind: 'world_door',
        label: tr(wd.label),
        actionLabel: wd.isOpen ? tx('문 닫기', 'Close Door', '扉を閉める') : tx('문 열기', 'Open Door', '扉を開ける'),
        hp: 1,
        maxHp: 1,
        isDepleted: false,
        regrowProgress: 1,
        detailText: tx(
          '클릭 또는 F 키로 문을 여닫고 안으로 들어갈 수 있습니다',
          'Click or press F to open/close the door and enter',
          'クリックまたはFキーで扉を開閉して中に入れます',
        ),
      };
    } else if (nearest?.type === 'cavern_exit') {
      const cavernName = this.inVolcanoCavern
        ? tx('화산 지대', 'Volcanic Highlands', '火山地帯')
        : tx('폭포 밖 호숫가', 'Lakeside Outside', '滝の外の湖畔');
      nearbyHint = {
        id: 'cavern_exit',
        kind: 'cavern_exit',
        label: tx('동굴 귀환 수정문', 'Cavern Return Crystal Gate', '洞窟帰還の結晶門'),
        actionLabel: tx(`${cavernName}로 귀환`, `Return to ${cavernName}`, `${cavernName}へ帰還`),
        hp: 1,
        maxHp: 1,
        isDepleted: false,
        regrowProgress: 1,
        detailText: tx(
          `F 키를 누르면 ${cavernName}로 즉시 귀환합니다`,
          `Press F to return immediately to ${cavernName}`,
          `Fキーで即座に ${cavernName} へ帰還します`,
        ),
      };
    }

    const nowMs = performance.now();
    if (nowMs - this.staticMinimapCacheTimer > 650 || this.cachedStaticMinimap.length === 0) {
      this.staticMinimapCacheTimer = nowMs;
      const staticList: MinimapEntity[] = [];
      for (const p of this.claimedPlots) {
        staticList.push({
          id: p.id,
          x: p.x,
          z: p.z,
          kind: 'plot',
          active: true,
          radius: p.radius,
        });
      }
      for (const op of this.otherPlayerPlots) {
        staticList.push({
          id: op.id,
          x: op.x,
          z: op.z,
          kind: 'other_housing',
          active: true,
        });
      }
      for (const lm of this.landmarks) {
        staticList.push({
          id: lm.id,
          x: lm.x,
          z: lm.z,
          kind:
            lm.kind === 'frontier_stone'
              ? 'frontier'
              : lm.kind === 'trial_tower'
                ? 'trial_tower'
                : 'landmark',
          active: true,
        });
      }
      for (const h of this.placedHouses) {
        staticList.push({
          id: h.id,
          x: h.x,
          z: h.z,
          kind: 'housing',
          active: true,
        });
      }
      for (const r of this.resources) {
        if (r.suppressedByHousing) continue;
        if (r.isSapling && r.isDepleted) {
          staticList.push({
            id: r.id,
            x: r.x,
            z: r.z,
            kind: 'sapling',
            active: true,
            regrowProgress: THREE.MathUtils.clamp(1 - r.regrowTimer / Math.max(r.regrowDuration, 1), 0, 1),
          });
          continue;
        }
        const mk: MinimapEntity['kind'] =
          r.foodYield
            ? 'sapling'
            : r.kind === 'oak_tree' || r.kind === 'pine_tree' || r.kind === 'birch_tree'
              ? 'tree'
              : r.kind === 'iron_vein'
                ? 'iron'
                : r.kind === 'crystal_cluster'
                  ? 'crystal'
                  : 'rock';
        staticList.push({
          id: r.id,
          x: r.x,
          z: r.z,
          kind: mk,
          active: !r.isDepleted,
        });
      }
      for (let i = 0; i < this.lanterns.length; i++) {
        staticList.push({
          id: `lantern_${i}`,
          x: this.lanterns[i].x,
          z: this.lanterns[i].z,
          kind: 'lantern',
          active: true,
        });
      }
      this.cachedStaticMinimap = staticList;
    }

    const minimapEntities: MinimapEntity[] = this.cachedStaticMinimap.slice();
    let activeBoss: BossHudSnapshot | null = null;
    let nearestBossDist = Infinity;
    const nearbyMonsters: NearbyMonsterOverlay[] = [];
    for (const m of this.monsters) {
      if (!m.isDead) {
        minimapEntities.push({
          id: m.id,
          x: m.x,
          z: m.z,
          kind: m.isNightOnly ? 'undead' : m.isBoss ? 'boss' : 'monster',
          active: true,
        });
        const md = Math.hypot(m.x - this.playerX, m.z - this.playerZ);
        if (this.phase === 'playing' && this.renderer && m.group.visible && md <= 22.0) {
          _projVec.set(m.x, m.y + m.headHeight, m.z).project(this.camera);
          if (_projVec.z >= -1 && _projVec.z <= 1) {
            const screenX = (_projVec.x * 0.5 + 0.5) * 100;
            const screenY = (-_projVec.y * 0.5 + 0.5) * 100;
            if (screenX >= -6 && screenX <= 106 && screenY >= -6 && screenY <= 102) {
              nearbyMonsters.push({
                id: m.id,
                label: tr(m.label),
                element: m.element,
                weakness: m.weakness,
                hp: m.hp,
                maxHp: m.maxHp,
                isBoss: m.isBoss,
                isAggressive: m.isAggressive || m.aggroTimer > 0,
                isTrialBoss: m.isTrialBoss,
                trialFloor: m.trialFloor,
                screenX,
                screenY,
                distance: md,
              });
            }
          }
        }
        if (m.isBoss) {
          if ((md <= 25 || m.aggroTimer > 0) && md < nearestBossDist) {
            nearestBossDist = md;
            const rawPatternName =
              m.species === 'wave_drop_boss'
                ? (this.activeWaveDropPattern?.name ?? WAVE_DROP_PATTERNS[this.waveDropPatternCursor % WAVE_DROP_PATTERNS.length]?.name)
                : undefined;
            activeBoss = {
              id: m.id,
              name: tr(m.label),
              title: m.bossTitle ? tr(m.bossTitle) : tx('구역 중간 보스', 'Zone Mid-Boss', 'エリア中ボス'),
              tier: m.tier,
              element: m.element,
              weakness: m.weakness,
              hp: m.hp,
              maxHp: m.maxHp,
              enraged: m.phase === 2,
              telegraphLabel: m.telegraphLabel ? tr(m.telegraphLabel) : null,
              telegraphProgress:
                m.telegraphTimer > 0 && m.telegraphDuration > 0
                  ? THREE.MathUtils.clamp(1 - m.telegraphTimer / m.telegraphDuration, 0, 1)
                  : 0,
              distance: Math.round(md),
              patternIndex:
                m.species === 'wave_drop_boss'
                  ? (this.activeWaveDropPattern?.id ?? (this.waveDropPatternCursor % WAVE_DROP_PATTERNS.length) + 1)
                  : undefined,
              patternTotal: m.species === 'wave_drop_boss' ? WAVE_DROP_PATTERNS.length : undefined,
              patternName: rawPatternName ? tr(rawPatternName) : undefined,
            };
          }
        }
      }
    }
    nearbyMonsters.sort((a, b) => a.distance - b.distance);
    if (nearbyMonsters.length > 8) nearbyMonsters.length = 8;
    for (const rp of this.remotePlayers.values()) {
      minimapEntities.push({
        id: `rp_${rp.id}`,
        x: rp.x,
        z: rp.z,
        kind: 'remote_player',
        active: true,
        label: rp.name,
        yaw: rp.yaw,
        speed: rp.speed,
        playerClass: rp.playerClass,
      });
    }
    const epochNow = Date.now();
    this.mapPings = this.mapPings.filter((p) => p.expiresAt > epochNow);

    const regionInfo = getRegionInfoAt(this.playerX, this.playerZ);
    const claimCheck =
      this.housingMode !== 'off'
        ? this.evaluateLandPlotClaim(this.playerX, this.playerZ)
        : { valid: false, reason: null };
    let damagedPieceCount = 0;
    for (let i = 0; i < this.placedHouses.length; i++) {
      const h = this.placedHouses[i];
      if (h.durability < h.maxDurability) damagedPieceCount++;
    }
    const inCompletedHouse = this.isPointInCompletedHouse(this.playerX, this.playerZ, this.playerY);

    this.callbacks.onHudUpdate({
      phase: this.phase,
      gameMode: this.gameMode,
      worldId: this.currentWorldId,
      worldName: tr(this.currentWorldName),
      playerClass: this.playerClass,
      worldTier: this.worldTier,
      zoneName: this.inWaterfallCavern
        ? tx(
            '폭포 수련 동굴 · 웨이브 드롭의 성역',
            'Waterfall Training Cavern · Sanctuary of Wave Drop',
            '滝の修練洞窟 · ウェイブドロップの聖域',
          )
        : this.inVolcanoCavern
          ? tx(
              '비밀 화산 동굴 · 불사조의 성역',
              'Secret Volcano Cavern · Sanctuary of the Phoenix',
              '秘密の火山洞窟 · 不死鳥の聖域',
            )
          : `${tr(regionInfo.name)} · ${tr(regionInfo.cardinalLabel)}`,
      worldRadius: tierCfg.radius,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      cameraYaw: this.cameraYaw,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      hunger: Math.round(this.hunger),
      maxHunger: this.maxHunger,
      selectedFood: this.selectedFood,
      cameraMode: this.cameraMode,
      cameraLocked: this.cameraLocked,
      isFullscreen: this.isFullscreen,
      isSwimming: this.isSwimming,
      breath: Math.round(this.breath),
      maxBreath: this.maxBreath,
      isSprinting: (this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight')) && Math.hypot(this.velX, this.velZ) > 6.5,
      isGrounded: this.isGrounded,
      isFlying: this.isFlying,
      level: this.level,
      exp: this.exp,
      nextExp: this.nextExp,
      inventory: { ...this.inventory },
      upgrades: { ...this.upgrades },
      ownedWeapons: [...this.ownedWeapons],
      equippedWeapon: this.equippedWeapon,
      ownedArmors: [...this.ownedArmors],
      equippedArmor: this.equippedArmor,
      equippedJewels: [...this.equippedJewels],
      jewelBonuses: this.getJewelBonusSummary(),
      autoEquipTool: this.autoEquipTool,
      hotbarSlots: [...this.hotbarSlots],
      quests: this.buildQuestsSnapshot(),
      dailyQuests: this.buildDailyQuestsSnapshot(),
      activeEmote: this.activeEmote,
      nearbyHint,
      gatherProgress: this.activeGatherNode ? 1 - this.activeGatherNode.hp / this.activeGatherNode.maxHp : 0,
      isGathering: this.swingTimer > 0.05,
      placedLanterns: this.lanterns.length,
      plantedSaplings: this.plantedSaplings,
      harvestedTotal: this.harvestedTotal,
      monstersDefeated: this.monstersDefeated,
      bossesDefeated: this.bossesDefeated,
      activeBoss,
      warriorSkills: this.buildWarriorSkillsSnapshot(),
      allSkills: this.buildAllSkillsSnapshot(),
      equippedSkillSlots: [...this.equippedSkillSlots],
      effectiveSkillSlots: this.computeEffectiveSkillSlots(),
      advancementTier: this.advancementTier,
      capturedMonsters: [...this.capturedMonsters],
      activeSummons: this.activeSummons.map((s) => ({
        uid: s.uid,
        species: s.species,
        name: tr(s.label),
        hp: s.hp,
        maxHp: s.maxHp,
        accentHex: s.accentHex,
        skillCooldowns: [Number(s.skillCooldowns[0].toFixed(1)), Number(s.skillCooldowns[1].toFixed(1))],
        skills: MONSTER_SUMMON_SKILLS[s.species],
      })),
      inWaterfallCavern: this.inWaterfallCavern,
      inVolcanoCavern: this.inVolcanoCavern,
      waveDropIntroEvent: this.waveDropIntroEvent,
      skillMasteryPoints: this.skillMasteryPoints,
      warcryBuffRemaining: Number(this.warcryBuffRemaining.toFixed(1)),
      warcryBuffDuration: this.warcryBuffDuration,
      proficiencies: this.buildProficienciesSnapshot(),
      minimapEntities,
      mapPings: [...this.mapPings],
      bannerMessage: this.bannerMessage,
      webglError: this.webglError,
      timeOfDay: this.environment ? this.environment.timeOfDay : 9.5,
      timeClockText: this.environment ? this.environment.getTimeClockText() : '09:30',
      timePhaseLabel: this.environment ? this.environment.getTimePhaseLabel() : tx('아침', 'Morning', '朝'),
      timePaused: this.environment ? this.environment.timePaused : false,
      weather: this.environment ? this.environment.weather : 'clear',
      weatherLabel: this.environment ? this.environment.getWeatherLabel() : tx('맑음', 'Clear', '晴れ'),
      autoWeather: this.environment ? this.environment.autoWeather : true,
      rainGrowthBoost: this.environment ? this.environment.isRaining() : false,
      windStrength: this.environment ? this.environment.windStrength : 0.25,
      nightCreaturesActive: this.environment ? this.environment.isNightCreaturesActive() : false,
      bgmEnabled: this.sound.isBgmEnabled(),
      bgmThemeLabel:
        this.environment && this.environment.nightFactor >= 0.5
          ? tx('밤 테마 · 달빛 반딧불', 'Night Theme · Moonlight Fireflies', '夜のテーマ · 月明かりのホタル')
          : tx('낮 테마 · 여명의 초원', 'Day Theme · Meadow Dawn', '昼のテーマ · 黎明の草原'),
      housing: {
        mode: this.housingMode,
        activeStage: this.housingActiveStage,
        selectedBlueprint: this.selectedBlueprint,
        selectedMaterial: this.selectedMaterial,
        selectedColor: this.selectedColor,
        gridSnap: this.housingGridSnap,
        freeRotate: this.housingFreeRotate,
        heightOffset: this.housingHeightOffset,
        previewValid: this.ghostValid,
        previewReason: this.ghostInvalidReason,
        previewSnapped: this.ghostSnapped,
        previewRotationDeg:
          this.housingFreeRotate || !this.housingGridSnap || isFurnitureKind(this.selectedBlueprint)
            ? ((Math.round(this.housingFreeYawDeg) % 360) + 360) % 360
            : (this.ghostRotationStep * 90) % 360,
        previewLevel: this.ghostLevel,
        selectedHouse: (() => {
          const h = this.selectedHouseId
            ? this.placedHouses.find((item) => item.id === this.selectedHouseId)
            : null;
          return h
            ? {
                id: h.id,
                kind: h.kind,
                name: tr(h.label),
                material: h.material,
                color: h.color,
                gx: h.gx,
                gz: h.gz,
                level: h.level,
                edge: h.edge,
                rotationStep: h.rotationStep,
                rotationY: h.rotationY,
                gridSnapped: h.gridSnapped,
                heightOffset: h.heightOffset,
                baseY: h.baseY,
                x: h.x,
                z: h.z,
                isDoorOpen: isInteractiveDoorKind(h.kind) ? h.isDoorOpen : undefined,
                durability: h.durability,
                maxDurability: h.maxDurability,
                ownerId: h.ownerId,
                farmSeed: h.kind === 'farm_plot' ? (h.farmSeed ?? null) : undefined,
                farmProgress: h.kind === 'farm_plot' ? (h.farmProgress ?? 0) : undefined,
                farmWatered: h.kind === 'farm_plot' ? Boolean(h.farmWatered) : undefined,
              }
            : null;
        })(),
        placedCount: this.placedHouses.length,
        claimedPlotsCount: this.claimedPlots.length,
        inClaimedPlot: this.isInsideClaimedPlot(this.playerX, this.playerZ),
        canClaimPlotHere: claimCheck.valid,
        claimPlotReason: claimCheck.reason,
        inCompletedHouse,
        completedHouseRoomCount: this.completedHouseCells.size,
        damagedPieceCount,
        placingFromInventory: this.placingFromInventory,
      },
      multiplayer: {
        connected: this.mpConnected,
        transport: this.mpTransport,
        serverHost: this.mpServerHost,
        roomId: this.mpRoomId,
        roomGameMode: this.mpRoomGameMode,
        playerId: this.mpPlayerId,
        playerName: this.mpPlayerName || tx('모험가', 'Adventurer', '冒険者'),
        onlineCount: 1 + this.remotePlayers.size,
        remotePlayers: Array.from(this.remotePlayers.values()).map((rp) => ({
          id: rp.id,
          name: rp.name,
          x: rp.x,
          z: rp.z,
          yaw: rp.yaw,
          playerClass: rp.playerClass,
          speed: rp.speed,
          isSprinting: rp.isSprinting,
          hp: rp.hp,
          maxHp: rp.maxHp,
          level: rp.level,
        })),
      },
      trialTower: (() => {
        const activeSpec =
          this.trialTowerActiveFloor !== null
            ? TRIAL_TOWER_FLOORS.find((f) => f.floor === this.trialTowerActiveFloor) || null
            : null;
        return {
          activeFloor: this.trialTowerActiveFloor,
          highestClearedFloor: this.trialTowerHighestCleared,
          lastClearedFloor: this.trialTowerLastCleared,
          nearTower: Math.hypot(this.playerX - 24.0, this.playerZ - -72.0) <= 18.0,
          inDungeon: this.inTrialDungeon,
          activeFilterHex: activeSpec ? activeSpec.accentHex : null,
          activeBossTitle: activeSpec ? tr(activeSpec.bossTitle) : null,
        };
      })(),
      nearbyMonsters,
      lastSavedAt: this.lastSavedAt,
      hasSavedGame: !!this.saveSummary,
      saveSummary: this.saveSummary,
      playerStats: { ...this.playerStats },
      fps: this.currentFps,
      spectatingPlayerId: this.spectatingPlayerId,
      spectatingPlayerName: this.spectatingPlayerId ? this.remotePlayers.get(this.spectatingPlayerId)?.name ?? null : null,
      isMounted: this.isMounted,
      mountType: this.isMounted ? this.mountType : null,
      unlockedMounts: this.getUnlockedMounts(),
      guardianPetActive: Boolean(this.guardianPet),
      guardianPetHp: this.guardianPet?.hp ?? 0,
      guardianPetMaxHp: this.guardianPet?.maxHp ?? 120,
      guardianPetTargetName: this.guardianPet?.targetMonster ? tr(this.guardianPet.targetMonster.label) : null,
      pendingTeleportRequest:
        this.pendingTeleportRequest && this.pendingTeleportRequest.expiresAt > Date.now()
          ? {
              fromPlayerId: this.pendingTeleportRequest.fromPlayerId,
              fromPlayerName: this.pendingTeleportRequest.fromPlayerName,
            }
          : null,
    });
  }

  private updateCameraFrustum(): void {
    this.camera.updateMatrixWorld();
    this.frustumMatrix.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.frustumMatrix);
  }

  private isPointInFrustum(x: number, y: number, z: number, radius: number): boolean {
    this.cullSphere.center.set(x, y, z);
    this.cullSphere.radius = radius;
    return this.frustum.intersectsSphere(this.cullSphere);
  }

  public placeMapPing(
    kind: MapPingKind,
    x = this.playerX,
    z = this.playerZ,
    label?: string,
  ): MapPing {
    const now = Date.now();
    const ping: MapPing = {
      id: `ping_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind,
      x: Number(x.toFixed(1)),
      z: Number(z.toFixed(1)),
      senderId: this.mpPlayerId || 'local',
      senderName: this.mpPlayerName || tx('모험가', 'Adventurer', '冒険者'),
      label: label || (kind === 'danger' ? tx('위험!', 'Danger!', '危険！') : tx('관심·집결', 'Gather Here', '注目・集合')),
      createdAt: now,
      expiresAt: now + 45_000,
    };
    this.upsertIncomingPing(ping, false);
    if (this.mpConnected && this.mpClient) {
      this.mpClient.sendMapPing(ping.id, ping.kind, ping.x, ping.z, ping.label);
    }
    if (kind === 'danger') {
      this.sound.playUiError();
      this.showBanner(
        tx(
          `⚠️ 위험 핑 표시! (${Math.round(ping.x)}, ${Math.round(ping.z)})`,
          `⚠️ Danger Ping! (${Math.round(ping.x)}, ${Math.round(ping.z)})`,
          `⚠️ 危険ピン表示！ (${Math.round(ping.x)}, ${Math.round(ping.z)})`,
        ),
      );
    } else {
      this.sound.playCollectChime();
      this.showBanner(
        tx(
          `📍 관심 핑 표시! (${Math.round(ping.x)}, ${Math.round(ping.z)})`,
          `📍 Interest Ping! (${Math.round(ping.x)}, ${Math.round(ping.z)})`,
          `📍 注目ピン表示！ (${Math.round(ping.x)}, ${Math.round(ping.z)})`,
        ),
      );
    }
    this.pendingHudEmit = true;
    return ping;
  }

  private upsertIncomingPing(ping: MapPing, showNotice = false): void {
    const now = Date.now();
    this.mapPings = this.mapPings.filter((p) => p.expiresAt > now && p.id !== ping.id);
    this.mapPings.push(ping);
    if (this.mapPings.length > 24) {
      this.mapPings.shift();
    }
    this.ensurePingBeacon(ping);
    if (showNotice) {
      const icon = ping.kind === 'danger' ? '⚠️' : '📍';
      const title =
        ping.kind === 'danger' ? tx('위험 핑', 'Danger Ping', '危険ピン') : tx('관심 핑', 'Interest Ping', '注目ピン');
      this.showBanner(`${icon} [${ping.senderName}] ${title}: (${Math.round(ping.x)}, ${Math.round(ping.z)})`);
    }
    this.pendingHudEmit = true;
  }

  private syncIncomingPings(pings: MapPing[]): void {
    const now = Date.now();
    const valid = pings.filter((p) => p.expiresAt > now).slice(-24);
    const localOnly = this.mapPings.filter(
      (p) => p.expiresAt > now && p.senderId === 'local' && !valid.some((v) => v.id === p.id),
    );
    this.mapPings = [...valid, ...localOnly].slice(-24);
    for (const p of this.mapPings) {
      this.ensurePingBeacon(p);
    }
    this.pendingHudEmit = true;
  }

  private ensurePingBeacon(ping: MapPing): void {
    if (!this.pingBeaconsGroup) {
      this.pingBeaconsGroup = new THREE.Group();
      this.pingBeaconsGroup.name = 'mapPingBeacons';
      this.scene.add(this.pingBeaconsGroup);
    }
    if (this.pingBeacons.has(ping.id)) {
      const existing = this.pingBeacons.get(ping.id)!;
      existing.expiresAt = ping.expiresAt;
      return;
    }
    const colorHex = ping.kind === 'danger' ? 0xf43f5e : 0x38bdf8;
    const g = new THREE.Group();
    const gy = getTerrainHeight(ping.x, ping.z);
    g.position.set(ping.x, gy + 0.08, ping.z);

    const ringGeo = new THREE.RingGeometry(0.6, 1.05, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    g.add(ring);

    const beamGeo = new THREE.CylinderGeometry(0.18, 0.34, 16, 10, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 8;
    g.add(beam);

    this.pingBeaconsGroup.add(g);
    this.pingBeacons.set(ping.id, { group: g, ring, beam, expiresAt: ping.expiresAt });
  }

  private updatePingBeacons(_dt: number): void {
    if (this.pingBeacons.size === 0) return;
    const now = Date.now();
    for (const [id, entry] of this.pingBeacons.entries()) {
      if (entry.expiresAt <= now) {
        this.pingBeaconsGroup?.remove(entry.group);
        this.disposeObject3D(entry.group);
        this.pingBeacons.delete(id);
        continue;
      }
      const pulse = 1 + Math.sin(this.elapsedTime * 5.2) * 0.25;
      entry.ring.scale.setScalar(pulse);
      const rMat = entry.ring.material as THREE.MeshBasicMaterial;
      rMat.opacity = 0.55 + Math.sin(this.elapsedTime * 5.2) * 0.25;
      const bMat = entry.beam.material as THREE.MeshBasicMaterial;
      bMat.opacity = 0.22 + Math.sin(this.elapsedTime * 3.8) * 0.12;
    }
  }

  // 3D Footprint Decal Spawning & Updating (귀여운 고양이 젤리 발자국)
  private spawnFootprintDecal(
    x: number,
    y: number,
    z: number,
    yaw: number,
    surface: 'grass' | 'wood' | 'stone' | 'water' | 'snow',
  ): void {
    if (surface === 'water') return; // 물속에서는 발자국 대신 물 파동 생성됨
    if (!this.footprintsGroup) {
      this.footprintsGroup = new THREE.Group();
      this.footprintsGroup.name = 'playerFootprints';
      this.scene.add(this.footprintsGroup);
    }

    this.footprintLeft = !this.footprintLeft;
    const lateralOffset = (this.footprintLeft ? -1 : 1) * 0.16;
    const sideAngle = yaw + Math.PI / 2;
    const footX = x + Math.cos(sideAngle) * lateralOffset;
    const footZ = z - Math.sin(sideAngle) * lateralOffset;

    // Cat paw print shape (중앙 젤리 패드 + 3개의 작은 발가락 패드)
    const pawGroup = new THREE.Group();
    pawGroup.position.set(footX, y + 0.018, footZ);
    pawGroup.rotation.y = yaw;

    const padColor = surface === 'snow'
      ? 0x93c5fd
      : surface === 'stone'
        ? 0x475569
        : surface === 'wood'
          ? 0x451a03
          : 0x3f2e18; // grass soil footprint

    const pawMat = new THREE.MeshBasicMaterial({
      color: padColor,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });

    // Main palm pad
    const mainPad = new THREE.Mesh(new THREE.CircleGeometry(0.065, 12), pawMat);
    mainPad.rotation.x = -Math.PI / 2;
    mainPad.scale.set(1.1, 0.9, 1);
    pawGroup.add(mainPad);

    // 3 Cute toe pads
    const toeGeo = new THREE.CircleGeometry(0.026, 8);
    const toeOffsets = [
      { x: -0.045, z: 0.065 },
      { x: 0, z: 0.082 },
      { x: 0.045, z: 0.065 },
    ];
    for (const to of toeOffsets) {
      const toe = new THREE.Mesh(toeGeo, pawMat);
      toe.rotation.x = -Math.PI / 2;
      toe.position.set(to.x, 0, to.z);
      pawGroup.add(toe);
    }

    this.footprintsGroup.add(pawGroup);
    this.footprintMeshes.push({
      mesh: pawGroup as unknown as THREE.Mesh,
      createdAt: this.elapsedTime,
      life: 8.5, // 8.5초간 서서히 페이드아웃
    });

    // 최대 32개 발자국 제한 (초과 시 가장 오래된 것 제거)
    if (this.footprintMeshes.length > 32) {
      const oldest = this.footprintMeshes.shift();
      if (oldest) {
        this.footprintsGroup.remove(oldest.mesh);
        this.disposeObject3D(oldest.mesh);
      }
    }
  }

  private updateFootprints(_dt: number): void {
    if (!this.footprintsGroup || this.footprintMeshes.length === 0) return;
    const now = this.elapsedTime;
    for (let i = this.footprintMeshes.length - 1; i >= 0; i--) {
      const entry = this.footprintMeshes[i];
      const age = now - entry.createdAt;
      if (age >= entry.life) {
        this.footprintsGroup.remove(entry.mesh);
        this.disposeObject3D(entry.mesh);
        this.footprintMeshes.splice(i, 1);
        continue;
      }
      // 서서히 투명해지도록 페이드
      const alpha = Math.max(0, 1 - age / entry.life) * 0.65;
      entry.mesh.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.Material) {
          child.material.opacity = alpha;
        }
      });
    }
  }

  private disposeMonsterInstance(m: WorldMonster): void {
    this.scene.remove(m.group);
    m.hpBar?.dispose();
    this.disposeObject3D(m.group);
  }

  public refreshLanguage(): void {
    for (const m of this.monsters) {
      if (m.hpBar) {
        m.hpBar.lastRenderedHp = undefined;
        if (m.hpBar.sprite.visible) {
          m.hpBar.update(m.hp, m.maxHp);
        }
      }
    }
    this.staticMinimapCacheTimer = 0;
    this.emitHudSnapshot();
  }

  public dispose(): void {
    this.disposed = true;
    this.running = false;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.mpClient?.dispose();
    this.mpClient = null;
    for (const id of Array.from(this.remotePlayers.keys())) {
      this.removeRemotePlayer(id);
    }

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    document.removeEventListener('fullscreenchange', this.handleFullscreenChange);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);
    if (typeof document !== 'undefined' && document.pointerLockElement === this.renderer?.domElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore
      }
    }
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);

    if (this.renderer) {
      const dom = this.renderer.domElement;
      dom.removeEventListener('pointerdown', this.handlePointerDown);
      dom.removeEventListener('wheel', this.handleWheel);
      dom.removeEventListener('contextmenu', this.handleContextMenu);
      dom.removeEventListener('webglcontextlost', this.handleContextLost);
      dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
      this.renderer.dispose();
      if (dom.parentNode === this.container) {
        this.container.removeChild(dom);
      }
      this.renderer = null;
    }

    saveLocalPlayerStats(this.playerStats);
    for (const m of this.monsters) {
      m.hpBar?.dispose();
      this.disposeObject3D(m.group);
    }
    for (const entry of this.pingBeacons.values()) {
      this.disposeObject3D(entry.group);
    }
    this.pingBeacons.clear();
    this.disposeObject3D(this.pingBeaconsGroup);
    this.disposeObject3D(this.terrainMesh);
    this.disposeObject3D(this.waterBundle?.group);
    this.disposeObject3D(this.biomeDecorGroup);
    this.disposeObject3D(this.frontierRingMesh);
    this.disposeObject3D(this.trialArenaRing);
    this.disposeObject3D(this.meadowGrassMesh);
    this.disposeObject3D(this.bossHazardGroup);
    this.disposeObject3D(this.waterfallRig?.group);
    this.disposeObject3D(this.waterStructuresRig?.group);
    this.disposeObject3D(this.trialDungeonRig?.group);
    this.disposeObject3D(this.waterfallCavernRig?.group);
    this.disposeObject3D(this.volcanoCavernRig?.group);
    for (const lm of this.landmarks) this.disposeObject3D(lm.group);
    for (const r of this.resources) this.disposeObject3D(r.group);
    for (const h of this.placedHouses) this.disposeObject3D(h.group);
    for (const u of this.windUpdrafts) this.disposeObject3D(u.group);
    for (const l of this.lanterns) this.disposeObject3D(l.group);
    for (const op of this.otherPlayerPlots) this.disposeObject3D(op.group);

    this.clearSoulWisps();
    this.clearActiveSummons();
    this.destroyGhostPreview();
    this.housingLib?.dispose();
    this.envRT?.dispose();
    this.environment?.dispose();
    this.textures?.dispose();
    this.assets?.dispose();
    this.monsterLib?.dispose();
    this.particles?.dispose();
    this.catRig?.dispose();
    this.sound.dispose();
  }
}
