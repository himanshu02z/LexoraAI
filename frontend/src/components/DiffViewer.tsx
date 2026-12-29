import React, { useMemo } from 'react';
import { computeWordDiff } from '../utils/diff';

interface DiffViewerProps {
  original: string;
  improved: string;
}

export const DiffViewer: React.FC<DiffViewerProps> = ({ original, improved }) => {
  const diff = useMemo(() => computeWordDiff(original, improved), [original, improved]);

  if (!diff.hasChanges) {
    return (
      <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-navy-800/40 dark:text-slate-200">
        <p className="font-medium text-emerald-700 dark:text-emerald-300">
          Your original text is already well-written — no wording changes were needed.
        </p>
        <p className="mt-2 whitespace-pre-wrap leading-relaxed">{improved}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-200 ring-1 ring-emerald-400/60 dark:bg-emerald-500/35 dark:ring-emerald-400/50" />
            <span>Added ({diff.addedCount})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-200 ring-1 ring-rose-400/60 dark:bg-rose-500/35 dark:ring-rose-400/50" />
            <span>Removed ({diff.removedCount})</span>
          </span>
        </div>
        <span>Inline comparison</span>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 text-[15px] leading-relaxed whitespace-pre-wrap dark:border-slate-800 dark:bg-navy-800/50">
        {diff.segments.map((seg, idx) => {
          if (seg.type === 'added') {
            return (
              <ins
                key={idx}
                className="rounded px-0.5 no-underline bg-emerald-100 text-emerald-900 ring-1 ring-inset ring-emerald-300/60 dark:bg-emerald-500/25 dark:text-emerald-200 dark:ring-emerald-400/30"
              >
                {seg.value}
              </ins>
            );
          }
          if (seg.type === 'removed') {
            return (
              <del
                key={idx}
                className="rounded px-0.5 line-through decoration-rose-500/70 bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-300/60 dark:bg-rose-500/20 dark:text-rose-200 dark:decoration-rose-300/70 dark:ring-rose-400/30"
              >
                {seg.value}
              </del>
            );
          }
          return (
            <span key={idx} className="text-slate-700 dark:text-slate-200">
              {seg.value}
            </span>
          );
        })}
      </div>
    </div>
  );
};
