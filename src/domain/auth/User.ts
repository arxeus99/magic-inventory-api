export interface UserProps {
  id?: string;
  email: string;
  username: string;
  googleId: string | null;
  emailVerifiedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Entidad: una cuenta de usuario, autenticada exclusivamente vía Google. Dueña de
 * su propio inventario, buscados y mazos.
 */
export class User {
  private constructor(private props: UserProps) {}

  static create(props: UserProps): User {
    if (!props.email.trim()) {
      throw new Error("User.email no puede estar vacío");
    }
    if (!props.username.trim()) {
      throw new Error("User.username no puede estar vacío");
    }
    return new User({ ...props, email: props.email.trim().toLowerCase(), username: props.username.trim() });
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get email(): string {
    return this.props.email;
  }

  get username(): string {
    return this.props.username;
  }

  get googleId(): string | null {
    return this.props.googleId;
  }

  get emailVerifiedAt(): Date | null {
    return this.props.emailVerifiedAt;
  }

  get isEmailVerified(): boolean {
    return this.props.emailVerifiedAt !== null;
  }

  get createdAt(): Date | undefined {
    return this.props.createdAt;
  }

  markEmailVerified(): void {
    this.props.emailVerifiedAt = new Date();
  }

  /** Vincula esta cuenta (creada antes con Google, o legacy) a un ID de cuenta de Google. */
  linkGoogleId(googleId: string): void {
    this.props.googleId = googleId;
  }

  toProps(): UserProps {
    return { ...this.props };
  }
}
