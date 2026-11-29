import { apiRequest, toQueryString } from "./client";
import { listLogsSchema } from "@/lib/validators/logs";
import type { ListLogsInput, LogEntry, PaginatedResult } from "@/types/api";

export const logsApi = {
  list(input: ListLogsInput = {}) {
    const query = listLogsSchema.parse(input);
    return apiRequest<PaginatedResult<LogEntry>>(`/logs${toQueryString(query)}`);
  },

  get(logId: string) {
    return apiRequest<LogEntry>(`/logs/${encodeURIComponent(logId)}`);
  },
};
