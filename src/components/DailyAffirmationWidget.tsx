import { useMemo, useState } from 'react';
import { Check, Copy, NotebookPen, RefreshCw, Sparkles } from 'lucide-react';
import type { AgeBracketId, MoodLog, StageProfile, TimeOfDay } from '../types/triage';
import { copyTextSafely } from '../utils/platform';

interface DailyAffirmationWidgetProps {
  currentStage: StageProfile;
  moodLogs: MoodLog[];
  timeOfDay: TimeOfDay;
  onOpenJournal: () => void;
}

type EmotionalTrendBucket = 'gentle-support' | 'steady-waves' | 'building-calm';

interface TrendSummary {
  bucket: EmotionalTrendBucket;
  label: string;
  insight: string;
}

interface AffirmationItem {
  text: string;
  microIntention: string;
}

const STAGE_AFFIRMATIONS: Record<
  AgeBracketId,
  Record<EmotionalTrendBucket, AffirmationItem[]>
> = {
  'early-teen': {
    'gentle-support': [
      {
        text: 'Big feelings do not mean something is wrong with me; my brain and body are growing fast, and this wave will soften.',
        microIntention: 'Take one quiet break away from group chats or feeds for ten minutes.',
      },
      {
        text: 'I do not have to figure out who I am today—getting through this afternoon with kindness toward myself is enough.',
        microIntention: 'Name one person or comforting activity that makes today feel lighter.',
      },
      {
        text: 'What feels huge right now will not feel this loud forever, and I am allowed to ask for help without having all the right words.',
        microIntention: 'Drink a glass of water and let your shoulders drop.',
      },
    ],
    'steady-waves': [
      {
        text: 'My mood can shift quickly while I am growing, and I can ride those ups and downs without judging myself.',
        microIntention: 'Notice one thing that gave you energy today, even if it was small.',
      },
      {
        text: 'I am allowed to be a work in progress—changing my mind and learning how I feel are healthy parts of growing up.',
        microIntention: 'Step outside or look out a window for two calm minutes.',
      },
    ],
    'building-calm': [
      {
        text: 'I am learning what helps me feel grounded, and every small pause I take builds real strength.',
        microIntention: 'Carry this steady feeling into one creative or fun break today.',
      },
      {
        text: 'My voice, my pace, and my rest matter just as much as anyone else’s expectations.',
        microIntention: 'Celebrate one small win from the last couple of days.',
      },
    ],
  },
  'late-teen-young-adult': {
    'gentle-support': [
      {
        text: 'Feeling behind does not mean I am failing; I am navigating a huge transition on my own timeline, not a highlight reel.',
        microIntention: 'Pick just one manageable next step and set the rest down for now.',
      },
      {
        text: 'My worth is not measured by a grade, a message reply, or how effortlessly everyone else seems to cope.',
        microIntention: 'Mute non-essential notifications for the next hour.',
      },
      {
        text: 'Rest is not falling behind—it is how my nervous system recovers so I can think clearly again.',
        microIntention: 'Give yourself permission to finish one small task and pause.',
      },
    ],
    'steady-waves': [
      {
        text: 'Uncertainty naturally brings emotional ups and downs; I can hold curiosity without demanding certainty right now.',
        microIntention: 'Write down one worry you can leave for tomorrow instead of solving tonight.',
      },
      {
        text: 'I do not need a five-year plan to take care of how I feel today.',
        microIntention: 'Check in with your body: hunger, hydration, and light movement.',
      },
    ],
    'building-calm': [
      {
        text: 'I am building steadiness one honest check-in at a time, and I trust myself to handle what comes next.',
        microIntention: 'Protect one pocket of unscheduled quiet time today.',
      },
      {
        text: 'Small, consistent care beats perfection—my energy is moving in a healthy direction.',
        microIntention: 'Notice one habit that has been helping your mood lately.',
      },
    ],
  },
  'young-mid-adult': {
    'gentle-support': [
      {
        text: 'Carrying a heavy invisible load takes real energy; slowing down right now is smart maintenance, not weakness.',
        microIntention: 'Cross one non-urgent task off today’s list without guilt.',
      },
      {
        text: 'My hormones, sleep, and daily pressure all speak through my mood—listening gently helps more than pushing harder.',
        microIntention: 'Step away from your screen for five unhurried minutes.',
      },
      {
        text: 'I do not have to be endlessly resilient for everyone else while my own tank is running low.',
        microIntention: 'Say no to one extra obligation or delay a non-urgent reply.',
      },
    ],
    'steady-waves': [
      {
        text: 'Fluctuating energy across the week is human biology, not a personal flaw; I can match my pace to today’s capacity.',
        microIntention: 'Align your hardest task with your calmest pocket of energy.',
      },
      {
        text: 'Not every passing anxious thought deserves a meeting—I can notice it and gently return to what is right in front of me.',
        microIntention: 'Take three slow, longer exhales before switching tasks.',
      },
    ],
    'building-calm': [
      {
        text: 'The boundaries and small pauses I practice are paying off—I am allowed to enjoy this steadier ground.',
        microIntention: 'Keep one simple routine that has been anchoring your day.',
      },
      {
        text: 'Clarity grows when I give myself breathing room; I am doing better than my inner critic gives me credit for.',
        microIntention: 'Acknowledge one quiet boundary you honored this week.',
      },
    ],
  },
  'midlife-transition': {
    'gentle-support': [
      {
        text: 'My body and hormones are shifting through a real transition—what I feel is valid, and I deserve patience and support.',
        microIntention: 'Choose comfort and nervous-system ease over forcing high output today.',
      },
      {
        text: 'Caring for everyone else while navigating my own changes is a lot; my needs belong on the calendar too.',
        microIntention: 'Claim fifteen quiet, uninterrupted minutes just for yourself.',
      },
      {
        text: 'Restless sleep or sudden overwhelm does not erase my strength; it is simply a signal to soften the pace.',
        microIntention: 'Keep tonight’s wind-down cool, dim, and screen-light.',
      },
    ],
    'steady-waves': [
      {
        text: 'Midlife brings new rhythms—honoring today’s energy instead of fighting it creates more calm than perfection ever did.',
        microIntention: 'Notice how your mood shifts across morning, afternoon, and evening without judgment.',
      },
      {
        text: 'I have weathered hard seasons before, and I can meet today’s changing tides with steadiness and humor.',
        microIntention: 'Take a short daylight walk or stretch to reset physical tension.',
      },
    ],
    'building-calm': [
      {
        text: 'I am growing into a wiser, clearer chapter where my peace and well-being come first.',
        microIntention: 'Savor one ordinary moment today without multitasking.',
      },
      {
        text: 'Steadier days remind me that balance is possible, even in a season of change.',
        microIntention: 'Note what helped your sleep or mood feel smoother this week.',
      },
    ],
  },
  'postpartum-perinatal': {
    'gentle-support': [
      {
        text: 'My body is doing extraordinary hormonal and physical work—feeling tender or overwhelmed is not failure, it is a call for care.',
        microIntention: 'Accept or ask for one concrete bit of help today, even something small.',
      },
      {
        text: 'Broken sleep magnifies every worry; I do not need to trust heavy thoughts formed on an exhausted brain.',
        microIntention: 'Rest your eyes for ten minutes instead of catching up on chores.',
      },
      {
        text: 'Good care for my family includes gentle, honest care for me—I am allowed to need support right now.',
        microIntention: 'Drink water, eat something nourishing, and text one trusted person.',
      },
    ],
    'steady-waves': [
      {
        text: 'Holding joy and exhaustion at the exact same time is completely normal in this season.',
        microIntention: 'Release one perfectionistic expectation for the rest of today.',
      },
      {
        text: 'Every hour does not need to feel effortless; small moments of warmth and breath are enough.',
        microIntention: 'Step near a sunny window or fresh air for two quiet minutes.',
      },
    ],
    'building-calm': [
      {
        text: 'I am finding my footing one day at a time, and my quiet steadiness is more than enough.',
        microIntention: 'Take a moment to appreciate how much you have already carried.',
      },
      {
        text: 'Even small pockets of calm help rebuild my reserves—I deserve rest without earning it.',
        microIntention: 'Keep today’s pace gentle and unhurried.',
      },
    ],
  },
  'older-adult': {
    'gentle-support': [
      {
        text: 'Quiet heaviness or change in routine deserves gentle company—I do not have to carry today alone.',
        microIntention: 'Reach out with a brief call or message to a friend, neighbor, or family member.',
      },
      {
        text: 'My life holds deep meaning and resilience, even on days when energy or sleep feels lighter than usual.',
        microIntention: 'Enjoy one comforting sensory ritual—warm tea, music, or daylight.',
      },
      {
        text: 'Taking life at a humane, unhurried pace is wisdom, not giving up.',
        microIntention: 'Choose one gentle diversion that engages your hands or curiosity.',
      },
    ],
    'steady-waves': [
      {
        text: 'Good days and quieter days both belong to a full life; I can meet today with grace and curiosity.',
        microIntention: 'Spend ten minutes with a favorite book, garden view, or piece of music.',
      },
      {
        text: 'My perspective and calm presence still matter deeply—starting with how kindly I treat myself today.',
        microIntention: 'Notice one small detail around you that brings quiet gratitude.',
      },
    ],
    'building-calm': [
      {
        text: 'I am grounded by the wisdom of the years behind me and open to quiet joy in the day ahead.',
        microIntention: 'Share a warm word or small moment of connection today.',
      },
      {
        text: 'Steady rhythms, gentle movement, and curiosity keep my mind bright and settled.',
        microIntention: 'Take a slow, mindful stroll or sit in natural light.',
      },
    ],
  },
};

