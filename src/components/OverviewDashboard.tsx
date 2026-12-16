import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  CloudUpload,
  FileSpreadsheet,
  FileText,
  Moon,
  NotebookPen,
  ShieldCheck,
  Sun,
  Sunset,
  Trash2,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppStoreComplianceModal } from './AppStoreComplianceModal';
import { BreathingTimerWidget } from './BreathingTimerWidget';
import { DailyAffirmationWidget } from './DailyAffirmationWidget';
import {
  ETHNIC_CONTEXT_GUIDES,
  GENDER_LENS_GUIDES,
  MOOD_LEVELS,
  TIME_OF_DAY_GUIDES,
  TRIGGER_TAGS,
  type StressZoneAssessment,
} from '../data/stageCatalog';
import {
  buildClinicalCsv,
  buildFormattedClinicalSummary,
  exportOrShareFile,
  hasClinicalExportData,
  type ExportOutcome,
} from '../utils/clinicalExport';
import type {
  AppView,
  CuratedBook,
  EthnicBackgroundId,
  GenderIdentity,
  JournalEntry,
  LifestyleHabits,
  MoodLog,
  MoodScore,
  StageProfile,
  TimeOfDay,
  TriageResult,
} from '../types/triage';

interface OverviewDashboardProps {
  exactAge: number;
  currentStage: StageProfile;
  gender: GenderIdentity;
  ethnicBackground: EthnicBackgroundId;
  habits: LifestyleHabits;
  onUpdateHabits: (next: LifestyleHabits) => void;
  stressZone: StressZoneAssessment;
  timeOfDay: TimeOfDay;
  onChangeTimeOfDay: (time: TimeOfDay) => void;
  moodLogs: MoodLog[];
  onAddMoodLog: (entry: Omit<MoodLog, 'id' | 'timestamp'>) => void;
  onDeleteMoodLog: (id: string) => void;
  journalEntries: JournalEntry[];
  latestTriage: TriageResult | null;
  recommendedBooks: CuratedBook[];
  triedSources: string[];
  onToggleTriedSource: (id: string) => void;
  onNavigate: (view: AppView) => void;
  onClearAllData: () => void;
  onBackupToPersonalCloud: () => Promise<ExportOutcome>;
}

const TIME_TABS: Array<{ id: TimeOfDay; label: string; icon: typeof Sun }> = [
  { id: 'morning', label: 'Morning / Day', icon: Sun },
  { id: 'afternoon', label: 'Afternoon', icon: Sunset },
  { id: 'night', label: 'Night', icon: Moon },
];

