import { apiRequest } from "./client";
import type { HealthData } from "@/types/api";

export const healthApi = {
  check() {
    return apiRequest<HealthData>("/health");
  },
};
