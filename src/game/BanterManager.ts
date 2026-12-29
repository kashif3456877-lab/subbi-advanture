import type { BoboMood, SpeakerId } from './GameConfig.ts';

export interface BanterLine {
  speaker: SpeakerId;
  /** Roman Urdu subtitle displayed on screen */
  subtitle: string;
  /** Hindi Devanagari text spoken aloud by VoiceManager */
  voiceText: string;
  mood?: BoboMood;
  delayMs?: number;
}

export interface BanterPair {
  id: string;
  lines: BanterLine[];
}

const IDLE_BANTERS: BanterPair[] = [
  {
    id: 'idle_playing',
    lines: [
      {
        speaker: 'subbi',
        subtitle: 'Abey! Koi khel raha hai ye game? Agar koi khel raha hai toh khelo yaar!',
        voiceText: 'अरे! कोई खेल रहा है ये गेम? अगर कोई खेल रहा है तो खेलो यार!',
      },
      {
        speaker: 'bobo',
        subtitle: 'Shayad player chai peene chala gaya hai!',
        voiceText: 'शायद प्लेयर चाय पीने चला गया है!',
        mood: 'happy',
        delayMs: 3600,
      },
    ],
  },
  {
    id: 'idle_legs',
    lines: [
      {
        speaker: 'subbi',
        subtitle: 'Khare khare pairon mein dard ho gaya!',
        voiceText: 'खड़े खड़े पैरों में दर्द हो गया!',
      },
      {
        speaker: 'bobo',
        subtitle: 'Arre Subhan, thoda hilo warna zameen mein jad lag jayegi!',
        voiceText: 'अरे सुभान, थोड़ा हिलो वरना ज़मीन में जड़ लग जाएगी!',
        mood: 'talk',
        delayMs: 3200,
      },
    ],
  },
  {
    id: 'idle_statue',
    lines: [
      {
        speaker: 'subbi',
        subtitle: 'Hello! Main hero hoon, statue nahi!',
        voiceText: 'हैलो! मैं हीरो हूँ, स्टैचू नहीं!',
      },
      {
        speaker: 'bobo',
        subtitle: 'Haha! Park ke statue bhi tumse zyada tezi se hilte hain!',
        voiceText: 'हाहा! पार्क के स्टैचू भी तुमसे ज़्यादा तेज़ी से हिलते हैं!',
        mood: 'happy',
        delayMs: 3100,
      },
    ],
  },
  {
    id: 'idle_hungry',
    lines: [
      {
        speaker: 'subbi',
        subtitle: 'Bobo, kuch khanay ko hai? Mujhe samosa yaad aa raha hai!',
        voiceText: 'बोबो, कुछ खाने को है? मुझे समोसा याद आ रहा है!',
      },
      {
        speaker: 'bobo',
        subtitle: 'Yahan sirf sikke hain bhai, kha mat lena daant toot jayenge!',
        voiceText: 'यहाँ सिर्फ़ सिक्के हैं भाई, खा मत लेना दाँत टूट जाएंगे!',
        mood: 'worried',
        delayMs: 3500,
      },
    ],
  },
  {
    id: 'idle_nap',
    lines: [
      {
        speaker: 'subbi',
        subtitle: 'Agar main khare khare so jaoon toh mujhe jaga dena, Bobo!',
        voiceText: 'अगर मैं खड़े खड़े सो जाऊँ तो मुझे जगा देना, बोबो!',
      },
      {
        speaker: 'bobo',
        subtitle: 'Pakka! Thanda paani tayyar rakhta hoon!',
        voiceText: 'पक्का! ठंडा पानी तैयार रखता हूँ!',
        mood: 'happy',
        delayMs: 3300,
      },
    ],
  },
];

export type BanterCategory =
  | 'enemy_near'
  | 'combat_win'
  | 'treasure'
  | 'big_jump'
  | 'hero_joke';

