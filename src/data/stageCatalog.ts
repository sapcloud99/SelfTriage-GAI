import type {
  AgeBracketId,
  CuratedBook,
  CuratedDiversion,
  EthnicBackgroundId,
  EthnicContextGuide,
  GenderIdentity,
  GenderLensGuide,
  JournalEntry,
  LifestyleHabits,
  LocalMoodResource,
  MoodLog,
  MoodScore,
  RegionId,
  StageProfile,
  StressZoneLevel,
  SupportResource,
  TimeOfDay,
  TimeOfDayGuide,
} from '../types/triage';

export function mapAgeToStageId(age: number): AgeBracketId {
  if (age <= 14) return 'early-teen';
  if (age <= 22) return 'late-teen-young-adult';
  if (age <= 39) return 'young-mid-adult';
  if (age <= 55) return 'midlife-transition';
  return 'older-adult';
}

export const DEFAULT_LIFESTYLE_HABITS: LifestyleHabits = {
  sleepPattern: 'moderate',
  caffeineTiming: 'morning-moderate',
  movementLevel: 'light-walk',
  screenLoad: 'moderate',
  socialConnection: 'mixed',
};

export const GENDER_LENS_GUIDES: GenderLensGuide[] = [
  {
    id: 'woman',
    label: 'Woman / Female',
    hormonalAndSocialLens:
      'Estrogen, progesterone, and thyroid sensitivity across menstrual cycles, postpartum, or perimenopause can sharply alter emotional resilience—often compounded by invisible mental and caregiving loads.',
    commonPressures: [
      'Pre-cycle (luteal/PMDD) or perimenopausal mood dips dismissed as "just stress"',
      'Carrying unspoken emotional and household coordination duties',
      'Difficulty prioritizing uninterrupted rest without guilt',
    ],
  },
  {
    id: 'man',
    label: 'Man / Male',
    hormonalAndSocialLens:
      'Testosterone shifts, chronic cortisol, and sleep debt often show up first as irritability, restlessness, emotional numbness, or overworking rather than overt sadness.',
    commonPressures: [
      'Cultural expectation to stay stoic and solve problems alone',
      'Stress surfacing as frustration, tension, or withdrawal at home',
      'Gradual energy and sleep shifts in midlife (40+) going unaddressed',
    ],
  },
  {
    id: 'non-binary',
    label: 'Non-binary / Gender-diverse',
    hormonalAndSocialLens:
      'Navigating identity affirmation, healthcare friction, or hormone therapy transitions alongside everyday work and family stress can elevate baseline nervous system vigilance.',
    commonPressures: [
      'Hypervigilance in unfamiliar social or clinical spaces',
      'Emotional fatigue from repeatedly explaining identity or boundaries',
      'Seeking providers trained in affirming, whole-person care',
    ],
  },
  {
    id: 'unspecified',
    label: 'Prefer not to specify',
    hormonalAndSocialLens:
      'Focuses on universal sleep, stress-hormone (cortisol), and developmental life-stage patterns without gender-specific assumptions.',
    commonPressures: [
      'Balancing daily energy output with genuine nervous system recovery',
      'Spotting recurring triggers across morning, afternoon, and night',
    ],
  },
];

export const ETHNIC_CONTEXT_GUIDES: EthnicContextGuide[] = [
  {
    id: 'unspecified',
    label: 'Prefer not to specify / General',
    behavioralLens:
      'Focuses on universal emotional reflection, nervous system regulation, and personal habits.',
    commonExpressionPatterns: [
      'Notice both physical body tension and recurring thoughts',
      'Lean on trusted personal routines and accessible care',
    ],
    culturallyGroundedCare:
      'Choose diversions and professionals that feel safe, respectful, and aligned with your personal values.',
  },
  {
    id: 'asian',
    label: 'Asian / South Asian / East Asian',
    behavioralLens:
      'High family or academic/career expectations, filial duty, and collectivist harmony norms can make emotional struggle show up physically (fatigue, headaches, stomach tightness) before words.',
    commonExpressionPatterns: [
      'Internalizing pressure to avoid worrying parents or family',
      'Hesitation to seek therapy if mental health feels stigmatized at home',
      'Physical tension or perfectionism masking quiet exhaustion',
    ],
    culturallyGroundedCare:
      'Low-pressure somatic grounding, tea/rest rituals, and bicultural therapists who respect family nuance without forcing estrangement.',
  },
  {
    id: 'black',
    label: 'Black / African Diaspora',
    behavioralLens:
      'Chronic environmental vigilance, the pressure to appear endlessly resilient ("strong" expectation), and community caregiving load can keep cortisol elevated even when functioning well.',
    commonExpressionPatterns: [
      'Pushing through burnout out of responsibility to family or community',
      'Guardedness in clinical settings where pain or stress was previously minimized',
      'Deep resilience paired with hidden physical exhaustion',
    ],
    culturallyGroundedCare:
      'Intentional rest without earning it, trusted faith or community circles, and culturally affirming clinicians who understand systemic stressors.',
  },
  {
    id: 'hispanic-latino',
    label: 'Hispanic / Latino / Latina',
    behavioralLens:
      'Strong family interconnectedness (familismo) brings deep warmth, while generational expectations or caregiving obligations can create guilt around taking private time to decompress.',
    commonExpressionPatterns: [
      'Stress felt in the chest, nerves ("nervios"), or disrupted sleep',
      'Putting family needs ahead of personal rest or boundaries',
      'Navigating bicultural expectations between generations',
    ],
    culturallyGroundedCare:
      'Warm social anchoring, bilingual/culturally fluent care options, and framing self-care as sustaining your ability to show up for loved ones.',
  },
  {
    id: 'indigenous',
    label: 'Indigenous / Native',
    behavioralLens:
      'Connection to land, community continuity, and generational resilience shape wellbeing—while disconnection from community or unacknowledged grief can weigh heavily.',
    commonExpressionPatterns: [
      'Feeling ungrounded when separated from nature, elders, or community rhythms',
      'Carrying unspoken community or historical grief alongside daily tasks',
    ],
    culturallyGroundedCare:
      'Nature-anchored sensory resets, community/elder connection, and culturally grounded healing alongside clinical care.',
  },
  {
    id: 'mena',
    label: 'Middle Eastern / North African',
    behavioralLens:
      'Close-knit family loyalty, hospitality norms, and global/community stressors can amplify silent worry while prioritizing family privacy.',
    commonExpressionPatterns: [
      'Keeping personal overwhelm private to protect family reputation or peace',
      'Physical fatigue and restless sleep during periods of uncertainty',
    ],
    culturallyGroundedCare:
      'Confidential, family-respectful reflection tools and clinicians sensitive to cultural privacy and faith/community values.',
  },
  {
    id: 'white',
    label: 'White / European',
    behavioralLens:
      'Hyper-individualistic achievement culture often ties self-worth directly to constant productivity, making rest feel unearned or isolating.',
    commonExpressionPatterns: [
      'Over-analyzing emotions alone instead of leaning on community',
      'Guilt when slowing down during transitions or low-energy cycles',
    ],
    culturallyGroundedCare:
      'Structured permission to rest, gentle social connection, and stepping off productivity scorecards.',
  },
  {
    id: 'multiracial',
    label: 'Multiracial / Mixed Heritage',
    behavioralLens:
      'Navigating multiple cultural codes, family expectations, or questions of belonging can create subtle identity fatigue across different spaces.',
    commonExpressionPatterns: [
      'Code-switching energy drain across friend, work, and family groups',
      'Feeling caught between different cultural attitudes toward emotions',
    ],
    culturallyGroundedCare:
      'Spaces where your whole background fits naturally, paired with grounding habits that belong solely to you.',
  },
];

export interface StressZoneAssessment {
  level: StressZoneLevel;
  label: string;
  score: number; // 0 to 100 load index
  explanation: string;
  precautions: string[];
  improvements: string[];
}

