import type { EnemyKind, PowerUpKind, WorldId } from './GameConfig.ts';
import { getWorldConfig } from './WorldManager.ts';

export interface GroundSegment {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MovingPlatformDef {
  x: number;
  y: number;
  dx: number;
  dy: number;
  durationMs: number;
}

export interface BlockDef {
  x: number;
  y: number;
  kind: 'break' | 'question';
  reward?: 'coins' | PowerUpKind;
}

export interface SpringDef {
  x: number;
  y: number;
}

export interface EnemyDef {
  x: number;
  y: number;
  kind: EnemyKind;
  patrolRange?: number;
}

export interface CoinDef {
  x: number;
  y: number;
}

export interface PowerUpDef {
  x: number;
  y: number;
  kind: PowerUpKind;
}

export interface HazardDef {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PropDef {
  x: number;
  y: number;
  key:
    | 'prop_bush'
    | 'prop_flowers'
    | 'prop_sign'
    | 'prop_cottage'
    | 'prop_fence'
    | 'prop_magic_lotus'
    | 'prop_star_pillar'
    | 'prop_star_lantern';
  scale?: number;
}

export interface FallingPlatformDef {
  x: number;
  y: number;
  w?: number;
}

export interface BreakableWallDef {
  x: number;
  y: number;
  h?: number;
  rewardCoins?: number;
}

export interface PressureSwitchDef {
  id: string;
  x: number;
  y: number;
  doorId: string;
}

export interface LockedDoorDef {
  id: string;
  x: number;
  y: number;
  h?: number;
}

export interface RotatingPlatformDef {
  cx: number;
  cy: number;
  radius: number;
  speed: number;
  count?: number;
}

export interface TimedTrapDef {
  x: number;
  y: number;
  cycleMs: number;
  offsetMs: number;
}

export interface InteractableDef {
  x: number;
  y: number;
  kind: 'crate' | 'pot';
  reward?: 'coins' | 'heart';
}

export interface LadderDef {
  x: number;
  y: number;
  h: number;
}

export interface SecretZoneDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rewardCoins: number;
}

export interface NpcDef {
  id: string;
  name: string;
  role: 'shop' | 'guide';
  x: number;
  y: number;
  greeting: string;
  voiceText?: string;
}

export interface GuideTriggerDef {
  id: string;
  x: number;
  /** Roman Urdu subtitle */
  text: string;
  /** Hindi Devanagari voice */
  voiceText?: string;
  mood: 'idle' | 'happy' | 'talk' | 'worried' | 'scared' | 'curious';
}

export type LevelArchetype =
  | 'meadow_journey'
  | 'sky_ascension'
  | 'bridge_gauntlet'
  | 'gate_puzzle'
  | 'cavern_secrets'
  | 'spinning_ruins'
  | 'trap_corridor'
  | 'vertical_tower'
  | 'grand_approach'
  | 'boss_arena';

export interface LevelData {
  worldId: WorldId;
  levelId: number;
  name: string;
  archetype?: LevelArchetype;
  isBossLevel: boolean;
  worldWidth: number;
  worldHeight: number;
  spawnX: number;
  spawnY: number;
  goalX: number;
  goalY: number;
  checkpoint?: { x: number; y: number };
  grounds: GroundSegment[];
  movingPlatforms: MovingPlatformDef[];
  fallingPlatforms?: FallingPlatformDef[];
  breakableWalls?: BreakableWallDef[];
  pressureSwitches?: PressureSwitchDef[];
  lockedDoors?: LockedDoorDef[];
  rotatingPlatforms?: RotatingPlatformDef[];
  timedTraps?: TimedTrapDef[];
  interactables?: InteractableDef[];
  ladders?: LadderDef[];
  secretZones?: SecretZoneDef[];
  blocks: BlockDef[];
  springs: SpringDef[];
  enemies: EnemyDef[];
  coins: CoinDef[];
  powerUps: PowerUpDef[];
  hazards: HazardDef[];
  decos: Array<{ x: number; y: number; scale: number }>;
  props: PropDef[];
  npcs?: NpcDef[];
  guideTriggers: GuideTriggerDef[];
  bossArena?: {
    minX: number;
    maxX: number;
    spawnX: number;
    spawnY: number;
  };
}

function addCoinArc(
  coins: CoinDef[],
  startX: number,
  endX: number,
  baseY: number,
  peakHeight: number,
  count: number
): void {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = startX + (endX - startX) * t;
    const y = baseY - Math.sin(t * Math.PI) * peakHeight;
    coins.push({ x, y });
  }
}

