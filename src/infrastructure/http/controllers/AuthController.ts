import { Request, Response } from "express";
import { z } from "zod";
import { LoginUseCase } from "../../../application/auth/LoginUseCase";
import { RegisterUserUseCase } from "../../../application/auth/RegisterUserUseCase";
import { ResendVerificationCodeUseCase } from "../../../application/auth/ResendVerificationCodeUseCase";
import { VerifyEmailUseCase } from "../../../application/auth/VerifyEmailUseCase";
import { UserRepository } from "../../../domain/auth/UserRepository";
import { NotFoundError } from "../../../shared/errors/AppError";
import { parseOrThrow } from "../../../shared/utils/validate";
import { serializeUser } from "../serializers";

const registerSchema = z.object({
  email: z.string().email(),
  username: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_.-]+$/, "El usuario solo puede tener letras, números, puntos, guiones y guion bajo"),
  password: z.string().min(8),
});

const verifyEmailSchema = z.object({
  email: z.string().email(),
  code: z.string().min(4).max(10),
});

const resendCodeSchema = z.object({
  email: z.string().email(),
});

const loginSchema = z.object({
  emailOrUsername: z.string().min(1),
  password: z.string().min(1),
});

export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly verifyEmailUseCase: VerifyEmailUseCase,
    private readonly resendVerificationCodeUseCase: ResendVerificationCodeUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly userRepository: UserRepository,
    private readonly adminEmails: Set<string>,
  ) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(registerSchema, req.body);
    const result = await this.registerUserUseCase.execute(input);
    res.status(201).json(result);
  };

  verifyEmail = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(verifyEmailSchema, req.body);
    const { token, user } = await this.verifyEmailUseCase.execute(input);
    res.json({ token, user: serializeUser(user, this.adminEmails.has(user.email)) });
  };

  resendCode = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(resendCodeSchema, req.body);
    await this.resendVerificationCodeUseCase.execute(input.email);
    res.status(204).send();
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const input = parseOrThrow(loginSchema, req.body);
    const { token, user } = await this.loginUseCase.execute(input);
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
