export const toFa = (n: number | string) =>
  String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);

export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const randomInt = (min: number, max: number) =>
  min + Math.floor(Math.random() * (max - min + 1));

export type Deck<T> = { draw: () => T };

/**
 * A shuffled deck: every item is drawn once before anything repeats, and the
 * first card after a reshuffle never equals the last card of the previous pile.
 */
export function createDeck<T>(items: readonly T[]): Deck<T> {
  let pile: T[] = [];
  let last: T | undefined;
  return {
    draw() {
      if (pile.length === 0) {
        pile = shuffle(items);
        if (pile.length > 1 && pile[pile.length - 1] === last) {
          [pile[0], pile[pile.length - 1]] = [pile[pile.length - 1], pile[0]];
        }
      }
      const card = pile.pop() as T;
      last = card;
      return card;
    },
  };
}

/** Trim names, drop empty ones and make duplicates unique (علی، علی ۲، ...). */
export function cleanNames(raw: string[]): string[] {
  const seen = new Map<string, number>();
  const out: string[] = [];
  for (const r of raw) {
    const name = r.trim();
    if (!name) continue;
    const count = (seen.get(name) ?? 0) + 1;
    seen.set(name, count);
    out.push(count === 1 ? name : `${name} ${toFa(count)}`);
  }
  return out;
}

export function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return toFa(`${m}:${String(s).padStart(2, '0')}`);
}
