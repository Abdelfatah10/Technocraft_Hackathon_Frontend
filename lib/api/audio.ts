import {
  apiRequest,
  apiRequestBlob,
  apiRequestWithUploadProgress,
  toQueryString,
} from "./client";
import { listAudiosSchema } from "@/lib/validators/audio";
import type {
  Audio,
  AudioChunk,
  AudioStats,
  ListAudiosInput,
  PaginatedResult,
} from "@/types/api";

const audioPath = (audioId: string) => `/audios/${encodeURIComponent(audioId)}`;

export const audioApi = {
  upload(file: File, onUploadProgress?: (progress: number) => void) {
    const body = new FormData();
    body.append("audio", file, file.name);
    if (onUploadProgress) {
      return apiRequestWithUploadProgress<Audio>("/audios", body, onUploadProgress);
    }
    return apiRequest<Audio>("/audios", { method: "POST", body });
  },

  list(input: ListAudiosInput = {}) {
    const query = listAudiosSchema.parse(input);
    return apiRequest<PaginatedResult<Audio>>(`/audios${toQueryString(query)}`);
  },

  stats() {
    return apiRequest<AudioStats>("/audios/stats");
  },

  get(audioId: string) {
    return apiRequest<Audio>(audioPath(audioId));
  },

  download(audioId: string) {
    return apiRequestBlob(`${audioPath(audioId)}/file`);
  },

  listChunks(audioId: string) {
    return apiRequest<AudioChunk[]>(`${audioPath(audioId)}/chunks`);
  },

  delete(audioId: string) {
    return apiRequest<null>(audioPath(audioId), { method: "DELETE" });
  },
};
