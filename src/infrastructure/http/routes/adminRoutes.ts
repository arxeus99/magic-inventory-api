import { Router } from "express";
import { AdminController } from "../controllers/AdminController";
import { asyncHandler } from "../asyncHandler";

export function adminRoutes(controller: AdminController): Router {
  const router = Router();
  router.post("/sync-prices", asyncHandler(controller.syncPrices));
  return router;
}
