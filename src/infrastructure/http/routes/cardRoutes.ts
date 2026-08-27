import { Router } from "express";
import { CardController } from "../controllers/CardController";
import { asyncHandler } from "../asyncHandler";

export function cardRoutes(controller: CardController): Router {
  const router = Router();

  router.post("/identify", asyncHandler(controller.identify));
  router.get("/", asyncHandler(controller.search));
  router.get("/printings", asyncHandler(controller.listPrintings));
  router.get("/autocomplete", asyncHandler(controller.autocomplete));
  router.get("/oracle/:oracleId/ownership", asyncHandler(controller.getOwnership));
  router.get("/:id", asyncHandler(controller.getById));
  router.get("/:id/price-history", asyncHandler(controller.priceHistory));

  return router;
}
