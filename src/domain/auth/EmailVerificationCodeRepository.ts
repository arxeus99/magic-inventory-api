import { EmailVerificationCode } from "./EmailVerificationCode";

export interface EmailVerificationCodeRepository {
  findById(id: string): Promise<EmailVerificationCode | null>;
  /** El código más reciente creado para ese usuario (haya sido consumido/expirado o no). */
  findLatestByUserId(userId: string): Promise<EmailVerificationCode | null>;
  save(code: EmailVerificationCode): Promise<EmailVerificationCode>;
}
