import type { PlayerStatistics } from './userConfig';

export type GamePhase = 'title' | 'playing' | 'paused';

export type GameMode = 'survival' | 'creative';

export type ResourceKind = 'wood' | 'stone' | 'iron' | 'crystal';

export type CameraPerspectiveMode = 'third_back' | 'first' | 'third_front';

export type MaterialItemId = 'wood' | 'stone' | 'iron' | 'crystal' | 'leather' | 'fang' | 'essence' | 'water_jewel' | 'flame_stone';

export interface MaterialItemSpec {
  id: MaterialItemId;
  name: string;
  shortLabel: string;
  accentHex: string;
  hint: string;
}

export const MATERIAL_ITEMS_CATALOG: MaterialItemSpec[] = [
  { id: 'wood', name: '원목', shortLabel: '원목', accentHex: '#d9a870', hint: '벌목·건축 기본 목재' },
  { id: 'stone', name: '석재', shortLabel: '석재', accentHex: '#cbd5e1', hint: '채광·건축 기본 석재' },
  { id: 'iron', name: '철광석', shortLabel: '철광석', accentHex: '#93c5fd', hint: '강철 도구·장비 제련 광석' },
  { id: 'crystal', name: '마력 수정', shortLabel: '수정', accentHex: '#67e8f9', hint: '전설 장비·월드 확장 수정' },
  { id: 'leather', name: '몬스터 가죽', shortLabel: '가죽', accentHex: '#fdba74', hint: '방어구 제작 야수 가죽' },
  { id: 'fang', name: '야수 송곳니', shortLabel: '송곳니', accentHex: '#fef08a', hint: '사냥 무기 제작 송곳니' },
  { id: 'essence', name: '마력 정수', shortLabel: '정수', accentHex: '#6ee7b7', hint: '정령·보스 마력 정수' },
  { id: 'water_jewel', name: '물 보석', shortLabel: '물보석', accentHex: '#38bdf8', hint: '웨이브 드롭 보스 전리품 · 방어구 월륜 보석 마스터리 장착용' },
  { id: 'flame_stone', name: '불의 돌', shortLabel: '불의돌', accentHex: '#ef4444', hint: '주작 보스 전리품 · 불검 제작 및 화염 마스터리 장착용' },
];

export interface WorldRecord {
  id: string;
  name: string;
  gameMode: GameMode;
  isMultiplayer: boolean;
  roomCode: string;
  playerClass: PlayerClassId;
  worldTier: number;
  level: number;
  housingCount: number;
  createdAt: number;
  lastPlayedAt: number;
}

export type FoodId =
  | 'apple'
  | 'berry'
  | 'mushroom'
  | 'honey'
  | 'coconut'
  | 'cactus_fruit'
  | 'carrot'
  | 'meat'
  | 'wheat'
  | 'carrot_soup'
  | 'berry_jam'
  | 'honey_wheat_bread'
  | 'grilled_skewer'
  | 'royal_steak';

export type SeedId = 'carrot_seed' | 'berry_seed' | 'wheat_seed';

export interface SeedSpec {
  id: SeedId;
  name: string;
  shortLabel: string;
  harvestFoodId: FoodId;
  growthSeconds: number;
  harvestMin: number;
  harvestMax: number;
  accentHex: string;
  description: string;
}

export const SEED_CATALOG: SeedSpec[] = [
  {
    id: 'carrot_seed',
    name: '당근 씨앗',
    shortLabel: '당근씨',
    harvestFoodId: 'carrot',
    growthSeconds: 32,
    harvestMin: 2,
    harvestMax: 4,
    accentHex: '#fb923c',
    description: '농사 토지에 심으면 싱싱한 야생 당근으로 자라납니다.',
  },
  {
    id: 'berry_seed',
    name: '산딸기 묘목 씨앗',
    shortLabel: '딸기씨',
    harvestFoodId: 'berry',
    growthSeconds: 36,
    harvestMin: 3,
    harvestMax: 5,
    accentHex: '#f43f5e',
    description: '농사 토지에 심으면 달콤한 산딸기 수풀로 자라납니다.',
  },
  {
    id: 'wheat_seed',
    name: '황금 밀 씨앗',
    shortLabel: '밀씨앗',
    harvestFoodId: 'wheat',
    growthSeconds: 40,
    harvestMin: 2,
    harvestMax: 4,
    accentHex: '#facc15',
    description: '빵과 수프 등 고급 요리의 기본 재료가 되는 황금 밀을 수확합니다.',
  },
];

export type CookingRecipeId =
  | 'carrot_soup'
  | 'berry_jam'
  | 'honey_wheat_bread'
  | 'grilled_skewer'
  | 'royal_steak';

export interface CookingRecipeSpec {
  id: CookingRecipeId;
  foodId: FoodId;
  name: string;
  categoryLabel: string;
  ingredients: Partial<Record<FoodId, number>>;
  description: string;
  accentHex: string;
}

export const COOKING_RECIPES: CookingRecipeSpec[] = [
  {
    id: 'carrot_soup',
    foodId: 'carrot_soup',
    name: '따끈한 당근 수프',
    categoryLabel: '수프 · 회복',
    ingredients: { carrot: 2, mushroom: 1 },
    description: '당근과 버섯을 뭉근히 끓여 체력과 배고픔을 고루 채워주는 수프입니다.',
    accentHex: '#fb923c',
  },
  {
    id: 'berry_jam',
    foodId: 'berry_jam',
    name: '수제 산딸기 잼',
    categoryLabel: '디저트 · 기력',
    ingredients: { berry: 3, honey: 1 },
    description: '야생 산딸기와 벌꿀을 조려 만든 달콤한 잼으로 기력을 빠르게 되찾습니다.',
    accentHex: '#f43f5e',
  },
  {
    id: 'honey_wheat_bread',
    foodId: 'honey_wheat_bread',
    name: '벌꿀 황금 밀빵',
    categoryLabel: '제빵 · 만복',
    ingredients: { wheat: 2, honey: 1 },
    description: '수확한 밀을 빻아 벌꿀을 발라 노릇하게 구운 든든한 주식입니다.',
    accentHex: '#facc15',
  },
  {
    id: 'grilled_skewer',
    foodId: 'grilled_skewer',
    name: '모험가 모둠 꼬치구이',
    categoryLabel: '구이 · 전투식량',
    ingredients: { meat: 1, carrot: 1, mushroom: 1 },
    description: '고기와 채소를 함께 구워 체력과 기력을 크게 회복시켜 줍니다.',
    accentHex: '#f97316',
  },
  {
    id: 'royal_steak',
    foodId: 'royal_steak',
    name: '특제 허브 정식 스테이크',
    categoryLabel: '특식 · 대량 회복',
    ingredients: { meat: 2, wheat: 1, apple: 1 },
    description: '최고급 모험가 정식 요리로 배고픔·HP·기력을 대폭 회복합니다.',
    accentHex: '#ef4444',
  },
];

export interface FoodSpec {
  id: FoodId;
  name: string;
  shortLabel: string;
  sourceLabel: string;
  hungerRestore: number;
  hpRestore: number;
  staminaRestore: number;
  colorHex: string;
  description: string;
}

export const FOOD_CATALOG: FoodSpec[] = [
  {
    id: 'apple',
    name: '싱싱한 사과',
    shortLabel: '사과',
    sourceLabel: '사과 나무 채집',
    hungerRestore: 12,
    hpRestore: 5,
    staminaRestore: 8,
    colorHex: '#f87171',
    description: '마을과 초원 사과 나무에서 따는 아삭한 붉은 사과입니다.',
  },
  {
    id: 'berry',
    name: '야생 산딸기',
    shortLabel: '산딸기',
    sourceLabel: '베리 덤불 채집',
    hungerRestore: 8,
    hpRestore: 3,
    staminaRestore: 10,
    colorHex: '#f43f5e',
    description: '베리 덤불에서 빠르게 채집해 기력을 회복하는 새콤달콤한 열매입니다.',
  },
  {
    id: 'mushroom',
    name: '숲 황금버섯',
    shortLabel: '버섯',
    sourceLabel: '숲 버섯 군락 채집',
    hungerRestore: 10,
    hpRestore: 6,
    staminaRestore: 6,
    colorHex: '#fb923c',
    description: '그늘진 숲과 폭포 주변 버섯 군락에서 자라는 향긋한 식용 버섯입니다.',
  },
  {
    id: 'honey',
    name: '야생 벌꿀',
    shortLabel: '벌꿀',
    sourceLabel: '야생 벌집 채집',
    hungerRestore: 16,
    hpRestore: 10,
    staminaRestore: 16,
    colorHex: '#facc15',
    description: '초원 벌집에서 채취한 진한 황금빛 야생 꿀입니다.',
  },
  {
    id: 'coconut',
    name: '해변 코코넛',
    shortLabel: '코코넛',
    sourceLabel: '해변 야자수 채집',
    hungerRestore: 14,
    hpRestore: 7,
    staminaRestore: 12,
    colorHex: '#a3e635',
    description: '동부 해안과 오아시스 야자수에서 얻는 시원한 열대 열매입니다.',
  },
  {
    id: 'cactus_fruit',
    name: '선인장 열매',
    shortLabel: '선인장',
    sourceLabel: '사막 선인장 채집',
    hungerRestore: 12,
    hpRestore: 6,
    staminaRestore: 14,
    colorHex: '#e879f9',
    description: '북부 사막 선인장 꼭대기에서 열리는 수분 가득한 붉은 열매입니다.',
  },
  {
    id: 'carrot',
    name: '야생 당근',
    shortLabel: '당근',
    sourceLabel: '초원 당근 밭 채집',
    hungerRestore: 11,
    hpRestore: 5,
    staminaRestore: 10,
    colorHex: '#f97316',
    description: '초원과 서쪽 바람계곡 흙밭에서 뽑는 아삭한 야생 당근입니다.',
  },
  {
    id: 'meat',
    name: '구운 고기',
    shortLabel: '고기',
    sourceLabel: '몬스터 사냥 획득',
    hungerRestore: 22,
    hpRestore: 15,
    staminaRestore: 12,
    colorHex: '#fbbf24',
    description: '야생 몬스터 사냥으로 얻는 든든한 고기 요리입니다.',
  },
  {
    id: 'wheat',
    name: '수확한 황금 밀',
    shortLabel: '밀',
    sourceLabel: '농사 토지 수확',
    hungerRestore: 6,
    hpRestore: 3,
    staminaRestore: 6,
    colorHex: '#eab308',
    description: '농사 토지에서 정성껏 키워 수확한 밀 다발입니다. 조리대에서 빵·스테이크 재료로 씁니다.',
  },
  {
    id: 'carrot_soup',
    name: '따끈한 당근 수프',
    shortLabel: '당근수프',
    sourceLabel: '요리 조리대 제작',
    hungerRestore: 28,
    hpRestore: 24,
    staminaRestore: 18,
    colorHex: '#fb923c',
    description: '당근과 숲 버섯을 뭉근히 끓여 만든 보양 수프입니다.',
  },
  {
    id: 'berry_jam',
    name: '수제 산딸기 잼',
    shortLabel: '딸기잼',
    sourceLabel: '요리 조리대 제작',
    hungerRestore: 25,
    hpRestore: 14,
    staminaRestore: 32,
    colorHex: '#f43f5e',
    description: '산딸기와 야생 벌꿀을 조려 만든 고농축 에너지 디저트입니다.',
  },
  {
    id: 'honey_wheat_bread',
    name: '벌꿀 황금 밀빵',
    shortLabel: '밀빵',
    sourceLabel: '요리 조리대 제작',
    hungerRestore: 34,
    hpRestore: 20,
    staminaRestore: 22,
    colorHex: '#facc15',
    description: '갓 구운 밀빵에 꿀을 입힌 포만감 높은 식량입니다.',
  },
  {
    id: 'grilled_skewer',
    name: '모험가 모둠 꼬치구이',
    shortLabel: '꼬치구이',
    sourceLabel: '요리 조리대 제작',
    hungerRestore: 40,
    hpRestore: 32,
    staminaRestore: 25,
    colorHex: '#f97316',
    description: '육즙 가득한 고기와 구운 당근·버섯이 어우러진 모험가 꼬치입니다.',
  },
  {
    id: 'royal_steak',
    name: '특제 허브 정식 스테이크',
    shortLabel: '정식',
    sourceLabel: '요리 조리대 제작',
    hungerRestore: 55,
    hpRestore: 50,
    staminaRestore: 40,
    colorHex: '#ef4444',
    description: '허브와 고기가 어우러진 훌륭한 모험가 정식 요리입니다.',
  },
];

export type WeatherKind = 'clear' | 'rain' | 'storm' | 'fog' | 'snow';

export type TimePreset = 'dawn' | 'noon' | 'sunset' | 'night';

export type EmoteId = 'wave' | 'sit' | 'cheer' | 'dance' | 'bow' | 'victory';

export interface EmoteOption {
  id: EmoteId;
  label: string;
  subtitle: string;
  looping: boolean;
}

export const EMOTES_CATALOG: EmoteOption[] = [
  { id: 'wave', label: '손 흔들기', subtitle: '반갑게 인사', looping: false },
  { id: 'sit', label: '앉아서 휴식', subtitle: 'HP·스태미나 회복', looping: true },
  { id: 'cheer', label: '환호하기', subtitle: '기쁨의 만세', looping: false },
  { id: 'dance', label: '흥겨운 춤', subtitle: '리듬 댄스', looping: true },
  { id: 'bow', label: '기사 예절', subtitle: '정중한 인사', looping: false },
  { id: 'victory', label: '승리 포즈', subtitle: '무기 치켜들기', looping: false },
];

export type PlayerClassId =
  | 'warrior'
  | 'archer'
  | 'healer'
  | 'mage'
  | 'rogue'
  | 'martial_artist'
  | 'spellblade'
  | 'summoner';

export type WeaponId =
  | 'crystal_sword'
  | 'stone_axe'
  | 'stone_pickaxe'
  | 'iron_axe'
  | 'iron_pickaxe'
  | 'hunter_blade'
  | 'essence_battleaxe'
  | 'rune_greatsword'
  // Archer weapons
  | 'recurve_bow'
  | 'windstrider_bow'
  | 'azure_star_bow'
  // Healer weapons
  | 'emerald_wing_staff'
  | 'sanctuary_staff'
  | 'seraphic_staff'
  // Mage weapons
  | 'crystal_wand'
  | 'amethyst_wand'
  | 'astral_nova_staff'
  // Rogue weapons
  | 'tactical_dagger'
  | 'viper_dagger'
  | 'eclipse_dagger'
  // Martial Artist bare-hand wraps
  | 'cloth_wraps'
  | 'iron_knuckles'
  | 'dragon_fist_wraps'
  // Spellblade magic swords
  | 'arcane_rune_sword'
  | 'astral_spellblade'
  | 'sovereign_magic_sword'
  // Summoner staves
  | 'soul_flame_staff'
  | 'phantom_pact_staff'
  | 'abyssal_sovereign_staff'
  | 'flame_sword';

export type WeaponCategory = 'sword' | 'axe' | 'pickaxe' | 'bow' | 'staff' | 'wand' | 'dagger' | 'knuckles';

export type ArmorId =
  // Warrior armors
  | 'pioneer_denim'
  | 'wild_leather'
  | 'iron_plate'
  | 'frost_wolf_cloak'
  | 'rune_paladin'
  // Archer armors
  | 'olive_puffer'
  | 'forest_stalker'
  | 'gale_hawk_garb'
  // Healer armors
  | 'cream_cardigan'
  | 'ivory_acolyte'
  | 'seraph_vestment'
  // Mage armors
  | 'violet_hoodie'
  | 'amethyst_robe'
  | 'astral_archmage'
  // Rogue armors
  | 'stealth_cargo'
  | 'nightshade_gear'
  | 'eclipse_shroud'
  // Martial Artist armors
  | 'martial_gi'
  | 'crimson_dragon_gi'
  | 'celestial_brawler_gi'
  // Spellblade armors
  | 'spellblade_cloak'
  | 'astral_knight_plate'
  | 'arcane_sovereign_mail'
  // Summoner armors
  | 'summoner_cloak'
  | 'soul_binder_robe'
  | 'abyssal_necrolord_vestment';

export interface PlayerClassSpec {
  id: PlayerClassId;
  name: string;
  catTitle: string;
  roleLabel: string;
  tagline: string;
  description: string;
  accentHex: string;
  portraitUrl: string;
  portraitPos: string;
  portraitScale: number;
  /** Exact front-view crop (column 1 of 4-view sheet) for square portrait boxes */
  portraitCrop: {
    widthPct: number;
    leftPct: number;
    topPct: number;
  };
  baseHp: number;
  baseStamina: number;
  baseAttackMult: number;
  moveSpeedMult: number;
  baseCritChance: number;
  attackRange: number;
  starterWeapon: WeaponId;
  starterArmor: ArmorId;
  defaultNickname: string;
  statBars: {
    hp: number; // 1..100
    atk: number;
    spd: number;
    crit: number;
    util: number;
  };
}

export const CLASS_CATALOG: PlayerClassSpec[] = [
  {
    id: 'warrior',
    name: '전사',
    catTitle: '냥기사',
    roleLabel: '근접 탱커 · 광역 강타',
    tagline: '견고한 방패와 수정 검으로 전선을 돌파하는 용맹한 냥기사',
    description: '높은 체력과 방어력으로 근접전에서 압도적인 안정감을 발휘하며, 회전 베기와 대지 분쇄로 다수의 몬스터를 제압합니다.',
    accentHex: '#f59e0b',
    portraitUrl: '/assets/aistudio/_______f69aabfe.png',
    portraitPos: '14% 28%',
    portraitScale: 2.55,
    portraitCrop: { widthPct: 440, leftPct: -26.1, topPct: -31.5 },
    baseHp: 120,
    baseStamina: 105,
    baseAttackMult: 1.05,
    moveSpeedMult: 1.0,
    baseCritChance: 0.08,
    attackRange: 3.4,
    starterWeapon: 'crystal_sword',
    starterArmor: 'pioneer_denim',
    defaultNickname: '냥기사',
    statBars: { hp: 92, atk: 78, spd: 68, crit: 52, util: 66 },
  },
  {
    id: 'archer',
    name: '궁수',
    catTitle: '궁수 냥이',
    roleLabel: '원거리 사수 · 치명타 연사',
    tagline: '리커브 활과 날렵한 회피 사격으로 원거리에서 적을 꿰뚫는 명사수',
    description: '긴 사거리에서 화살을 퍼붓고, 회피 도약과 화살 비로 몬스터의 접근을 허용하지 않는 기동형 원거리 딜러입니다.',
    accentHex: '#84cc16',
    portraitUrl: '/assets/aistudio/1795244111640_0b5d11e6.jpg',
    portraitPos: '13% 34%',
    portraitScale: 2.6,
    portraitCrop: { widthPct: 435, leftPct: -24.8, topPct: -30.7 },
    baseHp: 95,
    baseStamina: 120,
    baseAttackMult: 1.08,
    moveSpeedMult: 1.09,
    baseCritChance: 0.16,
    attackRange: 11.5,
    starterWeapon: 'recurve_bow',
    starterArmor: 'olive_puffer',
    defaultNickname: '궁수냥이',
    statBars: { hp: 66, atk: 84, spd: 88, crit: 86, util: 72 },
  },
  {
    id: 'healer',
    name: '힐러',
    catTitle: '힐러 냥이',
    roleLabel: '신성 치유 · 성광 수호',
    tagline: '황금 헤일로와 에메랄드 날개 지팡이로 생명을 수호하는 치유사',
    description: '공격과 동시에 체력을 회복하고 치유의 물결·성역의 폭발로 끈질긴 생존력을 자랑하는 신성 원거리 서포터입니다.',
    accentHex: '#34d399',
    portraitUrl: '/assets/aistudio/1795244109200_82c50c75.jpg',
    portraitPos: '13% 34%',
    portraitScale: 2.6,
    portraitCrop: { widthPct: 430, leftPct: -24.0, topPct: -28.6 },
    baseHp: 110,
    baseStamina: 115,
    baseAttackMult: 0.96,
    moveSpeedMult: 1.02,
    baseCritChance: 0.08,
    attackRange: 10.5,
    starterWeapon: 'emerald_wing_staff',
    starterArmor: 'cream_cardigan',
    defaultNickname: '힐러냥이',
    statBars: { hp: 82, atk: 68, spd: 72, crit: 54, util: 98 },
  },
  {
    id: 'mage',
    name: '마법사',
    catTitle: '마법사 냥이',
    roleLabel: '원거리 원소 · 초광역 폭딜',
    tagline: '별빛 고깔모자와 푸른 수정봉으로 원소 마법을 다루는 아케인 술사',
    description: '비전 수정탄, 서리 회오리, 유성 폭발 등 폭발적인 원거리 마법으로 보스와 몬스터 무리를 순식간에 제압합니다.',
    accentHex: '#a78bfa',
    portraitUrl: '/assets/aistudio/1795244105794_7ddd76d2.jpg',
    portraitPos: '13% 34%',
    portraitScale: 2.6,
    portraitCrop: { widthPct: 415, leftPct: -21.4, topPct: -25.8 },
    baseHp: 88,
    baseStamina: 125,
    baseAttackMult: 1.18,
    moveSpeedMult: 1.01,
    baseCritChance: 0.14,
    attackRange: 11.8,
    starterWeapon: 'crystal_wand',
    starterArmor: 'violet_hoodie',
    defaultNickname: '마법냥이',
    statBars: { hp: 58, atk: 96, spd: 70, crit: 78, util: 84 },
  },
  {
    id: 'rogue',
    name: '도적',
    catTitle: '도적 냥이',
    roleLabel: '초고속 암살 · 극치명타',
    tagline: '전술 고글과 강철 단검으로 그림자처럼 급습하는 민첩한 암살자',
    description: '가장 빠른 이동 속도와 연타 공격, 압도적인 치명타 확률로 단시간에 폭발적인 피해를 꽂아 넣는 근접 암살자입니다.',
    accentHex: '#38bdf8',
    portraitUrl: '/assets/aistudio/1795244107419_4b23728d.jpg',
    portraitPos: '13% 34%',
    portraitScale: 2.6,
    portraitCrop: { widthPct: 435, leftPct: -24.8, topPct: -30.7 },
    baseHp: 96,
    baseStamina: 130,
    baseAttackMult: 1.12,
    moveSpeedMult: 1.16,
    baseCritChance: 0.24,
    attackRange: 3.4,
    starterWeapon: 'tactical_dagger',
    starterArmor: 'stealth_cargo',
    defaultNickname: '도적냥이',
    statBars: { hp: 64, atk: 90, spd: 98, crit: 96, util: 70 },
  },
  {
    id: 'martial_artist',
    name: '무도가',
    catTitle: '무도가 냥이',
    roleLabel: '맨손 격투 · 연속 파동',
    tagline: '붉은 머리띠와 손목 붕대만으로 적진을 돌파하는 불굴의 맨손 격투가',
    description: '무기를 들지 않고 맨손 정권·회전 각기·투기 파동으로 초근접 폭풍 연타를 퍼붓는 호쾌한 무술가입니다.',
    accentHex: '#ef4444',
    portraitUrl: '/assets/aistudio/____2ef84c9d.png',
    portraitPos: '13% 34%',
    portraitScale: 2.6,
    portraitCrop: { widthPct: 430, leftPct: -24.0, topPct: -29.0 },
    baseHp: 118,
    baseStamina: 128,
    baseAttackMult: 1.14,
    moveSpeedMult: 1.13,
    baseCritChance: 0.16,
    attackRange: 3.3,
    starterWeapon: 'cloth_wraps',
    starterArmor: 'martial_gi',
    defaultNickname: '무도냥이',
    statBars: { hp: 86, atk: 90, spd: 92, crit: 82, util: 72 },
  },
  {
    id: 'spellblade',
    name: '마도사',
    catTitle: '마도사 냥이',
    roleLabel: '마법 검술 · 원월 참격',
    tagline: '푸른 룬 마검과 금빛 견장 망토로 검격과 비전 마법을 동시에 펼치는 마검사',
    description: '근접 검격마다 푸른 마력 검기를 함께 쏘아내며, 원월참과 천검 낙하로 근·중거리 전투를 지배합니다.',
    accentHex: '#38bdf8',
    portraitUrl: '/assets/aistudio/____169861d0.png',
    portraitPos: '13% 34%',
    portraitScale: 2.6,
    portraitCrop: { widthPct: 430, leftPct: -24.0, topPct: -29.0 },
    baseHp: 106,
    baseStamina: 120,
    baseAttackMult: 1.14,
    moveSpeedMult: 1.05,
    baseCritChance: 0.14,
    attackRange: 4.5,
    starterWeapon: 'arcane_rune_sword',
    starterArmor: 'spellblade_cloak',
    defaultNickname: '마도냥이',
    statBars: { hp: 78, atk: 92, spd: 80, crit: 76, util: 84 },
  },
  {
    id: 'summoner',
    name: '소환사',
    catTitle: '소환사 냥이',
    roleLabel: '망령 포획 · 최대 2소환수',
    tagline: '보라빛 영혼 불꽃 봉으로 몬스터의 망령을 포획하고 소환해 부리는 심연의 소환사',
    description: '몬스터를 처치하거나 약화시킨 뒤 F키로 망령을 포획해 스킬 칸에 장착합니다. 최대 2마리를 동시에 소환하면 Q·E·R·T가 소환된 몹의 고유 스킬로 자동 배분됩니다.',
    accentHex: '#a855f7',
    portraitUrl: '/assets/aistudio/_____f3bc1219.png',
    portraitPos: '13% 34%',
    portraitScale: 2.6,
    portraitCrop: { widthPct: 430, leftPct: -24.0, topPct: -29.0 },
    baseHp: 96,
    baseStamina: 125,
    baseAttackMult: 1.02,
    moveSpeedMult: 1.03,
    baseCritChance: 0.1,
    attackRange: 10.8,
    starterWeapon: 'soul_flame_staff',
    starterArmor: 'summoner_cloak',
    defaultNickname: '소환냥이',
    statBars: { hp: 70, atk: 84, spd: 76, crit: 66, util: 98 },
  },
];

