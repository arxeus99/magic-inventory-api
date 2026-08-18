import { Request, Response } from "express";
import { z } from "zod";
import { LoginWithGoogleUseCase } from "../../../application/auth/LoginWithGoogleUseCase";
import { UserRepository } from "../../../domain/auth/UserRepository";
import { NotFoundError } from "../../../shared/errors/AppError";
import { parseOrThrow } from "../../../shared/utils/validate";
import { serializeUser } from "../serializers";

const googleLoginSchema = z.object({
  idToken: z.string().min(1),
});

export class AuthController {
  constructor(
    private readonly loginWithGoogleUseCase: LoginWithGoogleUseCase,
    private readonly userRepository: UserRepository,
    private readonly adminEmails: Set<string>,
  ) {}

  google = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(googleLoginSchema, req.body);
    const { token, user } = await this.loginWithGoogleUseCase.execute(input.idToken);
    res.json({ token, user: serializeUser(user, this.adminEmails.has(user.email)) });
  };

  me = async (req: Request, res: Response): Promise<void> => {
    const user = await this.userRepository.findById(req.userId!);
    if (!user) {
      throw new NotFoundError("No se encontró el usuario");
    }
    res.json({ user: serializeUser(user, this.adminEmails.has(user.email)) });
  };
}
