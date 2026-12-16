import { useMemo, useRef, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HeartHandshake,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AppStoreComplianceModal } from './AppStoreComplianceModal';
import {
  ETHNIC_CONTEXT_GUIDES,
  GENDER_LENS_GUIDES,
  LOCAL_FREE_MOOD_RESOURCES,
  REGION_OPTIONS,
  SUPPORT_RESOURCES,
  type StressZoneAssessment,
} from '../data/stageCatalog';
import {
  buildClinicalCsv,
  buildFormattedClinicalSummary,
  exportOrShareFile,
  filterRecordsByRange,
  hasClinicalExportData,
  type ExportOutcome,
  type ExportRange,
} from '../utils/clinicalExport';
import {
  detectDevicePlatform,
  parsePersonalCloudBackup,
  type SelfTriagePersonalBackup,
} from '../utils/personalCloudBackup';
import { copyTextSafely } from '../utils/platform';
import type {
  EthnicBackgroundId,
  GenderIdentity,
  JournalEntry,
  LocalMoodResourceCategory,
  MoodLog,
  RegionId,
  StageProfile,
  TriageResult,
} from '../types/triage';

interface SupportResourcesViewProps {
  exactAge: number;
  currentStage: StageProfile;
  gender: GenderIdentity;
  ethnicBackground: EthnicBackgroundId;
  stressZone: StressZoneAssessment;
  regionCode: RegionId;
  onChangeRegion: (region: RegionId) => void;
  localArea: string;
  onChangeLocalArea: (area: string) => void;
  moodLogs: MoodLog[];
  journalEntries: JournalEntry[];
  latestTriage: TriageResult | null;
  onClearAllData: () => void;
  onBackupToPersonalCloud: () => Promise<ExportOutcome>;
  onRestorePersonalBackup: (
    backup: SelfTriagePersonalBackup,
    mode: 'merge' | 'replace'
  ) => void;
}

const STAGE_VISIT_QUESTIONS: Record<StageProfile['id'], string[]> = {
  'early-teen': [
    'Could growth or sleep timing be affecting my daytime focus and mood?',
    'What natural daily coping tools work best for school or social stress at my age?',
  ],
  'late-teen-young-adult': [
    'Are my mood dips linked to sleep patterns, iron/thyroid levels, or cycle timing?',
    'What free campus or community support options fit my weekly routine?',
  ],
  'young-mid-adult': [
    'Notice my mood logs peak or dip at specific times—could cycle shifts or chronic stress be a factor?',
    'What realistic daily recovery habits or medical checks should we explore first?',
  ],
  'postpartum-perinatal': [
    'I am experiencing heavy exhaustion or intrusive thoughts—what perinatal-safe support options exist?',
    'Can we check thyroid, ferritin, and postpartum mood screening together?',
  ],
  'midlife-transition': [
    'Could perimenopausal or midlife hormonal shifts explain my night wakeups, brain fog, or sudden anxiety?',
    'What natural or clinical options support both mood and restorative sleep?',
  ],
  'older-adult': [
    'Could any current medications or sleep changes be lowering my daytime mood?',
    'Are there free local community, walking, or peer groups suited to this stage?',
  ],
};

const MOOD_RESOURCE_CATEGORIES: Array<'All' | LocalMoodResourceCategory> = [
  'All',
  'Outdoor & Nature',
  'Public Library & Media',
  'Free Peer Community',
  'Free Guided Wellness',
];

