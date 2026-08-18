import { EmailVerificationCodeRepository } from "../../domain/auth/EmailVerificationCodeRepository";
import { PasswordHasher } from "../../domain/auth/PasswordHasher";
import { TokenService } from "../../domain/auth/TokenService";
import { User } from "../../domain/auth/User";
import { UserRepository } from "../../domain/auth/UserRepository";
import { ConflictError, NotFoundError, ValidationError } from "../../shared/errors/AppError";

export interface VerifyEmailInput {
  email: string;
  code: string;
}

export interface VerifyEmailResult {
  token: string;
  user: User;
}

export class VerifyEmailUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly verificationCodeRepository: EmailVerificationCodeRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async execute(input: VerifyEmailInput): Promise<VerifyEmailResult> {
    const user = await this.userRepository.findByEmail(input.email.trim().toLowerCase());
    if (!user) {
      throw new NotFoundError("No se encontró ninguna cuenta con ese email");
    }

    // Este endpoint solo sirve para completar el registro — nunca debe convertirse en
    // una forma alternativa de "iniciar sesión" sin contraseña. Si la cuenta ya está
    // verificada, siempre se rechaza (incluso con un código correcto de una vez
    // anterior) en vez de reemitir un token a cambio de un código cualquiera.
    if (user.isEmailVerified) {
      throw new ConflictError("Esa cuenta ya está verificada — inicia sesión normalmente", "ALREADY_VERIFIED");
    }

    const latestCode = await this.verificationCodeRepository.findLatestByUserId(user.id!);
    if (!latestCode || !latestCode.isUsable) {
      throw new ValidationError("El código caducó o ya no es válido — pide uno nuevo");
    }

    const isCorrect = await this.passwordHasher.verify(input.code.trim(), latestCode.codeHash);
    if (!isCorrect) {
      latestCode.registerFailedAttempt();
      await this.verificationCodeRepository.save(latestCode);
      throw new ValidationError("Código incorrecto");
    }

    latestCode.markConsumed();
    await this.verificationCodeRepository.save(latestCode);

    user.markEmailVerified();
    await this.userRepository.save(user);

    const token = this.tokenService.issue(user.id!);
    return { token, user };
  }
}
