import type {
  BatId,
  BoboAccessory,
  BoboAuraStyle,
  BoboWingStyle,
  DifficultyMode,
  HeroId,
  OutfitId,
  WorldId,
} from './GameConfig.ts';

const META_KEY = 'subbi_part2_meta_v1';

export interface BatSpec {
  id: BatId;
  name: string;
  desc: string;
  cost: number;
  unlockHint: string;
  baseDamage: number;
  speedBonus: number;
  reachScale: number;
  color: number;
  sparkHex: string;
  specialTag: string;
  unlockSource: 'starter' | 'shop' | 'achievement' | 'secret';
}

export const BAT_CATALOG: BatSpec[] = [
  {
    id: 'classic',
    name: 'Classic Wooden Bat',
    desc: 'Subhan ka bharosemand purana lakri ka bat.',
    cost: 0,
    unlockHint: 'Shuru se mila hua',
    baseDamage: 1,
    speedBonus: 0,
    reachScale: 1.0,
    color: 0xffffff,
    sparkHex: '#fde047',
    specialTag: 'Balanced',
    unlockSource: 'starter',
  },
  {
    id: 'magic',
    name: 'Jadui Sitara Bat',
    desc: 'Zyada door tak pahunch aur chamakte sitara sparks.',
    cost: 60,
    unlockHint: '60 coins mein kharidein',
    baseDamage: 1,
    speedBonus: 0.08,
    reachScale: 1.2,
    color: 0xbae6fd,
    sparkHex: '#38bdf8',
    specialTag: 'Long Reach',
    unlockSource: 'shop',
  },
  {
    id: 'fire',
    name: 'Aag Bat',
    desc: 'Tez garm war — dushman ko zyada nuksan!',
    cost: 120,
    unlockHint: '120 coins mein kharidein',
    baseDamage: 2,
    speedBonus: 0.05,
    reachScale: 1.12,
    color: 0xfdba74,
    sparkHex: '#f97316',
    specialTag: 'Burn Power',
    unlockSource: 'shop',
  },
  {
    id: 'ice',
    name: 'Barf Bat',
    desc: 'Thandi lehar jo dushman ko door dhakelti hai.',
    cost: 150,
    unlockHint: '150 coins mein kharidein',
    baseDamage: 2,
    speedBonus: 0.1,
    reachScale: 1.16,
    color: 0x7dd3fc,
    sparkHex: '#06b6d4',
    specialTag: 'Frost Knockback',
    unlockSource: 'shop',
  },
  {
    id: 'shadow',
    name: 'Shadow Bat',
    desc: 'Shadow Castle ki taqat — bijli jaisi tez raftaar!',
    cost: 220,
    unlockHint: '220 coins ya World 4 jeet kar',
    baseDamage: 2,
    speedBonus: 0.22,
    reachScale: 1.24,
    color: 0xd8b4fe,
    sparkHex: '#a855f7',
    specialTag: 'Ultra Fast',
    unlockSource: 'shop',
  },
  {
    id: 'champion',
    name: 'Champion Bat',
    desc: 'Achievement inaam! Asli hero ka taqatwar bat.',
    cost: 0,
    unlockHint: '20 dushman hara kar unlock karein',
    baseDamage: 3,
    speedBonus: 0.18,
    reachScale: 1.26,
    color: 0xfef08a,
    sparkHex: '#facc15',
    specialTag: 'Hero Strike',
    unlockSource: 'achievement',
  },
  {
    id: 'secret',
    name: 'Secret Star Bat',
    desc: 'Sitara Jheel ka chhupa hua lajawab bat!',
    cost: 0,
    unlockHint: 'Secret World 6 ka ek level jeet kar',
    baseDamage: 3,
    speedBonus: 0.25,
    reachScale: 1.32,
    color: 0xf9a8d4,
    sparkHex: '#ec4899',
    specialTag: 'Star Whirlwind',
    unlockSource: 'secret',
  },
];

export interface OutfitSpec {
  id: OutfitId;
  name: string;
  desc: string;
  cost: number;
  tint: number | null;
  previewBg: string;
  accentHex: string;
  unlockHint: string;
  specialUnlock?: 'secret_world' | 'boss_3';
  clothingSummary: string;
}

