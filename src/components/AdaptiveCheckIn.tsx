import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  HeartHandshake,
  NotebookPen,
  RefreshCw,
} from 'lucide-react';
import {
  ETHNIC_CONTEXT_GUIDES,
  GENDER_LENS_GUIDES,
  HORMONAL_CONTEXT_OPTIONS,
  STAGE_PROFILES,
  type StressZoneAssessment,
} from '../data/stageCatalog';
import { apiUrl } from '../utils/platform';
import type {
  AdaptiveQuestionSetResponse,
  AgeBracketId,
  AppView,
  CuratedBook,
  EthnicBackgroundId,
  GenderIdentity,
  LifestyleHabits,
  StageProfile,
  TimeOfDay,
  TriageAnswer,
  TriageQuestionItem,
  TriageResult,
} from '../types/triage';

interface AdaptiveCheckInProps {
  exactAge: number;
  onChangeAge: (age: number) => void;
  currentStage: StageProfile;
  onChangeStage: (stageId: AgeBracketId) => void;
  gender: GenderIdentity;
  onChangeGender: (gender: GenderIdentity) => void;
  ethnicBackground: EthnicBackgroundId;
  onChangeEthnicBackground: (ethnic: EthnicBackgroundId) => void;
  habits: LifestyleHabits;
  stressZone: StressZoneAssessment;
  timeOfDay: TimeOfDay;
  onChangeTimeOfDay: (time: TimeOfDay) => void;
  latestTriage: TriageResult | null;
  onSaveTriageResult: (result: TriageResult) => void;
  onSaveSummaryToJournal: (result: TriageResult) => void;
  savedBookTitles: string[];
  onToggleSaveBook: (book: Omit<CuratedBook, 'id'>) => void;
  onNavigate: (view: AppView) => void;
}

const FOCUS_OPTIONS = [
  'Racing thoughts or overthinking',
  'Low energy, flatness, or quiet sadness',
  'Sudden irritability or emotional sensitivity',
  'Worry about sleep or nighttime thoughts',
  'Pressure from school, work, or caregiving',
];

