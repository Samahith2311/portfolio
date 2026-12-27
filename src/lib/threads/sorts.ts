export const algorithms = ['quick', 'merge', 'heap', 'insertion'] as const;
export type Algorithm = (typeof algorithms)[number];

export interface SortRun {
  /** The array after every move, starting with the input. */
  states: number[][];
  comparisons: number;
  moves: number;
}

interface Tape {
  less(i: number, j: number): boolean;
  swap(i: number, j: number): void;
  /** Take the item at `from` and insert it at `to`. */
  insert(from: number, to: number): void;
}

const sorts: Record<Algorithm, (n: number, tape: Tape) => void> = {
  quick(n, t) {
    const run = (lo: number, hi: number) => {
      if (lo >= hi) return;
      let i = lo;
      for (let j = lo; j < hi; j++) if (t.less(j, hi)) t.swap(i++, j);
      t.swap(i, hi);
      run(lo, i - 1);
      run(i + 1, hi);
    };
    run(0, n - 1);
  },
  merge(n, t) {
    const run = (lo: number, hi: number) => {
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      run(lo, mid);
      run(mid, hi);
      for (let i = lo, j = mid; i < j && j < hi; i++) if (t.less(j, i)) t.insert(j++, i);
    };
    run(0, n);
  },
  heap(n, t) {
    const sift = (i: number, end: number) => {
      for (;;) {
        let big = i;
        for (const child of [2 * i + 1, 2 * i + 2]) if (child < end && t.less(big, child)) big = child;
        if (big === i) return;
        t.swap(i, big);
        i = big;
      }
    };
    for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n);
    for (let end = n - 1; end > 0; end--) {
      t.swap(0, end);
      sift(0, end);
    }
  },
  insertion(n, t) {
    for (let i = 1; i < n; i++) for (let j = i; j > 0 && t.less(j, j - 1); j--) t.swap(j, j - 1);
  },
};

/** Run a real sort on `input` and keep a record of every move it makes. */
export function recordSort(algorithm: Algorithm, input: readonly number[]): SortRun {
  const a = [...input];
  const run: SortRun = { states: [[...a]], comparisons: 0, moves: 0 };
  const moved = () => {
    run.moves++;
    run.states.push([...a]);
  };
  sorts[algorithm](a.length, {
    less(i, j) {
      run.comparisons++;
      return a[i] < a[j];
    },
    swap(i, j) {
      if (i === j) return;
      [a[i], a[j]] = [a[j], a[i]];
      moved();
    },
    insert(from, to) {
      a.splice(to, 0, a.splice(from, 1)[0]);
      moved();
    },
  });
  return run;
}

export function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