export function evaluateStressZone(
  habits: LifestyleHabits,
  recentMoodLogs: MoodLog[],
  exactAge: number,
  gender: GenderIdentity
): StressZoneAssessment {
  let load = 15;
  if (habits.sleepPattern === 'broken-short') load += 25;
  else if (habits.sleepPattern === 'moderate') load += 10;

  if (habits.caffeineTiming === 'late-high') load += 15;
  else if (habits.caffeineTiming === 'morning-moderate') load += 5;

  if (habits.movementLevel === 'sedentary') load += 15;
  else if (habits.movementLevel === 'light-walk') load += 5;

  if (habits.screenLoad === 'heavy-night') load += 18;
  else if (habits.screenLoad === 'moderate') load += 6;

  if (habits.socialConnection === 'isolated') load += 15;
  else if (habits.socialConnection === 'mixed') load += 6;

  const lastFive = recentMoodLogs.slice(-5);
  if (lastFive.length > 0) {
    const avgMood =
      lastFive.reduce((sum, m) => sum + m.moodScore, 0) / lastFive.length;
    if (avgMood <= 2.3) load += 16;
    else if (avgMood <= 3.3) load += 8;
  }

  const clampedScore = Math.min(100, Math.max(10, load));

  let level: StressZoneLevel = 'green';
  let label = 'Green Zone · Regulated';
  let explanation =
    'Your current sleep, movement, and screen habits give your nervous system steady recovery room.';
  if (clampedScore >= 72) {
    level = 'red';
    label = 'Red Zone · Depleted / Recovery Needed';
    explanation =
      'Multiple habit drains (such as broken sleep, late screens, or isolation) are compounding emotional triggers and lowering stress tolerance.';
  } else if (clampedScore >= 50) {
    level = 'amber';
    label = 'Amber Zone · Overloaded';
    explanation =
      'Your daily habits are adding extra friction on top of normal age and hormonal shifts—making small worries feel heavier.';
  } else if (clampedScore >= 30) {
    level = 'yellow';
    label = 'Yellow Zone · Compensating';
    explanation =
      'You are managing daily demands, though one or two habit strains are quietly draining evening calm.';
  }

  const precautions: string[] = [];
  if (habits.sleepPattern === 'broken-short') {
    precautions.push(
      'Avoid making big emotional decisions or self-judgments after poor sleep; broken sleep amplifies threat perception.'
    );
  }
  if (habits.caffeineTiming === 'late-high') {
    precautions.push(
      'Guard against caffeine after 1:00 PM—it mimics anxiety spikes and fragments deep sleep, especially during hormonal shifts.'
    );
  }
  if (habits.screenLoad === 'heavy-night') {
    precautions.push(
      'Avoid doomscrolling or heated news in the final 45 minutes before bed when quiet-room rumination is highest.'
    );
  }
  if (habits.socialConnection === 'isolated') {
    precautions.push(
      'Watch for the urge to withdraw completely; prolonged isolation lets negative thoughts loop unchallenged.'
    );
  }
  if (exactAge >= 40 && gender === 'woman') {
    precautions.push(
      'Track whether sudden 3 a.m. wakeups or irritability cluster cyclically—do not dismiss perimenopausal changes as personal failure.'
    );
  }
  if (precautions.length === 0) {
    precautions.push(
      'Protect your current sleep and daylight boundaries during busy weeks so stress load stays steady.'
    );
  }

  const improvements: string[] = [];
  if (habits.sleepPattern !== 'restorative') {
    improvements.push(
      'Set a consistent wind-down cue 30 minutes before bed (dim lamps, herbal tea, or low-stakes audio).'
    );
  }
  if (habits.movementLevel === 'sedentary') {
    improvements.push(
      'Add one 10-minute outdoor walk in daylight to discharge cortisol and reset focus.'
    );
  }
  if (habits.caffeineTiming === 'late-high') {
    improvements.push(
      'Swap afternoon coffee or energy drinks for water, mint tea, or a short stretch break.'
    );
  }
  if (habits.screenLoad !== 'low-mindful') {
    improvements.push(
      'Charge your phone outside reach of your pillow and keep a gentle paper book or notebook bedside.'
    );
  }
  if (habits.socialConnection !== 'supported') {
    improvements.push(
      'Send one low-pressure check-in text to a trusted friend, sibling, or mentor this week.'
    );
  }
  if (improvements.length === 0) {
    improvements.push(
      'Keep logging brief mood notes across morning, afternoon, and night to spot subtle seasonal or cycle shifts early.'
    );
  }

  return {
    level,
    label,
    score: clampedScore,
    explanation,
    precautions: precautions.slice(0, 3),
    improvements: improvements.slice(0, 3),
  };
}

export function detectCurrentTimeOfDay(date: Date = new Date()): TimeOfDay {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'night';
}

export const MOOD_LEVELS: Array<{
  score: MoodScore;
  label: string;
  shortDesc: string;
  badgeClass: string;
  dotColor: string;
}> = [
  {
    score: 1,
    label: 'Overwhelmed',
    shortDesc: 'Heavy, flooded, or hard to focus',
    badgeClass: 'text-rose-700 bg-rose-50 border-rose-200',
    dotColor: '#be123c',
  },
  {
    score: 2,
    label: 'Low',
    shortDesc: 'Drained, flat, or discouraged',
    badgeClass: 'text-amber-800 bg-amber-50 border-amber-200',
    dotColor: '#b45309',
  },
  {
    score: 3,
    label: 'Unsettled',
    shortDesc: 'Restless, tense, or up and down',
    badgeClass: 'text-slate-700 bg-slate-100 border-slate-200',
    dotColor: '#475569',
  },
  {
    score: 4,
    label: 'Steady',
    shortDesc: 'Manageable, calm enough to reflect',
    badgeClass: 'text-teal-800 bg-teal-50 border-teal-200',
    dotColor: '#0f766e',
  },
  {
    score: 5,
    label: 'Grounded',
    shortDesc: 'Clear, rested, and emotionally balanced',
    badgeClass: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    dotColor: '#047857',
  },
];

export const TRIGGER_TAGS = [
  'Hormonal Shift',
  'Sleep Debt',
  'Work or School',
  'Social & Peers',
  'Caregiving Load',
  'Overthinking',
  'Sensory Overload',
];

