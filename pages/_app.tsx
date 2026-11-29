import type { AppProps } from "next/app";
import { useRouter } from "next/router";
import { IBM_Plex_Sans } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { WorkspaceLayout } from "@/components/workspace-layout";
import "@/styles/globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

export default function App({ Component, pageProps }: AppProps) {
  const { pathname } = useRouter();
  const pageTitles: Record<string, string> = {
    "/": "Sign In",
    "/login": "Sign In",
    "/dashboard": "Overview",
    "/upload": "Upload Audio",
    "/audios": "Audios",
    "/audio/[id]": "Audio Recording Inspection",
    "/jobs": "Jobs",
    "/jobs/[id]": "Job Details",
    "/analytics": "Analytics & Performance",
    "/users": "User Management",
    "/logs": "System Logs",
  };

  const isAuthPage = pathname === "/" || pathname === "/login";

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <div className={`${ibmPlexSans.variable} ${ibmPlexSans.className} font-sans`}>
        <TooltipProvider>
          {isAuthPage ? (
            <Component {...pageProps} />
          ) : (
            <WorkspaceLayout title={pageTitles[pathname] ?? "Dashboard"}>
              <Component {...pageProps} />
            </WorkspaceLayout>
          )}
          <Toaster position="top-center" />
        </TooltipProvider>
      </div>
    </ThemeProvider>
  );
}

