import type { CutscenePayload, CutsceneStep, LevelCompletePayload, WorldId } from './GameConfig.ts';
import { getLevelCountForWorld } from './GameConfig.ts';
import type { LevelStoryScript, WorldStoryMap } from './story/storyTypes.ts';
import { WORLD_1_STORY } from './story/world1Story.ts';
import { WORLD_2_STORY } from './story/world2Story.ts';
import { WORLD_3_STORY } from './story/world3Story.ts';
import { WORLD_4_STORY } from './story/world4Story.ts';
import { WORLD_5_STORY } from './story/world5Story.ts';
import { getWorldConfig } from './WorldManager.ts';

const STORY_BY_WORLD: Record<1 | 2 | 3 | 4 | 5, WorldStoryMap> = {
  1: WORLD_1_STORY,
  2: WORLD_2_STORY,
  3: WORLD_3_STORY,
  4: WORLD_4_STORY,
  5: WORLD_5_STORY,
};

function backdropForWorld(w: WorldId): CutsceneStep['backdrop'] {
  if (w === 1) return 'world_1';
  if (w === 2) return 'world_2';
  if (w === 3) return 'world_3';
  if (w === 4) return 'world_4';
  if (w === 5) return 'world_5';
  return 'world_6';
}

function buildExpandedStoryScript(worldId: WorldId, levelId: number): LevelStoryScript {
  const world = getWorldConfig(worldId);
  const bg = backdropForWorld(worldId);
  const maxLvl = getLevelCountForWorld(worldId);
  const lvlName = world.levelNames[levelId - 1] ?? `Level ${levelId}`;

  // Signature Bobo kidnapping arc in World 4 Level 5!
  if (worldId === 4 && levelId === 5) {
    return {
      openingMusic: 'suspense',
      endingMusic: 'suspense',
      opening: [
        {
          id: 'w4l5_kidnap_o1',
          title: 'Shadow Castle Ka Dhoka',
          backdrop: 'world_4',
          speaker: 'shadow_king',
          text: 'Hahaha! Subhan, tumhari sabse achi dost ab meri qaid mein hai!',
          voiceText: 'हाहाहा! सुभान, तुम्हारी सबसे अच्छी दोस्त अब मेरी क़ैद में है!',
          camera: 'villain_shake',
          animation: 'villain_reveal',
        },
        {
          id: 'w4l5_kidnap_o2',
          title: 'Bobo Ki Awaaz',
          backdrop: 'world_4',
          speaker: 'bobo',
          text: 'Subhan! Darna mat! Mujhe yaqeen hai tum mujhe zaroor bachaoge!',
          voiceText: 'सुभान! डरना मत! मुझे यक़ीन है तुम मुझे ज़रूर बचाओगे!',
          mood: 'worried',
          camera: 'hero_closeup',
          animation: 'dark_gate',
        },
        {
          id: 'w4l5_kidnap_o3',
          title: 'Subhan Ka Wada',
          backdrop: 'world_4',
          speaker: 'subbi',
          text: 'Main aa raha hoon Bobo! Chahe poora qila samne aa jaye, main tumhein le kar jaunga!',
          voiceText: 'मैं आ रहा हूँ बोबो! चाहे पूरा क़िला सामने आ जाए, मैं तुम्हें लेकर जाऊँगा!',
          camera: 'zoom_in',
          objective: 'Bobo Ko Bachane Ke Liye Aage Badho!',
          animation: 'hero_bat_ready',
        },
      ],
      ending: [
        {
          id: 'w4l5_kidnap_e1',
          title: 'Ek Kadam Kareeb',
          backdrop: 'world_4',
          speaker: 'subbi',
          text: 'Bobo ki chamak isi darwaze ke aage se aa rahi hai... himmat mat haarna Subhan!',
          voiceText: 'बोबो की चमक इसी दरवाज़े के आगे से आ रही है... हिम्मत मत हारना सुभान!',
          discovery: 'Qaidkhane Ki Chabi Ka Nishan Mila!',
          camera: 'slow_pan_right',
          animation: 'clue_map',
        },
      ],
    };
  }

  // Emotional Bobo Rescue in World 4 Finale (Level 10)!
  if (worldId === 4 && levelId === 10) {
    return {
      openingMusic: 'boss',
      endingMusic: 'victory',
      opening: [
        {
          id: 'w4l10_rescue_o1',
          title: 'Qile Ka Guard',
          backdrop: 'world_4',
          speaker: 'shadow_king',
          text: 'Is darwaze se aage koi nahi nikal sakta!',
          voiceText: 'इस दरवाज़े से आगे कोई नहीं निकल सकता!',
          camera: 'boss_reveal',
          animation: 'boss_silhouette',
        },
        {
          id: 'w4l10_rescue_o2',
          title: 'Bobo Ke Liye',
          backdrop: 'world_4',
          speaker: 'subbi',
          text: 'Apne dost ke liye main kisi bhi dushman se lar sakta hoon!',
          voiceText: 'अपने दोस्त के लिए मैं किसी भी दुश्मन से लड़ सकता हूँ!',
          objective: 'Qile Ke Guard Ko Harao Aur Bobo Ko Bachao!',
          camera: 'zoom_in',
          animation: 'hero_bat_ready',
        },
      ],
      ending: [
        {
          id: 'w4l10_rescue_e1',
          title: 'Dosti Ki Mulaqat',
          backdrop: 'world_4',
          speaker: 'bobo',
          text: 'Subhan! Tum sach mein aa gaye! Main jaanti thi tum mujhe kabhi nahi chhoroge!',
          voiceText: 'सुभान! तुम सच में आ गए! मैं जानती थी तुम मुझे कभी नहीं छोड़ोगे!',
          mood: 'happy',
          camera: 'hero_closeup',
          animation: 'celebrate',
        },
        {
          id: 'w4l10_rescue_e2',
          title: 'Aakhri Jung Ki Tayari',
          backdrop: 'world_5',
          speaker: 'subbi',
          text: 'Chalo Bobo! Ab Shadow Kingdom chalte hain aur is andhere ko hamesha ke liye khatam karte hain!',
          voiceText: 'चलो बोबो! अब शैडो किंगडम चलते हैं और इस अंधेरे को हमेशा के लिए ख़त्म करते हैं!',
          discovery: 'Bobo Azad Ho Gayi · World 5 Shadow Kingdom Khul Gaya!',
          camera: 'dramatic_pullback',
          animation: 'heroes_resolve',
        },
      ],
    };
  }

  // Emotional Final Battle & Happy Extended Conclusion (World 5 Level 10)!
  if (worldId === 5 && levelId === 10) {
    return {
      openingMusic: 'boss',
      endingMusic: 'victory',
      opening: [
        {
          id: 'w5l10_final_o1',
          title: 'Shadow King Ka Darbar',
          backdrop: 'world_5',
          speaker: 'shadow_king',
          text: 'Tum ne itna lamba safar tay kar liya... ab dekhte hain tumhari dosti zyada mazboot hai ya mera andhera!',
          voiceText: 'तुमने इतना लंबा सफ़र तय कर लिया... अब देखते हैं तुम्हारी दोस्ती ज़्यादा मज़बूत है या मेरा अंधेरा!',
          camera: 'boss_reveal',
          animation: 'villain_reveal',
        },
        {
          id: 'w5l10_final_o2',
          title: 'Dosti Ki Taqat',
          backdrop: 'world_5',
          speaker: 'bobo',
          text: 'Subhan, main tumhare saath hoon! Roshni kabhi andhere se nahi haarti!',
          voiceText: 'सुभान, मैं तुम्हारे साथ हूँ! रोशनी कभी अंधेरे से नहीं हारती!',
          mood: 'happy',
          camera: 'hero_closeup',
          animation: 'heroes_resolve',
        },
        {
          id: 'w5l10_final_o3',
          title: 'Aakhri Muqabla',
          backdrop: 'world_5',
          speaker: 'subbi',
          text: 'Tayyar ho jao Shadow King — yeh hamara aakhri war hai!',
          voiceText: 'तैयार हो जाओ शैडो किंग — यह हमारा आख़िरी वार है!',
          objective: 'Shadow King Ko Harao Aur Badshahat Ko Bachao!',
          camera: 'zoom_in',
          animation: 'hero_bat_ready',
        },
      ],
      ending: [
        {
          id: 'w5l10_final_e1',
          title: 'Andhera Khatam',
          backdrop: 'victory_kingdom',
          speaker: 'narrator',
          text: 'Shadow King ki kali taqat bikharti gayi... aur aasman se paanchon jadui sitare roshni ban kar laut aaye!',
          voiceText: 'शैडो किंग की काली ताक़त बिखरती गई... और आसमान से पाँचों जादुई सितारे रोशनी बनकर लौट आए!',
          camera: 'dramatic_pullback',
          animation: 'restore_stars',
        },
        {
          id: 'w5l10_final_e2',
          title: 'Dil Se Shukriya',
          backdrop: 'happy_kingdom',
          speaker: 'bobo',
          text: 'Subhan... hum kar gaye! Sabse khoobsurat safar sirf isliye hua kyunki tum mere dost thay.',
          voiceText: 'सुभान... हम कर गए! सबसे ख़ूबसूरत सफ़र सिर्फ़ इसलिए हुआ क्योंकि तुम मेरे दोस्त थे।',
          mood: 'happy',
          camera: 'hero_closeup',
          animation: 'celebrate',
        },
        {
          id: 'w5l10_final_e3',
          title: 'Nayi Subah',
          backdrop: 'happy_kingdom',
          speaker: 'subbi',
          text: 'Dosti ho toh aisi! Chalo Bobo, gaon laut kar jashn manate hain — aur haan, abhi bohot se khazane baqi hain!',
          voiceText: 'दोस्ती हो तो ऐसी! चलो बोबो, गाँव लौटकर जश्न मनाते हैं — और हाँ, अभी बहुत से खज़ाने बाक़ी हैं!',
          discovery: 'Kahani Mukammal · Post-Game Free Exploration Khul Gaya!',
          camera: 'victory_orbit',
          animation: 'celebrate',
        },
      ],
    };
  }

  // Secret World 6
  if (worldId === 6) {
    return {
      openingMusic: 'cutscene',
      endingMusic: 'victory',
      opening: [
        {
          id: `w6l${levelId}_o1`,
          title: `Sitara Jheel — ${lvlName}`,
          backdrop: 'world_6',
          speaker: 'bobo',
          text: `Wah Subhan! Yeh chhupi hui aasmaani duniya kitni khoobsurat hai!`,
          voiceText: `वाह सुभान! यह छुपी हुई आसमानी दुनिया कितनी ख़ूबसूरत है!`,
          mood: 'happy',
          camera: 'wide_establish',
          objective: levelId === maxLvl ? 'Star Guardian Ko Harao Aur Secret Bat Jeeto!' : 'Chhupe Sitare Aur Khazane Jama Karo!',
          animation: 'star_shrine',
        },
      ],
      ending: [
        {
          id: `w6l${levelId}_e1`,
          title: 'Sitara Inaam',
          backdrop: 'world_6',
          speaker: 'subbi',
          text: 'Kamaal ka inaam mila! Chalo Bobo, aage aur khazane dhoondhein!',
          voiceText: 'कमाल का इनाम मिला! चलो बोबो, आगे और खज़ाने ढूँढें!',
          discovery: levelId === maxLvl ? 'Secret Star Bat Unlock!' : 'Secret Bonus Coins Mile!',
          camera: 'victory_orbit',
          animation: 'treasure_chest',
        },
      ],
    };
  }

  // Standard expanded story beats for Levels 6–9 across Worlds 1–5
  const isBoss = levelId === maxLvl;
  return {
    openingMusic: isBoss ? 'boss' : worldId >= 4 ? 'suspense' : 'cutscene',
    endingMusic: isBoss ? 'victory' : 'cutscene',
    opening: [
      {
        id: `w${worldId}l${levelId}_o1`,
        title: `${world.name} — ${lvlName}`,
        backdrop: bg,
        speaker: isBoss ? 'shadow_king' : 'bobo',
        text: isBoss
          ? `Aakhri muqabla! ${world.bossName} tumhara rasta rokne ke liye tayar hai!`
          : `Subhan, hum ${lvlName} mein pahunch gaye hain! Chhupe raaste aur dushman dono par nazar rakhna.`,
        voiceText: isBoss
          ? `आख़िरी मुक़ाबला! ${world.bossName} तुम्हारा रास्ता रोकने के लिए तैयार है!`
          : `सुभान, हम इस नए इलाक़े में पहुँच गए हैं! छुपे रास्ते और दुश्मन दोनों पर नज़र रखना।`,
        mood: isBoss ? 'worried' : 'talk',
        camera: isBoss ? 'boss_reveal' : 'wide_establish',
        animation: isBoss ? 'boss_silhouette' : 'world_intro',
      },
      {
        id: `w${worldId}l${levelId}_o2`,
        title: 'Naya Maqsad',
        backdrop: bg,
        speaker: 'subbi',
        text: isBoss
          ? 'Lakri ka bat tayar hai — chalo isay hara kar sitara wapas lete hain!'
          : 'Befikr raho Bobo! Apne bat aur dosti se hum har mushkil paar kar lenge!',
        voiceText: isBoss
          ? 'लकड़ी का बैट तैयार है — चलो इसे हराकर सितारा वापस लेते हैं!'
          : 'बेफ़िक्र रहो बोबो! अपने बैट और दोस्ती से हम हर मुश्किल पार कर लेंगे!',
        camera: 'hero_closeup',
        objective: isBoss ? `${world.bossName} Ko Harao!` : `${lvlName} Ko Paar Karo!`,
        animation: isBoss ? 'hero_bat_ready' : 'heroes_resolve',
      },
    ],
    ending: [
      {
        id: `w${worldId}l${levelId}_e1`,
        title: isBoss ? `${world.name} Jeet!` : 'Level Mukammal!',
        backdrop: bg,
        speaker: 'bobo',
        text: isBoss
          ? world.victoryText
          : `Shabash Subhan! ${lvlName} mukammal ho gaya — agla raasta khul gaya hai!`,
        voiceText: isBoss
          ? world.victoryVoiceText
          : `शाबाश सुभान! यह पड़ाव पूरा हो गया — अगला रास्ता खुल गया है!`,
        mood: 'happy',
        discovery: isBoss ? `${world.name} Ka Sitara Bach Gaya!` : 'Naya Raasta Aur Coins Mile!',
        camera: isBoss ? 'victory_orbit' : 'slow_pan_right',
        animation: isBoss ? 'restore_stars' : 'celebrate',
      },
    ],
  };
}

