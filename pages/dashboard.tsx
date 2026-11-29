import * as React from "react"
import {
  AudioLines,
  CheckCircle2,
  FileText,
  Tag,
  Clock,
  XCircle,
  Calendar,
} from "lucide-react"
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { useTheme } from "next-themes"
import { audioApi } from "@/lib/api/audio"
import Link from "next/link"
import { useRouter } from "next/router"
import { dashboardApi } from "@/lib/api/dashboard"
import { jobsApi } from "@/lib/api/jobs"
import type {
  DashboardAudioTimeline,
  DashboardClassificationDistribution,
  DashboardLanguageDistribution,
  DashboardOverview,
  Audio,
  AudioClassification,
  Job,
} from "@/types/api"

const metricCards = [
  {
    title: "Total Audios",
    icon: AudioLines,
    iconColor: "text-blue-500",
    iconBg: "bg-blue-50 dark:bg-blue-950/60",
  },
  {
    title: "Processed",
    icon: CheckCircle2,
    iconColor: "text-emerald-500",
    iconBg: "bg-emerald-50 dark:bg-emerald-950/60",
  },
  {
    title: "Transcriptions",
    icon: FileText,
    iconColor: "text-purple-500",
    iconBg: "bg-purple-50 dark:bg-purple-950/60",
  },
  {
    title: "Classified",
    icon: Tag,
    iconColor: "text-amber-500",
    iconBg: "bg-amber-50 dark:bg-amber-950/60",
  },
  {
    title: "Avg. Processing Time",
    icon: Clock,
    iconColor: "text-sky-500",
    iconBg: "bg-sky-50 dark:bg-sky-950/60",
  },
  {
    title: "Failed Jobs",
    icon: XCircle,
    iconColor: "text-rose-500",
    iconBg: "bg-rose-50 dark:bg-rose-950/60",
  },
]

const classificationColors: Record<AudioClassification, string> = {
  BILLING: "#f59e0b",
  POWER_OUTAGE: "#0284c7",
  COMPLAINT: "#06b6d4",
  METER_ISSUE: "#64748b",
  GAS_LEAK: "#eab308",
  TECHNICAL: "#0ea5e9",
  OTHER: "#94a3b8",
}

const languageColors: Record<string, string> = {
  DARIJA: "#3b82f6",
  ARABIC: "#22c55e",
  FRENCH: "#a855f7",
  MIXED: "#f97316",
  UNKNOWN: "#64748b",
}

const jobStatusColors: Record<Job["status"], string> = {
  QUEUED: "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-400",
  PROCESSING: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",
  COMPLETED: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
  FAILED: "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400",
  CANCELLED: "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-400",
}

const jobProgressColors: Record<Job["status"], string> = {
  QUEUED: "bg-gray-300 dark:bg-neutral-700",
  PROCESSING: "bg-blue-500",
  COMPLETED: "bg-emerald-500",
  FAILED: "bg-rose-400",
  CANCELLED: "bg-gray-400",
}

const audioLanguageBadgeColors: Record<Audio["language"], string> = {
  DARIJA: "bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300",
  ARABIC: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300",
  FRENCH: "bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300",
  MIXED: "bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300",
  UNKNOWN: "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-400",
}

const audioStatusBadgeColors: Record<Audio["status"], string> = {
  UPLOADED: "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-400",
  PROCESSING: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",
  PROCESSED: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
  FAILED: "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400",
}

const numberFormatter = new Intl.NumberFormat()

function formatChange(value: number | null) {
  if (value === null) return "No prior-period comparison"
  const arrow = value > 0 ? "↑" : value < 0 ? "↓" : "→"
  const magnitude = `${arrow} ${Math.abs(value).toFixed(1)}% from last week`
  return magnitude
}

