import { search as fuzzySearch } from "fast-fuzzy";

export interface FuzzyCandidate<T> {
  item: T;
  score: number;
}

/** Ordena `items` por similitud de `key(item)` contra `query`, de más a menos parecido. */
export function rankBySimilarity<T>(query: string, items: T[], key: (item: T) => string): FuzzyCandidate<T>[] {
  if (items.length === 0) return [];
  const keyed = items.map((item) => ({ item, text: key(item) }));
  const ranked = fuzzySearch(query, keyed, {
    keySelector: (entry) => entry.text,
    returnMatchData: true,
  });
  return ranked.map((r) => ({ item: r.item.item, score: r.score }));
}