function getLevelScript(worldId: WorldId, levelId: number): LevelStoryScript {
  const maxLvl = getLevelCountForWorld(worldId);
  const safeLevel = Math.max(1, Math.min(maxLvl, Math.round(levelId)));

  // Use rich handcrafted Part 1/2 scripts for World 1-5 Levels 1-4 (keeping Level 5 for kidnapping story in W4, and Level 10 for bosses!)
  if (worldId <= 5 && safeLevel >= 1 && safeLevel <= 4) {
    const base = STORY_BY_WORLD[worldId as 1 | 2 | 3 | 4 | 5][safeLevel as 1 | 2 | 3 | 4];
    if (base) return base;
  }
  if (worldId <= 5 && worldId !== 4 && safeLevel === 5) {
    return buildExpandedStoryScript(worldId, safeLevel);
  }
  return buildExpandedStoryScript(worldId, safeLevel);
}

export function buildLevelOpeningCutscene(worldId: WorldId, levelId: number): CutscenePayload {
  const script = getLevelScript(worldId, levelId);
  return {
    id: `opening_${worldId}_${levelId}`,
    kind: worldId === 1 && levelId === 1 ? 'intro' : 'opening',
    musicTheme: script.openingMusic,
    nextAction: 'start_level',
    worldId,
    levelId,
    steps: script.opening,
  };
}

