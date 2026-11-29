import * as React from "react"
import Head from "next/head"
import Link from "next/link"
import {
  Play,
  Pause,
  Search,
  Download,
  Upload,
  Headphones,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  FileAudio,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Flame,
  Zap,
  Receipt,
  Gauge,
  Loader2,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { ApiError, audioApi } from "@/lib/api"
import type {
  Audio,
  AudioClassification,
  AudioLanguage,
  AudioStatus,
  AudioStats,
} from "@/types/api"

const ITEMS_PER_PAGE = 8
type FilterValue<T extends string> = T | "ALL"

export default function AudiosPage() {
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<FilterValue<AudioStatus>>("ALL")
  const [languageFilter, setLanguageFilter] = React.useState<FilterValue<AudioLanguage>>("ALL")
  const [classificationFilter, setClassificationFilter] =
    React.useState<FilterValue<AudioClassification>>("ALL")
  const [audios, setAudios] = React.useState<Audio[]>([])
  const [totalAudios, setTotalAudios] = React.useState(0)
  const [stats, setStats] = React.useState<AudioStats | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [statsError, setStatsError] = React.useState<string | null>(null)

  // Audio Player State
  const audioPlayer = React.useRef<HTMLAudioElement>(null)
  const audioRequestId = React.useRef(0)
  const [audioSourceUrl, setAudioSourceUrl] = React.useState<string | null>(null)
  const [audioDuration, setAudioDuration] = React.useState(0)
  const [activeAudio, setActiveAudio] = React.useState<Audio | null>(null)
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [playbackTime, setPlaybackTime] = React.useState(0)
  const [isMuted, setIsMuted] = React.useState(false)
  const [isLoadingAudio, setIsLoadingAudio] = React.useState(false)

  // Pagination State
  const [currentPage, setCurrentPage] = React.useState(1)

  React.useEffect(() => {
    let isCurrentRequest = true
    const timeout = window.setTimeout(() => {
      setIsLoading(true)
      setLoadError(null)
      audioApi.list({
        page: currentPage,
        limit: ITEMS_PER_PAGE,
        search: search.trim() || undefined,
        status: statusFilter === "ALL" ? undefined : statusFilter,
        language: languageFilter === "ALL" ? undefined : languageFilter,
        classification:
          classificationFilter === "ALL" ? undefined : classificationFilter,
      }).then(({ data }) => {
        if (!isCurrentRequest) return
        setAudios(data.items)
        setTotalAudios(data.pagination.total)
      }).catch((error: unknown) => {
        if (!isCurrentRequest) return
        setLoadError(error instanceof ApiError || error instanceof Error
          ? error.message
          : "Unable to load audio recordings.")
      }).finally(() => {
        if (isCurrentRequest) setIsLoading(false)
      })
    }, search ? 300 : 0)

    return () => {
      isCurrentRequest = false
      window.clearTimeout(timeout)
    }
  }, [currentPage, search, statusFilter, languageFilter, classificationFilter])

  React.useEffect(() => {
    let isCurrentRequest = true
    audioApi.stats().then(({ data }) => {
      if (isCurrentRequest) setStats(data)
    }).catch((error: unknown) => {
      if (!isCurrentRequest) return
      setStatsError(error instanceof ApiError || error instanceof Error
        ? error.message
        : "Unable to load audio statistics.")
    })
    return () => {
      isCurrentRequest = false
    }
  }, [])

  React.useEffect(() => {
    if (!audioSourceUrl || !audioPlayer.current) return
    const player = audioPlayer.current
    player.src = audioSourceUrl
    player.load()
    return () => {
      player.pause()
      player.removeAttribute("src")
      player.load()
      URL.revokeObjectURL(audioSourceUrl)
    }
  }, [audioSourceUrl])

  React.useEffect(() => {
    const player = audioPlayer.current
    if (!player || !audioSourceUrl) return
    if (isPlaying) {
      void player.play().catch(() => {
        setIsPlaying(false)
        toast.error("Audio playback could not be started")
      })
    } else {
      player.pause()
    }
  }, [audioSourceUrl, isPlaying])

  async function handlePlayToggle(audio: Audio) {
    if (activeAudio?.id === audio.id) {
      if (isPlaying) {
        setIsPlaying(false)
      } else {
        setIsPlaying(true)
      }
      return
    }

    const requestId = ++audioRequestId.current
    setActiveAudio(audio)
    setAudioSourceUrl(null)
    setAudioDuration(0)
    setPlaybackTime(0)
    setIsPlaying(true)
    setIsLoadingAudio(true)
    try {
      const blob = await audioApi.download(audio.id)
      if (requestId !== audioRequestId.current) return
      setAudioSourceUrl(URL.createObjectURL(blob))
    } catch (error) {
      if (requestId === audioRequestId.current) {
        setIsPlaying(false)
        setActiveAudio(null)
        toast.error("Audio could not be loaded", {
          description: error instanceof Error ? error.message : "Please try again.",
        })
      }
    } finally {
      if (requestId === audioRequestId.current) setIsLoadingAudio(false)
    }
  }

  async function handleDownload(audio: Audio) {
    try {
      const blob = await audioApi.download(audio.id)
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = objectUrl
      link.download = audio.filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
      toast.success("Download started", { description: audio.filename })
    } catch (error) {
      toast.error("Audio download failed", {
        description: error instanceof Error ? error.message : "Please try again.",
      })
    }
  }

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
  }

  const formatDuration = (duration: number | null) =>
    duration === null ? "—" : formatSeconds(Math.floor(duration))

  const formatSize = (size: number | null) =>
    size === null ? "Size unavailable" : `${(size / (1024 * 1024)).toFixed(1)} MB`

  const formatTimestamp = (timestamp: string) =>
    new Date(timestamp).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    })

  const totalPages = Math.ceil(totalAudios / ITEMS_PER_PAGE)
  const firstItem = totalAudios === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1
  const lastItem = Math.min(currentPage * ITEMS_PER_PAGE, totalAudios)

  const getLanguageBadge = (lang: AudioLanguage) => {
    switch (lang) {
      case "DARIJA":
        return "bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200 dark:border-blue-900"
      case "ARABIC":
        return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900"
      case "FRENCH":
        return "bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300 border-purple-200 dark:border-purple-900"
      case "MIXED":
        return "bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-900"
      default:
        return "bg-gray-100 text-gray-700 dark:bg-neutral-800 dark:text-neutral-300 border-gray-200 dark:border-neutral-700"
    }
  }

  const getStatusBadge = (status: AudioStatus) => {
    switch (status) {
      case "PROCESSED":
        return "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60"
      case "PROCESSING":
        return "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border-blue-200 dark:border-blue-900/60"
      case "UPLOADED":
        return "bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-400 border-gray-200 dark:border-neutral-700"
      case "FAILED":
        return "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border-rose-200 dark:border-rose-900/60"
      default:
        return "bg-gray-100 text-gray-600 dark:bg-neutral-800"
    }
  }

  const getClassificationBadge = (cls: AudioClassification | undefined) => {
    if (!cls) {
      return (
        <span className="inline-flex items-center rounded-sm border border-gray-200 bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-400">
          Not classified
        </span>
      )
    }
    switch (cls) {
      case "GAS_LEAK":
        return (
          <span className="inline-flex items-center gap-1 rounded-sm bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60">
            <Flame className="size-3 text-rose-500" />
            <span>GAS LEAK</span>
          </span>
        )
      case "POWER_OUTAGE":
        return (
          <span className="inline-flex items-center gap-1 rounded-sm bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60">
            <Zap className="size-3 text-blue-500" />
            <span>OUTAGE</span>
          </span>
        )
      case "BILLING":
        return (
          <span className="inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-900/60">
            <Receipt className="size-3 text-amber-500" />
            <span>BILLING</span>
          </span>
        )
      case "METER_ISSUE":
        return (
          <span className="inline-flex items-center gap-1 rounded-sm bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-400 border border-purple-200 dark:border-purple-900/60">
            <Gauge className="size-3 text-purple-500" />
            <span>METER</span>
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-sm bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700 dark:bg-neutral-800 dark:text-neutral-300 border border-gray-200 dark:border-neutral-700">
            <span>{cls}</span>
          </span>
        )
    }
  }

  return (
    <>
      <Head>
        <title>Audios Library - SONELGAZ AI Voice Intelligence</title>
        <meta
          name="description"
          content="Repository of all recorded hotline emergency calls and audio streams."
        />
      </Head>

      <div className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto pb-32">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <Headphones className="size-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Audio Recordings Library
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-neutral-400 mt-1">
              Browse, inspect, and playback incoming emergency calls captured through the National 3303 Hotline.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start">
            {/* <Button
              variant="outline"
              size="sm"
              onClick={() => {
                toast.success("Audio Export Ready", {
                  description: "Exported audio_metadata_catalog.csv",
                })
              }}
              className="gap-2 text-xs cursor-pointer"
            >
              <Download className="size-3.5" />
              <span>Export Metadata</span>
            </Button> */}

            <Button
              asChild
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white cursor-pointer gap-2"
            >
              <Link href="/upload">
                <Upload className="size-3.5" />
                <span>Upload Audio</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Audio stats */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="rounded-xl border border-gray-100 dark:border-neutral-800/80 bg-white dark:bg-[#0a0a0c] p-4.5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 dark:text-neutral-400">
                Total Audio Files
              </span>
              <FileAudio className="size-4 text-blue-500" />
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1.5">
              {stats ? stats.totalAudioFiles.toLocaleString() : statsError ? "—" : "..."}
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
              {statsError ? "Statistics unavailable" : "All uploaded recordings"}
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 dark:border-neutral-800/80 bg-white dark:bg-[#0a0a0c] p-4.5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 dark:text-neutral-400">
                Processed & Classified
              </span>
              <CheckCircle2 className="size-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1.5">
              {stats ? stats.processedAndClassified.toLocaleString() : statsError ? "—" : "..."}
            </div>
            <div className="text-[11px] text-gray-400 dark:text-neutral-500 mt-1">
              {statsError
                ? "Statistics unavailable"
                : stats && stats.totalAudioFiles > 0
                  ? `${((stats.processedAndClassified / stats.totalAudioFiles) * 100).toFixed(1)}% of recordings`
                  : "Audio with transcription and classification"}
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 dark:border-neutral-800/80 bg-white dark:bg-[#0a0a0c] p-4.5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 dark:text-neutral-400">
                Total Audio Hours
              </span>
              <Clock className="size-4 text-purple-500" />
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1.5">
              {stats ? `${stats.totalAudioHours.toFixed(1)} hrs` : statsError ? "—" : "..."}
            </div>
            <div className="text-[11px] text-gray-400 dark:text-neutral-500 mt-1">
              {statsError ? "Statistics unavailable" : "Combined duration of all recordings"}
            </div>
          </div>

          {/* <div className="rounded-xl border border-gray-100 dark:border-neutral-800/80 bg-white dark:bg-[#0a0a0c] p-4.5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500 dark:text-neutral-400">
                Gas Leak Emergencies
              </span>
              <Flame className="size-4 text-rose-500" />
            </div>
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1.5">
              82 Calls
            </div>
            <div className="text-[11px] text-rose-600/80 dark:text-rose-400/80 mt-1">
              Priority 1 Dispatch
            </div>
          </div> */}
        </div>

        {/* Search & Filters Toolbar */}
        <div className="rounded-xl border border-gray-100 dark:border-neutral-800/80 bg-white dark:bg-[#0a0a0c] p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400 dark:text-neutral-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="Search by filename..."
              className="w-full h-9.5 pl-9 pr-3 rounded-lg border border-gray-200 dark:border-neutral-800 bg-gray-50/50 dark:bg-neutral-900/50 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as FilterValue<AudioStatus>)
                setCurrentPage(1)
              }}
              className="h-9.5 px-3 rounded-lg border border-gray-200 dark:border-neutral-800 bg-gray-50/50 dark:bg-neutral-900/50 text-xs font-medium text-gray-700 dark:text-neutral-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="PROCESSED">Processed</option>
              <option value="PROCESSING">Processing</option>
              <option value="UPLOADED">Uploaded</option>
              <option value="FAILED">Failed</option>
            </select>

            {/* Language Filter */}
            <select
              value={languageFilter}
              onChange={(e) => {
                setLanguageFilter(e.target.value as FilterValue<AudioLanguage>)
                setCurrentPage(1)
              }}
              className="h-9.5 px-3 rounded-lg border border-gray-200 dark:border-neutral-800 bg-gray-50/50 dark:bg-neutral-900/50 text-xs font-medium text-gray-700 dark:text-neutral-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">All Dialects</option>
              <option value="DARIJA">Darija (الدارجة)</option>
              <option value="ARABIC">Arabic (الفصحى)</option>
              <option value="FRENCH">French</option>
              <option value="MIXED">Mixed</option>
              <option value="UNKNOWN">Unknown</option>
            </select>

            {/* Classification Filter */}
            <select
              value={classificationFilter}
              onChange={(e) => {
                setClassificationFilter(e.target.value as FilterValue<AudioClassification>)
                setCurrentPage(1)
              }}
              className="h-9.5 px-3 rounded-lg border border-gray-200 dark:border-neutral-800 bg-gray-50/50 dark:bg-neutral-900/50 text-xs font-medium text-gray-700 dark:text-neutral-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="ALL">All Incidents</option>
              <option value="GAS_LEAK">Gas Leak</option>
              <option value="POWER_OUTAGE">Power Outage</option>
              <option value="BILLING">Billing Issue</option>
              <option value="METER_ISSUE">Meter Fault</option>
              <option value="COMPLAINT">Complaint</option>
              <option value="TECHNICAL">Technical</option>
            </select>

            {(search ||
              statusFilter !== "ALL" ||
              languageFilter !== "ALL" ||
              classificationFilter !== "ALL") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("")
                  setStatusFilter("ALL")
                  setLanguageFilter("ALL")
                  setClassificationFilter("ALL")
                  setCurrentPage(1)
                }}
                className="h-9.5 px-2.5 text-xs text-gray-400 hover:text-gray-700 dark:hover:text-white"
              >
                <RotateCcw className="size-3 mr-1" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Audios Table */}
        <div className="rounded-xl border border-gray-100 dark:border-neutral-800/80 bg-white dark:bg-[#0a0a0c] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/70 dark:bg-neutral-900/40 border-b border-gray-100 dark:border-neutral-800/80 text-gray-500 dark:text-neutral-400 font-medium">
                <tr>
                  <th className="py-3 pl-4 pr-2 w-12 text-center">Play</th>
                  <th className="py-3 px-3">Filename & Size</th>
                  <th className="py-3 px-3">Dialect</th>
                  <th className="py-3 px-3">Incident Classification</th>
                  <th className="py-3 px-3">Duration</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Recorded At</th>
                  <th className="py-3 pr-4 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-neutral-900">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400 dark:text-neutral-500">
                      <span role="status" className="inline-flex items-center gap-2">
                        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
                        Loading audio recordings...
                      </span>
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-rose-500">
                      {loadError}
                    </td>
                  </tr>
                ) : audios.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-12 text-center text-gray-400 dark:text-neutral-500"
                    >
                      <FileAudio className="size-8 mx-auto mb-2 opacity-50" />
                      <span>No audio recordings match your filter criteria.</span>
                    </td>
                  </tr>
                ) : (
                  audios.map((audio, index) => {
                    const isCurrentPlaying =
                      activeAudio?.id === audio.id && isPlaying

                    return (
                      <tr
                        key={audio.id}
                        style={{ animationDelay: `${Math.min(index * 45, 315)}ms` }}
                        className={`hover:bg-gray-50/60 dark:hover:bg-neutral-900/40 transition-colors ${
                          activeAudio?.id === audio.id
                            ? "bg-blue-50/30 dark:bg-blue-950/20"
                            : ""
                        } animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none`}
                      >
                        {/* Playback Control Button */}
                        <td className="py-3.5 pl-4 pr-2 text-center">
                          <button
                            type="button"
                            onClick={() => handlePlayToggle(audio)}
                            aria-label={isCurrentPlaying ? "Pause audio" : "Play audio"}
                            className={`flex size-8 items-center justify-center rounded-full transition-all cursor-pointer shadow-2xs ${
                              isCurrentPlaying
                                ? "bg-blue-600 text-white animate-pulse"
                                : "bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-neutral-200 hover:bg-blue-600 hover:text-white"
                            }`}
                          >
                            {isCurrentPlaying ? (
                              <Pause className="size-3.5 fill-current" />
                            ) : (
                              <Play className="size-3.5 fill-current ml-0.5" />
                            )}
                          </button>
                        </td>

                        {/* Filename & Size */}
                        <td className="py-3.5 px-3">
                          <Link
                            href={`/audio/${encodeURIComponent(audio.id)}`}
                            className="font-semibold text-gray-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400 font-mono text-xs"
                          >
                            {audio.filename}
                          </Link>
                          <span className="text-[11px] text-gray-400 dark:text-neutral-500">
                            {formatSize(audio.size)}
                          </span>
                        </td>

                        {/* Dialect */}
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-sm text-[10px] font-semibold tracking-wider uppercase border ${getLanguageBadge(
                              audio.language
                            )}`}
                          >
                            {audio.language}
                          </span>
                        </td>

                        {/* Incident Classification */}
                        <td className="py-3.5 px-3">
                          {getClassificationBadge(audio.classification?.category)}
                        </td>

                        {/* Duration */}
                        <td className="py-3.5 px-3 font-mono font-medium text-gray-700 dark:text-neutral-300">
                          {formatDuration(audio.duration)}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[10px] font-semibold tracking-wider uppercase border ${getStatusBadge(
                              audio.status
                            )}`}
                          >
                            {audio.status === "PROCESSING" && (
                              <span className="size-1.5 rounded-full bg-blue-500 animate-ping" />
                            )}
                            {audio.status}
                          </span>
                        </td>

                        {/* Timestamp */}
                        <td className="py-3.5 px-3 text-gray-500 dark:text-neutral-400 whitespace-nowrap">
                          <div>{formatTimestamp(audio.createdAt)}</div>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 pr-4 pl-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDownload(audio)}
                              title="Download Audio"
                              className="flex size-8 items-center justify-center rounded-lg border border-gray-200 dark:border-neutral-800 text-gray-500 hover:text-gray-900 dark:hover:text-white transition cursor-pointer"
                            >
                              <Download className="size-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer / Pagination */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-gray-100 dark:border-neutral-900 bg-gray-50/40 dark:bg-neutral-950/30 text-xs text-gray-500 dark:text-neutral-400">
            <div>
              Showing{" "}
              <span className="font-semibold text-gray-800 dark:text-neutral-200">
                {firstItem}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-gray-800 dark:text-neutral-200">
                {lastItem}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-800 dark:text-neutral-200">
                {totalAudios}
              </span>{" "}
              total recordings
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                className="h-8 px-2 text-xs cursor-pointer"
              >
                <ChevronLeft className="size-3.5" />
                <span>Prev</span>
              </Button>

              <span className="px-2 font-medium">
                Page {currentPage} of {Math.max(totalPages, 1)}
              </span>

              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(p + 1, totalPages))
                }
                className="h-8 px-2 text-xs cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Bottom Audio Player Bar */}
      {activeAudio && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[95%] max-w-3xl z-40 animate-in slide-in-from-bottom-4 duration-200">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-gray-200/90 dark:border-neutral-800 bg-white/95 dark:bg-[#0a0a0c]/95 p-3.5 backdrop-blur-md shadow-2xl text-gray-900 dark:text-white">
            {/* Left: Info */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                <FileAudio className="size-5" />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-xs truncate font-mono">
                    {activeAudio.filename}
                  </span>
                  <span
                    className={`px-1.5 py-0.2 rounded-xs text-[9px] font-bold uppercase border ${getLanguageBadge(
                      activeAudio.language
                    )}`}
                  >
                    {activeAudio.language}
                  </span>
                </div>
                <span className="text-[11px] text-gray-400 dark:text-neutral-500 truncate">
                    {isLoadingAudio ? "Loading audio..." : "Audio recording"}
                </span>
              </div>
            </div>

            {/* Center: Controls & Scrubber */}
            <div className="flex flex-col items-center gap-1.5 flex-1 max-w-sm">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const time = Math.max(0, playbackTime - 5)
                    if (audioPlayer.current) audioPlayer.current.currentTime = time
                    setPlaybackTime(time)
                  }}
                  className="text-gray-400 hover:text-gray-700 dark:hover:text-white transition cursor-pointer text-xs"
                  title="Rewind 5s"
                >
                  -5s
                </button>

                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="flex size-9 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm hover:bg-blue-700 transition cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="size-4 fill-current" />
                  ) : (
                    <Play className="size-4 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    {
                      const duration = audioDuration || activeAudio.duration || 0
                      const time = Math.min(duration, playbackTime + 5)
                      if (audioPlayer.current) audioPlayer.current.currentTime = time
                      setPlaybackTime(time)
                    }
                  }
                  className="text-gray-400 hover:text-gray-700 dark:hover:text-white transition cursor-pointer text-xs"
                  title="Forward 5s"
                >
                  +5s
                </button>
              </div>

              {/* Progress Scrubber */}
              <div className="flex items-center gap-2 w-full text-[10px] font-mono text-gray-400">
                <span>{formatSeconds(playbackTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={audioDuration || activeAudio.duration || 0}
                  value={playbackTime}
                  disabled={!audioSourceUrl}
                  onChange={(e) => {
                    const time = Number(e.target.value)
                    if (audioPlayer.current) audioPlayer.current.currentTime = time
                    setPlaybackTime(time)
                  }}
                  className="w-full h-1 bg-gray-200 dark:bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <span>{formatDuration(audioDuration || activeAudio.duration)}</span>
              </div>
            </div>

            {/* Right: Volume & Dismiss */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-white p-1 transition cursor-pointer"
                title={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? (
                  <VolumeX className="size-4" />
                ) : (
                  <Volume2 className="size-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  audioRequestId.current += 1
                  setIsPlaying(false)
                  setIsLoadingAudio(false)
                  setActiveAudio(null)
                  setAudioSourceUrl(null)
                }}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-white p-1 transition cursor-pointer"
                title="Close player"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}
      <audio
        ref={audioPlayer}
        muted={isMuted}
        onTimeUpdate={(event) => setPlaybackTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setAudioDuration(event.currentTarget.duration)}
        onEnded={() => {
          setIsPlaying(false)
          setPlaybackTime(0)
          if (audioPlayer.current) audioPlayer.current.currentTime = 0
        }}
      />
    </>
  )
}
