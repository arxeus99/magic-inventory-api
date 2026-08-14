export const CARD_CONDITIONS = ["NM", "LP", "MP", "HP", "DAMAGED"] as const;

export type CardCondition = (typeof CARD_CONDITIONS)[number];

export function isCardCondition(value: string): value is CardCondition {
  return (CARD_CONDITIONS as readonly string[]).includes(value);
}
