import { useEffect, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Download,
  RefreshCw,
  Search,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ApiError, logsApi } from "@/lib/api"
import type { ListLogsInput, LogEntry, LogLevel, PaginatedResult } from "@/types/api"

const PAGE_SIZE = 20
const POLL_INTERVAL_MS = 5_000
type LevelFilter = LogLevel | "ALL"

const LEVELS: LevelFilter[] = ["ALL", "INFO", "WARN", "ERROR"]

function getErrorMessage(error: unknown) {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : "Unable to load system logs."
}

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date(value))
}

function getLogSearchText(log: LogEntry) {
  return [
    log.id,
    log.action,
    log.message ?? "",
    log.user?.name ?? "",
    log.userId ?? "",
    JSON.stringify(log.metadata ?? ""),
  ].join(" ").toLowerCase()
}

function getLevelStyle(level: LogLevel) {
  switch (level) {
    case "INFO":
      return "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
    case "WARN":
      return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
    case "ERROR":
      return "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
  }
}

export default function LogsPage() {
  const [result, setResult] = useState<PaginatedResult<LogEntry> | null>(null)
  const [page, setPage] = useState(1)
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("ALL")
  const [search, setSearch] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isLive, setIsLive] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null)

  useEffect(() => {
    let cancelled = false
    let timer: number | undefined

    const fetchLogs = async (showLoading: boolean) => {
      if (showLoading) setIsLoading(true)

      const input: ListLogsInput = {
        page,
        limit: PAGE_SIZE,
        ...(levelFilter !== "ALL" ? { level: levelFilter } : {}),
      }

      try {
        const response = await logsApi.list(input)
        if (cancelled) return
        setResult(response.data)
        setError(null)
      } catch (loadError) {
        if (!cancelled) setError(getErrorMessage(loadError))
      } finally {
        if (!cancelled) setIsLoading(false)
      }

      if (!cancelled && isLive) {
        timer = window.setTimeout(() => {
          void fetchLogs(false)
        }, POLL_INTERVAL_MS)
      }
    }

    void fetchLogs(true)

    return () => {
      cancelled = true
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [isLive, levelFilter, page, refreshKey])

  const currentLogs = result?.items ?? []
  const normalizedSearch = search.trim().toLowerCase()
  const filteredLogs = currentLogs.filter((log) => (
    !normalizedSearch || getLogSearchText(log).includes(normalizedSearch)
  ))
  const totalLogs = result?.pagination.total ?? 0
  const totalPages = Math.max(result?.pagination.pages ?? 0, 1)
  const pageErrorCount = currentLogs.filter((log) => log.level === "ERROR").length

  const exportLogs = () => {
    if (filteredLogs.length === 0) return

    const blob = new Blob([JSON.stringify(filteredLogs, null, 2)], {
      type: "application/json",
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `system-logs-page-${page}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
  }

  return (
    <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">System Logs</h1>
            <button
              type="button"
              onClick={() => setIsLive((value) => !value)}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                isLive
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "border-gray-300 bg-gray-100 text-gray-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400"
              }`}
              aria-pressed={isLive}
            >
              <span className={`size-1.5 rounded-full ${isLive ? "animate-pulse bg-emerald-500" : "bg-gray-400"}`} />
              {isLive ? "Live refresh on" : "Live refresh off"}
            </button>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Audit events from the backend, refreshed every 5 seconds while live refresh is on.
          </p>
        </div>

        <div className="flex gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => setRefreshKey((value) => value + 1)}
          >
            <RefreshCw className={isLoading ? "animate-spin" : ""} />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={filteredLogs.length === 0}
            onClick={exportLogs}
          >
            <Download />
            Export visible JSON
          </Button>
        </div>
      </div>

      {/* <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Matching logs" value={totalLogs.toLocaleString()} />
        <StatCard label="Visible on this page" value={filteredLogs.length.toLocaleString()} />
        <StatCard label="Errors on this page" value={pageErrorCount.toLocaleString()} />
      </div> */}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => setRefreshKey((value) => value + 1)}>
            Try again
          </Button>
        </div>
      )}

      <Card>
        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Audit log stream</CardTitle>
            <CardDescription>
              {result ? `Page ${page} of ${totalPages}` : "Loading logs…"}
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search this page"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search current log page"
                className="h-9 pl-8 sm:w-[260px]"
              />
            </div>
            <Select
              value={levelFilter}
              onValueChange={(value) => {
                setLevelFilter(value as LevelFilter)
                setPage(1)
              }}
            >
              <SelectTrigger className="h-9 sm:w-[150px]" aria-label="Filter logs by level">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {level === "ALL" ? "All levels" : level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="min-w-[900px] font-mono text-xs">
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead className="min-w-[360px]">Message</TableHead>
                  <TableHead>Metadata</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && !result ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-28 text-center text-muted-foreground">
                      Loading logs…
                    </TableCell>
                  </TableRow>
                ) : filteredLogs.length > 0 ? (
                  filteredLogs.map((log) => (
                    <TableRow
                      key={log.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`View log details for ${log.action}`}
                      onClick={() => setSelectedLog(log)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault()
                          setSelectedLog(log)
                        }
                      }}
                      className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                    >
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatTimestamp(log.createdAt)}
                      </TableCell>
                      <TableCell>
                        <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${getLevelStyle(log.level)}`}>
                          {log.level}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-[220px] truncate font-semibold">
                        {log.action}
                      </TableCell>
                      <TableCell className="max-w-[180px] truncate">
                        {log.user?.name ?? log.userId ?? "System"}
                      </TableCell>
                      <TableCell className="max-w-[480px] whitespace-normal break-words text-foreground/90">
                        {log.message ?? "—"}
                      </TableCell>
                      <TableCell className="max-w-[240px] truncate text-muted-foreground">
                        {log.metadata == null ? "—" : JSON.stringify(log.metadata)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-28 text-center text-muted-foreground">
                      {error
                        ? "Logs could not be loaded."
                        : currentLogs.length === 0
                        ? "No logs found."
                        : "No logs on this page match your search."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <div className="flex items-center justify-between border-t px-4 py-3">
          <span className="text-sm text-muted-foreground">
            {totalLogs.toLocaleString()} matching records
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ArrowLeft />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
              <ArrowRight />
            </Button>
          </div>
        </div>
      </Card>
      <Dialog
        open={selectedLog !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedLog(null)
        }}
      >
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          {selectedLog && (
            <>
              <DialogHeader>
                <DialogTitle className="break-all">{selectedLog.action}</DialogTitle>
                <DialogDescription>
                  Full details for this audit log entry.
                </DialogDescription>
              </DialogHeader>

              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Timestamp</dt>
                  <dd className="mt-1">{formatTimestamp(selectedLog.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Level</dt>
                  <dd className="mt-1">
                    <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${getLevelStyle(selectedLog.level)}`}>
                      {selectedLog.level}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">User</dt>
                  <dd className="mt-1 break-all">
                    {selectedLog.user?.name ?? "System"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">User ID</dt>
                  <dd className="mt-1 break-all font-mono text-xs">{selectedLog.userId ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-muted-foreground">Log ID</dt>
                  <dd className="mt-1 break-all font-mono text-xs">{selectedLog.id}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-muted-foreground">Message</dt>
                  <dd className="mt-1 whitespace-pre-wrap break-words">
                    {selectedLog.message ?? "—"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-muted-foreground">Metadata</dt>
                  <dd className="mt-1">
                    {selectedLog.metadata == null ? (
                      "—"
                    ) : (
                      <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 font-mono text-xs">
                        {JSON.stringify(selectedLog.metadata, null, 2)}
                      </pre>
                    )}
                  </dd>
                </div>
              </dl>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      </CardContent>
    </Card>
  )
}