export function getClassSpec(classId: PlayerClassId): PlayerClassSpec {
  return CLASS_CATALOG.find((c) => c.id === classId) || CLASS_CATALOG[0];
}

export interface Inventory {
  wood: number;
  stone: number;
  iron: number;
  crystal: number;
  leather: number;
  fang: number;
  essence: number;
  water_jewel: number;
  flame_stone: number;
  potion: number;
  workbench: number;
  cooking_counter: number;
  carrot_seed: number;
  berry_seed: number;
  wheat_seed: number;
  apple: number;
  berry: number;
  mushroom: number;
  honey: number;
  coconut: number;
  cactus_fruit: number;
  carrot: number;
  meat: number;
  wheat: number;
  carrot_soup: number;
  berry_jam: number;
  honey_wheat_bread: number;
  grilled_skewer: number;
  royal_steak: number;
}

export type JewelId = 'water_jewel';

export interface JewelSpec {
  id: JewelId;
  name: string;
  shortLabel: string;
  element: ElementKind;
  accentHex: string;
  glowHex: string;
  description: string;
  bonuses: {
    atkPct: number;
    waterBonusDmg: number;
    maxHp: number;
    hpRegenPerSec: number;
    moveSpeedPct: number;
    cooldownPct: number;
  };
}

export const JEWEL_CATALOG: Record<JewelId, JewelSpec> = {
  water_jewel: {
    id: 'water_jewel',
    name: '물 보석',
    shortLabel: '물 보석',
    element: 'water',
    accentHex: '#38bdf8',
    glowHex: '#67e8f9',
    description: '폭포의 수호자 웨이브 드롭의 수핵이 응축된 보석입니다. 방어구 아래 월륜 보석 마스터리 슬롯에 장착하면 강력한 수속성 추가 피해와 재생 효과를 얻습니다.',
    bonuses: {
      atkPct: 8,
      waterBonusDmg: 16,
      maxHp: 35,
      hpRegenPerSec: 1.8,
      moveSpeedPct: 4,
      cooldownPct: 5,
    },
  },
};

export const JEWEL_SOCKET_COUNT = 6;

export interface JewelBonusSummary {
  waterCount: number;
  atkPct: number;
  waterBonusDmg: number;
  maxHp: number;
  hpRegenPerSec: number;
  moveSpeedPct: number;
  cooldownPct: number;
  resonanceActive: boolean;
  fullMoonActive: boolean;
}

export function computeJewelBonusSummary(sockets: Array<JewelId | null>): JewelBonusSummary {
  let waterCount = 0;
  for (let i = 0; i < Math.min(JEWEL_SOCKET_COUNT, sockets.length); i++) {
    if (sockets[i] === 'water_jewel') waterCount++;
  }
  const spec = JEWEL_CATALOG.water_jewel.bonuses;
  const resonanceActive = waterCount >= 3;
  const fullMoonActive = waterCount >= JEWEL_SOCKET_COUNT;
  const mult = fullMoonActive ? 1.35 : resonanceActive ? 1.15 : 1.0;
  return {
    waterCount,
    atkPct: Math.round(waterCount * spec.atkPct * mult),
    waterBonusDmg: Math.round(waterCount * spec.waterBonusDmg * mult),
    maxHp: Math.round(waterCount * spec.maxHp * mult),
    hpRegenPerSec: Number((waterCount * spec.hpRegenPerSec * mult).toFixed(1)),
    moveSpeedPct: Math.round(waterCount * spec.moveSpeedPct * mult),
    cooldownPct: Math.min(45, Math.round(waterCount * spec.cooldownPct * mult)),
    resonanceActive,
    fullMoonActive,
  };
}

export function getTotalFoodCount(inv: Inventory): number {
  return (
    (inv.apple || 0) +
    (inv.berry || 0) +
    (inv.mushroom || 0) +
    (inv.honey || 0) +
    (inv.coconut || 0) +
    (inv.cactus_fruit || 0) +
    (inv.carrot || 0) +
    (inv.meat || 0) +
    (inv.wheat || 0) +
    (inv.carrot_soup || 0) +
    (inv.berry_jam || 0) +
    (inv.honey_wheat_bread || 0) +
    (inv.grilled_skewer || 0) +
    (inv.royal_steak || 0)
  );
}

export interface ArmorSpec {
  id: ArmorId;
  name: string;
  tierLabel: string;
  description: string;
  bonusHp: number;
  damageReduction: number; // 0..0.55
  bonusStamina: number;
  accentHex: string;
  classId?: PlayerClassId;
  cost: Partial<Inventory>;
}

export const ARMORS_CATALOG: ArmorSpec[] = [
  // ---- WARRIOR ARMORS ----
  {
    id: 'pioneer_denim',
    name: '개척자 데님 재킷',
    tierLabel: '전사 기본 복장',
    description: '활동성이 뛰어난 기본 청재킷과 누빔 가죽 조끼입니다.',
    bonusHp: 0,
    damageReduction: 0.05,
    bonusStamina: 0,
    accentHex: '#60a5fa',
    classId: 'warrior',
    cost: {},
  },
  {
    id: 'wild_leather',
    name: '야수 가죽 사냥복',
    tierLabel: '전사 가죽 갑옷',
    description: '질긴 몬스터 가죽 견갑과 야수 송곳니 목걸이로 완성한 사냥꾼 갑옷입니다. 최대 HP +45 · 피해 감소 18%.',
    bonusHp: 45,
    damageReduction: 0.18,
    bonusStamina: 10,
    accentHex: '#fdba74',
    classId: 'warrior',
    cost: { leather: 3, fang: 1 },
  },
  {
    id: 'iron_plate',
    name: '강철 수호자 판금갑주',
    tierLabel: '전사 판금 갑주',
    description: '단조 강철 흉갑, 견갑, 정강이 보호대와 붉은 기사 망토를 갖춘 중갑입니다. 최대 HP +90 · 피해 감소 32%.',
    bonusHp: 90,
    damageReduction: 0.32,
    bonusStamina: 15,
    accentHex: '#cbd5e1',
    classId: 'warrior',
    cost: { iron: 4, leather: 3, stone: 2 },
  },
  {
    id: 'frost_wolf_cloak',
    name: '서리 늑대 모피 갑주',
    tierLabel: '전사 고원 갑주',
    description: '서리 늑대의 풍성한 은백 모피 어깨 망토와 빙결 버클로 감싼 고급 갑주입니다. 최대 HP +125 · 피해 감소 40% · 기력 +25.',
    bonusHp: 125,
    damageReduction: 0.4,
    bonusStamina: 25,
    accentHex: '#7dd3fc',
    classId: 'warrior',
    cost: { leather: 5, fang: 4, essence: 2 },
  },
  {
    id: 'rune_paladin',
    name: '룬 수정 성기사 갑주',
    tierLabel: '전사 전설 갑주',
    description: '푸른 룬 수정 코어, 황금 날개 견갑, 왕관 서클릿과 성기사 망토를 갖춘 최상급 갑주입니다. 최대 HP +175 · 피해 감소 50% · 기력 +40.',
    bonusHp: 175,
    damageReduction: 0.5,
    bonusStamina: 40,
    accentHex: '#fde047',
    classId: 'warrior',
    cost: { iron: 5, crystal: 3, essence: 3, leather: 4 },
  },

  // ---- ARCHER ARMORS ----
  {
    id: 'olive_puffer',
    name: '올리브 퀼팅 레인저 파카',
    tierLabel: '궁수 기본 복장',
    description: '보온성과 기동성을 겸비한 올리브 퀼팅 패딩과 가죽 화살통 세트입니다.',
    bonusHp: 0,
    damageReduction: 0.04,
    bonusStamina: 12,
    accentHex: '#84cc16',
    classId: 'archer',
    cost: {},
  },
  {
    id: 'forest_stalker',
    name: '숲추적자 가죽 코트',
    tierLabel: '궁수 고급 복장',
    description: '야수 가죽 견갑과 방풍 코트로 사격 안정성과 기력을 크게 높였습니다. 최대 HP +65 · 피해 감소 22% · 기력 +28.',
    bonusHp: 65,
    damageReduction: 0.22,
    bonusStamina: 28,
    accentHex: '#4ade80',
    classId: 'archer',
    cost: { leather: 3, fang: 2, wood: 3 },
  },
  {
    id: 'gale_hawk_garb',
    name: '질풍 매의 사냥 갑주',
    tierLabel: '궁수 전설 복장',
    description: '백호의 질풍 정수를 깃들인 은빛 모피 망토와 경량 룬 갑주입니다. 최대 HP +130 · 피해 감소 38% · 기력 +48.',
    bonusHp: 130,
    damageReduction: 0.38,
    bonusStamina: 48,
    accentHex: '#bef264',
    classId: 'archer',
    cost: { leather: 5, fang: 3, essence: 3, crystal: 2 },
  },

  // ---- HEALER ARMORS ----
  {
    id: 'cream_cardigan',
    name: '크림 니트 치유사 가디건',
    tierLabel: '힐러 기본 복장',
    description: '포근한 크림 니트 가디건과 금빛 문양 아이보리 튜닉, 가죽 벨트 조합입니다.',
    bonusHp: 10,
    damageReduction: 0.06,
    bonusStamina: 10,
    accentHex: '#fde68a',
    classId: 'healer',
    cost: {},
  },
  {
    id: 'ivory_acolyte',
    name: '성녀 아이보리 로브',
    tierLabel: '힐러 고급 예복',
    description: '마력 정수로 축복을 깃들인 순백의 치유 로브입니다. 최대 HP +80 · 피해 감소 26% · 기력 +25.',
    bonusHp: 80,
    damageReduction: 0.26,
    bonusStamina: 25,
    accentHex: '#6ee7b7',
    classId: 'healer',
    cost: { leather: 3, essence: 2, stone: 2 },
  },
  {
    id: 'seraph_vestment',
    name: '세라핌 성광 예복',
    tierLabel: '힐러 전설 예복',
    description: '황금 날개 견갑과 에메랄드 성광 망토로 보호받는 최상위 치유 예복입니다. 최대 HP +155 · 피해 감소 44% · 기력 +45.',
    bonusHp: 155,
    damageReduction: 0.44,
    bonusStamina: 45,
    accentHex: '#34d399',
    classId: 'healer',
    cost: { iron: 3, crystal: 3, essence: 4, leather: 3 },
  },

  // ---- MAGE ARMORS ----
  {
    id: 'violet_hoodie',
    name: '보라 별빛 마법사 후드',
    tierLabel: '마법사 기본 복장',
    description: '황금 별 고깔모자와 부드러운 보라빛 마법 후드티 세트입니다.',
    bonusHp: 0,
    damageReduction: 0.04,
    bonusStamina: 15,
    accentHex: '#a78bfa',
    classId: 'mage',
    cost: {},
  },
  {
    id: 'amethyst_robe',
    name: '자수정 학자 로브',
    tierLabel: '마법사 고급 로브',
    description: '마력 흐름을 증폭시키는 자수정 룬 망토와 마법사 의복입니다. 최대 HP +60 · 피해 감소 22% · 기력 +35.',
    bonusHp: 60,
    damageReduction: 0.22,
    bonusStamina: 35,
    accentHex: '#c084fc',
    classId: 'mage',
    cost: { leather: 3, essence: 2, iron: 2 },
  },
  {
    id: 'astral_archmage',
    name: '별빛 대마도사 예복',
    tierLabel: '마법사 전설 예복',
    description: '푸른 수정 코어와 성좌 망토를 두른 최상급 아케인 예복입니다. 최대 HP +125 · 피해 감소 40% · 기력 +55.',
    bonusHp: 125,
    damageReduction: 0.4,
    bonusStamina: 55,
    accentHex: '#818cf8',
    classId: 'mage',
    cost: { crystal: 4, essence: 4, iron: 3, leather: 3 },
  },

  // ---- ROGUE ARMORS ----
  {
    id: 'stealth_cargo',
    name: '차콜 스텔스 택티컬 수트',
    tierLabel: '도적 기본 복장',
    description: '전술 고글과 은신용 차콜 후드, 카고 팬츠로 구성된 경량 암살 복장입니다.',
    bonusHp: 0,
    damageReduction: 0.05,
    bonusStamina: 18,
    accentHex: '#38bdf8',
    classId: 'rogue',
    cost: {},
  },
  {
    id: 'nightshade_gear',
    name: '밤그림자 정찰복',
    tierLabel: '도적 고급 복장',
    description: '야수 가죽과 흑철 버클로 소음을 완전히 차단한 기습 전용 전투복입니다. 최대 HP +70 · 피해 감소 24% · 기력 +32.',
    bonusHp: 70,
    damageReduction: 0.24,
    bonusStamina: 32,
    accentHex: '#60a5fa',
    classId: 'rogue',
    cost: { leather: 4, fang: 2, iron: 2 },
  },
  {
    id: 'eclipse_shroud',
    name: '월식 암살자 예복',
    tierLabel: '도적 전설 복장',
    description: '그림자 망토와 룬 강철 보호대를 결합한 최상급 암살자 갑주입니다. 최대 HP +140 · 피해 감소 42% · 기력 +50.',
    bonusHp: 140,
    damageReduction: 0.42,
    bonusStamina: 50,
    accentHex: '#22d3ee',
    classId: 'rogue',
    cost: { leather: 5, fang: 4, crystal: 3, essence: 3 },
  },

  // ---- MARTIAL ARTIST ARMORS ----
  {
    id: 'martial_gi',
    name: '적홍 띠 순백 도복',
    tierLabel: '무도가 기본 도복',
    description: '붉은 머리띠와 소매·옷깃 붉은 테두리, 검은 띠가 돋보이는 순백 무술 도복입니다.',
    bonusHp: 15,
    damageReduction: 0.08,
    bonusStamina: 18,
    accentHex: '#ef4444',
    classId: 'martial_artist',
    cost: {},
  },
  {
    id: 'crimson_dragon_gi',
    name: '화룡 투혼 도복',
    tierLabel: '무도가 고급 도복',
    description: '야수 가죽과 화염 정수로 기를 응축한 적홍 무투 도복입니다. 최대 HP +85 · 피해 감소 28% · 기력 +35.',
    bonusHp: 85,
    damageReduction: 0.28,
    bonusStamina: 35,
    accentHex: '#f97316',
    classId: 'martial_artist',
    cost: { leather: 4, fang: 3, essence: 2 },
  },
  {
    id: 'celestial_brawler_gi',
    name: '천룡 패왕 무투복',
    tierLabel: '무도가 전설 도복',
    description: '금강 수정과 용의 숨결을 두른 최상위 무투 도복입니다. 최대 HP +165 · 피해 감소 46% · 기력 +55.',
    bonusHp: 165,
    damageReduction: 0.46,
    bonusStamina: 55,
    accentHex: '#fbbf24',
    classId: 'martial_artist',
    cost: { leather: 5, iron: 4, crystal: 3, essence: 4 },
  },

  // ---- SPELLBLADE ARMORS ----
  {
    id: 'spellblade_cloak',
    name: '성운 룬 망토 경갑',
    tierLabel: '마도사 기본 갑주',
    description: '금빛 자수가 수놓인 감청 후드 망토와 은빛 흉갑·건틀릿·각반이 어우러진 마도사 갑주입니다.',
    bonusHp: 10,
    damageReduction: 0.08,
    bonusStamina: 14,
    accentHex: '#38bdf8',
    classId: 'spellblade',
    cost: {},
  },
  {
    id: 'astral_knight_plate',
    name: '성좌 룬기사 갑주',
    tierLabel: '마도사 고급 갑주',
    description: '강철 흉갑과 비전 룬 망토를 결합한 마검사 전투갑주입니다. 최대 HP +88 · 피해 감소 30% · 기력 +32.',
    bonusHp: 88,
    damageReduction: 0.3,
    bonusStamina: 32,
    accentHex: '#60a5fa',
    classId: 'spellblade',
    cost: { iron: 4, leather: 3, essence: 2 },
  },
  {
    id: 'arcane_sovereign_mail',
    name: '창공 마검황제 갑주',
    tierLabel: '마도사 전설 갑주',
    description: '푸른 룬 수정 핵과 황금 성좌 망토가 어우러진 전설 마검사 갑주입니다. 최대 HP +160 · 피해 감소 46% · 기력 +52.',
    bonusHp: 160,
    damageReduction: 0.46,
    bonusStamina: 52,
    accentHex: '#22d3ee',
    classId: 'spellblade',
    cost: { iron: 5, crystal: 4, essence: 4, leather: 3 },
  },

  // ---- SUMMONER ARMORS ----
  {
    id: 'summoner_cloak',
    name: '심연 해골 브로치 망토',
    tierLabel: '소환사 기본 로브',
    description: '어두운 잿빛 후드 로브와 해골 브로치·뼈 부적 허리띠가 달린 소환사 기본 예복입니다.',
    bonusHp: 8,
    damageReduction: 0.06,
    bonusStamina: 16,
    accentHex: '#a855f7',
    classId: 'summoner',
    cost: {},
  },
  {
    id: 'soul_binder_robe',
    name: '영혼 결속자 수의',
    tierLabel: '소환사 고급 로브',
    description: '망령과의 결속력을 높이는 뼈 부적과 보라빛 정수 로브입니다. 최대 HP +78 · 피해 감소 26% · 기력 +38.',
    bonusHp: 78,
    damageReduction: 0.26,
    bonusStamina: 38,
    accentHex: '#c084fc',
    classId: 'summoner',
    cost: { leather: 3, fang: 2, essence: 3 },
  },
  {
    id: 'abyssal_necrolord_vestment',
    name: '심연 군주 영혼 예복',
    tierLabel: '소환사 전설 로브',
    description: '최상위 망령 지배의 마력이 흐르는 심연 소환사 예복입니다. 최대 HP +148 · 피해 감소 43% · 기력 +60.',
    bonusHp: 148,
    damageReduction: 0.43,
    bonusStamina: 60,
    accentHex: '#e879f9',
    classId: 'summoner',
    cost: { crystal: 4, essence: 4, leather: 4, fang: 3 },
  },
];

export const HOUSING_TILE_SIZE = 3.0;
export const HOUSING_WALL_HEIGHT = 2.7;

export type HousingKind =
  | 'floor'
  | 'balcony'
  | 'porch_stairs'
  | 'bridge_deck'
  | 'treehouse_deck'
  | 'wall'
  | 'half_wall'
  | 'gable_wall'
  | 'arch_wall'
  | 'fence'
  | 'pillar'
  | 'doorway'
  | 'door'
  | 'fence_gate'
  | 'double_gate'
  | 'window_wall'
  | 'shutter_window'
  | 'ceiling'
  | 'flat_roof'
  | 'roof'
  | 'hip_roof'
  | 'gazebo'
  | 'stairs'
  | 'wall_torch'
  | 'banner'
  | 'ceiling_light'
  | 'bed'
  | 'chair'
  | 'sofa'
  | 'table'
  | 'cabinet'
  | 'bookshelf'
  | 'rug'
  | 'fireplace'
  | 'garden_lantern'
  | 'planter'
  | 'campfire_pit'
  | 'farm_plot'
  | 'cooking_counter'
  | 'workbench';

export type HousingSlotType =
  | 'cell'
  | 'edge'
  | 'corner'
  | 'wall_fixture'
  | 'ceiling_fixture'
  | 'furniture';

export type HousingStageId = 1 | 2 | 3 | 4 | 5 | 6;

export interface HousingStageSpec {
  id: HousingStageId;
  shortLabel: string;
  title: string;
  description: string;
}

export const HOUSING_STAGES: HousingStageSpec[] = [
  {
    id: 1,
    shortLabel: '1.토지확보',
    title: '1단계 · 토지 확보',
    description: '건축 가능 구역에 내 부지를 확보합니다. 부지 안의 나무·바위를 채집한 뒤 건축하면 자원이 다시 자라지 않습니다.',
  },
  {
    id: 2,
    shortLabel: '2.기초·덱',
    title: '2단계 · 기초·테라스·트리하우스',
    description: '바닥 타일, 기둥, 난간 발코니, 아치형 다리, 현관 반계단, 트리하우스 플랫폼을 자유롭게 연결합니다.',
  },
  {
    id: 3,
    shortLabel: '3.골조·정자',
    title: '3단계 · 골조·지붕·정자',
    description: '벽체, 박공벽, 아치 회랑벽, 천장, 모임지붕, 연결 계단, 숲속 정자 파빌리온을 조립해 입체 건축물을 세웁니다.',
  },
  {
    id: 4,
    shortLabel: '4.문·창·외부',
    title: '4단계 · 문·대문·창문 마감',
    description: '투명 유리창, 덧문 창, 출입구, 여닫이 문, 울타리 쪽문, 대형 양개 대문을 설치하고 자재와 색상을 마감합니다.',
  },
  {
    id: 5,
    shortLabel: '5.가구·정원',
    title: '5단계 · 가구·농사·요리·제작대',
    description: '원목 2·석재 3 제작대와 요리 조리대, 농사 경작 토지, 침대·소파·벽난로·정원 석등으로 집과 텃밭을 완성하세요.',
  },
  {
    id: 6,
    shortLabel: '6.확장·개조',
    title: '6단계 · 확장 및 업그레이드',
    description: '설치된 부품을 선택해 복사, 이동, 자재 업그레이드 및 색상 일괄 변경으로 건축물을 증축합니다.',
  },
];

export type HousingEdge = 'n' | 'e' | 's' | 'w';

export type HousingMaterial = 'wood' | 'forest_log' | 'stone' | 'half_timber' | 'iron_fort';

export type HousingColorId =
  | 'natural'
  | 'ivory'
  | 'terracotta'
  | 'cedar'
  | 'sage'
  | 'cobalt'
  | 'charcoal'
  | 'ochre';

export interface HousingColorSpec {
  id: HousingColorId;
  label: string;
  swatchHex: string;
  tintHex: number; // ignored when id === 'natural'
  roofHex: number;
}

export const HOUSING_COLORS: HousingColorSpec[] = [
  { id: 'natural', label: '자재 원색', swatchHex: '#d6c7b2', tintHex: 0xffffff, roofHex: 0xffffff },
  { id: 'ivory', label: '크림 아이보리', swatchHex: '#f3ebd8', tintHex: 0xf4ecd9, roofHex: 0xd4be9a },
  { id: 'terracotta', label: '테라코타 적토', swatchHex: '#c96348', tintHex: 0xd47157, roofHex: 0xb54830 },
  { id: 'cedar', label: '체스넛 브라운', swatchHex: '#8d5734', tintHex: 0x99613d, roofHex: 0x6f4124 },
  { id: 'sage', label: '세이지 그린', swatchHex: '#6f997a', tintHex: 0x7ba685, roofHex: 0x4d7357 },
  { id: 'cobalt', label: '로열 코발트', swatchHex: '#4a73a8', tintHex: 0x5c85ba, roofHex: 0x385a8a },
  { id: 'charcoal', label: '슬레이트 차콜', swatchHex: '#525e6e', tintHex: 0x5b6778, roofHex: 0x3b4554 },
  { id: 'ochre', label: '선셋 골드', swatchHex: '#d4a23e', tintHex: 0xdeb04e, roofHex: 0xb38228 },
];

export interface HousingMaterialSpec {
  id: HousingMaterial;
  label: string;
  shortLabel: string;
  swatchHex: string;
  accentHex: string;
  baseDurability: number;
  description: string;
}

export const HOUSING_MATERIALS: HousingMaterialSpec[] = [
  {
    id: 'wood',
    label: '원목 목조',
    shortLabel: '원목',
    swatchHex: '#9f6e3f',
    accentHex: '#634124',
    baseDurability: 120,
    description: '채집한 원목으로 빠르게 연결하는 따뜻한 목조 건축 자재 (내구도 120)',
  },
  {
    id: 'forest_log',
    label: '이끼 통나무',
    shortLabel: '숲통나무',
    swatchHex: '#5a7c50',
    accentHex: '#4b3621',
    baseDurability: 220,
    description: '통나무와 이끼 낀 숲속 석재·청록 너와지붕이 어우러진 자연친화 산장 자재 (내구도 220)',
  },
  {
    id: 'stone',
    label: '화강암 석조',
    shortLabel: '석재',
    swatchHex: '#8d949c',
    accentHex: '#5c646d',
    baseDurability: 260,
    description: '단단한 석재 블록을 쌓아 올리는 중후한 석조 자재 (내구도 260)',
  },
  {
    id: 'half_timber',
    label: '목석 하프팀버',
    shortLabel: '목석',
    swatchHex: '#e6d9c2',
    accentHex: '#b85239',
    baseDurability: 360,
    description: '원목 뼈대와 회반죽·기와가 어우러진 전통 양식 (내구도 360)',
  },
  {
    id: 'iron_fort',
    label: '강철 요새석',
    shortLabel: '강철',
    swatchHex: '#4b5d75',
    accentHex: '#2f3d52',
    baseDurability: 540,
    description: '석재와 철광석을 보강한 견고한 성채 건축 자재 (내구도 540)',
  },
];

