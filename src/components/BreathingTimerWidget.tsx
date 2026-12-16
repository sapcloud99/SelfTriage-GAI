import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX, Wind } from 'lucide-react';
import type { TimeOfDay } from '../types/triage';

interface BreathingTimerWidgetProps {
  timeOfDay: TimeOfDay;
}

type BreathPhaseId = 'inhale' | 'hold' | 'exhale';

interface BreathPhase {
  id: BreathPhaseId;
  label: string;
  seconds: number;
  cue: string;
  ringColor: string;
}

const PHASES: BreathPhase[] = [
  {
    id: 'inhale',
    label: 'Inhale',
    seconds: 4,
    cue: 'Breathe in quietly through your nose',
    ringColor: 'var(--chart-mood)',
  },
  {
    id: 'hold',
    label: 'Hold',
    seconds: 7,
    cue: 'Hold softly without tensing your jaw or shoulders',
    ringColor: '#14b8a6',
  },
  {
    id: 'exhale',
    label: 'Exhale',
    seconds: 8,
    cue: 'Release slowly through your mouth with a soft whoosh',
    ringColor: 'var(--ring-exhale)',
  },
];

const CYCLE_OPTIONS = [2, 4, 6] as const;

const RING_RADIUS = 68;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function playGentleChime(phase: BreathPhaseId) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const freq = phase === 'inhale' ? 396 : phase === 'hold' ? 440 : 330;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.58);
    window.setTimeout(() => {
      void ctx.close();
    }, 650);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

interface TimerState {
  status: 'idle' | 'running' | 'paused' | 'done';
  phaseIndex: number;
  cycleNumber: number;
  elapsedMs: number;
}

const INITIAL_TIMER: TimerState = {
  status: 'idle',
  phaseIndex: 0,
  cycleNumber: 1,
  elapsedMs: 0,
};

