import React from 'react';
import {
  CheckCheck,
  Eye,
  Maximize2,
  Minimize2,
  RefreshCw,
  Wand2,
} from 'lucide-react';
import { MODE_OPTIONS } from '../constants/writingOptions';
import { ModeId } from '../types/writing';

interface ModeSelectorProps {
  selectedMode: ModeId;
  onSelect: (mode: ModeId) => void;
  disabled?: boolean;
}

const MODE_ICONS: Record<ModeId, React.ComponentType<{ className?: string }>> = {
  fix_grammar: CheckCheck,
  rewrite: RefreshCw,
  improve_clarity: Eye,
  make_concise: Minimize2,
  expand: Maximize2,
  enhance_vocabulary: Wand2,
};

export const ModeSelector: React.FC<ModeSelectorProps> = ({
  selectedMode,
  onSelect,
  disabled = false,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-navy-900 dark:text-white">
          Improvement Mode
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Pick what Lexora AI should focus on
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Improvement mode"
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {MODE_OPTIONS.map((mode) => {
          const Icon = MODE_ICONS[mode.id];
          const isSelected = selectedMode === mode.id;

          return (
            <button
              key={mode.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onSelect(mode.id)}
              className={`group flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-500/40 disabled:cursor-not-allowed disabled:opacity-60 ${
                isSelected
                  ? 'border-brand-500 bg-brand-50/90 shadow-sm ring-1 ring-brand-500/30 dark:border-brand-400 dark:bg-brand-500/15 dark:ring-brand-400/20'
                  : 'border-slate-200/80 bg-white hover:border-brand-300 hover:bg-slate-50/80 dark:border-slate-800 dark:bg-navy-900/70 dark:hover:border-brand-500/40 dark:hover:bg-navy-800/80'
              }`}
            >
              <span
                className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 ${
                  isSelected
                    ? 'bg-brand-600 text-white dark:bg-brand-500'
                    : 'bg-slate-100 text-slate-600 group-hover:bg-brand-100 group-hover:text-brand-700 dark:bg-navy-800 dark:text-slate-300 dark:group-hover:bg-brand-500/20 dark:group-hover:text-brand-300'
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      isSelected
                        ? 'text-brand-900 dark:text-brand-100'
                        : 'text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {mode.label}
                  </span>
                  {isSelected && (
                    <span className="h-2 w-2 rounded-full bg-brand-600 dark:bg-brand-400" />
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-snug text-slate-500 dark:text-slate-400">
                  {mode.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