export function getHousingPieceMaxDurability(
  kind: HousingKind,
  material: HousingMaterial,
): number {
  const matSpec = HOUSING_MATERIALS.find((m) => m.id === material) ?? HOUSING_MATERIALS[0];
  let mult = 1.0;
  if (kind === 'fence' || kind === 'fence_gate') mult = 1.65;
  else if (kind === 'double_gate') mult = 1.5;
  else if (kind === 'pillar' || kind === 'wall' || kind === 'gable_wall') mult = 1.15;
  else if (kind === 'gazebo' || kind === 'treehouse_deck') mult = 1.3;
  else if (kind === 'half_wall' || kind === 'arch_wall') mult = 0.85;
  else if (kind === 'door' || kind === 'doorway' || kind === 'window_wall' || kind === 'shutter_window') mult = 1.0;
  else if (
    kind === 'floor' ||
    kind === 'balcony' ||
    kind === 'porch_stairs' ||
    kind === 'bridge_deck' ||
    kind === 'ceiling' ||
    kind === 'flat_roof' ||
    kind === 'roof' ||
    kind === 'hip_roof' ||
    kind === 'stairs'
  ) {
    mult = 0.95;
  } else if (kind === 'farm_plot' || kind === 'cooking_counter' || kind === 'workbench') {
    mult = 0.85;
  } else {
    mult = 0.65;
  }
  return Math.round(matSpec.baseDurability * mult);
}

export function getHousingRepairCost(material: HousingMaterial): Partial<Inventory> {
  if (material === 'iron_fort') return { iron: 1 };
  if (material === 'stone' || material === 'half_timber') return { stone: 1 };
  return { wood: 1 };
}

export interface HousingBlueprintSpec {
  kind: HousingKind;
  name: string;
  shortName: string;
  slotType: HousingSlotType;
  stage: HousingStageId;
  categoryLabel: string;
  description: string;
  baseWeight: number;
}

export const HOUSING_CATALOG: HousingBlueprintSpec[] = [
  // ---- STAGE 2: FOUNDATION & DECKS ----
  {
    kind: 'floor',
    name: '바닥 타일',
    shortName: '바닥',
    slotType: 'cell',
    stage: 2,
    categoryLabel: '기초 · 바닥',
    description: '지면 경사에 맞춰 기둥이 자동 조절되는 3×3m 연결 바닥 타일입니다.',
    baseWeight: 1,
  },
  {
    kind: 'balcony',
    name: '난간 발코니 덱',
    shortName: '발코니',
    slotType: 'cell',
    stage: 2,
    categoryLabel: '기초 · 테라스 덱',
    description: '전면에 목조/석조 난간이 달린 야외 테라스·베란다 바닥입니다. 위를 자유롭게 걸을 수 있습니다.',
    baseWeight: 1,
  },
  {
    kind: 'porch_stairs',
    name: '현관 반계단',
    shortName: '반계단',
    slotType: 'cell',
    stage: 2,
    categoryLabel: '기초 · 현관 계단',
    description: '낮은 바닥이나 베란다(반층 높이)로 부드럽게 올라가는 넓은 6단 현관 계단입니다.',
    baseWeight: 1,
  },
  {
    kind: 'bridge_deck',
    name: '아치형 다리 덱',
    shortName: '나무다리',
    slotType: 'cell',
    stage: 2,
    categoryLabel: '기초 · 연결 교량',
    description: '좌우 난간과 완만한 아치 곡선이 들어간 보행 다리입니다. 물가·숲길·테라스 연결에 좋습니다.',
    baseWeight: 2,
  },
  {
    kind: 'treehouse_deck',
    name: '트리하우스 플랫폼',
    shortName: '트리덱',
    slotType: 'cell',
    stage: 2,
    categoryLabel: '기초 · 숲속 트리하우스',
    description: '4개의 거목 줄기와 굵은 기둥 위에 세워진 고상식 숲속 전망 덱입니다. 계단으로 올라갈 수 있습니다.',
    baseWeight: 3,
  },
  {
    kind: 'pillar',
    name: '기둥',
    shortName: '기둥',
    slotType: 'corner',
    stage: 2,
    categoryLabel: '기초 · 지지 기둥',
    description: '타일 모서리에 세우는 지지 기둥입니다. 기둥 위에도 기둥·천장·지붕을 자유롭게 올릴 수 있습니다.',
    baseWeight: 1,
  },
  {
    kind: 'fence',
    name: '방어 울타리',
    shortName: '울타리',
    slotType: 'edge',
    stage: 2,
    categoryLabel: '기초 · 고내구 방어벽',
    description: '몬스터의 침입을 차단하는 강화 울타리입니다. 일반 벽체보다 훨씬 높은 내구도(1.65배)를 지닙니다.',
    baseWeight: 1,
  },
  // ---- STAGE 3: FRAME, ROOFS & GAZEBO ----
  {
    kind: 'wall',
    name: '벽 타일',
    shortName: '벽',
    slotType: 'edge',
    stage: 3,
    categoryLabel: '골조 · 벽체',
    description: '타일 테두리에 스냅되며, 기존 벽 위에 조준하면 별도 층 설정 없이 바로 위로 증설됩니다.',
    baseWeight: 1,
  },
  {
    kind: 'half_wall',
    name: '반벽 (1/2 벽면)',
    shortName: '반벽',
    slotType: 'edge',
    stage: 3,
    categoryLabel: '골조 · 낮은 반벽',
    description: '일반 벽면의 절반 높이(1.35m) 작은 벽체입니다. 테라스 난간, 옥상 흉벽, 실내 칸막이·카운터로 활용하세요.',
    baseWeight: 1,
  },
  {
    kind: 'gable_wall',
    name: '삼각 박공벽',
    shortName: '박공벽',
    slotType: 'edge',
    stage: 3,
    categoryLabel: '골조 · 박공 벽체',
    description: '경사 지붕 측면 삼각형 틈을 깔끔하게 채워주는 목골 박공 벽체입니다.',
    baseWeight: 1,
  },
  {
    kind: 'arch_wall',
    name: '아치 회랑벽',
    shortName: '아치회랑',
    slotType: 'edge',
    stage: 3,
    categoryLabel: '골조 · 개방 아치',
    description: '넓은 반원형 아치 개구부가 뚫린 회랑 벽체입니다. 테라스나 정원 산책로 입구로 지나다닐 수 있습니다.',
    baseWeight: 1,
  },
  {
    kind: 'ceiling',
    name: '서까래 천장',
    shortName: '천장',
    slotType: 'cell',
    stage: 3,
    categoryLabel: '골조 · 실내 천장',
    description: '벽이나 기둥 위에 자동 연결되며 위층 바닥으로 걸어 다닐 수 있는 타일입니다.',
    baseWeight: 1,
  },
  {
    kind: 'flat_roof',
    name: '평면 천장 지붕',
    shortName: '평지붕',
    slotType: 'cell',
    stage: 3,
    categoryLabel: '골조 · 광폭 평지붕',
    description: '삼각 박공 없이 넓고 반듯하게 연결되는 평면 천장/옥상 구조물입니다. 대형 실내 천장 제작에 최적화되어 있습니다.',
    baseWeight: 1,
  },
  {
    kind: 'roof',
    name: '경사 지붕',
    shortName: '경사지붕',
    slotType: 'cell',
    stage: 3,
    categoryLabel: '골조 · 경사 지붕',
    description: '90° 또는 자유 회전해 이어 붙일 수 있는 아키에이지 스타일 경사 지붕 타일입니다.',
    baseWeight: 1,
  },
  {
    kind: 'hip_roof',
    name: '사각 모임지붕',
    shortName: '모임지붕',
    slotType: 'cell',
    stage: 3,
    categoryLabel: '골조 · 첨탑 지붕',
    description: '네 면이 중앙 첨탑으로 모이는 피라미드형 사각 지붕입니다. 단독 정자나 망루 지붕으로 완벽합니다.',
    baseWeight: 1,
  },
  {
    kind: 'gazebo',
    name: '숲속 정자 파빌리온',
    shortName: '숲정자',
    slotType: 'cell',
    stage: 3,
    categoryLabel: '골조 · 완성형 정자',
    description: '마루·4기둥·이중 지붕·내부 벤치가 일체형으로 지어지는 완성형 정자 쉼터입니다.',
    baseWeight: 3,
  },
  {
    kind: 'stairs',
    name: '연결 계단',
    shortName: '계단',
    slotType: 'cell',
    stage: 3,
    categoryLabel: '골조 · 계단',
    description: '바닥에서 위층 천장·테라스로 직접 걸어 올라갈 수 있는 계단입니다.',
    baseWeight: 2,
  },
  // ---- STAGE 4: EXTERIOR FINISH, GATES & WINDOWS ----
  {
    kind: 'doorway',
    name: '출입구 벽',
    shortName: '출입구',
    slotType: 'edge',
    stage: 4,
    categoryLabel: '외부마감 · 출입구',
    description: '문짝 없이 자유롭게 드나들 수 있는 아치 문틀형 개방 벽체입니다.',
    baseWeight: 1,
  },
  {
    kind: 'door',
    name: '여닫이 문',
    shortName: '문',
    slotType: 'edge',
    stage: 4,
    categoryLabel: '외부마감 · 문',
    description: 'F 키나 클릭으로 직접 열고 닫을 수 있는 경첩 여닫이 문과 문틀 세트입니다.',
    baseWeight: 1,
  },
  {
    kind: 'fence_gate',
    name: '울타리 쪽문',
    shortName: '울타리문',
    slotType: 'edge',
    stage: 4,
    categoryLabel: '외부마감 · 울타리 문',
    description: '방어 울타리와 자연스럽게 이어지며 F 키로 열고 닫을 수 있는 목장·정원용 경첩 쪽문입니다.',
    baseWeight: 1,
  },
  {
    kind: 'double_gate',
    name: '양개 대형 성문',
    shortName: '양개대문',
    slotType: 'edge',
    stage: 4,
    categoryLabel: '외부마감 · 대형 대문',
    description: '양쪽 문짝이 대칭으로 활짝 열리는 웅장한 아치형 2짝 대문입니다 (F 키·클릭 개폐).',
    baseWeight: 2,
  },
  {
    kind: 'window_wall',
    name: '투명 유리창 벽',
    shortName: '투명창',
    slotType: 'edge',
    stage: 4,
    categoryLabel: '외부마감 · 투명 창문',
    description: '바깥 풍경과 몬스터의 접근이 훤히 보이는 투명 강화 유리창 벽체입니다.',
    baseWeight: 1,
  },
  {
    kind: 'shutter_window',
    name: '덧문 꽃창 벽',
    shortName: '덧문창',
    slotType: 'edge',
    stage: 4,
    categoryLabel: '외부마감 · 산장 창문',
    description: '양옆 나무 덧문과 창틀 화분 상자가 달린 아늑한 숲속 산장풍 창문 벽입니다.',
    baseWeight: 1,
  },
  // ---- STAGE 5: INTERIOR & FOREST GARDEN ----
  {
    kind: 'bed',
    name: '원목 침대',
    shortName: '침대',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '인테리어 · 침구',
    description: '포근한 이불과 베개가 놓인 수제 원목 침대입니다. 색상을 바꿔 이불 톤을 꾸밀 수 있습니다.',
    baseWeight: 1,
  },
  {
    kind: 'chair',
    name: '원목 의자',
    shortName: '의자',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '인테리어 · 좌석',
    description: '쿠션 좌석이 올라간 등받이 원목 의자입니다. 테이블 주변에 자유 배치하세요.',
    baseWeight: 1,
  },
  {
    kind: 'sofa',
    name: '쿠션 소파',
    shortName: '소파',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '인테리어 · 거실 소파',
    description: '팔걸이와 푹신한 등 쿠션이 있는 2인용 거실 소파입니다.',
    baseWeight: 2,
  },
  {
    kind: 'table',
    name: '식탁 테이블',
    shortName: '테이블',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '인테리어 · 테이블',
    description: '테이블 러너와 촛대·머그컵이 올려진 아늑한 실내 원목 테이블입니다.',
    baseWeight: 1,
  },
  {
    kind: 'cabinet',
    name: '원목 수납장',
    shortName: '수납장',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '인테리어 · 수납',
    description: '황동 손잡이와 몰딩 장식이 들어간 2단 실내 수납장입니다.',
    baseWeight: 1,
  },
  {
    kind: 'bookshelf',
    name: '고서적 책장',
    shortName: '책장',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '인테리어 · 서재',
    description: '색색의 가죽 양장본과 양초·마법서가 꽂힌 4단 원목 책장입니다.',
    baseWeight: 2,
  },
  {
    kind: 'rug',
    name: '직조 러그 양탄자',
    shortName: '러그',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '인테리어 · 바닥 장식',
    description: '바닥 위를 포근하게 덮어주는 테두리 수술 달린 양탄자입니다. 위로 자유롭게 걸을 수 있습니다.',
    baseWeight: 1,
  },
  {
    kind: 'fireplace',
    name: '석조 벽난로',
    shortName: '벽난로',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '인테리어 · 난방/조명',
    description: '타오르는 장작과 굴뚝이 있는 석조 벽난로입니다. 밤이 되면 실내를 주황빛 불꽃으로 밝혀줍니다.',
    baseWeight: 2,
  },
  {
    kind: 'wall_torch',
    name: '벽걸이 횃불',
    shortName: '벽횃불',
    slotType: 'wall_fixture',
    stage: 5,
    categoryLabel: '인테리어 · 벽조명',
    description: '벽면에 부착하는 단조 횃불입니다. 밤이 되면 자동으로 불꽃이 켜지고 낮에는 꺼집니다.',
    baseWeight: 1,
  },
  {
    kind: 'banner',
    name: '벽걸이 문장 깃발',
    shortName: '벽깃발',
    slotType: 'wall_fixture',
    stage: 5,
    categoryLabel: '인테리어 · 벽장식',
    description: '벽면에 거는 황금 술 달린 직물 깃발입니다. 색상을 바꿔 길드·가문 문장처럼 꾸밀 수 있습니다.',
    baseWeight: 1,
  },
  {
    kind: 'ceiling_light',
    name: '천장 조명',
    shortName: '천장등',
    slotType: 'ceiling_fixture',
    stage: 5,
    categoryLabel: '인테리어 · 천장등',
    description: '천장이나 지붕 아래 매다는 샹들리에 조명입니다. 야간 실내를 넓고 따뜻하게 밝혀줍니다.',
    baseWeight: 1,
  },
  {
    kind: 'garden_lantern',
    name: '숲속 정원 석등',
    shortName: '정원등',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '조경 · 야외 조명',
    description: '전통 목석 지붕이 올라간 야외 정원 석등입니다. 해가 지면 자동으로 등불이 켜집니다.',
    baseWeight: 1,
  },
  {
    kind: 'planter',
    name: '꽃 정원 화단',
    shortName: '꽃화단',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '조경 · 식물/꽃',
    description: '야생화와 관목이 심어진 목조 화단 상자입니다. 집 입구·발코니·정원을 화사하게 꾸며줍니다.',
    baseWeight: 1,
  },
  {
    kind: 'campfire_pit',
    name: '야외 돌 화로 모닥불',
    shortName: '야외화로',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '조경 · 모닥불',
    description: '둥근 돌 테두리와 장작·철 삼발이가 놓인 야외 캠프 화로입니다. 야간에 은은한 모닥불빛을 비춥니다.',
    baseWeight: 1,
  },
  {
    kind: 'farm_plot',
    name: '농사 경작 토지',
    shortName: '농사토지',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '농사 · 경작지',
    description: '당근·산딸기·밀 씨앗을 심고 물을 주어 수확할 수 있는 비옥한 원목 틀 농사 토지입니다.',
    baseWeight: 1,
  },
  {
    kind: 'cooking_counter',
    name: '요리 조리대',
    shortName: '조리대',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '제작 · 요리 가구',
    description: '수확한 작물과 채집 식재료를 조합해 수프·잼·빵·스테이크를 조리하는 주방 조리대입니다. 캐내면 가방으로 회수됩니다.',
    baseWeight: 2,
  },
  {
    kind: 'workbench',
    name: '모험가 제작대',
    shortName: '제작대',
    slotType: 'furniture',
    stage: 5,
    categoryLabel: '제작 · 무기/방어구',
    description: '나무 2개와 돌 3개로 만드는 전용 제작대입니다. 무기·도구·방어구는 반드시 제작대에서만 제작할 수 있으며, 캐내면 가방에 보관됩니다.',
    baseWeight: 2,
  },
];

export function getHousingPieceCost(
  kind: HousingKind,
  material: HousingMaterial,
): Partial<Inventory> {
  if (kind === 'farm_plot') {
    return { wood: 2, stone: 1 };
  }
  if (kind === 'cooking_counter') {
    return { wood: 2, stone: 2 };
  }
  if (kind === 'workbench') {
    return { wood: 2, stone: 3 };
  }
  if (kind === 'half_wall' || kind === 'gable_wall') {
    if (material === 'iron_fort') return { stone: 1, iron: 1 };
    if (material === 'half_timber') return { wood: 1, stone: 1 };
    if (material === 'stone') return { stone: 1 };
    return { wood: 1 };
  }
  if (kind === 'wall_torch' || kind === 'banner' || kind === 'chair' || kind === 'rug' || kind === 'planter') {
    if (material === 'iron_fort' && kind === 'wall_torch') return { wood: 1, iron: 1 };
    return { wood: 1 };
  }
  if (kind === 'garden_lantern' || kind === 'campfire_pit') {
    return { wood: 1, stone: 1 };
  }
  if (kind === 'ceiling_light') {
    if (material === 'iron_fort') return { iron: 1 };
    return { wood: 1, stone: 1 };
  }
  if (kind === 'bed' || kind === 'sofa' || kind === 'cabinet' || kind === 'bookshelf') {
    return material === 'iron_fort' ? { wood: 1, iron: 1 } : { wood: 2 };
  }
  if (kind === 'table') {
    return material === 'stone' ? { stone: 1, wood: 1 } : { wood: 2 };
  }
  if (kind === 'fireplace') {
    return { stone: 2, wood: 1 };
  }
  if (kind === 'gazebo' || kind === 'treehouse_deck') {
    if (material === 'iron_fort') return { wood: 2, stone: 2, iron: 1 };
    if (material === 'stone' || material === 'half_timber') return { wood: 2, stone: 2 };
    return { wood: 3 };
  }
  const isHeavy = kind === 'stairs' || kind === 'bridge_deck' || kind === 'double_gate';
  switch (material) {
    case 'wood':
    case 'forest_log':
      return { wood: isHeavy ? 2 : 1 };
    case 'stone':
      return isHeavy ? { stone: 2, wood: 1 } : { stone: 1 };
    case 'half_timber':
      return isHeavy ? { wood: 2, stone: 2 } : { wood: 1, stone: 1 };
    case 'iron_fort':
      return isHeavy ? { stone: 2, iron: 2 } : { stone: 1, iron: 1 };
  }
}

export type HousingMode = 'off' | 'placing' | 'edit' | 'moving';

export interface PlacedHousingSnapshot {
  id: string;
  kind: HousingKind;
  name: string;
  material: HousingMaterial;
  color: HousingColorId;
  gx: number;
  gz: number;
  level: number;
  edge: HousingEdge | null;
  rotationStep: number; // 0..3 (90 deg increments)
  rotationY: number; // actual radians (supports free rotation)
  gridSnapped: boolean;
  heightOffset: number;
  baseY: number;
  x: number;
  z: number;
  isDoorOpen?: boolean;
  durability: number;
  maxDurability: number;
  farmSeed?: SeedId | null;
  farmProgress?: number;
  farmWatered?: boolean;
  ownerId?: string;
}

export interface HousingHudState {
  mode: HousingMode;
  activeStage: HousingStageId;
  selectedBlueprint: HousingKind;
  selectedMaterial: HousingMaterial;
  selectedColor: HousingColorId;
  gridSnap: boolean;
  freeRotate: boolean;
  heightOffset: number;
  previewValid: boolean;
  previewReason: string | null;
  previewSnapped: boolean;
  previewRotationDeg: number;
  previewLevel: number;
  placingFromInventory?: 'workbench' | 'cooking_counter' | null;
  selectedHouse: PlacedHousingSnapshot | null;
  placedCount: number;
  claimedPlotsCount: number;
  inClaimedPlot: boolean;
  canClaimPlotHere: boolean;
  claimPlotReason: string | null;
  inCompletedHouse: boolean;
  completedHouseRoomCount: number;
  damagedPieceCount: number;
}

export interface SaveMetaSummary {
  savedAt: number;
  worldTier: number;
  level: number;
  housingCount: number;
  playerClass?: PlayerClassId;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  category: WeaponCategory;
  specialtyLabel: string;
  description: string;
  treeDamage: number;
  rockDamage: number;
  monsterDamage: number;
  woodBonus: number;
  mineralBonus: number;
  swingSpeedMult: number;
  classId?: PlayerClassId; // undefined = universal gathering tool
  attackRange?: number;
  critBonus?: number;
  healOnHit?: number;
  cost: Partial<Inventory>;
}

