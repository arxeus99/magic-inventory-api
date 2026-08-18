/**
 * Orden fijo de agrupación por tipo principal — el mismo criterio en inventario y
 * mazos, para que las cartas de un mismo tipo queden siempre contiguas sin importar
 * cómo se ordene dentro de cada grupo (nombre, rareza, etc).
 */
const TYPE_PRIORITY_ORDER = [
  "Planeswalker",
  "Battle",
  "Creature",
  "Instant",
  "Sorcery",
  "Artifact",
  "Enchantment",
  "Land",
] as const;

export function primaryTypePriority(typeLine: string | null | undefined): number {
  if (!typeLine) return TYPE_PRIORITY_ORDER.length;
  for (let i = 0; i < TYPE_PRIORITY_ORDER.length; i++) {
    if (typeLine.includes(TYPE_PRIORITY_ORDER[i])) return i;
  }
  return TYPE_PRIORITY_ORDER.length;
}
