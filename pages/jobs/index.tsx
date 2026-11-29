import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  FileAudio,
  LoaderCircle,
  RefreshCw,
  Search,
  Upload,
} from "lucide-react";

import { JobStatusBadge } from "@/components/jobs/job-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, jobsApi } from "@/lib/api";
import type { Job, PaginatedResult } from "@/types/api";

const PAGE_SIZE = 20;
const POLL_INTERVAL_MS = 3_000;
const STATUS_FILTERS = ["ALL", "QUEUED", "PROCESSING", "COMPLETED", "FAILED", "CANCELLED"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

function isActiveJob(job: Job) {
  return job.status === "QUEUED" || job.status === "PROCESSING";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatDuration(seconds: number | null | undefined) {
  if (seconds == null || !Number.isFinite(seconds)) return "—";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function getErrorMessage(error: unknown) {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : "Unable to load jobs.";
}

export default function JobsPage() {
  const [result, setResult] = useState<PaginatedResult<Job> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    const fetchJobs = async (showLoading: boolean) => {
      if (showLoading) setIsLoading(true);

      try {
        const response = await jobsApi.list({ page, pageSize: PAGE_SIZE });
        if (cancelled) return;

        setResult(response.data);
        setError(null);
        if (response.data.items.some(isActiveJob)) {
          timer = window.setTimeout(() => {
            void fetchJobs(false);
          }, POLL_INTERVAL_MS);
        }
      } catch (loadError) {
        if (!cancelled) setError(getErrorMessage(loadError));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void fetchJobs(true);

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [page, refreshKey]);

  const jobs = result?.items ?? [];
  const filteredJobs = jobs.filter((job) => {
    const normalizedSearch = search.trim().toLowerCase();
    const matchesSearch = !normalizedSearch
      || job.audio?.filename.toLowerCase().includes(normalizedSearch)
      || job.id.toLowerCase().includes(normalizedSearch);
    const matchesStatus = statusFilter === "ALL" || job.status === statusFilter;
    return matchesSearch && matchesStatus;
  });
  const totalPages = Math.max(result?.pagination.pages ?? 0, 1);
  const totalJobs = result?.pagination.total ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Processing jobs</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track audio processing jobs. Active jobs refresh automatically.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => setRefreshKey((value) => value + 1)}
          >
            <RefreshCw className={isLoading ? "animate-spin" : ""} />
            Refresh
          </Button>
          <Button asChild size="sm">
            <Link href="/upload">
              <Upload />
              Upload audio
            </Link>
          </Button>
        </div>
      </div>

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
            <CardTitle className="text-base">All jobs</CardTitle>
            <CardDescription>
              {isLoading && !result
                ? "Loading jobs…"
                : `${filteredJobs.length} shown · ${totalJobs} total`}
            </CardDescription>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search this page"
                aria-label="Search jobs on this page"
                className="h-9 pl-8 sm:w-[220px]"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as StatusFilter)}
            >
              <SelectTrigger className="h-9 sm:w-[160px]" aria-label="Filter jobs by status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTERS.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status === "ALL"
                      ? "All statuses"
                      : status.charAt(0) + status.slice(1).toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table className="min-w-[680px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Audio / Job</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="min-w-[150px]">Progress</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Duration</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && !result ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                      <span className="inline-flex items-center gap-2">
                        <LoaderCircle className="size-4 animate-spin" />
                        Loading jobs
                      </span>
                    </TableCell>
                  </TableRow>
                ) : filteredJobs.length > 0 ? (
                  filteredJobs.map((job) => (
                    <TableRow key={job.id}>
                      <TableCell>
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                            <FileAudio className="size-4" />
                          </span>
                          <div className="min-w-0 max-w-[240px]">
                            <Link
                              href={`/jobs/${encodeURIComponent(job.id)}`}
                              className="block truncate text-sm font-medium hover:text-primary hover:underline"
                            >
                              {job.audio?.filename ?? "Audio processing job"}
                            </Link>
                            <span className="block truncate text-xs text-muted-foreground">
                              Job {job.id}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell><JobStatusBadge status={job.status} /></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={job.progress} className="max-w-[100px]" />
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {job.progress}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDate(job.createdAt)}
                      </TableCell>
                      <TableCell className="text-sm tabular-nums">
                        {formatDuration(job.audio?.duration)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                        <p className="text-sm font-medium">
                          {jobs.length === 0 ? "No jobs yet" : "No matching jobs"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {jobs.length === 0
                            ? "Upload an audio file to create a processing job."
                            : "Try changing the search or status filter."}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        <div className="flex items-center justify-between border-t px-4 py-3">
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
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
    </div>
  );
}