export const STAGE_PROFILES: StageProfile[] = [
  {
    id: 'early-teen',
    label: 'Early Adolescence',
    ageRange: '12–14',
    hormonalContext: 'Puberty & Growth Surge',
    developmentalFocus: 'Peer belonging, emotional intensity & school pressure',
    summary:
      'Rapid puberty hormones and ongoing prefrontal brain growth can make small social moments feel huge and sudden.',
    commonTriggers: [
      'Feeling left out or misunderstood by friends',
      'Sudden mood swings before or during growth spurts or early cycles',
      'Comparison on social media and school grades',
    ],
    biologicalNotes:
      'Estrogen, testosterone, and shifting melatonin timing push sleep later while emotional centers react faster than calming brakes.',
    preferredReadingTone: 'Light adventure, cozy fantasy, or relatable coming-of-age stories',
  },
  {
    id: 'late-teen-young-adult',
    label: 'Late Teens & Emerging Adult',
    ageRange: '15–22',
    hormonalContext: 'Late Adolescence & Cycle Stabilization',
    developmentalFocus: 'Identity, independence, academic/early career uncertainty',
    summary:
      'Major life transitions collide with late-stage brain wiring and shifting cortisol responses under stress.',
    commonTriggers: [
      'Pressure to figure out future college or career plans',
      'Loneliness after moving or changing friend groups',
      'Cycle-linked irritability, burnout, or late-night doomscrolling',
    ],
    biologicalNotes:
      'Circadian shifts and stress hormones can amplify midnight overthinking and self-doubt during independence transitions.',
    preferredReadingTone: 'Hopeful contemporary fiction, gentle humor, and honest memoirs',
  },
  {
    id: 'young-mid-adult',
    label: 'Young & Mid Adulthood',
    ageRange: '23–39',
    hormonalContext: 'Monthly Cycle / Cortisol & Stress Load',
    developmentalFocus: 'Career building, relationships, fertility & daily juggle',
    summary:
      'High responsibility years where chronic stress, luteal-phase drops, or life pacing trigger mental exhaustion.',
    commonTriggers: [
      'Pre-menstrual (PMS/PMDD) mood dips or sudden irritability',
      'Feeling behind peers in career, finances, or family',
      'Never-ending to-do lists and decision fatigue',
    ],
    biologicalNotes:
      'Progesterone and estrogen drops in the week before menstruation—or sustained high cortisol—can lower stress tolerance sharply.',
    preferredReadingTone: 'Warm slice-of-life fiction, grounding essays, and calming non-fiction',
  },
  {
    id: 'postpartum-perinatal',
    label: 'Perinatal & Postpartum',
    ageRange: 'All reproductive ages',
    hormonalContext: 'Pregnancy, Postpartum & Lactation Shifts',
    developmentalFocus: 'Caregiving fatigue, identity shift & sleep fragmentation',
    summary:
      'Steep hormone drops after birth alongside broken sleep can trigger intrusive worries, tears, or feeling detached.',
    commonTriggers: [
      'Sleep deprivation making small worries feel urgent',
      'Intrusive "what if" thoughts about safety or being good enough',
      'Loss of personal space, quiet time, or adult conversation',
    ],
    biologicalNotes:
      'Post-delivery estrogen and progesterone plummet within days, while prolactin and sleep loss sensitize the nervous system.',
    preferredReadingTone: 'Short digestible chapters, gentle audio-friendly fiction, validating memoirs',
  },
  {
    id: 'midlife-transition',
    label: 'Midlife & Perimenopause',
    ageRange: '40–55',
    hormonalContext: 'Perimenopause, Menopause & Midlife Endocrine Shifts',
    developmentalFocus: 'Sandwich caregiving, purpose shift & changing body rhythms',
    summary:
      'Unpredictable estrogen fluctuations and shifting testosterone/thyroid signals often spark sudden anxiety, brain fog, or waking at 3 a.m.',
    commonTriggers: [
      'Unexplained 3 a.m. wakeups followed by racing worries',
      'Caring for aging parents while supporting growing kids or work',
      'Sudden irritability or emotional sensitivity that feels unfamiliar',
    ],
    biologicalNotes:
      'Fluctuating estradiol directly affects serotonin and GABA calming pathways in the brain, even before cycles fully stop.',
    preferredReadingTone: 'Reflective literary fiction, nature writing, and science-backed midlife guides',
  },
  {
    id: 'older-adult',
    label: 'Older Adulthood',
    ageRange: '56+',
    hormonalContext: 'Post-Menopause / Andropause & Aging Rhythms',
    developmentalFocus: 'Retirement transitions, grief, health changes & meaning',
    summary:
      'Lower baseline sex hormones, lighter sleep architecture, and changing daily routines can bring quiet grief or health anxiety.',
    commonTriggers: [
      'Quieter house and loss of longtime daily structure',
      'Worrying about health, memory, or loved ones',
      'Evening loneliness or early-morning waking',
    ],
    biologicalNotes:
      'Gradual declines in melatonin, estrogen, or testosterone alongside retirement shifts call for warm social and sensory anchors.',
    preferredReadingTone: 'Rich historical fiction, compassionate memoirs, and contemplative essays',
  },
];

export const HORMONAL_CONTEXT_OPTIONS = [
  'Puberty or growth changes',
  'Monthly cycle / PMS / PMDD shift',
  'Pregnancy or postpartum transition',
  'Perimenopause or menopause shift',
  'Thyroid, cortisol, or sleep-driven fatigue',
  'Andropause or aging rhythm shift',
  'General / Not sure or prefer not to specify',
];

export const TIME_OF_DAY_GUIDES: Record<TimeOfDay, TimeOfDayGuide> = {
  morning: {
    id: 'morning',
    label: 'Morning / Day',
    windowLabel: '5:00 AM – 11:59 AM',
    rhythmInsight:
      'Natural morning cortisol peaks right after waking. Paired with hormonal shifts or poor sleep, this can feel like sudden dread or a tight chest before the day even begins.',
    calmingFocus:
      'Anchor your body in daylight and pick one concrete, low-pressure distraction so your mind stops rehearsing the entire day.',
    alternativeSources: [
      {
        id: 'morn-audio',
        title: 'Story-Driven Morning Podcast or Light Audiobook',
        medium: 'Audio & Sound',
        duration: '10–15 min',
        whyItWorks:
          'Gives racing morning thoughts a friendly human voice to follow while you get dressed or make breakfast, breaking silence without heavy news.',
        improvisationTip:
          'Pick a comedy, travel, or cozy mystery episode and pair it with making a warm drink—keep phone news closed until finished.',
      },
      {
        id: 'morn-light',
        title: 'Window Sunlight + Cold Water Reset',
        medium: 'Visual & Nature',
        duration: '5 min',
        whyItWorks:
          'Morning outdoor light signals your circadian clock to steady serotonin and lowers morning grogginess or pre-cycle heaviness.',
        improvisationTip:
          'Step onto a porch or open a window, name 3 real colors outside, and splash cool water on your wrists or face.',
      },
      {
        id: 'morn-tactile',
        title: 'Two-Song Kitchen or Desk Tidy',
        medium: 'Tactile & Hands-On',
        duration: '7 min',
        whyItWorks:
          'Small physical order interrupts helplessness when hormones or stress make tasks look overwhelming.',
        improvisationTip:
          'Put on two upbeat instrumental tracks and clear just one flat surface—stop when the second song ends.',
      },
    ],
  },
  afternoon: {
    id: 'afternoon',
    label: 'Afternoon',
    windowLabel: '12:00 PM – 5:59 PM',
    rhythmInsight:
      'Midday cognitive fatigue, blood-sugar dips, and accumulated work or social friction often trigger irritability, brain fog, or a sudden urge to shut down.',
    calmingFocus:
      'Step out of screen-heavy loops and switch to tactile, visual, or gentle movement alternatives that reset attention in under 15 minutes.',
    alternativeSources: [
      {
        id: 'aft-walk',
        title: 'Screen-Free Photo Scavenger Walk',
        medium: 'Movement & Breath',
        duration: '10–15 min',
        whyItWorks:
          'Walking shifts blood flow away from rumination loops, while hunting for interesting textures or shadows engages gentle curiosity.',
        improvisationTip:
          'Walk around one block or hallway and try to spot 5 geometric shapes or shades of green—no work messages allowed.',
      },
      {
        id: 'aft-tactile',
        title: 'Hands-On Analog Improv (Sketch, Origami, or Baking Prep)',
        medium: 'Tactile & Hands-On',
        duration: '12 min',
        whyItWorks:
          'Using both hands on a physical material pulls busy thoughts out of abstract worry and grounds your nervous system.',
        improvisationTip:
          'Grab a scrap paper and draw continuous loops without lifting the pen, fold a paper crane, or chop fruit slowly.',
      },
      {
        id: 'aft-sound',
        title: 'Café / Rain Ambience + Eye Rest',
        medium: 'Audio & Sound',
        duration: '8 min',
        whyItWorks:
          'Afternoon sensory overload from screens and chatter settles quickly when visual input pauses and steady ambient sound takes over.',
        improvisationTip:
          'Close your eyes, play steady rain or acoustic guitar music, and drop your shoulders away from your ears for 10 slow breaths.',
      },
    ],
  },
  night: {
    id: 'night',
    label: 'Night',
    windowLabel: '6:00 PM – 4:59 AM',
    rhythmInsight:
      'When external noise drops at night—especially during perimenopause, postpartum waking, or teen circadian shifts—quiet rooms can amplify "what if" thoughts and loneliness.',
    calmingFocus:
      'Avoid stimulating screens or heavy problem-solving. Choose warm, low-light, low-effort alternatives that gently occupy the mind until drowsiness arrives.',
    alternativeSources: [
      {
        id: 'night-audio',
        title: 'Low-Stakes Sleep Story or Familiar Audiobook (Eyes Closed)',
        medium: 'Audio & Sound',
        duration: '15–20 min',
        whyItWorks:
          'A calm narrator occupies the verbal worry center of the brain without blue light, letting you drift off naturally.',
        improvisationTip:
          'Set a 20-minute sleep timer on a gentle nature documentary audio or a cozy story you already know the ending to.',
      },
      {
        id: 'night-breath',
        title: 'Warm Herbal Ritual + Slow 4-7-8 Exhale',
        medium: 'Movement & Breath',
        duration: '6 min',
        whyItWorks:
          'Lengthening your exhale activates the vagus nerve and cools down late-night adrenaline or hormonal heat.',
        improvisationTip:
          'Hold a warm caffeine-free mug or heating pad, inhale softly for 4 counts, pause gently, and breathe out like blowing through a straw for 7–8 counts.',
      },
      {
        id: 'night-tactile',
        title: 'Dim-Light "Brain Dump" & Gentle Puzzle',
        medium: 'Tactile & Hands-On',
        duration: '10 min',
        whyItWorks:
          'Moving tomorrow’s worries onto paper tells your brain it does not have to stay awake guarding them, and a quiet crossword or knit row redirects focus.',
        improvisationTip:
          'Write down 3 things for tomorrow on a notepad by a dim lamp, fold the page shut, then do 5 minutes of simple word puzzles or hand stretching.',
      },
    ],
  },
};

