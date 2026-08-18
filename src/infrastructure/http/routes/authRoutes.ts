import { Router } from "express";
import { TokenService } from "../../../domain/auth/TokenService";
import { AuthController } from "../controllers/AuthController";
import { asyncHandler } from "../asyncHandler";
import { jwtAuth } from "../middleware/jwtAuth";

export function authRoutes(controller: AuthController, tokenService: TokenService): Router {
  const router = Router();

  router.post("/google", asyncHandler(controller.google));
  router.get("/me", jwtAuth(tokenService), asyncHandler(controller.me));

  return router;
}
