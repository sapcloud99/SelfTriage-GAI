import type {
  AgeBracketId,
  CuratedBook,
  EthnicBackgroundId,
  GenderIdentity,
  JournalEntry,
  LifestyleHabits,
  MoodLog,
  RegionId,
  TriageResult,
} from '../types/triage';
import { exportOrShareFile, type ExportOutcome } from './clinicalExport';

export interface SelfTriagePersonalBackup {
  schemaVersion: 1;
  app: 'SelfTriage';
  exportedAt: string;
  profile: {
    exactAge: number;
    stageId: AgeBracketId;
    gender: GenderIdentity;
    ethnicBackground: EthnicBackgroundId;
    habits: LifestyleHabits;
    regionCode: RegionId;
    localArea: string;
  };
  moodLogs: MoodLog[];
  journalEntries: JournalEntry[];
  savedBooks: CuratedBook[];
  latestTriage: TriageResult | null;
  triedSources: string[];
}

export function detectDevicePlatform(): 'ios' | 'android' | 'desktop' {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent.toLowerCase();
  if (
    /iphone|ipad|ipod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  ) {
    return 'ios';
  }
  if (/android/.test(ua)) {
    return 'android';
  }
  return 'desktop';
}

export function detectLocalRegion(): RegionId {
  if (typeof Intl === 'undefined' && typeof navigator === 'undefined') {
    return 'us';
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const lang = (navigator.language || '').toUpperCase();

    if (tz.startsWith('Asia/Kolkata') || tz.startsWith('Asia/Calcutta') || lang.endsWith('-IN')) {
      return 'in';
    }
    if (tz.startsWith('Europe/London') || lang.endsWith('-GB')) {
      return 'uk';
    }
    if (tz.startsWith('Australia/') || lang.endsWith('-AU')) {
      return 'au';
    }
    if (
      tz.startsWith('America/Toronto') ||
      tz.startsWith('America/Vancouver') ||
      tz.startsWith('America/Edmonton') ||
      tz.startsWith('America/Winnipeg') ||
      tz.startsWith('America/Halifax') ||
      lang.endsWith('-CA')
    ) {
      return 'ca';
    }
    if (tz.startsWith('America/') || lang.endsWith('-US')) {
      return 'us';
    }
    return 'global';
  } catch {
    return 'us';
  }
}

/**
 * Exports a portable local backup file using the native iOS Share Sheet
 * (Save to Files -> iCloud Drive) or Android Share Sheet (Save to Google Drive),
 * without sending any user data to an application-hosted cloud server.
 */
export async function exportPersonalCloudBackup(
  payload: SelfTriagePersonalBackup
): Promise<ExportOutcome> {
  const today = new Date().toISOString().slice(0, 10);
  const content = JSON.stringify(payload, null, 2);
  return exportOrShareFile({
    content,
    filename: `selftriage-backup-${today}.json`,
    mimeType: 'application/json;charset=utf-8',
    title: 'SelfTriage Personal Backup (iCloud / Google Drive)',
  });
}

export function parsePersonalCloudBackup(
  rawText: string
): { ok: true; data: SelfTriagePersonalBackup } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawText) as Partial<SelfTriagePersonalBackup>;
    if (!parsed || typeof parsed !== 'object' || parsed.app !== 'SelfTriage') {
      return {
        ok: false,
        error: 'This file is not a recognized SelfTriage backup (.json).',
      };
    }

    const moodLogs = Array.isArray(parsed.moodLogs)
      ? parsed.moodLogs.filter(
          (m): m is MoodLog =>
            Boolean(m) &&
            typeof m.id === 'string' &&
            typeof m.dateISO === 'string' &&
            typeof m.moodScore === 'number'
        )
      : [];

    const journalEntries = Array.isArray(parsed.journalEntries)
      ? parsed.journalEntries.filter(
          (j): j is JournalEntry =>
            Boolean(j) &&
            typeof j.id === 'string' &&
            typeof j.title === 'string' &&
            typeof j.createdAt === 'string'
        )
      : [];

    const savedBooks = Array.isArray(parsed.savedBooks)
      ? parsed.savedBooks.filter(
          (b): b is CuratedBook =>
            Boolean(b) && typeof b.id === 'string' && typeof b.title === 'string'
        )
      : [];

    const triedSources = Array.isArray(parsed.triedSources)
      ? parsed.triedSources.filter((s): s is string => typeof s === 'string')
      : [];

    const validBackup: SelfTriagePersonalBackup = {
      schemaVersion: 1,
      app: 'SelfTriage',
      exportedAt:
        typeof parsed.exportedAt === 'string'
          ? parsed.exportedAt
          : new Date().toISOString(),
      profile: {
        exactAge:
          typeof parsed.profile?.exactAge === 'number'
            ? Math.min(95, Math.max(12, parsed.profile.exactAge))
            : 31,
        stageId: parsed.profile?.stageId ?? 'young-mid-adult',
        gender: parsed.profile?.gender ?? 'unspecified',
        ethnicBackground: parsed.profile?.ethnicBackground ?? 'unspecified',
        habits: parsed.profile?.habits ?? {
          sleepPattern: 'moderate',
          caffeineTiming: 'morning-moderate',
          movementLevel: 'light-walk',
          screenLoad: 'moderate',
          socialConnection: 'mixed',
        },
        regionCode: parsed.profile?.regionCode ?? detectLocalRegion(),
        localArea:
          typeof parsed.profile?.localArea === 'string'
            ? parsed.profile.localArea.slice(0, 80)
            : '',
      },
      moodLogs,
      journalEntries,
      savedBooks,
      latestTriage: parsed.latestTriage ?? null,
      triedSources,
    };

    return { ok: true, data: validBackup };
  } catch {
    return {
      ok: false,
      error: 'Could not read that backup file. Please select a valid SelfTriage .json backup.',
    };
  }
}

export function mergeById<T extends { id: string }>(
  existing: T[],
  incoming: T[]
): T[] {
  const map = new Map<string, T>();
  for (const item of existing) {
    map.set(item.id, item);
  }
  for (const item of incoming) {
    map.set(item.id, item);
  }
  return Array.from(map.values());
}