const CONTEXT_BANTERS: Record<BanterCategory, BanterPair[]> = {
  enemy_near: [
    {
      id: 'ctx_en_1',
      lines: [
        {
          speaker: 'bobo',
          subtitle: 'Subhan, aage dushman hai! Hoshiyar raho!',
          voiceText: 'सुभान, आगे दुश्मन है! होशियार रहो!',
          mood: 'worried',
        },
        {
          speaker: 'subbi',
          subtitle: 'Yaar, ye dushman mera peecha kyun nahi chhorta?',
          voiceText: 'यार, ये दुश्मन मेरा पीछा क्यों नहीं छोड़ता?',
          delayMs: 2800,
        },
      ],
    },
    {
      id: 'ctx_en_2',
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Main hero hoon bhai, delivery boy nahi! Hato raaste se!',
          voiceText: 'मैं हीरो हूँ भाई, डिलीवरी बॉय नहीं! हटो रास्ते से!',
        },
        {
          speaker: 'bobo',
          subtitle: 'Apna lakri ka bat dikhao inhein!',
          voiceText: 'अपना लकड़ी का बैट दिखाओ इन्हें!',
          mood: 'happy',
          delayMs: 3000,
        },
      ],
    },
  ],
  combat_win: [
    {
      id: 'ctx_cw_1',
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Balle balle! Bat ka kamaal dekha?',
          voiceText: 'बल्ले बल्ले! बैट का कमाल देखा?',
        },
        {
          speaker: 'bobo',
          subtitle: 'Wah Subhan! Seedha hawa mein uda diya!',
          voiceText: 'वाह सुभान! सीधा हवा में उड़ा दिया!',
          mood: 'happy',
          delayMs: 2500,
        },
      ],
    },
    {
      id: 'ctx_cw_2',
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Agla kaun aa raha hai? Chai break se pehle aa jao!',
          voiceText: 'अगला कौन आ रहा है? चाय ब्रेक से पहले आ जाओ!',
        },
      ],
    },
  ],
  treasure: [
    {
      id: 'ctx_tr_1',
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Wah! Chhupa hua khazana mil gaya!',
          voiceText: 'वाह! छुपा हुआ खज़ाना मिल गया!',
        },
        {
          speaker: 'bobo',
          subtitle: 'Arey waah Subhan, tum toh jaasoos nikle!',
          voiceText: 'अरे वाह सुभान, तुम तो जासूस निकले!',
          mood: 'happy',
          delayMs: 2700,
        },
      ],
    },
  ],
  big_jump: [
    {
      id: 'ctx_bj_1',
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Uff! Itni unchi chhalang, baadal bhi dar gaye!',
          voiceText: 'उफ़! इतनी ऊँची छलांग, बादल भी डर गए!',
        },
        {
          speaker: 'bobo',
          subtitle: 'Shabash! Udte hue hero lag rahe ho!',
          voiceText: 'शाबाश! उड़ते हुए हीरो लग रहे हो!',
          mood: 'happy',
          delayMs: 2800,
        },
      ],
    },
  ],
  hero_joke: [
    {
      id: 'ctx_hj_1',
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Bobo, sach batao, kya mere baal sahi lag rahe hain?',
          voiceText: 'बोबो, सच बताओ, क्या मेरे बाल सही लग रहे हैं?',
        },
        {
          speaker: 'bobo',
          subtitle: 'Tumhare sir par toh sirf ek hara patta hai, aur woh mast hai!',
          voiceText: 'तुम्हारे सिर पर तो सिर्फ़ एक हरा पत्ता है, और वो मस्त है!',
          mood: 'happy',
          delayMs: 3100,
        },
      ],
    },
  ],
};

class BanterManagerImpl {
  private lastIdByCategory = new Map<string, string>();

  private pickNonRepeating(key: string, list: BanterPair[]): BanterPair {
    if (list.length <= 1) return list[0];
    const lastId = this.lastIdByCategory.get(key);
    const candidates = list.filter((item) => item.id !== lastId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.lastIdByCategory.set(key, chosen.id);
    return chosen;
  }

  public pickIdleBanter(): BanterPair {
    return this.pickNonRepeating('idle', IDLE_BANTERS);
  }

  public pickContextBanter(category: BanterCategory): BanterPair {
    return this.pickNonRepeating(category, CONTEXT_BANTERS[category]);
  }
}

export const BanterManager = new BanterManagerImpl();
