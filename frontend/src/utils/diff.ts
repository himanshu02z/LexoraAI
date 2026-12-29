/**
 * Token-level LCS diff utility for comparing original and improved text.
 * Produces segments typed as 'equal' | 'added' | 'removed' | 'modified'.
 */

export type DiffSegmentType = 'equal' | 'added' | 'removed';

export interface DiffSegment {
  type: DiffSegmentType;
  value: string;
}

export interface DiffSummary {
  segments: DiffSegment[];
  addedCount: number;
  removedCount: number;
  hasChanges: boolean;
}

function tokenize(text: string): string[] {
  // Split while preserving whitespace and punctuation as distinct tokens for clean highlights
  return text.match(/\S+|\s+/g) ?? [];
}

function mergeSegments(raw: DiffSegment[]): DiffSegment[] {
  const merged: DiffSegment[] = [];
  for (const seg of raw) {
    if (!seg.value) continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.type === seg.type) {
      prev.value += seg.value;
    } else {
      merged.push({ ...seg });
    }
  }
  return merged;
}

/**
 * Computes a clean word-preserving diff between original and improved text.
 * Falls back gracefully to a simple block diff for extremely large inputs.
 */
export function computeWordDiff(original: string, improved: string): DiffSummary {
  if (original === improved) {
    return {
      segments: [{ type: 'equal', value: improved }],
      addedCount: 0,
      removedCount: 0,
      hasChanges: false,
    };
  }

  const a = tokenize(original);
  const b = tokenize(improved);

  // Guard against excessive memory allocation on very large texts
  if (a.length * b.length > 160_000) {
    return {
      segments: [
        { type: 'removed', value: original },
        { type: 'added', value: improved },
      ],
      addedCount: b.filter((t) => /\S/.test(t)).length,
      removedCount: a.filter((t) => /\S/.test(t)).length,
      hasChanges: true,
    };
  }

  const m = a.length;
  const n = b.length;

  // Classic LCS DP matrix stored compactly in Uint32Array rows
  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const raw: DiffSegment[] = [];
  let i = 0;
  let j = 0;
  let addedCount = 0;
  let removedCount = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      raw.push({ type: 'equal', value: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: 'removed', value: a[i] });
      if (/\S/.test(a[i])) removedCount++;
      i++;
    } else {
      raw.push({ type: 'added', value: b[j] });
      if (/\S/.test(b[j])) addedCount++;
      j++;
    }
  }

  while (i < m) {
    raw.push({ type: 'removed', value: a[i] });
    if (/\S/.test(a[i])) removedCount++;
    i++;
  }

  while (j < n) {
    raw.push({ type: 'added', value: b[j] });
    if (/\S/.test(b[j])) addedCount++;
    j++;
  }

  return {
    segments: mergeSegments(raw),
    addedCount,
    removedCount,
    hasChanges: addedCount > 0 || removedCount > 0,
  };
}
