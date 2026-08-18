import { Router } from "express";
import { InventoryController } from "../controllers/InventoryController";
import { asyncHandler } from "../asyncHandler";

export function inventoryRoutes(controller: InventoryController): Router {
  const router = Router();

  router.post("/", asyncHandler(controller.add));
  router.get("/", asyncHandler(controller.list));
  router.get("/value", asyncHandler(controller.value));
  router.get("/sets", asyncHandler(controller.sets));
  router.patch("/:id", asyncHandler(controller.update));
  router.delete("/:id", asyncHandler(controller.remove));

  return router;
}
