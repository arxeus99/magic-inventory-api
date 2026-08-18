import { fetch } from "undici";
import { EmailSender } from "../../../domain/auth/EmailSender";
import { ExternalServiceError } from "../../../shared/errors/AppError";

/**
 * Cliente fino sobre la API de Resend (https://resend.com) para el envío de emails
 * transaccionales (código de verificación al registrarse). Mientras no se verifique
 * un dominio propio en Resend, solo se puede enviar desde `onboarding@resend.dev` y
 * únicamente a la dirección con la que se creó la cuenta de Resend (límite de su
 * modo de pruebas, no de esta app).
 */
export class ResendEmailSender implements EmailSender {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send(input: { to: string; subject: string; html: string }): Promise<void> {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new ExternalServiceError(`Resend respondió ${res.status} al enviar el email: ${body}`);
    }
  }
}
