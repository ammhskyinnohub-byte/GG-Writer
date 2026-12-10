import { useEffect, useMemo, useState } from 'react';
import { Clock, Feather } from 'lucide-react';

interface GenerationLoadingCanvasProps {
  mode?: 'generate' | 'refine';
  estimatedSeconds: number;
  compact?: boolean;
}

interface StageItem {
  threshold: number;
  label: string;
}

const GENERATE_STAGES: StageItem[] = [
  { threshold: 0, label: 'Brand နှင့် Style စစ်ဆေးနေသည်' },
  { threshold: 0.24, label: 'Hook ဖန်တီးနေသည်' },
  { threshold: 0.54, label: 'စာကိုယ် ရေးဖွဲ့နေသည်' },
  { threshold: 0.82, label: 'အချောသပ်နေသည်' },
];

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function GenerationLoadingCanvas({
  mode = 'generate',
  estimatedSeconds,
  compact = false,
}: GenerationLoadingCanvasProps) {
  const [startedAt] = useState(() => Date.now());
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 200);
    return () => window.clearInterval(interval);
  }, [startedAt]);

  const safeEstimate = Math.max(4, Math.round(estimatedSeconds));
  const elapsedSec = elapsedMs / 1000;

  const progress = useMemo(() => {
    const tau = Math.max(2.5, safeEstimate * 0.52);
    const raw = 1 - Math.exp(-elapsedSec / tau);
    return Math.min(0.95, Math.max(0.06, raw));
  }, [elapsedSec, safeEstimate]);

  const remainingSec = Math.max(0, Math.ceil(safeEstimate - elapsedSec));
  const activeStageLabel = useMemo(() => {
    let label = GENERATE_STAGES[0].label;
    for (const stage of GENERATE_STAGES) {
      if (progress >= stage.threshold) {
        label = stage.label;
      }
    }
    return label;
  }, [progress]);

  const timeLabel =
    remainingSec > 0 ? `ခန့်မှန်း ~${remainingSec}s` : 'ပြီးစီးခါနီး...';

  if (compact) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="px-5 sm:px-6 py-3.5 bg-[#F8F7F5] dark:bg-[#19182B] border-b border-zinc-200/80 dark:border-white/[0.08] space-y-2.5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-br from-[#FF564F] to-[#C8231C] text-white shrink-0 kalaung-nib-float">
              <Feather className="w-3 h-3" aria-hidden="true" />
            </span>
            <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
              ပြင်ဆင်နေသည်...
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-zinc-600 dark:text-zinc-300 shrink-0">
            <Clock className="w-3.5 h-3.5 text-[#E2342D]" aria-hidden="true" />
            <span>{timeLabel}</span>
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-zinc-200/90 dark:bg-white/[0.08] overflow-hidden">
          <div
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#FF564F] via-[#E2342D] to-[#C8231C] transition-transform duration-300 ease-out"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.65)]"
    >
      {/* Compact Editorial Header */}
      <div className="px-5 sm:px-7 py-5 border-b border-zinc-200/80 dark:border-white/[0.08] bg-[#F8F7F5]/80 dark:bg-[#19182B] space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF564F] via-[#E2342D] to-[#C8231C] text-white flex items-center justify-center shadow-[0_8px_20px_rgba(226,52,45,0.35)] shrink-0">
              <Feather className="w-4 h-4 kalaung-nib-float" aria-hidden="true" />
            </div>
            <h2 className="font-myanmar-serif text-base sm:text-lg font-semibold text-zinc-950 dark:text-white truncate">
              {mode === 'refine' ? 'ပြင်ဆင်ရေးသားနေသည်...' : 'ရေးသားနေသည်...'}
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-zinc-700 dark:text-zinc-200 shrink-0">
            <Clock className="w-3.5 h-3.5 text-[#E2342D]" aria-hidden="true" />
            <span className="font-semibold">{timeLabel}</span>
            <span aria-hidden="true" className="text-zinc-400">
              ·
            </span>
            <span className="text-zinc-500 dark:text-zinc-400">
              {formatClock(elapsedSec)}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-1.5 w-full rounded-full bg-zinc-200/90 dark:bg-white/[0.08] overflow-hidden">
            <div
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#FF564F] via-[#E2342D] to-[#C8231C] transition-transform duration-300 ease-out"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="truncate">{activeStageLabel}</span>
            <span className="font-mono tabular-nums shrink-0">
              {Math.round(progress * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* Minimalist Manuscript Shimmer Preview */}
      <div className="p-6 sm:p-8 space-y-6">
        <div className="space-y-2.5">
          <div className="h-4 w-5/6 rounded-md bg-zinc-200/80 dark:bg-white/[0.09] kalaung-shimmer-line" />
          <div className="h-4 w-1/2 rounded-md bg-zinc-200/65 dark:bg-white/[0.06] kalaung-shimmer-line" />
        </div>

        <div className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-white/[0.06]">
          <div className="h-3.5 w-full rounded-md bg-zinc-200/75 dark:bg-white/[0.07] kalaung-shimmer-line" />
          <div className="h-3.5 w-11/12 rounded-md bg-zinc-200/75 dark:bg-white/[0.07] kalaung-shimmer-line" />
          <div className="h-3.5 w-4/5 rounded-md bg-zinc-100 dark:bg-white/[0.05] kalaung-shimmer-line" />
        </div>

        <div className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-white/[0.06]">
          <div className="h-3.5 w-2/3 rounded-md bg-zinc-200/70 dark:bg-white/[0.06] kalaung-shimmer-line" />
          <div className="h-3 w-1/3 rounded-md bg-[#E2342D]/15 dark:bg-[#E2342D]/20 kalaung-shimmer-line" />
        </div>
      </div>
    </div>
  );
}
