import React from 'react';
import {
  BookOpen,
  Briefcase,
  Coffee,
  Feather,
  Landmark,
  Megaphone,
  ShieldCheck,
  Smile,
  Sparkles,
  Sun,
} from 'lucide-react';
import { TONE_OPTIONS } from '../constants/writingOptions';
import { ToneId } from '../types/writing';

interface ToneSelectorProps {
  selectedTone: ToneId;
  onSelect: (tone: ToneId) => void;
  disabled?: boolean;
  sectionRef?: React.RefObject<HTMLDivElement>;
}

const TONE_ICONS: Record<ToneId, React.ComponentType<{ className?: string }>> = {
  professional: Briefcase,
  casual: Coffee,
  friendly: Smile,
  formal: Landmark,
  confident: ShieldCheck,
  academic: BookOpen,
  persuasive: Megaphone,
  simple: Sun,
  creative: Feather,
  humorous: Sparkles,
};

export const ToneSelector: React.FC<ToneSelectorProps> = ({
  selectedTone,
  onSelect,
  disabled = false,
  sectionRef,
}) => {
  return (
    <div ref={sectionRef} className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-navy-900 dark:text-white">
          Select Tone
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Choose how your message should sound
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Writing tone"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
      >
        {TONE_OPTIONS.map((tone) => {
          const Icon = TONE_ICONS[tone.id];
          const isSelected = selectedTone === tone.id;

          return (
            <button
              key={tone.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onSelect(tone.id)}
              className={`group relative flex flex-col items-start rounded-xl border p-3 text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-500/40 disabled:cursor-not-allowed disabled:opacity-60 ${
                isSelected
                  ? 'border-brand-500 bg-brand-50/90 shadow-sm ring-1 ring-brand-500/30 dark:border-brand-400 dark:bg-brand-500/15 dark:ring-brand-400/20'
                  : 'border-slate-200/80 bg-white hover:border-brand-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-navy-900/70 dark:hover:border-brand-500/40 dark:hover:bg-navy-800/80'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors duration-200 ${
                    isSelected
                      ? 'bg-brand-600 text-white dark:bg-brand-500'
                      : 'bg-slate-100 text-slate-600 group-hover:bg-brand-100 group-hover:text-brand-700 dark:bg-navy-800 dark:text-slate-300 dark:group-hover:bg-brand-500/20 dark:group-hover:text-brand-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                {isSelected && (
                  <span className="h-2 w-2 rounded-full bg-brand-600 dark:bg-brand-400" />
                )}
              </div>

              <span
                className={`mt-2.5 text-sm font-semibold transition-colors ${
                  isSelected
                    ? 'text-brand-900 dark:text-brand-100'
                    : 'text-slate-800 dark:text-slate-100'
                }`}
              >
                {tone.label}
              </span>
              <span className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                {tone.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
