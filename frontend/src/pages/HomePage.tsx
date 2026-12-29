import React, { useRef } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { ExplanationPanel } from '../components/ExplanationPanel';
import { HeroSection } from '../components/HeroSection';
import { ModeSelector } from '../components/ModeSelector';
import { ResultsComparison } from '../components/ResultsComparison';
import { StatusBanner } from '../components/StatusBanner';
import { ToneSelector } from '../components/ToneSelector';
import { ToneVariations } from '../components/ToneVariations';
import { WritingEditor } from '../components/WritingEditor';
import { useWritingAssistant } from '../hooks/useWritingAssistant';
import { ToneId, ToneVariationItem } from '../types/writing';

interface HomePageProps {
  onNotify: (message: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNotify }) => {
  const toneSectionRef = useRef<HTMLDivElement>(null);
  const resultsAnchorRef = useRef<HTMLDivElement>(null);

  const {
    text,
    setText,
    tone,
    setTone,
    mode,
    setMode,
    result,
    isLoading,
    elapsedSeconds,
    error,
    setError,
    variations,
    isLoadingVariations,
    variationsError,
    health,
    maxChars,
    improve,
    generateVariations,
    applyVariation,
    clearAll,
  } = useWritingAssistant();

  const isOverLimit = text.length > maxChars;
  const canSubmit = text.trim().length > 0 && !isOverLimit && !isLoading;

  const copyToClipboard = async (content: string, label = 'Copied to clipboard') => {
    try {
      await navigator.clipboard.writeText(content);
      onNotify(label);
    } catch {
      onNotify('Unable to copy automatically — please select and copy the text.');
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const ok = await improve();
    if (ok) {
      window.setTimeout(() => {
        resultsAnchorRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 60);
    }
  };

  const handleRegenerate = async () => {
    const sourceText = result?.original_text || text;
    await improve({ text: sourceText, tone, mode });
  };

  const handleTryAnotherTone = () => {
    toneSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const handleGenerateVariations = async (tones: ToneId[]) => {
    await generateVariations(tones);
  };

  const handleUseVariation = (variation: ToneVariationItem) => {
    applyVariation(variation);
    onNotify(`Applied ${variation.tone} variation`);
    resultsAnchorRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-8 sm:px-6">
      <HeroSection />

      {health && !health.ai_configured && (
        <div className="mb-6">
          <StatusBanner
            variant="warning"
            title="AI API key not configured"
            message={`The backend is running (${health.ai_provider} / ${health.ai_model}), but no valid API key is set yet. Add AI_API_KEY in backend/.env and restart the backend server to enable live AI writing improvements.`}
          />
        </div>
      )}

      <form
        id="workspace"
        onSubmit={handleSubmit}
        className="space-y-7 scroll-mt-24"
        noValidate
      >
        <WritingEditor
          value={text}
          onChange={(val) => {
            setText(val);
            if (error) setError(null);
          }}
          maxChars={maxChars}
          disabled={isLoading}
          onNotify={onNotify}
        />

        <div className="surface-card space-y-6 p-5 sm:p-6">
          <ToneSelector
            selectedTone={tone}
            onSelect={setTone}
            disabled={isLoading}
            sectionRef={toneSectionRef}
          />

          <div className="border-t border-slate-100 dark:border-slate-800/80" />

          <ModeSelector
            selectedMode={mode}
            onSelect={setMode}
            disabled={isLoading}
          />

          {error && (
            <StatusBanner
              variant="error"
              message={error}
              onDismiss={() => setError(null)}
            />
          )}

          <div className="flex flex-col items-stretch justify-between gap-3 pt-1 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Original meaning, names, dates, and facts are preserved carefully.
            </p>

            <button
              type="submit"
              disabled={!canSubmit}
              className="btn-primary px-6 py-3 text-sm sm:min-w-[220px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {elapsedSeconds >= 5
                      ? `Polishing with Lexora AI... (${elapsedSeconds}s)`
                      : 'Polishing with Lexora AI...'}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Improve My Writing</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Loading skeleton while processing first request */}
      {isLoading && !result && (
        <div
          aria-live="polite"
          className="surface-card mt-8 space-y-4 p-6 animate-pulse"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-brand-700 dark:text-brand-300">
            <div className="flex items-center gap-2.5">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Lexora AI is refining your writing...</span>
            </div>
            {elapsedSeconds >= 5 && (
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                {elapsedSeconds}s elapsed — high-demand requests may take up to 2 minutes
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="h-28 rounded-xl bg-slate-100 dark:bg-navy-800" />
            <div className="h-28 rounded-xl bg-brand-50/70 dark:bg-brand-500/10" />
          </div>
        </div>
      )}

      {/* Results & Advanced Sections */}
      {result && (
        <div ref={resultsAnchorRef} className="mt-8 space-y-6 scroll-mt-24">
          <ResultsComparison
            result={result}
            isRegenerating={isLoading}
            onCopy={copyToClipboard}
            onRegenerate={handleRegenerate}
            onTryAnotherTone={handleTryAnotherTone}
            onClearAll={clearAll}
          />

          <ExplanationPanel
            explanation={result.explanation}
            corrections={result.corrections}
          />

          <ToneVariations
            currentTone={result.tone}
            variations={variations}
            isLoading={isLoadingVariations}
            error={variationsError}
            onGenerate={handleGenerateVariations}
            onCopy={copyToClipboard}
            onSelectVariation={handleUseVariation}
          />
        </div>
      )}
    </div>
  );
};