export const WEAPONS_CATALOG: WeaponSpec[] = [
  // ---- UNIVERSAL GATHERING TOOLS ----
  {
    id: 'stone_axe',
    name: '석재 벌목 도끼',
    category: 'axe',
    specialtyLabel: '공용 벌목 특화',
    description: '화강암 날을 원목 자루에 묶은 도끼입니다. 나무 피해 2배 · 원목 +1 추가 획득.',
    treeDamage: 2,
    rockDamage: 1,
    monsterDamage: 16,
    woodBonus: 1,
    mineralBonus: 0,
    swingSpeedMult: 1.06,
    cost: { wood: 3, stone: 2 },
  },
  {
    id: 'stone_pickaxe',
    name: '석재 채광 곡괭이',
    category: 'pickaxe',
    specialtyLabel: '공용 채광 특화',
    description: '양날 석재 곡괭이입니다. 바위·광맥 피해 2배 · 석재/광석 +1 추가 획득.',
    treeDamage: 1,
    rockDamage: 2,
    monsterDamage: 15,
    woodBonus: 0,
    mineralBonus: 1,
    swingSpeedMult: 1.06,
    cost: { wood: 2, stone: 4 },
  },
  {
    id: 'iron_axe',
    name: '제련 강철 도끼',
    category: 'axe',
    specialtyLabel: '공용 고급 벌목',
    description: '철광석을 제련해 만든 날카로운 도끼입니다. 나무 피해 3배 · 원목 +2 추가 획득.',
    treeDamage: 3,
    rockDamage: 1,
    monsterDamage: 24,
    woodBonus: 2,
    mineralBonus: 0,
    swingSpeedMult: 1.18,
    cost: { wood: 4, stone: 2, iron: 3 },
  },
  {
    id: 'iron_pickaxe',
    name: '제련 강철 곡괭이',
    category: 'pickaxe',
    specialtyLabel: '공용 고급 채광',
    description: '강철로 단조한 전문 채광 곡괭이입니다. 바위·광맥 피해 3배 · 광물 +2 추가 획득.',
    treeDamage: 1,
    rockDamage: 3,
    monsterDamage: 22,
    woodBonus: 0,
    mineralBonus: 2,
    swingSpeedMult: 1.18,
    cost: { wood: 3, stone: 3, iron: 4 },
  },

  // ---- WARRIOR WEAPONS ----
  {
    id: 'crystal_sword',
    name: '수정 단검',
    category: 'sword',
    specialtyLabel: '전사 기본 무장',
    description: '가볍고 균형 잡힌 전사 기본 수정 검입니다. 야간에 은은한 청록 빛을 냅니다.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 16,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.04,
    classId: 'warrior',
    cost: {},
  },
  {
    id: 'hunter_blade',
    name: '야수 송곳니 장검',
    category: 'sword',
    specialtyLabel: '전사 사냥 특화',
    description: '몬스터 가죽으로 손잡이를 감싸고 송곳니를 단조한 사냥검입니다. 몬스터 피해 34.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 34,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.16,
    classId: 'warrior',
    cost: { wood: 2, stone: 2, leather: 3, fang: 2 },
  },
  {
    id: 'essence_battleaxe',
    name: '마력 정수 전투도끼',
    category: 'axe',
    specialtyLabel: '전사 사냥·벌목',
    description: '가죽과 마력 정수를 주입해 제련한 중형 전투도끼입니다. 몬스터 피해 44 · 나무 피해 3배.',
    treeDamage: 3,
    rockDamage: 2,
    monsterDamage: 44,
    woodBonus: 2,
    mineralBonus: 0,
    swingSpeedMult: 1.15,
    classId: 'warrior',
    cost: { wood: 3, iron: 2, leather: 4, essence: 3 },
  },
  {
    id: 'rune_greatsword',
    name: '룬 수정 대검',
    category: 'sword',
    specialtyLabel: '전사 전설 무장',
    description: '철·마력 수정·정수를 결합한 대검입니다. 몬스터 피해 58 · 모든 자원 +2 추가 획득.',
    treeDamage: 3,
    rockDamage: 3,
    monsterDamage: 58,
    woodBonus: 2,
    mineralBonus: 2,
    swingSpeedMult: 1.24,
    classId: 'warrior',
    cost: { wood: 5, stone: 4, iron: 4, crystal: 2, essence: 2 },
  },
  {
    id: 'flame_sword',
    name: '불검',
    category: 'sword',
    specialtyLabel: '불사조 전설 마검',
    description: '불사조의 영원한 화염을 담은 전설의 불검입니다. 불의 돌을 제련해 제작하며 막대한 화염 피해와 치명타를 줍니다.',
    treeDamage: 2,
    rockDamage: 2,
    monsterDamage: 68,
    woodBonus: 1,
    mineralBonus: 1,
    swingSpeedMult: 1.35,
    classId: 'warrior',
    attackRange: 4.8,
    critBonus: 0.25,
    cost: { flame_stone: 1, iron: 5, crystal: 4, essence: 4 },
  },

  // ---- ARCHER WEAPONS ----
  {
    id: 'recurve_bow',
    name: '사냥꾼 리커브 활',
    category: 'bow',
    specialtyLabel: '궁수 기본 활',
    description: '탄성이 뛰어난 흑단 리커브 활입니다. 원거리(11.5m) 화살 사격 · 치명타 +8%.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 17,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.12,
    classId: 'archer',
    attackRange: 11.5,
    critBonus: 0.08,
    cost: {},
  },
  {
    id: 'windstrider_bow',
    name: '질풍 장궁',
    category: 'bow',
    specialtyLabel: '궁수 고급 활',
    description: '송곳니 화살촉과 질풍 현을 엮은 명궁입니다. 원거리 피해 36 · 치명타 +14%.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 36,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.24,
    classId: 'archer',
    attackRange: 13.0,
    critBonus: 0.14,
    cost: { wood: 4, leather: 3, fang: 2 },
  },
  {
    id: 'azure_star_bow',
    name: '청룡 성궁',
    category: 'bow',
    specialtyLabel: '궁수 전설 활',
    description: '마력 수정으로 빚은 전설의 활입니다. 원거리 피해 56 · 초고속 연사 · 치명타 +22%.',
    treeDamage: 2,
    rockDamage: 2,
    monsterDamage: 56,
    woodBonus: 1,
    mineralBonus: 1,
    swingSpeedMult: 1.34,
    classId: 'archer',
    attackRange: 14.5,
    critBonus: 0.22,
    cost: { wood: 5, iron: 3, crystal: 3, essence: 3 },
  },

  // ---- HEALER WEAPONS ----
  {
    id: 'emerald_wing_staff',
    name: '에메랄드 날개 지팡이',
    category: 'staff',
    specialtyLabel: '힐러 기본 지팡이',
    description: '순백 날개와 에메랄드 보석이 빛나는 치유사의 지팡이입니다. 원거리 성광 공격 · 적중 시 HP +3 회복.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 15,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.08,
    classId: 'healer',
    attackRange: 10.5,
    healOnHit: 3,
    cost: {},
  },
  {
    id: 'sanctuary_staff',
    name: '성역의 치유 지팡이',
    category: 'staff',
    specialtyLabel: '힐러 고급 지팡이',
    description: '성스러운 마력 정수를 담은 지팡이입니다. 원거리 피해 32 · 적중 시 HP +6 회복.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 32,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.18,
    classId: 'healer',
    attackRange: 11.8,
    healOnHit: 6,
    cost: { wood: 3, stone: 2, essence: 3, leather: 2 },
  },
  {
    id: 'seraphic_staff',
    name: '세라핌 성광 지팡이',
    category: 'staff',
    specialtyLabel: '힐러 전설 지팡이',
    description: '천사의 축복이 깃든 성광 지팡이입니다. 원거리 피해 50 · 적중 시 HP +10 회복.',
    treeDamage: 2,
    rockDamage: 2,
    monsterDamage: 50,
    woodBonus: 1,
    mineralBonus: 1,
    swingSpeedMult: 1.26,
    classId: 'healer',
    attackRange: 13.0,
    healOnHit: 10,
    cost: { wood: 4, iron: 3, crystal: 3, essence: 4 },
  },

  // ---- MAGE WEAPONS ----
  {
    id: 'crystal_wand',
    name: '푸른 수정 마법봉',
    category: 'wand',
    specialtyLabel: '마법사 기본 마법봉',
    description: '푸른 수정 결정이 박힌 원목 마법봉입니다. 원거리(11.8m) 비전 구체 발사.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 19,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.1,
    classId: 'mage',
    attackRange: 11.8,
    critBonus: 0.06,
    cost: {},
  },
  {
    id: 'amethyst_wand',
    name: '자수정 비전 지팡이',
    category: 'wand',
    specialtyLabel: '마법사 고급 마법봉',
    description: '자수정 코어로 주문 위력을 증폭시킨 지팡이입니다. 원거리 피해 40 · 치명타 +12%.',
    treeDamage: 1,
    rockDamage: 2,
    monsterDamage: 40,
    woodBonus: 0,
    mineralBonus: 1,
    swingSpeedMult: 1.2,
    classId: 'mage',
    attackRange: 13.2,
    critBonus: 0.12,
    cost: { wood: 3, iron: 2, essence: 3, fang: 2 },
  },
  {
    id: 'astral_nova_staff',
    name: '별빛 대마도사 지팡이',
    category: 'wand',
    specialtyLabel: '마법사 전설 지팡이',
    description: '성좌의 마력이 응집된 대마도사의 지팡이입니다. 원거리 피해 62 · 치명타 +18%.',
    treeDamage: 2,
    rockDamage: 3,
    monsterDamage: 62,
    woodBonus: 1,
    mineralBonus: 2,
    swingSpeedMult: 1.28,
    classId: 'mage',
    attackRange: 14.8,
    critBonus: 0.18,
    cost: { wood: 4, crystal: 4, essence: 4, iron: 3 },
  },

  // ---- ROGUE WEAPONS ----
  {
    id: 'tactical_dagger',
    name: '전술 강철 단검',
    category: 'dagger',
    specialtyLabel: '도적 기본 단검',
    description: '가볍고 예리한 무광 흑철 전술 단검입니다. 초고속 공격 속도 · 치명타 +15%.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 16,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.32,
    classId: 'rogue',
    critBonus: 0.15,
    cost: {},
  },
  {
    id: 'viper_dagger',
    name: '맹독 쌍아 단검',
    category: 'dagger',
    specialtyLabel: '도적 고급 단검',
    description: '야수 송곳니와 독 정수를 결합한 암살 단검입니다. 초고속 연타 피해 34 · 치명타 +22%.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 34,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.44,
    classId: 'rogue',
    critBonus: 0.22,
    cost: { iron: 2, leather: 3, fang: 3, essence: 1 },
  },
  {
    id: 'eclipse_dagger',
    name: '월식 그림자 단검',
    category: 'dagger',
    specialtyLabel: '도적 전설 단검',
    description: '푸른 룬 기운이 흐르는 암살자의 비검입니다. 극속 피해 54 · 치명타 +30%.',
    treeDamage: 2,
    rockDamage: 2,
    monsterDamage: 54,
    woodBonus: 1,
    mineralBonus: 1,
    swingSpeedMult: 1.56,
    classId: 'rogue',
    critBonus: 0.3,
    cost: { iron: 4, crystal: 3, fang: 4, essence: 3 },
  },

  // ---- MARTIAL ARTIST KNUCKLE WRAPS (BARE-HANDED) ----
  {
    id: 'cloth_wraps',
    name: '수련자 맨손 붕대',
    category: 'knuckles',
    specialtyLabel: '무도가 기본 맨손',
    description: '무기 없이 손목과 주먹에만 붕대를 감아 싸우는 기본 맨손 격투 스타일입니다. 초고속 펀치 연타 · 치명타 +12%.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 18,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.38,
    classId: 'martial_artist',
    critBonus: 0.12,
    cost: {},
  },
  {
    id: 'iron_knuckles',
    name: '강철 투기 완갑 붕대',
    category: 'knuckles',
    specialtyLabel: '무도가 고급 맨손',
    description: '가죽과 철심을 심은 맨손 격투 붕대입니다. 연타 피해 38 · 치명타 +18%.',
    treeDamage: 2,
    rockDamage: 2,
    monsterDamage: 38,
    woodBonus: 0,
    mineralBonus: 1,
    swingSpeedMult: 1.48,
    classId: 'martial_artist',
    critBonus: 0.18,
    cost: { leather: 3, iron: 2, fang: 2 },
  },
  {
    id: 'dragon_fist_wraps',
    name: '용권 파동 붕대',
    category: 'knuckles',
    specialtyLabel: '무도가 전설 맨손',
    description: '마력 정수가 주먹에 감겨 매 타격마다 충격파가 터지는 전설의 맨손 격투 붕대입니다. 피해 60 · 치명타 +26%.',
    treeDamage: 3,
    rockDamage: 3,
    monsterDamage: 60,
    woodBonus: 1,
    mineralBonus: 1,
    swingSpeedMult: 1.58,
    classId: 'martial_artist',
    critBonus: 0.26,
    cost: { iron: 4, crystal: 3, fang: 3, essence: 4 },
  },

  // ---- SPELLBLADE MAGIC SWORDS ----
  {
    id: 'arcane_rune_sword',
    name: '청휘 비전 룬검',
    category: 'sword',
    specialtyLabel: '마도사 기본 검마법',
    description: '푸른 룬 문자가 새겨진 마력 검입니다. 근접 참격과 함께 푸른 마법 검기 탄환을 동시 발사합니다.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 19,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.18,
    classId: 'spellblade',
    attackRange: 4.5,
    critBonus: 0.1,
    cost: {},
  },
  {
    id: 'astral_spellblade',
    name: '성좌 마도 장검',
    category: 'sword',
    specialtyLabel: '마도사 고급 검마법',
    description: '검신 전체에 청록 마력이 응집된 마도 장검입니다. 근·원거리 이중 검기 피해 40 · 치명타 +16%.',
    treeDamage: 2,
    rockDamage: 2,
    monsterDamage: 40,
    woodBonus: 1,
    mineralBonus: 0,
    swingSpeedMult: 1.26,
    classId: 'spellblade',
    attackRange: 5.5,
    critBonus: 0.16,
    cost: { iron: 3, leather: 2, essence: 3, fang: 2 },
  },
  {
    id: 'sovereign_magic_sword',
    name: '천공 창성 마검',
    category: 'sword',
    specialtyLabel: '마도사 전설 검마법',
    description: '마법과 검술이 완벽히 융합된 최상급 룬 마검입니다. 이중 검기 피해 64 · 치명타 +24%.',
    treeDamage: 3,
    rockDamage: 3,
    monsterDamage: 64,
    woodBonus: 2,
    mineralBonus: 2,
    swingSpeedMult: 1.34,
    classId: 'spellblade',
    attackRange: 6.5,
    critBonus: 0.24,
    cost: { iron: 4, crystal: 4, essence: 4, fang: 2 },
  },

  // ---- SUMMONER STAVES ----
  {
    id: 'soul_flame_staff',
    name: '영혼 불꽃 소환봉',
    category: 'staff',
    specialtyLabel: '소환사 기본 봉',
    description: '고목 가지 끝에 보라빛 영혼 불꽃이 일렁이는 소환사 기본 지팡이입니다. 처치·약화한 몬스터를 F키로 포획합니다.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 16,
    woodBonus: 0,
    mineralBonus: 0,
    swingSpeedMult: 1.1,
    classId: 'summoner',
    attackRange: 10.8,
    critBonus: 0.08,
    cost: {},
  },
  {
    id: 'phantom_pact_staff',
    name: '망령 계약의 지팡이',
    category: 'staff',
    specialtyLabel: '소환사 고급 봉',
    description: '소환수의 공격력을 강화하고 보라빛 영혼 탄환을 발사하는 계약의 봉입니다. 피해 35 · 소환수 위력 +20%.',
    treeDamage: 1,
    rockDamage: 1,
    monsterDamage: 35,
    woodBonus: 0,
    mineralBonus: 1,
    swingSpeedMult: 1.2,
    classId: 'summoner',
    attackRange: 12.2,
    critBonus: 0.12,
    cost: { wood: 3, fang: 2, essence: 3, leather: 2 },
  },
  {
    id: 'abyssal_sovereign_staff',
    name: '심연 지배자의 영혼봉',
    category: 'staff',
    specialtyLabel: '소환사 전설 봉',
    description: '망령들과 영혼이 공명하는 심연의 지팡이입니다. 피해 56 · 소환수 위력 +40% · 치명타 +18%.',
    treeDamage: 2,
    rockDamage: 2,
    monsterDamage: 56,
    woodBonus: 1,
    mineralBonus: 2,
    swingSpeedMult: 1.28,
    classId: 'summoner',
    attackRange: 13.6,
    critBonus: 0.18,
    cost: { wood: 4, crystal: 4, essence: 4, fang: 3 },
  },
];

export type NodeKind =
  | 'oak_tree'
  | 'pine_tree'
  | 'birch_tree'
  | 'granite_rock'
  | 'iron_vein'
  | 'crystal_cluster'
  | 'apple_tree'
  | 'berry_bush'
  | 'mushroom_patch'
  | 'wild_beehive'
  | 'coconut_palm'
  | 'cactus_pear'
  | 'carrot_patch'
  | 'workbench'
  | 'frontier_stone'
  | 'signpost'
  | 'trial_tower'
  | 'monster'
  | 'soul_wisp'
  | 'housing'
  | 'world_door'
  | 'cavern_exit';

export type ElementKind = 'water' | 'fire' | 'wind' | 'earth' | 'holy';

export interface ElementMeta {
  id: ElementKind;
  label: string;
  shortLabel: string;
  hex: string;
  bgHex: string;
}

export const ELEMENT_META: Record<ElementKind, ElementMeta> = {
  water: { id: 'water', label: '수(물)', shortLabel: '물', hex: '#38bdf8', bgHex: '#0c2c3d' },
  fire: { id: 'fire', label: '화(불)', shortLabel: '불', hex: '#fb7185', bgHex: '#3b151e' },
  wind: { id: 'wind', label: '풍(바람)', shortLabel: '바람', hex: '#34d399', bgHex: '#0e2f24' },
  earth: { id: 'earth', label: '토(대지)', shortLabel: '대지', hex: '#fbbf24', bgHex: '#35260c' },
  holy: { id: 'holy', label: '성(빛)', shortLabel: '빛', hex: '#fde047', bgHex: '#362f0f' },
};

export type SpiritRank = 'baby' | 'lesser' | 'mid' | 'high' | 'grand' | 'king';

export interface SpiritRankSpec {
  rank: SpiritRank;
  prefix: string;
  scale: number;
  hpMult: number;
  atkMult: number;
  isBoss: boolean;
  expMult: number;
}

export const SPIRIT_RANK_META: Record<SpiritRank, SpiritRankSpec> = {
  baby: { rank: 'baby', prefix: '최하급 아기', scale: 0.72, hpMult: 0.72, atkMult: 0.75, isBoss: false, expMult: 0.85 },
  lesser: { rank: 'lesser', prefix: '하급', scale: 0.94, hpMult: 1.0, atkMult: 1.0, isBoss: false, expMult: 1.15 },
  mid: { rank: 'mid', prefix: '중급', scale: 1.18, hpMult: 1.55, atkMult: 1.32, isBoss: false, expMult: 1.65 },
  high: { rank: 'high', prefix: '상급', scale: 1.42, hpMult: 2.35, atkMult: 1.72, isBoss: false, expMult: 2.4 },
  grand: { rank: 'grand', prefix: '최상급', scale: 1.72, hpMult: 3.6, atkMult: 2.25, isBoss: false, expMult: 3.6 },
  king: { rank: 'king', prefix: '정령왕', scale: 2.35, hpMult: 9.5, atkMult: 3.2, isBoss: true, expMult: 9.0 },
};

export type MonsterSpecies =
  | 'meadow_boar'
  | 'forest_slime'
  | 'water_slime'
  | 'fire_slime'
  | 'wind_slime'
  | 'earth_slime'
  | 'water_spirit'
  | 'wind_spirit'
  | 'fire_spirit'
  | 'earth_spirit'
  | 'ember_wolf'
  | 'frost_wolf'
  | 'rock_mole'
  | 'coral_crab'
  | 'fire_bat'
  | 'gale_wolf'
  | 'night_skeleton'
  | 'night_wraith'
  | 'azure_dragon_boss'
  | 'white_tiger_boss'
  | 'vermilion_phoenix_boss'
  | 'black_tortoise_boss'
  | 'elder_tusk_boss'
  | 'alpha_frost_boss'
  | 'rune_golem_boss'
  | 'coastal_titan_boss'
  | 'wave_drop_boss';

export type SpawnEggId =
  | MonsterSpecies
  | 'water_spirit_king'
  | 'wind_spirit_king'
  | 'fire_spirit_king'
  | 'earth_spirit_king';

export interface SpawnEggSpec {
  id: SpawnEggId;
  species: MonsterSpecies;
  spiritRank?: SpiritRank;
  name: string;
  shortLabel: string;
  category: 'normal' | 'spirit' | 'boss';
  accentHex: string;
  secondaryHex: string;
  description: string;
}

export const SPAWN_EGGS_CATALOG: SpawnEggSpec[] = [
  // Regular & Elemental Wildlife Monsters
  { id: 'meadow_boar', species: 'meadow_boar', name: '초원 멧돼지 생성알', shortLabel: '멧돼지알', category: 'normal', accentHex: '#b45309', secondaryHex: '#fcd34d', description: '초원을 누비는 야생 멧돼지를 소환합니다.' },
  { id: 'forest_slime', species: 'forest_slime', name: '숲 슬라임 생성알', shortLabel: '숲슬라임알', category: 'normal', accentHex: '#22c55e', secondaryHex: '#bbf7d0', description: '통통 튀는 초원 숲 슬라임을 소환합니다.' },
  { id: 'water_slime', species: 'water_slime', name: '물 슬라임 생성알', shortLabel: '물슬라임알', category: 'normal', accentHex: '#0ea5e9', secondaryHex: '#bae6fd', description: '맑은 수분으로 이루어진 물 슬라임을 소환합니다.' },
  { id: 'fire_slime', species: 'fire_slime', name: '불 슬라임 생성알', shortLabel: '불슬라임알', category: 'normal', accentHex: '#ef4444', secondaryHex: '#fde047', description: '뜨거운 불꽃을 품은 불 슬라임을 소환합니다.' },
  { id: 'wind_slime', species: 'wind_slime', name: '바람 슬라임 생성알', shortLabel: '바람슬라임', category: 'normal', accentHex: '#10b981', secondaryHex: '#a7f3d0', description: '민첩한 질풍의 바람 슬라임을 소환합니다.' },
  { id: 'earth_slime', species: 'earth_slime', name: '대지 슬라임 생성알', shortLabel: '대지슬라임', category: 'normal', accentHex: '#d97706', secondaryHex: '#fde68a', description: '단단한 암석 결정 대지 슬라임을 소환합니다.' },
  { id: 'ember_wolf', species: 'ember_wolf', name: '화염 늑대 생성알', shortLabel: '화염늑대알', category: 'normal', accentHex: '#f97316', secondaryHex: '#fecaca', description: '화산 지대의 사나운 화염 늑대를 소환합니다.' },
  { id: 'frost_wolf', species: 'frost_wolf', name: '서리 늑대 생성알', shortLabel: '서리늑대알', category: 'normal', accentHex: '#38bdf8', secondaryHex: '#e0f2fe', description: '차가운 서리 송곳니를 지닌 서리 늑대를 소환합니다.' },
  { id: 'rock_mole', species: 'rock_mole', name: '바위 두더지 생성알', shortLabel: '바위두더지', category: 'normal', accentHex: '#d97706', secondaryHex: '#a8a29e', description: '드릴 코로 암반을 뚫는 사막의 바위 두더지를 소환합니다.' },
  { id: 'coral_crab', species: 'coral_crab', name: '산호 게 생성알', shortLabel: '산호게알', category: 'normal', accentHex: '#0284c7', secondaryHex: '#fb7185', description: '거대한 산호 집게발을 가진 해안 산호 게를 소환합니다.' },
  { id: 'fire_bat', species: 'fire_bat', name: '화염 박쥐 생성알', shortLabel: '화염박쥐알', category: 'normal', accentHex: '#ea580c', secondaryHex: '#fde047', description: '불꽃 날개로 활강하는 화산의 화염 박쥐를 소환합니다.' },
  { id: 'gale_wolf', species: 'gale_wolf', name: '돌풍 늑대 생성알', shortLabel: '돌풍늑대알', category: 'normal', accentHex: '#38bdf8', secondaryHex: '#e2e8f0', description: '질풍의 갈기를 두른 바람 계곡의 돌풍 늑대를 소환합니다.' },
  { id: 'night_skeleton', species: 'night_skeleton', name: '해골 기사 생성알', shortLabel: '해골기사알', category: 'normal', accentHex: '#94a3b8', secondaryHex: '#f8fafc', description: '야간 언데드 해골 기사를 즉시 소환합니다.' },
  { id: 'night_wraith', species: 'night_wraith', name: '심연 망령 생성알', shortLabel: '심연망령알', category: 'normal', accentHex: '#a855f7', secondaryHex: '#e9d5ff', description: '푸른 영혼 불꽃을 두른 심연 망령을 소환합니다.' },

  // 4 Elemental Spirits & Spirit Kings
  { id: 'water_spirit', species: 'water_spirit', spiritRank: 'mid', name: '물 정령 생성알', shortLabel: '물정령알', category: 'spirit', accentHex: '#38bdf8', secondaryHex: '#cffafe', description: '동부 바다의 중급 물 정령을 소환합니다.' },
  { id: 'wind_spirit', species: 'wind_spirit', spiritRank: 'mid', name: '바람 정령 생성알', shortLabel: '바람정령알', category: 'spirit', accentHex: '#34d399', secondaryHex: '#d1fae5', description: '서부 바람 계곡의 중급 바람 정령을 소환합니다.' },
  { id: 'fire_spirit', species: 'fire_spirit', spiritRank: 'mid', name: '불 정령 생성알', shortLabel: '불정령알', category: 'spirit', accentHex: '#fb7185', secondaryHex: '#fecdd3', description: '남부 화산의 중급 불 정령을 소환합니다.' },
  { id: 'earth_spirit', species: 'earth_spirit', spiritRank: 'mid', name: '대지 정령 생성알', shortLabel: '대지정령알', category: 'spirit', accentHex: '#fbbf24', secondaryHex: '#fef3c7', description: '북부 사막의 중급 대지 정령을 소환합니다.' },
  { id: 'water_spirit_king', species: 'water_spirit', spiritRank: 'king', name: '물의 정령왕 생성알', shortLabel: '물정령왕알', category: 'boss', accentHex: '#0284c7', secondaryHex: '#fde047', description: '동해의 지배자 물의 정령왕을 소환합니다.' },
  { id: 'wind_spirit_king', species: 'wind_spirit', spiritRank: 'king', name: '바람의 정령왕 생성알', shortLabel: '바람왕알', category: 'boss', accentHex: '#059669', secondaryHex: '#fde047', description: '대폭풍 계곡의 바람의 정령왕을 소환합니다.' },
  { id: 'fire_spirit_king', species: 'fire_spirit', spiritRank: 'king', name: '불의 정령왕 생성알', shortLabel: '불정령왕알', category: 'boss', accentHex: '#dc2626', secondaryHex: '#fde047', description: '대용암 칼데라의 불의 정령왕을 소환합니다.' },
  { id: 'earth_spirit_king', species: 'earth_spirit', spiritRank: 'king', name: '대지의 정령왕 생성알', shortLabel: '대지왕알', category: 'boss', accentHex: '#d97706', secondaryHex: '#fde047', description: '황금 대사막의 대지의 정령왕을 소환합니다.' },

  // 4 Guardian & Regional Bosses
  { id: 'azure_dragon_boss', species: 'azure_dragon_boss', name: '동방 청룡 생성알', shortLabel: '청룡알', category: 'boss', accentHex: '#06b6d4', secondaryHex: '#fef08a', description: '동방 수호신 청룡 보스를 소환합니다.' },
  { id: 'white_tiger_boss', species: 'white_tiger_boss', name: '서방 백호 생성알', shortLabel: '백호알', category: 'boss', accentHex: '#e2e8f0', secondaryHex: '#38bdf8', description: '서방 수호신 백호 보스를 소환합니다.' },
  { id: 'vermilion_phoenix_boss', species: 'vermilion_phoenix_boss', name: '남방 주작 생성알', shortLabel: '주작알', category: 'boss', accentHex: '#f43f5e', secondaryHex: '#fbbf24', description: '남방 수호신 주작 보스를 소환합니다.' },
  { id: 'black_tortoise_boss', species: 'black_tortoise_boss', name: '북방 현무 생성알', shortLabel: '현무알', category: 'boss', accentHex: '#64748b', secondaryHex: '#34d399', description: '북방 수호신 현무 보스를 소환합니다.' },
  { id: 'elder_tusk_boss', species: 'elder_tusk_boss', name: '대지 멧돼지 보스 생성알', shortLabel: '거대돼지알', category: 'boss', accentHex: '#92400e', secondaryHex: '#f59e0b', description: '거대한 엄니를 지닌 대지 멧돼지 보스를 소환합니다.' },
  { id: 'alpha_frost_boss', species: 'alpha_frost_boss', name: '알파 서리늑대 생성알', shortLabel: '알파늑대알', category: 'boss', accentHex: '#2563eb', secondaryHex: '#bae6fd', description: '혹한의 군주 알파 서리늑대 보스를 소환합니다.' },
  { id: 'rune_golem_boss', species: 'rune_golem_boss', name: '룬 거신 생성알', shortLabel: '룬거신알', category: 'boss', accentHex: '#0ea5e9', secondaryHex: '#facc15', description: '고대 룬 석상 거신 보스를 소환합니다.' },
  { id: 'coastal_titan_boss', species: 'coastal_titan_boss', name: '해안 타이탄 생성알', shortLabel: '타이탄알', category: 'boss', accentHex: '#0d9488', secondaryHex: '#67e8f9', description: '심해 거갑 해안 타이탄 보스를 소환합니다.' },
  { id: 'wave_drop_boss', species: 'wave_drop_boss', name: '웨이브 드롭 생성알', shortLabel: '웨이브드롭', category: 'boss', accentHex: '#0284c7', secondaryHex: '#a5f3fc', description: '폭포의 수호자 웨이브 드롭 보스를 소환합니다.' },
];

