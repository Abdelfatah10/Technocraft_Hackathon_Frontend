import type { z } from "zod";
import type { loginSchema, registerSchema } from "@/lib/validators/auth";
import type { listAudiosSchema } from "@/lib/validators/audio";
import type { listJobsSchema } from "@/lib/validators/jobs";
import type { listLogsSchema } from "@/lib/validators/logs";
import type { saveTranscriptionSchema } from "@/lib/validators/transcription";
import type { listUsersSchema } from "@/lib/validators/users";

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ListAudiosInput = Partial<z.output<typeof listAudiosSchema>>;
export type ListJobsInput = Partial<z.output<typeof listJobsSchema>>;
export type ListLogsInput = Partial<z.output<typeof listLogsSchema>>;
export type ListUsersInput = Partial<z.output<typeof listUsersSchema>>;
export type SaveTranscriptionInput = z.infer<typeof saveTranscriptionSchema>;

export type AudioLanguage = "DARIJA" | "ARABIC" | "FRENCH" | "MIXED" | "UNKNOWN";
export type AudioStatus = "UPLOADED" | "PROCESSING" | "PROCESSED" | "FAILED";
export type AudioClassification =
  | "BILLING"
  | "POWER_OUTAGE"
  | "GAS_LEAK"
  | "METER_ISSUE"
  | "COMPLAINT"
  | "TECHNICAL"
  | "OTHER";
export type JobType = "TRANSCRIPTION" | "CLASSIFICATION" | "CHUNKING" | "FULL_PIPELINE";
export type JobStatus = "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED";
export type LogLevel = "INFO" | "WARN" | "ERROR";

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface ApiResponse<T> {
  success: true;
  data: T;
  code: string;
  message: string;
}

export interface ApiErrorDetail {
  field?: string;
  code: string;
}

export interface Pagination {
  page: number;
  limit?: number;
  pageSize?: number;
  total: number;
  pages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: Pagination;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthUser extends UserProfile {
  email: string;
}

export interface AudioClassificationSummary {
  id: string;
  category: AudioClassification;
  confidence: number | null;
  summary: string | null;
  createdAt: string;
}

export interface AudioJobSummary {
  id: string;
  status: JobStatus;
  progress: number;
  createdAt: string;
  finishedAt: string | null;
}

export interface Audio {
  id: string;
  filename: string;
  duration: number | null;
  size: number | null;
  language: AudioLanguage;
  status: AudioStatus;
  wilayaNumber: number | null;
  location: string | null;
  uploadedById: string | null;
  uploadedBy?: Pick<UserProfile, "id" | "name"> | null;
  transcription?:
    | (Pick<Transcription, "id" | "createdAt"> &
        Partial<
          Pick<
            Transcription,
            "text" | "conversation" | "llmAnalysis"
          >
        >)
    | null;
  classification?: AudioClassificationSummary | null;
  jobs?: AudioJobSummary[];
  createdAt: string;
}

export interface AudioStats {
  totalAudioFiles: number;
  processedAndClassified: number;
  totalAudioHours: number;
}

export interface Transcription {
  id: string;
  audioId: string;
  text: string;
  conversation: TranscriptionTurn[] | null;
  llmAnalysis: LlmTranscriptionAnalysis | null;
  createdAt: string;
}

export interface TranscriptionAnalysis {
  category: AudioClassification;
  confidence: number;
  summary: string;
  conversation: TranscriptionTurn[];
}

export interface LlmTranscriptionAnalysis extends TranscriptionAnalysis {
  language: AudioLanguage;
  wilayaNumber: number | null;
  location: string | null;
}

export interface TranscriptionTurn {
  speaker: "CLIENT" | "SUPPORT";
  text: string;
}

export interface AudioChunk {
  id: string;
  audioId: string;
  index: number;
  startTime: number;
  endTime: number;
  storageKey: string;
  createdAt: string;
  transcription?: TranscriptionChunk | null;
}

export interface TranscriptionChunk {
  id: string;
  audioChunkId: string;
  text: string;
  createdAt: string;
}

export interface Job {
  id: string;
  audioId: string;
  type: JobType;
  status: JobStatus;
  progress: number;
  attempts: number;
  error: string | null;
  metadata: JsonValue | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  audio?: Pick<Audio, "id" | "filename" | "duration" | "language">;
}

export interface LogEntry {
  id: string;
  userId: string | null;
  level: LogLevel;
  action: string;
  message: string | null;
  metadata: JsonValue | null;
  createdAt: string;
  user?: Pick<UserProfile, "id" | "name"> | null;
}

export interface HealthData {
  timestamp: string;
}

export interface DashboardOverview {
  generatedAt: string;
  comparisonPeriod: {
    days: number;
    currentPeriodStartedAt: string;
    previousPeriodStartedAt: string;
  };
  totalAudios: {
    value: number;
    changePercent: number | null;
    currentPeriod: number;
    previousPeriod: number;
  };
  processed: {
    value: number;
    successRatePercent: number;
    changePercent: number | null;
    currentPeriod: number;
    previousPeriod: number;
  };
  transcriptions: {
    value: number;
    changePercent: number | null;
    currentPeriod: number;
    previousPeriod: number;
  };
  classified: {
    value: number;
    percentOfAudios: number;
    changePercent: number | null;
    currentPeriod: number;
    previousPeriod: number;
  };
  averageProcessingTime: {
    seconds: number | null;
    changePercent: number | null;
    previousPeriodSeconds: number | null;
  };
  failedJobs: {
    value: number;
    changePercent: number | null;
    currentPeriod: number;
    previousPeriod: number;
  };
}

export interface DashboardAudioTimeline {
  generatedAt: string;
  period: {
    hours: number;
    startAt: string;
    endAt: string;
  };
  data: Array<{
    hour: string;
    Uploaded: number;
    Processed: number;
    Failed: number;
  }>;
}

export interface DashboardLanguageDistribution {
  generatedAt: string;
  total: number;
  languages: Array<{
    name: AudioLanguage;
    count: number;
    percent: number;
  }>;
}

export interface DashboardClassificationDistribution {
  generatedAt: string;
  total: number;
  classifications: Array<{
    name: AudioClassification;
    count: number;
    percent: number;
  }>;
}

export interface DashboardWilayaDistribution {
  generatedAt: string;
  wilayasWithData: number;
  wilayas: Array<{
    wilayaNumber: number;
    totalAudios: number;
    processedAudios: number;
    failedAudios: number;
    classifiedAudios: number;
    gasLeaks: number;
    powerOutages: number;
    averageConfidence: number | null;
    dominantLanguage: AudioLanguage | null;
  }>;
}
