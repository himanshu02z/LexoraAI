import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, History, Loader2, RefreshCw, Search } from 'lucide-react';
import { HistoryCard } from '../components/HistoryCard';
import { StatusBanner } from '../components/StatusBanner';
import { TONE_OPTIONS } from '../constants/writingOptions';
import { useHistory } from '../hooks/useHistory';

interface HistoryPageProps {
  onNotify: (message: string) => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({ onNotify }) => {
  const { items, total, isLoading, error, deletingId, refresh, deleteItem } =
    useHistory();
  const [query, setQuery] = useState('');
  const [toneFilter, setToneFilter] = useState<string>('all');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (toneFilter !== 'all' && item.tone !== toneFilter) return false;
      if (!q) return true;
      return (
        item.original_text.toLowerCase().includes(q) ||
        item.improved_text.toLowerCase().includes(q) ||
        item.explanation.toLowerCase().includes(q)
      );
    });
  }, [items, query, toneFilter]);

  const handleCopy = async (text: string, label = 'Copied to clipboard') => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(label);
    } catch {
      onNotify('Unable to copy automatically — please select and copy the text.');
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await deleteItem(id);
    if (ok) {
      onNotify('History entry deleted');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white sm:text-3xl">
            Writing History
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Review, copy, or remove your previous Lexora AI transformations.
            {total > 0 ? ` (${total} saved)` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={isLoading}
          className="btn-secondary self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters */}
      {items.length > 0 && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search original or improved text..."
              aria-label="Search writing history"
              className="w-full rounded-xl border border-slate-200/90 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-500/25 dark:border-slate-700/90 dark:bg-navy-900 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <select
            value={toneFilter}
            onChange={(e) => setToneFilter(e.target.value)}
            aria-label="Filter by tone"
            className="rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-500/25 dark:border-slate-700/90 dark:bg-navy-900 dark:text-slate-200"
          >
            <option value="all">All tones</option>
            {TONE_OPTIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <div className="mt-6">
          <StatusBanner variant="error" message={error} />
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="mt-12 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
          <span className="text-sm">Loading your writing history...</span>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && items.length === 0 && (
        <div className="surface-card mt-8 flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
            <History className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-navy-900 dark:text-white">
            No writing history yet
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Once you improve a sentence or paragraph with Lexora AI, your transformations
            will appear here for easy reference and copying.
          </p>
          <Link to="/" className="btn-primary mt-6">
            <span>Start Writing</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* No matching filter results */}
      {!isLoading && items.length > 0 && filteredItems.length === 0 && (
        <div className="surface-card mt-6 p-10 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No history entries match your search or tone filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setToneFilter('all');
            }}
            className="btn-secondary mt-4"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* List */}
      {!isLoading && filteredItems.length > 0 && (
        <div className="mt-6 space-y-4">
          {filteredItems.map((item) => (
            <HistoryCard
              key={item.id}
              item={item}
              isDeleting={deletingId === item.id}
              onDelete={handleDelete}
              onCopy={handleCopy}
            />
          ))}
        </div>
      )}
    </div>
  );
};
