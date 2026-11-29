import * as React from "react"
import { useRouter } from "next/router"
import {
  ChevronsUpDown,
  LogOut,
} from "lucide-react"
import { toast } from "sonner"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

export interface NavUserData {
  name: string
  email: string
  avatar?: string
  initials: string
  role: string
  department: string
  status?: "online" | "away" | "busy" | "offline"
}

export const defaultUser: NavUserData = {
  name: "Admin",
  email: "admin@sonelgaz.dz",
  initials: "AD",
  role: "National Administrator",
  department: "Sonelgaz Central Telemetry HQ",
  status: "online",
}

export function NavUser({ user = defaultUser }: { user?: NavUserData }) {
  const router = useRouter()
  const { isMobile } = useSidebar()

  const handleLogout = () => {
    toast.success("Signed out", {
      description: "Returning to Sonelgaz authentication portal...",
    })
    router.push("/login")
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="h-12 w-full rounded-lg px-2.5 transition-all hover:bg-gray-100 dark:hover:bg-neutral-900/90 data-[state=open]:bg-gray-100 dark:data-[state=open]:bg-neutral-900 cursor-pointer"
            >
              {/* Avatar with live status pulse indicator */}
              <div className="relative shrink-0">
                <Avatar className="size-8.5 rounded-full border border-blue-500/20 bg-linear-to-br from-blue-600 to-indigo-700 text-white shadow-2xs">
                  {user.avatar ? (
                    <AvatarImage src={user.avatar} alt={user.name} />
                  ) : null}
                  <AvatarFallback className="bg-transparent text-xs font-bold text-white tracking-wider">
                    {user.initials}
                  </AvatarFallback>
                </Avatar>
                {/* <span className="absolute -bottom-0.5 -right-0.5 flex size-2.5 items-center justify-center">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full border-1.5 border-white dark:border-black bg-emerald-500" />
                </span> */}
              </div>

              {/* Text metadata */}
              <div className="grid flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden min-w-0 ml-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-gray-900 dark:text-neutral-100">
                    {user.name}
                  </span>
                  {/* <span className="rounded-xs bg-blue-500/10 px-1 py-0.2 text-[9px] font-semibold text-blue-600 dark:text-blue-400">
                    Admin
                  </span> */}
                </div>
                {/* <div className="flex items-center gap-1 text-[11px] text-gray-400 dark:text-neutral-500">
                  <span className="truncate">{user.role}</span>
                </div> */}
              </div>

              <ChevronsUpDown className="ml-auto size-3.5 text-gray-400 dark:text-neutral-500 group-data-[collapsible=icon]:hidden shrink-0" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="w-36 rounded-md border border-gray-200/80 dark:border-neutral-800 bg-white dark:bg-[#0a0a0c] p-1 text-gray-800 dark:text-neutral-200 shadow-xl"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={8}
          >
            {/* Only Option: Logout */}
            <DropdownMenuItem
              onClick={handleLogout}
              className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 focus:bg-rose-50 dark:focus:bg-rose-950/40"
            >
              <LogOut className="size-4" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