export const CURATED_BOOKS: CuratedBook[] = [
  {
    id: 'bk-psalm',
    title: 'A Psalm for the Wild-Built',
    author: 'Becky Chambers',
    genre: 'Gentle Fiction',
    stages: ['late-teen-young-adult', 'young-mid-adult', 'midlife-transition'],
    bestTimes: ['afternoon', 'night'],
    emotionalNeed: 'Gentle Escapism',
    summary:
      'A short, deeply kind novella about a traveling tea monk and a polite robot wandering quiet forest roads asking what people really need.',
    diversionBenefit:
      'Zero high-stakes tension or cliffhangers—ideal when anxiety or hormonal exhaustion makes heavy plots unbearable.',
    readTimeNote: '160 pages · Cozy 2-evening read',
  },
  {
    id: 'bk-cerulean',
    title: 'The House in the Cerulean Sea',
    author: 'TJ Klune',
    genre: 'Gentle Fiction',
    stages: ['early-teen', 'late-teen-young-adult', 'young-mid-adult'],
    bestTimes: ['afternoon', 'night'],
    emotionalNeed: 'Gentle Escapism',
    summary:
      'A by-the-book caseworker visits a quiet coastal orphanage and discovers warmth, humor, and found family.',
    diversionBenefit:
      'Wraps racing thoughts in whimsical warmth and gentle comedy—great for loneliness or peer stress.',
    readTimeNote: '398 pages · Uplifting comfort fiction',
  },
  {
    id: 'bk-coffee',
    title: 'Before the Coffee Gets Cold',
    author: 'Toshikazu Kawaguchi',
    genre: 'Gentle Fiction',
    stages: ['late-teen-young-adult', 'young-mid-adult', 'midlife-transition', 'older-adult'],
    bestTimes: ['afternoon', 'night'],
    emotionalNeed: 'Navigating Transitions',
    summary:
      'Inside a tiny Tokyo basement café, customers get one quiet chance to revisit a moment before their coffee cools.',
    diversionBenefit:
      'Divided into four contained stories, making it easy to read just one chapter when concentration is low.',
    readTimeNote: '213 pages · Episodic chapters',
  },
  {
    id: 'bk-teen-lives',
    title: 'The Emotional Lives of Teenagers',
    author: 'Lisa Damour',
    genre: 'Practical Guide',
    stages: ['early-teen', 'late-teen-young-adult'],
    bestTimes: ['morning', 'afternoon'],
    emotionalNeed: 'Body & Hormonal Changes',
    summary:
      'Plain-spoken explanation of why teen emotions feel intense, how sleep and puberty hormones interact, and healthy ways to ride out emotional waves.',
    diversionBenefit:
      'Takes the shame out of big mood swings by showing what is normal brain development.',
    readTimeNote: '272 pages · Clear everyday language',
  },
  {
    id: 'bk-wintering',
    title: 'Wintering: The Power of Rest and Retreat in Difficult Times',
    author: 'Katherine May',
    genre: 'Memoir & Essays',
    stages: ['young-mid-adult', 'postpartum-perinatal', 'midlife-transition', 'older-adult'],
    bestTimes: ['morning', 'night'],
    emotionalNeed: 'Navigating Transitions',
    summary:
      'Tender essays on slowing down during exhausting seasons of health, caregiving, or quiet life shifts.',
    diversionBenefit:
      'Validates low-energy seasons without pushing toxic positivity—soothing before sleep.',
    readTimeNote: '256 pages · Slow, calming prose',
  },
  {
    id: 'bk-menopause-brain',
    title: 'The Menopause Brain',
    author: 'Lisa Mosconi',
    genre: 'Practical Guide',
    stages: ['midlife-transition'],
    bestTimes: ['morning', 'afternoon'],
    emotionalNeed: 'Body & Hormonal Changes',
    summary:
      'Neuroscientist-written guide demystifying brain fog, 3 a.m. wakeups, anxiety, and mood shifts across perimenopause and menopause.',
    diversionBenefit:
      'Replaces self-blame with clear biological understanding and actionable questions for a doctor.',
    readTimeNote: '336 pages · Research-grounded',
  },
  {
    id: 'bk-good-inside',
    title: 'Good Inside',
    author: 'Becky Kennedy',
    genre: 'Practical Guide',
    stages: ['postpartum-perinatal', 'young-mid-adult'],
    bestTimes: ['morning', 'afternoon'],
    emotionalNeed: 'Quiet Racing Thoughts',
    summary:
      'Compassionate scripts for overwhelmed parents and caregivers learning to regulate their own nervous system alongside little ones.',
    diversionBenefit:
      'Bite-sized sections designed for tired brains running on broken sleep.',
    readTimeNote: '304 pages · Short practical sections',
  },
  {
    id: 'bk-anne',
    title: 'Anne of Green Gables',
    author: 'L.M. Montgomery',
    genre: 'Youth & Coming-of-Age',
    stages: ['early-teen', 'late-teen-young-adult', 'older-adult'],
    bestTimes: ['afternoon', 'night'],
    emotionalNeed: 'Gentle Escapism',
    summary:
      'Classic, vivid storytelling of an imaginative orphan finding wonder in nature, friendship, and small-town mishaps.',
    diversionBenefit:
      'Rich sensory nature imagery pulls the mind out of modern screens and urgent alerts.',
    readTimeNote: '320 pages · Timeless comfort classic',
  },
  {
    id: 'bk-bittersweet',
    title: 'Bittersweet: How Sorrow and Longing Make Us Whole',
    author: 'Susan Cain',
    genre: 'Memoir & Essays',
    stages: ['young-mid-adult', 'midlife-transition', 'older-adult'],
    bestTimes: ['afternoon', 'night'],
    emotionalNeed: 'Navigating Transitions',
    summary:
      'Explores why feeling deeply tender, nostalgic, or melancholic is a normal human creative capacity rather than a flaw.',
    diversionBenefit:
      'Softens harsh self-judgment when life transitions stir grief or quiet longing.',
    readTimeNote: '352 pages · Thoughtful & soothing',
  },
  {
    id: 'bk-thursday-murder',
    title: 'The Thursday Murder Club',
    author: 'Richard Osman',
    genre: 'Gentle Fiction',
    stages: ['midlife-transition', 'older-adult'],
    bestTimes: ['afternoon', 'night'],
    emotionalNeed: 'Quiet Racing Thoughts',
    summary:
      'Four sharp-witted retirement village friends meet weekly to solve cold cases with tea, humor, and loyalty.',
    diversionBenefit:
      'Engaging puzzle energy without grim darkness—excellent for shifting focus from health or routine worries.',
    readTimeNote: '384 pages · Witty mystery distraction',
  },
  {
    id: 'bk-secret-garden',
    title: 'The Secret Garden',
    author: 'Frances Hodgson Burnett',
    genre: 'Youth & Coming-of-Age',
    stages: ['early-teen', 'older-adult'],
    bestTimes: ['morning', 'afternoon'],
    emotionalNeed: 'Gentle Escapism',
    summary:
      'A lonely child discovers a locked, overgrown walled garden and slowly restores it alongside new friends.',
    diversionBenefit:
      'Grounded in seasons, soil, and patience—ideal for calming restless minds.',
    readTimeNote: '288 pages · Restorative classic',
  },
  {
    id: 'bk-mans-search',
    title: "Man's Search for Meaning",
    author: 'Viktor E. Frankl',
    genre: 'Memoir & Essays',
    stages: ['late-teen-young-adult', 'midlife-transition', 'older-adult'],
    bestTimes: ['morning', 'afternoon'],
    emotionalNeed: 'Navigating Transitions',
    summary:
      'Short, profound reflection on finding small anchors of purpose and dignity even in extraordinarily hard seasons.',
    diversionBenefit:
      'Helps zoom out from daily overwhelm toward what genuinely matters.',
    readTimeNote: '184 pages · Concise reflection',
  },
  {
    id: 'bk-burnout',
    title: 'Burnout: The Secret to Unlocking the Stress Cycle',
    author: 'Emily Nagoski & Amelia Nagoski',
    genre: 'Practical Guide',
    stages: ['late-teen-young-adult', 'young-mid-adult', 'postpartum-perinatal', 'midlife-transition'],
    genderFocus: ['woman', 'non-binary'],
    bestTimes: ['morning', 'afternoon'],
    emotionalNeed: 'Body & Hormonal Changes',
    summary:
      'Explains why dealing with a stressor is different from completing the physical stress cycle in your body—written especially around the invisible load women carry.',
    diversionBenefit:
      'Gives simple physical resets (breathing, movement, creative release) that end lingering body tension.',
    readTimeNote: '288 pages · Science & practical relief',
  },
  {
    id: 'bk-set-boundaries',
    title: 'Set Boundaries, Find Peace',
    author: 'Nedra Glover Tawwab',
    genre: 'Practical Guide',
    stages: ['late-teen-young-adult', 'young-mid-adult', 'midlife-transition'],
    genderFocus: ['woman', 'man', 'non-binary'],
    culturalFocus: ['black', 'hispanic-latino', 'asian', 'multiracial'],
    bestTimes: ['morning', 'afternoon'],
    emotionalNeed: 'Quiet Racing Thoughts',
    summary:
      'Clear, warm scripts for saying no kindly to family, work, and social demands without drowning in guilt.',
    diversionBenefit:
      'Replaces circular overthinking about people-pleasing with exact everyday phrases you can use immediately.',
    readTimeNote: '304 pages · Clear actionable scripts',
  },
  {
    id: 'bk-permission-home',
    title: 'Permission to Come Home',
    author: 'Jenny T. Wang',
    genre: 'Memoir & Essays',
    stages: ['late-teen-young-adult', 'young-mid-adult', 'midlife-transition'],
    culturalFocus: ['asian', 'multiracial'],
    bestTimes: ['afternoon', 'night'],
    emotionalNeed: 'Navigating Transitions',
    summary:
      'Compassionate roadmap for navigating family duty, perfectionism, and bicultural expectations while caring for your own mental health.',
    diversionBenefit:
      'Validates both love for family and the real exhaustion of carrying unspoken expectations.',
    readTimeNote: '288 pages · Culturally grounded',
  },
  {
    id: 'bk-talk-about-it',
    title: "I Don't Want to Talk About It",
    author: 'Terrence Real',
    genre: 'Practical Guide',
    stages: ['young-mid-adult', 'midlife-transition', 'older-adult'],
    genderFocus: ['man'],
    bestTimes: ['afternoon', 'night'],
    emotionalNeed: 'Body & Hormonal Changes',
    summary:
      'Candid exploration of why male stress and low mood frequently hide behind irritability, overwork, or numbness—and how to reconnect safely.',
    diversionBenefit:
      'Normalizes talking through pressure without feeling weak or losing steadiness.',
    readTimeNote: '384 pages · Direct & compassionate',
  },
];

