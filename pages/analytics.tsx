import * as React from "react"
import Head from "next/head"
import Link from "next/link"
import {
  Activity,
  AudioLines,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  MapPin,
  Tag,
} from "lucide-react"
import { useTheme } from "next-themes"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AlgeriaMap } from "@/components/wilayas/AlgeriaMap"
import {
  ALGERIA_WILAYAS_DATA,
  type WilayaGeoData,
} from "@/components/wilayas/AlgeriaMapData"
import { ApiError } from "@/lib/api/client"
import { dashboardApi } from "@/lib/api/dashboard"
import type {
  DashboardAudioTimeline,
  DashboardClassificationDistribution,
  DashboardOverview,
  DashboardWilayaDistribution,
} from "@/types/api"

function useIsClient() {
  return React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}

type ResourceResult<T> = {
  data: T | null
  error: string | null
}

async function loadResource<T>(
  request: Promise<{ data: T }>,
): Promise<ResourceResult<T>> {
  try {
    const response = await request
    return { data: response.data, error: null }
  } catch (error) {
    return {
      data: null,
      error: error instanceof ApiError ? error.message : "Unable to load analytics data.",
    }
  }
}

function formatNumber(value: number | null | undefined) {
  return value == null ? "—" : new Intl.NumberFormat().format(value)
}

function formatPercent(value: number | null | undefined) {
  return value == null ? "—" : `${value.toFixed(1)}%`
}

function formatDuration(seconds: number | null) {
  if (seconds == null) return "—"
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return minutes > 0 ? `${minutes}m ${remainingSeconds}s` : `${remainingSeconds}s`
}

function formatChange(value: number | null, periodDays: number) {
  if (value == null) return "No previous-period comparison"
  const sign = value > 0 ? "+" : ""
  return `${sign}${value.toFixed(1)}% vs previous ${periodDays} days`
}

function formatLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

function formatConfidence(value: number | null) {
  if (value == null) return "—"
  const percent = value <= 1 ? value * 100 : value
  return `${percent.toFixed(1)}%`
}

function formatDate(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(undefined, options).format(new Date(value))
}

