import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const HOST = '0.0.0.0';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const MAX_CACHE_ENTRIES = 220;
const MAX_TEXT_LENGTH = 500;

type SpeakerKey = 'narrator' | 'subbi' | 'bobo' | 'shadow_king' | 'npc';

const ALLOWED_SPEAKERS = new Set<string>([
  'narrator',
  'subbi',
  'bobo',
  'shadow_king',
  'npc',
]);

// Dedicated v1beta audio client for Gemini 3.8 TTS (never created per-request).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const VOICE_MAP: Record<SpeakerKey, string> = {
  subbi: 'Puck',        // Youthful, lively, friendly young male hero
  bobo: 'Zephyr',       // Soft, sweet, bright, youthful magical fairy girl
  shadow_king: 'Charon',// Deep, resonant, intimidating dark villain
  narrator: 'Fenrir',   // Rich, atmospheric fantasy storyteller
  npc: 'Kore',          // Warm, distinct friendly villager
};

function buildActingStyle(speaker: SpeakerKey, mood: string): string {
  const m = mood.toLowerCase();

  if (speaker === 'bobo') {
    if (m === 'excited' || m === 'happy') {
      return 'Cute, sweet, youthful magical fairy girl speaking natural Hindi. Soft, joyful, sparkling smile in her voice, warm and affectionate, genuinely excited, never robotic.';
    }
    if (m === 'worried' || m === 'scared') {
      return 'Cute, sweet, youthful magical fairy girl speaking natural Hindi. Soft, caring, slightly trembling with genuine concern and urgency, tender and protective, never robotic.';
    }
    if (m === 'sad') {
      return 'Cute, sweet, youthful magical fairy girl speaking natural Hindi. Gentle, emotional, soft and heartfelt with subtle sorrow, never robotic.';
    }
    if (m === 'angry') {
      return 'Cute, sweet, youthful magical fairy girl speaking natural Hindi. Playfully feisty and determined, spirited yet adorable and warm, never harsh or robotic.';
    }
    if (m === 'surprised' || m === 'curious') {
      return 'Cute, sweet, youthful magical fairy girl speaking natural Hindi. Light, wondering, expressive upward inflection full of curiosity and charm, never robotic.';
    }
    return 'Cute, sweet, youthful magical fairy girl speaking natural Hindi. Soft, bright, friendly, affectionate and expressive companion tone with natural rhythm, never robotic.';
  }

  if (speaker === 'subbi') {
    if (m === 'excited' || m === 'happy') {
      return 'Young energetic Indian male adventure hero speaking natural conversational Hindi. Confident, cheerful, slightly mischievous, grinning with excitement and warmth, never robotic.';
    }
    if (m === 'angry' || m === 'determined') {
      return 'Young brave Indian male adventure hero speaking natural Hindi. Fierce, bold, heroic determination and intensity during a fight or big promise, natural human emotion, never robotic.';
    }
    if (m === 'scared' || m === 'worried') {
      return 'Young Indian male adventure hero speaking natural conversational Hindi. Startled, slightly nervous yet trying to sound brave, expressive natural pacing, never robotic.';
    }
    if (m === 'sad') {
      return 'Young Indian male adventure hero speaking natural Hindi. Sincere, emotional, quiet warmth and resolve, never robotic.';
    }
    return 'Young energetic Indian male adventure hero speaking natural conversational Hindi. Lively, witty, friendly, confident and expressive like a real young voice actor, never robotic.';
  }

  if (speaker === 'shadow_king') {
    if (m === 'angry' || m === 'hurt') {
      return 'Deep, powerful, menacing dark fantasy villain monarch speaking Hindi. Furious, booming authority, dark gravelly intensity and dramatic pauses, never robotic.';
    }
    return 'Deep, powerful, intimidating dark fantasy villain monarch speaking Hindi. Slow, mysterious, confident, sinister smirk with dramatic pauses and commanding presence, never robotic.';
  }

  if (speaker === 'npc') {
    return 'Warm, expressive Indian village character speaking natural conversational Hindi. Friendly, grounded, lively storytelling tone, never robotic.';
  }

  // Narrator
  if (m === 'suspense' || m === 'worried') {
    return 'Atmospheric Hindi fantasy storyteller. Measured, mysterious, hushed suspense with natural dramatic pauses, cinematic movie-trailer feel, never robotic.';
  }
  return 'Warm, cinematic Hindi fantasy storyteller. Rich, smooth, captivating natural voice with expressive pauses like a classic storybook narrator, never robotic.';
}

const ttsCache = new Map<string, { wav: Buffer; voice: string }>();

function getCached(key: string): { wav: Buffer; voice: string } | undefined {
  const hit = ttsCache.get(key);
  if (hit) {
    // Refresh LRU order
    ttsCache.delete(key);
    ttsCache.set(key, hit);
  }
  return hit;
}

function setCached(key: string, value: { wav: Buffer; voice: string }): void {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = ttsCache.keys().next().value;
    if (oldest !== undefined) {
      ttsCache.delete(oldest);
    }
  }
  ttsCache.set(key, value);
}

const app = express();
app.use(express.json({ limit: '64kb' }));

app.get('/api/tts/status', (_req: Request, res: Response) => {
  res.json({
    configured: Boolean(process.env.GEMINI_API_KEY),
    model: TTS_MODEL,
    voices: VOICE_MAP,
  });
});

app.post('/api/tts', async (req: Request, res: Response) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const body = req.body as { speaker?: unknown; text?: unknown; mood?: unknown };
  const rawSpeaker = typeof body?.speaker === 'string' ? body.speaker.trim() : 'narrator';
  const speaker: SpeakerKey = ALLOWED_SPEAKERS.has(rawSpeaker)
    ? (rawSpeaker as SpeakerKey)
    : 'narrator';
  const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
  const mood = typeof body?.mood === 'string' ? body.mood.trim().slice(0, 32) : 'talk';

  if (!rawText) {
    res.status(400).json({ error: 'Text is required.' });
    return;
  }
  if (rawText.length > MAX_TEXT_LENGTH) {
    res.status(400).json({ error: `Text exceeds maximum length of ${MAX_TEXT_LENGTH} characters.` });
    return;
  }

  const voice = VOICE_MAP[speaker];
  const style = buildActingStyle(speaker, mood);
  const cacheKey = `${speaker}|${mood}|${rawText}`;

  const cached = getCached(cacheKey);
  if (cached) {
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-TTS-Cache', 'HIT');
    res.setHeader('X-TTS-Voice', cached.voice);
    res.status(200).send(cached.wav);
    return;
  }

  try {
    const interaction = await audioAi.interactions.create({
      model: TTS_MODEL,
      input: [
        {
          type: 'text',
          text: rawText,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'hi-IN',
            voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'TTS model returned no audio data.' });
      return;
    }

    const wav = Buffer.from(audio.data, 'base64');
    setCached(cacheKey, { wav, voice });

    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-TTS-Cache', 'MISS');
    res.setHeader('X-TTS-Voice', voice);
    res.status(200).send(wav);
  } catch (err: unknown) {
    const statusCandidate =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: unknown }).status)
        : 502;
    const status = statusCandidate >= 400 && statusCandidate < 600 ? statusCandidate : 502;
    const message =
      err instanceof Error ? err.message : 'Unable to generate natural Hindi speech.';
    console.error('[TTS]', status, message);
    res.status(status).json({ error: message });
  }
});

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`SUBBI ADVENTURE server running at http://${HOST}:${PORT}`);
  });
}

void startServer();
