import { apiRequest, toQueryString } from "./client";
import type {
  DashboardAudioTimeline,
  DashboardClassificationDistribution,
  DashboardLanguageDistribution,
  DashboardOverview,
  DashboardWilayaDistribution,
} from "@/types/api";

export const dashboardApi = {
  overview() {
    return apiRequest<DashboardOverview>("/dashboard/overview");
  },

  audiosOverTime(hours = 7) {
    return apiRequest<DashboardAudioTimeline>(
      `/dashboard/audios-over-time${toQueryString({ hours })}`,
    );
  },

  languageDistribution() {
    return apiRequest<DashboardLanguageDistribution>("/dashboard/language-distribution");
  },

  classificationDistribution() {
    return apiRequest<DashboardClassificationDistribution>(
      "/dashboard/classification-distribution",
    );
  },

  wilayaDistribution() {
    return apiRequest<DashboardWilayaDistribution>("/dashboard/wilaya-distribution");
  },
};
