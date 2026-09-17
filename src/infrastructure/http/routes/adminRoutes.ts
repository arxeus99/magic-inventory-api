import { Router } from "express";
import { AdminController } from "../controllers/AdminController";
import { asyncHandler } from "../asyncHandler";

export function adminRoutes(controller: AdminController): Router {
  const router = Router();
  router.post("/sync-prices", asyncHandler(controller.syncPrices));
  router.post("/backfill-image-hashes", asyncHandler(controller.backfillImageHashes));
  return router;
}