export const CURATED_DIVERSIONS: CuratedDiversion[] = [
  {
    id: 'div-54321',
    title: '5-4-3-2-1 Tactile Room Anchor',
    category: 'Sensory Reset',
    duration: '4 min',
    energyLevel: 'Low Energy',
    stages: ['early-teen', 'late-teen-young-adult', 'young-mid-adult', 'postpartum-perinatal', 'midlife-transition', 'older-adult'],
    bestTimes: ['morning', 'afternoon', 'night'],
    description:
      'Pulls attention gently out of looping thoughts by noticing concrete physical details around you.',
    steps: [
      'Name 5 calm objects you can actually see right now.',
      'Touch 4 different textures (fabric, wood, cool glass, ceramic).',
      'Listen for 3 quiet background sounds.',
      'Notice 2 scents and take 1 slow sigh out.',
    ],
  },
  {
    id: 'div-cold-splash',
    title: 'Mammalian Dive & Cool Wrist Reset',
    category: 'Sensory Reset',
    duration: '3 min',
    energyLevel: 'Restless / High Energy',
    stages: ['early-teen', 'late-teen-young-adult', 'young-mid-adult', 'postpartum-perinatal', 'midlife-transition'],
    bestTimes: ['morning', 'afternoon'],
    description:
      'Uses cool temperature on cheeks or wrists to naturally slow a racing heart rate during sudden adrenaline or hot flashes.',
    steps: [
      'Run cool water over both wrists for 30 seconds or hold a cool damp cloth on your cheeks.',
      'Exhale slowly through pursed lips for twice as long as you inhale.',
      'Drop your shoulders and unclench your jaw.',
    ],
  },
  {
    id: 'div-audible-walk',
    title: '10-Minute Narrative Walk',
    category: 'Physical Release',
    duration: '10 min',
    energyLevel: 'Moderate Energy',
    stages: ['early-teen', 'late-teen-young-adult', 'young-mid-adult', 'midlife-transition', 'older-adult'],
    bestTimes: ['morning', 'afternoon'],
    description:
      'Pairs gentle walking rhythm with a soothing audiobook chapter so your mind stops rehearsing stress.',
    steps: [
      'Queue a low-stakes chapter or nature podcast.',
      'Walk at a natural, unhurried pace around the block or indoors.',
      'Focus only on the narrator’s voice and the rhythm of your footsteps.',
    ],
  },
  {
    id: 'div-non-dominant-doodle',
    title: 'Blind Contour Sketching',
    category: 'Creative Shift',
    duration: '7 min',
    energyLevel: 'Low Energy',
    stages: ['early-teen', 'late-teen-young-adult', 'young-mid-adult', 'postpartum-perinatal', 'midlife-transition', 'older-adult'],
    bestTimes: ['afternoon', 'night'],
    description:
      'Drawing an everyday cup or plant without looking at the paper occupies visual brain circuits with zero perfectionism.',
    steps: [
      'Pick a mug, leaf, or lamp in front of you.',
      'Keep your eyes on the object—not the page—and draw its outline in one slow continuous line.',
      'Laugh at the quirky result; perfection is not the point.',
    ],
  },
  {
    id: 'div-tea-ritual',
    title: 'Low-Light Tea & Page Pause',
    category: 'Gentle Immersion',
    duration: '12 min',
    energyLevel: 'Low Energy',
    stages: ['young-mid-adult', 'postpartum-perinatal', 'midlife-transition', 'older-adult'],
    bestTimes: ['night'],
    description:
      'Warm caffeine-free beverage paired with 5 pages of gentle fiction to signal safety before rest.',
    steps: [
      'Dim harsh overhead lights and put your phone in another room.',
      'Warm chamomile, mint, or warm milk.',
      'Read 5 unhurried pages with zero goal to finish a chapter.',
    ],
  },
  {
    id: 'div-shake-release',
    title: 'Two-Song Shoulder Shake & Stretch',
    category: 'Physical Release',
    duration: '6 min',
    energyLevel: 'Restless / High Energy',
    stages: ['early-teen', 'late-teen-young-adult', 'young-mid-adult', 'midlife-transition'],
    bestTimes: ['morning', 'afternoon'],
    description:
      'Discharges trapped nervous tension after tough school, work, or caregiving moments.',
    steps: [
      'Stand up and gently shake out your hands, arms, and calves for 45 seconds.',
      'Roll your shoulders backward 6 slow times.',
      'Reach overhead and exhale with an audible sigh.',
    ],
  },
  {
    id: 'div-sort-micro',
    title: 'One-Drawer Calm Sort',
    category: 'Creative Shift',
    duration: '10 min',
    energyLevel: 'Moderate Energy',
    stages: ['young-mid-adult', 'midlife-transition', 'older-adult'],
    bestTimes: ['morning', 'afternoon'],
    description:
      'Restores a quiet sense of agency when life events feel unpredictable.',
    steps: [
      'Pick one tiny area (a desk tray, utensil drawer, or bag).',
      'Take everything out, wipe it clean, and put back only what belongs.',
      'Stop as soon as that single drawer is done.',
    ],
  },
  {
    id: 'div-memory-letter',
    title: 'Letter to a Kind Future Self',
    category: 'Gentle Immersion',
    duration: '8 min',
    energyLevel: 'Low Energy',
    stages: ['early-teen', 'late-teen-young-adult', 'postpartum-perinatal', 'older-adult'],
    bestTimes: ['night'],
    description:
      'Reframes present heaviness by speaking gently to yourself two weeks from now.',
    steps: [
      'Start with: "Dear me two weeks from now, today felt heavy because..."',
      'Add one small thing you got through today anyway.',
      'Fold it away or save it in your journal.',
    ],
  },
];

