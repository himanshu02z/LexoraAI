import React, { useState } from 'react';
import {
  Check,
  Copy,
  GitCompare,
  Globe,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { MODE_LOOKUP, TONE_LOOKUP } from '../constants/writingOptions';
import { ImproveResponse } from '../types/writing';
import { DiffViewer } from './DiffViewer';

interface ResultsComparisonProps {
  result: ImproveResponse;
  isRegenerating: boolean;
  onCopy: (text: string, label?: string) => void;
  onRegenerate: () => void;
  onTryAnotherTone: () => void;
  onClearAll: () => void;
}

export const ResultsComparison: React.FC<ResultsComparisonProps> = ({
  result,
  isRegenerating,
  onCopy,
  onRegenerate,
  onTryAnotherTone,
  onClearAll,
}) => {
  const [showDiff, setShowDiff] = useState(false);
  const [copied, setCopied] = useState(false);

  const toneMeta = TONE_LOOKUP[result.tone];
  const modeMeta = MODE_LOOKUP[result.mode];

  const handleCopyImproved = () => {
    onCopy(result.improved_text, 'Improved text copied to clipboard');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      aria-label="Writing results"
      className="surface-card overflow-hidden animate-fade-in-up"
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800/90">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            Your Improved Writing
          </h2>
          {toneMeta && <span className="pill-badge">{toneMeta.label}</span>}
          {modeMeta && (
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-300">
              {modeMeta.label}
            </span>
          )}
          {result.detected_language && (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-300">
              <Globe className="h-3 w-3" />
              {result.detected_language}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowDiff((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
            showDiff
              ? 'border-brand-400 bg-brand-50 text-brand-700 dark:border-brand-500/60 dark:bg-brand-500/20 dark:text-brand-200'
              : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-300 dark:hover:border-brand-500/50'
          }`}
        >
          <GitCompare className="h-3.5 w-3.5" />
          <span>{showDiff ? 'Hide Diff View' : 'Compare Changes'}</span>
        </button>
      </div>

      {/* Main comparison body */}
      <div className="p-5">
        {showDiff ? (
          <DiffViewer original={result.original_text} improved={result.improved_text} />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* LEFT: Original Text */}
            <div className="flex flex-col rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-navy-800/45">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Original Text
              </span>
              <p className="mt-2.5 flex-1 whitespace-pre-wrap text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                {result.original_text}
              </p>
            </div>

            {/* RIGHT: Improved Text */}
            <div className="flex flex-col rounded-xl border border-brand-200/90 bg-brand-50/40 p-4 ring-1 ring-brand-200/40 dark:border-brand-500/35 dark:bg-brand-500/10 dark:ring-brand-500/20">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                  Improved Text
                </span>
                <button
                  type="button"
                  onClick={handleCopyImproved}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-brand-700 transition hover:bg-brand-100/80 dark:text-brand-300 dark:hover:bg-brand-500/20"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-2.5 flex-1 whitespace-pre-wrap text-[15px] font-medium leading-relaxed text-navy-900 dark:text-white">
                {result.improved_text}
              </p>
            </div>
          </div>
        )}

        {/* Action bar */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800/80">
          <button type="button" onClick={handleCopyImproved} className="btn-primary">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copied!' : 'Copy Improved Text'}</span>
          </button>

          <button
            type="button"
            onClick={onRegenerate}
            disabled={isRegenerating}
            className="btn-secondary"
          >
            <RefreshCw className={`h-4 w-4 ${isRegenerating ? 'animate-spin' : ''}`} />
            <span>{isRegenerating ? 'Regenerating...' : 'Regenerate Output'}</span>
          </button>

          <button type="button" onClick={onTryAnotherTone} className="btn-secondary">
            <SlidersHorizontal className="h-4 w-4" />
            <span>Try Another Tone</span>
          </button>

          <button
            type="button"
            onClick={onClearAll}
            className="btn-ghost ml-auto text-xs hover:text-rose-600 dark:hover:text-rose-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Clear &amp; Start Again</span>
          </button>
        </div>
      </div>
    </section>
  );
};
