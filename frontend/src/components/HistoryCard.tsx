import React, { useState } from 'react';
import { Check, Clock, Copy, Globe, Trash2 } from 'lucide-react';
import { MODE_LOOKUP, TONE_LOOKUP } from '../constants/writingOptions';
import { HistoryItem } from '../types/writing';
import { formatRelativeTime } from '../utils/textStats';

interface HistoryCardProps {
  item: HistoryItem;
  isDeleting: boolean;
  onDelete: (id: number) => void;
  onCopy: (text: string, label?: string) => void;
}

export const HistoryCard: React.FC<HistoryCardProps> = ({
  item,
  isDeleting,
  onDelete,
  onCopy,
}) => {
  const [copied, setCopied] = useState(false);
  const toneMeta = TONE_LOOKUP[item.tone];
  const modeMeta = MODE_LOOKUP[item.mode];

  const handleCopy = () => {
    onCopy(item.improved_text, 'Improved text copied');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <article className="surface-card p-5 transition-all hover:border-slate-300/90 dark:hover:border-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex flex-wrap items-center gap-2">
          <span className="pill-badge">{toneMeta?.label ?? item.tone}</span>
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-300">
            {modeMeta?.label ?? item.mode}
          </span>
          {item.detected_language && (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
              <Globe className="h-3 w-3" />
              {item.detected_language}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <span className="mr-2 inline-flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
            <Clock className="h-3 w-3" />
            {formatRelativeTime(item.created_at)}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="btn-ghost"
            title="Copy improved text"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            disabled={isDeleting}
            aria-label="Delete history entry"
            className="btn-ghost hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-slate-50/80 p-3.5 dark:bg-navy-800/45">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Original
          </span>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {item.original_text}
          </p>
        </div>

        <div className="rounded-xl border border-brand-200/70 bg-brand-50/35 p-3.5 dark:border-brand-500/25 dark:bg-brand-500/10">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">
            Improved
          </span>
          <p className="mt-1.5 whitespace-pre-wrap text-sm font-medium leading-relaxed text-navy-900 dark:text-white">
            {item.improved_text}
          </p>
        </div>
      </div>

      {item.explanation && (
        <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          <strong className="font-semibold text-slate-600 dark:text-slate-300">
            What changed:
          </strong>{' '}
          {item.explanation}
        </p>
      )}
    </article>
  );
};
