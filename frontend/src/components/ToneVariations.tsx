import React, { useState } from 'react';
import { ArrowUpRight, Check, Copy, Loader2, Sparkles } from 'lucide-react';
import { TONE_LOOKUP, TONE_OPTIONS } from '../constants/writingOptions';
import { ToneId, ToneVariationItem } from '../types/writing';
import { StatusBanner } from './StatusBanner';

interface ToneVariationsProps {
  currentTone: ToneId;
  variations: ToneVariationItem[];
  isLoading: boolean;
  error: string | null;
  onGenerate: (tones: ToneId[]) => void;
  onCopy: (text: string, label?: string) => void;
  onSelectVariation: (variation: ToneVariationItem) => void;
}

const MAX_SELECTED_TONES = 4;

export const ToneVariations: React.FC<ToneVariationsProps> = ({
  currentTone,
  variations,
  isLoading,
  error,
  onGenerate,
  onCopy,
  onSelectVariation,
}) => {
  const defaultSelection = (): ToneId[] => {
    const base: ToneId[] = ['professional', 'casual', 'friendly'];
    if (!base.includes(currentTone)) {
      return [base[0], base[1], currentTone];
    }
    return base;
  };

  const [selectedTones, setSelectedTones] = useState<ToneId[]>(defaultSelection);
  const [copiedTone, setCopiedTone] = useState<ToneId | null>(null);

  const toggleTone = (id: ToneId) => {
    setSelectedTones((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((t) => t !== id) : prev;
      }
      if (prev.length >= MAX_SELECTED_TONES) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleCopy = (variation: ToneVariationItem) => {
    const label = TONE_LOOKUP[variation.tone]?.label ?? variation.tone;
    onCopy(variation.improved_text, `${label} variation copied`);
    setCopiedTone(variation.tone);
    window.setTimeout(() => setCopiedTone(null), 1600);
  };

  return (
    <section
      aria-label="Explore different tones"
      className="surface-card p-5 animate-fade-in-up"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-navy-900 dark:text-white">
            <Sparkles className="h-4 w-4 text-brand-500" />
            <span>Explore Different Tones</span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Select up to {MAX_SELECTED_TONES} tones and compare your message side by side
            (generated only when you ask).
          </p>
        </div>

        <button
          type="button"
          onClick={() => onGenerate(selectedTones)}
          disabled={isLoading || selectedTones.length === 0}
          className="btn-secondary shrink-0"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 text-brand-500" />
              <span>
                {variations.length > 0 ? 'Regenerate Variations' : 'Generate Variations'}
              </span>
            </>
          )}
        </button>
      </div>

      {/* Tone pill picker */}
      <div className="mt-4 flex flex-wrap gap-2">
        {TONE_OPTIONS.map((tone) => {
          const active = selectedTones.includes(tone.id);
          return (
            <button
              key={tone.id}
              type="button"
              onClick={() => toggleTone(tone.id)}
              disabled={isLoading}
              aria-pressed={active}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-150 ${
                active
                  ? 'border-brand-500 bg-brand-600 text-white shadow-sm dark:border-brand-400 dark:bg-brand-500'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-300 dark:hover:border-brand-500/50'
              }`}
            >
              {tone.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mt-4">
          <StatusBanner variant="error" message={error} />
        </div>
      )}

      {variations.length > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {variations.map((variation) => {
            const meta = TONE_LOOKUP[variation.tone];
            const isCopied = copiedTone === variation.tone;
            return (
              <article
                key={variation.tone}
                className="flex flex-col rounded-xl border border-slate-200/85 bg-slate-50/60 p-4 transition-colors hover:border-brand-300 dark:border-slate-800 dark:bg-navy-800/50 dark:hover:border-brand-500/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="pill-badge">{meta?.label ?? variation.tone}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(variation)}
                      className="btn-ghost"
                      title="Copy variation"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{isCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectVariation(variation)}
                      className="btn-ghost text-brand-700 dark:text-brand-300"
                      title="Use this variation as your primary improved text"
                    >
                      <span>Use</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 flex-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                  {variation.improved_text}
                </p>

                {variation.explanation && (
                  <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                    {variation.explanation}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