export const OUTFIT_CATALOG: OutfitSpec[] = [
  {
    id: 'default',
    name: 'Classic Subhan',
    desc: 'Original hero wood tunic, red scarf aur green sprout leaf.',
    cost: 0,
    tint: null,
    previewBg: '#fef3c7',
    accentHex: '#ef4444',
    unlockHint: 'Shuru se khula hua',
    clothingSummary: 'Red scarf · Classic sneakers',
  },
  {
    id: 'emerald',
    name: 'Emerald Explorer',
    desc: 'Jungle safar ke liye khaas explorer topi, satchel belt aur green cloak.',
    cost: 45,
    tint: null,
    previewBg: '#d1fae5',
    accentHex: '#10b981',
    unlockHint: '45 coins mein unlock karein',
    clothingSummary: 'Explorer hat · Leaf cape',
  },
  {
    id: 'gold',
    name: 'Golden Hero',
    desc: 'Chamakdar sunehra taj, royal cape aur sunehre boots.',
    cost: 110,
    tint: null,
    previewBg: '#fef9c3',
    accentHex: '#eab308',
    unlockHint: '110 coins mein unlock karein',
    clothingSummary: 'Gold crown · Royal cape',
  },
  {
    id: 'aqua',
    name: 'Aqua Adventurer',
    desc: 'Samandari diving goggles, shell pendant aur teal armor vest.',
    cost: 95,
    tint: null,
    previewBg: '#e0f2fe',
    accentHex: '#0284c7',
    unlockHint: '95 coins mein unlock karein',
    clothingSummary: 'Dive visor · Aqua vest',
  },
  {
    id: 'violet',
    name: 'Violet Warrior',
    desc: 'Shadow hood, rune belt aur jazbati violet warrior scarf.',
    cost: 160,
    tint: null,
    previewBg: '#f3e8ff',
    accentHex: '#9333ea',
    unlockHint: '160 coins mein unlock karein',
    clothingSummary: 'Shadow hood · Rune belt',
  },
  {
    id: 'crimson',
    name: 'Crimson Commander',
    desc: 'Khaas unlockable! Shahi red pauldrons, hero crest aur dark boots.',
    cost: 0,
    tint: null,
    previewBg: '#ffe4e6',
    accentHex: '#e11d48',
    unlockHint: '3 bosses hara kar unlock karein',
    specialUnlock: 'boss_3',
    clothingSummary: 'Armor crest · Hero cape',
  },
  {
    id: 'starlight',
    name: 'Sitara Guardian',
    desc: 'Secret World 6 ka khaas aasmaani libas — chamakdaar star cloak aur halo!',
    cost: 0,
    tint: null,
    previewBg: '#e0e7ff',
    accentHex: '#38bdf8',
    unlockHint: 'Sitara Jheel (World 6) jeet kar unlock karein',
    specialUnlock: 'secret_world',
    clothingSummary: 'Star halo · Celestial sash',
  },
];

export interface HeroSpec {
  id: HeroId;
  name: string;
  label: string;
  title: string;
  desc: string;
  storyRole: string;
  personality: string;
  weapon: string;
  accentHex: string;
}

export const HERO_CATALOG: HeroSpec[] = [
  {
    id: 'subbi',
    name: 'Subhan',
    label: 'SUBHAN',
    title: 'Badshahat Ka Bahadur Hero',
    desc: 'Tez, mazahiya aur bahadur hero jo Bobo ke saath Shadow King se panch jadui sitare wapas laane nikla hai.',
    storyRole: 'Main Story Hero · Outfits pehen sakta hai',
    personality: 'Energetic · Brave · Funny',
    weapon: 'Adventure Wooden Bat',
    accentHex: '#10b981',
  },
  {
    id: 'tung_tung',
    name: 'Tung Tung',
    label: 'TUNG TUNG',
    title: 'Sahur Drum Legend',
    desc: 'Classic carved-wood drum warrior jo Sahur Gaon se Subhan aur Bobo ki madad karne aaya hai apni bhari lakri ke bat ke saath!',
    storyRole: 'Co-Hero · Sahur Drum Village Champion',
    personality: 'Bold · Cheeky · Unstoppable',
    weapon: 'Classic Sahur Drum Bat',
    accentHex: '#f59e0b',
  },
];

export interface BoboWingSpec {
  id: BoboWingStyle;
  name: string;
  desc: string;
  cost: number;
  swatchHex: string;
  accentHex: string;
}

export const BOBO_WING_CATALOG: BoboWingSpec[] = [
  { id: 'classic', name: 'Frost Cyan Wings', desc: 'Bobo ke original chamakte blue-turquoise par.', cost: 0, swatchHex: '#38bdf8', accentHex: '#2dd4bf' },
  { id: 'emerald', name: 'Emerald Dew Wings', desc: 'Gehray jangle ki shabnam jaise sabz-teal par.', cost: 50, swatchHex: '#10b981', accentHex: '#6ee7b7' },
  { id: 'starlight', name: 'Starlight Gold Wings', desc: 'Sitara Jheel ke sunehre chamakdar par.', cost: 85, swatchHex: '#fbbf24', accentHex: '#fef08a' },
  { id: 'amethyst', name: 'Twilight Amethyst', desc: 'Purasraar violet aur cyan rim wale par.', cost: 110, swatchHex: '#a855f7', accentHex: '#67e8f9' },
];

