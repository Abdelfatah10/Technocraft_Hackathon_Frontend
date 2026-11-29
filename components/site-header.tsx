import * as React from "react"
import { useRouter } from "next/router"
import {
  Moon,
  Sun,
  Search,
  Maximize2,
  Minimize2,
  ChevronDown,
  LogOut,
} from "lucide-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar"

function useIsClient() {
  return React.useSyncExternalStore(
    () => () => { },
    () => true,
    () => false
  )
}

export function SiteHeader({ }: { title?: string }) {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useIsClient()
  const [isFullscreen, setIsFullscreen] = React.useState(false)

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
    }
  }, [])

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen()
      }
    } catch (err) {
      console.error("Fullscreen toggle failed:", err)
    }
  }

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark")
  }

  const isDark = mounted && resolvedTheme === "dark"

  return (
    <header className="flex h-(--header-height) shrink-0 items-center justify-between border-b border-gray-100 bg-white px-4 lg:px-6 dark:border-neutral-900 dark:bg-black transition-colors">
      {/* Left: Sidebar Toggle */}
      <div className="flex items-center gap-3">
        <SidebarTrigger className="cursor-pointer text-gray-600 hover:text-gray-900 dark:text-neutral-400 dark:hover:text-white" />
      </div>

      {/* Center: Search Bar */}
      {/* <div className="flex flex-1 max-w-xl mx-4 sm:mx-8">
        <div className="relative w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-gray-400 dark:text-neutral-500" />
          <input
            type="text"
            placeholder="Search audios, jobs, users..."
            className="w-full rounded-lg border border-gray-200/90 bg-gray-50/70 py-1.5 pl-9 pr-12 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-[#0a0a0c] dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-blue-500 dark:focus:bg-[#0e0e11] transition"
          />
          <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-0.5 rounded border border-gray-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-gray-400 shadow-2xs dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
            ⌘ K
          </kbd>
        </div>
      </div> */}

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* Dark Mode Moon/Sun Toggle */}
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="cursor-pointer text-gray-500 hover:text-gray-800 dark:text-neutral-400 dark:hover:text-white transition p-1"
        >
          {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>
        
        {/* Fullscreen Mode Toggle */}
        <button
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit full screen" : "Enter full screen"}
          title={isFullscreen ? "Exit full screen" : "Enter full screen"}
          className="cursor-pointer text-gray-500 hover:text-gray-800 dark:text-neutral-400 dark:hover:text-white transition p-1"
        >
          {isFullscreen ? (
            <Minimize2 className="size-4" />
          ) : (
            <Maximize2 className="size-4" />
          )}
        </button>

        

        {/* User Profile Dropdown */}
        {/* <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 bg-gray-100 dark:bg-neutral-900 border border-transparent hover:border-gray-200 dark:hover:border-neutral-800 transition cursor-pointer select-none outline-none"
            >
              <div className="relative">
                <Avatar className="size-7 rounded-full border border-blue-500/20 bg-linear-to-br from-blue-600 to-indigo-700 text-white shadow-2xs">
                  <AvatarFallback className="bg-transparent text-[11px] font-bold text-white tracking-wider">
                    AD
                  </AvatarFallback>
                </Avatar>
                <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full border-1.5 border-white dark:border-black bg-emerald-500" />
              </div>
              <span className="text-xs font-semibold text-gray-800 dark:text-neutral-200 hidden sm:inline">
                Admin
              </span>
              <ChevronDown className="size-3 text-gray-400 dark:text-neutral-500 hidden sm:inline" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={4}
            className="w-36 rounded-sm border border-gray-200/80 dark:border-neutral-800 bg-white dark:bg-[#0a0a0c] p-1 text-gray-800 dark:text-neutral-200 shadow-xl"
          >
            <DropdownMenuItem
              onClick={() => {
                toast.success("Signed out", {
                  description: "Returning to Sonelgaz authentication portal...",
                })
                router.push("/login")
              }}
              className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 focus:bg-rose-50 dark:focus:bg-rose-950/40"
            >
              <LogOut className="size-4" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu> */}
      </div>
    </header>
  )
}
