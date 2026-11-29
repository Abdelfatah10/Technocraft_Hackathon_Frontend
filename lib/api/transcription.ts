import { apiRequest } from "./client";
import { saveTranscriptionSchema } from "@/lib/validators/transcription";
import type { SaveTranscriptionInput, Transcription } from "@/types/api";

const transcriptionPath = (audioId: string) =>
  `/audios/${encodeURIComponent(audioId)}/transcription`;

export const transcriptionApi = {
  get(audioId: string) {
    return apiRequest<Transcription>(transcriptionPath(audioId));
  },

  save(audioId: string, input: SaveTranscriptionInput) {
    return apiRequest<Transcription>(transcriptionPath(audioId), {
      method: "PUT",
      body: saveTranscriptionSchema.parse(input),
    });
  },

  delete(audioId: string) {
    return apiRequest<null>(transcriptionPath(audioId), { method: "DELETE" });
  },
};
