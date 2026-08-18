import { EmailVerificationCode as PrismaCodeRow, PrismaClient } from "@prisma/client";
import { EmailVerificationCode } from "../../../domain/auth/EmailVerificationCode";
import { EmailVerificationCodeRepository } from "../../../domain/auth/EmailVerificationCodeRepository";

function toDomain(row: PrismaCodeRow): EmailVerificationCode {
  return EmailVerificationCode.create({
    id: row.id,
    userId: row.userId,
    codeHash: row.codeHash,
    expiresAt: row.expiresAt,
    consumedAt: row.consumedAt,
    attempts: row.attempts,
    createdAt: row.createdAt,
  });
}

export class PrismaEmailVerificationCodeRepository implements EmailVerificationCodeRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<EmailVerificationCode | null> {
    const row = await this.prisma.emailVerificationCode.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async findLatestByUserId(userId: string): Promise<EmailVerificationCode | null> {
    const row = await this.prisma.emailVerificationCode.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return row ? toDomain(row) : null;
  }

  async save(code: EmailVerificationCode): Promise<EmailVerificationCode> {
    const props = code.toProps();
    const data = {
      userId: props.userId,
      codeHash: props.codeHash,
      expiresAt: props.expiresAt,
      consumedAt: props.consumedAt,
      attempts: props.attempts,
    };

    const row = props.id
      ? await this.prisma.emailVerificationCode.update({ where: { id: props.id }, data })
      : await this.prisma.emailVerificationCode.create({ data });

    return toDomain(row);
  }
}
