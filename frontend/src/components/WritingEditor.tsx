import React, { useRef } from 'react';
import { ClipboardPaste, Sparkles, Trash2 } from 'lucide-react';
import { EDITOR_PLACEHOLDER, SAMPLE_PROMPTS } from '../constants/writingOptions';
import { getTextStats } from '../utils/textStats';

interface WritingEditorProps {
  value: string;
  onChange: (value: string) => void;
  maxChars: number;
  disabled?: boolean;
  onNotify: (msg: string) => void;
}

export const WritingEditor: React.FC<WritingEditorProps> = ({
  value,
  onChange,
  maxChars,
  disabled = false,
  onNotify,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const stats = getTextStats(value);
  const isOverLimit = value.length > maxChars;
  const nearLimit = !isOverLimit && value.length >= maxChars * 0.9;
  const usagePercent = Math.min(100, (value.length / Math.max(1, maxChars)) * 100);

  const handlePaste = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const pasted = await navigator.clipboard.readText();
        if (pasted) {
          onChange(pasted);
          onNotify('Text pasted from clipboard');
          textareaRef.current?.focus();
          return;
        }
      }
      textareaRef.current?.focus();
      onNotify('Use Ctrl+V / Cmd+V to paste into the editor');
    } catch {
      textareaRef.current?.focus();
      onNotify('Clipboard permission unavailable — use Ctrl+V / Cmd+V');
    }
  };

  const handleClear = () => {
    onChange('');
    textareaRef.current?.focus();
  };

  const handleUseSample = () => {
    const nextIndex =
      value.trim() === ''
        ? 0
        : (SAMPLE_PROMPTS.indexOf(value.trim()) + 1) % SAMPLE_PROMPTS.length;
    onChange(SAMPLE_PROMPTS[nextIndex]);
    textareaRef.current?.focus();
  };

  return (
    <div className="surface-card overflow-hidden focus-within:border-brand-400 focus-within:shadow-glow dark:focus-within:border-brand-500/70">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-slate-800/80 sm:px-5">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Your Text
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleUseSample}
            disabled={disabled}
            className="btn-ghost"
            title="Insert a sample sentence to try Lexora AI"
          >
            <Sparkles className="h-3.5 w-3.5 text-brand-500" />
            <span>Try sample</span>
          </button>
          <button
            type="button"
            onClick={handlePaste}
            disabled={disabled}
            className="btn-ghost"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span>Paste</span>
          </button>
          <button
            type="button"
            onClick={handleClear}
            disabled={disabled || value.length === 0}
            className="btn-ghost hover:text-rose-600 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Textarea */}
      <div className="p-4 sm:p-5">
        <label htmlFor="lexora-editor" className="sr-only">
          Text to improve
        </label>
        <textarea
          id="lexora-editor"
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          rows={6}
          placeholder={EDITOR_PLACEHOLDER}
          aria-invalid={isOverLimit}
          className="w-full resize-y bg-transparent text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60 dark:text-slate-100 dark:placeholder:text-slate-500 sm:text-[17px]"
        />
      </div>

      {/* Subtle progress bar */}
      <div className="h-0.5 w-full bg-slate-100 dark:bg-slate-800/80">
        <div
          className={`h-full transition-all duration-200 ${
            isOverLimit
              ? 'bg-rose-500'
              : nearLimit
              ? 'bg-amber-500'
              : 'bg-brand-500'
          }`}
          style={{ width: `${usagePercent}%` }}
        />
      </div>

      {/* Footer stats */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 px-4 py-2.5 text-xs dark:bg-navy-800/40 sm:px-5">
        <div className="flex items-center gap-4 text-slate-500 dark:text-slate-400">
          <span>
            <strong className="font-semibold text-slate-700 dark:text-slate-200">
              {stats.words.toLocaleString()}
            </strong>{' '}
            {stats.words === 1 ? 'word' : 'words'}
          </span>
          <span
            className={
              isOverLimit
                ? 'font-semibold text-rose-600 dark:text-rose-400'
                : nearLimit
                ? 'font-medium text-amber-600 dark:text-amber-400'
                : ''
            }
          >
            <strong
              className={
                isOverLimit
                  ? 'font-semibold'
                  : 'font-semibold text-slate-700 dark:text-slate-200'
              }
            >
              {value.length.toLocaleString()}
            </strong>{' '}
            / {maxChars.toLocaleString()} chars
          </span>
        </div>

        {isOverLimit ? (
          <span className="font-medium text-rose-600 dark:text-rose-400">
            Exceeds limit by {(value.length - maxChars).toLocaleString()} characters
          </span>
        ) : (
          <span className="hidden text-slate-400 dark:text-slate-500 sm:inline">
            Preserves meaning & facts automatically
          </span>
        )}
      </div>
    </div>
  );
};