export interface BoboAccessorySpec {
  id: BoboAccessory;
  name: string;
  desc: string;
  cost: number;
  swatchHex: string;
}

export const BOBO_ACCESSORY_CATALOG: BoboAccessorySpec[] = [
  { id: 'star_pin', name: 'Star Hairpin', desc: 'Original chamakdar sitara clip.', cost: 0, swatchHex: '#fef08a' },
  { id: 'moon_tiara', name: 'Silver Moon Tiara', desc: 'Chandi ke chand wala naram fairy taj.', cost: 60, swatchHex: '#bae6fd' },
  { id: 'flower_crown', name: 'Blossom Wreath', desc: 'Neelay aur ivory phoolon ka pyaara taaj.', cost: 75, swatchHex: '#f472b6' },
  { id: 'crystal_bow', name: 'Crystal Ribbon Bow', desc: 'Turquoise crystal wala fairy bow.', cost: 95, swatchHex: '#67e8f9' },
];

export interface BoboAuraSpec {
  id: BoboAuraStyle;
  name: string;
  desc: string;
  cost: number;
  auraTint: number;
  sparkleTint: number;
  swatchHex: string;
}

export const BOBO_AURA_CATALOG: BoboAuraSpec[] = [
  { id: 'cyan', name: 'Turquoise Mist', desc: 'Bobo ki asal haseen blue-turquoise roshni.', cost: 0, auraTint: 0x38bdf8, sparkleTint: 0xa5f3fc, swatchHex: '#38bdf8' },
  { id: 'gold', name: 'Golden Stardust', desc: 'Halki sunehri jadui chamak aur sparks.', cost: 45, auraTint: 0xfbbf24, sparkleTint: 0xfef08a, swatchHex: '#fbbf24' },
  { id: 'violet', name: 'Mystic Violet Glow', desc: 'Raat ke asmaan jaisi purple-cyan roshni.', cost: 65, auraTint: 0xa855f7, sparkleTint: 0xd8b4fe, swatchHex: '#a855f7' },
  { id: 'aurora', name: 'Aurora Shimmer', desc: 'Sitara Jheel ki emerald-cyan lehrein.', cost: 90, auraTint: 0x2dd4bf, sparkleTint: 0x99f6e4, swatchHex: '#2dd4bf' },
];

export interface MissionDef {
  id: string;
  type: 'story' | 'rescue' | 'exploration' | 'combat' | 'boss' | 'puzzle' | 'treasure' | 'secret';
  title: string;
  objective: string;
  target: number;
  rewardCoins: number;
  statKey:
    | 'levelsCompleted'
    | 'enemiesDefeated'
    | 'bossesDefeated'
    | 'secretsFound'
    | 'coinsEarned'
    | 'miniGamesPlayed'
    | 'puzzlesWon'
    | 'world4Cleared'
    | 'storyFinished'
    | 'secretLevelsCleared';
}