export const REGION_OPTIONS: Array<{ id: RegionId; label: string; shortLabel: string }> = [
  { id: 'us', label: 'United States', shortLabel: 'US' },
  { id: 'ca', label: 'Canada', shortLabel: 'Canada' },
  { id: 'uk', label: 'United Kingdom', shortLabel: 'UK' },
  { id: 'au', label: 'Australia', shortLabel: 'Australia' },
  { id: 'in', label: 'India', shortLabel: 'India' },
  { id: 'global', label: 'International / Other', shortLabel: 'Global' },
];

export const LOCAL_FREE_MOOD_RESOURCES: LocalMoodResource[] = [
  {
    id: 'local-public-library-libby',
    name: 'Your Local Public Library & Libby App',
    category: 'Public Library & Media',
    regions: ['all'],
    costLabel: '100% Free with local library card',
    moodBenefit:
      'Calm audiobooks, comforting fiction, quiet daylight reading corners, and free community craft or book circles.',
    howToUseLocally:
      'Use your local city or county library card in the Libby app (or walk into your nearest branch) for zero-cost audiobooks, magazines, and free local museum or park passes.',
    website: 'https://www.overdrive.com/apps/libby',
    stages: ['all'],
  },
  {
    id: 'local-parkrun',
    name: 'parkrun Free Weekly Community Walks & 5Ks',
    category: 'Outdoor & Nature',
    regions: ['us', 'ca', 'uk', 'au', 'global'],
    costLabel: '100% Free · Walkers always welcome',
    moodBenefit:
      'Morning outdoor daylight, gentle movement, and low-pressure friendly faces every Saturday morning.',
    howToUseLocally:
      'Look up your nearest local park event—you can stroll at your own pace or volunteer to cheer others on for an instant mood lift.',
    website: 'https://www.parkrun.com/countries/',
    stages: ['all'],
  },
  {
    id: 'local-us-parks',
    name: 'Local Municipal Parks, Rail Trails & Recreation Centers',
    category: 'Outdoor & Nature',
    regions: ['us'],
    costLabel: '100% Free public spaces',
    moodBenefit:
      '15–20 minutes under trees lowers stress hormones, resets racing thoughts, and improves nighttime sleep depth.',
    howToUseLocally:
      'Search your city Parks & Recreation portal or Find Your Park for free neighborhood greenways, community gardens, and free drop-in walking clubs.',
    website: 'https://www.nps.gov/findapark/index.htm',
    stages: ['all'],
  },
  {
    id: 'local-us-nami',
    name: 'NAMI Connection Free Local Peer Support Groups',
    category: 'Free Peer Community',
    regions: ['us'],
    costLabel: '100% Free · No insurance needed',
    moodBenefit:
      'Warm, peer-led local meetings (in-person and virtual) where you feel understood without clinical judgment.',
    howToUseLocally:
      'Enter your state or ZIP code to find free weekly neighborhood peer circles, family groups, and local wellness classes.',
    website: 'https://www.nami.org/findsupport/',
    stages: ['late-teen-young-adult', 'young-mid-adult', 'postpartum-perinatal', 'midlife-transition', 'older-adult'],
  },
  {
    id: 'local-us-dbsa',
    name: 'DBSA Local Mood & Recovery Support Chapters',
    category: 'Free Peer Community',
    regions: ['us'],
    costLabel: '100% Free peer-led groups',
    moodBenefit:
      'Practical encouragement and real-world mood recovery strategies shared by neighbors who have walked similar seasons.',
    howToUseLocally:
      'Find a free local chapter near your city or join an evening online group tailored to young adults, parents, or older adults.',
    website: 'https://www.dbsalliance.org/support/chapters-and-support-groups/find-a-support-group/',
    stages: ['all'],
  },
  {
    id: 'local-us-211',
    name: '211 Local Free Community Wellness & Clinics',
    category: 'Free Guided Wellness',
    regions: ['us', 'ca'],
    costLabel: '100% Free local directory (Call 211)',
    moodBenefit:
      'Connects you to free neighborhood wellness classes, community health clinics, parenting relief, and local social programs.',
    howToUseLocally:
      'Dial 211 or browse by ZIP/postal code for free local recreation, nutrition, and low/no-cost counseling programs in your county.',
    website: 'https://www.211.org',
    stages: ['all'],
  },
  {
    id: 'local-ca-bounceback',
    name: 'CMHA BounceBack Free Guided Mood Coaching',
    category: 'Free Guided Wellness',
    regions: ['ca'],
    costLabel: '100% Free (Publicly funded)',
    moodBenefit:
      'Free workbooks, practical mood-lifting skill videos, and friendly telephone coaching for low mood, stress, and worry.',
    howToUseLocally:
      'Available free across Canadian provinces for ages 15+—connect with your local CMHA branch for free community peer activities too.',
    website: 'https://bouncebackcanada.ca',
    stages: ['early-teen', 'late-teen-young-adult', 'young-mid-adult', 'postpartum-perinatal', 'midlife-transition', 'older-adult'],
  },
  {
    id: 'local-ca-parks',
    name: 'Trans Canada Trail & Local Civic Greenways',
    category: 'Outdoor & Nature',
    regions: ['ca'],
    costLabel: '100% Free public trails',
    moodBenefit:
      'Fresh air and steady walking rhythm clear afternoon mental fog and support natural sleep cycles.',
    howToUseLocally:
      'Locate the nearest free community trailhead or municipal conservatory for a 15-minute daytime reset.',
    website: 'https://tctrail.ca/explore-the-map/',
    stages: ['all'],
  },
  {
    id: 'local-uk-every-mind',
    name: 'NHS Every Mind Matters & Local Talking Therapies',
    category: 'Free Guided Wellness',
    regions: ['uk'],
    costLabel: '100% Free via NHS',
    moodBenefit:
      'Free personalized Mind Plan, sleep and calm audio exercises, and free local NHS self-referral talking support.',
    howToUseLocally:
      'Self-refer online with your postcode without waiting for a GP appointment, or use the free guided daily habits.',
    website: 'https://www.nhs.uk/every-mind-matters/',
    stages: ['all'],
  },
  {
    id: 'local-uk-mind',
    name: 'Local Mind Community Hubs & Wellbeing Walks',
    category: 'Free Peer Community',
    regions: ['uk'],
    costLabel: '100% Free local charity hubs',
    moodBenefit:
      'Friendly neighborhood drop-in cafés, allotment gardening groups, creative workshops, and local walking clubs.',
    howToUseLocally:
      'Enter your UK town or postcode to discover free in-person Local Mind groups and Ramblers Wellbeing Walks near you.',
    website: 'https://www.mind.org.uk/about-us/local-minds/',
    stages: ['all'],
  },
  {
    id: 'local-au-headtohealth',
    name: 'Medicare Mental Health Centres & Beyond Blue Forums',
    category: 'Free Guided Wellness',
    regions: ['au'],
    costLabel: '100% Free · No referral needed',
    moodBenefit:
      'Walk-in free local community wellness centres and warm moderated peer forums to feel grounded and supported.',
    howToUseLocally:
      'Visit a nearby walk-in Medicare Mental Health Centre or join free Heart Foundation Walking groups in your suburb.',
    website: 'https://www.medicarementalhealth.gov.au',
    stages: ['all'],
  },
  {
    id: 'local-au-walking',
    name: 'Heart Foundation Free Local Walking Groups',
    category: 'Outdoor & Nature',
    regions: ['au'],
    costLabel: '100% Free neighborhood walks',
    moodBenefit:
      'Combines morning sunshine, gentle cardiovascular movement, and welcoming local conversation.',
    howToUseLocally:
      'Search by Australian postcode to join a free weekly walking group in your local park or coastal path.',
    website: 'https://walking.heartfoundation.org.au',
    stages: ['all'],
  },
  {
    id: 'local-in-telemanas',
    name: 'Tele-MANAS Free 24/7 Wellness & Local District Clinics',
    category: 'Free Guided Wellness',
    regions: ['in'],
    costLabel: '100% Free (Govt. of India, 20+ languages)',
    moodBenefit:
      'Free, confidential emotional guidance in your regional language plus referral to free local District Mental Health centres.',
    howToUseLocally:
      'Call 14416 anytime for stress, sleep, exam, family, or life-stage support, or ask for free neighborhood wellness resources.',
    website: 'https://telemanas.mohfw.gov.in',
    stages: ['all'],
  },
  {
    id: 'local-in-parks-yoga',
    name: 'Municipal Morning Parks, Laughing & Pranayama Circles',
    category: 'Outdoor & Nature',
    regions: ['in'],
    costLabel: '100% Free public neighborhood parks',
    moodBenefit:
      'Early morning sunlight, gentle community pranayama/walking, and social warmth naturally lift daytime energy.',
    howToUseLocally:
      'Visit your nearest municipal park between 6–8 AM—most neighborhoods host free open-air walking, stretching, or breath circles.',
    website: 'https://yoga.ayush.gov.in',
    stages: ['all'],
  },
  {
    id: 'local-global-openlibrary',
    name: 'Open Library & LibriVox Free Calming Audiobooks',
    category: 'Public Library & Media',
    regions: ['all'],
    costLabel: '100% Free worldwide · No subscription',
    moodBenefit:
      'Gentle human-read classic stories and essays that quiet late-night overthinking without bright screen stimulation.',
    howToUseLocally:
      'Stream or download free volunteer-narrated audiobooks on any phone for evening wind-down or daytime walks.',
    website: 'https://librivox.org',
    stages: ['all'],
  },
  {
    id: 'local-global-ucla-mindful',
    name: 'UCLA Mindful Free Guided Audio Meditations',
    category: 'Free Guided Wellness',
    regions: ['all'],
    costLabel: '100% Free · Multiple languages',
    moodBenefit:
      'Short 3-to-12 minute science-backed breath, body-scan, and loving-kindness audio guides for calmer mood.',
    howToUseLocally:
      'Listen free anytime in English, Spanish, Hindi, Cantonese, Arabic, and more—no account or paywall required.',
    website: 'https://www.uclahealth.org/programs/uclamindful/free-guided-meditations/guided-meditations',
    stages: ['all'],
  },
];

