import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/router"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { NavUser } from "@/components/nav-user"
import {
  Home,
  Upload,
  Headphones,
  Layers,
  BarChart3,
  ScrollText,
  Users,
} from "lucide-react"

export function SonelgazLogo({ className = "size-7" }: { className?: string }) {
  return (
    <div className={`relative flex shrink-0 items-center justify-center ${className}`}>
      <svg viewBox="0 0 32 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        {/* Blue flare on left */}
        <path
          d="M13 3L4 18H12L8 33L18 20H10.5L13 3Z"
          fill="#3B82F6"
        />
        {/* Orange / Yellow lightning bolt */}
        <path
          d="M20 3L8 19H17L12 33L28 17H17.5L20 3Z"
          fill="#F97316"
        />
        <path
          d="M18.5 5.5L9.5 19H16L13 30L24.5 17H17L18.5 5.5Z"
          fill="#FBBF24"
        />
      </svg>
    </div>
  )
}

const navItems = [
  {
    title: "Overview",
    url: "/dashboard",
    icon: Home,
  },
  {
    title: "Upload",
    url: "/upload",
    icon: Upload,
  },
  {
    title: "Audios",
    url: "/audios",
    icon: Headphones,
  },
  {
    title: "Jobs",
    url: "/jobs",
    icon: Layers,
  },
  // {
  //   title: "Classifications",
  //   url: "#",
  //   icon: Tag,
  // },
  // {
  //   title: "Audio Chunks",
  //   url: "#",
  //   icon: AudioLines,
  // },
  {
    title: "Analytics",
    url: "/analytics",
    icon: BarChart3,
  },
  {
    title: "Logs",
    url: "/logs",
    icon: ScrollText,
  },
  {
    title: "Users",
    url: "/users",
    icon: Users,
  },
  // {
  //   title: "Settings",
  //   url: "#",
  //   icon: SlidersHorizontal,
  // },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const router = useRouter()

  return (
    <Sidebar collapsible="offcanvas" className="border-r border-gray-100 dark:border-neutral-900 bg-white dark:bg-black" {...props}>
      {/* Brand Header */}
      <SidebarHeader className="border-b border-gray-100/70 dark:border-neutral-900 px-4 py-3.5">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <SonelgazLogo className="size-7" />
          <div className="flex flex-col group-data-[collapsible=icon]:hidden leading-tight">
            <span className="text-base font-bold tracking-wide text-gray-900 dark:text-white uppercase font-sans">
              SONELGAZ
            </span>
            <span className="text-[11px] font-normal text-gray-500 dark:text-neutral-400">
              AI Voice Intelligence
            </span>
          </div>
        </Link>
      </SidebarHeader>

      {/* Nav Items */}
      <SidebarContent className="px-2 py-3">
        <SidebarMenu className="gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive =
              item.url === "/dashboard"
                ? router.pathname === "/dashboard"
                : item.url !== "#" && router.pathname.startsWith(item.url)

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  asChild
                  isActive={isActive}
                  className={`h-9.5 px-3 rounded-sm text-sm font-medium transition-all ${
                    isActive
                      ? "bg-blue-50 text-blue-600 dark:bg-blue-950/80 dark:text-blue-400 font-semibold"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
                  }`}
                >
                  <Link href={item.url} className="flex items-center gap-3">
                    <Icon className={`size-4.5 shrink-0 ${isActive ? "text-blue-600 dark:text-blue-400" : "text-gray-400 dark:text-neutral-500"}`} />
                    <span className="group-data-[collapsible=icon]:hidden">
                      {item.title}
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarContent>

      {/* User Profile Card Footer */}
      <SidebarFooter className="border-t border-gray-100/80 dark:border-neutral-900 p-2">
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
