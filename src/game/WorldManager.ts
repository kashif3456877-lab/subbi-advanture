import type { BossKind, EnemyKind, WorldId } from './GameConfig.ts';
import type { MusicTheme } from './AudioManager.ts';

export interface WorldConfig {
  id: WorldId;
  name: string;
  subtitle: string;
  isSecret?: boolean;
  underwater?: boolean;
  atmosphere: 'day' | 'fog_rain' | 'underwater' | 'storm' | 'aurora' | 'starlight';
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
  weather: 'leaves' | 'rain' | 'bubbles' | 'embers' | 'sparkles' | 'snow' | 'sand';
  slippery: boolean;
  enemyPool: EnemyKind[];
  bossKind: BossKind;
  bossName: string;
  bossMaxHp: number;
  levelNames: string[];
  badgeColor: string;
  bgKey: string;
  introText: string;
  introVoiceText: string;
  victoryText: string;
  victoryVoiceText: string;
}

export const WORLDS: Record<WorldId, WorldConfig> = {
  1: {
    id: 1,
    name: "Subhan's Green Village",
    subtitle: 'Hara gaon, nadi ke pul, dukan-daar aur naye safar ki shuruat',
    atmosphere: 'day',
    music: 'world_1',
    bgKey: 'bg_world_1',
    skyTop: '#0f1f26',
    skyBottom: '#2a4147',
    sunColor: '#9fb4be',
    farHillColor: '#1f3632',
    nearHillColor: '#172a25',
    groundTop: '#2c5439',
    groundBody: '#463326',
    groundAccent: '#2f2119',
    platformColor: '#564131',
    hazardKind: 'water',
    hazardColor: '#153b4a',
    weather: 'leaves',
    slippery: false,
    enemyPool: ['walker', 'jumper', 'flyer', 'armored'],
    bossKind: 'grum',
    bossName: 'Jungle Ka Rakshas',
    bossMaxHp: 6,
    levelNames: [
      'Subhan Ka Gaon',
      'Nadi Ka Pul',
      'Phoolon Ki Gali',
      'Chacha Hakim Ki Dukaan',
      'Pahari Raasta',
      'Khushboo Bagh',
      'Purana Kuwaan',
      'Hawaai Chhat',
      'Gaon Ki Sarhad',
      'Jungle Ka Rakshas',
    ],
    badgeColor: '#2d5c42',
    introText: 'Subhan! Shadow King ne puri duniya par khatra daal diya hai! Chalo milkar usay roktein hain!',
    introVoiceText: 'सुभान! शैडो किंग ने पूरी दुनिया पर ख़तरा डाल दिया है! चलो मिलकर उसे रोकते हैं!',
    victoryText: 'Shabash Subhan! Humne gaon ko mehfooz kar liya aur pehla sitara wapas le liya!',
    victoryVoiceText: 'शाबाश सुभान! हमने गाँव को सुरक्षित कर लिया और पहला सितारा वापस ले लिया!',
  },
  2: {
    id: 2,
    name: 'Mysterious Forest',
    subtitle: 'Ghane darakht, halki dhund, chhupi gufayein aur jungle ke raaz',
    atmosphere: 'fog_rain',
    music: 'world_2',
    bgKey: 'bg_forest',
    skyTop: '#0b1919',
    skyBottom: '#1c3b38',
    sunColor: '#8baaa4',
    farHillColor: '#132a27',
    nearHillColor: '#0d1e1c',
    groundTop: '#254a3a',
    groundBody: '#382a21',
    groundAccent: '#251a14',
    platformColor: '#4a3b2e',
    hazardKind: 'spikes',
    hazardColor: '#162825',
    weather: 'rain',
    slippery: false,
    enemyPool: ['walker', 'jumper', 'flyer', 'armored'],
    bossKind: 'sand_monster',
    bossName: 'Ghayab Jungle Dev',
    bossMaxHp: 8,
    levelNames: [
      'Dhundh Ka Darwaza',
      'Jungle Ka Raaz',
      'Bade Darakht',
      'Baarish Ki Gali',
      'Chhupi Hui Gufa',
      'Chamkte Jugnu',
      'Purana Mandir',
      'Khufiya Khazana',
      'Andheri Jhariyan',
      'Ghayab Jungle Dev',
    ],
    badgeColor: '#1e5245',
    introText: 'Yeh jungle bohot khamosh aur dhundla hai Subhan... har kadam sambhal kar rakhna!',
    introVoiceText: 'यह जंगल बहुत ख़ामोश और धुँधला है सुभान... हर कदम संभल कर रखना!',
    victoryText: 'Wah Subhan! Mysterious Forest ka raaz khul gaya — aage samandar ka raasta hai!',
    victoryVoiceText: 'वाह सुभान! रहस्यमयी जंगल का राज़ खुल गया — आगे समुंदर का रास्ता है!',
  },
  3: {
    id: 3,
    name: 'Underwater Kingdom',
    subtitle: 'Tairte hue safar, jadui bulbulay aur samandar ka khoobsurat mahal',
    atmosphere: 'underwater',
    underwater: true,
    music: 'world_3',
    bgKey: 'bg_underwater',
    skyTop: '#071420',
    skyBottom: '#13313d',
    sunColor: '#98bac7',
    farHillColor: '#0f2836',
    nearHillColor: '#0b1e29',
    groundTop: '#275966',
    groundBody: '#1b2b38',
    groundAccent: '#111c26',
    platformColor: '#25434f',
    hazardKind: 'water',
    hazardColor: '#081b26',
    weather: 'bubbles',
    slippery: true,
    enemyPool: ['flyer', 'jumper', 'walker', 'armored'],
    bossKind: 'ice_beast',
    bossName: 'Samandar Ka Badshah',
    bossMaxHp: 9,
    levelNames: [
      'Neela Saahil',
      'Moti Ki Gufa',
      'Bulbulon Ka Safar',
      'Coral Ka Bagh',
      'Dooba Hua Mahal',
      'Roshan Machhliyan',
      'Gehri Khaai',
      'Sunken Khazana',
      'Samandar Ki Lehrein',
      'Samandar Ka Badshah',
    ],
    badgeColor: '#215463',
    introText: 'Subhan! Yahan hum tair sakte hain — jump dabao aur upar chhalang lagao! Bat se bulbulay bhi niklenge!',
    introVoiceText: 'सुभान! यहाँ हम तैर सकते हैं — जंप दबाओ और ऊपर उठो! बैट से जादुई बुलबुले भी निकलेंगे!',
    victoryText: 'Kamaal kar diya! Underwater Kingdom azaad ho gaya — ab Shadow Castle paas hai!',
    victoryVoiceText: 'कमाल कर दिया! पानी के नीचे का राज्य आज़ाद हो गया — अब शैडो कैसल पास है!',
  },
  4: {
    id: 4,
    name: 'Shadow Castle',
    subtitle: 'Andhera qila, khatarnaak jaal aur Bobo ko bachane ki jung',
    atmosphere: 'storm',
    music: 'world_4',
    bgKey: 'bg_dark_castle',
    skyTop: '#0f1221',
    skyBottom: '#26213d',
    sunColor: '#b3b9d1',
    farHillColor: '#1f1e36',
    nearHillColor: '#141724',
    groundTop: '#4c4f69',
    groundBody: '#282c3a',
    groundAccent: '#161923',
    platformColor: '#3d4252',
    hazardKind: 'lava',
    hazardColor: '#9c2f1f',
    weather: 'embers',
    slippery: false,
    enemyPool: ['walker', 'jumper', 'flyer', 'armored'],
    bossKind: 'fire_dragon',
    bossName: 'Qile Ka Guard',
    bossMaxHp: 10,
    levelNames: [
      'Andhera Darwaza',
      'Tooti Diwarein',
      'Jaal Ka Kamra',
      'Bijli Ki Chhat',
      'Bobo Ka Qaidkhana',
      'Khufiya Tehkhana',
      'Aag Ka Pul',
      'Chupkay Kamre',
      'Qile Ki Minar',
      'Qile Ka Guard',
    ],
    badgeColor: '#564173',
    introText: 'Yeh Shadow Castle bohat khatarnaak hai Subhan... ek pal ke liye bhi saath mat chhorna!',
    introVoiceText: 'यह शैडो कैसल बहुत ख़तरनाक है सुभान... एक पल के लिए भी साथ मत छोड़ना!',
    victoryText: 'Bobo! Main ne tumhein bacha liya! Ab koi bhi hum dono ko juda nahi kar sakta!',
    victoryVoiceText: 'बोबो! मैंने तुम्हें बचा लिया! अब कोई भी हम दोनों को जुदा नहीं कर सकता!',
  },
  5: {
    id: 5,
    name: 'Shadow Kingdom',
    subtitle: 'Shadow King ka ilaka, taqatwar dushman aur aakhri jazbati muqabla',
    atmosphere: 'aurora',
    music: 'world_5',
    bgKey: 'bg_shadow_kingdom',
    skyTop: '#0a0d1c',
    skyBottom: '#2d1c45',
    sunColor: '#9f82c4',
    farHillColor: '#211338',
    nearHillColor: '#141129',
    groundTop: '#5e3c7d',
    groundBody: '#1e2230',
    groundAccent: '#10121c',
    platformColor: '#392852',
    hazardKind: 'void',
    hazardColor: '#060712',
    weather: 'sparkles',
    slippery: false,
    enemyPool: ['armored', 'flyer', 'jumper', 'walker'],
    bossKind: 'shadow_king',
    bossName: 'Shadow King',
    bossMaxHp: 12,
    levelNames: [
      'Andheron Ki Sarhad',
      'Shaitani Fauj',
      'Bikhre Jazeere',
      'Kali Hawa',
      'Gumshuda Sitare',
      'Toota Aasmaan',
      'Shadow King Ka Darbar',
      'Dosti Ki Taqat',
      'Roshni Ki Raah',
      'Aakhri Muqabla',
    ],
    badgeColor: '#663f80',
    introText: 'Yahi hai aakhri safar, Subhan! Tum aur main — dosti ki taqat se Shadow King ko harayenge!',
    introVoiceText: 'यही है आख़िरी सफ़र, सुभान! तुम और मैं — दोस्ती की ताक़त से शैडो किंग को हराएँगे!',
    victoryText: 'Hum jeet gaye Subhan! Dosti aur himmat ne poori badshahat ko hamesha ke liye roshan kar diya!',
    victoryVoiceText: 'हम जीत गए, सुभान! दोस्ती और हिम्मत ने पूरी बादशाहत को हमेशा के लिए रोशन कर दिया!',
  },
  6: {
    id: 6,
    name: 'Sitara Jheel (Secret)',
    subtitle: 'Chhupa hua aasmaani jazeera — sirf asli khojiyon ke liye',
    isSecret: true,
    atmosphere: 'starlight',
    music: 'world_6',
    bgKey: 'bg_sitara_jheel',
    skyTop: '#0b1224',
    skyBottom: '#142f3b',
    sunColor: '#d4be80',
    farHillColor: '#1b2640',
    nearHillColor: '#132836',
    groundTop: '#315769',
    groundBody: '#20263b',
    groundAccent: '#131726',
    platformColor: '#40455e',
    hazardKind: 'void',
    hazardColor: '#090d1a',
    weather: 'sparkles',
    slippery: false,
    enemyPool: ['flyer', 'jumper', 'armored', 'walker'],
    bossKind: 'star_guardian',
    bossName: 'Star Guardian',
    bossMaxHp: 10,
    levelNames: [
      'Aasmaani Pul',
      'Sunehri Guha',
      'Sitara Khazana',
    ],
    badgeColor: '#9c7d3b',
    introText: 'Arre wah Subhan! Tum ne chhupa hua Sitara Jheel dhoondh liya! Yahan khaas inam chhupe hain!',
    introVoiceText: 'अरे वाह सुभान! तुमने छुपी हुई सितारा झील ढूँढ ली! यहाँ ख़ास इनाम छुपे हैं!',
    victoryText: 'Kamaal! Secret Star Bat aur dher saare sikke ab tumhare hain!',
    victoryVoiceText: 'कमाल! सीक्रेट स्टार बैट और ढेर सारे सिक्के अब तुम्हारे हैं!',
  },
};

export const MAIN_WORLD_LIST: WorldConfig[] = [WORLDS[1], WORLDS[2], WORLDS[3], WORLDS[4], WORLDS[5]];
export const WORLD_LIST: WorldConfig[] = [WORLDS[1], WORLDS[2], WORLDS[3], WORLDS[4], WORLDS[5], WORLDS[6]];

export function getWorldConfig(worldId: number): WorldConfig {
  const clamped = Math.max(1, Math.min(6, Math.round(worldId))) as WorldId;
  return WORLDS[clamped];
}
