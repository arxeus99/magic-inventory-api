import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().int().positive().default(3000),
  API_KEY: z.string().min(1),
  SCRYFALL_BASE_URL: z.string().url().default("https://api.scryfall.com"),
});

export const env = envSchema.parse(process.env);