export const SUPPORT_RESOURCES: SupportResource[] = [
  {
    id: 'res-988',
    name: '988 Suicide & Crisis Lifeline',
    region: 'United States & Canada',
    regionCodes: ['us', 'ca'],
    contact: 'Call or Text 988',
    phoneHref: 'tel:988',
    smsHref: 'sms:988',
    website: 'https://988lifeline.org',
    availability: '24/7 · 100% Free & Confidential',
    focus: 'Immediate emotional distress, panic, or crisis support for all ages.',
    stages: ['all'],
    isUrgent: true,
  },
  {
    id: 'res-crisis-text',
    name: 'Crisis Text Line',
    region: 'United States (741741) & Canada (686868)',
    regionCodes: ['us', 'ca'],
    contact: 'Text HOME to 741741',
    smsHref: 'sms:741741',
    website: 'https://www.crisistextline.org',
    availability: '24/7 · Free Text Support',
    focus: 'Helpful when talking out loud feels hard, especially late at night or for teens/young adults.',
    stages: ['all'],
    isUrgent: true,
  },
  {
    id: 'res-uk-samaritans',
    name: 'Samaritans Helpline (UK)',
    region: 'United Kingdom & Ireland',
    regionCodes: ['uk'],
    contact: 'Call 116 123',
    phoneHref: 'tel:116123',
    website: 'https://www.samaritans.org',
    availability: '24/7 · 100% Free & Confidential',
    focus: 'Warm, judgment-free listening anytime you feel low, overwhelmed, or stuck in a heavy night.',
    stages: ['all'],
    isUrgent: true,
  },
  {
    id: 'res-uk-shout',
    name: 'Shout 85258 Free Text Support (UK)',
    region: 'United Kingdom',
    regionCodes: ['uk'],
    contact: 'Text SHOUT to 85258',
    smsHref: 'sms:85258',
    website: 'https://giveusashout.org',
    availability: '24/7 · Free UK Text Support',
    focus: 'Silent, confidential text conversations with trained volunteers whenever you need steadying.',
    stages: ['all'],
    isUrgent: true,
  },
  {
    id: 'res-au-lifeline',
    name: 'Lifeline Australia',
    region: 'Australia',
    regionCodes: ['au'],
    contact: 'Call 13 11 14 or Text 0477 13 11 14',
    phoneHref: 'tel:131114',
    smsHref: 'sms:0477131114',
    website: 'https://www.lifeline.org.au',
    availability: '24/7 · 100% Free & Confidential',
    focus: 'Immediate emotional support and practical grounding across Australia.',
    stages: ['all'],
    isUrgent: true,
  },
  {
    id: 'res-au-beyondblue',
    name: 'Beyond Blue Support Service',
    region: 'Australia',
    regionCodes: ['au'],
    contact: 'Call 1300 22 4636',
    phoneHref: 'tel:1300224636',
    website: 'https://www.beyondblue.org.au',
    availability: '24/7 · Free Phone & Web Chat',
    focus: 'Free brief counseling and mood-recovery coaching for stress, low mood, and life transitions.',
    stages: ['all'],
    isUrgent: true,
  },
  {
    id: 'res-in-telemanas',
    name: 'Tele-MANAS National Helpline (India)',
    region: 'India (All States & UTs)',
    regionCodes: ['in'],
    contact: 'Call 14416 or 1-800-891-4416',
    phoneHref: 'tel:14416',
    website: 'https://telemanas.mohfw.gov.in',
    availability: '24/7 · 100% Free · 20+ Languages',
    focus: 'Free government-run mental wellness counselors available in regional languages for all ages.',
    stages: ['all'],
    isUrgent: true,
  },
  {
    id: 'res-psi',
    name: 'Postpartum Support International (PSI) Helpline',
    region: 'US, Canada & International',
    regionCodes: ['us', 'ca', 'global'],
    contact: 'Call or Text 1-800-944-4773',
    phoneHref: 'tel:+18009444773',
    smsHref: 'sms:+18009444773',
    website: 'https://www.postpartum.net',
    availability: 'Daily · Free · English & Spanish',
    focus: 'Free perinatal and postpartum peer groups, warm helpline, and local support coordinators.',
    stages: ['postpartum-perinatal', 'young-mid-adult'],
    isUrgent: false,
  },
  {
    id: 'res-trevor',
    name: 'The Trevor Project',
    region: 'United States',
    regionCodes: ['us'],
    contact: 'Call 1-866-488-7386 or Text START to 678-678',
    phoneHref: 'tel:+18664887386',
    smsHref: 'sms:678678',
    website: 'https://www.thetrevorproject.org',
    availability: '24/7 · 100% Free & Confidential',
    focus: 'Affirming free crisis and peer mental health support for LGBTQ+ youth (ages 13–24).',
    stages: ['early-teen', 'late-teen-young-adult'],
    isUrgent: true,
  },
  {
    id: 'res-findahelpline',
    name: 'Find A Helpline (Local Free Directory)',
    region: '130+ Countries Worldwide',
    regionCodes: ['all'],
    contact: 'Free Local Helplines by Country',
    website: 'https://findahelpline.com',
    availability: '24/7 · 100% Free Directory',
    focus: 'Verified free local helplines, teen lines, and community listening services wherever you live.',
    stages: ['all'],
    isUrgent: true,
  },
  {
    id: 'res-headsupguys',
    name: 'HeadsUpGuys Free Self-Guided Tools',
    region: 'Canada, US & Global',
    regionCodes: ['ca', 'us', 'uk', 'au', 'global'],
    contact: 'Free Practical Mood Tools',
    website: 'https://headsupguys.org',
    availability: '24/7 · Free Resource Hub',
    focus: 'Free, practical mood-recovery guides and habits tailored to men navigating stress, burnout, or low mood.',
    stages: ['late-teen-young-adult', 'young-mid-adult', 'midlife-transition', 'older-adult'],
    genderFocus: ['man'],
    isUrgent: false,
  },
];

