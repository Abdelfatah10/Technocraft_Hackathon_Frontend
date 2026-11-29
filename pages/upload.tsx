import Link from "next/link"
import { useRef, useState } from "react"
import {
  ArrowRight,
  CircleAlert,
  CheckCircle2,
  FileAudio,
  Loader2,
  Upload,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ApiError, audioApi } from "@/lib/api"
import type { Audio } from "@/types/api"

const MAX_FILE_SIZE = 200 * 1024 * 1024
const MIN_PROGRESS_DURATION_MS = 3000
const PROGRESS_CIRCLE_CIRCUMFERENCE = 2 * Math.PI * 42
const ACCEPTED_AUDIO_TYPES = /\.(mp3|wav|m4a|flac|ogg|aac)$/i

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message
  }
  return "Please try again."
}

async function waitForMinimumDuration(startedAt: number) {
  const remaining = MIN_PROGRESS_DURATION_MS - (Date.now() - startedAt)
  if (remaining > 0) {
    await new Promise((resolve) => window.setTimeout(resolve, remaining))
  }
}

async function animateFinalProgress(onProgress: (value: number) => void) {
  for (let value = 96; value <= 100; value += 1) {
    onProgress(value)
    await new Promise((resolve) => window.setTimeout(resolve, 100))
  }
}

