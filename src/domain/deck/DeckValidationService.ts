import { Card } from "../catalog/Card";
import { legalityOf } from "../catalog/Legality";
import { Deck } from "./Deck";

export type DeckViolationCode =
  | "DECK_SIZE"
  | "TOO_MANY_COPIES"
  | "MISSING_COMMANDER"
  | "INVALID_COMMANDER"
  | "COMMANDER_BANNED"
  | "COLOR_IDENTITY"
  | "CARD_BANNED"
  | "CARD_NOT_LEGAL"
  | "UNKNOWN_CARD";

export interface DeckViolation {
  code: DeckViolationCode;
  message: string;
  cardId?: string;
}

export interface DeckValidationResult {
  legal: boolean;
  violations: DeckViolation[];
}

const STANDARD_MIN_SIZE = 60;
const STANDARD_MAX_COPIES = 4;
const COMMANDER_DECK_SIZE = 100;

/**
 * Servicio de dominio: valida una Deck contra las reglas de su formato. Necesita
 * los datos completos de las cartas referenciadas (rareza no importa aquí, pero sí
 * tipo, identidad de color y legalidades) — por eso vive separado de la entidad
 * Deck, que solo conoce ids y cantidades.
 */
export class DeckValidationService {
  validate(deck: Deck, cardsById: Map<string, Card>): DeckValidationResult {
    const violations: DeckViolation[] = [];

    for (const entry of deck.entries) {
      if (!cardsById.has(entry.cardId)) {
        violations.push({
          code: "UNKNOWN_CARD",
          message: `No se pudo cargar la información de una carta del mazo (${entry.cardId}).`,
          cardId: entry.cardId,
        });
      }
    }

    if (deck.format === "standard") {
      this.validateStandard(deck, cardsById, violations);
    } else {
      this.validateCommander(deck, cardsById, violations);
    }

    return { legal: violations.length === 0, violations };
  }

  private validateStandard(deck: Deck, cardsById: Map<string, Card>, violations: DeckViolation[]): void {
    const total = deck.totalCardCount();
    if (total < STANDARD_MIN_SIZE) {
      violations.push({
        code: "DECK_SIZE",
        message: `El mazo tiene ${total} cartas; Standard exige un mínimo de ${STANDARD_MIN_SIZE}.`,
      });
    }

    this.validateCopyLimits(deck.entries, cardsById, violations, STANDARD_MAX_COPIES);
    this.validateLegality(deck.entries, cardsById, "standard", violations);
  }

  private validateCommander(deck: Deck, cardsById: Map<string, Card>, violations: DeckViolation[]): void {
    const commanderId = deck.commanderCardId;
    if (!commanderId) {
      violations.push({ code: "MISSING_COMMANDER", message: "Falta elegir un comandante." });
    } else {
      const commander = cardsById.get(commanderId);
      if (!commander) {
        violations.push({
          code: "UNKNOWN_CARD",
          message: "No se pudo cargar la carta elegida como comandante.",
          cardId: commanderId,
        });
      } else {
        if (!commander.isEligibleCommander()) {
          violations.push({
            code: "INVALID_COMMANDER",
            message: `${commander.name} no puede ser comandante: debe ser una criatura legendaria, o decir explícitamente que puede serlo.`,
            cardId: commander.id,
          });
        }
        if (legalityOf(commander.legalities, "commander") === "banned") {
          violations.push({
            code: "COMMANDER_BANNED",
            message: `${commander.name} está baneada en Commander.`,
            cardId: commander.id,
          });
        }

        const commanderIdentity = new Set(commander.colorIdentity);
        for (const entry of deck.entries) {
          const card = cardsById.get(entry.cardId);
          if (!card) continue;
          const outside = card.colorIdentity.filter((c) => !commanderIdentity.has(c));
          if (outside.length > 0) {
            violations.push({
              code: "COLOR_IDENTITY",
              message: `${card.name} (${card.colorIdentity.join("") || "incoloro"}) queda fuera de la identidad de color del comandante (${commander.colorIdentity.join("") || "incoloro"}).`,
              cardId: card.id,
            });
          }
        }
      }
    }

    const total = deck.totalCardCount() + (commanderId ? 1 : 0);
    if (total !== COMMANDER_DECK_SIZE) {
      violations.push({
        code: "DECK_SIZE",
        message: `El mazo tiene ${total} cartas (comandante incluido); Commander exige exactamente ${COMMANDER_DECK_SIZE}.`,
      });
    }

    this.validateCopyLimits(deck.entries, cardsById, violations, 1);
    this.validateLegality(deck.entries, cardsById, "commander", violations);
  }

  /** Agrupa por oracleId (no por impresión concreta): dos ediciones de la misma carta cuentan juntas. */
  private validateCopyLimits(
    entries: Deck["entries"],
    cardsById: Map<string, Card>,
    violations: DeckViolation[],
    maxCopies: number,
  ): void {
    const totals = new Map<string, { name: string; qty: number; isBasicLand: boolean; cardId: string }>();
    for (const entry of entries) {
      const card = cardsById.get(entry.cardId);
      const key = card?.oracleId ?? entry.cardId;
      const prev = totals.get(key);
      totals.set(key, {
        name: card?.name ?? entry.cardId,
        qty: (prev?.qty ?? 0) + entry.quantity,
        isBasicLand: card?.isBasicLand() ?? false,
        cardId: entry.cardId,
      });
    }
    for (const info of totals.values()) {
      if (info.isBasicLand) continue;
      if (info.qty > maxCopies) {
        const limitDesc = maxCopies === 1 ? "no se permiten copias repetidas" : `máximo ${maxCopies} copias`;
        violations.push({
          code: "TOO_MANY_COPIES",
          message: `${info.name}: ${info.qty} copias (${limitDesc}).`,
          cardId: info.cardId,
        });
      }
    }
  }

  private validateLegality(
    entries: Deck["entries"],
    cardsById: Map<string, Card>,
    format: string,
    violations: DeckViolation[],
  ): void {
    for (const entry of entries) {
      const card = cardsById.get(entry.cardId);
      if (!card) continue; // ya reportado como UNKNOWN_CARD
      const status = legalityOf(card.legalities, format);
      if (status === "banned") {
        violations.push({ code: "CARD_BANNED", message: `${card.name} está baneada en ${format}.`, cardId: card.id });
      } else if (status !== "legal") {
        violations.push({
          code: "CARD_NOT_LEGAL",
          message: `${card.name} no es legal en ${format}.`,
          cardId: card.id,
        });
      }
    }
  }
}