/**
 * Handcrafted classic Mario-inspired Green Valley Level 1 ("Sunny Meadow")
 * Six memorable acts: Cozy Village -> First Jump & Stomp -> Question Terrace & Sky Garden
 * -> Moving Bridge River -> Checkpoint Grove & Secret Ledge -> Rising Staircase & Star Gate!
 */
function buildGreenValleyLevel1(): LevelData {
  const grounds: GroundSegment[] = [
    // Act 1: Cozy starting village meadow
    { x: 0, y: 580, w: 1080, h: 160 },
    // Act 2: Friendly stepping island & enemy terrace
    { x: 1230, y: 540, w: 620, h: 200 },
    // Elevated fun platform terrace
    { x: 1990, y: 490, w: 660, h: 250 },
    // Act 3: Secret Sky Garden above Question blocks!
    { x: 2120, y: 270, w: 340, h: 42 },
    // Secret Bonus Hidden Alcove tucked low below the river bridge!
    { x: 2730, y: 610, w: 340, h: 40 },
    // Act 4: Wide scenic river crossing landing
    { x: 3140, y: 560, w: 680, h: 180 },
    // Secret cloud ledge reachable by pink spring mushroom
    { x: 3320, y: 310, w: 300, h: 42 },
    // Act 5: Checkpoint grove & bat-swing challenge
    { x: 3980, y: 560, w: 720, h: 180 },
    // Act 6: Rolling final hills & rising staircase courtyard
    { x: 4860, y: 520, w: 540, h: 220 },
    { x: 5400, y: 465, w: 220, h: 275 },
    { x: 5760, y: 560, w: 780, h: 180 },
  ];

  const coins: CoinDef[] = [];
  // Welcoming coin ribbon leading into the adventure
  addCoinArc(coins, 370, 580, 515, 32, 4);
  // First jump guiding arc
  addCoinArc(coins, 1085, 1235, 480, 92, 5);
  // Coin row above terrace
  addCoinArc(coins, 1410, 1700, 470, 26, 5);
  // Second jump guiding arc
  addCoinArc(coins, 1855, 2005, 440, 82, 4);
  // Sky Garden bonus treasure coins!
  addCoinArc(coins, 2160, 2420, 215, 24, 6);
  // River moving platform arc
  addCoinArc(coins, 2720, 3060, 430, 55, 5);
  // Secret ledge coins above spring
  addCoinArc(coins, 3360, 3580, 255, 20, 5);
  // Checkpoint celebration coins
  addCoinArc(coins, 4120, 4400, 490, 34, 5);
  // Rolling hill climb
  addCoinArc(coins, 4960, 5340, 455, 46, 5);
  // Victory sprint arc over final gap!
  addCoinArc(coins, 5600, 5770, 410, 88, 5);
  addCoinArc(coins, 5900, 6160, 490, 30, 4);

  // Bonus hidden coin stash tucked underneath the river bridge!
  addCoinArc(coins, 2780, 2980, 565, 16, 5);

  return {
    worldId: 1,
    levelId: 1,
    name: 'Naya Safar',
    isBossLevel: false,
    worldWidth: 6540,
    worldHeight: 740,
    spawnX: 170,
    spawnY: 495,
    goalX: 6300,
    goalY: 476,
    checkpoint: { x: 4080, y: 510 },
    grounds,
    movingPlatforms: [
      { x: 2780, y: 520, dx: 0, dy: -90, durationMs: 2100 },
      { x: 2960, y: 465, dx: 110, dy: 0, durationMs: 2400 },
    ],
    blocks: [
      // Classic Mario opening ? block line!
      { x: 690, y: 420, kind: 'question', reward: 'coins' },
      { x: 748, y: 420, kind: 'break' },
      { x: 806, y: 420, kind: 'question', reward: 'double_coin' },
      // Mid-terrace crates & power-up
      { x: 1500, y: 380, kind: 'break' },
      { x: 1558, y: 380, kind: 'question', reward: 'speed' },
      { x: 1616, y: 380, kind: 'break' },
      // Sky garden treasure block
      { x: 2290, y: 120, kind: 'question', reward: 'star' },
      // Secret crate stack
      { x: 3440, y: 410, kind: 'break' },
      { x: 3498, y: 410, kind: 'break' },
      // Staircase bonus block
      { x: 5100, y: 360, kind: 'question', reward: 'star' },
      { x: 5158, y: 360, kind: 'break' },
    ],
    springs: [
      { x: 2055, y: 468 },
      { x: 3020, y: 588 },
      { x: 3230, y: 538 },
      { x: 4610, y: 538 },
    ],
    enemies: [
      { x: 1560, y: 495, kind: 'walker', patrolRange: 140 },
      { x: 2340, y: 445, kind: 'jumper', patrolRange: 125 },
      { x: 2880, y: 320, kind: 'flyer', patrolRange: 150 },
      { x: 3620, y: 515, kind: 'walker', patrolRange: 130 },
      { x: 4320, y: 515, kind: 'armored', patrolRange: 120 },
      { x: 5040, y: 475, kind: 'walker', patrolRange: 125 },
      { x: 5260, y: 475, kind: 'jumper', patrolRange: 110 },
      { x: 5510, y: 420, kind: 'armored', patrolRange: 80 },
      { x: 6020, y: 515, kind: 'walker', patrolRange: 100 },
    ],
    coins,
    powerUps: [
      { x: 2290, y: 210, kind: 'double_coin' },
      { x: 3470, y: 245, kind: 'star' },
      { x: 4220, y: 505, kind: 'heart' },
    ],
    hazards: [
      { x: 1080, y: 650, w: 150, h: 90 },
      { x: 1850, y: 650, w: 140, h: 90 },
      { x: 2650, y: 650, w: 490, h: 90 },
      { x: 3820, y: 650, w: 160, h: 90 },
      { x: 4700, y: 650, w: 160, h: 90 },
      { x: 5620, y: 650, w: 140, h: 90 },
    ],
    decos: [
      { x: 75, y: 580, scale: 1.08 },
      { x: 960, y: 580, scale: 0.92 },
      { x: 1310, y: 540, scale: 0.96 },
      { x: 2560, y: 490, scale: 1.08 },
      { x: 3730, y: 560, scale: 1.0 },
      { x: 4460, y: 560, scale: 1.05 },
      { x: 4940, y: 520, scale: 0.95 },
      { x: 5860, y: 560, scale: 1.1 },
      { x: 6430, y: 560, scale: 1.18 },
    ],
    props: [
      // Starting cozy village
      { x: 220, y: 580, key: 'prop_cottage', scale: 1.0 },
      { x: 340, y: 580, key: 'prop_fence', scale: 0.9 },
      { x: 450, y: 580, key: 'prop_sign', scale: 1.0 },
      { x: 555, y: 580, key: 'prop_bush', scale: 1.05 },
      { x: 660, y: 580, key: 'prop_flowers', scale: 1.0 },
      { x: 890, y: 580, key: 'prop_bush', scale: 0.9 },
      // Island 2
      { x: 1400, y: 540, key: 'prop_flowers', scale: 1.05 },
      { x: 1690, y: 540, key: 'prop_bush', scale: 1.0 },
      { x: 1790, y: 540, key: 'prop_sign', scale: 0.9 },
      // Terrace 3
      { x: 2180, y: 490, key: 'prop_fence', scale: 0.85 },
      { x: 2420, y: 490, key: 'prop_flowers', scale: 1.0 },
      // Sky garden flowers!
      { x: 2200, y: 270, key: 'prop_flowers', scale: 0.95 },
      // River landing
      { x: 3310, y: 560, key: 'prop_bush', scale: 1.05 },
      { x: 3560, y: 560, key: 'prop_flowers', scale: 1.0 },
      // Checkpoint grove
      { x: 4160, y: 560, key: 'prop_cottage', scale: 0.82 },
      { x: 4380, y: 560, key: 'prop_bush', scale: 0.95 },
      // Final sprint & victory courtyard
      { x: 5180, y: 520, key: 'prop_flowers', scale: 1.05 },
      { x: 5940, y: 560, key: 'prop_fence', scale: 0.9 },
      { x: 6120, y: 560, key: 'prop_bush', scale: 1.1 },
      { x: 6200, y: 560, key: 'prop_flowers', scale: 1.1 },
      { x: 6390, y: 560, key: 'prop_flowers', scale: 1.1 },
    ],
    npcs: [
      {
        id: 'npc_chacha_hakim',
        name: 'Chacha Hakim (Shop)',
        role: 'shop',
        x: 420,
        y: 534,
        greeting: 'Assalam-o-Alaikum Subhan! Bat upgrades aur naye libas dekhne hain? E dabao!',
        voiceText: 'आओ सुभान! नए बैट अपग्रेड और शानदार लिबास तैयार हैं!',
      },
      {
        id: 'npc_guide_gaon',
        name: 'Ustad Noor',
        role: 'guide',
        x: 840,
        y: 534,
        greeting: 'Pul ke neeche chhupa khazana aur upar aasmani bagicha zaroor dekhna!',
        voiceText: 'पुल के नीचे छुपा खज़ाना और ऊपर आसमानी बगीचा ज़रूर देखना!',
      },
    ],
    guideTriggers: [
      {
        id: 'gv1_start',
        x: 185,
        text: 'Chalo Subhan! Aage badho, chhalang lagao aur apna lakri ka bat dikhao!',
        voiceText: 'चलो सुभान! आगे बढ़ो, छलांग लगाओ और अपना लकड़ी का बैट इस्तेमाल करो!',
        mood: 'happy',
      },
      {
        id: 'gv1_blocks',
        x: 560,
        text: 'Neeche se in chamakte sawaliya dibbon ko maaro — sikke aur taqat milegi!',
        voiceText: 'नीचे से इन चमकते सवालिया डिब्बों को मारो — सिक्के और ताक़त मिलेगी!',
        mood: 'talk',
      },
      {
        id: 'gv1_gap',
        x: 920,
        text: 'Sunehre sikkon ka peecha karte hue darya ke upar se koodo!',
        voiceText: 'सुनहरे सिक्कों का पीछा करते हुए नदी के ऊपर से कूदो!',
        mood: 'talk',
      },
      {
        id: 'gv1_enemy',
        x: 1290,
        text: 'Subhan, aage dushman hai! Uspar koodo ya bat se maaro!',
        voiceText: 'सुभान, आगे दुश्मन है! उस पर कूदो या अपने बैट से मारो!',
        mood: 'worried',
      },
      {
        id: 'gv1_sky',
        x: 1995,
        text: 'Gulabi mushroom par uchlo aur aasman ke chhupe bagiche tak pahuncho!',
        voiceText: 'गुलाबी मशरूम पर उछलो और आसमान के गुप्त बगीचे तक पहुँचो!',
        mood: 'happy',
      },
      {
        id: 'gv1_secret',
        x: 2610,
        text: 'Subhan! Pul ke neeche dekho — wahan chhupa hua khazana hai!',
        voiceText: 'सुभान! धीरे से पुल के नीचे देखो — वहाँ छुपा हुआ खज़ाना है!',
        mood: 'happy',
      },
      {
        id: 'gv1_armored',
        x: 4060,
        text: 'Dhyan se! Is dushman par kaante hain — ise lakri ke bat se harao!',
        voiceText: 'ध्यान से! इस दुश्मन पर काँटे हैं — इसे बैट से हराना होगा!',
        mood: 'worried',
      },
      {
        id: 'gv1_finish',
        x: 5790,
        text: 'Wah Subhan! Tum manzil ke jadui darwaze tak pahunch gaye!',
        voiceText: 'वाह सुभान! तुम मंज़िल के जादुई दरवाज़े तक पहुँच गए!',
        mood: 'happy',
      },
    ],
  };
}

