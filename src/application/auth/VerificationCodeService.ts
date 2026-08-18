import { EmailVerificationCode } from "../../domain/auth/EmailVerificationCode";
import { EmailVerificationCodeRepository } from "../../domain/auth/EmailVerificationCodeRepository";
import { EmailSender } from "../../domain/auth/EmailSender";
import { PasswordHasher } from "../../domain/auth/PasswordHasher";
import { User } from "../../domain/auth/User";
import { generateVerificationCode } from "./generateVerificationCode";

const CODE_EXPIRY_MINUTES = 15;

/** Genera, guarda (hasheado) y envía por email un código de verificación nuevo para un usuario. */
export class VerificationCodeService {
  constructor(
    private readonly verificationCodeRepository: EmailVerificationCodeRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly emailSender: EmailSender,
  ) {}

  async issueAndSend(user: User): Promise<void> {
    const code = generateVerificationCode();
    const codeHash = await this.passwordHasher.hash(code);

    await this.verificationCodeRepository.save(
      EmailVerificationCode.create({
        userId: user.id!,
        codeHash,
        expiresAt: new Date(Date.now() + CODE_EXPIRY_MINUTES * 60_000),
        consumedAt: null,
        attempts: 0,
      }),
    );

    if (process.env.NODE_ENV !== "production") {
      // eslint-disable-next-line no-console
      console.log(`[dev] Código de verificación para ${user.email}: ${code}`);
    }

    await this.emailSender.send({
      to: user.email,
      subject: "Tu código de verificación de Magic Inventory",
      html: `
        <p>Hola ${user.username},</p>
        <p>Tu código de verificación es:</p>
        <p style="font-size: 28px; font-weight: bold; letter-spacing: 4px;">${code}</p>
        <p>Caduca en ${CODE_EXPIRY_MINUTES} minutos.</p>
      `,
    });
  }
}
