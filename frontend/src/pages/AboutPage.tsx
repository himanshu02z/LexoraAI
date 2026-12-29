import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  GitCompare,
  Lock,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { MODE_OPTIONS, TONE_OPTIONS } from '../constants/writingOptions';

export const AboutPage: React.FC = () => {
  const pillars = [
    {
      icon: ShieldCheck,
      title: 'Meaning Preserved',
      description:
        'Lexora AI strictly preserves names, dates, numbers, facts, and your original intent unless you explicitly ask to expand.',
    },
    {
      icon: Wand2,
      title: 'Natural Tone Control',
      description:
        'Switch effortlessly between 10 tailored tones — from polished workplace emails to warm, concise, or academic prose.',
    },
    {
      icon: GitCompare,
      title: 'Transparent Explanations',
      description:
        'Every edit includes a readable inline diff and a concise summary of what improved so you grow as a writer.',
    },
    {
      icon: Lock,
      title: 'Privacy & Security First',
      description:
        'API keys stay exclusively on the backend server. No unnecessary personal details are collected or stored.',
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
      <section className="text-center">
        <span className="pill-badge">
          <Sparkles className="h-3.5 w-3.5" />
          About Lexora AI
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white sm:text-4xl">
          Every word. Better.
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
          Lexora AI is built to help you write better, sound smarter, and communicate
          with confidence — without losing your authentic voice.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {pillars.map(({ icon: Icon, title, description }) => (
          <div key={title} className="surface-card p-6">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
              <Icon className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-base font-bold text-navy-900 dark:text-white">
              {title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {description}
            </p>
          </div>
        ))}
      </section>

      <section className="surface-card p-6 sm:p-8">
        <h2 className="text-lg font-bold text-navy-900 dark:text-white">
          10 Tailored Writing Tones
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {TONE_OPTIONS.map((tone) => (
            <div
              key={tone.id}
              className="flex items-start gap-2.5 rounded-xl bg-slate-50/70 p-3 dark:bg-navy-800/45"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
              <div>
                <p className="text-sm font-semibold text-navy-900 dark:text-white">
                  {tone.label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tone.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="surface-card p-6 sm:p-8">
        <h2 className="text-lg font-bold text-navy-900 dark:text-white">
          6 Improvement Modes
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODE_OPTIONS.map((mode) => (
            <div
              key={mode.id}
              className="rounded-xl border border-slate-200/70 p-3.5 dark:border-slate-800"
            >
              <p className="text-sm font-semibold text-navy-900 dark:text-white">
                {mode.label}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {mode.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="privacy" className="surface-card scroll-mt-24 p-6 sm:p-8">
        <h2 className="text-lg font-bold text-navy-900 dark:text-white">
          Privacy &amp; Data Handling
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Your API credentials are stored solely in backend environment variables and are
          never exposed to the browser. Lexora AI only stores the original text, improved
          output, selected tone, mode, corrections, explanation, and detected language
          in your local SQLite database so you can revisit and delete entries from the
          Writing History page at any time. No names, emails, or personal identifiers
          are stored.
        </p>

        <div className="mt-6">
          <Link to="/" className="btn-primary">
            <span>Open Lexora AI Editor</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
};
