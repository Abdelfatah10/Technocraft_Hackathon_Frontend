import { apiRequest, toQueryString } from "./client";
import { listJobsSchema } from "@/lib/validators/jobs";
import type {
  Job,
  ListJobsInput,
  PaginatedResult,
} from "@/types/api";

const jobPath = (jobId: string) => `/jobs/${encodeURIComponent(jobId)}`;

export const jobsApi = {
  list(input: ListJobsInput = {}) {
    const query = listJobsSchema.parse(input);
    return apiRequest<PaginatedResult<Job>>(`/jobs${toQueryString(query)}`);
  },

  get(jobId: string) {
    return apiRequest<Job>(jobPath(jobId));
  },
};
