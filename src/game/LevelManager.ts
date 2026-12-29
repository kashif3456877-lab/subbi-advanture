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
  key: 'prop_bush' | 'prop_flowers' | 'prop_sign' | 'prop_cottage' | 'prop_fence';
  scale?: number;
}

export interface GuideTriggerDef {
  id: string;
  x: number;
  /** Roman Urdu subtitle */
  text: string;
  /** Hindi Devanagari voice */
  voiceText?: string;
  mood: 'idle' | 'happy' | 'talk' | 'worried';
}

export interface LevelData {
  worldId: WorldId;
  levelId: number;
  name: string;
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
  blocks: BlockDef[];
  springs: SpringDef[];
  enemies: EnemyDef[];
  coins: CoinDef[];
  powerUps: PowerUpDef[];
  hazards: HazardDef[];
  decos: Array<{ x: number; y: number; scale: number }>;
  props: PropDef[];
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

function buildBossLevel(worldId: WorldId): LevelData {
  const world = getWorldConfig(worldId);
  const arenaMinX = 280;
  const arenaMaxX = 1480;
  return {
    worldId,
    levelId: 5,
    name: world.levelNames[4],
    isBossLevel: true,
    worldWidth: 1680,
    worldHeight: 740,
    spawnX: 190,
    spawnY: 480,
    goalX: 1520,
    goalY: 476,
    grounds: [
      { x: 0, y: 580, w: 1680, h: 160 },
      { x: 360, y: 420, w: 220, h: 36 },
      { x: 740, y: 340, w: 220, h: 36 },
      { x: 1120, y: 420, w: 220, h: 36 },
    ],
    movingPlatforms: [],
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
      { x: 850, y: 280, kind: 'heart' },
      { x: 1230, y: 330, kind: 'speed' },
    ],
    hazards: [],
    decos: [
      { x: 140, y: 580, scale: 1.0 },
      { x: 1540, y: 580, scale: 1.0 },
    ],
    props:
      worldId === 1
        ? [
            { x: 380, y: 580, key: 'prop_bush', scale: 1.0 },
            { x: 1300, y: 580, key: 'prop_flowers', scale: 1.05 },
          ]
        : [],
    guideTriggers: [
      {
        id: `boss_${worldId}_warn`,
        x: 210,
        text: `Be careful, SUBHAN! ${world.bossName} is here! Stomp or swing your bat!`,
        mood: 'worried',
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

export function buildLevel(worldId: WorldId, levelId: number): LevelData {
  if (worldId === 1 && levelId === 1) {
    return buildGreenValleyLevel1();
  }
  if (levelId === 5) {
    return buildBossLevel(worldId);
  }

  const world = getWorldConfig(worldId);
  const rand = seededRand(worldId * 100 + levelId * 17);

  const grounds: GroundSegment[] = [];
  const movingPlatforms: MovingPlatformDef[] = [];
  const blocks: BlockDef[] = [];
  const springs: SpringDef[] = [];
  const enemies: EnemyDef[] = [];
  const coins: CoinDef[] = [];
  const powerUps: PowerUpDef[] = [];
  const hazards: HazardDef[] = [];
  const decos: Array<{ x: number; y: number; scale: number }> = [];
  const props: PropDef[] = [];
  const guideTriggers: GuideTriggerDef[] = [];

  const segmentCount = 7 + Math.min(3, worldId);
  let cursorX = 0;
  let prevY = 580;
  let checkpointX = 0;
  let checkpointY = 532;

  for (let i = 0; i < segmentCount; i++) {
    const isFirst = i === 0;
    const isLast = i === segmentCount - 1;
    const w = isFirst ? 760 : isLast ? 760 : Math.round(500 + rand() * 320);
    const deltaY = isFirst ? 0 : Math.round((rand() - 0.5) * 105);
    const y = Math.max(460, Math.min(600, prevY + deltaY));

    grounds.push({ x: cursorX, y, w, h: 740 - y });
    decos.push({ x: cursorX + 120 + rand() * (w - 220), y, scale: 0.9 + rand() * 0.24 });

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
      if (rand() > 0.4) {
        springs.push({ x: cursorX + 80, y: y - 22 });
        grounds.push({ x: cursorX + 160, y: y - 225, w: 220, h: 36 });
        addCoinArc(coins, cursorX + 190, cursorX + 350, y - 275, 16, 4);
      }
    }

    if (!isFirst && !isLast) {
      const enemyCount = rand() > 0.55 || worldId >= 3 ? 2 : 1;
      for (let e = 0; e < enemyCount; e++) {
        const poolIdx = Math.floor(rand() * world.enemyPool.length);
        const kind = world.enemyPool[poolIdx];
        const ex = cursorX + 170 + e * 210;
        const ey = kind === 'flyer' ? y - 165 : y - 42;
        if (ex < cursorX + w - 90) {
          enemies.push({ x: ex, y: ey, kind, patrolRange: 95 + rand() * 55 });
        }
      }
    }

    if (!isLast) {
      const gap = Math.round(145 + Math.min(85, worldId * 14) + rand() * 60);
      hazards.push({ x: cursorX + w, y: 650, w: gap, h: 90 });
      if (gap >= 200) {
        movingPlatforms.push({
          x: cursorX + w + gap * 0.5 - 60,
          y: y - 30,
          dx: 0,
          dy: -75,
          durationMs: 2100,
        });
      }
      addCoinArc(coins, cursorX + w + 10, cursorX + w + gap - 10, Math.min(y, prevY) - 85, 72, 4);
      cursorX += w + gap;
    } else {
      cursorX += w;
    }
    prevY = y;
  }

  guideTriggers.push({
    id: `w${worldId}l${levelId}_start`,
    x: 190,
    text: `${world.name} — ${world.levelNames[levelId - 1]}! Go get ’em, SUBHAN!`,
    mood: 'happy',
  });
  if (world.slippery) {
    guideTriggers.push({
      id: `w${worldId}l${levelId}_ice`,
      x: 520,
      text: 'Careful! This ice is super slippery — jump a little earlier!',
      mood: 'worried',
    });
  }

  return {
    worldId,
    levelId,
    name: world.levelNames[levelId - 1],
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
    blocks,
    springs,
    enemies,
    coins,
    powerUps,
    hazards,
    decos,
    props,
    guideTriggers,
  };
}
