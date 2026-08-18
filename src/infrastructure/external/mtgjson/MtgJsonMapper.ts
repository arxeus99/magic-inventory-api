import { PreconDeckCardRef } from "../../../domain/precon/PreconDeck";
import { MtgJsonDeckFile } from "./MtgJsonTypes";

/**
 * MTGJSON permite más de un comandante (parejas de Partner) pero nuestro dominio
 * Deck solo modela uno. Nos quedamos con el primero como comandante "oficial" y
 * el resto entra como carta normal del mazo — el recuento/singleton sigue siendo
 * correcto, solo se pierde el matiz de "cuál de los dos es el comandante" para el
 * segundo. Caso raro entre los mazos precon reales; documentado como limitación.
 */
export function mapDeckFileToCardRefs(raw: MtgJsonDeckFile): PreconDeckCardRef[] {
  const refs: PreconDeckCardRef[] = [];
  const commanders = raw.commander ?? [];

  commanders.forEach((card, index) => {
    if (!card.identifiers?.scryfallId) return;
    refs.push({
      scryfallId: card.identifiers.scryfallId,
      name: card.name,
      quantity: card.count,
      isCommander: index === 0,
    });
  });

  for (const card of raw.mainBoard) {
    if (!card.identifiers?.scryfallId) continue;
    refs.push({
      scryfallId: card.identifiers.scryfallId,
      name: card.name,
      quantity: card.count,
      isCommander: false,
    });
  }

  return refs;
}
