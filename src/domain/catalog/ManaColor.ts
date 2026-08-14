export const MANA_COLORS = ["W", "U", "B", "R", "G"] as const;

export type ManaColor = (typeof MANA_COLORS)[number];

export function isManaColor(value: string): value is ManaColor {
  return (MANA_COLORS as readonly string[]).includes(value);
}

/** Cartas sin color (artefactos incoloros, tierras, etc.) tienen colors: []. */
export function isColorless(colors: readonly string[]): boolean {
  return colors.length === 0;
}