function downloadReport(data: {
  overview: DashboardOverview | null
  timeline: DashboardAudioTimeline | null
  classifications: DashboardClassificationDistribution | null
  wilayas: DashboardWilayaDistribution | null
}) {
  const report = {
    generatedAt: new Date().toISOString(),
    ...data,
  }
  const blob = new Blob([JSON.stringify(report, null, 2)], {
    type: "application/json",
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `analytics-report-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function AnalyticsPage() {
  const mounted = useIsClient()
  const { resolvedTheme } = useTheme()
  const isDark = mounted && resolvedTheme === "dark"
  const [selectedWilaya, setSelectedWilaya] = React.useState<WilayaGeoData | null>(
    ALGERIA_WILAYAS_DATA[16] ?? Object.values(ALGERIA_WILAYAS_DATA)[0] ?? null,
  )
  const [overview, setOverview] = React.useState<DashboardOverview | null>(null)
  const [timeline, setTimeline] = React.useState<DashboardAudioTimeline | null>(null)
  const [classifications, setClassifications] =
    React.useState<DashboardClassificationDistribution | null>(null)
  const [wilayaDistribution, setWilayaDistribution] =
    React.useState<DashboardWilayaDistribution | null>(null)
  const [errors, setErrors] = React.useState<string[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const isFirstLoad = React.useRef(true)

  React.useEffect(() => {
    let isActive = true

    const refresh = async () => {
      const [
        overviewResult,
        timelineResult,
        classificationResult,
        wilayaResult,
      ] = await Promise.all([
        loadResource(dashboardApi.overview()),
        loadResource(dashboardApi.audiosOverTime(168)),
        loadResource(dashboardApi.classificationDistribution()),
        loadResource(dashboardApi.wilayaDistribution()),
      ])

      if (!isActive) return

      setOverview(overviewResult.data)
      setTimeline(timelineResult.data)
      setClassifications(classificationResult.data)
      setWilayaDistribution(wilayaResult.data)
      setErrors(
        [
          overviewResult.error && `Overview: ${overviewResult.error}`,
          timelineResult.error && `Audio trend: ${timelineResult.error}`,
          classificationResult.error &&
            `Classification distribution: ${classificationResult.error}`,
          wilayaResult.error && `Wilaya data: ${wilayaResult.error}`,
        ].filter((error): error is string => Boolean(error)),
      )
      setIsLoading(false)
      isFirstLoad.current = false
    }

    void refresh()
    const intervalId = window.setInterval(() => {
      if (!isFirstLoad.current) void refresh()
    }, 60_000)

    return () => {
      isActive = false
      window.clearInterval(intervalId)
    }
  }, [])

  const metricCards = [
    {
      title: "Total Audios",
      value: formatNumber(overview?.totalAudios.value),
      description: overview
        ? formatChange(overview.totalAudios.changePercent, overview.comparisonPeriod.days)
        : "All uploaded audio records",
      icon: AudioLines,
      color: "text-blue-600 dark:text-blue-400",
      background: "bg-blue-50 dark:bg-blue-950/60",
    },
    {
      title: "Processed",
      value: formatNumber(overview?.processed.value),
      description: overview
        ? `${formatPercent(overview.processed.successRatePercent)} of total audios`
        : "Successfully processed audios",
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
      background: "bg-emerald-50 dark:bg-emerald-950/60",
    },
    {
      title: "Transcriptions",
      value: formatNumber(overview?.transcriptions.value),
      description: overview
        ? formatChange(overview.transcriptions.changePercent, overview.comparisonPeriod.days)
        : "Saved transcription records",
      icon: FileText,
      color: "text-indigo-600 dark:text-indigo-400",
      background: "bg-indigo-50 dark:bg-indigo-950/60",
    },
    {
      title: "Classified",
      value: formatNumber(overview?.classified.value),
      description: overview
        ? `${formatPercent(overview.classified.percentOfAudios)} of total audios`
        : "Saved classification records",
      icon: Tag,
      color: "text-violet-600 dark:text-violet-400",
      background: "bg-violet-50 dark:bg-violet-950/60",
    },
    {
      title: "Avg. Processing Time",
      value: overview ? formatDuration(overview.averageProcessingTime.seconds) : "—",
      description: overview
        ? `Last ${overview.comparisonPeriod.days} days`
        : "Completed full-pipeline jobs",
      icon: Clock3,
      color: "text-amber-600 dark:text-amber-400",
      background: "bg-amber-50 dark:bg-amber-950/60",
    },
    {
      title: "Failed Jobs",
      value: formatNumber(overview?.failedJobs.value),
      description: overview
        ? formatChange(overview.failedJobs.changePercent, overview.comparisonPeriod.days)
        : "Jobs with failed status",
      icon: Activity,
      color: "text-rose-600 dark:text-rose-400",
      background: "bg-rose-50 dark:bg-rose-950/60",
    },
  ]

  const selectedWilayaData = selectedWilaya
    ? wilayaDistribution?.wilayas.find(
        (item) => item.wilayaNumber === selectedWilaya.number,
      ) ?? null
    : null
  const wilayaCount = Object.keys(ALGERIA_WILAYAS_DATA).length
  const hasReportData = Boolean(
    overview || timeline || classifications || wilayaDistribution,
  )

  return (
    <>
      <Head>
        <title>Analytics – SONELGAZ AI Voice Intelligence</title>
      </Head>

      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-sans text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Analytics
            </h1>
            <p className="mt-1 text-xs text-gray-500 dark:text-neutral-400 sm:text-sm">
              Metrics and trends calculated from audio, job, transcription, and
              classification records in the database.
            </p>
          </div>
          <Button
            size="sm"
            disabled={!hasReportData}
            onClick={() =>
              void downloadReport({
                overview,
                timeline,
                classifications,
                wilayas: wilayaDistribution,
              })
            }
            className="gap-2 self-start bg-blue-600 text-white hover:bg-blue-700 sm:self-auto"
          >
            <Download className="size-3.5" />
            <span>Export Report</span>
          </Button>
        </div>

        {errors.length > 0 && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
          >
            Some analytics could not be loaded: {errors.join(" ")}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metricCards.map((card) => {
            const Icon = card.icon
            return (
              <div
                key={card.title}
                className="flex flex-col justify-between rounded-xl border border-gray-100 bg-white p-4.5 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c]"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-500 dark:text-neutral-400">
                      {card.title}
                    </span>
                    <div
                      className={`flex size-8 items-center justify-center rounded-lg ${card.background} ${card.color}`}
                    >
                      <Icon className="size-4" />
                    </div>
                  </div>
                  <div className="font-mono text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                    {isLoading ? "…" : card.value}
                  </div>
                </div>
                <div className="mt-3 border-t border-gray-50 pt-3 text-xs text-gray-500 dark:border-neutral-800/60 dark:text-neutral-400">
                  {card.description}
                </div>
              </div>
            )
          })}
        </div>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c] sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Audio Activity
              </h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-neutral-400">
                Hourly uploads, completed processing, and failed jobs over the last
                seven days.
              </p>
            </div>
            <Badge variant="outline">Last 7 days</Badge>
          </div>
          {timeline?.data.length ? (
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeline.data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? "#262626" : "#e5e7eb"}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="hour"
                    tickFormatter={(value: string) =>
                      formatDate(value, { weekday: "short", day: "numeric" })
                    }
                    interval={23}
                    minTickGap={20}
                    tick={{ fill: isDark ? "#a3a3a3" : "#6b7280", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: isDark ? "#a3a3a3" : "#6b7280", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    labelFormatter={(value) =>
                      formatDate(String(value), {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                      })
                    }
                    contentStyle={{
                      backgroundColor: isDark ? "#171717" : "#ffffff",
                      border: `1px solid ${isDark ? "#404040" : "#e5e7eb"}`,
                      borderRadius: 8,
                      color: isDark ? "#fafafa" : "#111827",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="Uploaded"
                    stroke="#3b82f6"
                    fill="#3b82f6"
                    fillOpacity={0.14}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="Processed"
                    stroke="#10b981"
                    fill="#10b981"
                    fillOpacity={0.1}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="Failed"
                    stroke="#f43f5e"
                    fill="#f43f5e"
                    fillOpacity={0.08}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
              <div className="mt-3 flex flex-wrap gap-5 text-xs text-gray-500 dark:text-neutral-400">
                {[
                  ["Uploaded", "bg-blue-500"],
                  ["Processed", "bg-emerald-500"],
                  ["Failed", "bg-rose-500"],
                ].map(([label, color]) => (
                  <span key={label} className="flex items-center gap-2">
                    <span className={`size-2 rounded-full ${color}`} />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex h-[320px] items-center justify-center text-sm text-gray-500 dark:text-neutral-400">
              {isLoading ? "Loading audio activity…" : "No audio activity is available for this period."}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 gap-6">
          <DistributionCard
            title="Classification Distribution"
            subtitle="Stored classification results by category."
            empty={!classifications?.classifications.some((item) => item.count > 0)}
            loading={isLoading}
          >
            {classifications?.classifications.map((item, index) => (
              <DistributionRow
                key={item.name}
                label={formatLabel(item.name)}
                count={item.count}
                percent={item.percent}
                color={
                  index === 0
                    ? "bg-violet-500"
                    : index === 1
                      ? "bg-indigo-500"
                      : "bg-sky-500"
                }
              />
            ))}
          </DistributionCard>
        </div>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c] sm:p-6">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <MapPin className="size-4" />
                </span>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Audio Records by Wilaya
                </h2>
                <Badge variant="outline">
                  {wilayaDistribution
                    ? `${wilayaDistribution.wilayasWithData} / ${wilayaCount} with data`
                    : `— / ${wilayaCount} with data`}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-neutral-400">
                Audio counts, stored classification outcomes, and confidence grouped
                by the Wilaya number saved with each audio.
              </p>
            </div>
            <label className="flex items-center gap-2 self-start text-xs font-medium text-gray-500 dark:text-neutral-400 sm:self-auto">
              Select Wilaya:
              <select
                value={selectedWilaya?.number ?? ""}
                onChange={(event) => {
                  const wilaya = ALGERIA_WILAYAS_DATA[Number(event.target.value)]
                  if (wilaya) setSelectedWilaya(wilaya)
                }}
                className="h-9 rounded-lg border border-gray-200 bg-gray-50 px-3 text-xs font-semibold text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-white"
              >
                {Object.values(ALGERIA_WILAYAS_DATA).map((wilaya) => (
                  <option key={wilaya.number} value={wilaya.number}>
                    {String(wilaya.number).padStart(2, "0")} - {wilaya.nameEn}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 xl:col-span-8">
              <AlgeriaMap
                selectedWilaya={selectedWilaya}
                onWilayaClick={setSelectedWilaya}
                className="w-full border-gray-100 shadow-xs dark:border-neutral-800/80"
              />
            </div>
            <div className="flex flex-col gap-4 lg:col-span-5 xl:col-span-4">
              {selectedWilaya && (
                <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-5 dark:border-neutral-800 dark:bg-neutral-900/50">
                  <div className="mb-4 flex items-center gap-2 border-b border-gray-200/60 pb-4 dark:border-neutral-800">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-blue-600 font-mono text-xs font-bold text-white">
                      {String(selectedWilaya.number).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-gray-900 dark:text-white">
                        {selectedWilaya.nameEn}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-neutral-400">
                        {selectedWilaya.nameAr}
                      </p>
                    </div>
                  </div>

                  {selectedWilayaData ? (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <WilayaMetric label="Total Audios" value={formatNumber(selectedWilayaData.totalAudios)} />
                        <WilayaMetric label="Processed" value={formatNumber(selectedWilayaData.processedAudios)} />
                        <WilayaMetric label="Failed" value={formatNumber(selectedWilayaData.failedAudios)} />
                        <WilayaMetric label="Classified" value={formatNumber(selectedWilayaData.classifiedAudios)} />
                        <WilayaMetric label="Gas Leaks" value={formatNumber(selectedWilayaData.gasLeaks)} />
                        <WilayaMetric label="Power Outages" value={formatNumber(selectedWilayaData.powerOutages)} />
                        <WilayaMetric label="Avg. Confidence" value={formatConfidence(selectedWilayaData.averageConfidence)} />
                      </div>
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="mt-4 w-full gap-2 text-xs"
                      >
                        <Link href="/audios">View all audios</Link>
                      </Button>
                    </>
                  ) : (
                    <p className="py-6 text-center text-sm text-gray-500 dark:text-neutral-400">
                      {isLoading
                        ? "Loading Wilaya records…"
                        : "No audio records in the database are associated with this Wilaya."}
                    </p>
                  )}
                </div>
              )}
              {wilayaDistribution && (
                <p className="text-xs text-gray-400 dark:text-neutral-500">
                  Updated {formatDate(wilayaDistribution.generatedAt, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </>
  )
}

function DistributionCard({
  title,
  subtitle,
  empty,
  loading,
  children,
}: {
  title: string
  subtitle: string
  empty: boolean
  loading: boolean
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c] sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
        <p className="mt-1 text-xs text-gray-500 dark:text-neutral-400">{subtitle}</p>
      </div>
      {empty ? (
        <p className="py-8 text-center text-sm text-gray-500 dark:text-neutral-400">
          {loading ? "Loading distribution…" : "No records available in the database."}
        </p>
      ) : (
        <div className="space-y-4">{children}</div>
      )}
    </section>
  )
}

function DistributionRow({
  label,
  count,
  percent,
  color,
}: {
  label: string
  count: number
  percent: number
  color: string
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-gray-700 dark:text-neutral-300">{label}</span>
        <span className="shrink-0 font-mono text-xs text-gray-500 dark:text-neutral-400">
          {formatNumber(count)} · {formatPercent(percent)}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-neutral-800">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
    </div>
  )
}

function WilayaMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-gray-100 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="text-[11px] text-gray-500 dark:text-neutral-400">{label}</div>
      <div className="mt-1 break-words font-mono text-lg font-bold text-gray-900 dark:text-white">
        {value}
      </div>
    </div>
  )
}