export function getMonsterElementProfile(species: MonsterSpecies): {
  element: ElementKind;
  weakness: ElementKind;
} {
  switch (species) {
    case 'water_slime':
    case 'water_spirit':
    case 'coral_crab':
    case 'azure_dragon_boss':
    case 'coastal_titan_boss':
    case 'frost_wolf':
    case 'alpha_frost_boss':
    case 'wave_drop_boss':
      return { element: 'water', weakness: 'earth' };
    case 'fire_slime':
    case 'fire_spirit':
    case 'ember_wolf':
    case 'fire_bat':
    case 'vermilion_phoenix_boss':
      return { element: 'fire', weakness: 'water' };
    case 'wind_slime':
    case 'wind_spirit':
    case 'gale_wolf':
    case 'white_tiger_boss':
    case 'forest_slime':
      return { element: 'wind', weakness: 'fire' };
    case 'earth_slime':
    case 'earth_spirit':
    case 'meadow_boar':
    case 'rock_mole':
    case 'elder_tusk_boss':
    case 'black_tortoise_boss':
    case 'rune_golem_boss':
      return { element: 'earth', weakness: 'wind' };
    case 'night_skeleton':
    case 'night_wraith':
      return { element: 'earth', weakness: 'holy' };
    default:
      return { element: 'earth', weakness: 'fire' };
  }
}

export interface WaveDropPatternSpec {
  id: number;
  name: string;
  telegraphSec: number;
  damageMult: number;
  slowSec?: number;
  pullStrength?: number;
  colorHex: string;
}

export const WAVE_DROP_PATTERNS: WaveDropPatternSpec[] = [
  { id: 1, name: '포말 산탄 (부채꼴 물방울)', telegraphSec: 0.72, damageMult: 0.9, colorHex: '#38bdf8' },
  { id: 2, name: '파동 반지 (확장 수압 고리)', telegraphSec: 0.85, damageMult: 1.05, colorHex: '#22d3ee' },
  { id: 3, name: '간헐천 폭발 (발밑 물기둥)', telegraphSec: 0.95, damageMult: 1.25, colorHex: '#0ea5e9' },
  { id: 4, name: '수창 직사 (고속 관통 창)', telegraphSec: 0.65, damageMult: 1.15, colorHex: '#67e8f9' },
  { id: 5, name: '심연의 와류 (흡인 소용돌이)', telegraphSec: 0.9, damageMult: 0.85, pullStrength: 7.5, colorHex: '#0284c7' },
  { id: 6, name: '거품 감옥 (이동 둔화 수포)', telegraphSec: 0.8, damageMult: 0.95, slowSec: 2.2, colorHex: '#7dd3fc' },
  { id: 7, name: '폭포 낙하 (수직 낙수 강타)', telegraphSec: 1.0, damageMult: 1.35, colorHex: '#0369a1' },
  { id: 8, name: '냉수 분무 (빙결 안개 확산)', telegraphSec: 0.78, damageMult: 0.92, slowSec: 2.6, colorHex: '#bae6fd' },
  { id: 9, name: '나선 해류 (회전 8연속 수탄)', telegraphSec: 0.7, damageMult: 0.82, colorHex: '#2dd4bf' },
  { id: 10, name: '쌍조 파도 (연속 2단 해일)', telegraphSec: 0.88, damageMult: 1.12, colorHex: '#38bdf8' },
  { id: 11, name: '십자 수류빔 (4방향 레이저)', telegraphSec: 0.96, damageMult: 1.3, colorHex: '#06b6d4' },
  { id: 12, name: '집중 호우 (다중 낙하 물폭탄)', telegraphSec: 0.92, damageMult: 1.05, colorHex: '#60a5fa' },
  { id: 13, name: '수면 반사파 (시간차 이중파)', telegraphSec: 0.86, damageMult: 1.08, colorHex: '#a5f3fc' },
  { id: 14, name: '심연의 포효 (근접 수압 붕괴)', telegraphSec: 0.82, damageMult: 1.28, colorHex: '#1d4ed8' },
  { id: 15, name: '급류 돌진 (고속 물보라 돌격)', telegraphSec: 0.75, damageMult: 1.32, colorHex: '#0ea5e9' },
  { id: 16, name: '삼각 수맥진 (3연쇄 간헐천)', telegraphSec: 0.98, damageMult: 1.18, colorHex: '#22d3ee' },
  { id: 17, name: '물안개 기습 (분산 기습 탄막)', telegraphSec: 0.68, damageMult: 0.94, colorHex: '#93c5fd' },
  { id: 18, name: '수핵 위성 회전 (공전 방출구)', telegraphSec: 0.76, damageMult: 0.96, colorHex: '#67e8f9' },
  { id: 19, name: '격류 연타 (5연발 고압 수포)', telegraphSec: 0.64, damageMult: 0.78, colorHex: '#0284c7' },
  { id: 20, name: '심해 수압 (수축형 중력 압축)', telegraphSec: 1.05, damageMult: 1.24, pullStrength: 6.0, colorHex: '#1e40af' },
  { id: 21, name: '무지개 포물선 (고각 수폭탄)', telegraphSec: 0.84, damageMult: 1.06, colorHex: '#34d399' },
  { id: 22, name: '밀려오는 해일벽 (전진 파도벽)', telegraphSec: 0.94, damageMult: 1.26, colorHex: '#0ea5e9' },
  { id: 23, name: 'X자 수격광선 (대각 4갈래 빔)', telegraphSec: 0.96, damageMult: 1.32, colorHex: '#38bdf8' },
  { id: 24, name: '아쿠아 노바 (12갈래 전방위)', telegraphSec: 0.88, damageMult: 1.12, colorHex: '#22d3ee' },
  { id: 25, name: '대소용돌이의 눈 (흡인+간헐천)', telegraphSec: 1.1, damageMult: 1.28, pullStrength: 8.5, colorHex: '#0369a1' },
  { id: 26, name: '폭포의 심판 (추적 6연쇄 기둥)', telegraphSec: 1.05, damageMult: 1.22, colorHex: '#7dd3fc' },
  { id: 27, name: '태초의 대쓰나미 (궁극 3단 해일)', telegraphSec: 1.25, damageMult: 1.55, colorHex: '#67e8f9' },
];

export type WarriorSkillId = 'whirlwind' | 'vanguard_dash' | 'earthbreaker' | 'warcry';
export type ExtraSkillId = 'tidal_slash' | 'abyssal_vortex';
export type SummonSkillId = `summon:${MonsterSpecies}`;
export type MonsterSkillCastId = `mobskill:${MonsterSpecies}:0` | `mobskill:${MonsterSpecies}:1`;
export type AnySkillId = WarriorSkillId | ExtraSkillId | SummonSkillId;

export function isSummonSkillId(id: string): id is SummonSkillId {
  return typeof id === 'string' && id.startsWith('summon:');
}

export function getSummonSpeciesFromSkillId(id: string): MonsterSpecies | null {
  if (!isSummonSkillId(id)) return null;
  return id.slice('summon:'.length) as MonsterSpecies;
}

export type MonsterSkillKind = 'aoe' | 'dash' | 'projectile' | 'buff_heal' | 'vortex';

export interface MonsterSkillMeta {
  index: 0 | 1;
  name: string;
  shortName: string;
  description: string;
  cooldown: number;
  staminaCost: number;
  damageMult: number;
  radius: number;
  kind: MonsterSkillKind;
  element: ElementKind;
  accentHex: string;
}

export const MONSTER_SUMMON_SKILLS: Record<MonsterSpecies, [MonsterSkillMeta, MonsterSkillMeta]> = {
  meadow_boar: [
    { index: 0, name: '멧돼지 야생 돌격', shortName: '야생돌격', description: '소환된 멧돼지가 적에게 맹렬히 돌진해 들이받고 기절시킵니다.', cooldown: 4.5, staminaCost: 12, damageMult: 1.75, radius: 3.4, kind: 'dash', element: 'earth', accentHex: '#d97706' },
    { index: 1, name: '대지 발구르기', shortName: '발구르기', description: '소환된 멧돼지가 발을 강하게 굴러 충격파로 주변 적을 밀쳐냅니다.', cooldown: 7.0, staminaCost: 18, damageMult: 2.1, radius: 4.6, kind: 'aoe', element: 'earth', accentHex: '#f59e0b' },
  ],
  forest_slime: [
    { index: 0, name: '숲 탄성 도약 강타', shortName: '탄성강타', description: '숲 슬라임이 높이 튀어 올라 주변 적에게 점액 충격파를 날립니다.', cooldown: 4.2, staminaCost: 10, damageMult: 1.65, radius: 4.0, kind: 'aoe', element: 'wind', accentHex: '#22c55e' },
    { index: 1, name: '신록 치유 포자', shortName: '치유포자', description: '숲 슬라임이 치유 포자를 터뜨려 주인의 체력을 회복하고 주변 적에게 피해를 줍니다.', cooldown: 8.5, staminaCost: 16, damageMult: 1.25, radius: 4.8, kind: 'buff_heal', element: 'wind', accentHex: '#4ade80' },
  ],
  water_slime: [
    { index: 0, name: '수포 연쇄 탄막', shortName: '수포탄막', description: '물 슬라임이 적을 향해 시원한 수압 물방울 3발을 연사합니다.', cooldown: 4.0, staminaCost: 12, damageMult: 1.7, radius: 8.5, kind: 'projectile', element: 'water', accentHex: '#0ea5e9' },
    { index: 1, name: '물결 파동 팽창', shortName: '물결파동', description: '물 슬라임이 커지며 수속성 물보라 고리를 퍼뜨려 적을 둔화시킵니다.', cooldown: 7.5, staminaCost: 16, damageMult: 2.0, radius: 4.8, kind: 'aoe', element: 'water', accentHex: '#38bdf8' },
  ],
  fire_slime: [
    { index: 0, name: '화염구 투척', shortName: '화염구', description: '불 슬라임이 작열하는 불덩이를 발사해 적을 태웁니다.', cooldown: 4.0, staminaCost: 12, damageMult: 1.8, radius: 8.5, kind: 'projectile', element: 'fire', accentHex: '#ef4444' },
    { index: 1, name: '마그마 분출', shortName: '마그마분출', description: '불 슬라임이 사방으로 용암 불꽃을 폭발시켜 광역 화염 피해를 입힙니다.', cooldown: 7.5, staminaCost: 18, damageMult: 2.25, radius: 4.8, kind: 'aoe', element: 'fire', accentHex: '#f97316' },
  ],
  wind_slime: [
    { index: 0, name: '질풍 회전 돌진', shortName: '질풍돌진', description: '바람 슬라임이 회오리를 감싸고 적을 향해 초고속으로 돌진합니다.', cooldown: 3.8, staminaCost: 10, damageMult: 1.7, radius: 3.6, kind: 'dash', element: 'wind', accentHex: '#10b981' },
    { index: 1, name: '폭풍 칼날 확산', shortName: '폭풍칼날', description: '바람 슬라임이 사방으로 날카로운 진공 바람 칼날을 방출합니다.', cooldown: 7.0, staminaCost: 16, damageMult: 2.05, radius: 5.2, kind: 'aoe', element: 'wind', accentHex: '#34d399' },
  ],
  earth_slime: [
    { index: 0, name: '암석 낙하 강타', shortName: '암석강타', description: '대지 슬라임이 몸을 굳혀 지면을 내리찍어 강력한 암석 충격을 줍니다.', cooldown: 4.8, staminaCost: 12, damageMult: 1.85, radius: 4.2, kind: 'aoe', element: 'earth', accentHex: '#d97706' },
    { index: 1, name: '대지 가시 솟구침', shortName: '대지가시', description: '대지 슬라임이 적을 끌어모은 뒤 단단한 수정 바위를 솟구치게 합니다.', cooldown: 8.0, staminaCost: 18, damageMult: 2.2, radius: 5.0, kind: 'vortex', element: 'earth', accentHex: '#fbbf24' },
  ],
  water_spirit: [
    { index: 0, name: '정령의 청류 창', shortName: '청류창', description: '물 정령이 고압 물의 창을 발사해 적을 꿰뚫습니다.', cooldown: 4.2, staminaCost: 14, damageMult: 1.95, radius: 10.5, kind: 'projectile', element: 'water', accentHex: '#38bdf8' },
    { index: 1, name: '해류 정화 소용돌이', shortName: '해류소용돌이', description: '물 정령이 푸른 물 소용돌이로 적을 몰아넣고 주인을 치유합니다.', cooldown: 8.2, staminaCost: 18, damageMult: 2.15, radius: 5.6, kind: 'buff_heal', element: 'water', accentHex: '#22d3ee' },
  ],
  wind_spirit: [
    { index: 0, name: '질풍 칼날 탄환', shortName: '질풍칼날', description: '바람 정령이 회전하는 3연속 바람 칼날을 적에게 날립니다.', cooldown: 3.8, staminaCost: 12, damageMult: 1.85, radius: 11.0, kind: 'projectile', element: 'wind', accentHex: '#34d399' },
    { index: 1, name: '태풍 와류 집결', shortName: '태풍와류', description: '바람 정령이 강력한 회오리를 소환해 주변 적을 한곳으로 끌어당깁니다.', cooldown: 7.8, staminaCost: 18, damageMult: 2.2, radius: 6.0, kind: 'vortex', element: 'wind', accentHex: '#6ee7b7' },
  ],
  fire_spirit: [
    { index: 0, name: '홍련 화염탄', shortName: '홍련화염', description: '불 정령이 폭발하는 홍련 화염 구체를 발사합니다.', cooldown: 4.2, staminaCost: 14, damageMult: 2.05, radius: 10.5, kind: 'projectile', element: 'fire', accentHex: '#fb7185' },
    { index: 1, name: '인페르노 플레어', shortName: '화염폭풍', description: '불 정령이 거대한 불꽃 고리를 폭발시켜 범위 내 적을 불태웁니다.', cooldown: 8.2, staminaCost: 20, damageMult: 2.5, radius: 5.6, kind: 'aoe', element: 'fire', accentHex: '#f43f5e' },
  ],
  earth_spirit: [
    { index: 0, name: '황금 사암 포탄', shortName: '사암포탄', description: '대지 정령이 무거운 황금 바위 탄환을 적에게 투척합니다.', cooldown: 4.6, staminaCost: 14, damageMult: 1.95, radius: 9.8, kind: 'projectile', element: 'earth', accentHex: '#fbbf24' },
    { index: 1, name: '모래폭풍 대진동', shortName: '모래진동', description: '대지 정령이 대지를 뒤흔들어 적을 끌어모으고 큰 피해를 줍니다.', cooldown: 8.5, staminaCost: 18, damageMult: 2.35, radius: 5.6, kind: 'vortex', element: 'earth', accentHex: '#f59e0b' },
  ],
  ember_wolf: [
    { index: 0, name: '화염 송곳니 돌진', shortName: '화염돌진', description: '화염 늑대가 불꽃을 휘감고 순식간에 적을 물어뜯습니다.', cooldown: 4.0, staminaCost: 12, damageMult: 1.9, radius: 3.8, kind: 'dash', element: 'fire', accentHex: '#f97316' },
    { index: 1, name: '불꽃 포효 파동', shortName: '불꽃포효', description: '화염 늑대가 하늘을 향해 포효하며 뜨거운 화염 파동을 터뜨립니다.', cooldown: 7.5, staminaCost: 16, damageMult: 2.25, radius: 5.0, kind: 'aoe', element: 'fire', accentHex: '#ef4444' },
  ],
  frost_wolf: [
    { index: 0, name: '서리 송곳니 습격', shortName: '서리습격', description: '서리 늑대가 빙결 발톱으로 적을 급습해 이동 속도를 늦춥니다.', cooldown: 4.0, staminaCost: 12, damageMult: 1.85, radius: 3.8, kind: 'dash', element: 'water', accentHex: '#38bdf8' },
    { index: 1, name: '혹한 빙결 포효', shortName: '빙결포효', description: '서리 늑대가 주변에 서리 파동을 일으켜 적을 얼어붙게 만듭니다.', cooldown: 7.6, staminaCost: 16, damageMult: 2.15, radius: 5.2, kind: 'aoe', element: 'water', accentHex: '#7dd3fc' },
  ],
  rock_mole: [
    { index: 0, name: '황금 드릴 돌진', shortName: '드릴돌진', description: '바위 두더지가 회전하는 드릴 코로 지면을 파고들며 적을 들이받습니다.', cooldown: 4.2, staminaCost: 12, damageMult: 1.9, radius: 3.8, kind: 'dash', element: 'earth', accentHex: '#d97706' },
    { index: 1, name: '암반 지진 파쇄', shortName: '암반지진', description: '바위 두더지가 강철 발톱으로 대지를 강타해 충격파를 일으킵니다.', cooldown: 7.4, staminaCost: 16, damageMult: 2.2, radius: 5.0, kind: 'aoe', element: 'earth', accentHex: '#f59e0b' },
  ],
  coral_crab: [
    { index: 0, name: '산호 집게 강타', shortName: '집게강타', description: '산호 게가 양쪽 거대 집게발을 교차로 내리쳐 적을 분쇄합니다.', cooldown: 4.2, staminaCost: 12, damageMult: 1.95, radius: 4.0, kind: 'aoe', element: 'water', accentHex: '#0284c7' },
    { index: 1, name: '해일 거품 방패', shortName: '해일방패', description: '산호 게가 수압 물거품을 폭발시켜 주변 적을 밀어내고 주인을 치유합니다.', cooldown: 8.0, staminaCost: 18, damageMult: 2.1, radius: 5.2, kind: 'buff_heal', element: 'water', accentHex: '#38bdf8' },
  ],
  fire_bat: [
    { index: 0, name: '화염 날개탄 연사', shortName: '날개탄막', description: '화염 박쥐가 날갯짓과 함께 뜨거운 불꽃 탄환을 3발 발사합니다.', cooldown: 3.9, staminaCost: 12, damageMult: 1.85, radius: 10.0, kind: 'projectile', element: 'fire', accentHex: '#ea580c' },
    { index: 1, name: '잿불 회오리 급강하', shortName: '잿불강하', description: '화염 박쥐가 불타는 날개로 적을 향해 선회 폭격을 가합니다.', cooldown: 7.5, staminaCost: 16, damageMult: 2.3, radius: 5.0, kind: 'aoe', element: 'fire', accentHex: '#f97316' },
  ],
  gale_wolf: [
    { index: 0, name: '질풍 늑대 습격', shortName: '질풍습격', description: '돌풍 늑대가 바람 갈기를 세우고 적을 향해 번개처럼 돌진합니다.', cooldown: 3.8, staminaCost: 12, damageMult: 1.92, radius: 4.2, kind: 'dash', element: 'wind', accentHex: '#38bdf8' },
    { index: 1, name: '폭풍 하울링 와류', shortName: '폭풍하울링', description: '돌풍 늑대가 바람의 포효로 주변 적을 끌어모으고 베어버립니다.', cooldown: 7.6, staminaCost: 18, damageMult: 2.25, radius: 5.8, kind: 'vortex', element: 'wind', accentHex: '#7dd3fc' },
  ],
  night_skeleton: [
    { index: 0, name: '해골 검기 일섬', shortName: '해골일섬', description: '해골 기사가 검은 검기를 휘두르며 적에게 맹돌진합니다.', cooldown: 4.2, staminaCost: 12, damageMult: 1.88, radius: 3.8, kind: 'dash', element: 'earth', accentHex: '#cbd5e1' },
    { index: 1, name: '망자의 방패 충격', shortName: '방패충격', description: '해골 기사가 뼈 방패로 지면을 내리찍어 충격파를 일으킵니다.', cooldown: 7.4, staminaCost: 16, damageMult: 2.2, radius: 4.8, kind: 'aoe', element: 'earth', accentHex: '#94a3b8' },
  ],
  night_wraith: [
    { index: 0, name: '심연의 낫 베기', shortName: '심연낫질', description: '심연 망령이 영혼 낫을 휘둘러 보라빛 암흑 칼날을 발사합니다.', cooldown: 4.2, staminaCost: 14, damageMult: 2.0, radius: 10.5, kind: 'projectile', element: 'holy', accentHex: '#a855f7' },
    { index: 1, name: '영혼 흡수 소용돌이', shortName: '영혼흡수', description: '심연 망령이 주변 적의 영혼을 빨아들여 피해를 주고 주인의 HP를 회복합니다.', cooldown: 8.5, staminaCost: 18, damageMult: 2.1, radius: 5.5, kind: 'buff_heal', element: 'holy', accentHex: '#e879f9' },
  ],
  azure_dragon_boss: [
    { index: 0, name: '청룡 뇌전 수류탄', shortName: '청룡뇌전', description: '소환된 청룡이 벼락이 깃든 푸른 용의 숨결을 전방에 발사합니다.', cooldown: 4.5, staminaCost: 15, damageMult: 2.25, radius: 12.0, kind: 'projectile', element: 'water', accentHex: '#06b6d4' },
    { index: 1, name: '동해 대파도 승천', shortName: '청룡승천', description: '소환된 청룡이 거대한 물 회오리를 일으켜 적을 휩씁니다.', cooldown: 9.0, staminaCost: 22, damageMult: 2.8, radius: 6.6, kind: 'vortex', element: 'water', accentHex: '#22d3ee' },
  ],
  white_tiger_boss: [
    { index: 0, name: '백호 섬광 질주', shortName: '백호질주', description: '소환된 백호가 전광석화처럼 적을 찢으며 돌진합니다.', cooldown: 4.0, staminaCost: 14, damageMult: 2.3, radius: 4.6, kind: 'dash', element: 'wind', accentHex: '#e2e8f0' },
    { index: 1, name: '서방 패왕 호효', shortName: '백호포효', description: '소환된 백호가 강렬한 질풍 포효로 주변 적을 분쇄합니다.', cooldown: 8.5, staminaCost: 20, damageMult: 2.7, radius: 6.2, kind: 'aoe', element: 'wind', accentHex: '#38bdf8' },
  ],
  vermilion_phoenix_boss: [
    { index: 0, name: '주작 홍염 날개탄', shortName: '주작홍염', description: '소환된 주작이 불타는 깃털 탄막을 퍼붓습니다.', cooldown: 4.2, staminaCost: 15, damageMult: 2.35, radius: 12.0, kind: 'projectile', element: 'fire', accentHex: '#f43f5e' },
    { index: 1, name: '태양 불사조 강림', shortName: '불사조폭발', description: '소환된 주작이 거대한 화염 폭발을 일으키고 주인을 회복시킵니다.', cooldown: 9.2, staminaCost: 22, damageMult: 2.75, radius: 6.5, kind: 'buff_heal', element: 'fire', accentHex: '#fbbf24' },
  ],
  black_tortoise_boss: [
    { index: 0, name: '현무 강철 돌진', shortName: '현무돌진', description: '소환된 현무가 난공불락의 등갑으로 적을 밀어붙입니다.', cooldown: 4.8, staminaCost: 14, damageMult: 2.15, radius: 4.5, kind: 'dash', element: 'earth', accentHex: '#64748b' },
    { index: 1, name: '북방 수호 결계진', shortName: '현무결계', description: '소환된 현무가 강력한 암석 파동과 함께 주인의 체력을 회복시킵니다.', cooldown: 9.0, staminaCost: 20, damageMult: 2.55, radius: 6.0, kind: 'buff_heal', element: 'earth', accentHex: '#34d399' },
  ],
  elder_tusk_boss: [
    { index: 0, name: '대지 엄니 난동', shortName: '엄니난동', description: '거대 멧돼지가 거대한 엄니로 전방 적을 맹렬히 들이받습니다.', cooldown: 4.6, staminaCost: 14, damageMult: 2.25, radius: 4.4, kind: 'dash', element: 'earth', accentHex: '#92400e' },
    { index: 1, name: '대지 붕괴 진동', shortName: '대지붕괴', description: '거대 멧돼지가 지반을 뒤흔드는 초강력 충격파를 방출합니다.', cooldown: 8.8, staminaCost: 20, damageMult: 2.65, radius: 6.2, kind: 'aoe', element: 'earth', accentHex: '#f59e0b' },
  ],
  alpha_frost_boss: [
    { index: 0, name: '혹한 제왕 돌격', shortName: '제왕돌격', description: '알파 서리늑대가 냉기 폭풍을 두르고 적을 습격합니다.', cooldown: 4.2, staminaCost: 14, damageMult: 2.25, radius: 4.5, kind: 'dash', element: 'water', accentHex: '#2563eb' },
    { index: 1, name: '만년설 빙결 폭풍', shortName: '빙결폭풍', description: '알파 서리늑대가 거대한 눈보라 소용돌이로 적을 몰아넣습니다.', cooldown: 8.6, staminaCost: 20, damageMult: 2.65, radius: 6.2, kind: 'vortex', element: 'water', accentHex: '#bae6fd' },
  ],
  rune_golem_boss: [
    { index: 0, name: '고대 룬 빔 발사', shortName: '룬빔발사', description: '룬 거신이 눈부신 푸른 마력 룬 탄환을 발사합니다.', cooldown: 4.6, staminaCost: 15, damageMult: 2.2, radius: 11.5, kind: 'projectile', element: 'earth', accentHex: '#0ea5e9' },
    { index: 1, name: '거신 대지 강타', shortName: '거신강타', description: '룬 거신이 양팔로 지면을 내리찍어 거대한 룬 충격파를 일으킵니다.', cooldown: 8.8, staminaCost: 20, damageMult: 2.7, radius: 6.4, kind: 'aoe', element: 'earth', accentHex: '#facc15' },
  ],
  coastal_titan_boss: [
    { index: 0, name: '타이탄 심해 물대포', shortName: '심해물대포', description: '해안 타이탄이 강력한 심해 수압 포탄을 적에게 발사합니다.', cooldown: 4.6, staminaCost: 15, damageMult: 2.25, radius: 11.5, kind: 'projectile', element: 'water', accentHex: '#0d9488' },
    { index: 1, name: '심해 대지진 해일', shortName: '심해해일', description: '해안 타이탄이 바다와 대지를 흔드는 거대 파동으로 적을 휩씁니다.', cooldown: 9.0, staminaCost: 22, damageMult: 2.75, radius: 6.5, kind: 'aoe', element: 'water', accentHex: '#67e8f9' },
  ],
  wave_drop_boss: [
    { index: 0, name: '폭포수 고압 탄막', shortName: '폭포탄막', description: '소환된 웨이브 드롭이 폭포의 수압 탄막을 전방에 퍼붓습니다.', cooldown: 4.2, staminaCost: 15, damageMult: 2.35, radius: 12.0, kind: 'projectile', element: 'water', accentHex: '#0284c7' },
    { index: 1, name: '웨이브 드롭 대쓰나미', shortName: '대쓰나미', description: '소환된 웨이브 드롭이 심연 와류와 쓰나미 폭발을 일으켜 적을 쓸어버립니다.', cooldown: 9.0, staminaCost: 22, damageMult: 2.9, radius: 6.8, kind: 'vortex', element: 'water', accentHex: '#67e8f9' },
  ],
};