export function BreathingTimerWidget({ timeOfDay }: BreathingTimerWidgetProps) {
  const [targetCycles, setTargetCycles] = useState<number>(4);
  const [timer, setTimer] = useState<TimerState>(INITIAL_TIMER);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  const lastTickRef = useRef<number | null>(null);
  const soundRef = useRef<boolean>(soundEnabled);
  soundRef.current = soundEnabled;

  const { status, phaseIndex, cycleNumber, elapsedMs } = timer;
  const currentPhase = PHASES[phaseIndex];
  const phaseDurationMs = currentPhase.seconds * 1000;
  const phaseProgress = Math.min(1, elapsedMs / phaseDurationMs);
  const remainingSeconds = Math.max(
    1,
    Math.ceil((phaseDurationMs - elapsedMs) / 1000)
  );

  // Play optional gentle chime when entering a new phase while running
  useEffect(() => {
    if (status === 'running' && soundRef.current) {
      playGentleChime(PHASES[phaseIndex].id);
    }
  }, [status, phaseIndex, cycleNumber]);

  useEffect(() => {
    if (status !== 'running') {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const delta = lastTickRef.current ? now - lastTickRef.current : 50;
      lastTickRef.current = now;

      setTimer((prev) => {
        if (prev.status !== 'running') return prev;
        const limitMs = PHASES[prev.phaseIndex].seconds * 1000;
        const nextElapsed = prev.elapsedMs + delta;

        if (nextElapsed < limitMs) {
          return { ...prev, elapsedMs: nextElapsed };
        }

        if (prev.phaseIndex < PHASES.length - 1) {
          return {
            ...prev,
            phaseIndex: prev.phaseIndex + 1,
            elapsedMs: 0,
          };
        }

        if (prev.cycleNumber < targetCycles) {
          return {
            ...prev,
            cycleNumber: prev.cycleNumber + 1,
            phaseIndex: 0,
            elapsedMs: 0,
          };
        }

        return {
          ...prev,
          status: 'done',
          elapsedMs: limitMs,
        };
      });
    }, 50);

    return () => window.clearInterval(intervalId);
  }, [status, targetCycles]);

  const handleStartOrToggle = useCallback(() => {
    setTimer((prev) => {
      if (prev.status === 'running') {
        return { ...prev, status: 'paused' };
      }
      if (prev.status === 'idle' || prev.status === 'done') {
        return {
          status: 'running',
          phaseIndex: 0,
          cycleNumber: 1,
          elapsedMs: 0,
        };
      }
      return { ...prev, status: 'running' };
    });
  }, []);

  const handleReset = useCallback(() => {
    setTimer(INITIAL_TIMER);
  }, []);

  // Compute smooth visual orb scale (0.60 contracted -> 1.00 expanded)
  let orbScale = 0.68;
  if (status === 'running' || status === 'paused') {
    if (currentPhase.id === 'inhale') {
      orbScale = 0.6 + 0.4 * phaseProgress;
    } else if (currentPhase.id === 'hold') {
      orbScale = 1;
    } else {
      orbScale = 1 - 0.4 * phaseProgress;
    }
  } else if (status === 'done') {
    orbScale = 0.78;
  }

  const strokeDashoffset =
    status === 'idle'
      ? RING_CIRCUMFERENCE
      : status === 'done'
      ? 0
      : RING_CIRCUMFERENCE * (1 - phaseProgress);

  const timeHint =
    timeOfDay === 'morning'
      ? 'Steadies morning cortisol before the day speeds up.'
      : timeOfDay === 'afternoon'
      ? 'Resets an overloaded nervous system in under 80 seconds.'
      : 'Slows heart rate and quiets nighttime thought loops before rest.';

  return (
    <section
      aria-label="Guided 4-7-8 breathing exercise"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Wind className="h-3.5 w-3.5 text-teal-700" />
            <span>Quick Stress Relief</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">4-7-8 Rhythm</span>
          </div>
          <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
            Guided 4-7-8 Breathing Timer
          </h2>
          <p className="mt-1 text-sm text-slate-600">{timeHint}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1"
            role="group"
            aria-label="Select breathing cycles"
          >
            {CYCLE_OPTIONS.map((count) => {
              const active = targetCycles === count;
              return (
                <button
                  key={count}
                  type="button"
                  disabled={status === 'running'}
                  onClick={() => {
                    setTargetCycles(count);
                    if (status === 'done') {
                      handleReset();
                    }
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium tabular-nums transition-colors disabled:opacity-60 ${
                    active
                      ? 'bg-white text-teal-900 shadow-xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {count} cycles
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-pressed={soundEnabled}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              soundEnabled
                ? 'border-teal-700 bg-teal-50 text-teal-900'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
            title="Optional gentle chime when each breath phase changes"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-teal-700" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
            )}
            <span>{soundEnabled ? 'Chime On' : 'Chime Off'}</span>
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-12 items-center">
        {/* Visual Breathing Ring & Expanding Orb */}
        <div className="md:col-span-4 flex flex-col items-center justify-center">
          <div className="relative flex h-44 w-44 items-center justify-center">
            <svg
              className="absolute inset-0 h-full w-full -rotate-90"
              viewBox="0 0 160 160"
              aria-hidden="true"
            >
              <circle
                cx="80"
                cy="80"
                r={RING_RADIUS}
                fill="none"
                stroke="var(--ring-track)"
                strokeWidth="6"
              />
              <circle
                cx="80"
                cy="80"
                r={RING_RADIUS}
                fill="none"
                stroke={
                  status === 'done' ? 'var(--chart-mood)' : currentPhase.ringColor
                }
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset,stroke] duration-75 ease-linear"
              />
            </svg>

            {/* Expanding & Contracting Breath Circle */}
            <div
              aria-hidden="true"
              className="h-28 w-28 rounded-full bg-teal-600/15 border border-teal-700/20 flex items-center justify-center transition-transform duration-100 ease-linear"
              style={{
                transform: `scale(${orbScale.toFixed(3)})`,
              }}
            >
              <div className="h-16 w-16 rounded-full bg-teal-700/15" />
            </div>

            {/* Center Countdown Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {status === 'idle'
                  ? '4·7·8'
                  : status === 'done'
                  ? 'Done'
                  : `${remainingSeconds}s`}
              </span>
              <span className="mt-0.5 text-xs font-medium text-teal-800">
                {status === 'idle'
                  ? 'Ready'
                  : status === 'done'
                  ? 'Settled'
                  : status === 'paused'
                  ? `${currentPhase.label} (Paused)`
                  : currentPhase.label}
              </span>
            </div>
          </div>

          <div className="mt-2 font-mono text-xs text-slate-500 tabular-nums">
            {status === 'done'
              ? `Completed ${targetCycles} of ${targetCycles} cycles`
              : `Cycle ${cycleNumber} of ${targetCycles}`}
          </div>
        </div>

        {/* Simple Visual Cadence Reference & Controls */}
        <div className="md:col-span-8 flex flex-col justify-between space-y-5">
          {/* 3-Step Visual Reference */}
          <div className="grid gap-3 sm:grid-cols-3">
            {PHASES.map((phase, idx) => {
              const isActive =
                (status === 'running' || status === 'paused') &&
                phaseIndex === idx;
              const isCompletedInCycle =
                (status === 'running' || status === 'paused') &&
                idx < phaseIndex;

              return (
                <div
                  key={phase.id}
                  className={`rounded-lg border p-3.5 transition-colors ${
                    isActive
                      ? 'border-teal-700 bg-teal-50/70'
                      : isCompletedInCycle
                      ? 'border-slate-200 bg-slate-50/70'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        isActive ? 'text-teal-950' : 'text-slate-900'
                      }`}
                    >
                      {phase.label}
                    </span>
                    <span className="font-mono text-xs font-semibold text-teal-800 tabular-nums">
                      {phase.seconds}s
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {phase.cue}
                  </p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-teal-700 transition-[width] duration-75 ease-linear"
                      style={{
                        width: isActive
                          ? `${Math.round(phaseProgress * 100)}%`
                          : isCompletedInCycle || status === 'done'
                          ? '100%'
                          : '0%',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Instruction & Controls */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-4 border-t border-slate-100">
            <p className="text-sm text-slate-700" aria-live="polite">
              {status === 'idle' &&
                'Exhale completely first, then press Start to follow the expanding circle.'}
              {status === 'running' &&
                `${currentPhase.label} for ${currentPhase.seconds} seconds — ${currentPhase.cue.toLowerCase()}.`}
              {status === 'paused' &&
                'Paused. Resume whenever you feel ready, or reset to start fresh.'}
              {status === 'done' &&
                `Well done — ${targetCycles} cycles complete. Notice if your shoulders or jaw feel softer.`}
            </p>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleStartOrToggle}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
              >
                {status === 'running' ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>
                      {status === 'paused'
                        ? 'Resume'
                        : status === 'done'
                        ? 'Repeat'
                        : 'Start Breathing'}
                    </span>
                  </>
                )}
              </button>

              {status !== 'idle' && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
