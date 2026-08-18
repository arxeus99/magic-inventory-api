/** Puerto: hashing de contraseñas (y de códigos de verificación, mismo mecanismo). */
export interface PasswordHasher {
  hash(plainText: string): Promise<string>;
  verify(plainText: string, hash: string): Promise<boolean>;
}