function buildBossLevel(worldId: WorldId, levelId: number): LevelData {
  const world = getWorldConfig(worldId);
  const arenaMinX = 280;
  const arenaMaxX = 1480;
  const bossProps: PropDef[] =
    worldId === 1
      ? [
          { x: 380, y: 580, key: 'prop_bush', scale: 1.0 },
          { x: 1300, y: 580, key: 'prop_flowers', scale: 1.05 },
        ]
      : worldId === 6
      ? [
          { x: 310, y: 580, key: 'prop_star_pillar', scale: 1.05 },
          { x: 540, y: 580, key: 'prop_magic_lotus', scale: 1.0 },
          { x: 840, y: 580, key: 'prop_star_lantern', scale: 1.0 },
          { x: 1140, y: 580, key: 'prop_magic_lotus', scale: 1.0 },
          { x: 1370, y: 580, key: 'prop_star_pillar', scale: 1.05 },
        ]
      : [];

  return {
    worldId,
    levelId,
    name: world.levelNames[levelId - 1] ?? world.bossName,
    archetype: 'boss_arena',
    isBossLevel: true,
    worldWidth: 1680,
    worldHeight: 740,
    spawnX: 190,
    spawnY: 480,
    goalX: 1520,
    goalY: 476,
    grounds:
      worldId === 6
        ? [
            { x: 0, y: 580, w: 1680, h: 160 },
            { x: 310, y: 410, w: 230, h: 36 },
            { x: 725, y: 315, w: 230, h: 36 },
            { x: 1140, y: 410, w: 230, h: 36 },
          ]
        : [
            { x: 0, y: 580, w: 1680, h: 160 },
            { x: 360, y: 420, w: 220, h: 36 },
            { x: 740, y: 340, w: 220, h: 36 },
            { x: 1120, y: 420, w: 220, h: 36 },
          ],
    movingPlatforms:
      worldId >= 4
        ? [{ x: 840, y: 470, dx: 180, dy: 0, durationMs: 2600 }]
        : [],
    interactables: [
      { x: 180, y: 556, kind: 'pot', reward: 'coins' },
      { x: 1470, y: 556, kind: 'crate', reward: 'heart' },
    ],
    blocks: [{ x: 822, y: 210, kind: 'question', reward: 'heart' }],
    springs: [
      { x: 260, y: 558 },
      { x: 1400, y: 558 },
    ],
    enemies: [],
    coins: [
      { x: 420, y: 370 },
      { x: 470, y: 370 },
      { x: 520, y: 370 },
      { x: 1180, y: 370 },
      { x: 1230, y: 370 },
      { x: 1280, y: 370 },
    ],
    powerUps: [
      { x: 850, y: 268, kind: 'heart' },
      { x: 1230, y: 330, kind: 'speed' },
    ],
    hazards: [],
    decos: [
      { x: 140, y: 580, scale: 1.0 },
      { x: 1540, y: 580, scale: 1.0 },
    ],
    props: bossProps,
    guideTriggers: [
      {
        id: `boss_${worldId}_warn`,
        x: 210,
        text: `Hoshiyar Subhan! ${world.bossName} aa gaya! Koodo ya bat ghuma kar harao!`,
        voiceText: `होशियार सुभान! ${world.bossName} आ गया! कूदो या बैट घुमाकर हराओ!`,
        mood: 'scared',
      },
    ],
    bossArena: {
      minX: arenaMinX,
      maxX: arenaMaxX,
      spawnX: 1160,
      spawnY: 460,
    },
  };
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const ARCHETYPE_BY_LEVEL: LevelArchetype[] = [
  'meadow_journey',
  'sky_ascension',
  'bridge_gauntlet',
  'gate_puzzle',
  'cavern_secrets',
  'spinning_ruins',
  'trap_corridor',
  'vertical_tower',
  'grand_approach',
  'boss_arena',
];

function getArchetype(worldId: WorldId, levelId: number): LevelArchetype {
  if (worldId === 6) {
    if (levelId === 1) return 'sky_ascension';
    if (levelId === 2) return 'spinning_ruins';
    return 'boss_arena';
  }
  const offset = (worldId - 1) % 3;
  if (levelId === 10) return 'boss_arena';
  const idx = ((levelId - 1 + offset) % 9);
  return ARCHETYPE_BY_LEVEL[idx];
}

export function buildLevel(worldId: WorldId, levelId: number): LevelData {
  const maxLvl = worldId === 6 ? 3 : 10;
  const safeLevel = Math.max(1, Math.min(maxLvl, levelId));
  if (worldId === 1 && safeLevel === 1) {
    const lv1 = buildGreenValleyLevel1();
    lv1.archetype = 'meadow_journey';
    lv1.interactables = [
      { x: 615, y: 556, kind: 'crate', reward: 'coins' },
      { x: 1445, y: 516, kind: 'pot', reward: 'coins' },
      { x: 3420, y: 536, kind: 'crate', reward: 'heart' },
      { x: 5060, y: 496, kind: 'pot', reward: 'coins' },
    ];
    lv1.ladders = [{ x: 2095, y: 270, h: 220 }];
    lv1.fallingPlatforms = [{ x: 4780, y: 540, w: 120 }];
    lv1.secretZones = [
      { id: 'w1l1_river_alcove', x: 2730, y: 515, w: 340, h: 120, rewardCoins: 10 },
    ];
    return lv1;
  }
  if (safeLevel === maxLvl) {
    return buildBossLevel(worldId, safeLevel);
  }

  const world = getWorldConfig(worldId);
  const archetype = getArchetype(worldId, safeLevel);
  const rand = seededRand(worldId * 1009 + safeLevel * 53);

  const grounds: GroundSegment[] = [];
  const movingPlatforms: MovingPlatformDef[] = [];
  const fallingPlatforms: FallingPlatformDef[] = [];
  const breakableWalls: BreakableWallDef[] = [];
  const pressureSwitches: PressureSwitchDef[] = [];
  const lockedDoors: LockedDoorDef[] = [];
  const rotatingPlatforms: RotatingPlatformDef[] = [];
  const timedTraps: TimedTrapDef[] = [];
  const interactables: InteractableDef[] = [];
  const ladders: LadderDef[] = [];
  const secretZones: SecretZoneDef[] = [];
  const blocks: BlockDef[] = [];
  const springs: SpringDef[] = [];
  const enemies: EnemyDef[] = [];
  const coins: CoinDef[] = [];
  const powerUps: PowerUpDef[] = [];
  const hazards: HazardDef[] = [];
  const decos: Array<{ x: number; y: number; scale: number }> = [];
  const props: PropDef[] = [];
  const npcs: NpcDef[] = [];
  const guideTriggers: GuideTriggerDef[] = [];

  const segmentCount =
    archetype === 'grand_approach'
      ? 9 + Math.min(2, worldId)
      : archetype === 'vertical_tower'
      ? 7
      : 7 + (safeLevel % 3);

  let cursorX = 0;
  let prevY = 580;
  let checkpointX = 0;
  let checkpointY = 532;
  let doorSeq = 1;

  for (let i = 0; i < segmentCount; i++) {
    const isFirst = i === 0;
    const isLast = i === segmentCount - 1;
    const baseW =
      archetype === 'bridge_gauntlet'
        ? 440
        : archetype === 'gate_puzzle'
        ? 620
        : archetype === 'cavern_secrets'
        ? 600
        : 520;
    const w = isFirst ? 760 : isLast ? 780 : Math.round(baseW + rand() * 240);

    // Distinct vertical silhouette per archetype
    let deltaY = 0;
    if (!isFirst) {
      if (archetype === 'sky_ascension' || archetype === 'vertical_tower') {
        deltaY = i % 2 === 1 ? -65 - Math.round(rand() * 25) : 35;
      } else if (archetype === 'cavern_secrets') {
        deltaY = i % 2 === 1 ? 52 : -40;
      } else if (archetype === 'bridge_gauntlet') {
        deltaY = Math.round((rand() - 0.5) * 70);
      } else {
        deltaY = Math.round((rand() - 0.5) * 110);
      }
    }
    const y = Math.max(415, Math.min(600, prevY + deltaY));

    grounds.push({ x: cursorX, y, w, h: 740 - y });
    decos.push({ x: cursorX + 120 + rand() * (w - 220), y, scale: 0.9 + rand() * 0.26 });

    // World-specific decorative storytelling props
    if (worldId === 1) {
      props.push({
        x: cursorX + 190 + rand() * (w - 280),
        y,
        key: i % 2 === 0 ? 'prop_bush' : 'prop_flowers',
        scale: 0.95 + rand() * 0.2,
      });
      if (isFirst) {
        props.push({ x: cursorX + 260, y, key: 'prop_sign', scale: 1.0 });
      }
    } else if (worldId === 6) {
      props.push({
        x: cursorX + 150 + rand() * Math.max(80, w - 260),
        y,
        key: i % 3 === 0 ? 'prop_star_pillar' : i % 3 === 1 ? 'prop_magic_lotus' : 'prop_star_lantern',
        scale: 0.92 + rand() * 0.22,
      });
      if (isFirst || isLast) {
        props.push({ x: cursorX + 340, y, key: 'prop_star_lantern', scale: 1.05 });
      }
    }

    // Crates & coin pots for bat-smashing fun!
    if (!isLast && (isFirst || i % 2 === 0 || archetype === 'cavern_secrets')) {
      interactables.push({
        x: cursorX + w - 120,
        y: y - 24,
        kind: (i + safeLevel) % 2 === 0 ? 'crate' : 'pot',
        reward: i === 2 ? 'heart' : 'coins',
      });
    }

    // Archetype signature set-pieces!
    if (!isFirst && !isLast) {
      // Pressure switch + locked gate puzzle
      if (
        (archetype === 'gate_puzzle' && (i === 2 || i === 4)) ||
        (archetype === 'grand_approach' && i === 3)
      ) {
        const doorId = `door_${worldId}_${safeLevel}_${doorSeq++}`;
        const swX = cursorX + 135;
        const doorX = cursorX + w - 95;
        pressureSwitches.push({ id: `sw_${doorId}`, x: swX, y: y - 10, doorId });
        lockedDoors.push({ id: doorId, x: doorX, y: y - 78, h: 156 });
        if (i === 2) {
          guideTriggers.push({
            id: `w${worldId}l${safeLevel}_sw`,
            x: Math.max(0, cursorX - 60),
            text: 'Arre dekho! Button par qadam rakho, darwaza khul jayega!',
            voiceText: 'अरे देखो! बटन पर कदम रखो, दरवाज़ा खुल जाएगा!',
            mood: 'curious',
          });
        }
      }

      // Breakable wall hiding bonus loot!
      if (
        (archetype === 'cavern_secrets' && (i === 2 || i === 4)) ||
        (archetype === 'trap_corridor' && i === 3) ||
        (archetype === 'meadow_journey' && i === 3)
      ) {
        breakableWalls.push({
          x: cursorX + Math.round(w * 0.62),
          y: y - 64,
          h: 128,
          rewardCoins: 6,
        });
      }

      // Timed spike traps with telegraph blink
      if (
        archetype === 'trap_corridor' ||
        archetype === 'grand_approach' ||
        (archetype === 'bridge_gauntlet' && i % 2 === 1)
      ) {
        timedTraps.push({
          x: cursorX + Math.round(w * 0.48),
          y: y - 16,
          cycleMs: 2400 + (i % 3) * 350,
          offsetMs: i * 480,
        });
      }

      // Climbable vine ladders leading to elevated treasure balconies
      if (
        (archetype === 'vertical_tower' || archetype === 'sky_ascension' || i === Math.floor(segmentCount / 2)) &&
        y >= 460
      ) {
        const ledgeY = Math.max(210, y - 205);
        const ladX = cursorX + 125;
        grounds.push({ x: ladX + 15, y: ledgeY, w: 220, h: 34 });
        ladders.push({ x: ladX, y: ledgeY, h: y - ledgeY });
        addCoinArc(coins, ladX + 40, ladX + 205, ledgeY - 48, 20, 5);
        if (archetype === 'vertical_tower' && i === 2) {
          powerUps.push({ x: ladX + 120, y: ledgeY - 56, kind: 'star' });
        }
      }
    }

    if (!isFirst && !isLast) {
      addCoinArc(coins, cursorX + 90, cursorX + w - 90, y - 64, 36, 4);
    } else if (isFirst) {
      addCoinArc(coins, 320, 560, y - 64, 42, 4);
    }

    if (i === Math.floor(segmentCount / 2)) {
      checkpointX = cursorX + 120;
      checkpointY = y - 48;
      powerUps.push({ x: cursorX + 260, y: y - 56, kind: 'heart' });
    }

    if (!isFirst && !isLast && i % 2 === 1) {
      const bx = cursorX + Math.round(w / 2) - 28;
      const rewardRoll = rand();
      const reward: PowerUpKind | 'coins' =
        rewardRoll < 0.25 ? 'star' : rewardRoll < 0.5 ? 'speed' : rewardRoll < 0.72 ? 'double_coin' : 'coins';
      blocks.push({ x: bx - 58, y: y - 156, kind: 'break' });
      blocks.push({ x: bx, y: y - 156, kind: 'question', reward });
      blocks.push({ x: bx + 58, y: y - 156, kind: 'break' });
      if (rand() > 0.38) {
        springs.push({ x: cursorX + 80, y: y - 22 });
        grounds.push({ x: cursorX + 160, y: y - 225, w: 220, h: 36 });
        addCoinArc(coins, cursorX + 190, cursorX + 350, y - 275, 16, 4);
      }
    }

    if (!isFirst && !isLast) {
      const enemyCount = rand() > 0.5 || worldId >= 3 ? 2 : 1;
      for (let e = 0; e < enemyCount; e++) {
        const poolIdx = Math.floor(rand() * world.enemyPool.length);
        const kind = world.enemyPool[poolIdx];
        const ex = cursorX + 170 + e * 210;
        const ey = kind === 'flyer' ? y - 165 : y - 42;
        if (ex < cursorX + w - 95) {
          enemies.push({ x: ex, y: ey, kind, patrolRange: 95 + rand() * 55 });
        }
      }
    }

    // Gap crossings tailored per archetype: falling platforms, rotating wheel platforms, or moving bridges!
    if (!isLast) {
      const gap =
        archetype === 'spinning_ruins' && i % 2 === 1
          ? 340
          : archetype === 'bridge_gauntlet'
          ? 275
          : Math.round(150 + Math.min(85, worldId * 13) + rand() * 60);

      hazards.push({ x: cursorX + w, y: 650, w: gap, h: 90 });

      if (archetype === 'spinning_ruins' && i % 2 === 1) {
        rotatingPlatforms.push({
          cx: cursorX + w + gap * 0.5,
          cy: Math.max(360, y - 65),
          radius: 95,
          speed: (i % 4 === 1 ? 1 : -1) * 1.15,
          count: 3,
        });
      } else if (archetype === 'bridge_gauntlet' || (i % 3 === 2 && gap >= 190)) {
        fallingPlatforms.push({
          x: cursorX + w + gap * 0.35,
          y: y - 12,
          w: 112,
        });
        if (gap >= 245) {
          fallingPlatforms.push({
            x: cursorX + w + gap * 0.72,
            y: y - 28,
            w: 112,
          });
        }
      } else if (gap >= 195) {
        movingPlatforms.push({
          x: cursorX + w + gap * 0.5 - 55,
          y: y - 30,
          dx: archetype === 'sky_ascension' ? 0 : 75,
          dy: -75,
          durationMs: 2150,
        });
      }

      // Secret underground passage tucked safely below a mid-level gap!
      if (i === 2) {
        const sx = cursorX + w + 18;
        const sw = Math.max(200, gap - 36);
        grounds.push({ x: sx, y: 604, w: sw, h: 34 });
        addCoinArc(coins, sx + 30, sx + sw - 30, 560, 14, 5);
        secretZones.push({
          id: `w${worldId}l${safeLevel}_secret`,
          x: sx,
          y: 505,
          w: sw,
          h: 110,
          rewardCoins: 10,
        });
      }

      addCoinArc(coins, cursorX + w + 10, cursorX + w + gap - 10, Math.min(y, prevY) - 85, 72, 4);
      cursorX += w + gap;
    } else {
      cursorX += w;
    }
    prevY = y;
  }

  if (worldId === 1 && safeLevel === 4) {
    npcs.push({
      id: 'npc_chacha_4',
      name: 'Chacha Hakim (Shop)',
      role: 'shop',
      x: 340,
      y: 534,
      greeting: 'Mubarak ho Subhan! Naye bat upgrades aur libas tayar hain!',
      voiceText: 'मुबारक हो सुभान! नए बैट अपग्रेड और लिबास तैयार हैं!',
    });
  }

  // Bonus high treasure balcony on every level
  if (grounds.length >= 4) {
    const mid = grounds[Math.floor(grounds.length * 0.55)];
    grounds.push({ x: mid.x + 80, y: Math.max(195, mid.y - 250), w: 200, h: 32 });
    addCoinArc(coins, mid.x + 110, mid.x + 250, Math.max(150, mid.y - 295), 18, 4);
    powerUps.push({
      x: mid.x + 180,
      y: Math.max(135, mid.y - 310),
      kind: safeLevel % 2 === 0 ? 'star' : 'double_coin',
    });
  }

  guideTriggers.push({
    id: `w${worldId}l${safeLevel}_start`,
    x: 190,
    text: `${world.name} — ${world.levelNames[safeLevel - 1]}! Chalo Subhan, tayar ho jao!`,
    mood: 'happy',
  });
  if (world.underwater) {
    guideTriggers.push({
      id: `w${worldId}l${safeLevel}_swim`,
      x: 420,
      text: 'Jump dabao aur tairo! Bat marne par jadui bulbulay niklenge!',
      mood: 'talk',
    });
  } else if (world.slippery) {
    guideTriggers.push({
      id: `w${worldId}l${safeLevel}_ice`,
      x: 520,
      text: 'Dhyan se Subhan! Zameen phisalti hai — thora pehle jump lagao!',
      mood: 'worried',
    });
  } else if (archetype === 'spinning_ruins') {
    guideTriggers.push({
      id: `w${worldId}l${safeLevel}_spin`,
      x: 420,
      text: 'Dekho! Ghoomte hue platforms par sahi waqt par koodna!',
      mood: 'curious',
    });
  } else if (archetype === 'trap_corridor') {
    guideTriggers.push({
      id: `w${worldId}l${safeLevel}_trap`,
      x: 420,
      text: 'Kaanton ki chamak dekh kar aage badhna ya Dodge dash (C/K) dabao!',
      mood: 'worried',
    });
  }

  return {
    worldId,
    levelId: safeLevel,
    name: world.levelNames[safeLevel - 1] ?? `Level ${safeLevel}`,
    archetype,
    isBossLevel: false,
    worldWidth: cursorX,
    worldHeight: 740,
    spawnX: 150,
    spawnY: 480,
    goalX: cursorX - 180,
    goalY: prevY - 84,
    checkpoint: { x: checkpointX, y: checkpointY },
    grounds,
    movingPlatforms,
    fallingPlatforms,
    breakableWalls,
    pressureSwitches,
    lockedDoors,
    rotatingPlatforms,
    timedTraps,
    interactables,
    ladders,
    secretZones,
    blocks,
    springs,
    enemies,
    coins,
    powerUps,
    hazards,
    decos,
    props,
    npcs,
    guideTriggers,
  };
}
