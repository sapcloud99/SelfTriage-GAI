import { useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Moon,
  Search,
  Sun,
  Sunset,
} from 'lucide-react';
import {
  CURATED_BOOKS,
  CURATED_DIVERSIONS,
  GENDER_LENS_GUIDES,
  TIME_OF_DAY_GUIDES,
} from '../data/stageCatalog';
import type {
  CuratedBook,
  EthnicBackgroundId,
  GenderIdentity,
  StageProfile,
  TimeOfDay,
} from '../types/triage';

interface DiversionBooksViewProps {
  currentStage: StageProfile;
  gender: GenderIdentity;
  ethnicBackground: EthnicBackgroundId;
  timeOfDay: TimeOfDay;
  onChangeTimeOfDay: (time: TimeOfDay) => void;
  savedBooks: CuratedBook[];
  onToggleSaveBook: (book: Omit<CuratedBook, 'id'>) => void;
  triedSources: string[];
  onToggleTriedSource: (id: string) => void;
}

export function DiversionBooksView({
  currentStage,
  gender,
  ethnicBackground,
  timeOfDay,
  onChangeTimeOfDay,
  savedBooks,
  onToggleSaveBook,
  triedSources,
  onToggleTriedSource,
}: DiversionBooksViewProps) {
  const [stageOnly, setStageOnly] = useState<boolean>(true);
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [culturalOnly, setCulturalOnly] = useState<boolean>(false);
  const [needFilter, setNeedFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSavedOnly, setShowSavedOnly] = useState<boolean>(false);

  const timeGuide = TIME_OF_DAY_GUIDES[timeOfDay];

  const allDisplayBooks = useMemo(() => {
    const map = new Map<string, CuratedBook>();
    for (const b of CURATED_BOOKS) {
      map.set(b.title.toLowerCase(), b);
    }
    for (const b of savedBooks) {
      if (!map.has(b.title.toLowerCase())) {
        map.set(b.title.toLowerCase(), b);
      }
    }
    return Array.from(map.values());
  }, [savedBooks]);

  const savedTitles = useMemo(
    () => new Set(savedBooks.map((b) => b.title.toLowerCase())),
    [savedBooks]
  );

  const filteredBooks = useMemo(() => {
    const activeGender =
      genderFilter === 'mine' ? gender : genderFilter;
    return allDisplayBooks.filter((book) => {
      if (showSavedOnly && !savedTitles.has(book.title.toLowerCase())) {
        return false;
      }
      if (stageOnly && !book.stages.includes(currentStage.id)) {
        return false;
      }
      if (
        activeGender !== 'all' &&
        activeGender !== 'unspecified' &&
        book.genderFocus &&
        !book.genderFocus.includes(activeGender as GenderIdentity)
      ) {
        return false;
      }
      if (
        culturalOnly &&
        ethnicBackground !== 'unspecified' &&
        (!book.culturalFocus || !book.culturalFocus.includes(ethnicBackground))
      ) {
        return false;
      }
      if (needFilter !== 'all' && book.emotionalNeed !== needFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const haystack =
          `${book.title} ${book.author} ${book.summary} ${book.diversionBenefit}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    allDisplayBooks,
    showSavedOnly,
    savedTitles,
    stageOnly,
    currentStage.id,
    genderFilter,
    gender,
    culturalOnly,
    ethnicBackground,
    needFilter,
    searchQuery,
  ]);

  const filteredDiversions = useMemo(() => {
    return CURATED_DIVERSIONS.filter((div) => {
      const stageMatch = !stageOnly || div.stages.includes(currentStage.id);
      const timeMatch = div.bestTimes.includes(timeOfDay);
      return stageMatch && timeMatch;
    });
  }, [stageOnly, currentStage.id, timeOfDay]);

  return (
    <div className="space-y-8">
      {/* Calm Reading Sanctuary Hero */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[220px] bg-slate-100">
            <img
              src="/src/assets/images/calm_reading_sanctuary_1795003595821.jpg"
              alt="Sunlit minimalist reading nook with wooden shelves and linen chair"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{currentStage.label}</span>
                <span aria-hidden="true">·</span>
                <span>{currentStage.preferredReadingTone}</span>
              </div>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                Natural Recovery, Diversions &amp; Uplifting Reads
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Real recovery happens when you give your mind and body something restorative to move toward. Use natural sensory resets, movement, and inspiring books matched to your time of day to clear loops and rebuild energy.
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div
                className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1"
                role="group"
                aria-label="Filter by time of day"
              >
                {(
                  [
                    { id: 'morning', label: 'Morning / Day', icon: Sun },
                    { id: 'afternoon', label: 'Afternoon', icon: Sunset },
                    { id: 'night', label: 'Night', icon: Moon },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const active = timeOfDay === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onChangeTimeOfDay(t.id)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-teal-900 shadow-xs border border-slate-200/80'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStageOnly(!stageOnly)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    stageOnly
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {stageOnly ? `Stage: ${currentStage.label}` : 'Showing All Stages'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Time-of-Day Alternative Calming Sources */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5 text-teal-700" />
              <span>{timeGuide.label}</span>
              <span aria-hidden="true">·</span>
              <span>{timeGuide.windowLabel}</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
              Alternative Calming &amp; Distraction Sources for {timeGuide.label}
            </h2>
          </div>
          <p className="text-xs text-slate-500 max-w-md">
            {timeGuide.calmingFocus}
          </p>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {timeGuide.alternativeSources.map((src) => {
            const tried = triedSources.includes(src.id);
            return (
              <div
                key={src.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-5"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    <span className="font-medium text-teal-800">{src.medium}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{src.duration}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                    {src.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {src.whyItWorks}
                  </p>
                  <p className="mt-3 text-xs text-slate-700 leading-relaxed">
                    <span className="font-semibold text-slate-900">Improvise: </span>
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
                  <span>{tried ? 'Tried' : 'Mark as Tried'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Step-by-Step Quick Diversions */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Quick Grounding &amp; Thought Diversions ({timeGuide.label})
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Short sensory and movement resets filtered for {timeGuide.label.toLowerCase()}
          </p>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          {filteredDiversions.map((div) => {
            const tried = triedSources.includes(div.id);
            return (
              <div
                key={div.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {div.category} · {div.energyLevel}
                    </span>
                    <span className="font-mono tabular-nums">{div.duration}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                    {div.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600">{div.description}</p>
                  <ol className="mt-3 space-y-1 text-xs text-slate-700 list-decimal list-inside">
                    {div.steps.map((step) => (
                      <li key={step} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleTriedSource(div.id)}
                  className={`mt-4 self-start inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    tried
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{tried ? 'Completed' : 'Mark Tried'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Books Library */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between pb-5 border-b border-slate-100">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Books to Divert Thoughts &amp; Understand Your Stage
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Comforting fiction for gentle mental escape alongside clear developmental guides
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or author..."
                className="w-48 rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <select
              aria-label="Filter books by gender lens"
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
            >
              <option value="all">All Genders</option>
              {GENDER_LENS_GUIDES.filter((g) => g.id !== 'unspecified').map(
                (g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                )
              )}
            </select>

            <select
              aria-label="Filter books by emotional need"
              value={needFilter}
              onChange={(e) => setNeedFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
            >
              <option value="all">All Needs</option>
              <option value="Gentle Escapism">Gentle Escapism</option>
              <option value="Quiet Racing Thoughts">Quiet Racing Thoughts</option>
              <option value="Body & Hormonal Changes">Body &amp; Hormonal Changes</option>
              <option value="Navigating Transitions">Navigating Transitions</option>
            </select>

            {ethnicBackground !== 'unspecified' && (
              <button
                type="button"
                onClick={() => setCulturalOnly(!culturalOnly)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  culturalOnly
                    ? 'border-teal-700 bg-teal-50 text-teal-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>Cultural Match</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSavedOnly(!showSavedOnly)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                showSavedOnly
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span className="tabular-nums">Saved ({savedBooks.length})</span>
            </button>
          </div>
        </div>

        {filteredBooks.length > 0 ? (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredBooks.map((book) => {
              const isSaved = savedTitles.has(book.title.toLowerCase());
              return (
                <article
                  key={book.id}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="text-xs text-slate-500">
                      <span>{book.genre}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{book.emotionalNeed}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-900">
                      {book.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      by {book.author} · {book.readTimeNote}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                      {book.summary}
                    </p>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
                      <span className="font-semibold text-slate-900">
                        Why it diverts well:{' '}
                      </span>
                      {book.diversionBenefit}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleSaveBook(book)}
                    className={`mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      isSaved
                        ? 'border-teal-700 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        <span>In Reading List</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>Save to Reading List</span>
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 rounded-lg border border-dashed border-slate-200 py-10 px-4 text-center">
            <p className="text-sm font-medium text-slate-700">
              No books match your current filters
            </p>
            <button
              type="button"
              onClick={() => {
                setStageOnly(false);
                setNeedFilter('all');
                setSearchQuery('');
                setShowSavedOnly(false);
              }}
              className="mt-3 text-xs font-medium text-teal-700 hover:text-teal-800 underline"
            >
              Show all curated books
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
