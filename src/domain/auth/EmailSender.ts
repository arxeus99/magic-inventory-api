/** Puerto: envío de emails transaccionales (Resend en la implementación actual). */
export interface EmailSender {
  send(input: { to: string; subject: string; html: string }): Promise<void>;
}