export const MISSIONS: MissionDef[] = [
  { id: 'm_story_1', type: 'story', title: 'Pehla Qadam', objective: 'Pehla level mukammal karein', target: 1, rewardCoins: 25, statKey: 'levelsCompleted' },
  { id: 'm_combat_1', type: 'combat', title: 'Bat Ka Jadoo', objective: '10 dushman bat se ya kood kar harayein', target: 10, rewardCoins: 35, statKey: 'enemiesDefeated' },
  { id: 'm_treasure_1', type: 'treasure', title: 'Khazane Ki Talash', objective: '100 sikke jama karein', target: 100, rewardCoins: 40, statKey: 'coinsEarned' },
  { id: 'm_boss_1', type: 'boss', title: 'Pehla Boss', objective: 'Kisi ek world ka boss harayein', target: 1, rewardCoins: 55, statKey: 'bossesDefeated' },
  { id: 'm_explore_1', type: 'exploration', title: 'Chhupa Raaz', objective: '2 chhupe khazane dhoondhein', target: 2, rewardCoins: 50, statKey: 'secretsFound' },
  { id: 'm_puzzle_1', type: 'puzzle', title: 'Zehan Ka Khel', objective: 'Star Rune Memory mini-game jeetein', target: 1, rewardCoins: 35, statKey: 'puzzlesWon' },
  { id: 'm_minigame_1', type: 'exploration', title: 'Mela Khelein', objective: '3 optional mini-games khelein', target: 3, rewardCoins: 45, statKey: 'miniGamesPlayed' },
  { id: 'm_combat_2', type: 'combat', title: 'Sabse Bahadur', objective: '25 dushman harayein', target: 25, rewardCoins: 65, statKey: 'enemiesDefeated' },
  { id: 'm_rescue', type: 'rescue', title: 'Bobo Ko Bachao', objective: 'World 4 Shadow Castle mukammal karein', target: 1, rewardCoins: 90, statKey: 'world4Cleared' },
  { id: 'm_boss_2', type: 'boss', title: 'Badshah Ka Khatma', objective: '3 alag bosses harayein', target: 3, rewardCoins: 95, statKey: 'bossesDefeated' },
  { id: 'm_story_final', type: 'story', title: 'Dosti Ki Jeet', objective: 'Shadow King ko hara kar kahani poori karein', target: 1, rewardCoins: 150, statKey: 'storyFinished' },
  { id: 'm_secret_1', type: 'secret', title: 'Sitara Jheel', objective: 'Secret World 6 ka ek level jeetein', target: 1, rewardCoins: 100, statKey: 'secretLevelsCleared' },
];

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  rewardCoins: number;
  unlocksBat?: BatId;
  statKey: MissionDef['statKey'];
  target: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'a_first_win', title: 'Safar Shuru', desc: 'Pehla level mukammal kiya', rewardCoins: 20, statKey: 'levelsCompleted', target: 1 },
  { id: 'a_slayer_10', title: 'Bat Champion', desc: '10 dushman haraye', rewardCoins: 30, statKey: 'enemiesDefeated', target: 10 },
  { id: 'a_slayer_20', title: 'Jungle Ka Sher', desc: '20 dushman haraye — Champion Bat unlock!', rewardCoins: 60, unlocksBat: 'champion', statKey: 'enemiesDefeated', target: 20 },
  { id: 'a_boss_1', title: 'Boss Hunter', desc: 'Pehla boss haraya', rewardCoins: 45, statKey: 'bossesDefeated', target: 1 },
  { id: 'a_boss_5', title: 'Badshahat Ka Muhafiz', desc: '5 bosses haraye', rewardCoins: 120, statKey: 'bossesDefeated', target: 5 },
  { id: 'a_coins_150', title: 'Sikke Ka Badshah', desc: '150 coins jama kiye', rewardCoins: 50, statKey: 'coinsEarned', target: 150 },
  { id: 'a_coins_400', title: 'Khazane Ka Malik', desc: '400 coins jama kiye', rewardCoins: 100, statKey: 'coinsEarned', target: 400 },
  { id: 'a_secret_1', title: 'Asli Khoji', desc: 'Pehla chhupa raaz dhoondha', rewardCoins: 40, statKey: 'secretsFound', target: 1 },
  { id: 'a_minigame_1', title: 'Khiladi No. 1', desc: 'Pehla mini-game khela', rewardCoins: 25, statKey: 'miniGamesPlayed', target: 1 },
  { id: 'a_puzzle_win', title: 'Tez Dimaagh', desc: 'Star Rune Memory jeeta', rewardCoins: 35, statKey: 'puzzlesWon', target: 1 },
  { id: 'a_rescue_bobo', title: 'Sacchi Dosti', desc: 'Shadow Castle se Bobo ko bachaya', rewardCoins: 80, statKey: 'world4Cleared', target: 1 },
  { id: 'a_secret_world', title: 'Sitara Master', desc: 'Secret World 6 jeeta — Secret Star Bat unlock!', rewardCoins: 100, unlocksBat: 'secret', statKey: 'secretLevelsCleared', target: 1 },
];

export interface Part2Meta {
  walletCoins: number;
  difficulty: DifficultyMode;
  equippedBat: BatId;
  unlockedBats: BatId[];
  batUpgrades: {
    damageLevel: number;
    speedLevel: number;
    specialLevel: number;
  };
  equippedOutfit: OutfitId;
  unlockedOutfits: OutfitId[];
  selectedHero: HeroId;
  unlockedHeroes: HeroId[];
  boboStyle: {
    wing: BoboWingStyle;
    accessory: BoboAccessory;
    aura: BoboAuraStyle;
  };
  unlockedBoboWings: BoboWingStyle[];
  unlockedBoboAccessories: BoboAccessory[];
  unlockedBoboAuras: BoboAuraStyle[];
  claimedMissions: string[];
  unlockedAchievements: string[];
  miniGameBest: {
    bat_targets: number;
    rune_memory: number;
    cloud_hop: number;
  };
  stats: Record<MissionDef['statKey'], number>;
  postGameUnlocked: boolean;
  secretWorldUnlocked: boolean;
}

type ToastListener = (toast: { id: string; title: string; rewardText: string } | null) => void;

