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
  requiresBoboVisible?: boolean;
  lines: BanterLine[];
}

const IDLE_BANTERS: BanterPair[] = [
  {
    id: 'idle_playing',
    requiresBoboVisible: true,
    lines: [
      {
        speaker: 'subbi',
        subtitle: 'Abey! Kahaan gaye sab? Khelo na game! Oyii! Koi khel raha hai mujhe ya nahi?',
        voiceText: 'अरे! कहाँ गए सब? खेलो ना गेम! ओई! कोई खेल रहा है मुझे या नहीं?',
        mood: 'excited',
      },
      {
        speaker: 'bobo',
        subtitle: 'Shayad player chai peene chala gaya hai! Thoda sabr karo Subhan.',
        voiceText: 'शायद प्लेयर चाय पीने चला गया है! थोड़ा सब्र करो सुभान।',
        mood: 'happy',
      },
      {
        speaker: 'subbi',
        subtitle: 'Chai ke saath biscuit mujhe bhi chahiye yaar!',
        voiceText: 'चाय के साथ बिस्कुट मुझे भी चाहिए यार!',
      },
    ],
  },
  {
    id: 'idle_legs',
    requiresBoboVisible: true,
    lines: [
      {
        speaker: 'subbi',
        subtitle: 'Khare khare pairon mein dard ho gaya yaar!',
        voiceText: 'खड़े-खड़े पैरों में दर्द हो गया यार!',
      },
      {
        speaker: 'bobo',
        subtitle: 'Arre Subhan, thoda hilo warna zameen mein jad lag jayegi!',
        voiceText: 'अरे सुभान, थोड़ा हिलो वरना ज़मीन में जड़ लग जाएगी!',
        mood: 'talk',
      },
    ],
  },
  {
    id: 'idle_bored',
    requiresBoboVisible: true,
    lines: [
      {
        speaker: 'subbi',
        subtitle: 'Bobo! Kuch toh bolo, bore ho raha hoon!',
        voiceText: 'बोबो! कुछ तो बोलो, बोर हो रहा हूँ!',
      },
      {
        speaker: 'bobo',
        subtitle: 'Toh aage chalo na! Main yahan picnic manane nahi aayi!',
        voiceText: 'तो आगे चलो ना! मैं यहाँ पिकनिक मनाने नहीं आई!',
        mood: 'talk',
      },
      {
        speaker: 'subbi',
        subtitle: 'Achha baba, chalo!',
        voiceText: 'अच्छा बाबा, चलो!',
      },
    ],
  },
  {
    id: 'idle_statue',
    requiresBoboVisible: true,
    lines: [
      {
        speaker: 'subbi',
        subtitle: 'Hello! Main hero hoon, park ka statue nahi!',
        voiceText: 'हैलो! मैं हीरो हूँ, पार्क का स्टैचू नहीं!',
      },
      {
        speaker: 'bobo',
        subtitle: 'Haha! Park ke statue bhi tumse zyada tezi se hilte hain!',
        voiceText: 'हाहा! पार्क के स्टैचू भी तुमसे ज़्यादा तेज़ी से हिलते हैं!',
        mood: 'happy',
      },
    ],
  },
  {
    id: 'idle_hungry',
    requiresBoboVisible: true,
    lines: [
      {
        speaker: 'subbi',
        subtitle: 'Bobo, kuch khanay ko hai? Mujhe garam samosa yaad aa raha hai!',
        voiceText: 'बोबो, कुछ खाने को है? मुझे गरम समोसा याद आ रहा है!',
      },
      {
        speaker: 'bobo',
        subtitle: 'Yahan sirf sunehre sikke hain bhai, kha mat lena daant toot jayenge!',
        voiceText: 'यहाँ सिर्फ़ सुनहरे सिक्के हैं भाई, खा मत लेना दाँत टूट जाएँगे!',
        mood: 'worried',
      },
    ],
  },
];

export type BanterCategory =
  | 'enemy_near'
  | 'combat_win'
  | 'treasure'
  | 'big_jump'
  | 'hero_joke'
  | 'forest_quiet'
  | 'player_hurt'
  | 'player_death';