export function buildLevelEndingCutscene(
  worldId: WorldId,
  levelId: number,
  levelCompleteInfo?: LevelCompletePayload
): CutscenePayload {
  const script = getLevelScript(worldId, levelId);
  const isFinalFinale = worldId === 5 && levelId === 10;
  return {
    id: `ending_${worldId}_${levelId}`,
    kind: isFinalFinale ? 'victory' : 'ending',
    musicTheme: script.endingMusic,
    nextAction: isFinalFinale ? 'victory_credits' : levelCompleteInfo ? 'level_complete' : 'world_map',
    worldId,
    levelId,
    levelCompleteInfo,
    steps: script.ending,
  };
}

export function buildIntroCutscene(): CutscenePayload {
  return buildLevelOpeningCutscene(1, 1);
}

export function buildWorldIntroCutscene(worldId: WorldId): CutscenePayload {
  return buildLevelOpeningCutscene(worldId, 1);
}

export function buildBossVictoryCutscene(
  worldId: WorldId,
  levelCompleteInfo?: LevelCompletePayload
): CutscenePayload {
  return buildLevelEndingCutscene(worldId, worldId === 6 ? 3 : 10, levelCompleteInfo);
}

export function buildFinalVictoryCutscene(): CutscenePayload {
  return buildLevelEndingCutscene(5, 10);
}

export function getStoryCoverageReport(): {
  totalLevels: number;
  openingCount: number;
  endingCount: number;
  uniqueOpeningIds: number;
  uniqueEndingIds: number;
} {
  const openingIds = new Set<string>();
  const endingIds = new Set<string>();
  let openingCount = 0;
  let endingCount = 0;
  let totalLevels = 0;
  for (let w = 1 as WorldId; w <= 6; w = (w + 1) as WorldId) {
    const maxLvl = getLevelCountForWorld(w);
    for (let l = 1; l <= maxLvl; l++) {
      totalLevels++;
      const s = getLevelScript(w, l);
      if (s.opening.length > 0) {
        openingCount++;
        openingIds.add(s.opening.map((st) => st.id).join('|'));
      }
      if (s.ending.length > 0) {
        endingCount++;
        endingIds.add(s.ending.map((st) => st.id).join('|'));
      }
    }
  }
  return {
    totalLevels,
    openingCount,
    endingCount,
    uniqueOpeningIds: openingIds.size,
    uniqueEndingIds: endingIds.size,
  };
}