function analyzeEmotionalTrend(moodLogs: MoodLog[]): TrendSummary {
  if (moodLogs.length === 0) {
    return {
      bucket: 'building-calm',
      label: 'Fresh start',
      insight: 'Tuned to your current developmental stage—log moods to personalize further.',
    };
  }

  const sorted = [...moodLogs].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  );
  const recent = sorted.slice(-7);
  const avg =
    recent.reduce((sum, entry) => sum + entry.moodScore, 0) / recent.length;

  const scores = recent.map((m) => m.moodScore);
  const spread = Math.max(...scores) - Math.min(...scores);

  let delta = 0;
  if (recent.length >= 4) {
    const mid = Math.floor(recent.length / 2);
    const firstHalf = recent.slice(0, mid);
    const secondHalf = recent.slice(mid);
    const firstAvg =
      firstHalf.reduce((s, m) => s + m.moodScore, 0) / firstHalf.length;
    const secondAvg =
      secondHalf.reduce((s, m) => s + m.moodScore, 0) / secondHalf.length;
    delta = secondAvg - firstAvg;
  }

  if (avg <= 2.5 || delta <= -0.6) {
    return {
      bucket: 'gentle-support',
      label: delta <= -0.6 ? 'Recent dip' : 'Rebuilding strength',
      insight:
        'Even heavy stretches shift when you care for your body naturally—start with breath, fresh air, hydration, or one comforting step.',
    };
  }

  if (spread >= 2 && avg < 3.8) {
    return {
      bucket: 'steady-waves',
      label: 'Finding rhythm',
      insight:
        'Ups and downs are signals you can work with—natural anchors like sunlight, walking, and steady rest help level the wave.',
    };
  }

  if (delta >= 0.45 || avg >= 3.7) {
    return {
      bucket: 'building-calm',
      label: delta >= 0.45 ? 'Growing stronger' : 'Steady momentum',
      insight:
        'Your recent trend is lifting—keep fueling this progress with the natural habits that help you feel clear and energized.',
    };
  }

  return {
    bucket: 'steady-waves',
    label: 'Steady progress',
    insight:
      'Your baseline is holding steady—pair it with one small natural habit today to build even deeper energy and calm.',
  };
}

