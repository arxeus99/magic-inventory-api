import { Router } from "express";
import { TokenService } from "../../../domain/auth/TokenService";
import { AuthController } from "../controllers/AuthController";
import { asyncHandler } from "../asyncHandler";
import { jwtAuth } from "../middleware/jwtAuth";

export function authRoutes(controller: AuthController, tokenService: TokenService): Router {
  const router = Router();

  router.post("/register", asyncHandler(controller.register));
  router.post("/verify-email", asyncHandler(controller.verifyEmail));
  router.post("/resend-code", asyncHandler(controller.resendCode));
  router.post("/login", asyncHandler(controller.login));
  router.get("/me", jwtAuth(tokenService), asyncHandler(controller.me));

  return router;
}
