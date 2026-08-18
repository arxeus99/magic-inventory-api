export const DECK_FORMATS = ["standard", "commander"] as const;

export type DeckFormat = (typeof DECK_FORMATS)[number];

export function isDeckFormat(value: string): value is DeckFormat {
  return (DECK_FORMATS as readonly string[]).includes(value);
}
