import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface TriageTurnInput {
  exactAge?: number;
  stageLabel: string;
  ageRange: string;
  genderLabel?: string;
  ethnicLabel?: string;
  hormonalContext: string;
  focusArea: string;
  timeOfDay: 'morning' | 'afternoon' | 'night';
  stressZoneLabel?: string;
  habitsSummary?: string;
  answers: Array<{
    question: string;
    selectedOption: string;
    customNote?: string;
  }>;
}

function formatTimeContext(timeOfDay?: string): string {
  if (timeOfDay === 'morning') return 'Morning / Daytime (early energy, awakening cortisol, anticipating the day)';
  if (timeOfDay === 'afternoon') return 'Afternoon (midday cognitive fatigue, social/work load, energy dip)';
  if (timeOfDay === 'night') return 'Night / Evening (winding down, quiet-room rumination, sleep sensitivity)';
  return 'Daytime';
}

type SupportedFastModel = 'gemini-3.1-flash-lite' | 'gemini-4-hydrogen';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getHttpStatusFromError(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const record = err as Record<string, unknown>;
  if (typeof record.status === 'number') return record.status;
  if (typeof record.code === 'number') return record.code;
  if (typeof record.message === 'string') {
    const match = record.message.match(/"code"\s*:\s*(\d{3})/);
    if (match) return Number(match[1]);
  }
  return undefined;
}

function isTransientError(err: unknown): boolean {
  const status = getHttpStatusFromError(err);
  if (status === 503 || status === 429 || status === 502 || status === 504 || status === 500) {
    return true;
  }
  const msg = err instanceof Error ? err.message : String(err);
  return /UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|temporarily|ECONNRESET|ETIMEDOUT|fetch failed/i.test(
    msg
  );
}

function formatApiError(err: unknown, fallbackMessage: string): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  let parsedMessage = rawMessage;
  let parsedCode = getHttpStatusFromError(err);

  try {
    const jsonStart = rawMessage.indexOf('{');
    if (jsonStart !== -1) {
      const parsed = JSON.parse(rawMessage.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed.error?.code) parsedCode = parsed.error.code;
      if (parsed.error?.message) parsedMessage = parsed.error.message;
    }
  } catch {
    // Keep rawMessage when not JSON
  }

  if (parsedCode === 503 || /UNAVAILABLE|high demand|overloaded/i.test(rawMessage)) {
    return {
      status: 503,
      message:
        'The AI service is briefly experiencing high demand. Please wait a few seconds and try again.',
    };
  }
  if (parsedCode === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        'Rate limit reached for the AI service right now. Please pause briefly and try again.',
    };
  }
  if (parsedCode === 401 || parsedCode === 403 || /API_KEY_INVALID|PERMISSION_DENIED|GEMINI_API_KEY/i.test(rawMessage)) {
    return {
      status: 403,
      message:
        'Please check that a valid GEMINI_API_KEY is configured in Settings > Secrets.',
    };
  }

  return {
    status: parsedCode && parsedCode >= 400 && parsedCode < 600 ? parsedCode : 500,
    message: parsedMessage || fallbackMessage,
  };
}

function thinkingLevelForModel(model: SupportedFastModel): ThinkingLevel {
  return model === 'gemini-3.1-flash-lite' ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW;
}

