export const RARITIES = ["common", "uncommon", "rare", "special", "mythic", "bonus"] as const;

export type Rarity = (typeof RARITIES)[number];

export function isRarity(value: string): value is Rarity {
  return (RARITIES as readonly string[]).includes(value);
}
