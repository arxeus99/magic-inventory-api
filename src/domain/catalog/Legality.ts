export const LEGALITY_STATUSES = ["legal", "not_legal", "banned", "restricted"] as const;
export type LegalityStatus = (typeof LEGALITY_STATUSES)[number];

/** Formato de Magic (p.ej. "standard", "commander") -> estado de legalidad de una carta en él. */
export type Legalities = Record<string, LegalityStatus>;

export function legalityOf(legalities: Legalities, format: string): LegalityStatus {
  return legalities[format] ?? "not_legal";
}