export function OverviewDashboard({
  exactAge,
  currentStage,
  gender,
  ethnicBackground,
  habits,
  onUpdateHabits,
  stressZone,
  timeOfDay,
  onChangeTimeOfDay,
  moodLogs,
  onAddMoodLog,
  onDeleteMoodLog,
  journalEntries,
  latestTriage,
  recommendedBooks,
  triedSources,
  onToggleTriedSource,
  onNavigate,
  onClearAllData,
  onBackupToPersonalCloud,
}: OverviewDashboardProps) {
  const [selectedScore, setSelectedScore] = useState<MoodScore>(3);
  const [energyScore, setEnergyScore] = useState<number>(3);
  const [selectedTrigger, setSelectedTrigger] = useState<string>(TRIGGER_TAGS[0]);
  const [shortNote, setShortNote] = useState<string>('');
  const [justLogged, setJustLogged] = useState<boolean>(false);
  const [showComplianceModal, setShowComplianceModal] = useState<boolean>(false);
  const [confirmClearData, setConfirmClearData] = useState<boolean>(false);
  const [footerNotice, setFooterNotice] = useState<string | null>(null);

  const hasCachedData = useMemo(
    () => hasClinicalExportData(moodLogs, journalEntries, latestTriage),
    [moodLogs, journalEntries, latestTriage]
  );

  const timeGuide = TIME_OF_DAY_GUIDES[timeOfDay];

  const sortedMoods = useMemo(() => {
    return [...moodLogs].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }, [moodLogs]);

  const recentMoods = useMemo(() => {
    return [...sortedMoods].reverse().slice(0, 5);
  }, [sortedMoods]);

  const stats = useMemo(() => {
    if (sortedMoods.length === 0) {
      return {
        avgMood: '—',
        totalCount: 0,
        topTrigger: 'No logs yet',
        hardestTime: 'Log moods across day & night to spot patterns',
      };
    }

    const lastSeven = sortedMoods.slice(-7);
    const avg =
      lastSeven.reduce((sum, m) => sum + m.moodScore, 0) / lastSeven.length;

    const triggerCounts = new Map<string, number>();
    const timeScores: Record<TimeOfDay, number[]> = {
      morning: [],
      afternoon: [],
      night: [],
    };

    for (const m of sortedMoods) {
      triggerCounts.set(m.triggerTag, (triggerCounts.get(m.triggerTag) ?? 0) + 1);
      if (m.timeOfDay && timeScores[m.timeOfDay]) {
        timeScores[m.timeOfDay].push(m.moodScore);
      }
    }

    let topTrigger = sortedMoods[0].triggerTag;
    let topTriggerCount = 0;
    for (const [tag, count] of triggerCounts.entries()) {
      if (count > topTriggerCount) {
        topTrigger = tag;
        topTriggerCount = count;
      }
    }

    let lowestTimeLabel = 'Balanced across times';
    let lowestAvg = 6;
    (['morning', 'afternoon', 'night'] as TimeOfDay[]).forEach((t) => {
      const arr = timeScores[t];
      if (arr.length > 0) {
        const tAvg = arr.reduce((a, b) => a + b, 0) / arr.length;
        if (tAvg < lowestAvg) {
          lowestAvg = tAvg;
          lowestTimeLabel =
            t === 'morning'
              ? 'Morning / Day tends to feel heaviest'
              : t === 'afternoon'
              ? 'Afternoons tend to feel heaviest'
              : 'Nights tend to feel heaviest';
        }
      }
    });

    return {
      avgMood: avg.toFixed(1),
      totalCount: sortedMoods.length,
      topTrigger,
      hardestTime: lowestAvg < 3.6 ? lowestTimeLabel : 'Steady rhythm across the day',
    };
  }, [sortedMoods]);

  const last7DaysSeries = useMemo(() => {
    const days: Array<{
      dateISO: string;
      shortLabel: string;
      fullDate: string;
      moodScore: number | null;
      energyScore: number | null;
      moodLabel: string;
      triggers: string;
      entryCount: number;
    }> = [];

    const now = new Date();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const dateISO = d.toISOString().slice(0, 10);
      const shortLabel = d.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'numeric',
        day: 'numeric',
        timeZone: 'UTC',
      });
      const fullDate = d.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      });

      const dayLogs = sortedMoods.filter((m) => m.dateISO === dateISO);
      if (dayLogs.length === 0) {
        days.push({
          dateISO,
          shortLabel,
          fullDate,
          moodScore: null,
          energyScore: null,
          moodLabel: 'No check-in',
          triggers: '',
          entryCount: 0,
        });
      } else {
        const avgMood =
          Math.round(
            (dayLogs.reduce((sum, m) => sum + m.moodScore, 0) / dayLogs.length) *
              10
          ) / 10;
        const avgEnergy =
          Math.round(
            (dayLogs.reduce((sum, m) => sum + m.energyScore, 0) /
              dayLogs.length) *
              10
          ) / 10;
        const roundedScore = Math.min(5, Math.max(1, Math.round(avgMood)));
        const moodDef =
          MOOD_LEVELS.find((lvl) => lvl.score === roundedScore) ??
          MOOD_LEVELS[2];
        const triggers = Array.from(
          new Set(dayLogs.map((m) => m.triggerTag))
        ).join(', ');

        days.push({
          dateISO,
          shortLabel,
          fullDate,
          moodScore: avgMood,
          energyScore: avgEnergy,
          moodLabel: moodDef.label,
          triggers,
          entryCount: dayLogs.length,
        });
      }
    }
    return days;
  }, [sortedMoods]);

  const hasLast7DaysData = useMemo(
    () => last7DaysSeries.some((d) => d.entryCount > 0),
    [last7DaysSeries]
  );

  const handleSaveMood = (e: React.FormEvent) => {
    e.preventDefault();
    const moodDef = MOOD_LEVELS.find((m) => m.score === selectedScore) ?? MOOD_LEVELS[2];
    const today = new Date().toISOString().slice(0, 10);
    onAddMoodLog({
      dateISO: today,
      timeOfDay,
      moodScore: selectedScore,
      moodLabel: moodDef.label,
      energyScore,
      triggerTag: selectedTrigger,
      shortNote: shortNote.trim() || undefined,
    });
    setShortNote('');
    setJustLogged(true);
    window.setTimeout(() => setJustLogged(false), 2400);
  };

  const genderGuide = useMemo(
    () =>
      GENDER_LENS_GUIDES.find((g) => g.id === gender) ?? GENDER_LENS_GUIDES[3],
    [gender]
  );

  const ethnicGuide = useMemo(
    () =>
      ETHNIC_CONTEXT_GUIDES.find((e) => e.id === ethnicBackground) ??
      ETHNIC_CONTEXT_GUIDES[0],
    [ethnicBackground]
  );

  const matchedBook = useMemo(() => {
    const fullMatch = recommendedBooks.find(
      (b) =>
        b.stages.includes(currentStage.id) &&
        b.bestTimes.includes(timeOfDay) &&
        (!b.genderFocus || gender === 'unspecified' || b.genderFocus.includes(gender))
    );
    return (
      fullMatch ??
      recommendedBooks.find((b) => b.stages.includes(currentStage.id)) ??
      recommendedBooks[0]
    );
  }, [recommendedBooks, currentStage.id, timeOfDay, gender]);

  const latestJournal = journalEntries[0];

  const stressBadgeColors =
    stressZone.level === 'red'
      ? 'border-rose-200 bg-rose-50 text-rose-900'
      : stressZone.level === 'amber'
      ? 'border-amber-200 bg-amber-50 text-amber-900'
      : stressZone.level === 'yellow'
      ? 'border-slate-200 bg-slate-100 text-slate-900'
      : 'border-teal-200 bg-teal-50 text-teal-900';

  return (
    <div className="space-y-8">
      {/* Stage & Time-of-Day Overview Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="tabular-nums text-slate-800">Age {exactAge}</span>
              <span aria-hidden="true">·</span>
              <span>{currentStage.label}</span>
              <span aria-hidden="true">·</span>
              <span>{genderGuide.label}</span>
              {ethnicBackground !== 'unspecified' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{ethnicGuide.label}</span>
                </>
              )}
            </div>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Build steadier days through awareness and natural recovery
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {currentStage.summary} Small, natural daily shifts—sunlight, breath, movement, real rest, and honest check-ins—help your mind and body bounce back stronger.
            </p>
          </div>

          <div className="shrink-0">
            <div className="text-xs font-medium text-slate-500 mb-2">
              Calming rhythm for time of day
            </div>
            <div
              className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1"
              role="group"
              aria-label="Select time of day"
            >
              {TIME_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = timeOfDay === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangeTimeOfDay(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-teal-900 shadow-xs border border-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Common Stage, Gender & Cultural Triggers Strip */}
        <div className="mt-6 pt-5 border-t border-slate-100 grid gap-5 md:grid-cols-3">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Hormonal &amp; Gender Lens ({genderGuide.label})
            </div>
            <p className="mt-1 text-sm text-slate-700 leading-relaxed">
              {currentStage.biologicalNotes} {genderGuide.hormonalAndSocialLens}
            </p>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">
              Cultural &amp; Behavioral Context
            </div>
            <p className="mt-1 text-sm text-slate-700 leading-relaxed">
              {ethnicGuide.behavioralLens}
            </p>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              {ethnicGuide.culturallyGroundedCare}
            </p>
          </div>
          <div className="flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">
                Adaptive Self-Triage
              </div>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                {latestTriage
                  ? `Last reflection: ${latestTriage.summaryTitle}`
                  : 'Answer 3–4 simple questions tuned to your exact age, gender, cultural context, habits, and time of day.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('checkin')}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap self-start"
            >
              <span>{latestTriage ? 'Run a fresh check-in' : 'Begin guided check-in'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Daily Personalized Affirmation */}
      <DailyAffirmationWidget
        currentStage={currentStage}
        moodLogs={moodLogs}
        timeOfDay={timeOfDay}
        onOpenJournal={() => onNavigate('journal')}
      />

      {/* Mood Logging & Trajectory Chart */}
      <section className="grid gap-6 lg:grid-cols-12 items-stretch">
        {/* Quick Mood Logger */}
        <form
          onSubmit={handleSaveMood}
          className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
        >
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Log How You Feel Now
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tracking for {timeGuide.label} · Quick 10-second check-in
            </p>

            <div className="mt-5">
              <div className="text-xs font-medium text-slate-700 mb-2">
                Emotional State
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {MOOD_LEVELS.map((level) => {
                  const active = selectedScore === level.score;
                  return (
                    <button
                      key={level.score}
                      type="button"
                      onClick={() => setSelectedScore(level.score)}
                      className={`rounded-lg border px-2 py-2.5 text-center transition-colors ${
                        active
                          ? 'border-teal-700 bg-teal-50 text-teal-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div className="font-mono text-sm font-semibold tabular-nums">
                        {level.score}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium truncate">
                        {level.label}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {MOOD_LEVELS.find((m) => m.score === selectedScore)?.shortDesc}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="mood-trigger-select"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Main Trigger
                </label>
                <select
                  id="mood-trigger-select"
                  value={selectedTrigger}
                  onChange={(e) => setSelectedTrigger(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                >
                  {TRIGGER_TAGS.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="mood-energy-select"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Physical Energy
                </label>
                <select
                  id="mood-energy-select"
                  value={energyScore}
                  onChange={(e) => setEnergyScore(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 tabular-nums"
                >
                  <option value={1}>1 — Very Drained</option>
                  <option value={2}>2 — Low</option>
                  <option value={3}>3 — Moderate</option>
                  <option value={4}>4 — Good</option>
                  <option value={5}>5 — High / Restless</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="mood-short-note"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                One-line note (optional)
              </label>
              <input
                id="mood-short-note"
                type="text"
                value={shortNote}
                onChange={(e) => setShortNote(e.target.value)}
                placeholder="What brought this on, or what helped?"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
            >
              Save Mood Check-In
            </button>
            {justLogged && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
                <Check className="h-3.5 w-3.5" />
                Saved to tracker
              </span>
            )}
          </div>
        </form>

        {/* Mood Trajectory Chart & Recent Entries */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Mood Trajectory
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {stats.hardestTime}
                </p>
              </div>
              <div className="flex items-center gap-6 text-right">
                <div>
                  <div className="text-xs text-slate-500">7-Day Avg</div>
                  <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    {stats.avgMood}
                    <span className="text-xs font-normal text-slate-400">/5</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Top Trigger</div>
                  <div className="text-sm font-medium text-slate-900">
                    {stats.topTrigger}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Entries</div>
                  <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                    {stats.totalCount}
                  </div>
                </div>
              </div>
            </div>

            {hasLast7DaysData ? (
              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                  <span>Last 7 Days · Daily Average</span>
                  <span className="font-mono">
                    Mood (solid teal) · Energy (dashed slate)
                  </span>
                </div>
                <div
                  className="h-52 w-full"
                  role="img"
                  aria-label="Line chart of mood and energy fluctuations over the last 7 days"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={last7DaysSeries}
                      margin={{ top: 10, right: 12, left: -20, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--chart-grid)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="shortLabel"
                        tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
                        axisLine={{ stroke: 'var(--chart-grid)' }}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[1, 5]}
                        ticks={[1, 2, 3, 4, 5]}
                        tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) {
                            return null;
                          }
                          const point = payload[0].payload as (typeof last7DaysSeries)[number];
                          return (
                            <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm text-xs">
                              <div className="font-semibold text-slate-900">
                                {point.fullDate}
                              </div>
                              {point.entryCount > 0 ? (
                                <div className="mt-1 space-y-0.5 text-slate-600">
                                  <div className="font-mono tabular-nums text-teal-900">
                                    Mood: {point.moodScore}/5 ({point.moodLabel})
                                  </div>
                                  <div className="font-mono tabular-nums text-slate-600">
                                    Energy: {point.energyScore}/5
                                  </div>
                                  {point.triggers && (
                                    <div className="text-slate-500">
                                      Trigger: {point.triggers}
                                    </div>
                                  )}
                                  <div className="text-[11px] text-slate-400 tabular-nums">
                                    {point.entryCount}{' '}
                                    {point.entryCount === 1 ? 'entry' : 'entries'}
                                  </div>
                                </div>
                              ) : (
                                <div className="mt-1 text-slate-500">
                                  No check-in logged
                                </div>
                              )}
                            </div>
                          );
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="energyScore"
                        name="Energy"
                        stroke="var(--chart-energy)"
                        strokeWidth={1.75}
                        strokeDasharray="4 4"
                        dot={{ r: 3, fill: 'var(--chart-dot-fill)', stroke: 'var(--chart-energy)', strokeWidth: 1.5 }}
                        activeDot={{ r: 5 }}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="moodScore"
                        name="Mood"
                        stroke="var(--chart-mood)"
                        strokeWidth={2.5}
                        dot={{ r: 4.5, fill: 'var(--chart-dot-fill)', stroke: 'var(--chart-mood)', strokeWidth: 2.25 }}
                        activeDot={{ r: 6, fill: 'var(--chart-mood)', stroke: 'var(--chart-dot-fill)', strokeWidth: 2 }}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-lg border border-dashed border-slate-200 py-10 px-4 text-center">
                <p className="text-sm font-medium text-slate-700">
                  {sortedMoods.length > 0
                    ? 'No check-ins logged in the last 7 days'
                    : 'No mood check-ins recorded yet'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Log your current emotional state on the left to update your 7-day mood line chart.
                </p>
              </div>
            )}
          </div>

          {recentMoods.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-500 mb-2">
                Recent Check-Ins
              </div>
              <div className="divide-y divide-slate-100">
                {recentMoods.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-slate-900">
                        <span className="font-medium">{m.moodLabel}</span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-xs text-slate-600">{m.triggerTag}</span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-xs text-slate-500 capitalize">
                          {m.timeOfDay === 'morning' ? 'Morning / Day' : m.timeOfDay}
                        </span>
                      </div>
                      {m.shortNote && (
                        <p className="mt-0.5 text-xs text-slate-500 truncate">
                          {m.shortNote}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {m.dateISO.slice(5)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteMoodLog(m.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-700 transition-colors"
                        aria-label={`Delete mood log from ${m.dateISO}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Interactive Guided 4-7-8 Breathing Widget */}
      <BreathingTimerWidget timeOfDay={timeOfDay} />

      {/* Lifestyle Habits, Stress Zone, Precautions & Natural Recovery */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-100">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Natural Recovery &amp; Stress Zone Assessment
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
              Daily Habits, Precautions &amp; Natural Paths to Recover Well
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              {stressZone.explanation} Every small upgrade to sleep, daylight, movement, or connection naturally strengthens your emotional resilience.
            </p>
          </div>
          <div className={`rounded-lg border px-4 py-2.5 shrink-0 ${stressBadgeColors}`}>
            <div className="text-xs font-semibold">{stressZone.label}</div>
            <div className="mt-0.5 font-mono text-xs tabular-nums">
              Stress Load Index: {stressZone.score}/100
            </div>
          </div>
        </div>

        {/* 5 Daily Habit Selectors */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="habit-sleep"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Sleep Rhythm
            </label>
            <select
              id="habit-sleep"
              value={habits.sleepPattern}
              onChange={(e) =>
                onUpdateHabits({
                  ...habits,
                  sleepPattern: e.target.value as LifestyleHabits['sleepPattern'],
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
            >
              <option value="broken-short">&lt;6 hrs / Broken</option>
              <option value="moderate">6–7 hrs / Mixed</option>
              <option value="restorative">7–9 hrs Restorative</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="habit-caffeine"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Caffeine / Stimulants
            </label>
            <select
              id="habit-caffeine"
              value={habits.caffeineTiming}
              onChange={(e) =>
                onUpdateHabits({
                  ...habits,
                  caffeineTiming: e.target.value as LifestyleHabits['caffeineTiming'],
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
            >
              <option value="late-high">Late / High intake</option>
              <option value="morning-moderate">Morning only</option>
              <option value="low-none">Low or none</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="habit-movement"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Movement &amp; Daylight
            </label>
            <select
              id="habit-movement"
              value={habits.movementLevel}
              onChange={(e) =>
                onUpdateHabits({
                  ...habits,
                  movementLevel: e.target.value as LifestyleHabits['movementLevel'],
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
            >
              <option value="sedentary">Mostly indoors / seated</option>
              <option value="light-walk">Light walking</option>
              <option value="regular">Regular activity</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="habit-screens"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Screen &amp; Feed Load
            </label>
            <select
              id="habit-screens"
              value={habits.screenLoad}
              onChange={(e) =>
                onUpdateHabits({
                  ...habits,
                  screenLoad: e.target.value as LifestyleHabits['screenLoad'],
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
            >
              <option value="heavy-night">Heavy / late-night feeds</option>
              <option value="moderate">Moderate daytime</option>
              <option value="low-mindful">Low / screen-free wind-down</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="habit-social"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Social Connection
            </label>
            <select
              id="habit-social"
              value={habits.socialConnection}
              onChange={(e) =>
                onUpdateHabits({
                  ...habits,
                  socialConnection: e.target.value as LifestyleHabits['socialConnection'],
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900"
            >
              <option value="isolated">Feeling isolated</option>
              <option value="mixed">Occasional contact</option>
              <option value="supported">Connected &amp; supported</option>
            </select>
          </div>
        </div>

        {/* Precautions & Improvements */}
        <div className="grid gap-6 md:grid-cols-2 pt-5 border-t border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Precautions for Your Current Zone
            </h3>
            <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
              {stressZone.precautions.map((item) => (
                <li key={item} className="leading-relaxed">
                  • {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Natural Improvements to Build Momentum
            </h3>
            <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
              {stressZone.improvements.map((item) => (
                <li key={item} className="leading-relaxed">
                  • {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Natural Recovery Foundations */}
        <div className="pt-5 border-t border-slate-100">
          <div className="text-xs font-medium text-slate-500 mb-3">
            Everyday Natural Recovery Foundations
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs text-slate-600">
            <div>
              <div className="font-semibold text-slate-900">Sunlight &amp; Fresh Air</div>
              <p className="mt-1 leading-relaxed">
                10 minutes of outdoor daylight anchors circadian hormones and lifts natural alertness.
              </p>
            </div>
            <div>
              <div className="font-semibold text-slate-900">Rhythmic Movement</div>
              <p className="mt-1 leading-relaxed">
                A brisk walk, gentle stretching, or dancing clears excess stress chemistry naturally.
              </p>
            </div>
            <div>
              <div className="font-semibold text-slate-900">Nourishment &amp; Hydration</div>
              <p className="mt-1 leading-relaxed">
                Steady water, whole foods, and earlier caffeine cutoffs smooth out sudden mood drops.
              </p>
            </div>
            <div>
              <div className="font-semibold text-slate-900">Warm Human Connection</div>
              <p className="mt-1 leading-relaxed">
                Even a brief, honest voice note or shared meal signals safety to your nervous system.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Time-of-Day Natural Calming & Thought-Distraction Sources */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5 text-teal-700" />
              <span>{timeGuide.label}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{timeGuide.windowLabel}</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
              Natural Ways to Calm Down &amp; Refresh Your Mind ({timeGuide.label})
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-3xl">
              {timeGuide.rhythmInsight} {timeGuide.calmingFocus}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('diversion')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <span>All diversions &amp; books</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-3">
          {timeGuide.alternativeSources.map((src) => {
            const tried = triedSources.includes(src.id);
            return (
              <div
                key={src.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-5"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-teal-800">{src.medium}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{src.duration}</span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold text-slate-900">
                    {src.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {src.whyItWorks}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-slate-700">
                    <span className="font-semibold text-slate-900">How to improvise: </span>
                    {src.improvisationTip}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleTriedSource(src.id)}
                  className={`mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    tried
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{tried ? 'Tried Today' : 'Mark as Tried'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-Column Preview: Matched Book & Latest Reflection */}
      <section className="grid gap-6 md:grid-cols-2">
        {matchedBook && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <BookOpen className="h-3.5 w-3.5 text-teal-700" />
                <span>Book Diversion for {currentStage.label}</span>
                <span aria-hidden="true">·</span>
                <span>{matchedBook.genre}</span>
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                {matchedBook.title}
              </h3>
              <p className="text-xs text-slate-500">
                by {matchedBook.author} · {matchedBook.readTimeNote}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {matchedBook.diversionBenefit}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Need: {matchedBook.emotionalNeed}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('diversion')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
              >
                <span>Open reading list</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <NotebookPen className="h-3.5 w-3.5 text-teal-700" />
              <span>Reflection Journal</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{journalEntries.length} saved entries</span>
            </div>
            {latestJournal ? (
              <>
                <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                  {latestJournal.title}
                </h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  {latestJournal.createdAt.slice(0, 10)} · Mood: {latestJournal.moodLabel}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 line-clamp-3">
                  {latestJournal.reflectionBody}
                </p>
              </>
            ) : (
              <>
                <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                  Start a quiet reflection note
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Use stage-matched prompts to untangle repeating thoughts and write down one small next step.
                </p>
              </>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Stored privately in your browser
            </span>
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              <span>Write in journal</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Privacy & Clinical Export Footer */}
      <footer className="space-y-3 pt-4 pb-4 border-t border-slate-200 text-xs text-slate-500">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="leading-relaxed">
            SelfTriage is a reflective wellness companion, not a medical diagnosis tool. Your records stay strictly on this device unless you choose to export or push a backup to your own Apple iCloud Drive or Google Drive.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={!hasCachedData}
              onClick={async () => {
                if (!hasCachedData) return;
                const today = new Date().toISOString().slice(0, 10);
                const summary = buildFormattedClinicalSummary({
                  exactAge,
                  currentStage,
                  genderLabel: genderGuide.label,
                  ethnicLabel: ethnicGuide.label,
                  stressZone,
                  moodLogs,
                  journalEntries,
                  latestTriage,
                  range: 'all',
                });
                if (!summary) return;
                const outcome = await exportOrShareFile({
                  content: summary,
                  filename: `selftriage-clinical-summary-${today}.txt`,
                  mimeType: 'text/plain;charset=utf-8',
                  title: 'SelfTriage Clinical Summary',
                });
                if (outcome !== 'cancelled') {
                  setFooterNotice(
                    outcome === 'shared'
                      ? 'Opened share sheet for summary (.txt)'
                      : outcome === 'copied'
                      ? 'Copied clinical summary to clipboard'
                      : 'Downloaded clinical summary (.txt)'
                  );
                  window.setTimeout(() => setFooterNotice(null), 2600);
                }
              }}
              title={
                hasCachedData
                  ? 'Export cached mood and journal summary'
                  : 'Log a mood or journal entry first to generate a clinical summary'
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5 text-teal-700" />
              <span>Export Summary</span>
            </button>
            <button
              type="button"
              disabled={!hasCachedData}
              onClick={async () => {
                if (!hasCachedData) return;
                const today = new Date().toISOString().slice(0, 10);
                const csv = buildClinicalCsv({
                  exactAge,
                  currentStage,
                  genderLabel: genderGuide.label,
                  ethnicLabel: ethnicGuide.label,
                  stressZone,
                  moodLogs,
                  journalEntries,
                  latestTriage,
                  range: 'all',
                });
                const outcome = await exportOrShareFile({
                  content: csv,
                  filename: `selftriage-mood-journal-export-${today}.csv`,
                  mimeType: 'text/csv;charset=utf-8',
                  title: 'SelfTriage Mood & Journal CSV',
                });
                if (outcome !== 'cancelled') {
                  setFooterNotice(
                    outcome === 'shared'
                      ? 'Opened share sheet for CSV (.csv)'
                      : outcome === 'copied'
                      ? 'Copied CSV data to clipboard'
                      : 'Downloaded spreadsheet CSV (.csv)'
                  );
                  window.setTimeout(() => setFooterNotice(null), 2600);
                }
              }}
              title={
                hasCachedData
                  ? 'Export cached mood and journal records as CSV'
                  : 'Log a mood or journal entry first to export CSV'
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-teal-700" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              disabled={!hasCachedData}
              onClick={async () => {
                if (!hasCachedData) return;
                const outcome = await onBackupToPersonalCloud();
                if (outcome !== 'cancelled') {
                  setFooterNotice(
                    outcome === 'shared'
                      ? 'Share sheet opened — save backup to iCloud Drive or Google Drive.'
                      : 'Backup file (.json) saved for iCloud Drive or Google Drive.'
                  );
                  window.setTimeout(() => setFooterNotice(null), 3200);
                }
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <CloudUpload className="h-3.5 w-3.5 text-teal-700" />
              <span>iCloud / Drive Backup</span>
            </button>
            <button
              type="button"
              onClick={() => setShowComplianceModal(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
              <span>Privacy &amp; Safety</span>
            </button>
            {hasCachedData && (
              <>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
                {!confirmClearData ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearData(true)}
                    className="hover:text-rose-700 underline underline-offset-2 whitespace-nowrap py-1"
                  >
                    Clear Local Data
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllData();
                        setConfirmClearData(false);
                        setFooterNotice('Cleared all on-device mood and journal data.');
                        window.setTimeout(() => setFooterNotice(null), 2600);
                      }}
                      className="font-semibold text-rose-700 underline underline-offset-2 whitespace-nowrap py-1"
                    >
                      Confirm Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearData(false)}
                      className="text-slate-600 hover:text-slate-900 whitespace-nowrap py-1"
                    >
                      Cancel
                    </button>
                  </span>
                )}
              </>
            )}
          </div>
        </div>
        {footerNotice && (
          <p role="status" className="text-xs font-medium text-teal-800">
            {footerNotice}
          </p>
        )}
      </footer>

      <AppStoreComplianceModal
        open={showComplianceModal}
        onClose={() => setShowComplianceModal(false)}
        onClearAllData={onClearAllData}
      />
    </div>
  );
}
