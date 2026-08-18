import { EmailVerificationCodeRepository } from "../../domain/auth/EmailVerificationCodeRepository";
import { UserRepository } from "../../domain/auth/UserRepository";
import { NotFoundError, ValidationError } from "../../shared/errors/AppError";
import { VerificationCodeService } from "./VerificationCodeService";

const RESEND_COOLDOWN_SECONDS = 60;

export class ResendVerificationCodeUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly verificationCodeRepository: EmailVerificationCodeRepository,
    private readonly verificationCodeService: VerificationCodeService,
  ) {}

  async execute(email: string): Promise<void> {
    const user = await this.userRepository.findByEmail(email.trim().toLowerCase());
    if (!user) {
      throw new NotFoundError("No se encontró ninguna cuenta con ese email");
    }
    if (user.isEmailVerified) {
      throw new ValidationError("Esa cuenta ya está verificada");
    }

    const latestCode = await this.verificationCodeRepository.findLatestByUserId(user.id!);
    if (latestCode) {
      const props = latestCode.toProps();
      const secondsSinceLast = (Date.now() - (props.createdAt?.getTime() ?? 0)) / 1000;
      if (secondsSinceLast < RESEND_COOLDOWN_SECONDS) {
        throw new ValidationError(`Espera ${Math.ceil(RESEND_COOLDOWN_SECONDS - secondsSinceLast)}s antes de pedir otro código`);
      }
    }

    await this.verificationCodeService.issueAndSend(user);
  }
}
