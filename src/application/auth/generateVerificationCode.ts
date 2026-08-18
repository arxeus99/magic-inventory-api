import { randomInt } from "node:crypto";

/** Código numérico de 6 cifras, fácil de teclear desde un email. */
export function generateVerificationCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}