export interface WarriorSkillSpec {
  id: AnySkillId;
  name: string;
  shortName: string;
  hotkey: string;
  description: string;
  staminaCost: number;
  baseCooldown: number;
  cooldownPerRank: number;
  baseDamageMult: number; // 0 for buff skills
  damageMultPerRank: number;
  baseRadius: number;
  radiusPerRank: number;
  maxRank: number;
  accentHex: string;
  element?: ElementKind;
  category?: 'class' | 'water';
}

export const CLASS_SKILLS_BY_CLASS: Record<PlayerClassId, WarriorSkillSpec[]> = {
  warrior: [
    {
      id: 'whirlwind',
      name: '회전 베기',
      shortName: '회전베기',
      hotkey: 'Q',
      description: '검기를 휘감고 360° 회전하며 주변 모든 적을 베어 넘깁니다.',
      staminaCost: 22,
      baseCooldown: 6.0,
      cooldownPerRank: 0.45,
      baseDamageMult: 1.75,
      damageMultPerRank: 0.3,
      baseRadius: 4.1,
      radiusPerRank: 0.3,
      maxRank: 5,
      accentHex: '#38bdf8',
    },
    {
      id: 'vanguard_dash',
      name: '전사의 돌진',
      shortName: '돌진찌르기',
      hotkey: 'E',
      description: '전방으로 빠르게 쇄도해 강력한 일격을 가하고 보스의 강타 시전을 차단합니다.',
      staminaCost: 20,
      baseCooldown: 7.5,
      cooldownPerRank: 0.55,
      baseDamageMult: 2.1,
      damageMultPerRank: 0.35,
      baseRadius: 3.4,
      radiusPerRank: 0.22,
      maxRank: 5,
      accentHex: '#f59e0b',
    },
    {
      id: 'earthbreaker',
      name: '대지 분쇄',
      shortName: '대지분쇄',
      hotkey: 'R',
      description: '도약 후 지면을 강타해 충격파로 광역 피해를 주고 적을 밀쳐냅니다.',
      staminaCost: 28,
      baseCooldown: 10.0,
      cooldownPerRank: 0.75,
      baseDamageMult: 2.45,
      damageMultPerRank: 0.4,
      baseRadius: 4.8,
      radiusPerRank: 0.35,
      maxRank: 5,
      accentHex: '#fb7185',
    },
    {
      id: 'warcry',
      name: '불굴의 포효',
      shortName: '불굴포효',
      hotkey: 'T',
      description: '체력과 기력을 즉시 회복하고 일정 시간 공격력과 피해 감소를 크게 높입니다.',
      staminaCost: 15,
      baseCooldown: 16.0,
      cooldownPerRank: 1.1,
      baseDamageMult: 0,
      damageMultPerRank: 0,
      baseRadius: 5.0,
      radiusPerRank: 0.4,
      maxRank: 5,
      accentHex: '#fde047',
    },
  ],
  archer: [
    {
      id: 'whirlwind',
      name: '다중 화살 사격',
      shortName: '다중사격',
      hotkey: 'Q',
      description: '전방 부채꼴로 관통 화살 3발을 동시 발사해 원거리 적 무리를 꿰뚫습니다.',
      staminaCost: 18,
      baseCooldown: 5.2,
      cooldownPerRank: 0.4,
      baseDamageMult: 1.85,
      damageMultPerRank: 0.32,
      baseRadius: 12.0,
      radiusPerRank: 0.7,
      maxRank: 5,
      accentHex: '#84cc16',
    },
    {
      id: 'vanguard_dash',
      name: '회피 도약 사격',
      shortName: '도약사격',
      hotkey: 'E',
      description: '후방으로 날렵하게 도약하며 충격 화살을 쏴 보스 강타 시전을 차단하고 둔화시킵니다.',
      staminaCost: 18,
      baseCooldown: 6.8,
      cooldownPerRank: 0.5,
      baseDamageMult: 2.05,
      damageMultPerRank: 0.34,
      baseRadius: 12.5,
      radiusPerRank: 0.6,
      maxRank: 5,
      accentHex: '#f59e0b',
    },
    {
      id: 'earthbreaker',
      name: '화살 비',
      shortName: '화살비',
      hotkey: 'R',
      description: '목표 지점 하늘에서 수많은 화살을 쏟아부어 광역 피해와 이동 둔화를 입힙니다.',
      staminaCost: 26,
      baseCooldown: 9.5,
      cooldownPerRank: 0.7,
      baseDamageMult: 2.5,
      damageMultPerRank: 0.42,
      baseRadius: 5.6,
      radiusPerRank: 0.4,
      maxRank: 5,
      accentHex: '#38bdf8',
    },
    {
      id: 'warcry',
      name: '매의 눈',
      shortName: '매의눈',
      hotkey: 'T',
      description: '기력을 대폭 회복하고 일정 시간 공격력, 치명타 확률, 이동 속도를 극대화합니다.',
      staminaCost: 12,
      baseCooldown: 15.0,
      cooldownPerRank: 1.0,
      baseDamageMult: 0,
      damageMultPerRank: 0,
      baseRadius: 5.0,
      radiusPerRank: 0.3,
      maxRank: 5,
      accentHex: '#bef264',
    },
  ],
  healer: [
    {
      id: 'whirlwind',
      name: '빛의 심판',
      shortName: '빛의심판',
      hotkey: 'Q',
      description: '에메랄드 성광 구체를 발사해 원거리 적과 주변 대상에게 신성 피해를 입힙니다.',
      staminaCost: 18,
      baseCooldown: 5.5,
      cooldownPerRank: 0.42,
      baseDamageMult: 1.7,
      damageMultPerRank: 0.3,
      baseRadius: 11.0,
      radiusPerRank: 0.6,
      maxRank: 5,
      accentHex: '#34d399',
    },
    {
      id: 'vanguard_dash',
      name: '치유의 물결',
      shortName: '치유물결',
      hotkey: 'E',
      description: '즉시 체력을 크게 회복하고 성광 파동으로 주변 적을 밀쳐내며 보스 시전을 차단합니다.',
      staminaCost: 22,
      baseCooldown: 7.5,
      cooldownPerRank: 0.55,
      baseDamageMult: 1.35,
      damageMultPerRank: 0.25,
      baseRadius: 5.2,
      radiusPerRank: 0.35,
      maxRank: 5,
      accentHex: '#6ee7b7',
    },
    {
      id: 'earthbreaker',
      name: '성역의 폭발',
      shortName: '성역폭발',
      hotkey: 'R',
      description: '황금 성역을 전개해 범위 내 모든 적에게 강력한 신성 피해를 주고 체력을 회복합니다.',
      staminaCost: 26,
      baseCooldown: 10.0,
      cooldownPerRank: 0.72,
      baseDamageMult: 2.3,
      damageMultPerRank: 0.38,
      baseRadius: 5.8,
      radiusPerRank: 0.4,
      maxRank: 5,
      accentHex: '#fde047',
    },
    {
      id: 'warcry',
      name: '천사의 축복',
      shortName: '천사축복',
      hotkey: 'T',
      description: '체력과 기력을 대량 회복하고 일정 시간 높은 방어력과 지속 보호막을 부여합니다.',
      staminaCost: 16,
      baseCooldown: 15.5,
      cooldownPerRank: 1.05,
      baseDamageMult: 0,
      damageMultPerRank: 0,
      baseRadius: 6.0,
      radiusPerRank: 0.4,
      maxRank: 5,
      accentHex: '#fef08a',
    },
  ],
  mage: [
    {
      id: 'whirlwind',
      name: '비전 수정탄',
      shortName: '수정탄',
      hotkey: 'Q',
      description: '추적 성질의 푸른 비전 수정탄을 연사해 원거리 적에게 폭발 피해를 입힙니다.',
      staminaCost: 20,
      baseCooldown: 5.0,
      cooldownPerRank: 0.38,
      baseDamageMult: 1.95,
      damageMultPerRank: 0.34,
      baseRadius: 12.5,
      radiusPerRank: 0.7,
      maxRank: 5,
      accentHex: '#38bdf8',
    },
    {
      id: 'vanguard_dash',
      name: '서리 회오리',
      shortName: '서리회오리',
      hotkey: 'E',
      description: '주변에 혹한의 서리 고리를 터뜨려 적을 얼려 둔화시키고 보스 강타 시전을 차단합니다.',
      staminaCost: 22,
      baseCooldown: 7.2,
      cooldownPerRank: 0.52,
      baseDamageMult: 1.9,
      damageMultPerRank: 0.32,
      baseRadius: 5.5,
      radiusPerRank: 0.38,
      maxRank: 5,
      accentHex: '#7dd3fc',
    },
    {
      id: 'earthbreaker',
      name: '유성 폭발',
      shortName: '유성폭발',
      hotkey: 'R',
      description: '목표 지점에 별빛 유성을 낙하시켜 압도적인 초광역 마법 폭발을 일으킵니다.',
      staminaCost: 30,
      baseCooldown: 10.5,
      cooldownPerRank: 0.8,
      baseDamageMult: 2.85,
      damageMultPerRank: 0.48,
      baseRadius: 5.8,
      radiusPerRank: 0.42,
      maxRank: 5,
      accentHex: '#c084fc',
    },
    {
      id: 'warcry',
      name: '마력 방벽',
      shortName: '마력방벽',
      hotkey: 'T',
      description: '비전 마력 보호막을 펼쳐 피해 감소와 주문 공격력을 크게 높이고 기력을 회복합니다.',
      staminaCost: 14,
      baseCooldown: 15.5,
      cooldownPerRank: 1.05,
      baseDamageMult: 0,
      damageMultPerRank: 0,
      baseRadius: 5.0,
      radiusPerRank: 0.35,
      maxRank: 5,
      accentHex: '#a78bfa',
    },
  ],
  rogue: [
    {
      id: 'whirlwind',
      name: '그림자 연격',
      shortName: '그림자연격',
      hotkey: 'Q',
      description: '눈에 보이지 않는 속도로 단검을 연속 난무해 주변 적에게 치명적인 피해를 입힙니다.',
      staminaCost: 18,
      baseCooldown: 4.8,
      cooldownPerRank: 0.38,
      baseDamageMult: 1.95,
      damageMultPerRank: 0.34,
      baseRadius: 3.9,
      radiusPerRank: 0.28,
      maxRank: 5,
      accentHex: '#38bdf8',
    },
    {
      id: 'vanguard_dash',
      name: '환영 습격',
      shortName: '환영습격',
      hotkey: 'E',
      description: '적의 배후로 순간 도약해 급소를 찌르고 보스의 강타 시전을 즉시 차단합니다.',
      staminaCost: 18,
      baseCooldown: 6.5,
      cooldownPerRank: 0.48,
      baseDamageMult: 2.35,
      damageMultPerRank: 0.4,
      baseRadius: 3.8,
      radiusPerRank: 0.25,
      maxRank: 5,
      accentHex: '#818cf8',
    },
    {
      id: 'earthbreaker',
      name: '독침 부채꼴',
      shortName: '독침투척',
      hotkey: 'R',
      description: '전방위로 맹독 단검을 흩뿌려 넓은 범위의 적에게 강한 피해와 둔화를 겁니다.',
      staminaCost: 24,
      baseCooldown: 8.8,
      cooldownPerRank: 0.65,
      baseDamageMult: 2.4,
      damageMultPerRank: 0.4,
      baseRadius: 6.2,
      radiusPerRank: 0.42,
      maxRank: 5,
      accentHex: '#4ade80',
    },
    {
      id: 'warcry',
      name: '은신 가속',
      shortName: '은신가속',
      hotkey: 'T',
      description: '그림자 장막을 둘러 체력과 기력을 회복하고 이동 속도·치명타·공격력을 극대화합니다.',
      staminaCost: 12,
      baseCooldown: 14.5,
      cooldownPerRank: 1.0,
      baseDamageMult: 0,
      damageMultPerRank: 0,
      baseRadius: 4.5,
      radiusPerRank: 0.3,
      maxRank: 5,
      accentHex: '#22d3ee',
    },
  ],
  martial_artist: [
    {
      id: 'whirlwind',
      name: '폭풍 정권 연격',
      shortName: '폭풍연격',
      hotkey: 'Q',
      description: '맨손 주먹에 투기를 담아 전방과 주변에 초고속 연속 강타를 퍼붓습니다.',
      staminaCost: 18,
      baseCooldown: 4.8,
      cooldownPerRank: 0.38,
      baseDamageMult: 2.0,
      damageMultPerRank: 0.35,
      baseRadius: 4.0,
      radiusPerRank: 0.3,
      maxRank: 5,
      accentHex: '#ef4444',
    },
    {
      id: 'vanguard_dash',
      name: '질풍 선풍각',
      shortName: '선풍각',
      hotkey: 'E',
      description: '공중으로 도약하며 회전 발차기로 적진에 돌진해 보스의 강타 시전을 차단합니다.',
      staminaCost: 18,
      baseCooldown: 6.4,
      cooldownPerRank: 0.46,
      baseDamageMult: 2.3,
      damageMultPerRank: 0.38,
      baseRadius: 3.8,
      radiusPerRank: 0.25,
      maxRank: 5,
      accentHex: '#f97316',
    },
    {
      id: 'earthbreaker',
      name: '금강 파쇄장',
      shortName: '파쇄장',
      hotkey: 'R',
      description: '온몸의 내공을 모아 지면과 적을 강타해 거대한 진동 파동으로 적을 날려버립니다.',
      staminaCost: 26,
      baseCooldown: 9.0,
      cooldownPerRank: 0.68,
      baseDamageMult: 2.6,
      damageMultPerRank: 0.44,
      baseRadius: 5.2,
      radiusPerRank: 0.38,
      maxRank: 5,
      accentHex: '#f59e0b',
    },
    {
      id: 'warcry',
      name: '투기 해방',
      shortName: '투기해방',
      hotkey: 'T',
      description: '붉은 투기를 폭발시켜 체력·기력을 회복하고 공격력·치명타·이동속도를 크게 높입니다.',
      staminaCost: 12,
      baseCooldown: 14.5,
      cooldownPerRank: 1.0,
      baseDamageMult: 0,
      damageMultPerRank: 0,
      baseRadius: 5.0,
      radiusPerRank: 0.35,
      maxRank: 5,
      accentHex: '#fbbf24',
    },
  ],
  spellblade: [
    {
      id: 'whirlwind',
      name: '비전 원월참',
      shortName: '원월참',
      hotkey: 'Q',
      description: '마검을 크게 휘둘러 360° 푸른 마법 검기와 전방 검기 파동을 동시에 방출합니다.',
      staminaCost: 20,
      baseCooldown: 5.2,
      cooldownPerRank: 0.4,
      baseDamageMult: 2.05,
      damageMultPerRank: 0.35,
      baseRadius: 5.2,
      radiusPerRank: 0.36,
      maxRank: 5,
      accentHex: '#38bdf8',
    },
    {
      id: 'vanguard_dash',
      name: '마검 섬광 돌진',
      shortName: '마검돌진',
      hotkey: 'E',
      description: '푸른 마력 잔상을 남기며 돌진 베기를 가해 적을 관통하고 보스의 시전을 차단합니다.',
      staminaCost: 19,
      baseCooldown: 6.8,
      cooldownPerRank: 0.5,
      baseDamageMult: 2.3,
      damageMultPerRank: 0.38,
      baseRadius: 4.2,
      radiusPerRank: 0.3,
      maxRank: 5,
      accentHex: '#60a5fa',
    },
    {
      id: 'earthbreaker',
      name: '창공 천검 낙하',
      shortName: '천검낙하',
      hotkey: 'R',
      description: '거대한 푸른 룬 마검을 하늘에서 소환해 내리꽂아 광역 마법 폭발을 일으킵니다.',
      staminaCost: 28,
      baseCooldown: 9.6,
      cooldownPerRank: 0.72,
      baseDamageMult: 2.75,
      damageMultPerRank: 0.46,
      baseRadius: 5.8,
      radiusPerRank: 0.42,
      maxRank: 5,
      accentHex: '#22d3ee',
    },
    {
      id: 'warcry',
      name: '룬 검기 각성',
      shortName: '검기각성',
      hotkey: 'T',
      description: '검신과 갑주에 성좌의 마력을 두르고 체력·기력 회복과 공격력·보호막을 얻습니다.',
      staminaCost: 14,
      baseCooldown: 15.0,
      cooldownPerRank: 1.0,
      baseDamageMult: 0,
      damageMultPerRank: 0,
      baseRadius: 5.2,
      radiusPerRank: 0.35,
      maxRank: 5,
      accentHex: '#a5f3fc',
    },
  ],
  summoner: [
    {
      id: 'whirlwind',
      name: '영혼 불꽃 연탄',
      shortName: '영혼불꽃',
      hotkey: 'Q',
      description: '지팡이 끝 영혼 불꽃으로 보라빛 원혼 구체를 발사합니다. 망령을 소환하면 소환수 1번 스킬로 전환됩니다.',
      staminaCost: 16,
      baseCooldown: 4.8,
      cooldownPerRank: 0.36,
      baseDamageMult: 1.8,
      damageMultPerRank: 0.3,
      baseRadius: 11.2,
      radiusPerRank: 0.6,
      maxRank: 5,
      accentHex: '#a855f7',
    },
    {
      id: 'vanguard_dash',
      name: '망령 결속 쇄도',
      shortName: '영혼파동',
      hotkey: 'E',
      description: '주변 적을 보라빛 영혼 파동으로 밀쳐내고 보스 시전을 차단합니다. 소환 시 소환수 2번 스킬로 전환됩니다.',
      staminaCost: 18,
      baseCooldown: 6.8,
      cooldownPerRank: 0.48,
      baseDamageMult: 1.9,
      damageMultPerRank: 0.32,
      baseRadius: 5.2,
      radiusPerRank: 0.35,
      maxRank: 5,
      accentHex: '#c084fc',
    },
    {
      id: 'earthbreaker',
      name: '심연 계약의 부름',
      shortName: '계약의부름',
      hotkey: 'R',
      description: '심연의 영혼 고리를 펼쳐 적에게 피해를 주고 아군 소환수를 치유합니다. 2마리 소환 시 2번 소환수 스킬로 배분됩니다.',
      staminaCost: 22,
      baseCooldown: 8.8,
      cooldownPerRank: 0.65,
      baseDamageMult: 2.25,
      damageMultPerRank: 0.38,
      baseRadius: 5.8,
      radiusPerRank: 0.4,
      maxRank: 5,
      accentHex: '#e879f9',
    },
    {
      id: 'warcry',
      name: '영혼 지배 공명',
      shortName: '영혼공명',
      hotkey: 'T',
      description: '주인과 소환된 모든 망령의 체력·공격력을 동시에 강화합니다. 2마리 소환 시 2번 소환수의 2번째 스킬로 전환됩니다.',
      staminaCost: 14,
      baseCooldown: 14.5,
      cooldownPerRank: 1.0,
      baseDamageMult: 0,
      damageMultPerRank: 0,
      baseRadius: 6.0,
      radiusPerRank: 0.4,
      maxRank: 5,
      accentHex: '#f0abfc',
    },
  ],
};

export const WATER_SKILLS_CATALOG: WarriorSkillSpec[] = [
  {
    id: 'tidal_slash',
    name: '해일 참격',
    shortName: '해일참격',
    hotkey: 'W1',
    description: '거센 푸른 해일 검기를 전방과 주변에 분출해 수속성 광역 피해와 이동 둔화를 입히고 체력을 소량 회복합니다.',
    staminaCost: 20,
    baseCooldown: 6.2,
    cooldownPerRank: 0.45,
    baseDamageMult: 2.25,
    damageMultPerRank: 0.36,
    baseRadius: 5.4,
    radiusPerRank: 0.38,
    maxRank: 5,
    accentHex: '#38bdf8',
    element: 'water',
    category: 'water',
  },
  {
    id: 'abyssal_vortex',
    name: '심연의 소용돌이',
    shortName: '심연와류',
    hotkey: 'W2',
    description: '심해의 거대한 소용돌이를 소환해 주변 적을 중심으로 끌어모은 뒤 강력한 수압 폭발과 보스 시전 차단을 일으킵니다.',
    staminaCost: 26,
    baseCooldown: 8.8,
    cooldownPerRank: 0.6,
    baseDamageMult: 2.65,
    damageMultPerRank: 0.44,
    baseRadius: 6.4,
    radiusPerRank: 0.45,
    maxRank: 5,
    accentHex: '#22d3ee',
    element: 'water',
    category: 'water',
  },
];

export function getClassSkillsCatalog(classId: PlayerClassId): WarriorSkillSpec[] {
  return CLASS_SKILLS_BY_CLASS[classId] || CLASS_SKILLS_BY_CLASS.warrior;
}

export function buildSummonSkillSpec(species: MonsterSpecies): WarriorSkillSpec {
  const egg = SPAWN_EGGS_CATALOG.find((e) => e.species === species);
  const rawName = egg ? egg.name.replace(/\s*생성알$/, '') : species;
  const pair = MONSTER_SUMMON_SKILLS[species];
  return {
    id: `summon:${species}`,
    name: `${rawName} 망령 소환`,
    shortName: rawName.slice(0, 5),
    hotkey: 'S',
    description: `포획한 ${rawName} 망령을 소환합니다. 소환 시 스킬 칸이 [${pair[0].shortName}]·[${pair[1].shortName}] 고유 스킬로 자동 배분됩니다.`,
    staminaCost: 20,
    baseCooldown: 4.5,
    cooldownPerRank: 0.25,
    baseDamageMult: 1.5,
    damageMultPerRank: 0.2,
    baseRadius: 6.0,
    radiusPerRank: 0.3,
    maxRank: 1,
    accentHex: egg?.accentHex || '#a855f7',
  };
}

export function getAllAvailableSkillsCatalog(
  classId: PlayerClassId,
  capturedMonsters: MonsterSpecies[] = [],
): WarriorSkillSpec[] {
  const uniqueCaptured = Array.from(new Set(capturedMonsters));
  return [
    ...getClassSkillsCatalog(classId),
    ...WATER_SKILLS_CATALOG,
    ...uniqueCaptured.map((sp) => buildSummonSkillSpec(sp)),
  ];
}