const CONTEXT_BANTERS: Record<BanterCategory, BanterPair[]> = {
  forest_quiet: [
    {
      id: 'ctx_fq_mouse',
      requiresBoboVisible: true,
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Bobo! Yeh jungle kuch zyada hi khamosh nahi hai?',
          voiceText: 'बोबो! यह जंगल कुछ ज़्यादा ही ख़ामोश नहीं है?',
          mood: 'worried',
        },
        {
          speaker: 'bobo',
          subtitle: 'Haan Subhan, mujhe bhi kuch ajeeb lag raha hai. Sambhal kar chalna!',
          voiceText: 'हाँ सुभान, मुझे भी कुछ अजीब लग रहा है। संभलकर चलना!',
          mood: 'worried',
        },
        {
          speaker: 'subbi',
          subtitle: 'Tum bas mere paas rehna. Main kisi se nahi darta!',
          voiceText: 'तुम बस मेरे पास रहना। मैं किसी से नहीं डरता!',
          mood: 'talk',
        },
        {
          speaker: 'bobo',
          subtitle: 'Achha? Kal toh ek chhote se chuhe se darr gaye thay!',
          voiceText: 'अच्छा? कल तो एक छोटे से चूहे से डर गए थे!',
          mood: 'happy',
        },
        {
          speaker: 'subbi',
          subtitle: 'Abey woh chuha nahi tha! Woh toh bohat khatarnak lag raha tha!',
          voiceText: 'अरे वो चूहा नहीं था! वो तो बहुत ख़तरनाक लग रहा था!',
          mood: 'excited',
        },
      ],
    },
  ],
  enemy_near: [
    {
      id: 'ctx_en_1',
      requiresBoboVisible: true,
      lines: [
        {
          speaker: 'bobo',
          subtitle: 'Subhan, aage dushman aa raha hai! Hoshiyar rehna!',
          voiceText: 'सुभान, आगे दुश्मन आ रहा है! होशियार रहना!',
          mood: 'worried',
        },
        {
          speaker: 'subbi',
          subtitle: 'Fikr mat karo Bobo, mera lakdi ka bat tayyar hai!',
          voiceText: 'फ़िक्र मत करो बोबो, मेरा लकड़ी का बैट तैयार है!',
        },
      ],
    },
    {
      id: 'ctx_en_2',
      requiresBoboVisible: true,
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Yaar, ye dushman mera peecha kyun nahi chhorta?',
          voiceText: 'यार, ये दुश्मन मेरा पीछा क्यों नहीं छोड़ता?',
        },
        {
          speaker: 'bobo',
          subtitle: 'Shayad tumhari bat se milna chahta hai! Ek zor ka swing maaro!',
          voiceText: 'शायद तुम्हारे बैट से मिलना चाहता है! एक ज़ोर का स्विंग मारो!',
          mood: 'happy',
        },
      ],
    },
  ],
  combat_win: [
    {
      id: 'ctx_cw_1',
      requiresBoboVisible: true,
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Balle balle! Bat ka kamaal dekha?',
          voiceText: 'बल्ले बल्ले! बैट का कमाल देखा?',
          mood: 'excited',
        },
        {
          speaker: 'bobo',
          subtitle: 'Wah Subhan! Seedha hawa mein uda diya!',
          voiceText: 'वाह सुभान! सीधा हवा में उड़ा दिया!',
          mood: 'excited',
        },
      ],
    },
    {
      id: 'ctx_cw_2',
      requiresBoboVisible: true,
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Main hero hoon bhai! Agla kaun aa raha hai?',
          voiceText: 'मैं हीरो हूँ भाई! अगला कौन आ रहा है?',
          mood: 'happy',
        },
        {
          speaker: 'bobo',
          subtitle: 'Shabash hero! Bas zyada hawa mein mat udna!',
          voiceText: 'शाबाश हीरो! बस ज़्यादा हवा में मत उड़ना!',
          mood: 'happy',
        },
      ],
    },
  ],
  treasure: [
    {
      id: 'ctx_tr_1',
      requiresBoboVisible: true,
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Wah! Chhupa hua khazana mil gaya!',
          voiceText: 'वाह! छुपा हुआ ख़ज़ाना मिल गया!',
        },
        {
          speaker: 'bobo',
          subtitle: 'Arey waah Subhan, tum toh asli jaasoos nikle!',
          voiceText: 'अरे वाह सुभान, तुम तो असली जासूस निकले!',
          mood: 'happy',
        },
      ],
    },
  ],
  big_jump: [
    {
      id: 'ctx_bj_1',
      requiresBoboVisible: true,
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Uff! Itni unchi chhalang, baadal bhi dekh ke hairaan ho gaye!',
          voiceText: 'उफ़! इतनी ऊँची छलांग, बादल भी देखकर हैरान हो गए!',
        },
        {
          speaker: 'bobo',
          subtitle: 'Shabash! Bilkul udte hue hero lag rahe ho!',
          voiceText: 'शाबाश! बिल्कुल उड़ते हुए हीरो लग रहे हो!',
          mood: 'happy',
        },
      ],
    },
  ],
  hero_joke: [
    {
      id: 'ctx_hj_1',
      requiresBoboVisible: true,
      lines: [
        {
          speaker: 'subbi',
          subtitle: 'Bobo, sach batao, kya mere baal sahi lag rahe hain?',
          voiceText: 'बोबो, सच बताओ, क्या मेरे बाल सही लग रहे हैं?',
        },
        {
          speaker: 'bobo',
          subtitle: 'Tumhare sir par toh sirf ek hara patta hai, aur woh mast lag raha hai!',
          voiceText: 'तुम्हारे सिर पर तो सिर्फ़ एक हरा पत्ता है, और वो मस्त लग रहा है!',
          mood: 'happy',
        },
      ],
    },
  ],
  player_hurt: [
    {
      id: 'ctx_ph_1',
      requiresBoboVisible: true,
      lines: [
        {
          speaker: 'bobo',
          subtitle: 'Subhan! Dhyan se! Lag toh nahi gayi na?',
          voiceText: 'सुभान! ध्यान से! चोट तो नहीं लगी ना?',
          mood: 'worried',
        },
      ],
    },
  ],
  player_death: [
    {
      id: 'ctx_pd_1',
      requiresBoboVisible: true,
      lines: [
        {
          speaker: 'bobo',
          subtitle: 'Subhan! Tum theek ho na? Please sambhal kar chalna, mujhe bohot fikr ho rahi hai!',
          voiceText: 'सुभान! तुम ठीक हो ना? प्लीज़ संभलकर चलना, मुझे बहुत फ़िक्र हो रही है!',
          mood: 'worried',
        },
      ],
    },
    {
      id: 'ctx_pd_2',
      requiresBoboVisible: true,
      lines: [
        {
          speaker: 'bobo',
          subtitle: 'Arre Subhan! Main hoon na tumhare saath, himmat mat haaro!',
          voiceText: 'अरे सुभान! मैं हूँ ना तुम्हारे साथ, हिम्मत मत हारो!',
          mood: 'worried',
        },
      ],
    },
  ],
};

class BanterManagerImpl {
  private lastIdByCategory = new Map<string, string>();

  private pickNonRepeating(key: string, list: BanterPair[], boboVisible: boolean): BanterPair | null {
    const allowed = boboVisible ? list : list.filter((p) => !p.requiresBoboVisible);
    if (allowed.length === 0) return null;
    if (allowed.length === 1) return allowed[0];
    const lastId = this.lastIdByCategory.get(key);
    const candidates = allowed.filter((item) => item.id !== lastId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.lastIdByCategory.set(key, chosen.id);
    return chosen;
  }

  public pickIdleBanter(boboVisible = true): BanterPair | null {
    return this.pickNonRepeating('idle', IDLE_BANTERS, boboVisible);
  }

  public pickContextBanter(category: BanterCategory, boboVisible = true): BanterPair | null {
    return this.pickNonRepeating(category, CONTEXT_BANTERS[category], boboVisible);
  }
}

export const BanterManager = new BanterManagerImpl();
