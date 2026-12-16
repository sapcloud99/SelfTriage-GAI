import type { StressZoneAssessment } from '../data/stageCatalog';
import type {
  JournalEntry,
  MoodLog,
  StageProfile,
  TimeOfDay,
  TriageResult,
} from '../types/triage';
import { copyTextSafely, isMobileTouchDevice } from './platform';

export type ExportRange = '7d' | '30d' | 'all';

export interface ClinicalExportInput {
  exactAge: number;
  currentStage: StageProfile;
  genderLabel: string;
  ethnicLabel: string;
  stressZone: StressZoneAssessment;
  moodLogs: MoodLog[];
  journalEntries: JournalEntry[];
  latestTriage: TriageResult | null;
  questionsToAsk?: string[];
  range?: ExportRange;
  includeMoods?: boolean;
  includeJournals?: boolean;
}

function getCutoffDateISO(range: ExportRange): string | null {
  if (range === 'all') return null;
  const days = range === '7d' ? 7 : 30;
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - (days - 1));
  return d.toISOString().slice(0, 10);
}

function formatTimeOfDay(time?: TimeOfDay): string {
  if (time === 'morning') return 'Morning / Day';
  if (time === 'afternoon') return 'Afternoon';
  if (time === 'night') return 'Night';
  return 'Not specified';
}

export function filterRecordsByRange(
  moodLogs: MoodLog[],
  journalEntries: JournalEntry[],
  range: ExportRange
): { moods: MoodLog[]; journals: JournalEntry[] } {
  const cutoff = getCutoffDateISO(range);
  const sortedMoods = [...moodLogs].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  );
  const sortedJournals = [...journalEntries].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );

  if (!cutoff) {
    return { moods: sortedMoods, journals: sortedJournals };
  }

  return {
    moods: sortedMoods.filter((m) => m.dateISO >= cutoff),
    journals: sortedJournals.filter((j) => j.createdAt.slice(0, 10) >= cutoff),
  };
}

export function hasClinicalExportData(
  moodLogs: MoodLog[],
  journalEntries: JournalEntry[],
  latestTriage: TriageResult | null
): boolean {
  return (
    moodLogs.length > 0 ||
    journalEntries.length > 0 ||
    Boolean(latestTriage)
  );
}

export function buildFormattedClinicalSummary(input: ClinicalExportInput): string {
  if (
    !hasClinicalExportData(
      input.moodLogs,
      input.journalEntries,
      input.latestTriage
    )
  ) {
    return '';
  }

  const range = input.range ?? 'all';
  const includeMoods = input.includeMoods ?? true;
  const includeJournals = input.includeJournals ?? true;
  const { moods, journals } = filterRecordsByRange(
    input.moodLogs,
    input.journalEntries,
    range
  );

  const rangeLabel =
    range === '7d'
      ? 'Last 7 Days'
      : range === '30d'
      ? 'Last 30 Days'
      : 'All Recorded History';

  const generatedDate = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    '====================================================================',
    'SELFTRIAGE — HEALTHCARE PROFESSIONAL VISIT SUMMARY',
    '====================================================================',
    `Generated: ${generatedDate} | Period Covered: ${rangeLabel}`,
    'Note: Self-reported wellness tracking log (non-diagnostic).',
    '',
    '1. PERSONAL & DEVELOPMENTAL CONTEXT',
    '--------------------------------------------------------------------',
    `Exact Age: ${input.exactAge}`,
    `Developmental Stage: ${input.currentStage.label} (Ages ${input.currentStage.ageRange})`,
    `Hormonal / Biological Context: ${input.currentStage.hormonalContext}`,
    `Gender Lens: ${input.genderLabel}`,
    `Cultural / Ethnic Context: ${input.ethnicLabel}`,
    `Current Stress Zone: ${input.stressZone.label} (Load Index: ${input.stressZone.score}/100)`,
    `Active Precautions: ${input.stressZone.precautions.join(' | ')}`,
  ];

  if (input.latestTriage) {
    lines.push(
      '',
      '2. LATEST SELF-TRIAGE CHECK-IN',
      '--------------------------------------------------------------------',
      `Date: ${input.latestTriage.createdAt.slice(0, 10)} (${formatTimeOfDay(input.latestTriage.timeOfDay)})`,
      `Summary: ${input.latestTriage.summaryTitle}`,
      `Emotional Theme: ${input.latestTriage.emotionalTheme}`,
      `Primary Focus: ${input.latestTriage.focusArea}`,
      `Urgency Flag: ${input.latestTriage.urgencyLevel.toUpperCase()}`,
      `Stage Insight: ${input.latestTriage.stageInsight}`
    );
  }

  if (includeMoods) {
    lines.push(
      '',
      `3. MOOD & ENERGY LOGS (${moods.length} ${moods.length === 1 ? 'entry' : 'entries'})`,
      '--------------------------------------------------------------------'
    );

    if (moods.length === 0) {
      lines.push('No mood logs recorded in this timeframe.');
    } else {
      const avgMood = (
        moods.reduce((sum, m) => sum + m.moodScore, 0) / moods.length
      ).toFixed(1);
      const avgEnergy = (
        moods.reduce((sum, m) => sum + m.energyScore, 0) / moods.length
      ).toFixed(1);
      const triggers = Array.from(new Set(moods.map((m) => m.triggerTag))).join(
        ', '
      );

      lines.push(
        `Average Mood: ${avgMood}/5 | Average Physical Energy: ${avgEnergy}/5`,
        `Recurring Triggers: ${triggers}`,
        ''
      );

      for (const m of moods) {
        const notePart = m.shortNote ? ` | Note: ${m.shortNote}` : '';
        lines.push(
          `• ${m.dateISO} (${formatTimeOfDay(m.timeOfDay)}) — Mood ${m.moodScore}/5 (${m.moodLabel}), Energy ${m.energyScore}/5 | Trigger: ${m.triggerTag}${notePart}`
        );
      }
    }
  }

  if (includeJournals) {
    lines.push(
      '',
      `4. REFLECTION JOURNAL ENTRIES (${journals.length} ${journals.length === 1 ? 'entry' : 'entries'})`,
      '--------------------------------------------------------------------'
    );

    if (journals.length === 0) {
      lines.push('No journal entries recorded in this timeframe.');
    } else {
      for (const j of journals) {
        lines.push(
          `• [${j.createdAt.slice(0, 10)}] ${j.title} — Mood: ${j.moodLabel} (${j.moodScore}/5)`
        );
        if (j.triggerText) lines.push(`  Trigger: ${j.triggerText}`);
        if (j.thoughtPattern) lines.push(`  Thought Pattern: ${j.thoughtPattern}`);
        if (j.reflectionBody) lines.push(`  Reflection: ${j.reflectionBody}`);
        if (j.nextDiversion) lines.push(`  Helpful Diversion / Next Step: ${j.nextDiversion}`);
        lines.push('');
      }
    }
  }

  if (input.questionsToAsk && input.questionsToAsk.length > 0) {
    lines.push(
      '5. QUESTIONS TO DISCUSS AT VISIT',
      '--------------------------------------------------------------------',
      ...input.questionsToAsk.map((q) => `- ${q}`)
    );
  }

  return lines.join('\n').trim() + '\n';
}