export function getAnySkillSpec(classId: PlayerClassId, skillId: AnySkillId): WarriorSkillSpec {
  const species = getSummonSpeciesFromSkillId(skillId);
  if (species) {
    return buildSummonSkillSpec(species);
  }
  return (
    getAllAvailableSkillsCatalog(classId).find((s) => s.id === skillId) ||
    getClassSkillsCatalog(classId)[0]
  );
}

export const WARRIOR_SKILLS_CATALOG: WarriorSkillSpec[] = CLASS_SKILLS_BY_CLASS.warrior;

export interface ClassAdvancementSpec {
  tier: 1 | 2;
  requiredLevel: number;
  title: string;
  subtitle: string;
  atkBonusPct: number;
  hpBonus: number;
  staminaBonus: number;
  critBonusPct: number;
  accentHex: string;
}

export const CLASS_ADVANCEMENT_CATALOG: Record<PlayerClassId, [ClassAdvancementSpec, ClassAdvancementSpec]> = {
  warrior: [
    { tier: 1, requiredLevel: 4, title: '철벽 기사단장', subtitle: '1차 전직 · 근접 방어 및 광역 검기 강화', atkBonusPct: 18, hpBonus: 40, staminaBonus: 15, critBonusPct: 4, accentHex: '#f59e0b' },
    { tier: 2, requiredLevel: 8, title: '창공의 성기사 황제', subtitle: '2차 각성 · 불멸의 방벽과 파괴적 룬 검기', atkBonusPct: 38, hpBonus: 95, staminaBonus: 35, critBonusPct: 10, accentHex: '#fde047' },
  ],
  archer: [
    { tier: 1, requiredLevel: 4, title: '질풍 명궁', subtitle: '1차 전직 · 원거리 사격과 치명타율 강화', atkBonusPct: 20, hpBonus: 25, staminaBonus: 25, critBonusPct: 7, accentHex: '#84cc16' },
    { tier: 2, requiredLevel: 8, title: '청룡 성궁신', subtitle: '2차 각성 · 초장거리 필중 연사 및 극치명타', atkBonusPct: 42, hpBonus: 65, staminaBonus: 50, critBonusPct: 15, accentHex: '#38bdf8' },
  ],
  healer: [
    { tier: 1, requiredLevel: 4, title: '성광 대사제', subtitle: '1차 전직 · 치유량과 신성 마력 증폭', atkBonusPct: 18, hpBonus: 35, staminaBonus: 22, critBonusPct: 5, accentHex: '#34d399' },
    { tier: 2, requiredLevel: 8, title: '세라핌 천사 성녀', subtitle: '2차 각성 · 불사의 축복과 찬란한 성광 심판', atkBonusPct: 36, hpBonus: 85, staminaBonus: 45, critBonusPct: 11, accentHex: '#fef08a' },
  ],
  mage: [
    { tier: 1, requiredLevel: 4, title: '비전 원소술사', subtitle: '1차 전직 · 원소 마법 폭딜 및 마력 재생 강화', atkBonusPct: 22, hpBonus: 24, staminaBonus: 28, critBonusPct: 6, accentHex: '#a78bfa' },
    { tier: 2, requiredLevel: 8, title: '성좌 대현자', subtitle: '2차 각성 · 시공을 가르는 초광역 아케인 술사', atkBonusPct: 46, hpBonus: 60, staminaBonus: 55, critBonusPct: 14, accentHex: '#c084fc' },
  ],
  rogue: [
    { tier: 1, requiredLevel: 4, title: '그림자 암살단장', subtitle: '1차 전직 · 급소 치명타와 암습 속도 강화', atkBonusPct: 20, hpBonus: 26, staminaBonus: 26, critBonusPct: 9, accentHex: '#38bdf8' },
    { tier: 2, requiredLevel: 8, title: '월식 무영살수', subtitle: '2차 각성 · 환영 분신과 일격필살 치명타', atkBonusPct: 42, hpBonus: 64, staminaBonus: 52, critBonusPct: 18, accentHex: '#22d3ee' },
  ],
  martial_artist: [
    { tier: 1, requiredLevel: 4, title: '적홍 권성', subtitle: '1차 전직 · 맨손 파동 연타와 금강 호신 강화', atkBonusPct: 22, hpBonus: 38, staminaBonus: 26, critBonusPct: 7, accentHex: '#ef4444' },
    { tier: 2, requiredLevel: 8, title: '천룡 패왕 무신', subtitle: '2차 각성 · 주먹 한 방에 대지를 가르는 무도의 정점', atkBonusPct: 44, hpBonus: 90, staminaBonus: 52, critBonusPct: 15, accentHex: '#fbbf24' },
  ],
  spellblade: [
    { tier: 1, requiredLevel: 4, title: '성운 마검기사', subtitle: '1차 전직 · 검기와 비전 탄환 동시 증폭', atkBonusPct: 21, hpBonus: 34, staminaBonus: 24, critBonusPct: 6, accentHex: '#38bdf8' },
    { tier: 2, requiredLevel: 8, title: '창공 초월 마검제', subtitle: '2차 각성 · 천검과 성좌의 힘이 깃든 최강 마검사', atkBonusPct: 44, hpBonus: 80, staminaBonus: 50, critBonusPct: 14, accentHex: '#22d3ee' },
  ],
  summoner: [
    { tier: 1, requiredLevel: 4, title: '망령 계약술사', subtitle: '1차 전직 · 소환수 능력치 +20% 및 본체 마력 강화', atkBonusPct: 20, hpBonus: 30, staminaBonus: 26, critBonusPct: 5, accentHex: '#a855f7' },
    { tier: 2, requiredLevel: 8, title: '심연 만령의 군주', subtitle: '2차 각성 · 소환수 능력치 +45% 및 영혼 지배 각성', atkBonusPct: 42, hpBonus: 75, staminaBonus: 55, critBonusPct: 12, accentHex: '#e879f9' },
  ],
};

export interface ActiveSummonHud {
  uid: string;
  species: MonsterSpecies;
  name: string;
  hp: number;
  maxHp: number;
  accentHex: string;
  skillCooldowns: [number, number];
  skills: [MonsterSkillMeta, MonsterSkillMeta];
}

export interface EffectiveSkillSlotHud {
  slotIndex: number;
  hotkey: string;
  mode: 'player' | 'summon_card' | 'monster_skill';
  skillId: AnySkillId | MonsterSkillCastId;
  name: string;
  shortName: string;
  description: string;
  accentHex: string;
  staminaCost: number;
  cooldownRemaining: number;
  cooldownTotal: number;
  summonName?: string;
  summonSlotIdx?: number;
}

export interface WarriorSkillSnapshot {
  id: AnySkillId;
  rank: number;
  maxRank: number;
  cooldownRemaining: number;
  cooldownTotal: number;
  staminaCost: number;
  damageMult: number;
  radius: number;
  buffDuration: number;
  healPct: number;
  atkBonusPct: number;
  defBonusPct: number;
  equippedSlot?: number; // 0..3 if currently equipped in Q/E/R/T
}

export type ProficiencyId = 'combat' | 'logging' | 'mining' | 'craft';

export interface ProficiencySpec {
  id: ProficiencyId;
  name: string;
  shortName: string;
  description: string;
  bonusPerLevelLabel: string;
  accentHex: string;
}

export const PROFICIENCY_CATALOG: ProficiencySpec[] = [
  {
    id: 'combat',
    name: '전투 숙련',
    shortName: '전투',
    description: '몬스터 사냥, 전사 스킬 사용, 중간 보스 토벌로 성장합니다.',
    bonusPerLevelLabel: '레벨당 공격력 +6% · 치명타 확률 +2.5%',
    accentHex: '#f87171',
  },
  {
    id: 'logging',
    name: '벌목 숙련',
    shortName: '벌목',
    description: '나무 채집과 묘목 심기를 통해 성장합니다.',
    bonusPerLevelLabel: '레벨당 벌목 위력 +10% · 원목 추가 획득 확률 +12%',
    accentHex: '#86efac',
  },
  {
    id: 'mining',
    name: '채광 숙련',
    shortName: '채광',
    description: '화강암, 철광석, 마력 수정 채광으로 성장합니다.',
    bonusPerLevelLabel: '레벨당 채광 위력 +10% · 광물 추가 획득 확률 +12%',
    accentHex: '#7dd3fc',
  },
  {
    id: 'craft',
    name: '건축 · 제작 숙련',
    shortName: '건축·제작',
    description: '하우징 타일 건축 및 제작 작업대 장비 제작으로 성장합니다.',
    bonusPerLevelLabel: '레벨당 최대 HP +6 · 최대 기력 +5 · 기력 회복 가속',
    accentHex: '#e6b43c',
  },
];

export interface ProficiencyState {
  level: number;
  exp: number;
  nextExp: number;
}

export interface ProficiencySnapshot extends ProficiencyState {
  id: ProficiencyId;
  rankTitle: string;
  bonusSummary: string;
}

export function getProficiencyRankTitle(level: number): string {
  if (level >= 15) return '거장';
  if (level >= 10) return '장인';
  if (level >= 6) return '전문';
  if (level >= 3) return '숙련';
  return '입문';
}

export interface BossHudSnapshot {
  id: string;
  name: string;
  title: string;
  tier: number;
  hp: number;
  maxHp: number;
  enraged: boolean;
  telegraphLabel: string | null;
  telegraphProgress: number; // 0..1
  distance: number;
  element: ElementKind;
  weakness: ElementKind;
  patternIndex?: number;
  patternTotal?: number;
  patternName?: string;
}

export interface PlayerUpgrades {
  toolLevel: number;
  bootsLevel: number;
  armorLevel: number;
}

export interface WorldTierConfig {
  tier: number;
  name: string;
  subtitle: string;
  radius: number;
  unlockCost: { wood: number; stone: number; iron: number; crystal: number };
}

export const WORLD_TIERS: WorldTierConfig[] = [
  {
    tier: 1,
    name: '1단계 · 여명의 초원 정착지',
    subtitle: '반경 96m · 중앙 초원·호수 + 4방위 최하급 아기 정령 (수/풍/화/토)',
    radius: 96,
    unlockCost: { wood: 0, stone: 0, iron: 0, crystal: 0 },
  },
  {
    tier: 2,
    name: '2단계 · 산호 해안과 바람의 초입',
    subtitle: '반경 132m · 동쪽 해안·서쪽 바람 계곡·남쪽 화산 기슭·북쪽 사막 입구 · 하급 정령 출현',
    radius: 132,
    unlockCost: { wood: 6, stone: 5, iron: 0, crystal: 0 },
  },
  {
    tier: 3,
    name: '3단계 · 오아시스와 용암 협곡',
    subtitle: '반경 168m · 사막 오아시스·화산 지열지대 개방 · 하급 정령 군락 & 지역 보스',
    radius: 168,
    unlockCost: { wood: 10, stone: 8, iron: 4, crystal: 0 },
  },
  {
    tier: 4,
    name: '4단계 · 중급 정령의 영역',
    subtitle: '반경 204m · 깊은 해안 산호초·돌풍 계곡·화산 암석지·황금 사구 · 중급 정령 출현',
    radius: 204,
    unlockCost: { wood: 14, stone: 12, iron: 6, crystal: 2 },
  },
  {
    tier: 5,
    name: '5단계 · 폭풍 해협과 불꽃 능선',
    subtitle: '반경 242m · 대양 암초섬·고원 협곡·화산 분화구 외곽 · 중급 정령 & 마력 수정',
    radius: 242,
    unlockCost: { wood: 18, stone: 15, iron: 10, crystal: 4 },
  },
  {
    tier: 6,
    name: '6단계 · 상급 정령의 성역',
    subtitle: '반경 280m · 4대 원소 심층 바이옴 개방 · 상급 정령 (수/풍/화/토) 출현',
    radius: 280,
    unlockCost: { wood: 22, stone: 18, iron: 14, crystal: 6 },
  },
  {
    tier: 7,
    name: '7단계 · 고대 사막 유적과 열화 화구',
    subtitle: '반경 320m · 모래폭풍 협곡·심해 해류·화산 심층부 · 상급 정령 정예 & 룬 거신',
    radius: 320,
    unlockCost: { wood: 26, stone: 22, iron: 18, crystal: 9 },
  },
  {
    tier: 8,
    name: '8단계 · 최상급 정령의 전당',
    subtitle: '반경 362m · 극한 4원소 지대 개방 · 최상급 정령 (수/풍/화/토) 출현',
    radius: 362,
    unlockCost: { wood: 32, stone: 26, iron: 22, crystal: 12 },
  },
  {
    tier: 9,
    name: '9단계 · 원소 경계의 끝자락',
    subtitle: '반경 406m · 대양 외해·대폭풍 계곡·대용암 분지·대사막 성채 · 최상급 정령 수호대',
    radius: 406,
    unlockCost: { wood: 38, stone: 32, iron: 26, crystal: 16 },
  },
  {
    tier: 10,
    name: '10단계 · 4대 정령왕의 신역',
    subtitle: '반경 455m 최종 대륙 · 동·서·남·북 4대 정령왕 강림 (물의·바람의·불의·대지의 정령왕)',
    radius: 455,
    unlockCost: { wood: 45, stone: 38, iron: 32, crystal: 22 },
  },
];

export interface InteractableHint {
  id: string;
  kind: NodeKind;
  label: string;
  actionLabel: string;
  hp: number;
  maxHp: number;
  isDepleted: boolean;
  regrowProgress: number;
  canAfford?: boolean;
  detailText?: string;
}

export type WorldRegionId =
  | 'village'
  | 'lake'
  | 'forest'
  | 'mine'
  | 'meadow'
  | 'ruins'
  | 'coast';

export interface WorldRegionInfo {
  id: WorldRegionId;
  name: string;
  cardinalLabel: string;
  activityHint: string;
  resourceHint: string;
  accentHex: string;
}

export function getRegionInfoAt(x: number, z: number): WorldRegionInfo {
  // Trial Tower Dungeon Interior
  if (Math.hypot(x - 640, z - -640) < 42) {
    return {
      id: 'ruins',
      name: '시련의 탑 · 심층 던전',
      cardinalLabel: '시련의 탑 내부',
      activityHint: '보스 약점 속성을 공략해 상위 층 돌파',
      resourceHint: '층별 클리어 전리품 · 스킬 포인트',
      accentHex: '#62e5ff',
    };
  }
  // Central lake pocket
  if (Math.hypot(x - 20, z - 20) < 15.5) {
    return {
      id: 'lake',
      name: '중앙 반짝 호수',
      cardinalLabel: '중앙 · 호수 (수영 가능)',
      activityHint: '수영 · 수변 채집 · 아기 물 정령',
      resourceHint: '맑은 수변 · 기본 재료',
      accentHex: '#38bdf8',
    };
  }
  const dist = Math.hypot(x, z);
  if (dist < 38) {
    return {
      id: 'village',
      name: '중앙 여명 초원 · 시작 마을',
      cardinalLabel: '중앙 · 초원',
      activityHint: '제작 · 집 건설 · 부지 확보',
      resourceHint: '원목 · 석재 · 안전 초원',
      accentHex: '#86efac',
    };
  }
  // 4 Cardinal Elemental Biomes: East=Sea(水), West=Wind Valley(風), South=Volcano(火), North=Desert(土)
  const absX = Math.abs(x);
  const absZ = Math.abs(z);
  if (z < 0 && absZ >= absX * 0.88) {
    return {
      id: 'mine',
      name: dist > 230 ? '북부 황금 대사막 · 정령왕 사구 (土)' : dist > 125 ? '북부 황금 사막 협곡 (土)' : '북부 사막 오아시스 (土)',
      cardinalLabel: '북쪽 (N) · 사막 · 토(土)',
      activityHint: '대지 정령 · 시련의 탑 · 사막 채광',
      resourceHint: '사암 석재 · 철광석 · 마력 수정',
      accentHex: '#fbbf24',
    };
  }
  if (z > 0 && absZ >= absX * 0.88) {
    return {
      id: 'coast',
      name: dist > 230 ? '남부 대용암 칼데라 · 화염 신역 (火)' : dist > 125 ? '남부 화산 용암 지대 (火)' : '남부 화산 암석 기슭 (火)',
      cardinalLabel: '남쪽 (S) · 화산 · 화(火)',
      activityHint: '화염 정령 · 화염 늑대 · 남방 주작',
      resourceHint: '현무암 · 화염 정수 · 철광석',
      accentHex: '#fb7185',
    };
  }
  if (x < 0) {
    return {
      id: 'forest',
      name: dist > 230 ? '서부 대폭풍 계곡 · 질풍 신역 (風)' : dist > 125 ? '서부 바람의 계곡 심층 (風)' : '서부 바람의 계곡 (風)',
      cardinalLabel: '서쪽 (W) · 바람의 계곡 · 풍(風)',
      activityHint: '바람 정령 · 벌목 · 서방 백호',
      resourceHint: '원목 · 소나무 · 자작나무',
      accentHex: '#34d399',
    };
  }
  // East (+x): Ocean & Coastal Sea Theme (Water)
  if (dist > 230) {
    return {
      id: 'ruins',
      name: '동부 청룡 심해 대양 · 산호 신역 (水)',
      cardinalLabel: '동쪽 (E) · 바다 · 수(水)',
      activityHint: '심해 수영 · 물 정령 · 동방 청룡',
      resourceHint: '해안 수정 · 청류 정수 · 산호석',
      accentHex: '#38bdf8',
    };
  }
  return {
    id: 'meadow',
    name: dist > 92 ? '동부 청룡 푸른 바다 해안 (水)' : '동부 산호 해변 · 수변 초원 (水)',
    cardinalLabel: '동쪽 (E) · 해안·바다 · 수(水)',
    activityHint: '수영 · 물 정령 · 해안 탐험',
    resourceHint: '청류 정수 · 해안 석재 · 수정',
    accentHex: '#38bdf8',
  };
}

export type MapPingKind = 'danger' | 'interest';

export interface MapPing {
  id: string;
  kind: MapPingKind;
  x: number;
  z: number;
  senderId: string;
  senderName: string;
  label?: string;
  createdAt: number;
  expiresAt: number;
}

export interface MinimapEntity {
  id: string;
  x: number;
  z: number;
  kind:
    | 'tree'
    | 'sapling'
    | 'rock'
    | 'iron'
    | 'crystal'
    | 'landmark'
    | 'frontier'
    | 'trial_tower'
    | 'lantern'
    | 'monster'
    | 'undead'
    | 'boss'
    | 'housing'
    | 'other_housing'
    | 'plot'
    | 'remote_player';
  active: boolean;
  regrowProgress?: number;
  radius?: number;
  label?: string;
  yaw?: number;
  speed?: number;
  playerClass?: PlayerClassId;
}

export interface NearbyMonsterOverlay {
  id: string;
  label: string;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isAggressive: boolean;
  isTrialBoss?: boolean;
  trialFloor?: number;
  element: ElementKind;
  weakness: ElementKind;
  screenX: number;
  screenY: number;
  distance: number;
}

export interface TrialTowerFloorSpec {
  floor: number;
  bossName: string;
  bossTitle: string;
  species: MonsterSpecies;
  spiritRank?: SpiritRank;
  hp: number;
  attackDamage: number;
  scale: number;
  accentHex: string;
  weakness: ElementKind;
  expReward: number;
  rewardText: string;
  drops: {
    leather: number;
    fang: number;
    essence: number;
    iron: number;
    crystal: number;
    potion: number;
  };
}

interface FloorSeed {
  bossName: string;
  bossTitle: string;
  species: MonsterSpecies;
  spiritRank?: SpiritRank;
  scale: number;
  accentHex: string;
}

const TRIAL_FLOOR_SEEDS: FloorSeed[] = [
  { bossName: '숲의 군주 슬라임', bossTitle: '초원 수문장', species: 'forest_slime', scale: 1.5, accentHex: '#34d399' },
  { bossName: '최하급 물 정령 대장', bossTitle: '해안 아기 정령', species: 'water_spirit', spiritRank: 'baby', scale: 1.35, accentHex: '#38bdf8' },
  { bossName: '강철 송곳니 멧돼지', bossTitle: '돌진의 야수', species: 'meadow_boar', scale: 1.45, accentHex: '#d97706' },
  { bossName: '최하급 바람 정령 대장', bossTitle: '계곡 아기 정령', species: 'wind_spirit', spiritRank: 'baby', scale: 1.38, accentHex: '#6ee7b7' },
  { bossName: '설원 서리 늑대왕', bossTitle: '5층 관문 수호자', species: 'frost_wolf', scale: 1.46, accentHex: '#7dd3fc' },
  { bossName: '최하급 불 정령 대장', bossTitle: '화산 아기 정령', species: 'fire_spirit', spiritRank: 'baby', scale: 1.4, accentHex: '#fb7185' },
  { bossName: '파도왕 물 슬라임', bossTitle: '심해 점액군주', species: 'water_slime', scale: 1.65, accentHex: '#0ea5e9' },
  { bossName: '최하급 대지 정령 대장', bossTitle: '사막 아기 정령', species: 'earth_spirit', spiritRank: 'baby', scale: 1.42, accentHex: '#fbbf24' },
  { bossName: '흑요석 해골 기사', bossTitle: '망자의 선봉장', species: 'night_skeleton', scale: 1.4, accentHex: '#cbd5e1' },
  { bossName: '하급 물 정령 수호자', bossTitle: '10층 관문 보스', species: 'water_spirit', spiritRank: 'lesser', scale: 1.52, accentHex: '#38bdf8' },
  { bossName: '폭풍 질주 슬라임', bossTitle: '돌풍의 화신', species: 'wind_slime', scale: 1.72, accentHex: '#34d399' },
  { bossName: '하급 바람 정령 수호자', bossTitle: '협곡의 감시자', species: 'wind_spirit', spiritRank: 'lesser', scale: 1.54, accentHex: '#2dd4bf' },
  { bossName: '업화의 화염 늑대제왕', bossTitle: '용암 포식자', species: 'ember_wolf', scale: 1.52, accentHex: '#f97316' },
  { bossName: '하급 불 정령 수호자', bossTitle: '열화의 문지기', species: 'fire_spirit', spiritRank: 'lesser', scale: 1.56, accentHex: '#ef4444' },
  { bossName: '대지 거석 멧돼지 장군', bossTitle: '15층 관문 보스', species: 'elder_tusk_boss', scale: 1.12, accentHex: '#f59e0b' },
  { bossName: '하급 대지 정령 수호자', bossTitle: '모래폭풍의 핵', species: 'earth_spirit', spiritRank: 'lesser', scale: 1.58, accentHex: '#eab308' },
  { bossName: '심연의 사신 망령군주', bossTitle: '어둠의 수확자', species: 'night_wraith', scale: 1.52, accentHex: '#a855f7' },
  { bossName: '중급 물 정령 대사제', bossTitle: '해일의 지배자', species: 'water_spirit', spiritRank: 'mid', scale: 1.66, accentHex: '#0284c7' },
  { bossName: '중급 바람 정령 검성', bossTitle: '폭풍 칼날', species: 'wind_spirit', spiritRank: 'mid', scale: 1.68, accentHex: '#10b981' },
  { bossName: '해안 심해 거갑 타이탄', bossTitle: '20층 관문 보스', species: 'coastal_titan_boss', scale: 1.15, accentHex: '#14b8a6' },
  { bossName: '중급 불 정령 화염군주', bossTitle: '분화구의 분노', species: 'fire_spirit', spiritRank: 'mid', scale: 1.72, accentHex: '#f43f5e' },
  { bossName: '중급 대지 정령 사막거인', bossTitle: '황금 사구의 주인', species: 'earth_spirit', spiritRank: 'mid', scale: 1.74, accentHex: '#d97706' },
  { bossName: '혹한의 알파 서리늑대', bossTitle: '빙결의 제왕', species: 'alpha_frost_boss', scale: 1.18, accentHex: '#60a5fa' },
  { bossName: '상급 룬 수호 거신', bossTitle: '고대 석상의 심장', species: 'rune_golem_boss', scale: 1.16, accentHex: '#38bdf8' },
  { bossName: '최상급 4방위 수호 청룡', bossTitle: '25층 관문 수호신', species: 'azure_dragon_boss', scale: 1.18, accentHex: '#06b6d4' },
  { bossName: '물의 정령왕 · 아쿠아리온', bossTitle: '26층 동해 정령왕', species: 'water_spirit', spiritRank: 'king', scale: 1.12, accentHex: '#38bdf8' },
  { bossName: '바람의 정령왕 · 제피로스', bossTitle: '27층 계곡 정령왕', species: 'wind_spirit', spiritRank: 'king', scale: 1.12, accentHex: '#34d399' },
  { bossName: '불의 정령왕 · 이그니스', bossTitle: '28층 화산 정령왕', species: 'fire_spirit', spiritRank: 'king', scale: 1.14, accentHex: '#fb7185' },
  { bossName: '대지의 정령왕 · 테라노스', bossTitle: '29층 사막 정령왕', species: 'earth_spirit', spiritRank: 'king', scale: 1.14, accentHex: '#fbbf24' },
  { bossName: '시련의 정점 · 태초 현무패왕', bossTitle: '30층 최상층 최종 보스', species: 'black_tortoise_boss', scale: 1.32, accentHex: '#f59e0b' },
];

