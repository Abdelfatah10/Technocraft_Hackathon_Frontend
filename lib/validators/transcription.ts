import { z } from "zod";

export const saveTranscriptionSchema = z.strictObject({
  text: z.string().trim().min(1).max(1_000_000),
});