function escapeCsvCell(raw: string | number | undefined | null): string {
  const str = raw == null ? '' : String(raw);
  // Prevent CSV formula injection in spreadsheet apps
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function buildClinicalCsv(input: ClinicalExportInput): string {
  const range = input.range ?? 'all';
  const includeMoods = input.includeMoods ?? true;
  const includeJournals = input.includeJournals ?? true;
  const { moods, journals } = filterRecordsByRange(
    input.moodLogs,
    input.journalEntries,
    range
  );

  const headers = [
    'Record Type',
    'Date',
    'Time of Day',
    'Mood Score (1-5)',
    'Mood Label',
    'Energy Score (1-5)',
    'Trigger / Focus',
    'Title / Prompt',
    'Thought Pattern',
    'Notes / Reflection',
    'Next Diversion / Action',
    'Age',
    'Developmental Stage',
    'Stress Zone',
  ];

  const rows: string[][] = [];

  if (includeMoods) {
    for (const m of moods) {
      rows.push([
        'Mood Log',
        m.dateISO,
        formatTimeOfDay(m.timeOfDay),
        String(m.moodScore),
        m.moodLabel,
        String(m.energyScore),
        m.triggerTag,
        '',
        '',
        m.shortNote ?? '',
        '',
        String(input.exactAge),
        input.currentStage.label,
        `${input.stressZone.label} (${input.stressZone.score}/100)`,
      ]);
    }
  }

  if (includeJournals) {
    for (const j of journals) {
      rows.push([
        'Journal Entry',
        j.createdAt.slice(0, 10),
        '',
        String(j.moodScore),
        j.moodLabel,
        '',
        j.triggerText,
        j.title,
        j.thoughtPattern,
        j.reflectionBody,
        j.nextDiversion,
        String(input.exactAge),
        input.currentStage.label,
        `${input.stressZone.label} (${input.stressZone.score}/100)`,
      ]);
    }
  }

  // Sort combined records chronologically by Date (column index 1)
  rows.sort((a, b) => a[1].localeCompare(b[1]));

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  // Include UTF-8 BOM so Excel/Numbers opens international characters cleanly
  return '\uFEFF' + csvLines.join('\r\n') + '\r\n';
}

export type ExportOutcome = 'shared' | 'downloaded' | 'copied' | 'cancelled';

export interface ExportFileOptions {
  content: string;
  filename: string;
  mimeType: string;
  title?: string;
}

/**
 * Cross-platform file export compatible with iOS App Store (WKWebView),
 * Android Play Store (TWA/WebView), iOS/Android PWAs, and desktop browsers.
 * Uses the native OS Share Sheet on mobile/touch shells (so users can save to
 * Apple Files, Google Drive, Mail, AirDrop, or print) and safe Blob download on desktop.
 */
export async function exportOrShareFile({
  content,
  filename,
  mimeType,
  title = 'SelfTriage Clinical Export',
}: ExportFileOptions): Promise<ExportOutcome> {
  const preferNativeShare = isMobileTouchDevice();

  if (preferNativeShare && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const baseMime = mimeType.split(';')[0] || 'text/plain';

    // 1. Try native file sharing (iOS 15+, Android Chrome/WebView)
    if (typeof File !== 'undefined' && typeof navigator.canShare === 'function') {
      try {
        const file = new File([content], filename, { type: baseMime });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ title, files: [file] });
          return 'shared';
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') {
          return 'cancelled';
        }
      }
    }

    // 2. For plain text summaries on older mobile WebViews, share text directly
    if (baseMime === 'text/plain') {
      try {
        await navigator.share({ title, text: content });
        return 'shared';
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') {
          return 'cancelled';
        }
      }
    }
  }

  // 3. Standard browser download with delayed URL revocation (prevents Safari truncation)
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    return 'downloaded';
  } catch {
    // 4. Final fallback: copy to clipboard so the user never loses access to their export
    const copied = await copyTextSafely(content);
    return copied ? 'copied' : 'cancelled';
  }
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  void exportOrShareFile({ content, filename, mimeType });
}

