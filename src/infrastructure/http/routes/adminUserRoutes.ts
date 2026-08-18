import { Router } from "express";
import { AdminUserController } from "../controllers/AdminUserController";
import { asyncHandler } from "../asyncHandler";

export function adminUserRoutes(controller: AdminUserController): Router {
  const router = Router();

  router.get("/", asyncHandler(controller.list));
  router.delete("/:id", asyncHandler(controller.remove));

  return router;
}
