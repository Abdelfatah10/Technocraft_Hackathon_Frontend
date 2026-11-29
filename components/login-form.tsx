import * as React from "react"
import { useRouter } from "next/router"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { authApi, ApiError } from "@/lib/api"
import { loginSchema } from "@/lib/validators/auth"

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const result = loginSchema.safeParse({ email, password })
    if (!result.success) {
      toast.error("Check your sign-in details", {
        description: result.error.issues[0]?.message ?? "Enter a valid email and password.",
      })
      return
    }

    setIsLoading(true)

    try {
      const { data: user } = await authApi.login(result.data)
      toast.success("Authentication successful", {
        description: `Welcome back, ${user.name}. Redirecting to dashboard...`,
      })
      await router.push("/dashboard")
    } catch (error) {
      toast.error("Sign in failed", {
        description: error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Unable to sign in. Please try again.",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-5" dir="ltr">
      {/* Email Field */}
      <div className="space-y-1.5 text-left">
        <Label
          htmlFor="email"
          className="text-xs font-semibold text-gray-800 dark:text-neutral-200"
        >
          Email
        </Label>
        <Input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@sonelgaz.dz"
          className="h-11 w-full rounded-lg border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 px-3.5 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus-visible:ring-1 focus-visible:ring-gray-900 dark:focus-visible:ring-white transition"
        />
      </div>

      {/* Password Field */}
      <div className="space-y-1.5 text-left">
        <div className="flex items-center justify-between text-xs">
          <Label
            htmlFor="password"
            className="font-semibold text-gray-800 dark:text-neutral-200"
          >
            Password
          </Label>
        </div>

        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            required
            value={password}
            placeholder="********"
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 w-full rounded-lg border border-gray-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/50 px-3.5 pr-10 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus-visible:ring-1 focus-visible:ring-gray-900 dark:focus-visible:ring-white transition"
          />
          {/* Eye Toggle Icon on the right side */}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-gray-600 dark:hover:text-neutral-200 p-1 transition"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full h-11.5 mt-2 rounded-lg bg-[#18181b] dark:bg-white text-white dark:text-black font-semibold text-xs tracking-wide hover:bg-black dark:hover:bg-neutral-200 cursor-pointer transition-all shadow-xs flex items-center justify-center disabled:opacity-60"
      >
        {isLoading ? (
          <div className="flex items-center gap-2">
            <Loader2 className="size-3.5 animate-spin" />
            <span>Signing in...</span>
          </div>
        ) : (
          <span>Sign In</span>
        )}
      </button>
    </form>
  )
}
