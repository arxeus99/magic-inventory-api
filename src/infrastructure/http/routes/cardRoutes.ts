import { Router } from "express";
import multer from "multer";
import { CardController } from "../controllers/CardController";
import { asyncHandler } from "../asyncHandler";

// En memoria (no a disco): la imagen solo hace falta un instante para calcular su hash.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

export function cardRoutes(controller: CardController): Router {
  const router = Router();

  router.post("/identify", asyncHandler(controller.identify));
  router.post("/recognize", upload.single("image"), asyncHandler(controller.recognize));
  router.get("/", asyncHandler(controller.search));
  router.get("/printings", asyncHandler(controller.listPrintings));
  router.get("/autocomplete", asyncHandler(controller.autocomplete));
  router.get("/oracle/:oracleId/ownership", asyncHandler(controller.getOwnership));
  router.get("/:id", asyncHandler(controller.getById));
  router.get("/:id/price-history", asyncHandler(controller.priceHistory));

  return router;
}
