import React from 'react';
import { Sparkles } from 'lucide-react';

export const HeroSection: React.FC = () => {
  return (
    <section className="relative mx-auto max-w-4xl px-4 pb-8 pt-10 text-center sm:px-6 sm:pt-14">
      <div className="inline-flex items-center gap-1.5 rounded-full border border-brand-200/90 bg-brand-50/90 px-3 py-1 text-xs font-medium text-brand-700 shadow-sm dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
        <Sparkles className="h-3.5 w-3.5" />
        <span>Every word. Better.</span>
      </div>

      <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white sm:text-5xl">
        Your thoughts.{' '}
        <span className="bg-gradient-to-r from-brand-600 to-brand-400 bg-clip-text text-transparent dark:from-brand-400 dark:to-purple-300">
          Perfectly expressed.
        </span>
      </h1>

      <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
        Transform everyday sentences into clear, polished, and impactful communication
        with AI.
      </p>
    </section>
  );
};
