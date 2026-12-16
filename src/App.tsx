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
  mapAgeToStageId,
  STAGE_PROFILES,
} from './data/stageCatalog';
import {
  detectLocalRegion,
  exportPersonalCloudBackup,
  mergeById,
  type SelfTriagePersonalBackup,
} from './utils/personalCloudBackup';
import type {
  AgeBracketId,
  AppView,
  CuratedBook,
  EthnicBackgroundId,
  GenderIdentity,
  JournalEntry,
  LifestyleHabits,
  MoodLog,
  RegionId,
  TimeOfDay,
  TriageResult,
} from './types/triage';

const STORAGE_KEYS = {
  age: 'selftriage_age_v1',
  stage: 'selftriage_stage_v1',
  gender: 'selftriage_gender_v1',
  ethnic: 'selftriage_ethnic_v1',
  habits: 'selftriage_habits_v1',
  region: 'selftriage_region_v1',
  localArea: 'selftriage_local_area_v1',
  moods: 'selftriage_moods_v1',
  journals: 'selftriage_journals_v1',
  books: 'selftriage_saved_books_v1',
  triage: 'selftriage_latest_triage_v1',
  tried: 'selftriage_tried_sources_v1',
  theme: 'selftriage_display_theme_v1',
};

export type DisplayThemeMode = 'auto' | 'day' | 'night';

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
  const [themeMode, setThemeMode] = useState<DisplayThemeMode>(() =>
    readStorage<DisplayThemeMode>(STORAGE_KEYS.theme, 'auto')
  );

  const effectiveTheme: 'day' | 'night' =
    themeMode === 'auto'
      ? timeOfDay === 'night'
        ? 'night'
        : 'day'
      : themeMode;

  const [regionCode, setRegionCode] = useState<RegionId>(() =>
    readStorage<RegionId>(STORAGE_KEYS.region, detectLocalRegion())
  );
  const [localArea, setLocalArea] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.localArea, '')
  );

  // Strictly local-first: start empty unless real user entries were cached on this device
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>(() =>
    readStorage<MoodLog[]>(STORAGE_KEYS.moods, []).filter(
      (m) => !m.id.startsWith('mood-seed-')
    )
  );
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() =>
    readStorage<JournalEntry[]>(STORAGE_KEYS.journals, []).filter(
      (j) => !j.id.startsWith('jr-seed-')
    )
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
    window.localStorage.setItem(STORAGE_KEYS.region, JSON.stringify(regionCode));
  }, [regionCode]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.localArea,
      JSON.stringify(localArea)
    );
  }, [localArea]);

  useEffect(() => {
    if (moodLogs.length === 0) {
      window.localStorage.removeItem(STORAGE_KEYS.moods);
    } else {
      window.localStorage.setItem(STORAGE_KEYS.moods, JSON.stringify(moodLogs));
    }
  }, [moodLogs]);

  useEffect(() => {
    if (journalEntries.length === 0) {
      window.localStorage.removeItem(STORAGE_KEYS.journals);
    } else {
      window.localStorage.setItem(
        STORAGE_KEYS.journals,
        JSON.stringify(journalEntries)
      );
    }
  }, [journalEntries]);

  useEffect(() => {
    if (savedBooks.length === 0) {
      window.localStorage.removeItem(STORAGE_KEYS.books);
    } else {
      window.localStorage.setItem(STORAGE_KEYS.books, JSON.stringify(savedBooks));
    }
  }, [savedBooks]);

  useEffect(() => {
    if (!latestTriage) {
      window.localStorage.removeItem(STORAGE_KEYS.triage);
    } else {
      window.localStorage.setItem(
        STORAGE_KEYS.triage,
        JSON.stringify(latestTriage)
      );
    }
  }, [latestTriage]);

  useEffect(() => {
    if (triedSources.length === 0) {
      window.localStorage.removeItem(STORAGE_KEYS.tried);
    } else {
      window.localStorage.setItem(
        STORAGE_KEYS.tried,
        JSON.stringify(triedSources)
      );
    }
  }, [triedSources]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(themeMode));
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.dataset.theme = effectiveTheme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        effectiveTheme === 'night' ? '#14181c' : '#136B63'
      );
    }
  }, [effectiveTheme]);

  const handleToggleDisplayTheme = () => {
    setThemeMode((prev) => {
      if (prev === 'auto') {
        return effectiveTheme === 'night' ? 'day' : 'night';
      }
      if (prev === 'day') return 'night';
      return 'auto';
    });
  };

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

  const handleExportPersonalBackup = async () => {
    const payload: SelfTriagePersonalBackup = {
      schemaVersion: 1,
      app: 'SelfTriage',
      exportedAt: new Date().toISOString(),
      profile: {
        exactAge,
        stageId,
        gender,
        ethnicBackground,
        habits,
        regionCode,
        localArea,
      },
      moodLogs,
      journalEntries,
      savedBooks,
      latestTriage,
      triedSources,
    };
    return exportPersonalCloudBackup(payload);
  };

  const handleRestorePersonalBackup = (
    backup: SelfTriagePersonalBackup,
    mode: 'merge' | 'replace'
  ) => {
    if (mode === 'replace') {
      setExactAge(backup.profile.exactAge);
      setStageId(backup.profile.stageId);
      setGender(backup.profile.gender);
      setEthnicBackground(backup.profile.ethnicBackground);
      setHabits(backup.profile.habits);
      setRegionCode(backup.profile.regionCode);
      setLocalArea(backup.profile.localArea);
      setMoodLogs(backup.moodLogs);
      setJournalEntries(backup.journalEntries);
      setSavedBooks(backup.savedBooks);
      setLatestTriage(backup.latestTriage);
      setTriedSources(backup.triedSources);
    } else {
      setMoodLogs((prev) =>
        mergeById(prev, backup.moodLogs).sort((a, b) =>
          a.timestamp.localeCompare(b.timestamp)
        )
      );
      setJournalEntries((prev) =>
        mergeById(prev, backup.journalEntries).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        )
      );
      setSavedBooks((prev) => mergeById(prev, backup.savedBooks));
      setTriedSources((prev) =>
        Array.from(new Set([...prev, ...backup.triedSources]))
      );
      if (backup.latestTriage && !latestTriage) {
        setLatestTriage(backup.latestTriage);
      }
      if (!localArea && backup.profile.localArea) {
        setLocalArea(backup.profile.localArea);
      }
    }
  };

  const savedBookTitles = useMemo(
    () => savedBooks.map((b) => b.title),
    [savedBooks]
  );

  return (
    <div className="min-h-screen flex bg-[#F4F1EA] text-slate-900">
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
          themeMode={themeMode}
          effectiveTheme={effectiveTheme}
          onToggleTheme={handleToggleDisplayTheme}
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
              onBackupToPersonalCloud={handleExportPersonalBackup}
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
              regionCode={regionCode}
              onChangeRegion={setRegionCode}
              localArea={localArea}
              onChangeLocalArea={setLocalArea}
              moodLogs={moodLogs}
              journalEntries={journalEntries}
              latestTriage={latestTriage}
              onClearAllData={handleClearAllData}
              onBackupToPersonalCloud={handleExportPersonalBackup}
              onRestorePersonalBackup={handleRestorePersonalBackup}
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
