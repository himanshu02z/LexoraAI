import React from 'react';
import { CheckCircle2, Lightbulb } from 'lucide-react';

interface ExplanationPanelProps {
  explanation: string;
  corrections: string[];
}

export const ExplanationPanel: React.FC<ExplanationPanelProps> = ({
  explanation,
  corrections,
}) => {
  if (!explanation && corrections.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Explanation of improvements"
      className="surface-card p-5 animate-fade-in-up"
    >
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
          <Lightbulb className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-sm font-bold text-navy-900 dark:text-white">
            What Lexora Improved
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Concise breakdown of the key edits made to your writing
          </p>
        </div>
      </div>

      {explanation && (
        <p className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-navy-800/50 dark:text-slate-200">
          {explanation}
        </p>
      )}

      {corrections.length > 0 && (
        <ul className="mt-4 space-y-2">
          {corrections.map((item, index) => (
            <li
              key={index}
              className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
