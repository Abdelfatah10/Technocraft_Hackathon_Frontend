import { z } from "zod";

export const listLogsSchema = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  level: z.enum(["INFO", "WARN", "ERROR"]).optional(),
  action: z.string().trim().min(1).max(120).optional(),
  userId: z.string().trim().min(1).optional(),
});
