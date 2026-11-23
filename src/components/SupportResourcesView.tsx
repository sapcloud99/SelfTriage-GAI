import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, HeartHandshake, Phone } from 'lucide-react';
import {
  ETHNIC_CONTEXT_GUIDES,
  GENDER_LENS_GUIDES,
  SUPPORT_RESOURCES,
  type StressZoneAssessment,
} from '../data/stageCatalog';
import type {
  EthnicBackgroundId,
  GenderIdentity,
  JournalEntry,
  MoodLog,
  StageProfile,
  TriageResult,
} from '../types/triage';

interface SupportResourcesViewProps {
  exactAge: number;
  currentStage: StageProfile;
  gender: GenderIdentity;
  ethnicBackground: EthnicBackgroundId;
  stressZone: StressZoneAssessment;
  moodLogs: MoodLog[];
  journalEntries: JournalEntry[];
  latestTriage: TriageResult | null;
}

const STAGE_SPECIALIST_GUIDE: Record<
  StageProfile['id'],
  { title: string; whoHelps: string; questionsToAsk: string[] }
> = {
  'early-teen': {
    title: 'Adolescent & Family Support',
    whoHelps:
      'Pediatricians, school counselors, and licensed adolescent therapists trained in puberty-related mood shifts and peer stress.',
    questionsToAsk: [
      'Could growth or sleep timing be affecting my daytime focus and mood?',
      'What coping tools work best for school or social stress at my age?',
    ],
  },
  'late-teen-young-adult': {
    title: 'Campus, Transition & Young Adult Care',
    whoHelps:
      'University counseling centers, young-adult CBT/ACT therapists, and primary care doctors familiar with transition burnout and cycle shifts.',
    questionsToAsk: [
      'Are my mood dips linked to sleep patterns, iron/thyroid levels, or cycle timing?',
      'What short-term counseling or peer support options fit my schedule?',
    ],
  },
  'young-mid-adult': {
    title: 'Adult Behavioral & Cycle-Informed Care',
    whoHelps:
      'Licensed therapists (CBT, somatic, or relational), OB-GYNs who screen for PMDD/hormonal mood shifts, and integrative primary care.',
    questionsToAsk: [
      'Notice my mood logs peak or dip at specific times—could luteal hormone shifts or chronic cortisol be a factor?',
      'What realistic boundaries or medical checks should we explore first?',
    ],
  },
  'postpartum-perinatal': {
    title: 'Perinatal & Postpartum Mental Health',
    whoHelps:
      'PMH-C (Perinatal Mental Health Certified) therapists, reproductive psychiatrists, and OB/midwife teams who treat postpartum anxiety, intrusive thoughts, and depletion.',
    questionsToAsk: [
      'I am experiencing intrusive thoughts or severe exhaustion—what perinatal-safe support options exist?',
      'Can we check thyroid, ferritin, and postpartum mood screening together?',
    ],
  },
  'midlife-transition': {
    title: 'Perimenopause & Midlife Mood Specialists',
    whoHelps:
      'Menopause-certified practitioners (MSCP/NAMS), midlife therapists, and endocrinology-informed primary care doctors.',
    questionsToAsk: [
      'Could perimenopausal estrogen fluctuations explain my 3 a.m. wakeups, brain fog, or sudden anxiety?',
      'What non-hormonal or hormonal options support both mood and sleep?',
    ],
  },
  'older-adult': {
    title: 'Healthy Aging, Grief & Geriatric Support',
    whoHelps:
      'Geriatric mental health counselors, grief support groups, and primary care teams reviewing sleep, medication interactions, and social connection.',
    questionsToAsk: [
      'Could any current medications or sleep changes be lowering my daytime mood?',
      'Are there local community or grief support groups suited to this stage?',
    ],
  },
};

