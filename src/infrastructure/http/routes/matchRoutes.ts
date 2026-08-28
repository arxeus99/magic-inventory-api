import { Router } from "express";
import { MatchController } from "../controllers/MatchController";
import { asyncHandler } from "../asyncHandler";

export function matchRoutes(controller: MatchController): Router {
  const router = Router();

  router.post("/", asyncHandler(controller.create));
  router.post("/join", asyncHandler(controller.join));
  router.get("/:id", asyncHandler(controller.getState));
  router.post("/:id/start", asyncHandler(controller.start));
  router.post("/:id/actions", asyncHandler(controller.applyAction));
  router.get("/:id/peek", asyncHandler(controller.peekLibrary));

  return router;
}