function defaultMeta(): Part2Meta {
  return {
    walletCoins: 40, // Friendly starter pocket so players can explore the village shop early
    difficulty: 'normal',
    equippedBat: 'classic',
    unlockedBats: ['classic'],
    batUpgrades: { damageLevel: 1, speedLevel: 1, specialLevel: 1 },
    equippedOutfit: 'default',
    unlockedOutfits: ['default'],
    selectedHero: 'subbi',
    unlockedHeroes: ['subbi', 'tung_tung'],
    boboStyle: { wing: 'classic', accessory: 'star_pin', aura: 'cyan' },
    unlockedBoboWings: ['classic'],
    unlockedBoboAccessories: ['star_pin'],
    unlockedBoboAuras: ['cyan'],
    claimedMissions: [],
    unlockedAchievements: [],
    miniGameBest: { bat_targets: 0, rune_memory: 0, cloud_hop: 0 },
    stats: {
      levelsCompleted: 0,
      enemiesDefeated: 0,
      bossesDefeated: 0,
      secretsFound: 0,
      coinsEarned: 0,
      miniGamesPlayed: 0,
      puzzlesWon: 0,
      world4Cleared: 0,
      storyFinished: 0,
      secretLevelsCleared: 0,
    },
    postGameUnlocked: false,
    secretWorldUnlocked: false,
  };
}

class ProgressionManagerImpl {
  private meta: Part2Meta;
  private listeners = new Set<ToastListener>();
  private toastTimer: number | null = null;

  constructor() {
    this.meta = this.load();
  }

