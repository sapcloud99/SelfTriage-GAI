export type AppView =
  | 'overview'
  | 'checkin'
  | 'diversion'
  | 'journal'
  | 'resources';

export type AgeBracketId =
  | 'early-teen'
  | 'late-teen-young-adult'
  | 'young-mid-adult'
  | 'midlife-transition'
  | 'postpartum-perinatal'
  | 'older-adult';

export interface StageProfile {
  id: AgeBracketId;
  label: string;
  ageRange: string;
  hormonalContext: string;
  developmentalFocus: string;
  summary: string;
  commonTriggers: string[];
  biologicalNotes: string;
  preferredReadingTone: string;
}

export type TimeOfDay = 'morning' | 'afternoon' | 'night';

export type MoodScore = 1 | 2 | 3 | 4 | 5;

export interface MoodLog {
  id: string;
  dateISO: string; // YYYY-MM-DD
  timestamp: string;
  timeOfDay: TimeOfDay;
  moodScore: MoodScore;
  moodLabel: string;
  energyScore: number; // 1-5
  triggerTag: string;
  hormonalNote?: string;
  shortNote?: string;
}

export interface JournalEntry {
  id: string;
  createdAt: string;
  updatedAt: string;
  title: string;
  moodScore: MoodScore;
  moodLabel: string;
  stageId: AgeBracketId;
  promptUsed: string;
  triggerText: string;
  thoughtPattern: string;
  reflectionBody: string;
  nextDiversion: string;
}

export interface TriageAnswer {
  questionId: string;
  questionText: string;
  selectedOption: string;
  customNote?: string;
}

export interface AdaptiveQuestionResponse {
  done: boolean;
  questionId: string;
  question: string;
  helperText: string;
  options: string[];
  progressHint: string;
}

export interface TriageQuestionItem {
  questionId: string;
  question: string;
  helperText: string;
  options: string[];
  progressHint: string;
}

export interface AdaptiveQuestionSetResponse {
  questions: TriageQuestionItem[];
}

export interface PersonalizedDiversion {
  title: string;
  duration: string;
  category: string;
  steps: string;
  whyItFits: string;
}

export interface PersonalizedBook {
  title: string;
  author: string;
  genre: string;
  readingVibe: string;
  whyItHelps: string;
}

export interface AlternativeCalmingSource {
  title: string;
  sourceType: string;
  bestForTime: string;
  howToImprovise: string;
}

export type GenderIdentity = 'woman' | 'man' | 'non-binary' | 'unspecified';

export type EthnicBackgroundId =
  | 'asian'
  | 'black'
  | 'hispanic-latino'
  | 'indigenous'
  | 'mena'
  | 'white'
  | 'multiracial'
  | 'unspecified';

export type StressZoneLevel = 'green' | 'yellow' | 'amber' | 'red';

export interface LifestyleHabits {
  sleepPattern: 'broken-short' | 'moderate' | 'restorative';
  caffeineTiming: 'late-high' | 'morning-moderate' | 'low-none';
  movementLevel: 'sedentary' | 'light-walk' | 'regular';
  screenLoad: 'heavy-night' | 'moderate' | 'low-mindful';
  socialConnection: 'isolated' | 'mixed' | 'supported';
}

export interface UserContextProfile {
  exactAge: number;
  stageId: AgeBracketId;
  gender: GenderIdentity;
  ethnicBackground: EthnicBackgroundId;
  habits: LifestyleHabits;
}

export interface EthnicContextGuide {
  id: EthnicBackgroundId;
  label: string;
  behavioralLens: string;
  commonExpressionPatterns: string[];
  culturallyGroundedCare: string;
}

export interface GenderLensGuide {
  id: GenderIdentity;
  label: string;
  hormonalAndSocialLens: string;
  commonPressures: string[];
}

export interface TriageResult {
  id: string;
  createdAt: string;
  exactAge: number;
  stageId: AgeBracketId;
  gender: GenderIdentity;
  ethnicBackground: EthnicBackgroundId;
  timeOfDay: TimeOfDay;
  hormonalContext: string;
  focusArea: string;
  summaryTitle: string;
  emotionalTheme: string;
  stageInsight: string;
  culturalContextNote: string;
  stressZoneSummary: string;
  lifestylePrecautions: string[];
  neededImprovements: string[];
  urgencyLevel: 'routine' | 'elevated' | 'urgent';
  urgentSupportNote: string;
  diversions: PersonalizedDiversion[];
  alternativeSources: AlternativeCalmingSource[];
  books: PersonalizedBook[];
  recommendedSpecialistType: string;
}

export interface CuratedBook {
  id: string;
  title: string;
  author: string;
  genre: 'Gentle Fiction' | 'Memoir & Essays' | 'Practical Guide' | 'Youth & Coming-of-Age';
  stages: AgeBracketId[];
  genderFocus?: GenderIdentity[];
  culturalFocus?: EthnicBackgroundId[];
  bestTimes: TimeOfDay[];
  emotionalNeed: 'Quiet Racing Thoughts' | 'Gentle Escapism' | 'Body & Hormonal Changes' | 'Navigating Transitions';
  summary: string;
  diversionBenefit: string;
  readTimeNote: string;
}

export interface CuratedDiversion {
  id: string;
  title: string;
  category: 'Sensory Reset' | 'Physical Release' | 'Creative Shift' | 'Gentle Immersion';
  duration: string;
  energyLevel: 'Low Energy' | 'Moderate Energy' | 'Restless / High Energy';
  stages: AgeBracketId[];
  bestTimes: TimeOfDay[];
  description: string;
  steps: string[];
}

export interface TimeOfDayGuide {
  id: TimeOfDay;
  label: string;
  windowLabel: string;
  rhythmInsight: string;
  calmingFocus: string;
  alternativeSources: {
    id: string;
    title: string;
    medium: 'Audio & Sound' | 'Tactile & Hands-On' | 'Movement & Breath' | 'Visual & Nature';
    duration: string;
    whyItWorks: string;
    improvisationTip: string;
  }[];
}

export type RegionId = 'us' | 'ca' | 'uk' | 'au' | 'in' | 'global';

export type LocalMoodResourceCategory =
  | 'Outdoor & Nature'
  | 'Public Library & Media'
  | 'Free Peer Community'
  | 'Free Guided Wellness';

export interface LocalMoodResource {
  id: string;
  name: string;
  category: LocalMoodResourceCategory;
  regions: Array<RegionId | 'all'>;
  costLabel: string;
  moodBenefit: string;
  howToUseLocally: string;
  website: string;
  stages: Array<AgeBracketId | 'all'>;
}

export interface SupportResource {
  id: string;
  name: string;
  region: string;
  regionCodes: Array<RegionId | 'all'>;
  contact: string;
  phoneHref?: string;
  smsHref?: string;
  website: string;
  availability: string;
  focus: string;
  stages: Array<AgeBracketId | 'all'>;
  genderFocus?: GenderIdentity[];
  culturalFocus?: EthnicBackgroundId[];
  isUrgent: boolean;
}
