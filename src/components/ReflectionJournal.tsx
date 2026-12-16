import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { MOOD_LEVELS, STAGE_JOURNAL_PROMPTS } from '../data/stageCatalog';
import { exportOrShareFile } from '../utils/clinicalExport';
import { apiUrl } from '../utils/platform';
import type {
  JournalEntry,
  MoodScore,
  StageProfile,
  TimeOfDay,
} from '../types/triage';

interface ReflectionJournalProps {
  currentStage: StageProfile;
  timeOfDay: TimeOfDay;
  entries: JournalEntry[];
  onSaveEntry: (
    entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => JournalEntry;
  onDeleteEntry: (id: string) => void;
}

export function ReflectionJournal({
  currentStage,
  timeOfDay,
  entries,
  onSaveEntry,
  onDeleteEntry,
}: ReflectionJournalProps) {
  const stagePrompts = STAGE_JOURNAL_PROMPTS[currentStage.id];

  const [selectedId, setSelectedId] = useState<string | null>(
    entries[0]?.id ?? null
  );
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activeEntry = useMemo(
    () => entries.find((e) => e.id === selectedId) ?? null,
    [entries, selectedId]
  );

  const [title, setTitle] = useState<string>(activeEntry?.title ?? '');
  const [moodScore, setMoodScore] = useState<MoodScore>(
    activeEntry?.moodScore ?? 3
  );
  const [promptUsed, setPromptUsed] = useState<string>(
    activeEntry?.promptUsed ?? stagePrompts[0]
  );
  const [triggerText, setTriggerText] = useState<string>(
    activeEntry?.triggerText ?? ''
  );
  const [thoughtPattern, setThoughtPattern] = useState<string>(
    activeEntry?.thoughtPattern ?? ''
  );
  const [reflectionBody, setReflectionBody] = useState<string>(
    activeEntry?.reflectionBody ?? ''
  );
  const [nextDiversion, setNextDiversion] = useState<string>(
    activeEntry?.nextDiversion ?? ''
  );

  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [aiPromptLoading, setAiPromptLoading] = useState<boolean>(false);
  const [aiSuggestion, setAiSuggestion] = useState<{
    followUpQuestion: string;
    microDiversion: string;
  } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const loadEntryIntoEditor = (entry: JournalEntry | null) => {
    setAiSuggestion(null);
    setAiError(null);
    setSavedNotice(false);
    if (!entry) {
      setSelectedId(null);
      setTitle('');
      setMoodScore(3);
      setPromptUsed(stagePrompts[0]);
      setTriggerText('');
      setThoughtPattern('');
      setReflectionBody('');
      setNextDiversion('');
      return;
    }
    setSelectedId(entry.id);
    setTitle(entry.title);
    setMoodScore(entry.moodScore);
    setPromptUsed(entry.promptUsed);
    setTriggerText(entry.triggerText);
    setThoughtPattern(entry.thoughtPattern);
    setReflectionBody(entry.reflectionBody);
    setNextDiversion(entry.nextDiversion);
  };

  const filteredEntries = useMemo(() => {
    if (!searchQuery.trim()) return entries;
    const q = searchQuery.toLowerCase();
    return entries.filter((e) =>
      `${e.title} ${e.triggerText} ${e.thoughtPattern} ${e.reflectionBody}`
        .toLowerCase()
        .includes(q)
    );
  }, [entries, searchQuery]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const moodDef =
      MOOD_LEVELS.find((m) => m.score === moodScore) ?? MOOD_LEVELS[2];
    const saved = onSaveEntry(
      {
        title: title.trim() || 'Untitled reflection',
        moodScore,
        moodLabel: moodDef.label,
        stageId: currentStage.id,
        promptUsed,
        triggerText: triggerText.trim(),
        thoughtPattern: thoughtPattern.trim(),
        reflectionBody: reflectionBody.trim(),
        nextDiversion: nextDiversion.trim(),
      },
      selectedId ?? undefined
    );
    setSelectedId(saved.id);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleAskFollowUp = async () => {
    setAiPromptLoading(true);
    setAiError(null);
    try {
      const moodDef =
        MOOD_LEVELS.find((m) => m.score === moodScore) ?? MOOD_LEVELS[2];
      const combinedText = [triggerText, thoughtPattern, reflectionBody]
        .filter(Boolean)
        .join(' | ');
      const response = await fetch(apiUrl('/api/journal/prompt'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stageLabel: currentStage.label,
          hormonalContext: currentStage.hormonalContext,
          moodLabel: moodDef.label,
          currentText: combinedText,
          timeOfDay,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not load a gentle follow-up prompt.');
      }
      setAiSuggestion(data);
    } catch (err: unknown) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to reach prompt helper.'
      );
    } finally {
      setAiPromptLoading(false);
    }
  };

  const handleExportTxt = async () => {
    const content = entries
      .map(
        (e) =>
          `Date: ${e.createdAt.slice(0, 10)}\nTitle: ${e.title}\nMood: ${e.moodLabel} (${e.moodScore}/5)\nPrompt: ${e.promptUsed}\nTrigger: ${e.triggerText}\nThought Pattern: ${e.thoughtPattern}\nReflection: ${e.reflectionBody}\nNext Diversion: ${e.nextDiversion}\n----------------------------------------`
      )
      .join('\n\n');
    await exportOrShareFile({
      content: content || 'No journal entries yet.',
      filename: `selftriage-journal-${new Date().toISOString().slice(0, 10)}.txt`,
      mimeType: 'text/plain;charset=utf-8',
      title: 'SelfTriage Reflection Journal',
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      {/* Left Sidebar: Past Entries */}
      <aside className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-lg font-semibold text-slate-900">
            Journal Entries
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportTxt}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              title="Export entries as plain text"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={() => loadEntryIntoEditor(null)}
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-teal-700 px-3 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New</span>
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reflections..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white"
          />
        </div>

        {filteredEntries.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filteredEntries.map((entry) => {
              const isSelected = selectedId === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => loadEntryIntoEditor(entry)}
                  className={`w-full text-left py-3 px-2.5 rounded-lg transition-colors ${
                    isSelected ? 'bg-teal-50/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>{entry.moodLabel}</span>
                    <span className="font-mono tabular-nums">
                      {entry.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900 truncate">
                    {entry.title}
                  </div>
                  {entry.reflectionBody && (
                    <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                      {entry.reflectionBody}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-slate-500">
            No matching reflections yet. Start a new note on the right.
          </div>
        )}
      </aside>

      {/* Right Main Area: Interactive Reflection Composer */}
      <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
        {!selectedId && (
          <div className="relative h-36 w-full overflow-hidden bg-slate-100 border-b border-slate-200">
            <img
              src="/src/assets/images/botanical_reflection_journal_1795003595182.jpg"
              alt="Open minimalist notebook with fountain pen on stone surface"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/20 to-transparent" />
            <div className="absolute bottom-4 left-6 right-6 text-white">
              <div className="text-xs text-teal-100">
                Private Self-Reflection · {currentStage.label}
              </div>
              <div className="font-display text-lg font-semibold">
                Put circling thoughts onto paper so your mind can rest
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              {selectedId && activeEntry
                ? `Editing entry from ${activeEntry.createdAt.slice(0, 10)}`
                : 'New private reflection'}
            </div>
            {selectedId && (
              <button
                type="button"
                onClick={() => {
                  onDeleteEntry(selectedId);
                  loadEntryIntoEditor(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:text-rose-800"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Entry</span>
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="journal-title"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Entry Title
              </label>
              <input
                id="journal-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give this reflection a simple title..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="journal-mood"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Current Mood
              </label>
              <select
                id="journal-mood"
                value={moodScore}
                onChange={(e) => setMoodScore(Number(e.target.value) as MoodScore)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {MOOD_LEVELS.map((m) => (
                  <option key={m.score} value={m.score}>
                    {m.score} — {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Stage-Matched Prompts */}
          <div>
            <div className="text-xs font-medium text-slate-700 mb-2">
              Stage-Specific Prompts ({currentStage.label})
            </div>
            <div className="flex flex-wrap gap-2">
              {stagePrompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPromptUsed(p)}
                  className={`rounded-lg border px-3 py-1.5 text-left text-xs transition-colors ${
                    promptUsed === p
                      ? 'border-teal-700 bg-teal-50 text-teal-900 font-medium'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="journal-trigger"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                What triggered this feeling?
              </label>
              <input
                id="journal-trigger"
                type="text"
                value={triggerText}
                onChange={(e) => setTriggerText(e.target.value)}
                placeholder="e.g., poor sleep, hormonal dip, tough conversation..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="journal-thought"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                What thought kept repeating?
              </label>
              <input
                id="journal-thought"
                type="text"
                value={thoughtPattern}
                onChange={(e) => setThoughtPattern(e.target.value)}
                placeholder="e.g., I'm falling behind, what if something goes wrong..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="journal-body"
                className="text-xs font-medium text-slate-700"
              >
                Reflection ({promptUsed})
              </label>
              <button
                type="button"
                disabled={aiPromptLoading}
                onClick={() => void handleAskFollowUp()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {aiPromptLoading
                    ? 'Thinking of a gentle prompt...'
                    : 'Get gentle follow-up question'}
                </span>
              </button>
            </div>
            <textarea
              id="journal-body"
              rows={6}
              value={reflectionBody}
              onChange={(e) => setReflectionBody(e.target.value)}
              placeholder="Write freely in plain words—no judgment, no neatness required..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400"
            />
          </div>

          {aiError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-700 mt-0.5" />
              <span>{aiError}</span>
            </div>
          )}

          {aiSuggestion && (
            <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-4 space-y-2 text-sm">
              <div>
                <span className="text-xs font-semibold text-teal-900">
                  Gentle follow-up question:{' '}
                </span>
                <span className="text-slate-800">{aiSuggestion.followUpQuestion}</span>
              </div>
              <div>
                <span className="text-xs font-semibold text-teal-900">
                  5-minute diversion idea:{' '}
                </span>
                <span className="text-slate-700">{aiSuggestion.microDiversion}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setNextDiversion(aiSuggestion.microDiversion)
                }
                className="text-xs font-medium text-teal-800 underline"
              >
                Use this as my next diversion
              </button>
            </div>
          )}

          <div>
            <label
              htmlFor="journal-diversion"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              One small diversion or kindness to try next
            </label>
            <input
              id="journal-diversion"
              type="text"
              value={nextDiversion}
              onChange={(e) => setNextDiversion(e.target.value)}
              placeholder="e.g., 10-minute walk with an audiobook, warm tea, read 10 pages..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
            >
              {selectedId ? 'Update Reflection' : 'Save Reflection'}
            </button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700">
                <Check className="h-4 w-4" />
                Saved privately to journal
              </span>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
