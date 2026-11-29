import type { CSSProperties, ReactNode } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

type WorkspaceLayoutProps = {
  children: ReactNode
  title: string
}

export function WorkspaceLayout({ children, title }: WorkspaceLayoutProps) {
  const sidebarStyle = {
    "--sidebar-width": "14rem",
    "--header-height": "3.5rem",
  } as CSSProperties

  return (
    <SidebarProvider style={sidebarStyle}>
      <AppSidebar />
      <SidebarInset className="bg-[#f8fafc] dark:bg-black flex flex-col min-h-screen text-foreground transition-colors">
        <SiteHeader title={title} />
        <main className="flex-1">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