export function SupportResourcesView({
  exactAge,
  currentStage,
  gender,
  ethnicBackground,
  stressZone,
  regionCode,
  onChangeRegion,
  localArea,
  onChangeLocalArea,
  moodLogs,
  journalEntries,
  latestTriage,
  onClearAllData,
  onBackupToPersonalCloud,
  onRestorePersonalBackup,
}: SupportResourcesViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | LocalMoodResourceCategory
  >('All');
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [exportRange, setExportRange] = useState<ExportRange>('30d');
  const [includeMoods, setIncludeMoods] = useState<boolean>(true);
  const [includeJournals, setIncludeJournals] = useState<boolean>(true);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [pendingBackup, setPendingBackup] =
    useState<SelfTriagePersonalBackup | null>(null);
  const [showComplianceModal, setShowComplianceModal] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const devicePlatform = useMemo(() => detectDevicePlatform(), []);
  const activeRegionMeta =
    REGION_OPTIONS.find((r) => r.id === regionCode) ?? REGION_OPTIONS[0];

  const regionalFreeMoodResources = useMemo(() => {
    return LOCAL_FREE_MOOD_RESOURCES.filter((item) => {
      const regionOk =
        item.regions.includes('all') || item.regions.includes(regionCode);
      const stageOk =
        item.stages.includes('all') || item.stages.includes(currentStage.id);
      const categoryOk =
        selectedCategory === 'All' || item.category === selectedCategory;
      return regionOk && stageOk && categoryOk;
    });
  }, [regionCode, currentStage.id, selectedCategory]);

  const regionalHelplines = useMemo(() => {
    return SUPPORT_RESOURCES.filter((r) => {
      const regionOk =
        r.regionCodes.includes('all') || r.regionCodes.includes(regionCode);
      const stageOk =
        r.stages.includes('all') || r.stages.includes(currentStage.id);
      const genderOk =
        !r.genderFocus ||
        gender === 'unspecified' ||
        r.genderFocus.includes(gender);
      const culturalOk =
        !r.culturalFocus ||
        ethnicBackground === 'unspecified' ||
        r.culturalFocus.includes(ethnicBackground);
      return regionOk && stageOk && genderOk && culturalOk;
    });
  }, [regionCode, currentStage.id, gender, ethnicBackground]);

  const genderGuide =
    GENDER_LENS_GUIDES.find((g) => g.id === gender) ?? GENDER_LENS_GUIDES[3];
  const ethnicGuide =
    ETHNIC_CONTEXT_GUIDES.find((e) => e.id === ethnicBackground) ??
    ETHNIC_CONTEXT_GUIDES[0];

  const questionsToAsk = STAGE_VISIT_QUESTIONS[currentStage.id];

  const hasCachedClinicalData = useMemo(
    () => hasClinicalExportData(moodLogs, journalEntries, latestTriage),
    [moodLogs, journalEntries, latestTriage]
  );

  const filteredCounts = useMemo(() => {
    const { moods, journals } = filterRecordsByRange(
      moodLogs,
      journalEntries,
      exportRange
    );
    return { moods: moods.length, journals: journals.length };
  }, [moodLogs, journalEntries, exportRange]);

  const exportInput = useMemo(
    () => ({
      exactAge,
      currentStage,
      genderLabel: genderGuide.label,
      ethnicLabel: ethnicGuide.label,
      stressZone,
      moodLogs,
      journalEntries,
      latestTriage,
      questionsToAsk,
      range: exportRange,
      includeMoods,
      includeJournals,
    }),
    [
      exactAge,
      currentStage,
      genderGuide.label,
      ethnicGuide.label,
      stressZone,
      moodLogs,
      journalEntries,
      latestTriage,
      questionsToAsk,
      exportRange,
      includeMoods,
      includeJournals,
    ]
  );

  const visitSummaryText = useMemo(
    () => buildFormattedClinicalSummary(exportInput),
    [exportInput]
  );

  const showExportFeedback = (msg: string) => {
    setExportNotice(msg);
    window.setTimeout(() => setExportNotice(null), 2800);
  };

  const showBackupFeedback = (msg: string) => {
    setBackupError(null);
    setBackupNotice(msg);
    window.setTimeout(() => setBackupNotice(null), 3500);
  };

  const handleCopySummary = async () => {
    if (!hasCachedClinicalData || !visitSummaryText) return;
    const ok = await copyTextSafely(visitSummaryText);
    if (ok) {
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
    }
  };

  const handleDownloadSummary = async () => {
    if (!hasCachedClinicalData || !visitSummaryText) return;
    const today = new Date().toISOString().slice(0, 10);
    const outcome = await exportOrShareFile({
      content: visitSummaryText,
      filename: `selftriage-clinical-summary-${today}.txt`,
      mimeType: 'text/plain;charset=utf-8',
      title: 'SelfTriage Clinical Visit Summary',
    });
    if (outcome === 'shared') {
      showExportFeedback('Opened share sheet for clinical summary (.txt)');
    } else if (outcome === 'downloaded') {
      showExportFeedback('Downloaded formatted clinical summary (.txt)');
    } else if (outcome === 'copied') {
      showExportFeedback('Copied clinical summary to clipboard');
    }
  };

  const handleDownloadCsv = async () => {
    if (!hasCachedClinicalData) return;
    const today = new Date().toISOString().slice(0, 10);
    const csv = buildClinicalCsv(exportInput);
    const outcome = await exportOrShareFile({
      content: csv,
      filename: `selftriage-mood-journal-export-${today}.csv`,
      mimeType: 'text/csv;charset=utf-8',
      title: 'SelfTriage Mood & Journal CSV Export',
    });
    if (outcome === 'shared') {
      showExportFeedback('Opened share sheet for spreadsheet CSV (.csv)');
    } else if (outcome === 'downloaded') {
      showExportFeedback('Downloaded spreadsheet CSV (.csv)');
    } else if (outcome === 'copied') {
      showExportFeedback('Copied CSV data to clipboard');
    }
  };

  const handlePushToPersonalCloud = async () => {
    setBackupError(null);
    const outcome = await onBackupToPersonalCloud();
    if (outcome === 'shared') {
      showBackupFeedback(
        devicePlatform === 'ios'
          ? 'Share sheet opened — tap "Save to Files" -> iCloud Drive.'
          : devicePlatform === 'android'
          ? 'Share sheet opened — tap "Save to Drive" (Google Drive).'
          : 'Share sheet opened for your personal backup file.'
      );
    } else if (outcome === 'downloaded') {
      showBackupFeedback(
        'Backup file (.json) saved — move it to iCloud Drive or Google Drive anytime.'
      );
    } else if (outcome === 'copied') {
      showBackupFeedback('Backup JSON copied to clipboard.');
    }
  };

  const handleSelectBackupFile = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parsePersonalCloudBackup(text);
      if (!parsed.ok) {
        setBackupError(parsed.error);
        setPendingBackup(null);
        return;
      }
      setBackupError(null);
      setPendingBackup(parsed.data);
    } catch {
      setBackupError('Unable to read the selected file.');
      setPendingBackup(null);
    }
  };

  const trimmedArea = localArea.trim();
  const areaLookupLinks = useMemo(() => {
    if (!trimmedArea) return [];
    const encodedArea = encodeURIComponent(
      `${trimmedArea} ${activeRegionMeta.label}`
    );
    return [
      {
        label: `Free Public Libraries near ${trimmedArea}`,
        href: `https://www.google.com/maps/search/${encodeURIComponent(`public library near ${trimmedArea}`)}`,
      },
      {
        label: `Free Parks & Walking Trails near ${trimmedArea}`,
        href: `https://www.google.com/maps/search/${encodeURIComponent(`public park walking trail near ${trimmedArea}`)}`,
      },
      {
        label: `Free Community Centers & Gardens`,
        href: `https://www.google.com/maps/search/${encodeURIComponent(`free community center botanical garden near ${trimmedArea}`)}`,
      },
      {
        label: `Free Local Support Groups (${activeRegionMeta.shortLabel})`,
        href: `https://www.google.com/search?q=${encodeURIComponent('free local mental wellness peer support group ')}${encodedArea}`,
      },
    ];
  }, [trimmedArea, activeRegionMeta.label, activeRegionMeta.shortLabel]);

  const personalCloudButtonLabel =
    devicePlatform === 'ios'
      ? 'Push Backup to iCloud Drive'
      : devicePlatform === 'android'
      ? 'Push Backup to Google Drive'
      : 'Save Backup (iCloud / Google Drive)';

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Calm Header Banner */}
      <section className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-900">
        <img
          src="/src/assets/images/horizon_grounding_abstract_1795003596201.jpg"
          alt="Calm coastal horizon"
          referrerPolicy="no-referrer"
          className="h-48 w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-slate-900/20" />
        <div className="absolute bottom-6 left-6 right-6 text-white">
          <div className="flex items-center gap-2 text-xs font-medium text-teal-200">
            <HeartHandshake className="h-4 w-4" />
            <span>Local Free Mood-Improvement Resources &amp; Device-Only Sync</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            Free local spaces and support to lift your mood naturally
          </h1>
          <p className="mt-1.5 text-sm text-slate-200 max-w-2xl">
            Discover 100% free public libraries, parks, community peer circles, and free regional helplines near you—while keeping every personal log strictly on your own device.
          </p>
        </div>
      </section>

      {/* Local Region & Neighborhood Finder */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-teal-800">
              <MapPin className="h-3.5 w-3.5 text-teal-700" />
              <span>Your Local Area (Stored Only on This Device)</span>
            </div>
            <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
              Tailor Free Mood-Improvement Resources to Where You Live
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto">
            <div>
              <label
                htmlFor="support-region-select"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Country / Region
              </label>
              <select
                id="support-region-select"
                value={regionCode}
                onChange={(e) => onChangeRegion(e.target.value as RegionId)}
                className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {REGION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="support-local-area"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                City or Postal Code (Optional)
              </label>
              <input
                id="support-local-area"
                type="text"
                value={localArea}
                onChange={(e) => onChangeLocalArea(e.target.value)}
                placeholder="e.g., Austin, Toronto, Bengaluru"
                className="w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>

        {areaLookupLinks.length > 0 && (
          <div className="pt-3 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-600 mb-2">
              Quick local lookups for free mood-boosting places near{' '}
              <span className="font-semibold text-slate-900">{trimmedArea}</span>:
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {areaLookupLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs font-medium text-teal-900 hover:bg-teal-50/70 transition-colors"
                >
                  <span className="truncate">{item.label}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Local Free Resources for Mood Improvement */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-teal-800">
              <Sparkles className="h-3.5 w-3.5 text-teal-700" />
              <span>100% Free Local Mood Boosters · {activeRegionMeta.label}</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
              Local Free Resources for Mood Improvement
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Natural, zero-cost community spaces, libraries, parks, and peer circles matched to your region and stage ({currentStage.label})
            </p>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter free mood resources by category"
        >
          {MOOD_RESOURCE_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'border-teal-700 bg-teal-50 text-teal-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat === 'All' ? 'All Free Local' : cat}
              </button>
            );
          })}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {regionalFreeMoodResources.map((res) => (
            <div
              key={res.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-teal-800">{res.category}</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {res.costLabel}
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                  {res.name}
                </h3>
                <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                  {res.moodBenefit}
                </p>
                <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-slate-800">Local tip: </span>
                  {res.howToUseLocally}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/70">
                <a
                  href={res.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800 underline underline-offset-2"
                >
                  <span>Open free local finder</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom 2-Column Workspace: Free Local Helplines + Empty-by-Default Clinical Export & Personal iCloud/Drive Backup */}
      <section className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Region-Matched Free 24/7 Helplines */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <div className="text-xs font-medium text-teal-800">
              Free Local Support · {activeRegionMeta.label}
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
              Free &amp; Confidential Local Helplines
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Always free, confidential listening when you need a steady voice right now
            </p>
          </div>

          <div className="space-y-4">
            {regionalHelplines.map((res) => (
              <div
                key={res.id}
                className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 space-y-3"
              >
                <div>
                  <div className="text-xs text-slate-500">
                    <span>{res.region}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{res.availability}</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                    {res.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                    {res.focus}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-slate-200/70 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-teal-900">
                      <Phone className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                      {res.contact}
                    </span>
                    <a
                      href={res.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 underline underline-offset-2"
                    >
                      <span>Website</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  {(res.phoneHref || res.smsHref) && (
                    <div className="flex flex-wrap items-center gap-2">
                      {res.phoneHref && (
                        <a
                          href={res.phoneHref}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 transition-colors"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>Call Now</span>
                        </a>
                      )}
                      {res.smsHref && (
                        <a
                          href={res.smsHref}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-teal-700" />
                          <span>Text Support</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Clinical Export (Empty Unless Cached) + Personal iCloud / Google Drive Backup */}
        <div className="lg:col-span-6 space-y-6">
          {/* Interactive Doctor / Therapist Visit Summary & Export */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-teal-800">
                <Download className="h-3.5 w-3.5 text-teal-700" />
                <span>Share With Your Doctor or Therapist</span>
              </div>
              <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                Export Clinical Summary &amp; CSV
              </h2>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Populates strictly from mood logs, journal entries, or check-ins cached on this device (or restored from your own iCloud Drive / Google Drive backup).
              </p>
            </div>

            {hasCachedClinicalData ? (
              <>
                <div className="space-y-3 pt-1">
                  <div
                    className="grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1"
                    role="group"
                    aria-label="Select export timeframe"
                  >
                    {(
                      [
                        { id: '7d', label: 'Last 7 Days' },
                        { id: '30d', label: 'Last 30 Days' },
                        { id: 'all', label: 'All History' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setExportRange(opt.id)}
                        className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          exportRange === opt.id
                            ? 'bg-white text-teal-900 shadow-xs border border-slate-200/80'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeMoods}
                        onChange={(e) => setIncludeMoods(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                      />
                      <span className="tabular-nums">
                        Mood Logs ({filteredCounts.moods})
                      </span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeJournals}
                        onChange={(e) => setIncludeJournals(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                      />
                      <span className="tabular-nums">
                        Journal Entries ({filteredCounts.journals})
                      </span>
                    </label>
                  </div>
                </div>

                <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 max-h-64 overflow-y-auto">
                  {visitSummaryText}
                </pre>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleDownloadSummary()}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
                  >
                    <FileText className="h-4 w-4 shrink-0" />
                    <span>Export Summary</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDownloadCsv()}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-teal-700 shrink-0" />
                    <span>Export CSV</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-teal-700" />
                      <span>Copied Formatted Summary</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-slate-500" />
                      <span>Copy Summary to Clipboard</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center space-y-2">
                <p className="text-sm font-medium text-slate-800">
                  No cached mood or journal entries on this device yet
                </p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Your clinical summary stays completely empty until you log a mood check-in, write a reflection note, or restore a backup file from your Apple iCloud Drive or Google Drive below.
                </p>
              </div>
            )}

            {exportNotice && (
              <p
                role="status"
                className="flex items-center gap-1.5 text-xs font-medium text-teal-800"
              >
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>{exportNotice}</span>
              </p>
            )}
          </div>

          {/* Local-Only Datastore + Optional User-Pushed iCloud Drive (iOS) / Google Drive (Android) Sync */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-teal-800">
                <CloudUpload className="h-3.5 w-3.5 text-teal-700" />
                <span>On-Device Datastore · Optional Personal Drive Backup</span>
              </div>
              <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                Apple iCloud Drive (iOS) &amp; Google Drive (Android)
              </h2>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                SelfTriage never stores your personal records on any cloud server. Your data lives exclusively in this device&apos;s local datastore unless you choose to push a backup file to your own Apple iCloud Drive or Google Drive.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handlePushToPersonalCloud()}
                disabled={!hasCachedClinicalData}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <CloudUpload className="h-4 w-4 shrink-0" />
                <span>{personalCloudButtonLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <FolderOpen className="h-4 w-4 text-teal-700 shrink-0" />
                <span>Restore from iCloud / Drive</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleSelectBackupFile(e)}
                className="hidden"
                aria-label="Restore SelfTriage backup JSON from iCloud Drive or Google Drive"
              />
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              On iPhone/iPad, tapping Push opens Apple&apos;s Share Sheet (choose <strong>Save to Files → iCloud Drive</strong>). On Android, choose <strong>Save to Drive</strong>. To restore on a new device, pick that <code>.json</code> file from Files or Google Drive.
            </p>

            {pendingBackup && (
              <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-4 space-y-3">
                <div className="text-xs text-teal-950 leading-relaxed">
                  <strong>Backup ready to restore</strong> ({pendingBackup.exportedAt.slice(0, 10)}):{' '}
                  <span className="tabular-nums">
                    {pendingBackup.moodLogs.length} mood logs,{' '}
                    {pendingBackup.journalEntries.length} journal entries
                  </span>
                  . Choose how to load them into this device:
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onRestorePersonalBackup(pendingBackup, 'merge');
                      setPendingBackup(null);
                      showBackupFeedback(
                        'Merged backup records into this device.'
                      );
                    }}
                    className="min-h-[38px] rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800"
                  >
                    Merge With Local Data
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRestorePersonalBackup(pendingBackup, 'replace');
                      setPendingBackup(null);
                      showBackupFeedback(
                        'Restored backup records onto this device.'
                      );
                    }}
                    className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Replace Local Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingBackup(null)}
                    className="min-h-[38px] px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {backupError && (
              <p role="alert" className="text-xs font-medium text-rose-700">
                {backupError}
              </p>
            )}

            {backupNotice && (
              <p
                role="status"
                className="flex items-center gap-1.5 text-xs font-medium text-teal-800"
              >
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>{backupNotice}</span>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Medical Disclaimer & Privacy Notice Bar */}
      <footer className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 text-xs text-slate-600">
        <p className="leading-relaxed">
          SelfTriage provides self-reflection and wellness tracking—not medical diagnosis or emergency care. Always consult a qualified healthcare professional before making medical decisions.
        </p>
        <button
          type="button"
          onClick={() => setShowComplianceModal(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
          <span>Medical &amp; Privacy Notice</span>
        </button>
      </footer>

      <AppStoreComplianceModal
        open={showComplianceModal}
        onClose={() => setShowComplianceModal(false)}
        onClearAllData={onClearAllData}
      />
    </div>
  );
}