function getDaySeed(): number {
  const now = new Date();
  return (
    now.getFullYear() * 1000 +
    (now.getMonth() + 1) * 37 +
    now.getDate()
  );
}

export function DailyAffirmationWidget({
  currentStage,
  moodLogs,
  timeOfDay,
  onOpenJournal,
}: DailyAffirmationWidgetProps) {
  const [offset, setOffset] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);

  const trend = useMemo(() => analyzeEmotionalTrend(moodLogs), [moodLogs]);

  const pool = STAGE_AFFIRMATIONS[currentStage.id][trend.bucket];
  const daySeed = useMemo(() => getDaySeed(), []);
  const activeItem = pool[(daySeed + offset) % pool.length];

  const timeGreeting =
    timeOfDay === 'morning'
      ? 'Morning Grounding'
      : timeOfDay === 'afternoon'
      ? 'Afternoon Anchor'
      : 'Evening Softening';

  const handleCopy = async () => {
    const ok = await copyTextSafely(activeItem.text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      aria-label="Daily personalized affirmation"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-teal-700" />
            <span className="text-teal-800">{timeGreeting}</span>
            <span aria-hidden="true">·</span>
            <span>{currentStage.label}</span>
            <span aria-hidden="true">·</span>
            <span>Trend: {trend.label}</span>
          </div>

          <blockquote className="mt-2.5 font-display text-lg sm:text-xl font-medium tracking-tight text-slate-900 leading-snug">
            “{activeItem.text}”
          </blockquote>

          <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
            <span className="font-semibold text-slate-800">Natural step today: </span>
            {activeItem.microIntention}{' '}
            <span className="text-slate-400" aria-hidden="true">·</span>{' '}
            <span className="text-slate-500">{trend.insight}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOffset((prev) => prev + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5 text-teal-700" />
            <span>Another</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-700" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-slate-500" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenJournal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 border border-teal-200 px-3 py-2 text-xs font-medium text-teal-900 transition-colors hover:bg-teal-100/70 whitespace-nowrap"
          >
            <NotebookPen className="h-3.5 w-3.5 text-teal-700" />
            <span>Reflect</span>
          </button>
        </div>
      </div>
    </section>
  );
}