export function SupportResourcesView({
  exactAge,
  currentStage,
  gender,
  ethnicBackground,
  stressZone,
  moodLogs,
  journalEntries,
  latestTriage,
}: SupportResourcesViewProps) {
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  const urgentResources = useMemo(
    () => SUPPORT_RESOURCES.filter((r) => r.isUrgent),
    []
  );

  const stageMatchedResources = useMemo(
    () =>
      SUPPORT_RESOURCES.filter((r) => {
        if (r.isUrgent) return false;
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
        return stageOk && genderOk && culturalOk;
      }),
    [currentStage.id, gender, ethnicBackground]
  );

  const genderGuide =
    GENDER_LENS_GUIDES.find((g) => g.id === gender) ?? GENDER_LENS_GUIDES[3];
  const ethnicGuide =
    ETHNIC_CONTEXT_GUIDES.find((e) => e.id === ethnicBackground) ??
    ETHNIC_CONTEXT_GUIDES[0];

  const specialistInfo = STAGE_SPECIALIST_GUIDE[currentStage.id];

  const visitSummaryText = useMemo(() => {
    const recent = moodLogs.slice(-7);
    const avg =
      recent.length > 0
        ? (
            recent.reduce((sum, m) => sum + m.moodScore, 0) / recent.length
          ).toFixed(1)
        : 'Not logged yet';
    const triggers = Array.from(new Set(recent.map((m) => m.triggerTag))).join(
      ', '
    );
    const recentReflections = journalEntries
      .slice(0, 2)
      .map((j) => `- ${j.createdAt.slice(0, 10)}: ${j.title} (Mood: ${j.moodLabel})`)
      .join('\n');

    return [
      `SelfTriage Visit Preparation Summary`,
      `Age & Stage: Age ${exactAge} · ${currentStage.label} (${currentStage.hormonalContext})`,
      `Gender & Cultural Context: ${genderGuide.label} · ${ethnicGuide.label}`,
      `Lifestyle Stress Zone: ${stressZone.label} (${stressZone.score}/100)`,
      `Key Precautions Noted: ${stressZone.precautions.join(' | ')}`,
      `Recent 7-Entry Mood Average: ${avg}/5`,
      `Frequent Triggers Noted: ${triggers || 'None logged'}`,
      latestTriage
        ? `Recent Self-Triage Theme: ${latestTriage.summaryTitle} — ${latestTriage.emotionalTheme}`
        : `Recent Self-Triage Theme: None completed yet`,
      recentReflections
        ? `Recent Journal Themes:\n${recentReflections}`
        : `Recent Journal Themes: None logged yet`,
      `Questions to Discuss:`,
      ...specialistInfo.questionsToAsk.map((q) => `- ${q}`),
    ].join('\n');
  }, [
    exactAge,
    currentStage,
    genderGuide.label,
    ethnicGuide.label,
    stressZone,
    moodLogs,
    journalEntries,
    latestTriage,
    specialistInfo,
  ]);

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(visitSummaryText);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
    } catch {
      // Fallback if clipboard API blocked
    }
  };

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
            <span>Professional &amp; Crisis Mental Health Support</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight">
            You do not have to carry heavy seasons alone
          </h1>
          <p className="mt-1.5 text-sm text-slate-200 max-w-2xl">
            Self-reflection and diversion help with daily waves, and trained professionals can help when feelings persist, disrupt sleep, or feel overwhelming.
          </p>
        </div>
      </section>

      {/* 24/7 Immediate Helplines */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="font-display text-xl font-semibold text-slate-900">
            24/7 Free &amp; Confidential Helplines
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Reach out by phone or text anytime—even if you just need someone steady to talk through a difficult night
          </p>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {urgentResources.map((res) => (
            <div
              key={res.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/50 p-5"
            >
              <div>
                <div className="text-xs text-slate-500">
                  <span>{res.region}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{res.availability}</span>
                </div>
                <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                  {res.name}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {res.focus}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-teal-900">
                  <Phone className="h-3.5 w-3.5 text-teal-700" />
                  {res.contact}
                </span>
                <a
                  href={res.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 underline underline-offset-2"
                >
                  <span>Visit website</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Stage-Specific Specialist Care */}
      <section className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <div className="text-xs font-medium text-teal-800">
              Care Matched to {currentStage.label} (Ages {currentStage.ageRange})
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
              {specialistInfo.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {specialistInfo.whoHelps}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-4">
            <h3 className="text-xs font-semibold text-slate-700">
              Specialized Directories &amp; Organizations
            </h3>
            <div className="divide-y divide-slate-100">
              {stageMatchedResources.map((res) => (
                <div key={res.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-sm text-slate-900">
                      {res.name}
                    </div>
                    <a
                      href={res.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 underline"
                    >
                      <span>{res.contact}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {res.region} · {res.availability}
                  </p>
                  <p className="mt-1.5 text-sm text-slate-600">{res.focus}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Doctor / Therapist Visit Summary */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Prepare for a First Visit
            </h2>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              Walking into a doctor or therapist appointment can feel overwhelming. Copy this summary compiled from your local logs so you don’t have to explain everything from scratch.
            </p>
          </div>

          <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 max-h-72 overflow-y-auto">
            {visitSummaryText}
          </pre>

          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800"
          >
            {copiedSummary ? (
              <>
                <Check className="h-4 w-4" />
                <span>Copied Visit Summary</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copy Visit Summary</span>
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
