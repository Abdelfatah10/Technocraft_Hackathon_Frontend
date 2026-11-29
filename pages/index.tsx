import * as React from "react"
import Head from "next/head"
import { LoginForm } from "@/components/login-form"
import { useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"

function useIsClient() {
  return React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
}

export default function LoginPage() {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useIsClient()
  const isDark = mounted && resolvedTheme === "dark"

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark")
  }

  return (
    <>
      <Head>
        <title>Sign In - SONELGAZ AI Voice Intelligence</title>
        <meta
          name="description"
          content="Sign in to Sonelgaz AI Voice Intelligence Platform"
        />
      </Head>

      <div className="min-h-screen w-full flex items-center justify-center bg-[#f0f2f5] dark:bg-black p-4 sm:p-6 lg:p-10 transition-colors">
        {/* Floating Theme Toggle in Upper Right */}
        <div className="fixed top-4 right-4 z-20">
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex size-9 items-center justify-center rounded-full border border-gray-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-xs text-gray-700 dark:text-neutral-300 hover:text-black dark:hover:text-white transition cursor-pointer shadow-xs"
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </div>

        {/* Main Split Card (English Left-to-Right matching reference screenshot) */}
        <div className="w-full max-w-[880px] bg-white dark:bg-[#08080a] rounded-md md:rounded-3xl border border-gray-200/90 dark:border-neutral-800/90 shadow-xl overflow-hidden flex flex-col md:flex-row min-h-[460px]">

          {/* Right Panel: Login Form (Left to Right) */}
          <div className="w-full md:w-[54%] bg-white dark:bg-[#08080a] flex flex-col justify-center px-8 py-10 sm:px-12 sm:py-14 md:px-16 md:py-16">
            <div className="w-full max-w-[340px] mx-auto flex flex-col">
              {/* Header */}
              <div className="text-left mb-6">
                <h1 className="text-2xl sm:text-[26px] font-bold text-gray-900 dark:text-white tracking-tight">
                  Welcome back
                </h1>
                <p className="text-xs text-gray-400 dark:text-neutral-500 mt-1.5 leading-relaxed">
                  Sign in to access your platform dashboard
                </p>
              </div>

              {/* Form */}
              <LoginForm />
            </div>
          </div>
          {/* Left Panel: Company Emblem & Typography */}
          <div className="w-full md:w-[46%] bg-[#f7f8fa] dark:bg-[#0e0e11] flex items-center justify-center p-8 sm:p-12 border-b md:border-b-0 md:border-r border-gray-100 dark:border-neutral-800/80 select-none">
            <div className="flex items-center justify-center">
              {/* Brand Typography */}
              <div className="flex flex-col text-left leading-tight tracking-tight">
                <span className="font-bold text-2xl sm:text-3xl text-gray-900 dark:text-white">
                  SONELGAZ
                </span>
                <span className="font-bold text-2xl sm:text-3xl text-blue-600 dark:text-blue-500 mt-1">
                  AI VOICE
                </span>
                <span className="font-bold text-2xl sm:text-3xl text-orange-500 mt-1">
                  INTELLIGENCE
                </span>
              </div>

              {/* Vertical Divider Line */}
              <div className="w-[1.5px] h-28 bg-gray-200 dark:bg-neutral-800 mx-5 sm:mx-6 rounded-full" />

              {/* Emblem / Logo */}
              <div className="flex flex-col items-center justify-center">
                <div className="relative size-24 sm:size-28 flex items-center justify-center">
                  <svg
                    viewBox="0 0 32 36"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-full drop-shadow-xs"
                  >
                    <path
                      d="M13 3L4 18H12L8 33L18 20H10.5L13 3Z"
                      fill="#3B82F6"
                    />
                    <path
                      d="M19 3L10 18H18L14 33L28 17H17.5L20 3H19Z"
                      fill="#F97316"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
