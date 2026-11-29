import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, RefreshCw } from "lucide-react";

import { JobStatusBadge } from "@/components/jobs/job-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ApiError, jobsApi } from "@/lib/api";
import type { Job } from "@/types/api";

const POLL_INTERVAL_MS = 3_000;

function formatDate(value: string | null) {
  if (!value) return "Not started";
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

export default function JobDetailsPage() {
  const router = useRouter();
  const jobId = typeof router.query.id === "string" ? router.query.id : undefined;
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!router.isReady || !jobId) return;

    let cancelled = false;
    let timer: number | undefined;

    const poll = async (showLoading: boolean) => {
      if (showLoading) setIsLoading(true);
      try {
        const response = await jobsApi.get(jobId);
        if (cancelled) return;
        const currentJob = response.data;
        setJob(currentJob);
        setError(null);
        if (currentJob.status === "QUEUED" || currentJob.status === "PROCESSING") {
          timer = window.setTimeout(() => {
            void poll(false);
          }, POLL_INTERVAL_MS);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof ApiError || loadError instanceof Error
              ? loadError.message
              : "Unable to load this job.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void poll(true);

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [jobId, refreshKey, router.isReady]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-3">
          <Link href="/jobs">
            <ArrowLeft />
            Back to jobs
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Job details</h1>
            <p className="mt-1 break-all text-sm text-muted-foreground">{jobId}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => setRefreshKey((value) => value + 1)}
          >
            <RefreshCw className={isLoading ? "animate-spin" : ""} />
            Refresh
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

      {isLoading && !job ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">Loading job…</CardContent>
        </Card>
      ) : job ? (
        <>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <CardTitle className="text-base">Processing status</CardTitle>
              <JobStatusBadge status={job.status} />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium tabular-nums">{job.progress}%</span>
              </div>
              <Progress value={job.progress} />
              {job.error && (
                <p className="rounded-md bg-destructive/5 p-3 text-sm text-destructive">
                  {job.error}
                </p>
              )}
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Job information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <InfoRow label="Attempts" value={String(job.attempts)} />
                <InfoRow label="Created" value={formatDate(job.createdAt)} />
                <InfoRow label="Started" value={formatDate(job.startedAt)} />
                <InfoRow label="Finished" value={formatDate(job.finishedAt)} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Audio</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <InfoRow label="Filename" value={job.audio?.filename ?? "Audio"} />
                <InfoRow label="Duration" value={formatDuration(job.audio?.duration)} />
                <InfoRow label="Audio ID" value={job.audioId} />
                <Button asChild variant="outline" size="sm" className="mt-1">
                  <Link href={`/audio/${encodeURIComponent(job.audioId)}`}>
                    Open audio
                    <ExternalLink />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="break-all text-right font-medium">{value}</span>
    </div>
  );
}
