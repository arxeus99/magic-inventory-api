import { Router } from "express";
import { DeckController } from "../controllers/DeckController";
import { asyncHandler } from "../asyncHandler";

export function deckRoutes(controller: DeckController): Router {
  const router = Router();

  router.post("/", asyncHandler(controller.create));
  router.get("/", asyncHandler(controller.list));
  router.get("/:id", asyncHandler(controller.getById));
  router.get("/:id/precon-diff", asyncHandler(controller.getPreconDiff));
  router.get("/:id/tokens", asyncHandler(controller.getTokens));
  router.patch("/:id", asyncHandler(controller.update));
  router.delete("/:id", asyncHandler(controller.remove));
  router.post("/:id/cards", asyncHandler(controller.addCard));
  router.patch("/:id/cards/:cardId", asyncHandler(controller.setCardQuantity));
  router.delete("/:id/cards/:cardId", asyncHandler(controller.removeCard));

  return router;
}
