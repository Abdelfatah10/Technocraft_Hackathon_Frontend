import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email();

const passwordSchema = z
  .string()
  .min(8);

export const registerSchema = z.strictObject({
  name: z.string().trim().min(1),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: passwordSchema,
});