  private load(): Part2Meta {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(META_KEY) : null;
      if (!raw) return defaultMeta();
      const parsed = JSON.parse(raw) as Partial<Part2Meta>;
      const def = defaultMeta();
      return {
        ...def,
        ...parsed,
        batUpgrades: { ...def.batUpgrades, ...(parsed.batUpgrades ?? {}) },
        miniGameBest: { ...def.miniGameBest, ...(parsed.miniGameBest ?? {}) },
        stats: { ...def.stats, ...(parsed.stats ?? {}) },
        unlockedBats: Array.isArray(parsed.unlockedBats) && parsed.unlockedBats.length > 0 ? parsed.unlockedBats : ['classic'],
        unlockedOutfits: Array.isArray(parsed.unlockedOutfits) && parsed.unlockedOutfits.length > 0 ? parsed.unlockedOutfits : ['default'],
        selectedHero: parsed.selectedHero === 'tung_tung' ? 'tung_tung' : 'subbi',
        unlockedHeroes: ['subbi', 'tung_tung'],
        boboStyle: {
          wing: parsed.boboStyle?.wing ?? 'classic',
          accessory: parsed.boboStyle?.accessory ?? 'star_pin',
          aura: parsed.boboStyle?.aura ?? 'cyan',
        },
        unlockedBoboWings: Array.isArray(parsed.unlockedBoboWings) && parsed.unlockedBoboWings.length > 0 ? parsed.unlockedBoboWings : ['classic'],
        unlockedBoboAccessories: Array.isArray(parsed.unlockedBoboAccessories) && parsed.unlockedBoboAccessories.length > 0 ? parsed.unlockedBoboAccessories : ['star_pin'],
        unlockedBoboAuras: Array.isArray(parsed.unlockedBoboAuras) && parsed.unlockedBoboAuras.length > 0 ? parsed.unlockedBoboAuras : ['cyan'],
        claimedMissions: Array.isArray(parsed.claimedMissions) ? parsed.claimedMissions : [],
        unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      };
    } catch {
      return defaultMeta();
    }
  }

  private save(): void {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(META_KEY, JSON.stringify(this.meta));
      }
    } catch {
      // Ignore quota / private mode
    }
  }

  public subscribeToast(fn: ToastListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emitToast(id: string, title: string, rewardText: string): void {
    this.listeners.forEach((fn) => fn({ id, title, rewardText }));
    if (typeof window !== 'undefined') {
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.listeners.forEach((fn) => fn(null));
      }, 4200);
    }
  }

  public getMeta(): Part2Meta {
    return this.meta;
  }

  public getDifficulty(): DifficultyMode {
    return this.meta.difficulty;
  }

  public setDifficulty(mode: DifficultyMode): void {
    this.meta.difficulty = mode;
    this.save();
  }

  public getDifficultyModifiers(): {
    maxHealthBonus: number;
    invulnScale: number;
    enemySpeedScale: number;
    bossHpScale: number;
    coinRewardScale: number;
    deathPenaltyCap: number;
  } {
    switch (this.meta.difficulty) {
      case 'easy':
        return { maxHealthBonus: 1, invulnScale: 1.35, enemySpeedScale: 0.78, bossHpScale: 0.8, coinRewardScale: 1.0, deathPenaltyCap: 2 };
      case 'hard':
        return { maxHealthBonus: 0, invulnScale: 0.88, enemySpeedScale: 1.24, bossHpScale: 1.25, coinRewardScale: 1.35, deathPenaltyCap: 7 };
      case 'normal':
      default:
        return { maxHealthBonus: 0, invulnScale: 1.0, enemySpeedScale: 1.0, bossHpScale: 1.0, coinRewardScale: 1.0, deathPenaltyCap: 5 };
    }
  }

  public getBatSpec(id: BatId = this.meta.equippedBat): BatSpec {
    return BAT_CATALOG.find((b) => b.id === id) ?? BAT_CATALOG[0];
  }

  public getCombatStats(): {
    bat: BatSpec;
    damage: number;
    cooldownScale: number;
    reachScale: number;
    specialBonus: number;
  } {
    const bat = this.getBatSpec();
    const u = this.meta.batUpgrades;
    return {
      bat,
      damage: bat.baseDamage + (u.damageLevel - 1),
      cooldownScale: Math.max(0.58, 1 - bat.speedBonus - (u.speedLevel - 1) * 0.1),
      reachScale: bat.reachScale + (u.specialLevel - 1) * 0.08,
      specialBonus: (u.specialLevel - 1) * 80,
    };
  }

  public getOutfitSpec(id: OutfitId = this.meta.equippedOutfit): OutfitSpec {
    return OUTFIT_CATALOG.find((o) => o.id === id) ?? OUTFIT_CATALOG[0];
  }

  public earnCoins(amount: number, countForStats = true): void {
    const clean = Math.max(0, Math.round(amount));
    if (clean <= 0) return;
    this.meta.walletCoins += clean;
    if (countForStats) {
      this.meta.stats.coinsEarned += clean;
    }
    this.checkUnlocksAndAchievements();
    this.save();
  }

  public spendCoins(amount: number): boolean {
    if (amount <= 0 || this.meta.walletCoins < amount) return false;
    this.meta.walletCoins -= amount;
    this.save();
    return true;
  }

  public buyOrEquipBat(id: BatId): { ok: boolean; msg: string } {
    const spec = this.getBatSpec(id);
    if (this.meta.unlockedBats.includes(id)) {
      this.meta.equippedBat = id;
      this.save();
      return { ok: true, msg: `${spec.name} tayar hai!` };
    }
    if (spec.cost <= 0) {
      return { ok: false, msg: spec.unlockHint };
    }
    if (!this.spendCoins(spec.cost)) {
      return { ok: false, msg: `Mazeed ${spec.cost - this.meta.walletCoins} coins chahiye!` };
    }
    this.meta.unlockedBats.push(id);
    this.meta.equippedBat = id;
    this.save();
    this.emitToast(`bat_${id}`, spec.name, 'Naya bat unlock ho gaya!');
    return { ok: true, msg: `${spec.name} kharid liya!` };
  }

  public upgradeBat(kind: 'damageLevel' | 'speedLevel' | 'specialLevel'): { ok: boolean; msg: string } {
    const cur = this.meta.batUpgrades[kind];
    if (cur >= 3) return { ok: false, msg: 'Yeh upgrade pehle se max hai!' };
    const cost = cur === 1 ? 55 : 110;
    if (!this.spendCoins(cost)) {
      return { ok: false, msg: `Mazeed ${cost - this.meta.walletCoins} coins chahiye!` };
    }
    this.meta.batUpgrades[kind] = cur + 1;
    this.save();
    return { ok: true, msg: `Upgrade Level ${cur + 1} ho gaya!` };
  }

  public getSubbiTextureKey(pose: string, outfitId: OutfitId = this.meta.equippedOutfit): string {
    return outfitId === 'default' ? `subbi_${pose}` : `subbi_${outfitId}_${pose}`;
  }

  public getSelectedHero(): HeroId {
    return this.meta.selectedHero;
  }

  public getHeroSpec(id: HeroId = this.meta.selectedHero): HeroSpec {
    return HERO_CATALOG.find((h) => h.id === id) ?? HERO_CATALOG[0];
  }

  public getHeroDisplayName(id: HeroId = this.meta.selectedHero): string {
    return this.getHeroSpec(id).label;
  }

  public getActiveHeroTextureKey(pose: string): string {
    if (this.meta.selectedHero === 'tung_tung') {
      return `tung_classic_${pose}`;
    }
    return this.getSubbiTextureKey(pose);
  }

  public selectHero(id: HeroId): { ok: boolean; msg: string } {
    this.meta.selectedHero = id;
    this.save();
    this.emitOutfitChanged();
    const spec = this.getHeroSpec(id);
    return { ok: true, msg: `${spec.name} ab khelne ke liye tayar hai!` };
  }

  public getBoboStyle(): Part2Meta['boboStyle'] {
    return this.meta.boboStyle;
  }

  public getBoboAuraSpec(id: BoboAuraStyle = this.meta.boboStyle.aura): BoboAuraSpec {
    return BOBO_AURA_CATALOG.find((a) => a.id === id) ?? BOBO_AURA_CATALOG[0];
  }

  private emitBoboStyleChanged(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('bobo-style-changed', { detail: this.meta.boboStyle }));
    }
  }

  public buyOrEquipBoboWing(id: BoboWingStyle): { ok: boolean; msg: string } {
    const spec = BOBO_WING_CATALOG.find((w) => w.id === id) ?? BOBO_WING_CATALOG[0];
    if (this.meta.unlockedBoboWings.includes(id)) {
      this.meta.boboStyle = { ...this.meta.boboStyle, wing: id };
      this.save();
      this.emitBoboStyleChanged();
      return { ok: true, msg: `${spec.name} lag gaye!` };
    }
    if (!this.spendCoins(spec.cost)) {
      return { ok: false, msg: `Mazeed ${spec.cost - this.meta.walletCoins} coins chahiye!` };
    }
    this.meta.unlockedBoboWings.push(id);
    this.meta.boboStyle = { ...this.meta.boboStyle, wing: id };
    this.save();
    this.emitBoboStyleChanged();
    return { ok: true, msg: `${spec.name} unlock ho gaye!` };
  }

  public buyOrEquipBoboAccessory(id: BoboAccessory): { ok: boolean; msg: string } {
    const spec = BOBO_ACCESSORY_CATALOG.find((a) => a.id === id) ?? BOBO_ACCESSORY_CATALOG[0];
    if (this.meta.unlockedBoboAccessories.includes(id)) {
      this.meta.boboStyle = { ...this.meta.boboStyle, accessory: id };
      this.save();
      this.emitBoboStyleChanged();
      return { ok: true, msg: `${spec.name} pehen liya!` };
    }
    if (!this.spendCoins(spec.cost)) {
      return { ok: false, msg: `Mazeed ${spec.cost - this.meta.walletCoins} coins chahiye!` };
    }
    this.meta.unlockedBoboAccessories.push(id);
    this.meta.boboStyle = { ...this.meta.boboStyle, accessory: id };
    this.save();
    this.emitBoboStyleChanged();
    return { ok: true, msg: `${spec.name} unlock ho gaya!` };
  }

  public buyOrEquipBoboAura(id: BoboAuraStyle): { ok: boolean; msg: string } {
    const spec = this.getBoboAuraSpec(id);
    if (this.meta.unlockedBoboAuras.includes(id)) {
      this.meta.boboStyle = { ...this.meta.boboStyle, aura: id };
      this.save();
      this.emitBoboStyleChanged();
      return { ok: true, msg: `${spec.name} active ho gaya!` };
    }
    if (!this.spendCoins(spec.cost)) {
      return { ok: false, msg: `Mazeed ${spec.cost - this.meta.walletCoins} coins chahiye!` };
    }
    this.meta.unlockedBoboAuras.push(id);
    this.meta.boboStyle = { ...this.meta.boboStyle, aura: id };
    this.save();
    this.emitBoboStyleChanged();
    return { ok: true, msg: `${spec.name} unlock ho gaya!` };
  }

  private emitOutfitChanged(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('subbi-outfit-changed', {
          detail: { outfit: this.meta.equippedOutfit, hero: this.meta.selectedHero },
        })
      );
    }
  }

  public buyOrEquipOutfit(id: OutfitId): { ok: boolean; msg: string } {
    const spec = this.getOutfitSpec(id);
    if (this.meta.unlockedOutfits.includes(id)) {
      this.meta.equippedOutfit = id;
      this.save();
      this.emitOutfitChanged();
      return { ok: true, msg: `${spec.name} pehen liya!` };
    }
    if (spec.cost <= 0) {
      return { ok: false, msg: spec.unlockHint };
    }
    if (!this.spendCoins(spec.cost)) {
      return { ok: false, msg: `Mazeed ${spec.cost - this.meta.walletCoins} coins chahiye!` };
    }
    this.meta.unlockedOutfits.push(id);
    this.meta.equippedOutfit = id;
    this.save();
    this.emitOutfitChanged();
    this.emitToast(`outfit_${id}`, spec.name, 'Naya libas unlock ho gaya!');
    return { ok: true, msg: `${spec.name} unlock ho gaya!` };
  }

  public claimMission(missionId: string): boolean {
    const m = MISSIONS.find((x) => x.id === missionId);
    if (!m || this.meta.claimedMissions.includes(missionId)) return false;
    if (this.meta.stats[m.statKey] < m.target) return false;
    this.meta.claimedMissions.push(missionId);
    this.meta.walletCoins += m.rewardCoins;
    this.emitToast(m.id, `Mission: ${m.title}`, `+${m.rewardCoins} coins inaam!`);
    this.checkUnlocksAndAchievements();
    this.save();
    return true;
  }

  public recordEnemyDefeat(): void {
    this.meta.stats.enemiesDefeated += 1;
    this.checkUnlocksAndAchievements();
    this.save();
  }

  public recordSecretFound(): void {
    this.meta.stats.secretsFound += 1;
    this.meta.secretWorldUnlocked = true;
    this.checkUnlocksAndAchievements();
    this.save();
  }

  public recordMiniGame(kind: 'bat_targets' | 'rune_memory' | 'cloud_hop', score: number, coinsReward: number, wonPuzzle = false): void {
    this.meta.stats.miniGamesPlayed += 1;
    if (wonPuzzle) {
      this.meta.stats.puzzlesWon += 1;
    }
    if (score > this.meta.miniGameBest[kind]) {
      this.meta.miniGameBest[kind] = score;
    }
    this.meta.walletCoins += coinsReward;
    this.meta.stats.coinsEarned += coinsReward;
    this.checkUnlocksAndAchievements();
    this.save();
  }

  public recordLevelOutcome(worldId: WorldId, isBoss: boolean, coinsCollected: number): void {
    const mod = this.getDifficultyModifiers();
    const reward = Math.round(coinsCollected * mod.coinRewardScale);
    this.meta.stats.levelsCompleted += 1;
    this.meta.walletCoins += reward;
    this.meta.stats.coinsEarned += reward;
    if (worldId === 1 && isBoss) {
      this.meta.secretWorldUnlocked = true;
    }
    if (isBoss && worldId <= 5) {
      this.meta.stats.bossesDefeated += 1;
      if (worldId === 4) {
        this.meta.stats.world4Cleared = 1;
        if (!this.meta.unlockedBats.includes('shadow')) {
          this.meta.unlockedBats.push('shadow');
          this.emitToast('bat_shadow_unlock', 'Shadow Bat', 'World 4 jeetne ka inaam!');
        }
      }
      if (worldId === 5) {
        this.meta.stats.storyFinished = 1;
        this.meta.postGameUnlocked = true;
        this.meta.secretWorldUnlocked = true;
      }
    }
    if (worldId === 6) {
      this.meta.stats.secretLevelsCleared += 1;
      if (!this.meta.unlockedOutfits.includes('starlight')) {
        this.meta.unlockedOutfits.push('starlight');
        this.emitToast('outfit_starlight', 'Sitara Guardian Outfit', 'Sitara Jheel jeetne ka khaas inaam!');
      }
    }
    if (this.meta.stats.bossesDefeated >= 3 && !this.meta.unlockedOutfits.includes('crimson')) {
      this.meta.unlockedOutfits.push('crimson');
      this.emitToast('outfit_crimson', 'Crimson Commander Outfit', '3 bosses harane ka inaam!');
    }
    this.checkUnlocksAndAchievements();
    this.save();
  }

  private checkUnlocksAndAchievements(): void {
    for (const ach of ACHIEVEMENTS) {
      if (this.meta.unlockedAchievements.includes(ach.id)) continue;
      if (this.meta.stats[ach.statKey] >= ach.target) {
        this.meta.unlockedAchievements.push(ach.id);
        this.meta.walletCoins += ach.rewardCoins;
        let rewardText = `+${ach.rewardCoins} coins`;
        if (ach.unlocksBat && !this.meta.unlockedBats.includes(ach.unlocksBat)) {
          this.meta.unlockedBats.push(ach.unlocksBat);
          const bName = this.getBatSpec(ach.unlocksBat).name;
          rewardText += ` · ${bName}!`;
        }
        this.emitToast(ach.id, `Inaam: ${ach.title}`, rewardText);
      }
    }
  }

  public unlockSecretWorldIfEligible(totalStars: number): void {
    if (totalStars >= 6 && !this.meta.secretWorldUnlocked) {
      this.meta.secretWorldUnlocked = true;
      this.save();
      this.emitToast('secret_world', 'Secret World Unlocked!', 'Sitara Jheel (World 6) ab khul gaya!');
    }
  }

  public reset(): void {
    this.meta = defaultMeta();
    this.save();
  }
}

export const ProgressionManager = new ProgressionManagerImpl();
