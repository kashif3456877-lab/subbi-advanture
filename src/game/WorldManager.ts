import type { BossKind, EnemyKind, WorldId } from './GameConfig.ts';
import type { MusicTheme } from './AudioManager.ts';

export interface WorldConfig {
  id: WorldId;
  name: string;
  subtitle: string;
  music: MusicTheme;
  skyTop: string;
  skyBottom: string;
  sunColor: string;
  farHillColor: string;
  nearHillColor: string;
  groundTop: string;
  groundBody: string;
  groundAccent: string;
  platformColor: string;
  hazardKind: 'water' | 'sandpit' | 'spikes' | 'lava' | 'void';
  hazardColor: string;
  weather: 'leaves' | 'sand' | 'snow' | 'embers' | 'sparkles';
  slippery: boolean;
  enemyPool: EnemyKind[];
  bossKind: BossKind;
  bossName: string;
  bossMaxHp: number;
  levelNames: [string, string, string, string, string];
  badgeColor: string;
  /** Roman Urdu subtitle */
  introText: string;
  /** Hindi Devanagari speech */
  introVoiceText: string;
  /** Roman Urdu subtitle */
  victoryText: string;
  /** Hindi Devanagari speech */
  victoryVoiceText: string;
}

export const WORLDS: Record<WorldId, WorldConfig> = {
  1: {
    id: 1,
    name: 'Sabz Wadi',
    subtitle: 'Hari bhool-bhulaiyan, purane mandir aur chhupe khazane',
    music: 'world_1',
    skyTop: '#24a0ed',
    skyBottom: '#c9f0ff',
    sunColor: '#ffe047',
    farHillColor: '#5ec978',
    nearHillColor: '#37b24d',
    groundTop: '#37cf37',
    groundBody: '#b0652d',
    groundAccent: '#82441b',
    platformColor: '#d08b43',
    hazardKind: 'water',
    hazardColor: '#0ea5e9',
    weather: 'leaves',
    slippery: false,
    enemyPool: ['walker', 'jumper', 'flyer', 'armored'],
    bossKind: 'grum',
    bossName: 'Jungle Ka Rakshas',
    bossMaxHp: 6,
    levelNames: [
      'Naya Safar',
      'Jungle Ka Raaz',
      'Purana Mandir',
      'Chhupa Hua Khazana',
      'Jungle Ka Rakshas',
    ],
    badgeColor: '#22c55e',
    introText: 'Shadow King ne paanch jadui sitare chura liye hain! Chalo Subhan, Sabz Wadi ko bachate hain!',
    introVoiceText: 'शैडो किंग ने पाँच जादुई सितारे चुरा लिए हैं! चलो सुभान, सब्ज़ वादी को बचाते हैं!',
    victoryText: 'Shabash Subhan! Pehla jadui sitara wapas mil gaya!',
    victoryVoiceText: 'शाबाश सुभान! पहला जादुई सितारा हमें वापस मिल गया!',
  },
  2: {
    id: 2,
    name: 'Sunehra Registan',
    subtitle: 'Gumshuda qile, ret ke toofan aur chhupi gufayein',
    music: 'world_2',
    skyTop: '#f59e0b',
    skyBottom: '#fef3c7',
    sunColor: '#fff59d',
    farHillColor: '#eab308',
    nearHillColor: '#d97706',
    groundTop: '#fde047',
    groundBody: '#d98a2b',
    groundAccent: '#b4661a',
    platformColor: '#d4a359',
    hazardKind: 'sandpit',
    hazardColor: '#92400e',
    weather: 'sand',
    slippery: false,
    enemyPool: ['walker', 'jumper', 'flyer', 'armored'],
    bossKind: 'sand_monster',
    bossName: 'Registan Ka Sultan',
    bossMaxHp: 7,
    levelNames: [
      'Ret Ka Samandar',
      'Gumshuda Qila',
      'Registan Ka Toofan',
      'Chhupi Hui Gufa',
      'Registan Ka Sultan',
    ],
    badgeColor: '#f59e0b',
    introText: 'Uff kitni garmi hai! Subhan, ret ke toofan aur gaddhon se bachkar chalna!',
    introVoiceText: 'वाह, यहाँ कितनी गर्मी है! सुभान, रेत के तूफ़ान और गड्ढों से बचकर चलना!',
    victoryText: 'Kamaal kar diya Subhan! Doosra jadui sitara mil gaya!',
    victoryVoiceText: 'कमाल कर दिया सुभान! दूसरा जादुई सितारा हमें मिल गया!',
  },
  3: {
    id: 3,
    name: 'Barfili Pahariyan',
    subtitle: 'Jamay hue jheel, barfani gufayein aur khatarnaak chotiyan',
    music: 'world_3',
    skyTop: '#38bdf8',
    skyBottom: '#e0f2fe',
    sunColor: '#f0f9ff',
    farHillColor: '#93c5fd',
    nearHillColor: '#60a5fa',
    groundTop: '#f8fafc',
    groundBody: '#64748b',
    groundAccent: '#475569',
    platformColor: '#7dd3fc',
    hazardKind: 'spikes',
    hazardColor: '#bae6fd',
    weather: 'snow',
    slippery: true,
    enemyPool: ['walker', 'jumper', 'flyer', 'armored'],
    bossKind: 'ice_beast',
    bossName: 'Barf Ka Darinda',
    bossMaxHp: 8,
    levelNames: [
      'Barf Ka Raasta',
      'Jamay Hue Jheel',
      'Barfani Gufa',
      'Khatarnaak Choti',
      'Barf Ka Darinda',
    ],
    badgeColor: '#0ea5e9',
    introText: 'Brrr kitni thand hai! Zameen phisalti hai Subhan, sambhal kar koodna!',
    introVoiceText: 'ऊफ़ कितनी ठंड है! यहाँ ज़मीन फिसलती है, सुभान, संभल कर कूदना!',
    victoryText: 'Humne Barf Ke Darinde ko hara diya! Teesra jadui sitara bach gaya!',
    victoryVoiceText: 'हमने बर्फ़ के दरिंदे को हरा दिया! तीसरा जादुई सितारा बच गया!',
  },
  4: {
    id: 4,
    name: 'Aag Ka Jwaalamukhi',
    subtitle: 'Pighalte pul, lava ki gufayein aur andheri surangein',
    music: 'world_4',
    skyTop: '#7f1d1d',
    skyBottom: '#f97316',
    sunColor: '#fde047',
    farHillColor: '#991b1b',
    nearHillColor: '#7c2d12',
    groundTop: '#ef4444',
    groundBody: '#44403c',
    groundAccent: '#292524',
    platformColor: '#78716c',
    hazardKind: 'lava',
    hazardColor: '#ff5722',
    weather: 'embers',
    slippery: false,
    enemyPool: ['walker', 'jumper', 'flyer', 'armored'],
    bossKind: 'fire_dragon',
    bossName: 'Aag Ka Rakshas',
    bossMaxHp: 9,
    levelNames: [
      'Aag Ki Wadi',
      'Pighalta Hua Pul',
      'Lava Ki Gufa',
      'Andheri Surang',
      'Aag Ka Rakshas',
    ],
    badgeColor: '#ef4444',
    introText: 'Bohot tez garmi hai! Subhan, lava ke pighalte pul se bachkar koodna!',
    introVoiceText: 'बहुत तेज़ गर्मी है! सुभान, लावा के पिघलते पुल से बचकर कूदना!',
    victoryText: 'Aag Ka Rakshas haar gaya! Ab sirf Shadow Castle baqi hai!',
    victoryVoiceText: 'आग का राक्षस हार गया! अब सिर्फ़ शैडो कैसल बाक़ी है!',
  },
  5: {
    id: 5,
    name: 'Shadow Castle',
    subtitle: 'Shadow King ka andhera mahal aur aakhri muqabla',
    music: 'world_5',
    skyTop: '#1e1b4b',
    skyBottom: '#581c87',
    sunColor: '#c084fc',
    farHillColor: '#312e81',
    nearHillColor: '#3b0764',
    groundTop: '#a855f7',
    groundBody: '#334155',
    groundAccent: '#1e293b',
    platformColor: '#6d28d9',
    hazardKind: 'void',
    hazardColor: '#0f172a',
    weather: 'sparkles',
    slippery: false,
    enemyPool: ['walker', 'jumper', 'flyer', 'armored'],
    bossKind: 'shadow_king',
    bossName: 'Shadow King',
    bossMaxHp: 11,
    levelNames: [
      'Andheron Ka Darwaza',
      'Shaitani Fauj',
      'Gumshuda Sitare',
      'Shadow King Ka Mahal',
      'Aakhri Muqabla',
    ],
    badgeColor: '#8b5cf6',
    introText: 'Yahi hai aakhri larai, Subhan! Shadow King andar intezar kar raha hai!',
    introVoiceText: 'यही है आख़िरी लड़ाई, सुभान! शैडो किंग अंदर इंतज़ार कर रहा है!',
    victoryText: 'Hum jeet gaye Subhan! Paanchon jadui sitare ghar laut aaye!',
    victoryVoiceText: 'हम जीत गए, सुभान! पाँचों जादुई सितारे घर लौट आए!',
  },
};

export const WORLD_LIST: WorldConfig[] = [WORLDS[1], WORLDS[2], WORLDS[3], WORLDS[4], WORLDS[5]];

export function getWorldConfig(worldId: number): WorldConfig {
  const clamped = Math.max(1, Math.min(5, Math.round(worldId))) as WorldId;
  return WORLDS[clamped];
}
