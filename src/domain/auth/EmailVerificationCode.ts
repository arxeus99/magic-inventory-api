export interface EmailVerificationCodeProps {
  id?: string;
  userId: string;
  codeHash: string;
  expiresAt: Date;
  consumedAt: Date | null;
  attempts: number;
  createdAt?: Date;
}

const MAX_ATTEMPTS = 5;

/** Entidad: un código de un solo uso enviado por email, con expiración y límite de intentos. */
export class EmailVerificationCode {
  private constructor(private props: EmailVerificationCodeProps) {}

  static create(props: EmailVerificationCodeProps): EmailVerificationCode {
    return new EmailVerificationCode(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get codeHash(): string {
    return this.props.codeHash;
  }

  get expiresAt(): Date {
    return this.props.expiresAt;
  }

  get consumedAt(): Date | null {
    return this.props.consumedAt;
  }

  get attempts(): number {
    return this.props.attempts;
  }

  get isExpired(): boolean {
    return this.props.expiresAt.getTime() < Date.now();
  }

  get isConsumed(): boolean {
    return this.props.consumedAt !== null;
  }

  get hasTooManyAttempts(): boolean {
    return this.props.attempts >= MAX_ATTEMPTS;
  }

  /** Si el código todavía se puede intentar verificar (ni expirado, ni usado, ni bloqueado por intentos). */
  get isUsable(): boolean {
    return !this.isExpired && !this.isConsumed && !this.hasTooManyAttempts;
  }

  registerFailedAttempt(): void {
    this.props.attempts += 1;
  }

  markConsumed(): void {
    this.props.consumedAt = new Date();
  }

  toProps(): EmailVerificationCodeProps {
    return { ...this.props };
  }
}
