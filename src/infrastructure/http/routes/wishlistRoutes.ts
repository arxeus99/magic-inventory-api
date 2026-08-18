import { Router } from "express";
import { WishlistController } from "../controllers/WishlistController";
import { asyncHandler } from "../asyncHandler";

export function wishlistRoutes(controller: WishlistController): Router {
  const router = Router();

  router.post("/", asyncHandler(controller.add));
  router.get("/", asyncHandler(controller.list));
  router.patch("/:id", asyncHandler(controller.update));
  router.delete("/:id", asyncHandler(controller.remove));
  router.post("/:id/move-to-collection", asyncHandler(controller.moveToInventory));

  return router;
}