export default function TranscribeAudioPage() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadedAudio, setUploadedAudio] = useState<Audio | null>(null)
  const [processingQueued, setProcessingQueued] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isProgressDialogOpen, setIsProgressDialogOpen] = useState(false)

  function chooseFile(nextFile?: File) {
    if (!nextFile || isUploading) return

    if (!nextFile.type.startsWith("audio/") && !ACCEPTED_AUDIO_TYPES.test(nextFile.name)) {
      toast.error("Choose a supported audio file", {
        description: "Use an MP3, WAV, M4A, FLAC, or OGG file.",
      })
      return
    }

    if (nextFile.size > MAX_FILE_SIZE) {
      toast.error("This file is too large", {
        description: "Audio files must be smaller than 200 MB.",
      })
      return
    }

    setFile(nextFile)
    setProgress(null)
    setUploadedAudio(null)
    setProcessingQueued(false)
    setUploadError(null)
  }

  async function completeUpload(startedAt: number) {
    await waitForMinimumDuration(startedAt)
    await animateFinalProgress(setProgress)
    setProcessingQueued(true)
    setIsUploading(false)
    toast.success("Audio uploaded successfully", {
      description: "AI processing has been queued.",
    })
  }

  async function startTranscription() {
    if (!file || isUploading) return

    const startedAt = Date.now()
    setIsUploading(true)
    setIsProgressDialogOpen(true)
    setProgress(0)
    setUploadedAudio(null)
    setProcessingQueued(false)
    setUploadError(null)

    let audio: Audio
    try {
      const response = await audioApi.upload(file, (uploadProgress) => {
        setProgress(Math.min(uploadProgress, 95))
      })
      audio = response.data
      setUploadedAudio(audio)
    } catch (error) {
      await waitForMinimumDuration(startedAt)
      const message = getErrorMessage(error)
      setProgress(null)
      setUploadError(message)
      setIsUploading(false)
      toast.error("Audio upload failed", { description: message })
      return
    }

    await completeUpload(startedAt)
  }

  function clearSelection() {
    if (isUploading) return
    setFile(null)
    setProgress(null)
    setUploadedAudio(null)
    setProcessingQueued(false)
    setUploadError(null)
    if (fileInput.current) fileInput.current.value = ""
  }

  return (
    <div className="flex min-h-[calc(100vh-3rem)] flex-1 items-center justify-center px-4 py-8 lg:px-8">
      <Card className="w-full border-border/80 shadow-sm">
        <CardContent className="space-y-5">
          <Input
            ref={fileInput}
            type="file"
            accept="audio/*,.wav,.mp3,.m4a,.flac,.ogg,.aac"
            className="hidden"
            aria-label="Choose an audio file"
            disabled={isUploading}
            onChange={(event) => {
              chooseFile(event.target.files?.[0])
              event.currentTarget.value = ""
            }}
          />

          <div
            role="button"
            tabIndex={isUploading ? -1 : 0}
            aria-disabled={isUploading}
            aria-label={file ? `Selected file: ${file.name}. Choose another audio file` : "Choose or drop an audio file"}
            className={`flex min-h-[300px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors sm:min-h-[360px] ${
              isDragging
                ? "border-primary bg-primary/5"
                : "border-muted-foreground/25 bg-muted/20 hover:border-primary/50 hover:bg-primary/[0.03]"
            } ${isUploading ? "cursor-wait opacity-70" : ""}`}
            onClick={() => {
              if (!isUploading) fileInput.current?.click()
            }}
            onKeyDown={(event) => {
              if (!isUploading && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault()
                fileInput.current?.click()
              }
            }}
            onDragOver={(event) => {
              event.preventDefault()
              if (!isUploading) setIsDragging(true)
            }}
            onDragLeave={(event) => {
              event.preventDefault()
              setIsDragging(false)
            }}
            onDrop={(event) => {
              event.preventDefault()
              setIsDragging(false)
              if (!isUploading) chooseFile(event.dataTransfer.files[0])
            }}
          >
            {file ? (
              <>
                <span className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <FileAudio className="size-8" />
                </span>
                <p className="max-w-full break-all text-base font-semibold">{file.name}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {(file.size / (1024 * 1024)).toFixed(1)} MB · Ready to upload
                </p>
                <Badge variant="secondary" className="mt-4">
                  Click to choose a different file
                </Badge>
              </>
            ) : (
              <>
                <span className="mb-5 flex size-56 items-center justify-center">
                  <img src="/upload.SVG" alt="upload" />
                </span>
                <p className="text-lg font-semibold">Drag and drop your audio here</p>
                <p className="mt-2 text-sm text-muted-foreground">or click to browse your files</p>
                <span className="mt-6 inline-flex h-9 items-center justify-center gap-2 rounded-sm border bg-background px-4 text-sm font-medium shadow-sm">
                  <Upload className="size-4" />
                  Choose audio file
                </span>
                <p className="mt-5 text-xs text-muted-foreground">
                  MP3, WAV, M4A, FLAC, OGG, or AAC · Maximum file size 200 MB
                </p>
              </>
            )}
          </div>

          {file && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="ghost"
                className="text-muted-foreground"
                disabled={isUploading}
                onClick={clearSelection}
              >
                <X className="size-4" />
                {processingQueued ? "Upload another file" : "Remove file"}
              </Button>
              {processingQueued && uploadedAudio ? (
                <Button asChild className="min-w-40">
                  <Link href={`/audio/${encodeURIComponent(uploadedAudio.id)}`}>
                    Go to audio
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              ) : (
                <Button
                  type="button"
                  className="min-w-40 rounded-sm cursor-pointer text-sm font-semibold"
                  disabled={isUploading}
                  onClick={startTranscription}
                >
                  {isUploading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Upload className="size-4" />
                  )}
                  {isUploading ? "Uploading..." : "Upload audio"}
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      <Dialog
        open={isProgressDialogOpen}
        onOpenChange={(open) => {
          if (!isUploading) setIsProgressDialogOpen(open)
        }}
      >
        <DialogContent showCloseButton={!isUploading} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {isUploading
                ? uploadedAudio
                  ? "Queueing AI processing"
                  : "Uploading audio"
                : uploadError
                  ? "Audio upload failed"
                  : "Audio uploaded successfully"}
            </DialogTitle>
            <DialogDescription>
              {isUploading
                ? "Please keep this window open while your audio is uploaded and queued."
                : uploadError
                  ? "The audio could not be uploaded."
                  : "Your audio is ready and waiting for AI processing."}
            </DialogDescription>
          </DialogHeader>

          {progress !== null && (
            <div className="flex items-center gap-4 rounded-lg border p-4">
              <div
                role="progressbar"
                aria-label="Audio upload progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="relative size-16 shrink-0"
              >
                <svg viewBox="0 0 100 100" className="size-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-muted"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={PROGRESS_CIRCLE_CIRCUMFERENCE}
                    strokeDashoffset={PROGRESS_CIRCLE_CIRCUMFERENCE * (1 - progress / 100)}
                    className={progress === 100 ? "text-emerald-600" : "text-primary"}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold">
                  {progress}%
                </span>
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-medium">
                  {isUploading ? (
                    <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
                  ) : (
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  )}
                  {isUploading
                    ? uploadedAudio
                      ? "Queueing AI processing..."
                      : "Uploading audio..."
                    : "Upload complete"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {isUploading
                    ? "This may take a few moments."
                    : "Your audio has been uploaded successfully."}
                </p>
              </div>
            </div>
          )}

          {!isUploading && uploadedAudio && processingQueued && (
            <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">File uploaded successfully</p>
                <p className="mt-1 text-sm">Your audio is queued and waiting for AI processing.</p>
              </div>
            </div>
          )}

          {uploadError && (
            <div role="alert" className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-destructive">
              <CircleAlert className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">Audio upload failed</p>
                <p className="mt-1 text-sm">{uploadError}</p>
              </div>
            </div>
          )}

          {!isUploading && uploadedAudio && processingQueued && (
            <DialogFooter>
              <Button asChild>
                <Link href={`/audio/${encodeURIComponent(uploadedAudio.id)}`}>
                  Go to audio
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </DialogFooter>
          )}

          {!isUploading && uploadError && (
            <DialogFooter>
              <Button onClick={() => void startTranscription()}>
                Try upload again
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
