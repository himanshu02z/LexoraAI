import React from 'react';
import { Check } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export const Toast: React.FC<ToastProps> = ({ message }) => {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-fade-in-up"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-navy-900 px-4 py-2 text-xs font-medium text-white shadow-elevated dark:border-brand-500/30 dark:bg-navy-800">
        <Check className="h-3.5 w-3.5 text-brand-400" />
        <span>{message}</span>
      </div>
    </div>
  );
};