function changeColor(value: number | null, lowerIsBetter = false) {
  if (value === null) return "text-gray-500 dark:text-neutral-400"
  const favorable = value === 0 || (lowerIsBetter ? value < 0 : value > 0)
  return favorable
    ? "text-emerald-600 dark:text-emerald-400"
    : "text-amber-500 dark:text-amber-400"
}

async function loadDashboardResource<T>(request: Promise<{ data: T }>) {
  try {
    const response = await request
    return { data: response.data, error: null as string | null }
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : "Unable to load dashboard data.",
    }
  }
}

function formatProcessingTime(seconds: number | null) {
  if (seconds === null) return "—"
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}m ${remainingSeconds}s`
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" })
}

function formatHourLabel(timestamp: string) {
  return new Date(timestamp).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })
}

function formatJobStartedAt(date: string | null) {
  return date
    ? new Date(date).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—"
}

function formatAudioDuration(duration: number | null) {
    if (duration === null) return "—"

    const totalSeconds = Math.max(0, Math.round(duration))
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = totalSeconds % 60
    const minuteLabel = String(minutes).padStart(hours > 0 ? 2 : 1, "0")
    const secondLabel = String(seconds).padStart(2, "0")

    return hours > 0
      ? `${String(hours).padStart(2, "0")}:${minuteLabel}:${secondLabel}`
      : `${minuteLabel}:${secondLabel}`
}

function useIsClient() {
  return React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
}

export default function DashboardPage() {
  const mounted = useIsClient()
  const { resolvedTheme } = useTheme()
  const router = useRouter()
  const isDark = mounted && resolvedTheme === "dark"
  const [overview, setOverview] = React.useState<DashboardOverview | null>(null)
  const [overviewError, setOverviewError] = React.useState<string | null>(null)
  const [audiosOverTime, setAudiosOverTime] = React.useState<DashboardAudioTimeline | null>(null)
  const [audiosOverTimeError, setAudiosOverTimeError] = React.useState<string | null>(null)
  const [languageDistribution, setLanguageDistribution] =
    React.useState<DashboardLanguageDistribution | null>(null)
  const [languageDistributionError, setLanguageDistributionError] =
    React.useState<string | null>(null)
  const [classificationDistribution, setClassificationDistribution] =
    React.useState<DashboardClassificationDistribution | null>(null)
  const [classificationDistributionError, setClassificationDistributionError] =
    React.useState<string | null>(null)
  const [recentJobs, setRecentJobs] = React.useState<Job[] | null>(null)
  const [recentJobsError, setRecentJobsError] = React.useState<string | null>(null)
  const [recentAudios, setRecentAudios] = React.useState<Audio[] | null>(null)
  const [recentAudiosError, setRecentAudiosError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let active = true
    let loading = false

    const refreshDashboard = async () => {
      if (loading) return
      loading = true

      const [
        overviewResult,
        timelineResult,
        languageResult,
        classificationResult,
        jobsResult,
        audiosResult,
      ] =
        await Promise.all([
          loadDashboardResource(dashboardApi.overview()),
          loadDashboardResource(dashboardApi.audiosOverTime(7)),
          loadDashboardResource(dashboardApi.languageDistribution()),
          loadDashboardResource(dashboardApi.classificationDistribution()),
          loadDashboardResource(jobsApi.list({ page: 1, pageSize: 5 })),
          loadDashboardResource(audioApi.list({ page: 1, limit: 5 })),
        ])

      if (active) {
        if (overviewResult.data) setOverview(overviewResult.data)
        setOverviewError(overviewResult.error)
        if (timelineResult.data) setAudiosOverTime(timelineResult.data)
        setAudiosOverTimeError(timelineResult.error)
        if (languageResult.data) setLanguageDistribution(languageResult.data)
        setLanguageDistributionError(languageResult.error)
        if (classificationResult.data) {
          setClassificationDistribution(classificationResult.data)
        }
        setClassificationDistributionError(classificationResult.error)
        if (jobsResult.data) setRecentJobs(jobsResult.data.items)
        setRecentJobsError(jobsResult.error)
        if (audiosResult.data) setRecentAudios(audiosResult.data.items)
        setRecentAudiosError(audiosResult.error)
      }

      loading = false
    }

    void refreshDashboard()
    const intervalId = window.setInterval(() => {
      void refreshDashboard()
    }, 60_000)

    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [])

  const metricValues = overview
    ? [
        {
          value: numberFormatter.format(overview.totalAudios.value),
          trend: formatChange(overview.totalAudios.changePercent),
          trendColor: changeColor(overview.totalAudios.changePercent),
        },
        {
          value: numberFormatter.format(overview.processed.value),
          trend: `${overview.processed.successRatePercent.toFixed(1)}% success rate`,
          trendColor: "text-emerald-600 dark:text-emerald-400",
        },
        {
          value: numberFormatter.format(overview.transcriptions.value),
          trend: formatChange(overview.transcriptions.changePercent),
          trendColor: changeColor(overview.transcriptions.changePercent),
        },
        {
          value: numberFormatter.format(overview.classified.value),
          trend: `${overview.classified.percentOfAudios.toFixed(1)}% of total audios`,
          trendColor: "text-amber-500 dark:text-amber-400",
        },
        {
          value: formatProcessingTime(overview.averageProcessingTime.seconds),
          trend: overview.averageProcessingTime.seconds === null
            ? "No completed jobs this week"
            : formatChange(overview.averageProcessingTime.changePercent),
          trendColor: changeColor(overview.averageProcessingTime.changePercent, true),
        },
        {
          value: numberFormatter.format(overview.failedJobs.value),
          trend: formatChange(overview.failedJobs.changePercent),
          trendColor: changeColor(overview.failedJobs.changePercent, true),
        },
      ]
    : metricCards.map(() => ({
        value: "—",
        trend: overviewError ? "Data unavailable" : "Loading dashboard data",
        trendColor: "text-gray-500 dark:text-neutral-400",
      }))
  const displayMetricCards = metricCards.map((card, index) => ({
    ...card,
    ...metricValues[index],
  }))
  const languageData = (languageDistribution?.languages ?? []).map((language) => ({
    ...language,
    color: languageColors[language.name] ?? "#64748b",
  }))
  const classificationData = (classificationDistribution?.classifications ?? []).map(
    (classification) => ({
      ...classification,
      color: classificationColors[classification.name],
    }),
  )

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6 lg:p-7 max-w-[1600px] mx-auto w-full">
      {/* Title Header with Date Picker */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white font-sans">
            Overview
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-neutral-400 mt-0.5">
            Real-time overview of audio processing pipeline
          </p>
        </div>

        {/* Date Filter Dropdown */}
        <button
          type="button"
          className="inline-flex items-center gap-2 self-start rounded-lg border border-gray-200/90 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-gray-700 shadow-2xs hover:bg-gray-50 dark:border-neutral-800 dark:bg-[#0a0a0c] dark:text-neutral-200 dark:hover:bg-neutral-900 transition cursor-pointer"
        >
          <Calendar className="size-4 text-gray-400 dark:text-neutral-500" />
          <span>
            {overview
              ? `${formatDate(overview.comparisonPeriod.currentPeriodStartedAt)} – ${formatDate(overview.generatedAt)}`
              : "Last 7 days"}
          </span>
          {/* <ChevronDown className="size-3.5 text-gray-400 dark:text-neutral-500 ml-0.5" /> */}
        </button>
      </div>

      {/* Row of 6 KPI Cards */}
      {overviewError && (
        <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
          Could not refresh dashboard metrics: {overviewError}
        </p>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {displayMetricCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.title}
              className="flex flex-col justify-between rounded-xl border border-gray-100 bg-white p-4 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c] transition"
            >
              <div>
                <div
                  className={`inline-flex size-9 items-center justify-center rounded-full ${card.iconBg} mb-3`}
                >
                  <Icon className={`size-4.5 ${card.iconColor}`} />
                </div>
                <div className="text-xs font-medium text-gray-500 dark:text-neutral-400">
                  {card.title}
                </div>
                <div className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
                  {card.value}
                </div>
              </div>
              <div
                className={`mt-2 text-[11px] font-medium ${card.trendColor}`}
              >
                {card.trend}
              </div>
            </div>
          )
        })}
      </div>

      {/* Middle Section: 3 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Chart 1: Audios Over Time (Line Chart) */}
        <div className="lg:col-span-12 xl:col-span-6 rounded-xl border border-gray-100 bg-white p-5 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Audios Over Time
              </h2>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-md border border-gray-200/90 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 shadow-2xs hover:bg-gray-50 dark:border-neutral-800 dark:bg-[#0e0e11] dark:text-neutral-300 dark:hover:bg-neutral-800 cursor-pointer"
              >
                <span>Last 7 hours</span>
              </button>
            </div>

            {/* Chart Legend */}
            <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-neutral-400 mb-3">
              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-blue-500 inline-block" />
                <span>Uploaded</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500 inline-block" />
                <span>Processed</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-rose-500 inline-block" />
                <span>Failed</span>
              </div>
            </div>
          </div>

          <div className="h-[230px] w-full mt-2">
            {audiosOverTimeError ? (
              <div role="alert" className="flex h-full items-center justify-center text-xs text-rose-600 dark:text-rose-400">
                Could not load audio activity: {audiosOverTimeError}
              </div>
            ) : mounted && audiosOverTime ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={audiosOverTime.data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={isDark ? "#17171a" : "#f1f5f9"}
                  />
                  <XAxis
                    dataKey="hour"
                    tickFormatter={formatHourLabel}
                    tickLine={false}
                    axisLine={{ stroke: isDark ? "#26262a" : "#e2e8f0" }}
                    tick={{ fill: isDark ? "#737373" : "#94a3b8", fontSize: 11 }}
                  />
                  <YAxis
                    domain={[0, "auto"]}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: isDark ? "#737373" : "#94a3b8", fontSize: 11 }}
                  />
                  <RechartsTooltip
                    labelFormatter={(value) => formatHourLabel(String(value))}
                    contentStyle={{
                      backgroundColor: isDark ? "#09090b" : "rgba(255, 255, 255, 0.95)",
                      borderRadius: "8px",
                      border: isDark ? "1px solid #27272a" : "1px solid #e2e8f0",
                      color: isDark ? "#f4f4f5" : "#0f172a",
                      fontSize: "12px",
                      boxShadow: "0 4px 6px -1px rgba(0,0,0,0.2)",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Uploaded"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ r: 3, strokeWidth: 1, fill: "#3b82f6" }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Processed"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={{ r: 3, strokeWidth: 1, fill: "#22c55e" }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Failed"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={{ r: 3, strokeWidth: 1, fill: "#ef4444" }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full flex items-center justify-center text-xs text-gray-400">
                Loading audio activity...
              </div>
            )}
          </div>
        </div>

        {/* Chart 2: Classification Distribution (Donut Chart) */}
        <div className="lg:col-span-6 xl:col-span-3 rounded-xl border border-gray-100 bg-white p-5 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Classification Distribution
            </h2>
            {/* <a href="#" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
              View all
            </a> */}
          </div>

          {classificationDistributionError ? (
            <div role="alert" className="flex min-h-36 items-center justify-center text-xs text-rose-600 dark:text-rose-400">
              Could not load classification distribution: {classificationDistributionError}
            </div>
          ) : !classificationDistribution ? (
            <div className="flex min-h-36 items-center justify-center text-xs text-gray-400">
              Loading classification distribution...
            </div>
          ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 my-auto">
            {/* Donut Chart with center value */}
            <div className="relative size-36 shrink-0 flex items-center justify-center">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={classificationData}
                      dataKey="count"
                      nameKey="name"
                      innerRadius={46}
                      outerRadius={65}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {classificationData.map((entry) => (
                        <Cell key={`cell-${entry.name}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              ) : null}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-bold text-gray-900 dark:text-white leading-tight">
                  {numberFormatter.format(classificationDistribution.total)}
                </span>
                <span className="text-[11px] text-gray-400 dark:text-neutral-500 font-medium">Total</span>
              </div>
            </div>

            {/* Legend List */}
            <div className="flex flex-col gap-1.5 w-full text-[11px]">
              {classificationData.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="size-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-gray-600 dark:text-neutral-300 font-medium">
                      {item.name}
                    </span>
                  </div>
                  <span className="text-gray-500 dark:text-neutral-400 tabular-nums">
                    {numberFormatter.format(item.count)} ({item.percent.toFixed(1)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
          )}
        </div>

        {/* Chart 3: Language Distribution (Donut Chart) */}
        <div className="lg:col-span-6 xl:col-span-3 rounded-xl border border-gray-100 bg-white p-5 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Language Distribution
            </h2>
          </div>

          {languageDistributionError ? (
            <div role="alert" className="flex min-h-36 items-center justify-center text-xs text-rose-600 dark:text-rose-400">
              Could not load language distribution: {languageDistributionError}
            </div>
          ) : !languageDistribution ? (
            <div className="flex min-h-36 items-center justify-center text-xs text-gray-400">
              Loading language distribution...
            </div>
          ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 my-auto">
            <div className="relative size-36 shrink-0 flex items-center justify-center">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={languageData}
                      dataKey="count"
                      nameKey="name"
                      innerRadius={46}
                      outerRadius={65}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {languageData.map((entry) => (
                        <Cell key={`cell-lang-${entry.name}`} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              ) : null}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-bold text-gray-900 dark:text-white leading-tight">
                  {numberFormatter.format(languageDistribution.total)}
                </span>
                <span className="text-[11px] text-gray-400 dark:text-neutral-500 font-medium">Total</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full text-[11px]">
              {languageData.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="size-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-gray-600 dark:text-neutral-300 font-medium">
                      {item.name}
                    </span>
                  </div>
                  <span className="text-gray-500 dark:text-neutral-400 tabular-nums">
                    {numberFormatter.format(item.count)} ({item.percent.toFixed(1)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
          )}
        </div>
      </div>

      {/* Bottom Section: 2 Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Table 1: Recent Jobs */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c] overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Recent Jobs
            </h2>
            <Link href="/jobs" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 dark:border-neutral-800 text-[11px] font-medium text-gray-400 dark:text-neutral-500 uppercase tracking-wider">
                  <th className="pb-2.5 font-semibold">ID</th>
                  <th className="pb-2.5 font-semibold">Audio</th>
                  <th className="pb-2.5 font-semibold">Status</th>
                  <th className="pb-2.5 font-semibold">Progress</th>
                  <th className="pb-2.5 font-semibold">Started At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-neutral-800/60">
                {recentJobsError ? (
                  <tr>
                    <td colSpan={5} role="alert" className="py-6 text-center text-xs text-rose-600 dark:text-rose-400">
                      Could not load recent jobs: {recentJobsError}
                    </td>
                  </tr>
                ) : recentJobs === null ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-xs text-gray-400">
                      Loading recent jobs...
                    </td>
                  </tr>
                ) : recentJobs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-xs text-gray-400">
                      No jobs found.
                    </td>
                  </tr>
                ) : recentJobs.map((job) => (
                  <tr
                    key={job.id}
                    role="link"
                    tabIndex={0}
                    aria-label={`View details for job ${job.id}`}
                    onClick={() => void router.push(`/jobs/${encodeURIComponent(job.id)}`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault()
                        void router.push(`/jobs/${encodeURIComponent(job.id)}`)
                      }
                    }}
                    className="cursor-pointer hover:bg-gray-50/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 dark:hover:bg-neutral-900/40 transition"
                  >
                    <td className="py-3 font-mono text-[11px] text-gray-600 dark:text-neutral-300 pr-2">
                      {job.id}
                    </td>
                    <td className="py-3 font-mono text-[11px] text-gray-700 dark:text-neutral-200 pr-2 max-w-[140px] truncate" title={job.audio?.filename ?? "Audio unavailable"}>
                      {job.audio?.filename ?? "Audio unavailable"}
                    </td>
                    <td className="py-3 pr-2">
                      <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${jobStatusColors[job.status]}`}>
                        {job.status}
                      </span>
                    </td>
                    <td className="py-3 pr-3 w-28">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] text-gray-500 dark:text-neutral-400 font-medium">
                          {job.progress}%
                        </span>
                        <div className="h-1.5 w-full rounded-full bg-gray-100 dark:bg-neutral-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${jobProgressColors[job.status]}`}
                            style={{ width: `${job.progress}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-[11px] text-gray-500 dark:text-neutral-400 whitespace-nowrap">
                      {formatJobStartedAt(job.startedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 2: Recent Audios */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c] overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              Recent Audios
            </h2>
            <Link href="/audios" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 dark:border-neutral-800 text-[11px] font-medium text-gray-400 dark:text-neutral-500 uppercase tracking-wider">
                  <th className="pb-2.5 font-semibold">Filename</th>
                  <th className="pb-2.5 font-semibold">Language</th>
                  <th className="pb-2.5 font-semibold">Duration</th>
                  <th className="pb-2.5 font-semibold">Status</th>
                  <th className="pb-2.5 font-semibold">Uploaded At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-neutral-800/60">
                {recentAudiosError ? (
                  <tr>
                    <td colSpan={5} role="alert" className="py-6 text-center text-xs text-rose-600 dark:text-rose-400">
                      Could not load recent audios: {recentAudiosError}
                    </td>
                  </tr>
                ) : recentAudios === null ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-xs text-gray-400">
                      Loading recent audios...
                    </td>
                  </tr>
                ) : recentAudios.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-xs text-gray-400">
                      No audios found.
                    </td>
                  </tr>
                ) : recentAudios.map((audio) => (
                  <tr
                    key={audio.id}
                    role="link"
                    tabIndex={0}
                    aria-label={`View details for audio ${audio.filename}`}
                    onClick={() => void router.push(`/audio/${encodeURIComponent(audio.id)}`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault()
                        void router.push(`/audio/${encodeURIComponent(audio.id)}`)
                      }
                    }}
                    className="cursor-pointer hover:bg-gray-50/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 dark:hover:bg-neutral-900/40 transition"
                  >
                    <td className="py-3 font-mono text-[11px] text-gray-700 dark:text-neutral-200 pr-2 max-w-[170px] truncate">
                      <div className="flex items-center gap-2">
                        <span className="size-4 shrink-0 rounded-full flex items-center justify-center text-gray-400 dark:text-neutral-500">
                          <AudioLines className="size-3" />
                        </span>
                        <span title={audio.filename} className="truncate">
                          {audio.filename}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-2">
                      <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${audioLanguageBadgeColors[audio.language]}`}>
                        {audio.language}
                      </span>
                    </td>
                    <td className="py-3 text-[11px] text-gray-600 dark:text-neutral-300 font-mono pr-2">
                      {formatAudioDuration(audio.duration)}
                    </td>
                    <td className="py-3 pr-2">
                      <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${audioStatusBadgeColors[audio.status]}`}>
                        {audio.status}
                      </span>
                    </td>
                    <td className="py-3 text-[11px] text-gray-500 dark:text-neutral-400 whitespace-nowrap">
                      {formatJobStartedAt(audio.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Footer Notice */}
      <footer className="mt-4 pb-4 text-center text-xs text-gray-400 dark:text-neutral-600">
        © 2025 SONELGAZ AI Voice Intelligence Platform
      </footer>
    </div>
  )
}
