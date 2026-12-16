import { useEffect, useMemo, useState } from 'react';
import { AdaptiveCheckIn } from './components/AdaptiveCheckIn';
import { DiversionBooksView } from './components/DiversionBooksView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineBanner } from './components/OfflineBanner';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ReflectionJournal } from './components/ReflectionJournal';
import { Sidebar } from './components/Sidebar';
import { SupportResourcesView } from './components/SupportResourcesView';
import { TopBar } from './components/TopBar';
import {
  CURATED_BOOKS,
  DEFAULT_LIFESTYLE_HABITS,
  detectCurrentTimeOfDay,
  evaluateStressZone,
  INITIAL_JOURNAL_ENTRIES,
  INITIAL_MOOD_LOGS,
  mapAgeToStageId,
  STAGE_PROFILES,
} from './data/stageCatalog';
import type {
  AgeBracketId,
  AppView,
  CuratedBook,
  EthnicBackgroundId,
  GenderIdentity,
  JournalEntry,
  LifestyleHabits,
  MoodLog,
  TimeOfDay,
  TriageResult,
} from './types/triage';

const STORAGE_KEYS = {
  age: 'selftriage_age_v1',
  stage: 'selftriage_stage_v1',
  gender: 'selftriage_gender_v1',
  ethnic: 'selftriage_ethnic_v1',
  habits: 'selftriage_habits_v1',
  moods: 'selftriage_moods_v1',
  journals: 'selftriage_journals_v1',
  books: 'selftriage_saved_books_v1',
  triage: 'selftriage_latest_triage_v1',
  tried: 'selftriage_tried_sources_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const [exactAge, setExactAge] = useState<number>(() =>
    readStorage<number>(STORAGE_KEYS.age, 31)
  );
  const [stageId, setStageId] = useState<AgeBracketId>(() =>
    readStorage<AgeBracketId>(STORAGE_KEYS.stage, 'young-mid-adult')
  );
  const [gender, setGender] = useState<GenderIdentity>(() =>
    readStorage<GenderIdentity>(STORAGE_KEYS.gender, 'unspecified')
  );
  const [ethnicBackground, setEthnicBackground] = useState<EthnicBackgroundId>(
    () => readStorage<EthnicBackgroundId>(STORAGE_KEYS.ethnic, 'unspecified')
  );
  const [habits, setHabits] = useState<LifestyleHabits>(() =>
    readStorage<LifestyleHabits>(STORAGE_KEYS.habits, DEFAULT_LIFESTYLE_HABITS)
  );
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() =>
    detectCurrentTimeOfDay()
  );

  const [moodLogs, setMoodLogs] = useState<MoodLog[]>(() =>
    readStorage<MoodLog[]>(STORAGE_KEYS.moods, INITIAL_MOOD_LOGS)
  );
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() =>
    readStorage<JournalEntry[]>(STORAGE_KEYS.journals, INITIAL_JOURNAL_ENTRIES)
  );
  const [savedBooks, setSavedBooks] = useState<CuratedBook[]>(() =>
    readStorage<CuratedBook[]>(STORAGE_KEYS.books, [])
  );
  const [latestTriage, setLatestTriage] = useState<TriageResult | null>(() =>
    readStorage<TriageResult | null>(STORAGE_KEYS.triage, null)
  );
  const [triedSources, setTriedSources] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.tried, [])
  );

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.age, JSON.stringify(exactAge));
  }, [exactAge]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.stage, JSON.stringify(stageId));
  }, [stageId]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.gender, JSON.stringify(gender));
  }, [gender]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.ethnic,
      JSON.stringify(ethnicBackground)
    );
  }, [ethnicBackground]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.habits, JSON.stringify(habits));
  }, [habits]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.moods, JSON.stringify(moodLogs));
  }, [moodLogs]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.journals,
      JSON.stringify(journalEntries)
    );
  }, [journalEntries]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.books, JSON.stringify(savedBooks));
  }, [savedBooks]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.triage,
      JSON.stringify(latestTriage)
    );
  }, [latestTriage]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.tried,
      JSON.stringify(triedSources)
    );
  }, [triedSources]);

  const handleChangeAge = (newAge: number) => {
    const clamped = Math.min(95, Math.max(12, newAge));
    setExactAge(clamped);
    if (stageId !== 'postpartum-perinatal') {
      setStageId(mapAgeToStageId(clamped));
    }
  };

  const currentStage = useMemo(
    () =>
      STAGE_PROFILES.find((s) => s.id === stageId) ?? STAGE_PROFILES[2],
    [stageId]
  );

  const stressZone = useMemo(
    () => evaluateStressZone(habits, moodLogs, exactAge, gender),
    [habits, moodLogs, exactAge, gender]
  );

  const handleAddMoodLog = (entry: Omit<MoodLog, 'id' | 'timestamp'>) => {
    const newLog: MoodLog = {
      ...entry,
      id: `mood-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    setMoodLogs((prev) => [...prev, newLog]);
  };

  const handleDeleteMoodLog = (id: string) => {
    setMoodLogs((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSaveJournalEntry = (
    data: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ): JournalEntry => {
    const now = new Date().toISOString();
    if (existingId) {
      let updatedEntry: JournalEntry | null = null;
      setJournalEntries((prev) =>
        prev.map((e) => {
          if (e.id === existingId) {
            updatedEntry = { ...e, ...data, updatedAt: now };
            return updatedEntry;
          }
          return e;
        })
      );
      return (
        updatedEntry ?? {
          ...data,
          id: existingId,
          createdAt: now,
          updatedAt: now,
        }
      );
    }

    const created: JournalEntry = {
      ...data,
      id: `jr-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    setJournalEntries((prev) => [created, ...prev]);
    return created;
  };

  const handleDeleteJournalEntry = (id: string) => {
    setJournalEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const handleToggleSaveBook = (book: Omit<CuratedBook, 'id'>) => {
    setSavedBooks((prev) => {
      const exists = prev.some(
        (b) => b.title.toLowerCase() === book.title.toLowerCase()
      );
      if (exists) {
        return prev.filter(
          (b) => b.title.toLowerCase() !== book.title.toLowerCase()
        );
      }
      return [
        {
          ...book,
          id: `book-${Date.now()}`,
        },
        ...prev,
      ];
    });
  };

  const handleToggleTriedSource = (id: string) => {
    setTriedSources((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveTriageToJournal = (result: TriageResult) => {
    const diversionList = result.diversions
      .map((d) => `${d.title} (${d.duration})`)
      .join(', ');
    handleSaveJournalEntry({
      title: result.summaryTitle,
      moodScore: 3,
      moodLabel: 'Unsettled',
      stageId: result.stageId,
      promptUsed: `Self-Triage (${result.hormonalContext})`,
      triggerText: result.focusArea,
      thoughtPattern: result.emotionalTheme,
      reflectionBody: result.stageInsight,
      nextDiversion: diversionList,
    });
  };

  const handleClearAllData = () => {
    setMoodLogs([]);
    setJournalEntries([]);
    setSavedBooks([]);
    setLatestTriage(null);
    setTriedSources([]);
  };

  const handleRestoreSampleData = () => {
    setMoodLogs(INITIAL_MOOD_LOGS);
    setJournalEntries(INITIAL_JOURNAL_ENTRIES);
    setTriedSources([]);
  };

  const savedBookTitles = useMemo(
    () => savedBooks.map((b) => b.title),
    [savedBooks]
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8F9] text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        exactAge={exactAge}
        onChangeAge={handleChangeAge}
        currentStage={currentStage}
        allStages={STAGE_PROFILES}
        onChangeStage={setStageId}
        gender={gender}
        onChangeGender={setGender}
        ethnicBackground={ethnicBackground}
        onChangeEthnicBackground={setEthnicBackground}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onStartCheckIn={() => setActiveView('checkin')}
          onOpenQuickMood={() => setActiveView('overview')}
        />

        <OfflineBanner />

        <main className="flex-1 px-4 pt-6 pb-24 sm:px-8 sm:pt-8 lg:pb-8 max-w-6xl w-full mx-auto">
          {activeView === 'overview' && (
            <OverviewDashboard
              exactAge={exactAge}
              currentStage={currentStage}
              gender={gender}
              ethnicBackground={ethnicBackground}
              habits={habits}
              onUpdateHabits={setHabits}
              stressZone={stressZone}
              timeOfDay={timeOfDay}
              onChangeTimeOfDay={setTimeOfDay}
              moodLogs={moodLogs}
              onAddMoodLog={handleAddMoodLog}
              onDeleteMoodLog={handleDeleteMoodLog}
              journalEntries={journalEntries}
              latestTriage={latestTriage}
              recommendedBooks={CURATED_BOOKS}
              triedSources={triedSources}
              onToggleTriedSource={handleToggleTriedSource}
              onNavigate={setActiveView}
              onClearAllData={handleClearAllData}
              onRestoreSampleData={handleRestoreSampleData}
            />
          )}

          {activeView === 'checkin' && (
            <AdaptiveCheckIn
              exactAge={exactAge}
              onChangeAge={handleChangeAge}
              currentStage={currentStage}
              onChangeStage={setStageId}
              gender={gender}
              onChangeGender={setGender}
              ethnicBackground={ethnicBackground}
              onChangeEthnicBackground={setEthnicBackground}
              habits={habits}
              stressZone={stressZone}
              timeOfDay={timeOfDay}
              onChangeTimeOfDay={setTimeOfDay}
              latestTriage={latestTriage}
              onSaveTriageResult={setLatestTriage}
              onSaveSummaryToJournal={handleSaveTriageToJournal}
              savedBookTitles={savedBookTitles}
              onToggleSaveBook={handleToggleSaveBook}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'diversion' && (
            <DiversionBooksView
              currentStage={currentStage}
              gender={gender}
              ethnicBackground={ethnicBackground}
              timeOfDay={timeOfDay}
              onChangeTimeOfDay={setTimeOfDay}
              savedBooks={savedBooks}
              onToggleSaveBook={handleToggleSaveBook}
              triedSources={triedSources}
              onToggleTriedSource={handleToggleTriedSource}
            />
          )}

          {activeView === 'journal' && (
            <ReflectionJournal
              currentStage={currentStage}
              timeOfDay={timeOfDay}
              entries={journalEntries}
              onSaveEntry={handleSaveJournalEntry}
              onDeleteEntry={handleDeleteJournalEntry}
            />
          )}

          {activeView === 'resources' && (
            <SupportResourcesView
              exactAge={exactAge}
              currentStage={currentStage}
              gender={gender}
              ethnicBackground={ethnicBackground}
              stressZone={stressZone}
              moodLogs={moodLogs}
              journalEntries={journalEntries}
              latestTriage={latestTriage}
            />
          )}
        </main>
      </div>

      <MobileBottomNav
        activeView={activeView}
        onSelectView={setActiveView}
      />
    </div>
  );
}
