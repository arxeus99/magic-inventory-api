import { Router } from "express";
import { PreconDeckController } from "../controllers/PreconDeckController";
import { asyncHandler } from "../asyncHandler";

export function preconDeckRoutes(controller: PreconDeckController): Router {
  const router = Router();

  router.get("/search", asyncHandler(controller.search));
  router.get("/:id", asyncHandler(controller.getById));
  router.post("/:id/import", asyncHandler(controller.import));

  return router;
}
