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
});

export const env = envSchema.parse(process.env);
