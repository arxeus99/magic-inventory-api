export interface PreconDeckCardRef {
  scryfallId: string;
  name: string;
  quantity: number;
  isCommander: boolean;
}

export interface PreconDeckProps {
  id?: string;
  /** Identificador del deck en MTGJSON (su "fileName"), único y estable. */
  mtgjsonCode: string;
  name: string;
  setCode: string;
  releaseDate: Date | null;
  /** Vacío hasta que se cachea bajo demanda (ver PreconDeckCatalogService). */
  cards: PreconDeckCardRef[];
}

/**
 * Entidad de solo lectura: catálogo de mazos preconstruidos oficiales de Commander,
 * espejo de los datos públicos de MTGJSON (que a su vez enlaza cada carta con su id
 * de Scryfall exacto — evita tener que desambiguar ediciones al importar).
 */
export class PreconDeck {
  private constructor(private readonly props: PreconDeckProps) {}

  static create(props: PreconDeckProps): PreconDeck {
    if (!props.name.trim()) {
      throw new Error("PreconDeck.name no puede estar vacío");
    }
    return new PreconDeck(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get mtgjsonCode(): string {
    return this.props.mtgjsonCode;
  }

  get name(): string {
    return this.props.name;
  }

  get setCode(): string {
    return this.props.setCode;
  }

  get releaseDate(): Date | null {
    return this.props.releaseDate;
  }

  get cards(): PreconDeckCardRef[] {
    return this.props.cards.map((c) => ({ ...c }));
  }

  get commanderRef(): PreconDeckCardRef | null {
    return this.props.cards.find((c) => c.isCommander) ?? null;
  }

  get cardsCached(): boolean {
    return this.props.cards.length > 0;
  }

  withCards(cards: PreconDeckCardRef[]): PreconDeck {
    return new PreconDeck({ ...this.props, cards });
  }

  toProps(): PreconDeckProps {
    return { ...this.props, cards: this.cards };
  }
}
