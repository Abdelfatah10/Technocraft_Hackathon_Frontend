import * as React from "react"
import Head from "next/head"
import Link from "next/link"
import { useRouter } from "next/router"
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileAudio,
  LoaderCircle,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ApiError, audioApi } from "@/lib/api"
import type { Audio, AudioChunk, TranscriptionTurn } from "@/types/api"

function getErrorMessage(error: unknown) {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : "Unable to load this audio."
}

function formatDuration(seconds: number | null | undefined) {
  if (seconds == null || !Number.isFinite(seconds)) return "—"
  const totalSeconds = Math.floor(seconds)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const remainingSeconds = totalSeconds % 60
  const clock = `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`
  return hours > 0 ? `${hours}:${clock}` : clock
}

function formatFileSize(size: number | null) {
  if (size == null || !Number.isFinite(size)) return "—"
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}

function formatLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

function statusStyle(status: Audio["status"]) {
  switch (status) {
    case "PROCESSED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
    case "PROCESSING":
      return "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300"
    case "FAILED":
      return "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
    default:
      return "border-gray-200 bg-gray-50 text-gray-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
  }
}

export default function AudioDetailPage() {
  const router = useRouter()
  const audioId = typeof router.query.id === "string" ? router.query.id : null

  if (!router.isReady) {
    return <AudioLoading />
  }
  if (!audioId) {
    return (
      <AudioLoadError
        message="Audio identifier is missing."
        onBack={() => void router.push("/audios")}
      />
    )
  }

  return <AudioDetailContent key={audioId} audioId={audioId} />
}

