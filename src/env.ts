import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().positive().default(3000),
  API_KEY: z.string().min(1),
  SCRYFALL_BASE_URL: z.string().url().default("https://api.scryfall.com"),
  JWT_SECRET: z.string().min(16),
  RESEND_API_KEY: z.string().min(1),
  EMAIL_FROM: z.string().min(1).default("Magic Inventory <onboarding@resend.dev>"),
  ADMIN_EMAILS: z.string().optional().default(""),
});

export const env = envSchema.parse(process.env);

/** Emails con permisos de superadministrador (panel /admin), en minúsculas. */
export const adminEmails = new Set(
  env.ADMIN_EMAILS.split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);