export const STAGE_JOURNAL_PROMPTS: Record<AgeBracketId, string[]> = {
  'early-teen': [
    'What happened today that felt bigger than expected?',
    'If my best friend felt this exact way, what would I tell them?',
    'What is one small activity that usually helps my brain take a break?',
  ],
  'late-teen-young-adult': [
    'Which worry today is about right now, and which is about the future?',
    'Am I running low on sleep, food, or quiet time today?',
    'What pressure am I carrying that didn’t actually come from me?',
  ],
  'young-mid-adult': [
    'Where in my cycle, schedule, or energy budget did things start feeling tight?',
    'What is one task I can shrink or postpone without real harm?',
    'What thought kept replaying, and is there a kinder way to phrase it?',
  ],
  'postpartum-perinatal': [
    'How many uninterrupted hours of rest did I actually get recently?',
    'What "what if" thought popped up today that I can gently set aside as tired brain noise?',
    'Who is one person I could ask for 30 minutes of practical relief?',
  ],
  'midlife-transition': [
    'Did this wave feel tied to sleep disruption, body heat, or caregiving load?',
    'What part of my day felt nourishing vs. quietly draining?',
    'What boundary or doctor question do I want to remember for later?',
  ],
  'older-adult': [
    'What memory, worry, or quiet stretch of the day weighed most today?',
    'Who or what brought a genuine moment of steadiness this week?',
    'What gentle routine helps my evenings feel more connected and calm?',
  ],
};

function daysAgoISO(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export const INITIAL_MOOD_LOGS: MoodLog[] = [
  {
    id: 'mood-seed-1',
    dateISO: daysAgoISO(6),
    timestamp: `${daysAgoISO(6)}T09:15:00`,
    timeOfDay: 'morning',
    moodScore: 3,
    moodLabel: 'Unsettled',
    energyScore: 3,
    triggerTag: 'Sleep Debt',
    shortNote: 'Woke up groggy with a busy head before work.',
  },
  {
    id: 'mood-seed-2',
    dateISO: daysAgoISO(5),
    timestamp: `${daysAgoISO(5)}T15:20:00`,
    timeOfDay: 'afternoon',
    moodScore: 4,
    moodLabel: 'Steady',
    energyScore: 4,
    triggerTag: 'Work or School',
    shortNote: 'Short walk outside helped clear the afternoon slump.',
  },
  {
    id: 'mood-seed-3',
    dateISO: daysAgoISO(4),
    timestamp: `${daysAgoISO(4)}T21:40:00`,
    timeOfDay: 'night',
    moodScore: 2,
    moodLabel: 'Low',
    energyScore: 2,
    triggerTag: 'Hormonal Shift',
    shortNote: 'Late-night irritability and restless thoughts.',
  },
  {
    id: 'mood-seed-4',
    dateISO: daysAgoISO(3),
    timestamp: `${daysAgoISO(3)}T14:10:00`,
    timeOfDay: 'afternoon',
    moodScore: 3,
    moodLabel: 'Unsettled',
    energyScore: 3,
    triggerTag: 'Overthinking',
    shortNote: 'Sketched for 10 minutes to step away from my inbox.',
  },
  {
    id: 'mood-seed-5',
    dateISO: daysAgoISO(2),
    timestamp: `${daysAgoISO(2)}T20:15:00`,
    timeOfDay: 'night',
    moodScore: 4,
    moodLabel: 'Steady',
    energyScore: 3,
    triggerTag: 'Caregiving Load',
    shortNote: 'Read two chapters with herbal tea instead of scrolling.',
  },
  {
    id: 'mood-seed-6',
    dateISO: daysAgoISO(1),
    timestamp: `${daysAgoISO(1)}T10:05:00`,
    timeOfDay: 'morning',
    moodScore: 5,
    moodLabel: 'Grounded',
    energyScore: 4,
    triggerTag: 'Hormonal Shift',
    shortNote: 'Morning sunlight and a slower start felt noticeably calmer.',
  },
];

export const INITIAL_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'jr-seed-1',
    createdAt: `${daysAgoISO(2)}T20:30:00`,
    updatedAt: `${daysAgoISO(2)}T20:30:00`,
    title: 'Evening slowdown after a noisy week',
    moodScore: 4,
    moodLabel: 'Steady',
    stageId: 'young-mid-adult',
    promptUsed: 'Where in my cycle, schedule, or energy budget did things start feeling tight?',
    triggerText: 'Too many back-to-back errands right before my pre-cycle energy dip.',
    thoughtPattern: 'Felt like I had to finish everything tonight or fall behind.',
    reflectionBody:
      'Once I realized my low patience was mostly physical fatigue plus cycle timing, I let myself stop early, put on an audiobook, and tidy just one corner of the kitchen.',
    nextDiversion: 'Low-light tea pause and 15 pages of A Psalm for the Wild-Built.',
  },
  {
    id: 'jr-seed-2',
    createdAt: `${daysAgoISO(4)}T21:50:00`,
    updatedAt: `${daysAgoISO(4)}T21:50:00`,
    title: 'Why 10 PM thoughts always look harsher',
    moodScore: 2,
    moodLabel: 'Low',
    stageId: 'young-mid-adult',
    promptUsed: 'What thought kept replaying, and is there a kinder way to phrase it?',
    triggerText: 'Quiet house late at night after a tense conversation earlier.',
    thoughtPattern: 'Replaying what I wish I had said differently.',
    reflectionBody:
      'Noticed that night silence turns small awkward moments into big verdicts. Writing it down moved it out of my head so I could rest.',
    nextDiversion: '4-7-8 exhale breathing and a sleep timer on a calm story.',
  },
];