function AudioDetailContent({ audioId }: { audioId: string }) {
  const [audio, setAudio] = React.useState<Audio | null>(null)
  const [chunks, setChunks] = React.useState<AudioChunk[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [refreshKey, setRefreshKey] = React.useState(0)
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [playbackTime, setPlaybackTime] = React.useState(0)
  const [playbackDuration, setPlaybackDuration] = React.useState(0)
  const [playbackSpeed, setPlaybackSpeed] = React.useState(1)
  const [isMuted, setIsMuted] = React.useState(false)
  const [isLoadingPlayback, setIsLoadingPlayback] = React.useState(false)
  const [isDownloading, setIsDownloading] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [playbackUrl, setPlaybackUrl] = React.useState<string | null>(null)
  const [processingRefreshError, setProcessingRefreshError] = React.useState<string | null>(null)
  const audioElementRef = React.useRef<HTMLAudioElement>(null)
  const audioBlobRef = React.useRef<Blob | null>(null)

  React.useEffect(() => {
    let cancelled = false

    Promise.all([audioApi.get(audioId), audioApi.listChunks(audioId)])
      .then(([audioResponse, chunksResponse]) => {
        if (cancelled) return
        setAudio(audioResponse.data)
        setChunks(chunksResponse.data)
        setPlaybackDuration(audioResponse.data.duration ?? 0)
        setLoadError(null)
        setProcessingRefreshError(null)
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(getErrorMessage(error))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [audioId, refreshKey])

  const latestJobStatus = audio?.jobs?.[0]?.status
  const shouldPollJob = latestJobStatus === "QUEUED"
    || latestJobStatus === "PROCESSING"
    || (!latestJobStatus && (audio?.status === "UPLOADED" || audio?.status === "PROCESSING"))

  React.useEffect(() => {
    if (!shouldPollJob) return

    let cancelled = false
    let timeout: number | undefined

    const pollJobStatus = async () => {
      try {
        const { data: updatedAudio } = await audioApi.get(audioId)
        const status = updatedAudio.jobs?.[0]?.status
        let updatedChunks: AudioChunk[] | null = null

        if (status === "COMPLETED" || (!status && updatedAudio.status === "PROCESSED")) {
          const response = await audioApi.listChunks(audioId)
          updatedChunks = response.data
        }

        if (cancelled) return

        setAudio(updatedAudio)
        setProcessingRefreshError(null)
        if (updatedChunks) setChunks(updatedChunks)

        if (
          status === "QUEUED"
          || status === "PROCESSING"
          || (!status && (updatedAudio.status === "UPLOADED" || updatedAudio.status === "PROCESSING"))
        ) {
          timeout = window.setTimeout(() => void pollJobStatus(), 3_000)
        }
      } catch (error) {
        if (!cancelled) setProcessingRefreshError(getErrorMessage(error))
      }
    }

    timeout = window.setTimeout(() => void pollJobStatus(), 3_000)

    return () => {
      cancelled = true
      if (timeout !== undefined) window.clearTimeout(timeout)
    }
  }, [audioId, latestJobStatus, audio?.status, shouldPollJob])

  React.useEffect(() => {
    if (!playbackUrl) return
    return () => {
      URL.revokeObjectURL(playbackUrl)
    }
  }, [playbackUrl])

  const getAudioBlob = async () => {
    if (!audio) throw new Error("Audio details are not loaded.")
    if (!audioBlobRef.current) {
      audioBlobRef.current = await audioApi.download(audio.id)
    }
    return audioBlobRef.current
  }

  const handlePlayToggle = async () => {
    const element = audioElementRef.current
    if (!element || !audio) return

    try {
      setIsLoadingPlayback(true)
      if (!element.src) {
        const blob = await getAudioBlob()
        const objectUrl = URL.createObjectURL(blob)
        setPlaybackUrl(objectUrl)
        element.src = objectUrl
        element.load()
      }

      if (element.paused) {
        await element.play()
        setIsPlaying(true)
      } else {
        element.pause()
        setIsPlaying(false)
      }
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setIsLoadingPlayback(false)
    }
  }

  const handleDownload = async () => {
    if (!audio) return

    try {
      setIsDownloading(true)
      const blob = await getAudioBlob()
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = objectUrl
      link.download = audio.filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000)
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setIsDownloading(false)
    }
  }

  const handleDownloadTranscript = () => {
    const text = audio?.transcription?.text
    if (!text || !audio) {
      toast.info("The transcript is not available yet.")
      return
    }

    try {
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" })
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement("a")
      const filename = audio.filename.replace(/\.[^.]+$/, "") || "transcript"
      link.href = objectUrl
      link.download = `${filename}.txt`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000)
      toast.success("Transcript download started.")
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  const handleCopyTranscript = async () => {
    const text = audio?.transcription?.text
    if (!text) {
      toast.info("The transcript is not available yet.")
      return
    }

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success("Transcript copied to clipboard.")
      window.setTimeout(() => setCopied(false), 2_000)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  if (isLoading) {
    return <AudioLoading />
  }

  if (loadError || !audio) {
    return (
      <AudioLoadError
        message={loadError ?? "Audio not found."}
        onRetry={() => {
          setIsLoading(true)
          setRefreshKey((value) => value + 1)
        }}
      />
    )
  }

  const transcript = audio.transcription?.text ?? ""
  const conversation = audio.transcription?.conversation
  const llmAnalysis = audio.transcription?.llmAnalysis
  const llmConversation = llmAnalysis?.conversation ?? conversation
  const formattedClassification = audio.classification
    ? formatLabel(audio.classification.category)
    : "Not classified"
  const latestJob = audio.jobs?.[0]
  const isJobCompleted = latestJob
    ? latestJob.status === "COMPLETED"
    : audio.status === "PROCESSED"
  const isJobProcessing = latestJob
    ? latestJob.status === "QUEUED" || latestJob.status === "PROCESSING"
    : audio.status === "UPLOADED" || audio.status === "PROCESSING"
  const jobFailed = latestJob
    ? latestJob.status === "FAILED" || latestJob.status === "CANCELLED"
    : audio.status === "FAILED"

  return (
    <>
      <Head>
        <title>{audio.filename} - Audio | SONELGAZ</title>
        <meta name="description" content={`Audio details for ${audio.filename}`} />
      </Head>

      <audio
        ref={audioElementRef}
        preload="none"
        muted={isMuted}
        onTimeUpdate={(event) => setPlaybackTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setPlaybackDuration(event.currentTarget.duration)}
        onEnded={() => {
          setIsPlaying(false)
          setPlaybackTime(0)
        }}
        className="hidden"
      />

      <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 pb-24 sm:p-6 lg:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link href="/audios">
              <ArrowLeft />
              Back to audios
            </Link>
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isDownloading}
              onClick={handleDownload}
            >
              <Download />
              {isDownloading ? "Preparing…" : "Download audio"}
            </Button>
            {isJobCompleted && (
              <>
                <Button variant="outline" size="sm" onClick={handleDownloadTranscript}>
                  <Download />
                  Download transcript (.txt)
                </Button>
                <Button variant="outline" size="sm" onClick={handleCopyTranscript}>
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copied" : "Copy transcript"}
                </Button>
              </>
            )}
          </div>
        </div>

        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c]">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <FileAudio className="size-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="max-w-[220px] truncate text-xl font-bold tracking-tight sm:max-w-[420px] sm:text-2xl lg:max-w-[600px]">
                    {audio.filename}
                  </h1>
                  <Badge variant="outline" className={statusStyle(audio.status)}>
                    {formatLabel(audio.status)}
                  </Badge>
                  {audio.classification && (
                    <Badge variant="secondary">{formattedClassification}</Badge>
                  )}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  Uploaded {formatDate(audio.createdAt)}
                  {audio.uploadedBy?.name ? ` by ${audio.uploadedBy.name}` : ""}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Duration {formatDuration(audio.duration)} · {formatFileSize(audio.size)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-xl border bg-muted/40 p-3">
              <Button
                size="icon"
                className="size-11 rounded-full"
                onClick={handlePlayToggle}
                disabled={isLoadingPlayback}
                aria-label={isPlaying ? "Pause audio" : "Play audio"}
              >
                {isLoadingPlayback ? (
                  <RefreshCw className="animate-spin" />
                ) : isPlaying ? (
                  <Pause className="fill-current" />
                ) : (
                  <Play className="ml-0.5 fill-current" />
                )}
              </Button>
              <div className="min-w-[100px] font-mono text-xs tabular-nums">
                {formatDuration(playbackTime)} / {formatDuration(playbackDuration)}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3 border-t pt-5">
            <input
              type="range"
              min={0}
              max={playbackDuration || 1}
              step={0.1}
              value={Math.min(playbackTime, playbackDuration || 1)}
              onChange={(event) => {
                const currentTime = Number(event.target.value)
                setPlaybackTime(currentTime)
                if (audioElementRef.current) {
                  audioElementRef.current.currentTime = currentTime
                }
              }}
              aria-label="Seek audio"
              className="h-2 min-w-0 flex-1 cursor-pointer accent-blue-600"
            />
            <div className="flex items-center gap-1">
              {[1, 1.25, 1.5].map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => {
                    setPlaybackSpeed(speed)
                    if (audioElementRef.current) audioElementRef.current.playbackRate = speed
                  }}
                  className={`rounded-md px-2 py-1 text-xs ${
                    playbackSpeed === speed
                      ? "bg-blue-600 text-white"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {speed}x
                </button>
              ))}
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={isMuted ? "Unmute audio" : "Mute audio"}
                onClick={() => {
                  const nextMuted = !isMuted
                  setIsMuted(nextMuted)
                  if (audioElementRef.current) audioElementRef.current.muted = nextMuted
                }}
              >
                {isMuted ? <VolumeX /> : <Volume2 />}
              </Button>
            </div>
          </div>
        </section>

        {isJobCompleted ? (
        <>
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetadataCard label="Language" value={formatLabel(audio.language)} />
          <MetadataCard label="Classification" value={formattedClassification} />
          <MetadataCard
            label="Confidence"
            value={audio.classification?.confidence == null
              ? "—"
              : `${(audio.classification.confidence * 100).toFixed(1)}%`}
          />
          <MetadataCard
            label="Location"
            value={audio.location || (audio.wilayaNumber ? `Wilaya ${audio.wilayaNumber}` : "Not provided")}
          />
        </section>

        <section className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 dark:bg-blue-950/20">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-300">
            <Sparkles className="size-4" />
            Summary
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
            {audio.classification?.summary || "No summary is available yet. It will appear after processing completes."}
          </p>
        </section>

        <Tabs defaultValue="transcript" className="w-full">
          <TabsList>
            <TabsTrigger value="transcript">Transcript</TabsTrigger>
            <TabsTrigger value="chunks">Audio chunks ({chunks.length})</TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
          </TabsList>

          <TabsContent value="transcript" className="mt-4">
            <div className="rounded-2xl border bg-white p-6 shadow-xs dark:bg-[#0a0a0c]">
              {llmConversation && llmConversation.length > 0 ? (
                <ConversationTurns
                  turns={llmConversation}
                  language={audio.language}
                />
              ) : transcript ? (
                <p
                  className="whitespace-pre-wrap text-sm leading-7"
                  dir={audio.language === "ARABIC" || audio.language === "DARIJA" ? "rtl" : "auto"}
                >
                  {transcript}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No transcript is available yet. The processing job may still be running.
                </p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="chunks" className="mt-4">
            <div className="divide-y rounded-2xl border bg-white px-5 shadow-xs dark:bg-[#0a0a0c]">
              {chunks.length > 0 ? chunks.map((chunk) => (
                <article key={chunk.id} className="py-4">
                  <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold">Chunk {chunk.index}</span>
                    <span className="font-mono text-muted-foreground">
                      {formatDuration(chunk.startTime)} – {formatDuration(chunk.endTime)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    {chunk.transcription?.text ?? "Transcription pending"}
                  </p>
                </article>
              )) : (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No chunks are available yet.
                </p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="details" className="mt-4">
            <div className="grid gap-3 rounded-2xl border bg-white p-6 text-sm shadow-xs sm:grid-cols-2 dark:bg-[#0a0a0c]">
              <DetailRow label="Audio ID" value={audio.id} />
              <DetailRow label="Status" value={formatLabel(audio.status)} />
              <DetailRow label="Filename" value={audio.filename} />
              <DetailRow label="Size" value={formatFileSize(audio.size)} />
              <DetailRow label="Duration" value={formatDuration(audio.duration)} />
              <DetailRow label="Language" value={formatLabel(audio.language)} />
              <DetailRow label="Wilaya number" value={audio.wilayaNumber?.toString() ?? "—"} />
              <DetailRow label="Location" value={audio.location ?? "—"} />
              <DetailRow label="Uploaded" value={formatDate(audio.createdAt)} />
              <DetailRow label="Uploaded by" value={audio.uploadedBy?.name ?? "—"} />
            </div>
          </TabsContent>
        </Tabs>
        </>
        ) : isJobProcessing ? (
          <section
            role="status"
            aria-live="polite"
            className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border bg-white p-8 text-center shadow-xs dark:bg-[#0a0a0c]"
          >
            <LoaderCircle className="size-10 animate-spin text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-lg font-semibold">AI is processing this audio</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Transcript, classification, summary, and audio details will appear when processing is complete.
              </p>
            </div>
            {latestJob && (
              <div className="w-full max-w-sm">
                <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                  <span>{formatLabel(latestJob.status)}</span>
                  <span>{latestJob.progress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${latestJob.progress}%` }}
                  />
                </div>
              </div>
            )}
            {processingRefreshError && (
              <div className="flex flex-col items-center gap-2">
                <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
                  Could not refresh processing status: {processingRefreshError}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setProcessingRefreshError(null)
                    setIsLoading(true)
                    setRefreshKey((value) => value + 1)
                  }}
                >
                  Retry
                </Button>
              </div>
            )}
          </section>
        ) : (
          <section
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900 dark:bg-rose-950/20"
          >
            <h2 className="font-semibold text-rose-700 dark:text-rose-300">
              {jobFailed ? "AI processing did not complete" : "Processing status unavailable"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Current status: {formatLabel(latestJobStatus ?? audio.status)}. Audio details are unavailable until processing completes.
            </p>
            {processingRefreshError && (
              <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">
                Could not refresh processing status: {processingRefreshError}
              </p>
            )}
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setIsLoading(true)
                setRefreshKey((value) => value + 1)
              }}
            >
              Refresh
            </Button>
          </section>
        )}
      </div>
    </>
  )
}

