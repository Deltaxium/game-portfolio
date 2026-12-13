export type Rng = {
  next: () => number;
  range: (min: number, max: number) => number;
  pick: <T>(items: T[]) => T;
};

export function createRng(seed: number): Rng {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    range: (min, max) => min + next() * (max - min),
    pick: (items) => items[Math.max(0, Math.min(items.length - 1, Math.floor(next() * items.length)))],
  };
}
