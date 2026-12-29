import React from 'react';
import { Link } from 'react-router-dom';
import { LexoraLogo } from './LexoraLogo';

export const Footer: React.FC = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-slate-200/80 bg-white/60 transition-colors duration-300 dark:border-slate-800/80 dark:bg-navy-950/60">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div>
            <LexoraLogo size="sm" showTagline />
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Write better, sound smarter, and communicate with confidence. Built with
              clarity, accuracy, and privacy in mind.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-7 gap-y-3 text-sm text-slate-600 dark:text-slate-400">
            <Link
              to="/about"
              className="transition-colors hover:text-brand-600 dark:hover:text-brand-300"
            >
              About
            </Link>
            <Link
              to="/#workspace"
              className="transition-colors hover:text-brand-600 dark:hover:text-brand-300"
            >
              Features
            </Link>
            <Link
              to="/history"
              className="transition-colors hover:text-brand-600 dark:hover:text-brand-300"
            >
              History
            </Link>
            <Link
              to="/about#privacy"
              className="transition-colors hover:text-brand-600 dark:hover:text-brand-300"
            >
              Privacy
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-200/70 pt-6 text-xs text-slate-500 dark:border-slate-800/70 dark:text-slate-500 sm:flex-row sm:items-center">
          <span>© {year} Lexora AI. All rights reserved.</span>
          <span>Every word. Better.</span>
        </div>
      </div>
    </footer>
  );
};
