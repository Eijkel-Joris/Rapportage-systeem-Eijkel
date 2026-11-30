import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: "Vul een geldig e-mailadres in" }));

export const codeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, { message: "De code bestaat uit 6 cijfers" });