function ConversationTurns({
  turns,
  language,
}: {
  turns: TranscriptionTurn[]
  language: Audio["language"]
}) {
  return (
    <ol aria-label="Client and support conversation" className="space-y-4">
      {turns.map((turn, index) => {
        const isSupport = turn.speaker === "SUPPORT"
        return (
          <li
            key={`${turn.speaker}-${index}`}
            className={`flex ${isSupport ? "justify-end" : "justify-start"}`}
          >
            <article
              className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                isSupport
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-900 dark:bg-neutral-800 dark:text-neutral-100"
              }`}
            >
              <h3 className="mb-1 text-xs font-semibold opacity-75">
                {formatLabel(turn.speaker)}
              </h3>
              <p
                className="whitespace-pre-wrap text-sm leading-7"
                dir={language === "ARABIC" || language === "DARIJA" ? "rtl" : "auto"}
              >
                {turn.text}
              </p>
            </article>
          </li>
        )
      })}
    </ol>
  )
}

function MetadataCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-white p-4 shadow-xs dark:bg-[#0a0a0c]">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-base font-semibold" title={value}>{value}</p>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-4 border-b py-2 last:border-0">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 break-all text-right font-medium">{value}</span>
    </div>
  )
}

function AudioLoading() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-44 w-full rounded-2xl" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  )
}

function AudioLoadError({
  message,
  onRetry,
  onBack,
}: {
  message: string
  onRetry?: () => void
  onBack?: () => void
}) {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 p-6">
      {onBack ? (
        <Button variant="ghost" size="sm" className="w-fit" onClick={onBack}>
          <ArrowLeft />
          Back to audios
        </Button>
      ) : (
        <Button asChild variant="ghost" size="sm" className="w-fit">
          <Link href="/audios">
            <ArrowLeft />
            Back to audios
          </Link>
        </Button>
      )}
      <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-5">
        <p className="font-medium text-destructive">{message}</p>
        {onRetry && (
          <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
            <RefreshCw />
            Try again
          </Button>
        )}
      </div>
    </div>
  )
}