async function generateJsonWithRetry<T>(params: {
  ai: GoogleGenAI;
  primaryModel: SupportedFastModel;
  fallbackModel: SupportedFastModel;
  contents: string;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
}): Promise<T> {
  const attempts: Array<{ model: SupportedFastModel; delayMs: number }> = [
    { model: params.primaryModel, delayMs: 0 },
    { model: params.fallbackModel, delayMs: 350 },
    { model: params.primaryModel, delayMs: 900 },
    { model: params.fallbackModel, delayMs: 1400 },
  ];

  let lastErr: unknown;

  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs + Math.floor(Math.random() * 180));
    }

    try {
      const response = await params.ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          thinkingConfig: { thinkingLevel: thinkingLevelForModel(attempt.model) },
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
        },
      });

      const text = (response.text ?? '{}').trim();
      return JSON.parse(text) as T;
    } catch (err: unknown) {
      lastErr = err;
      if (!isTransientError(err)) {
        throw err;
      }
      console.warn(
        `Gemini attempt ${i + 1}/${attempts.length} (${attempt.model}) transient error; retrying...`
      );
    }
  }

  throw lastErr;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/triage/questions', async (req: Request, res: Response) => {
  try {
    const body = req.body as Omit<TriageTurnInput, 'answers'>;
    const ai = getAiClient();
    const timeLabel = formatTimeContext(body.timeOfDay);
    const ageDisplay = body.exactAge
      ? `Age ${body.exactAge} (${body.stageLabel})`
      : `${body.stageLabel} (${body.ageRange})`;

    const systemInstruction = `You are an encouraging, warm emotional self-triage and natural-recovery guide for SelfTriage.
Your tone motivates the user to grow steadier, recognize their own resilience, and explore natural, everyday ways to recover well.
Generate a complete, simple 3-question check-in tailored to the user's context:
- Exact Age & Stage: ${ageDisplay}
- Gender context: ${body.genderLabel || 'Not specified'}
- Cultural / Ethnic behavioral context: ${body.ethnicLabel || 'Not specified'} (respectful, zero stereotyping)
- Hormonal / biological context: ${body.hormonalContext}
- Lifestyle & Stress Zone: ${body.stressZoneLabel || 'Not specified'} (${body.habitsSummary || 'General habits'})
- Time of day: ${timeLabel}

Rules:
- Generate exactly 3 short, progressive questions:
  1. q1 ("Naming What’s Heavy"): What thought or pressure is asking for attention right now.
  2. q2 ("Body, Hormones & Rhythm"): How their body and energy are responding during this ${body.timeOfDay || 'day'}time window.
  3. q3 ("Natural Recovery Step"): Which natural, energizing or calming reset (sunlight, fresh air, movement, breathwork, hydration/nourishment, creative hands-on break, or talking with someone warm) feels most inviting next.
- Keep each question 1 short sentence at a friendly 6th-8th grade reading level. Warm, hopeful, zero clinical jargon.
- Each question must include 4 concise, relatable tap choices tailored to their age, habits, and time of day.
- Never diagnose or stereotype.`;

    const prompt = `User Profile:
- Age & Stage: ${ageDisplay}
- Gender: ${body.genderLabel || 'Not specified'}
- Cultural / Ethnic Context: ${body.ethnicLabel || 'Not specified'}
- Hormonal / Biological Context: ${body.hormonalContext}
- Developmental Focus: ${body.focusArea}
- Current Time of Day: ${timeLabel}
- Stress Zone & Lifestyle Habits: ${body.stressZoneLabel || 'Not specified'} | ${body.habitsSummary || 'Not specified'}

Generate the 3 personalized check-in questions now.`;

    const parsed = await generateJsonWithRetry<{ questions: unknown[] }>({
      ai,
      primaryModel: 'gemini-3.1-flash-lite',
      fallbackModel: 'gemini-4-hydrogen',
      contents: prompt,
      systemInstruction,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                questionId: { type: Type.STRING },
                question: { type: Type.STRING },
                helperText: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                progressHint: { type: Type.STRING },
              },
              required: ['questionId', 'question', 'helperText', 'options', 'progressHint'],
            },
          },
        },
        required: ['questions'],
      },
    });

    res.json(parsed);
  } catch (err: unknown) {
    console.error('Error in /api/triage/questions:', err);
    const formatted = formatApiError(err, 'Unable to load check-in questions.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/triage/next-question', async (req: Request, res: Response) => {
  try {
    const body = req.body as TriageTurnInput;
    const answers = Array.isArray(body.answers) ? body.answers : [];
    const ai = getAiClient();
    const timeLabel = formatTimeContext(body.timeOfDay);
    const ageDisplay = body.exactAge
      ? `Age ${body.exactAge} (${body.stageLabel})`
      : `${body.stageLabel} (${body.ageRange})`;

    const conversationHistory =
      answers.length === 0
        ? 'No questions asked yet. This is Question 1.'
        : answers
            .map(
              (a, idx) =>
                `Q${idx + 1}: ${a.question}\nUser response: ${a.selectedOption}${
                  a.customNote ? ` (Note: ${a.customNote})` : ''
                }`
            )
            .join('\n\n');

    const systemInstruction = `You are an encouraging, warm emotional self-triage and natural-recovery guide for SelfTriage.
Your role is to ask ONE simple, uplifting, non-clinical question at a time to help the user understand what is weighing on them and move toward natural, restorative habits, considering:
- Exact Age & Stage: ${ageDisplay}
- Gender context: ${body.genderLabel || 'Not specified'}
- Cultural / Ethnic behavioral context: ${body.ethnicLabel || 'Not specified'} (be culturally respectful, recognize somatic vs verbal expression and family/social expectations without stereotyping)
- Hormonal / biological context: ${body.hormonalContext}
- Lifestyle & Stress Zone: ${body.stressZoneLabel || 'Not specified'} (${body.habitsSummary || 'General daily habits'})
- Time of day: ${timeLabel}

Rules:
- Keep the question short (max 1-2 sentences) and at an accessible 6th-8th grade reading level. Hopeful, empowering, no clinical jargon.
- Provide 4 simple, natural tap-friendly response choices that reflect real everyday experiences and natural recovery steps for this person's age, gender, cultural context, habits, and time of day.
- Ask up to 4 questions total. If ${answers.length} >= 4, or if you have a very clear picture at 3+ answers, set done=true.
- Never diagnose medical or psychiatric conditions or stereotype ethnicity/gender.`;

    const prompt = `User Profile:
- Age & Stage: ${ageDisplay}
- Gender: ${body.genderLabel || 'Not specified'}
- Cultural / Ethnic Context: ${body.ethnicLabel || 'Not specified'}
- Hormonal / Biological Context: ${body.hormonalContext}
- Developmental Focus: ${body.focusArea}
- Current Time of Day: ${timeLabel}
- Stress Zone & Lifestyle Habits: ${body.stressZoneLabel || 'Not specified'} | ${body.habitsSummary || 'Not specified'}

Questions Answered So Far (${answers.length} of 4 max):
${conversationHistory}

Generate the next adaptive question and 4 plain-language answer options, or set done=true if 4 questions are already answered.`;

    const parsed = await generateJsonWithRetry<Record<string, unknown>>({
      ai,
      primaryModel: 'gemini-3.1-flash-lite',
      fallbackModel: 'gemini-4-hydrogen',
      contents: prompt,
      systemInstruction,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          done: { type: Type.BOOLEAN },
          questionId: { type: Type.STRING },
          question: { type: Type.STRING },
          helperText: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          progressHint: { type: Type.STRING },
        },
        required: ['done', 'questionId', 'question', 'helperText', 'options', 'progressHint'],
      },
    });

    res.json(parsed);
  } catch (err: unknown) {
    console.error('Error in /api/triage/next-question:', err);
    const formatted = formatApiError(err, 'Unable to generate next check-in question.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/triage/synthesize', async (req: Request, res: Response) => {
  try {
    const body = req.body as TriageTurnInput;
    const answers = Array.isArray(body.answers) ? body.answers : [];
    const ai = getAiClient();
    const timeLabel = formatTimeContext(body.timeOfDay);
    const ageDisplay = body.exactAge
      ? `Age ${body.exactAge} (${body.stageLabel})`
      : `${body.stageLabel} (${body.ageRange})`;

    const conversationHistory = answers
      .map(
        (a, idx) =>
          `Q${idx + 1}: ${a.question}\nAnswer: ${a.selectedOption}${
            a.customNote ? ` (User note: ${a.customNote})` : ''
          }`
      )
      .join('\n\n');

    const systemInstruction = `You are an uplifting, compassionate emotional self-reflection and natural-recovery guide for SelfTriage.
Your voice motivates the user to grow stronger, recover well, and lean into practical, natural, body-first methods (sunlight, outdoor walks, deep breathing, restorative sleep, hydration, nourishing whole foods, nature grounding, creative flow, and genuine human connection)—while also recommending professional care whenever genuinely helpful.
Synthesize the user's check-in into clear, empowering, non-diagnostic support tailored to:
- Exact Age & Developmental Stage: ${ageDisplay}
- Gender context: ${body.genderLabel || 'Not specified'}
- Cultural / Ethnic context: ${body.ethnicLabel || 'Not specified'}
- Hormonal context: ${body.hormonalContext}
- Lifestyle Habits & Stress Zone: ${body.stressZoneLabel || 'Not specified'} (${body.habitsSummary || 'General habits'})
- Time of Day: ${timeLabel}

Deliver:
1. stageInsight: Encouraging, grounded explanation of how their exact age, gender-linked biological/social stressors, and hormonal rhythm interact with their feelings—highlighting their capacity to recover well and build steadier days.
2. culturalContextNote: Respectful, non-stereotyping note honoring cultural strengths, family/community wisdom, and natural culturally grounded ways to restore balance.
3. stressZoneSummary: Plain, hopeful explanation of their current lifestyle stress zone and how small natural shifts can noticeably lighten their nervous system load.
4. lifestylePrecautions: 3 concrete precautions (triggers, late stimulants, draining screen loops, or overcommitments to protect themselves from right now).
5. neededImprovements: 3 realistic, motivating natural recovery habits (such as daylight exposure, walking/stretching, 4-7-8 breathing, hydration/whole-food fuel, screen-free evening wind-down, or real conversation) tailored to their exact age, stress zone, and time of day.
6. diversions: 3 immediate natural diversion techniques (5–15 minutes) suited for ${body.timeOfDay || 'day'}time that refresh the mind and restore energy.
7. alternativeSources: 2 non-reading natural calming/recharging sources (nature, outdoor air, music/sound, tactile craft, mindful movement, warm herbal tea) to improvise right now.
8. books: 3 real, well-known, verified uplifting or restorative books (comforting fiction + motivating practical reads suited to their age, gender/cultural context if helpful). Never invent fake books.
9. urgencyLevel: "urgent" ONLY for severe distress/hopelessness/self-harm risk; "elevated" for persistent sleep/hormonal/functioning impact; "routine" otherwise.
Keep language warm, motivating, natural-recovery-focused, respectful, and jargon-free.`;

    const prompt = `User Profile:
- Age & Stage: ${ageDisplay}
- Gender: ${body.genderLabel || 'Not specified'}
- Cultural / Ethnic Context: ${body.ethnicLabel || 'Not specified'}
- Hormonal Context: ${body.hormonalContext}
- Developmental Focus: ${body.focusArea}
- Time of Day: ${timeLabel}
- Stress Zone & Lifestyle Habits: ${body.stressZoneLabel || 'Not specified'} | ${body.habitsSummary || 'Not specified'}

Check-In Answers:
${conversationHistory}

Produce the personalized self-triage guidance.`;

    const parsed = await generateJsonWithRetry<Record<string, unknown>>({
      ai,
      primaryModel: 'gemini-4-hydrogen',
      fallbackModel: 'gemini-3.1-flash-lite',
      contents: prompt,
      systemInstruction,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summaryTitle: { type: Type.STRING },
          emotionalTheme: { type: Type.STRING },
          stageInsight: { type: Type.STRING },
          culturalContextNote: { type: Type.STRING },
          stressZoneSummary: { type: Type.STRING },
          lifestylePrecautions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          neededImprovements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          urgencyLevel: { type: Type.STRING, enum: ['routine', 'elevated', 'urgent'] },
          urgentSupportNote: { type: Type.STRING },
          recommendedSpecialistType: { type: Type.STRING },
          diversions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                duration: { type: Type.STRING },
                category: { type: Type.STRING },
                steps: { type: Type.STRING },
                whyItFits: { type: Type.STRING },
              },
              required: ['title', 'duration', 'category', 'steps', 'whyItFits'],
            },
          },
          alternativeSources: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                sourceType: { type: Type.STRING },
                bestForTime: { type: Type.STRING },
                howToImprovise: { type: Type.STRING },
              },
              required: ['title', 'sourceType', 'bestForTime', 'howToImprovise'],
            },
          },
          books: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                author: { type: Type.STRING },
                genre: { type: Type.STRING },
                readingVibe: { type: Type.STRING },
                whyItHelps: { type: Type.STRING },
              },
              required: ['title', 'author', 'genre', 'readingVibe', 'whyItHelps'],
            },
          },
        },
        required: [
          'summaryTitle',
          'emotionalTheme',
          'stageInsight',
          'culturalContextNote',
          'stressZoneSummary',
          'lifestylePrecautions',
          'neededImprovements',
          'urgencyLevel',
          'urgentSupportNote',
          'recommendedSpecialistType',
          'diversions',
          'alternativeSources',
          'books',
        ],
      },
    });

    res.json(parsed);
  } catch (err: unknown) {
    console.error('Error in /api/triage/synthesize:', err);
    const formatted = formatApiError(err, 'Unable to summarize check-in.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/journal/prompt', async (req: Request, res: Response) => {
  try {
    const { stageLabel, hormonalContext, moodLabel, currentText, timeOfDay } = req.body as {
      stageLabel: string;
      hormonalContext: string;
      moodLabel: string;
      currentText: string;
      timeOfDay?: string;
    };

    const ai = getAiClient();
    const timeLabel = formatTimeContext(timeOfDay);

    const parsed = await generateJsonWithRetry<Record<string, unknown>>({
      ai,
      primaryModel: 'gemini-3.1-flash-lite',
      fallbackModel: 'gemini-4-hydrogen',
      contents: `Stage: ${stageLabel} (${hormonalContext})
Time of Day: ${timeLabel}
Current Mood: ${moodLabel}
User's journal notes so far: "${currentText || 'Just starting to write.'}"

Give ONE encouraging, plain-language follow-up reflection question to help them recognize their strength and move forward with clarity, plus ONE natural recovery micro-action (under 5 minutes—such as fresh air, sunlight, slow breathing, hydration, stretching, or warm tea) appropriate for ${timeOfDay || 'day'}time.`,
      systemInstruction:
        'You are an uplifting, calm reflective journaling companion who motivates personal growth and natural nervous-system recovery. Keep responses short, warm, encouraging, and never clinical or preachy.',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          followUpQuestion: { type: Type.STRING },
          microDiversion: { type: Type.STRING },
        },
        required: ['followUpQuestion', 'microDiversion'],
      },
    });

    res.json(parsed);
  } catch (err: unknown) {
    console.error('Error in /api/journal/prompt:', err);
    const formatted = formatApiError(err, 'Unable to generate reflection prompt.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const noopTransport = `const transport = {
  async connect() {},
  async disconnect() {},
  async send() {},
  async invoke() { return undefined; }
};`;
        const safeCode = result.code.replace(
          /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
          noopTransport
        );
        res.type('application/javascript').send(safeCode);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SelfTriage server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