export const TRIAL_TOWER_FLOORS: TrialTowerFloorSpec[] = TRIAL_FLOOR_SEEDS.map((s, idx) => {
  const floor = idx + 1;
  const isMilestone = floor % 5 === 0;
  const hp = Math.round(180 + floor * 72 + floor * floor * 4.2 + (isMilestone ? 120 : 0));
  const attackDamage = Math.round(12 + floor * 2.15 + (isMilestone ? 5 : 0));
  const expReward = Math.round(115 + floor * 48 + floor * floor * 2.4);
  const essence = Math.max(2, Math.round(1 + floor * 0.65));
  const crystal = Math.max(0, Math.floor(floor * 0.45));
  const iron = Math.max(1, Math.floor(floor * 0.4));
  const potion = floor >= 20 ? 3 : floor >= 10 ? 2 : 1;
  const profile = getMonsterElementProfile(s.species);
  const rewardParts = [`정수 +${essence}`];
  if (crystal > 0) rewardParts.push(`수정 +${crystal}`);
  rewardParts.push(`물약 +${potion}`);
  if (isMilestone) rewardParts.push('마스터리 +1P');

  return {
    floor,
    bossName: `${floor}층 · ${s.bossName}`,
    bossTitle: s.bossTitle,
    species: s.species,
    spiritRank: s.spiritRank,
    hp,
    attackDamage,
    scale: s.scale,
    accentHex: s.accentHex,
    weakness: profile.weakness,
    expReward,
    rewardText: rewardParts.join(' · '),
    drops: {
      leather: Math.max(2, Math.floor(2 + floor * 0.28)),
      fang: Math.max(1, Math.floor(1 + floor * 0.3)),
      essence,
      iron,
      crystal,
      potion,
    },
  };
});

export interface TrialTowerHudState {
  activeFloor: number | null;
  highestClearedFloor: number;
  lastClearedFloor: number | null;
  nearTower: boolean;
  inDungeon: boolean;
  activeFilterHex: string | null;
  activeBossTitle: string | null;
}

export interface MultiplayerHudState {
  connected: boolean;
  transport?: 'ws' | 'http' | 'offline';
  serverHost?: string;
  roomId: string;
  roomGameMode?: GameMode;
  playerId: string | null;
  playerName: string;
  onlineCount: number;
  remotePlayers: Array<{
    id: string;
    name: string;
    x: number;
    z: number;
    yaw: number;
    playerClass: PlayerClassId;
    speed: number;
    isSprinting: boolean;
    hp?: number;
    maxHp?: number;
    level?: number;
  }>;
}

export interface SharedSpawnedMonsterPayload {
  id: string;
  eggId: SpawnEggId;
  x: number;
  z: number;
  worldTier: number;
  summonerName: string;
}

export interface FloatingFeedback {
  id: number;
  text: string;
  color: string;
  screenX: number;
  screenY: number;
}

export type HotbarItemId =
  | `weapon:${WeaponId}`
  | `armor:${ArmorId}`
  | `food:${FoodId}`
  | `material:${MaterialItemId}`
  | `egg:${SpawnEggId}`
  | 'action:gather'
  | 'action:sapling'
  | 'action:lantern'
  | 'action:potion'
  | 'action:food'
  | 'action:forge'
  | 'action:housing'
  | 'action:inventory'
  | 'action:expand';

export function getDefaultHotbarForClass(classId: PlayerClassId): HotbarItemId[] {
  const starter = getClassSpec(classId).starterWeapon;
  return [
    `weapon:${starter}`,
    'weapon:stone_axe',
    'weapon:stone_pickaxe',
    'action:sapling',
    'action:potion',
    'action:food',
    'action:housing',
  ];
}

export function getCreativeDefaultHotbarForClass(classId: PlayerClassId): HotbarItemId[] {
  const starter = getClassSpec(classId).starterWeapon;
  const legendaryByClass: Record<PlayerClassId, WeaponId> = {
    warrior: 'rune_greatsword',
    archer: 'azure_star_bow',
    healer: 'seraphic_staff',
    mage: 'astral_nova_staff',
    rogue: 'eclipse_dagger',
    martial_artist: 'dragon_fist_wraps',
    spellblade: 'sovereign_magic_sword',
    summoner: 'abyssal_sovereign_staff',
  };
  return [
    `weapon:${legendaryByClass[classId] || starter}`,
    'weapon:iron_axe',
    'weapon:iron_pickaxe',
    'action:housing',
    'action:sapling',
    'food:apple',
    'action:potion',
    'egg:forest_slime',
    'egg:azure_dragon_boss',
  ];
}

export const DEFAULT_HOTBAR_SLOTS: HotbarItemId[] = getDefaultHotbarForClass('warrior');

export interface HotbarOptionMeta {
  id: HotbarItemId;
  shortLabel: string;
  label: string;
  kind: 'weapon' | 'armor' | 'food' | 'material' | 'egg' | 'action';
  weaponId?: WeaponId;
  armorId?: ArmorId;
  foodId?: FoodId;
  materialId?: MaterialItemId;
  eggId?: SpawnEggId;
  accentHex?: string;
  secondaryHex?: string;
  hint: string;
}

export const HOTBAR_PICKER_OPTIONS: HotbarOptionMeta[] = [
  // Universal tools & class weapons
  { id: 'weapon:crystal_sword', shortLabel: '수정검', label: '수정 단검', kind: 'weapon', weaponId: 'crystal_sword', accentHex: '#67e8f9', hint: '전사 기본 검' },
  { id: 'weapon:hunter_blade', shortLabel: '송곳니검', label: '야수 송곳니 장검', kind: 'weapon', weaponId: 'hunter_blade', accentHex: '#fbbf24', hint: '전사 사냥검' },
  { id: 'weapon:essence_battleaxe', shortLabel: '정수도끼', label: '마력 정수 전투도끼', kind: 'weapon', weaponId: 'essence_battleaxe', accentHex: '#34d399', hint: '전사 전투도끼' },
  { id: 'weapon:rune_greatsword', shortLabel: '룬대검', label: '룬 수정 대검', kind: 'weapon', weaponId: 'rune_greatsword', accentHex: '#60a5fa', hint: '전사 전설 대검' },
  { id: 'weapon:recurve_bow', shortLabel: '리커브활', label: '사냥꾼 리커브 활', kind: 'weapon', weaponId: 'recurve_bow', accentHex: '#86efac', hint: '궁수 기본 활' },
  { id: 'weapon:windstrider_bow', shortLabel: '질풍장궁', label: '질풍 장궁', kind: 'weapon', weaponId: 'windstrider_bow', accentHex: '#34d399', hint: '궁수 고급 활' },
  { id: 'weapon:azure_star_bow', shortLabel: '청룡성궁', label: '청룡 성궁', kind: 'weapon', weaponId: 'azure_star_bow', accentHex: '#38bdf8', hint: '궁수 전설 활' },
  { id: 'weapon:emerald_wing_staff', shortLabel: '날개지팡이', label: '에메랄드 날개 지팡이', kind: 'weapon', weaponId: 'emerald_wing_staff', accentHex: '#6ee7b7', hint: '힐러 기본 지팡이' },
  { id: 'weapon:sanctuary_staff', shortLabel: '성역지팡이', label: '성역의 치유 지팡이', kind: 'weapon', weaponId: 'sanctuary_staff', accentHex: '#fde047', hint: '힐러 고급 지팡이' },
  { id: 'weapon:seraphic_staff', shortLabel: '세라핌봉', label: '세라핌 성광 지팡이', kind: 'weapon', weaponId: 'seraphic_staff', accentHex: '#fef08a', hint: '힐러 전설 지팡이' },
  { id: 'weapon:crystal_wand', shortLabel: '수정마법봉', label: '푸른 수정 마법봉', kind: 'weapon', weaponId: 'crystal_wand', accentHex: '#c084fc', hint: '마법사 기본 봉' },
  { id: 'weapon:amethyst_wand', shortLabel: '자수정봉', label: '자수정 비전 지팡이', kind: 'weapon', weaponId: 'amethyst_wand', accentHex: '#a855f7', hint: '마법사 고급 봉' },
  { id: 'weapon:astral_nova_staff', shortLabel: '별빛지팡이', label: '별빛 대마도사 지팡이', kind: 'weapon', weaponId: 'astral_nova_staff', accentHex: '#f0abfc', hint: '마법사 전설 봉' },
  { id: 'weapon:tactical_dagger', shortLabel: '전술단검', label: '전술 강철 단검', kind: 'weapon', weaponId: 'tactical_dagger', accentHex: '#cbd5e1', hint: '도적 기본 단검' },
  { id: 'weapon:viper_dagger', shortLabel: '맹독단검', label: '맹독 쌍아 단검', kind: 'weapon', weaponId: 'viper_dagger', accentHex: '#4ade80', hint: '도적 고급 단검' },
  { id: 'weapon:eclipse_dagger', shortLabel: '월식단검', label: '월식 그림자 단검', kind: 'weapon', weaponId: 'eclipse_dagger', accentHex: '#38bdf8', hint: '도적 전설 단검' },
  { id: 'weapon:cloth_wraps', shortLabel: '맨손붕대', label: '수련자 맨손 붕대', kind: 'weapon', weaponId: 'cloth_wraps', accentHex: '#fca5a5', hint: '무도가 기본 맨손' },
  { id: 'weapon:iron_knuckles', shortLabel: '강철붕대', label: '강철 투기 완갑 붕대', kind: 'weapon', weaponId: 'iron_knuckles', accentHex: '#fb923c', hint: '무도가 고급 맨손' },
  { id: 'weapon:dragon_fist_wraps', shortLabel: '용권붕대', label: '용권 파동 붕대', kind: 'weapon', weaponId: 'dragon_fist_wraps', accentHex: '#fbbf24', hint: '무도가 전설 맨손' },
  { id: 'weapon:arcane_rune_sword', shortLabel: '비전룬검', label: '청휘 비전 룬검', kind: 'weapon', weaponId: 'arcane_rune_sword', accentHex: '#38bdf8', hint: '마도사 기본 검' },
  { id: 'weapon:astral_spellblade', shortLabel: '성좌마검', label: '성좌 마도 장검', kind: 'weapon', weaponId: 'astral_spellblade', accentHex: '#60a5fa', hint: '마도사 고급 검' },
  { id: 'weapon:sovereign_magic_sword', shortLabel: '창성마검', label: '천공 창성 마검', kind: 'weapon', weaponId: 'sovereign_magic_sword', accentHex: '#22d3ee', hint: '마도사 전설 검' },
  { id: 'weapon:soul_flame_staff', shortLabel: '영혼봉', label: '영혼 불꽃 소환봉', kind: 'weapon', weaponId: 'soul_flame_staff', accentHex: '#a855f7', hint: '소환사 기본 봉' },
  { id: 'weapon:phantom_pact_staff', shortLabel: '계약봉', label: '망령 계약의 지팡이', kind: 'weapon', weaponId: 'phantom_pact_staff', accentHex: '#c084fc', hint: '소환사 고급 봉' },
  { id: 'weapon:abyssal_sovereign_staff', shortLabel: '심연봉', label: '심연 지배자의 영혼봉', kind: 'weapon', weaponId: 'abyssal_sovereign_staff', accentHex: '#e879f9', hint: '소환사 전설 봉' },
  { id: 'weapon:stone_axe', shortLabel: '석재도끼', label: '석재 벌목 도끼', kind: 'weapon', weaponId: 'stone_axe', accentHex: '#e2c18a', hint: '공용 벌목 도끼' },
  { id: 'weapon:stone_pickaxe', shortLabel: '석재곡괭이', label: '석재 채광 곡괭이', kind: 'weapon', weaponId: 'stone_pickaxe', accentHex: '#cbd5e1', hint: '공용 채광 곡괭이' },
  { id: 'weapon:iron_axe', shortLabel: '강철도끼', label: '제련 강철 도끼', kind: 'weapon', weaponId: 'iron_axe', accentHex: '#93c5fd', hint: '공용 고급 도끼' },
  { id: 'weapon:iron_pickaxe', shortLabel: '강철곡괭이', label: '제련 강철 곡괭이', kind: 'weapon', weaponId: 'iron_pickaxe', accentHex: '#bae6fd', hint: '공용 고급 곡괭이' },
  { id: 'action:sapling', shortLabel: '묘목', label: '묘목 심기', kind: 'action', accentHex: '#86efac', hint: '원목 1개 소모 (크리에이티브 무료)' },
  { id: 'action:lantern', shortLabel: '횃불', label: '개척지 횃불', kind: 'action', accentHex: '#fde047', hint: '원목 2 · 석재 1 소모 (크리에이티브 무료)' },
  { id: 'action:potion', shortLabel: '치유물약', label: '치유 물약 사용', kind: 'action', accentHex: '#4ade80', hint: 'HP +50 · 스태미나 +40' },
  { id: 'action:food', shortLabel: '음식', label: '음식 먹기 (배고픔 회복)', kind: 'action', accentHex: '#fb923c', hint: '선택한 음식 섭취 · 배고픔 회복' },
  { id: 'action:gather', shortLabel: '채집/공격', label: '채집 · 전투 공격', kind: 'action', accentHex: '#f7f3ea', hint: '가장 가까운 대상 상호작용' },
  { id: 'action:forge', shortLabel: '제작대', label: '제작대 이용 안내', kind: 'action', accentHex: '#f59e0b', hint: '하우징 가구 제작대(나무 2·돌 3) 앞에서 F키' },
  { id: 'action:housing', shortLabel: '하우징', label: '하우징 건축 모드', kind: 'action', accentHex: '#38f2c8', hint: '집·농사토지·조리대·제작대 설치 (H)' },
  { id: 'action:inventory', shortLabel: '가방', label: '인벤토리 · 장비', kind: 'action', accentHex: '#7dd3fc', hint: '보유 자원·음식·전리품 관리' },
  { id: 'action:expand', shortLabel: '확장', label: '월드 확장', kind: 'action', accentHex: '#86efac', hint: '프론티어 구역 개방' },
];

export const ALL_CREATIVE_HOTBAR_OPTIONS: HotbarOptionMeta[] = [
  ...HOTBAR_PICKER_OPTIONS,
  ...ARMORS_CATALOG.map((a): HotbarOptionMeta => ({
    id: `armor:${a.id}`,
    shortLabel: a.name.length > 6 ? `${a.name.slice(0, 6)}` : a.name,
    label: a.name,
    kind: 'armor',
    armorId: a.id,
    accentHex: a.accentHex,
    hint: `${a.tierLabel} · HP +${a.bonusHp}`,
  })),
  ...FOOD_CATALOG.map((f): HotbarOptionMeta => ({
    id: `food:${f.id}`,
    shortLabel: f.shortLabel,
    label: f.name,
    kind: 'food',
    foodId: f.id,
    accentHex: f.colorHex,
    hint: `배고픔 +${f.hungerRestore} · ${f.sourceLabel}`,
  })),
  ...MATERIAL_ITEMS_CATALOG.map((m): HotbarOptionMeta => ({
    id: `material:${m.id}`,
    shortLabel: m.shortLabel,
    label: m.name,
    kind: 'material',
    materialId: m.id,
    accentHex: m.accentHex,
    hint: m.hint,
  })),
  ...SPAWN_EGGS_CATALOG.map((e): HotbarOptionMeta => ({
    id: `egg:${e.id}`,
    shortLabel: e.shortLabel,
    label: e.name,
    kind: 'egg',
    eggId: e.id,
    accentHex: e.accentHex,
    secondaryHex: e.secondaryHex,
    hint: e.description,
  })),
];

export function getHotbarOptionMeta(id: HotbarItemId): HotbarOptionMeta {
  return (
    ALL_CREATIVE_HOTBAR_OPTIONS.find((o) => o.id === id) ||
    HOTBAR_PICKER_OPTIONS[0]
  );
}

export type QuestId =
  | 'gather_wood_10'
  | 'mine_stone_8'
  | 'hunt_leather_4'
  | 'defeat_mid_boss'
  | 'forge_first_tool'
  | 'plant_saplings_2'
  | 'expand_tier_2'
  | 'mine_iron_6'
  | 'night_lantern_watch'
  | 'expand_tier_3';

export interface QuestSnapshot {
  id: QuestId;
  title: string;
  description: string;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  rewardText: string;
}

export type DailyQuestId =
  | 'daily_gather_wood'
  | 'daily_mine_ore'
  | 'daily_hunt_monsters'
  | 'daily_harvest_food'
  | 'daily_build_or_plant'
  | 'daily_coop_challenge';

export interface DailyQuestSpec {
  id: DailyQuestId;
  title: string;
  description: string;
  target: number;
  rewardText: string;
  expReward: number;
  masteryPoints?: number;
  invReward: Partial<Inventory>;
}

export const DAILY_QUESTS_CATALOG: DailyQuestSpec[] = [
  {
    id: 'daily_gather_wood',
    title: '오늘의 벌목 의뢰',
    description: '초원·숲의 나무를 벌목해 원목 8개를 확보하세요. (멀티 협동 공유)',
    target: 8,
    rewardText: '+60 EXP · 석재 +4 · 사과 +3',
    expReward: 60,
    invReward: { stone: 4, apple: 3 },
  },
  {
    id: 'daily_mine_ore',
    title: '오늘의 광맥 채광',
    description: '석재·철광석·마력 수정 광맥에서 광물 6개를 채광하세요. (멀티 협동 공유)',
    target: 6,
    rewardText: '+65 EXP · 철광석 +3 · 원목 +3',
    expReward: 65,
    invReward: { iron: 3, wood: 3 },
  },
  {
    id: 'daily_hunt_monsters',
    title: '오늘의 몬스터·정령 토벌',
    description: '필드 몬스터 또는 원소 정령 5마리를 처치하세요. (멀티 협동 공유)',
    target: 5,
    rewardText: '+85 EXP · 치유 물약 +2 · 정수 +2',
    expReward: 85,
    invReward: { potion: 2, essence: 2 },
  },
  {
    id: 'daily_harvest_food',
    title: '오늘의 자연 식량 수확',
    description: '사과·베리·버섯·당근·벌꿀 등 자연 음식을 5개 채집하세요. (멀티 협동 공유)',
    target: 5,
    rewardText: '+55 EXP · 벌꿀 +2 · 당근 +2',
    expReward: 55,
    invReward: { honey: 2, carrot: 2 },
  },
  {
    id: 'daily_build_or_plant',
    title: '오늘의 개척과 건축',
    description: '하우징 부품을 설치하거나 묘목을 3회 심어 월드를 가꾸세요. (멀티 협동 공유)',
    target: 3,
    rewardText: '+70 EXP · 원목 +5 · 석재 +5',
    expReward: 70,
    invReward: { wood: 5, stone: 5 },
  },
  {
    id: 'daily_coop_challenge',
    title: '오늘의 보스·협동 도전',
    description: '중간 보스·시련의 탑 보스를 토벌하거나 멀티 동료와 함께 1회 도전하세요.',
    target: 1,
    rewardText: '+140 EXP · 마력 수정 +3 · 스킬 +1P',
    expReward: 140,
    masteryPoints: 1,
    invReward: { crystal: 3 },
  },
];

export interface DailyQuestSnapshot {
  id: DailyQuestId;
  title: string;
  description: string;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  rewardText: string;
  lastContributor?: string;
}

export interface DailyQuestsHudState {
  dateKey: string;
  quests: DailyQuestSnapshot[];
  coopSynced: boolean;
  completedCount: number;
  totalCount: number;
  allClearClaimed: boolean;
}

// 탈것 종류 (Mount Type)
export type MountType = 'frost_wolf' | 'white_tiger' | 'shadow_horse' | 'golden_stag';

export interface MountSpec {
  id: MountType;
  name: string;
  speedMultiplier: number;
  speedLabel: string;
  accentHex: string;
  description: string;
  howToObtain: string;
}

export const MOUNT_CATALOG: MountSpec[] = [
  {
    id: 'frost_wolf',
    name: '설원 늑대',
    speedMultiplier: 1.85,
    speedLabel: '+85%',
    accentHex: '#38bdf8',
    description: '설원의 혹한을 가르는 날렵하고 강인한 빙결 늑대 탈것입니다.',
    howToObtain: '야생 늑대에게 먹이(고기/사과) 주기 또는 제작대 안장 길들이기',
  },
  {
    id: 'white_tiger',
    name: '백호',
    speedMultiplier: 1.95,
    speedLabel: '+95%',
    accentHex: '#f59e0b',
    description: '위엄 넘치는 신수 백호로 매우 빠른 이동 속도와 위압감을 자랑합니다.',
    howToObtain: '고대 시련 또는 작업대 [명품 호랑이 안장] 제작을 통해 해금',
  },
  {
    id: 'shadow_horse',
    name: '흑마',
    speedMultiplier: 1.80,
    speedLabel: '+80%',
    accentHex: '#a855f7',
    description: '칠흑의 갈기를 휘날리는 충직한 준마로 안정적인 장거리 질주를 제공합니다.',
    howToObtain: '야생 동물에게 당근/밀 먹이 주기 또는 작업대 [모험가 안장] 제작',
  },
  {
    id: 'golden_stag',
    name: '황금 순록',
    speedMultiplier: 1.90,
    speedLabel: '+90%',
    accentHex: '#fbbf24',
    description: '황금빛 뿔을 가진 신비로운 숲의 수호 순록입니다.',
    howToObtain: '숲의 야생 사슴에게 산딸기/버섯 주기 또는 마력 수정으로 길들이기',
  },
];

export interface HudSnapshot {
  phase: GamePhase;
  gameMode: GameMode;
  worldId: string | null;
  worldName: string;
  playerClass: PlayerClassId;
  worldTier: number;
  zoneName: string;
  worldRadius: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  hunger: number;
  maxHunger: number;
  selectedFood: FoodId;
  cameraMode: CameraPerspectiveMode;
  cameraLocked: boolean;
  isFullscreen: boolean;
  isSprinting: boolean;
  isGrounded: boolean;
  isFlying: boolean;
  isSwimming: boolean;
  breath: number;
  maxBreath: number;
  level: number;
  exp: number;
  nextExp: number;
  inventory: Inventory;
  upgrades: PlayerUpgrades;
  ownedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  ownedArmors: ArmorId[];
  equippedArmor: ArmorId;
  autoEquipTool: boolean;
  hotbarSlots: HotbarItemId[];
  quests: QuestSnapshot[];
  dailyQuests: DailyQuestsHudState;
  activeEmote: EmoteId | null;
  nearbyHint: InteractableHint | null;
  gatherProgress: number;
  isGathering: boolean;
  placedLanterns: number;
  plantedSaplings: number;
  harvestedTotal: number;
  monstersDefeated: number;
  bossesDefeated: number;
  activeBoss: BossHudSnapshot | null;
  // Warrior Skill Mastery & Proficiency System
  warriorSkills: WarriorSkillSnapshot[];
  allSkills: WarriorSkillSnapshot[];
  equippedSkillSlots: [AnySkillId, AnySkillId, AnySkillId, AnySkillId];
  effectiveSkillSlots: EffectiveSkillSlotHud[];
  advancementTier: 0 | 1 | 2;
  capturedMonsters: MonsterSpecies[];
  activeSummons: ActiveSummonHud[];
  skillMasteryPoints: number;
  warcryBuffRemaining: number;
  warcryBuffDuration: number;
  proficiencies: ProficiencySnapshot[];
  // Jewel Mastery (under Armor in Inventory)
  equippedJewels: Array<JewelId | null>;
  jewelBonuses: JewelBonusSummary;
  // Waterfall Hidden Cavern & Wave Drop Intro
  inWaterfallCavern: boolean;
  inVolcanoCavern: boolean;
  waveDropIntroEvent: { seq: number; title: string; name: string; subtitle: string } | null;
  minimapEntities: MinimapEntity[];
  bannerMessage: string | null;
  webglError: string | null;
  // Time of Day & Weather
  timeOfDay: number;
  timeClockText: string;
  timePhaseLabel: string;
  timePaused: boolean;
  weather: WeatherKind;
  weatherLabel: string;
  autoWeather: boolean;
  rainGrowthBoost: boolean;
  windStrength: number;
  // Night-specific wildlife (20:00 - 04:00)
  nightCreaturesActive: boolean;
  // Adaptive Day/Night BGM
  bgmEnabled: boolean;
  bgmThemeLabel: string;
  // ArcheAge Housing & World Save State
  housing: HousingHudState;
  multiplayer: MultiplayerHudState;
  trialTower: TrialTowerHudState;
  nearbyMonsters: NearbyMonsterOverlay[];
  mapPings: MapPing[];
  lastSavedAt: number | null;
  hasSavedGame: boolean;
  saveSummary: SaveMetaSummary | null;
  playerStats?: PlayerStatistics;
  fps?: number;
  // 관전 시스템
  spectatingPlayerId?: string | null;
  spectatingPlayerName?: string | null;
  // 탈것 시스템 (호랑이/설원늑대/흑마/황금순록)
  isMounted?: boolean;
  mountType?: MountType | null;
  unlockedMounts?: MountType[];
  // 하우징 수호 펫 시스템
  guardianPetActive?: boolean;
  guardianPetHp?: number;
  guardianPetMaxHp?: number;
  guardianPetTargetName?: string | null;
  // 순간이동 요청 시스템 (Teleport Request)
  pendingTeleportRequest?: {
    fromPlayerId: string;
    fromPlayerName: string;
  } | null;
}