export function AdaptiveCheckIn({
  exactAge,
  onChangeAge,
  currentStage,
  onChangeStage,
  gender,
  onChangeGender,
  ethnicBackground,
  onChangeEthnicBackground,
  habits,
  stressZone,
  timeOfDay,
  onChangeTimeOfDay,
  latestTriage,
  onSaveTriageResult,
  onSaveSummaryToJournal,
  savedBookTitles,
  onToggleSaveBook,
  onNavigate,
}: AdaptiveCheckInProps) {
  const [phase, setPhase] = useState<'setup' | 'questions' | 'result'>(
    latestTriage ? 'result' : 'setup'
  );
  const [hormonalContext, setHormonalContext] = useState<string>(
    currentStage.hormonalContext
  );
  const [focusArea, setFocusArea] = useState<string>(FOCUS_OPTIONS[0]);

  const [questions, setQuestions] = useState<TriageQuestionItem[]>([]);
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<TriageAnswer[]>([]);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [customNote, setCustomNote] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedToJournalToast, setSavedToJournalToast] = useState<boolean>(false);

  const currentQuestion = questions[questionIndex] ?? null;

  const genderGuide =
    GENDER_LENS_GUIDES.find((g) => g.id === gender) ?? GENDER_LENS_GUIDES[3];
  const ethnicGuide =
    ETHNIC_CONTEXT_GUIDES.find((e) => e.id === ethnicBackground) ??
    ETHNIC_CONTEXT_GUIDES[0];
  const habitsSummary = `Sleep: ${habits.sleepPattern}, Caffeine: ${habits.caffeineTiming}, Movement: ${habits.movementLevel}, Screens: ${habits.screenLoad}, Social: ${habits.socialConnection}`;

  const loadQuestions = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch(apiUrl('/api/triage/questions'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exactAge,
          stageLabel: currentStage.label,
          ageRange: currentStage.ageRange,
          genderLabel: genderGuide.label,
          ethnicLabel: ethnicGuide.label,
          hormonalContext,
          focusArea,
          timeOfDay,
          stressZoneLabel: `${stressZone.label} (${stressZone.score}/100)`,
          habitsSummary,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not load check-in questions.');
      }

      const payload = data as AdaptiveQuestionSetResponse;
      if (!Array.isArray(payload.questions) || payload.questions.length === 0) {
        throw new Error('Received an empty question list. Please try again.');
      }

      setQuestions(payload.questions);
      setQuestionIndex(0);
      setAnswers([]);
      setSelectedOption('');
      setCustomNote('');
      setPhase('questions');
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to reach check-in service. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const synthesizeResults = async (finalAnswers: TriageAnswer[]) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch(apiUrl('/api/triage/synthesize'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exactAge,
          stageLabel: currentStage.label,
          ageRange: currentStage.ageRange,
          genderLabel: genderGuide.label,
          ethnicLabel: ethnicGuide.label,
          hormonalContext,
          focusArea,
          timeOfDay,
          stressZoneLabel: `${stressZone.label} (${stressZone.score}/100)`,
          habitsSummary,
          answers: finalAnswers.map((a) => ({
            question: a.questionText,
            selectedOption: a.selectedOption,
            customNote: a.customNote,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not summarize your check-in.');
      }

      const result: TriageResult = {
        id: `triage-${Date.now()}`,
        createdAt: new Date().toISOString(),
        exactAge,
        stageId: currentStage.id,
        gender,
        ethnicBackground,
        timeOfDay,
        hormonalContext,
        focusArea,
        summaryTitle: data.summaryTitle,
        emotionalTheme: data.emotionalTheme,
        stageInsight: data.stageInsight,
        culturalContextNote: data.culturalContextNote ?? ethnicGuide.behavioralLens,
        stressZoneSummary: data.stressZoneSummary ?? stressZone.explanation,
        lifestylePrecautions: data.lifestylePrecautions ?? stressZone.precautions,
        neededImprovements: data.neededImprovements ?? stressZone.improvements,
        urgencyLevel: data.urgencyLevel,
        urgentSupportNote: data.urgentSupportNote,
        diversions: data.diversions ?? [],
        alternativeSources: data.alternativeSources ?? [],
        books: data.books ?? [],
        recommendedSpecialistType: data.recommendedSpecialistType,
      };

      onSaveTriageResult(result);
      setPhase('result');
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to create summary. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStartCheckIn = () => {
    setAnswers([]);
    setQuestions([]);
    setQuestionIndex(0);
    setSavedToJournalToast(false);
    void loadQuestions();
  };

  const handleAnswerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || (!selectedOption && !customNote.trim())) return;

    const entry: TriageAnswer = {
      questionId: currentQuestion.questionId,
      questionText: currentQuestion.question,
      selectedOption: selectedOption || 'Shared in own words',
      customNote: customNote.trim() || undefined,
    };

    const nextAnswers = [...answers.slice(0, questionIndex), entry];
    setAnswers(nextAnswers);

    const nextIndex = questionIndex + 1;
    if (nextIndex < questions.length) {
      const existingNext = nextAnswers[nextIndex];
      setQuestionIndex(nextIndex);
      setSelectedOption(existingNext?.selectedOption ?? '');
      setCustomNote(existingNext?.customNote ?? '');
      setErrorMsg(null);
    } else {
      void synthesizeResults(nextAnswers);
    }
  };

  const handlePreviousQuestion = () => {
    if (questionIndex === 0) {
      handleResetToSetup();
      return;
    }
    const prevIndex = questionIndex - 1;
    const prevAnswer = answers[prevIndex];
    setQuestionIndex(prevIndex);
    setSelectedOption(prevAnswer?.selectedOption ?? '');
    setCustomNote(prevAnswer?.customNote ?? '');
    setErrorMsg(null);
  };

  const handleResetToSetup = () => {
    setPhase('setup');
    setErrorMsg(null);
    setAnswers([]);
    setQuestions([]);
    setQuestionIndex(0);
    setSavedToJournalToast(false);
  };

  const timeLabel =
    timeOfDay === 'morning'
      ? 'Morning / Day'
      : timeOfDay === 'afternoon'
      ? 'Afternoon'
      : 'Night';

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Phase 1: Stage, Hormonal & Timing Setup */}
      {phase === 'setup' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="relative h-44 w-full overflow-hidden bg-slate-100">
            <img
              src="/src/assets/images/horizon_grounding_abstract_1795003596201.jpg"
              alt="Calm coastal horizon in soft mist"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/35 to-transparent" />
            <div className="absolute bottom-5 left-6 right-6 text-white">
              <div className="text-xs font-medium text-teal-100">
                Adaptive Self-Triage · Simple 3-Step Reflection
              </div>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight">
                Check in and build your natural path to feeling better
              </h1>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <p className="text-sm leading-relaxed text-slate-600">
              Understanding your age, hormones, lifestyle, and time of day helps you turn heavy moments into practical progress. Confirm your context below for simple questions and natural, restorative ways to recover your calm and energy.
            </p>

            {/* Accurate Age Selection & Stage Mapping */}
            <div className="grid gap-5 md:grid-cols-12 items-end">
              <div className="md:col-span-4">
                <label
                  htmlFor="triage-exact-age"
                  className="block text-xs font-medium text-slate-700 mb-2"
                >
                  1. Exact Age (12–95)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="triage-exact-age"
                    type="number"
                    min={12}
                    max={95}
                    value={exactAge}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        onChangeAge(Math.min(95, Math.max(12, val)));
                      }
                    }}
                    className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums"
                  />
                  <input
                    type="range"
                    min={12}
                    max={95}
                    value={exactAge}
                    aria-label="Select exact age slider"
                    onChange={(e) => onChangeAge(Number(e.target.value))}
                    className="flex-1 accent-teal-700"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Auto-mapped to {currentStage.label} (override below if perinatal)
                </p>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="triage-gender-select"
                  className="block text-xs font-medium text-slate-700 mb-2"
                >
                  2. Gender Lens
                </label>
                <select
                  id="triage-gender-select"
                  value={gender}
                  onChange={(e) => onChangeGender(e.target.value as GenderIdentity)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {GENDER_LENS_GUIDES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="triage-ethnic-select"
                  className="block text-xs font-medium text-slate-700 mb-2"
                >
                  3. Cultural / Ethnic Context
                </label>
                <select
                  id="triage-ethnic-select"
                  value={ethnicBackground}
                  onChange={(e) =>
                    onChangeEthnicBackground(e.target.value as EthnicBackgroundId)
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {ETHNIC_CONTEXT_GUIDES.map((eth) => (
                    <option key={eth.id} value={eth.id}>
                      {eth.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600 leading-relaxed">
              <span className="font-semibold text-slate-800">Active Stress Zone: </span>
              {stressZone.label} ({stressZone.score}/100) · Cultural &amp; lifestyle context is used strictly to understand expression patterns and suggest realistic precautions—never to stereotype.
            </div>

            {/* Developmental Stage Override */}
            <div>
              <div className="text-xs font-medium text-slate-700 mb-2">
                Developmental &amp; Hormonal Stage
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {STAGE_PROFILES.map((stage) => {
                  const active = currentStage.id === stage.id;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => {
                        onChangeStage(stage.id);
                        setHormonalContext(stage.hormonalContext);
                      }}
                      className={`rounded-lg border p-3 text-left transition-colors ${
                        active
                          ? 'border-teal-700 bg-teal-50/70 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-sm font-semibold text-slate-900">
                        {stage.label}
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                        Ages {stage.ageRange}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hormonal / Biological Context & Time of Day */}
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label
                  htmlFor="triage-hormonal-select"
                  className="block text-xs font-medium text-slate-700 mb-2"
                >
                  4. Hormonal or Biological Context
                </label>
                <select
                  id="triage-hormonal-select"
                  value={hormonalContext}
                  onChange={(e) => setHormonalContext(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
                >
                  <option value={currentStage.hormonalContext}>
                    {currentStage.hormonalContext}
                  </option>
                  {HORMONAL_CONTEXT_OPTIONS.filter(
                    (opt) => opt !== currentStage.hormonalContext
                  ).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="text-xs font-medium text-slate-700 mb-2">
                  5. Current Time of Day
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'morning', label: 'Morning / Day' },
                      { id: 'afternoon', label: 'Afternoon' },
                      { id: 'night', label: 'Night' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onChangeTimeOfDay(t.id)}
                      className={`rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        timeOfDay === t.id
                          ? 'border-teal-700 bg-teal-50 text-teal-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Primary Emotional Focus */}
            <div>
              <div className="text-xs font-medium text-slate-700 mb-2">
                6. What feels closest to what you’re noticing right now?
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {FOCUS_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFocusArea(opt)}
                    className={`rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                      focusArea === opt
                        ? 'border-teal-700 bg-teal-50 text-teal-900 font-medium'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
              >
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 shrink-0 text-rose-700 mt-0.5" />
                  <div>
                    <p className="font-medium">Could not start check-in</p>
                    <p className="mt-0.5 text-xs text-rose-800">{errorMsg}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleStartCheckIn}
                  disabled={loading}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100/50 shrink-0"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </button>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100">
              <p className="text-xs text-slate-500">
                Simple plain-language questions · Instant steps once loaded
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={handleStartCheckIn}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap"
              >
                <span>{loading ? 'Loading 3 questions...' : 'Begin Adaptive Questions'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Phase 2: Instant Step-by-Step Reflection */}
      {phase === 'questions' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-teal-800">
                {currentStage.label}
              </span>
              <span aria-hidden="true">·</span>
              <span>{timeLabel}</span>
              {currentQuestion?.progressHint && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.progressHint}</span>
                </>
              )}
            </div>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              Question {Math.min(questionIndex + 1, questions.length || 3)} of{' '}
              {questions.length || 3}
            </span>
          </div>

          {loading ? (
            <div className="py-10 space-y-4">
              <p className="text-sm font-medium text-slate-700">
                Putting together your personalized reflection and calming diversions...
              </p>
              <div className="space-y-3 animate-pulse">
                <div className="h-6 w-3/4 rounded bg-slate-100" />
                <div className="h-4 w-1/2 rounded bg-slate-100" />
                <div className="pt-2 space-y-2.5">
                  <div className="h-12 w-full rounded-lg bg-slate-100" />
                  <div className="h-12 w-full rounded-lg bg-slate-100" />
                </div>
              </div>
            </div>
          ) : currentQuestion ? (
            <form onSubmit={handleAnswerSubmit} className="mt-6 space-y-6">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
                  {currentQuestion.question}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  {currentQuestion.helperText}
                </p>
              </div>

              <div className="space-y-2.5">
                {currentQuestion.options.map((opt) => {
                  const chosen = selectedOption === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedOption(opt)}
                      className={`flex w-full items-center justify-between rounded-lg border px-4 py-3.5 text-left text-sm transition-colors ${
                        chosen
                          ? 'border-teal-700 bg-teal-50 text-teal-950 font-medium'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <span>{opt}</span>
                      {chosen && <Check className="h-4 w-4 text-teal-700 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor="triage-custom-note"
                  className="block text-xs font-medium text-slate-600 mb-1.5"
                >
                  Or add a quick detail in your own words (optional)
                </label>
                <textarea
                  id="triage-custom-note"
                  rows={2}
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Anything else going on in your head or body today..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-700 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void synthesizeResults(answers)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-800 underline shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={handlePreviousQuestion}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>{questionIndex === 0 ? 'Back to Setup' : 'Previous'}</span>
                  </button>
                  {questionIndex > 0 && (
                    <button
                      type="button"
                      onClick={handleResetToSetup}
                      className="text-xs text-slate-500 hover:text-slate-800 underline underline-offset-2"
                    >
                      Start Over
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={!selectedOption && !customNote.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-40 whitespace-nowrap"
                  >
                    <span>
                      {questionIndex + 1 >= questions.length
                        ? 'Finish & View Guidance'
                        : 'Next Question'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </form>
          ) : null}
        </div>
      )}

      {/* Phase 3: Personalized Self-Triage Summary */}
      {phase === 'result' && latestTriage && (
        <div className="space-y-6">
          {/* Urgency Notice if Elevated or Urgent */}
          {(latestTriage.urgencyLevel === 'urgent' ||
            latestTriage.urgencyLevel === 'elevated') && (
            <div
              role="status"
              className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                latestTriage.urgencyLevel === 'urgent'
                  ? 'border-rose-300 bg-rose-50 text-rose-950'
                  : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              <div className="space-y-1">
                <div className="text-xs font-semibold">
                  {latestTriage.urgencyLevel === 'urgent'
                    ? 'Immediate Support Recommended'
                    : 'Extra Care & Professional Check-In Encouraged'}
                </div>
                <p className="text-sm leading-relaxed">
                  {latestTriage.urgentSupportNote}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('resources')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 ${
                  latestTriage.urgencyLevel === 'urgent'
                    ? 'bg-rose-700 text-white hover:bg-rose-800'
                    : 'bg-amber-800 text-white hover:bg-amber-900'
                }`}
              >
                <HeartHandshake className="h-4 w-4" />
                <span>Support Resources</span>
              </button>
            </div>
          )}

          {/* Main Stage & Timing Insight Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{latestTriage.emotionalTheme}</span>
                  <span aria-hidden="true">·</span>
                  <span>{latestTriage.hormonalContext}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {latestTriage.timeOfDay === 'morning'
                      ? 'Morning / Day'
                      : latestTriage.timeOfDay === 'afternoon'
                      ? 'Afternoon'
                      : 'Night'}
                  </span>
                </div>
                <h1 className="mt-1.5 font-display text-2xl font-semibold text-slate-900">
                  {latestTriage.summaryTitle}
                </h1>
              </div>

              <button
                type="button"
                onClick={handleResetToSetup}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                New Check-In
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-700">
              {latestTriage.stageInsight}
            </p>

            {latestTriage.culturalContextNote && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <div className="text-xs font-medium text-slate-500">
                  Cultural &amp; Behavioral Context
                </div>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">
                  {latestTriage.culturalContextNote}
                </p>
              </div>
            )}

            {(latestTriage.stressZoneSummary ||
              (latestTriage.lifestylePrecautions?.length ?? 0) > 0) && (
              <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    Lifestyle &amp; Stress Zone Assessment
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    {latestTriage.stressZoneSummary}
                  </p>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Precautions to Keep in Mind
                    </div>
                    <ul className="mt-1.5 space-y-1 text-sm text-slate-700">
                      {(latestTriage.lifestylePrecautions ?? []).map((p) => (
                        <li key={p}>• {p}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Natural Habits to Recover &amp; Grow Stronger
                    </div>
                    <ul className="mt-1.5 space-y-1 text-sm text-slate-700">
                      {(latestTriage.neededImprovements ?? []).map((imp) => (
                        <li key={imp}>• {imp}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 text-sm">
              <div>
                <span className="text-slate-500">Helpful next clinician if needed: </span>
                <span className="font-medium text-slate-900">
                  {latestTriage.recommendedSpecialistType}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onSaveSummaryToJournal(latestTriage);
                    setSavedToJournalToast(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  {savedToJournalToast ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-teal-700" />
                      <span>Saved to Journal</span>
                    </>
                  ) : (
                    <>
                      <NotebookPen className="h-3.5 w-3.5 text-teal-700" />
                      <span>Save to Journal</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('resources')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  <HeartHandshake className="h-3.5 w-3.5" />
                  <span>View Support Directory</span>
                </button>
              </div>
            </div>
          </div>

          {/* Diversions & Time-Specific Alternative Sources */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Natural Recovery &amp; Thought Diversions
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Restorative resets matched to your energy and time of day
              </p>
              <div className="mt-4 divide-y divide-slate-100">
                {latestTriage.diversions.map((div, idx) => (
                  <div key={`${div.title}-${idx}`} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {div.title}
                      </h3>
                      <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                        {div.duration} · {div.category}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                      {div.steps}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {div.whyItFits}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Natural Ways to Calm Down &amp; Recharge
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Screen-free, body-first ways to refresh your mind right now
              </p>
              <div className="mt-4 divide-y divide-slate-100">
                {latestTriage.alternativeSources.map((alt, idx) => (
                  <div key={`${alt.title}-${idx}`} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">
                        {alt.title}
                      </h3>
                      <span className="text-xs text-teal-800 font-medium shrink-0">
                        {alt.sourceType}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Best for: {alt.bestForTime}
                    </p>
                    <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                      {alt.howToImprovise}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Personalized Book Recommendations */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Books Recommended for Diversion &amp; Relief
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Picked for your stage and current headspace
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('diversion')}
                className="text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
              >
                Full library
              </button>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-3">
              {latestTriage.books.map((book) => {
                const isSaved = savedBookTitles.includes(book.title);
                return (
                  <div
                    key={book.title}
                    className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-4"
                  >
                    <div>
                      <div className="text-xs text-slate-500">
                        {book.genre} · {book.readingVibe}
                      </div>
                      <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                        {book.title}
                      </h3>
                      <p className="text-xs text-slate-500">by {book.author}</p>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                        {book.whyItHelps}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleSaveBook({
                          title: book.title,
                          author: book.author,
                          genre: 'Gentle Fiction',
                          stages: [latestTriage.stageId],
                          bestTimes: [latestTriage.timeOfDay],
                          emotionalNeed: 'Gentle Escapism',
                          summary: book.whyItHelps,
                          diversionBenefit: book.readingVibe,
                          readTimeNote: 'Recommended from Check-In',
                        })
                      }
                      className={`mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        isSaved
                          ? 'border-teal-700 bg-teal-50 text-teal-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5" />
                          <span>Saved to Reading List</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" />
                          <span>Save Book</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
