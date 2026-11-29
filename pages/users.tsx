import * as React from "react"
import Head from "next/head"
import {
  UserPlus,
  Search,
  Eye,
  Trash2,
  Loader2,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { ApiError, authApi, usersApi } from "@/lib/api"
import { registerSchema } from "@/lib/validators/auth"
import type { UserProfile } from "@/types/api"

const PAGE_SIZE = 20

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message
  }
  return "Please try again."
}

export default function UsersPage() {
  const [search, setSearch] = React.useState("")
  const [submittedSearch, setSubmittedSearch] = React.useState("")
  const [users, setUsers] = React.useState<UserProfile[]>([])
  const [currentUserId, setCurrentUserId] = React.useState<string | null>(null)
  const [page, setPage] = React.useState(1)
  const [reloadToken, setReloadToken] = React.useState(0)
  const [total, setTotal] = React.useState(0)
  const [isLoading, setIsLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const [isCreating, setIsCreating] = React.useState(false)
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [selectedUser, setSelectedUser] = React.useState<UserProfile | null>(null)
  const [isDetailOpen, setIsDetailOpen] = React.useState(false)
  const [isLoadingDetails, setIsLoadingDetails] = React.useState(false)
  const [userToDelete, setUserToDelete] = React.useState<UserProfile | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  const refreshUsers = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadToken((currentToken) => currentToken + 1)
  }

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsLoading(true)
    setLoadError(null)
    setPage(1)
    setSubmittedSearch(search.trim())
    setReloadToken((currentToken) => currentToken + 1)
  }

  React.useEffect(() => {
    let active = true
    usersApi.list({
      page,
      limit: PAGE_SIZE,
      search: submittedSearch || undefined,
    })
      .then(({ data }) => {
        if (active) {
          setUsers(data.items)
          setTotal(data.pagination.total)
          setLoadError(null)
        }
      })
      .catch((error: unknown) => {
        if (active) {
          const message = getErrorMessage(error)
          setLoadError(message)
          toast.error("Could not load users", { description: message })
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [page, reloadToken, submittedSearch])

  React.useEffect(() => {
    let active = true
    authApi.getCurrentUser()
      .then(({ data }) => {
        if (active) setCurrentUserId(data.id)
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error("Could not identify the current user", {
            description: getErrorMessage(error),
          })
        }
      })
    return () => {
      active = false
    }
  }, [])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const pageNumbers = [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((pageNumber) => pageNumber >= 1 && pageNumber <= totalPages)
    .sort((left, right) => left - right)

  const changePage = (nextPage: number) => {
    if (isLoading || nextPage < 1 || nextPage > totalPages || nextPage === page) {
      return
    }
    setIsLoading(true)
    setPage(nextPage)
  }

  const handleCreateUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = registerSchema.safeParse({ name, email, password })
    if (!result.success) {
      toast.error("Check the account details", {
        description: result.error.issues[0]?.message ?? "Enter valid user details.",
      })
      return
    }

    setIsCreating(true)
    try {
      const { data: createdUser } = await usersApi.create(result.data)
      toast.success("User created", {
        description: `${createdUser.name} can now sign in.`,
      })
      setIsCreateOpen(false)
      setName("")
      setEmail("")
      setPassword("")
      if (page !== 1) {
        setIsLoading(true)
        setPage(1)
      } else {
        refreshUsers()
      }
    } catch (error) {
      toast.error("Could not create user", { description: getErrorMessage(error) })
    } finally {
      setIsCreating(false)
    }
  }

  const handleViewUser = async (userId: string) => {
    setIsDetailOpen(true)
    setIsLoadingDetails(true)
    setSelectedUser(null)
    try {
      const { data } = await usersApi.get(userId)
      setSelectedUser(data)
    } catch (error) {
      toast.error("Could not load user details", { description: getErrorMessage(error) })
    } finally {
      setIsLoadingDetails(false)
    }
  }

  const requestDeleteUser = (user: UserProfile) => {
    if (user.id === currentUserId) {
      toast.error("You cannot delete your own account.")
      return
    }
    setUserToDelete(user)
  }

  const confirmDeleteUser = async () => {
    if (!userToDelete) return
    try {
      setIsDeleting(true)
      await usersApi.delete(userToDelete.id)
      toast.success("User deleted", {
        description: `${userToDelete.name}'s account was removed.`,
      })
      setUserToDelete(null)
      if (users.length === 1 && page > 1) {
        setIsLoading(true)
        setPage((currentPage) => currentPage - 1)
      } else {
        refreshUsers()
      }
    } catch (error) {
      toast.error("Could not delete user", { description: getErrorMessage(error) })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <Head>
        <title>User Management – SONELGAZ AI Voice Intelligence</title>
      </Head>

      <div className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto w-full">
        {/* Page Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white font-sans">
              User Management
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-neutral-400 mt-1">
              Create, view, and remove user accounts.
            </p>
          </div>

          <Button
            onClick={() => setIsCreateOpen(true)}
            size="sm"
            className="h-8 bg-blue-600 hover:bg-blue-700 text-white cursor-pointer gap-2 self-start"
          >
            <UserPlus className="size-4" />
            <span>Add User</span>
          </Button>
        </div>

        {/* Account Summary */}
        {/* <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-gray-100 dark:border-neutral-800/80 bg-white dark:bg-[#0a0a0c] p-4.5 shadow-xs">
            <div className="text-xs font-medium text-gray-500 dark:text-neutral-400">
              Total Accounts
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {total}
            </div>
            <div className="text-[11px] text-gray-400 dark:text-neutral-500 mt-2">
              Accounts returned by the backend
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 dark:border-neutral-800/80 bg-white dark:bg-[#0a0a0c] p-4.5 shadow-xs">
            <div className="text-xs font-medium text-gray-500 dark:text-neutral-400">
              Accounts on This Page
            </div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {users.length}
            </div>
            <div className="text-[11px] text-emerald-600/80 dark:text-emerald-400/80 mt-2">
              {isLoading ? "Loading accounts..." : `Page ${page} of ${totalPages}`}
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 dark:border-neutral-800/80 bg-white dark:bg-[#0a0a0c] p-4.5 shadow-xs">
            <div className="text-xs font-medium text-gray-500 dark:text-neutral-400">
              Latest Account
            </div>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
              {users[0]?.name ?? "—"}
            </div>
            <div className="text-[11px] text-blue-600/80 dark:text-blue-400/80 mt-2">
              {users[0]
                ? new Date(users[0].createdAt).toLocaleDateString()
                : "No account data"}
            </div>
          </div>
        </div> */}

        {/* Search & Filters */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-gray-400 dark:text-neutral-500" />
            <input
              type="text"
              aria-label="Search users"
              placeholder="Search users by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-sm border border-gray-200/90 dark:border-neutral-800 bg-white dark:bg-[#0a0a0c] pl-10 pr-4 py-2 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-neutral-500 focus:border-blue-500 focus:outline-none transition shadow-2xs"
            />
          </div>
          <button type="submit" className="sr-only">
            Search users
          </button>

          {/* <span className="text-xs text-gray-500 dark:text-neutral-400 sm:ml-auto">
            {total} total accounts
          </span> */}
        </form>

        {/* User Cards */}
        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-xs dark:border-neutral-800/80 dark:bg-[#0a0a0c] sm:p-5">
          {isLoading ? (
            <div className="flex min-h-40 items-center justify-center text-sm text-gray-500 dark:text-neutral-400">
              <Loader2 className="mr-2 size-4 animate-spin" />
              Loading users...
            </div>
          ) : loadError ? (
            <div className="flex min-h-40 flex-col items-center justify-center gap-2 text-center text-sm text-rose-600 dark:text-rose-400">
              <p>{loadError}</p>
              <Button variant="link" size="sm" onClick={refreshUsers}>
                Retry
              </Button>
            </div>
          ) : users.length === 0 ? (
            <div className="flex min-h-40 items-center justify-center text-sm text-gray-500 dark:text-neutral-400">
              {submittedSearch ? "No users match your search." : "No users found."}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-4">
              {users.map((user) => (
                <article
                  key={user.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`View ${user.name}`}
                  onClick={() => void handleViewUser(user.id)}
                  onKeyDown={(event) => {
                    if (
                      event.target === event.currentTarget
                      && (event.key === "Enter" || event.key === " ")
                    ) {
                      event.preventDefault()
                      void handleViewUser(user.id)
                    }
                  }}
                  className="group relative cursor-pointer overflow-hidden rounded-md border border-gray-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-neutral-800 dark:bg-[#0d0f14] dark:hover:border-blue-800"
                >
                  {/* <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-400 opacity-80 transition group-hover:opacity-100" /> */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white shadow-sm shadow-blue-600/20">
                        {user.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                            {user.name}
                          </h2>
                          {user.id === currentUserId && (
                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                              You
                            </span>
                          )}
                        </div>
                        <p className="mt-1 break-all text-xs text-gray-500 dark:text-neutral-400">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                    </div>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-neutral-800">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-neutral-500">
                        Account created
                      </p>
                      <p className="mt-1 text-xs font-medium text-gray-700 dark:text-neutral-300">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    {/* <span className="text-[11px] font-medium text-blue-600 opacity-0 transition group-hover:opacity-100 dark:text-blue-400">
                      View profile
                    </span> */}
                  </div>
                </article>
              ))}
            </div>
          )}
          {totalPages > 1 && (
            <div className="mt-4 flex flex-col gap-3 border-t border-gray-100 pt-4 dark:border-neutral-800 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-gray-500 dark:text-neutral-400">
                Page {page} of {totalPages}
              </span>
              <Pagination className="mx-0 w-auto justify-end">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      aria-disabled={page <= 1 || isLoading}
                      tabIndex={page <= 1 || isLoading ? -1 : undefined}
                      className={page <= 1 || isLoading ? "pointer-events-none opacity-50" : ""}
                      onClick={(event) => {
                        event.preventDefault()
                        changePage(page - 1)
                      }}
                    />
                  </PaginationItem>
                  {pageNumbers.map((pageNumber, index) => (
                    <React.Fragment key={pageNumber}>
                      {index > 0 && pageNumber - pageNumbers[index - 1] > 1 && (
                        <PaginationItem>
                          <PaginationEllipsis />
                        </PaginationItem>
                      )}
                      <PaginationItem>
                        <PaginationLink
                          href="#"
                          isActive={pageNumber === page}
                          aria-label={`Go to page ${pageNumber}`}
                          aria-disabled={isLoading}
                          tabIndex={isLoading ? -1 : undefined}
                          className={isLoading ? "pointer-events-none opacity-50" : ""}
                          onClick={(event) => {
                            event.preventDefault()
                            changePage(pageNumber)
                          }}
                        >
                          {pageNumber}
                        </PaginationLink>
                      </PaginationItem>
                    </React.Fragment>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      aria-disabled={page >= totalPages || isLoading}
                      tabIndex={page >= totalPages || isLoading ? -1 : undefined}
                      className={page >= totalPages || isLoading ? "pointer-events-none opacity-50" : ""}
                      onClick={(event) => {
                        event.preventDefault()
                        changePage(page + 1)
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      </div>
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create user account</DialogTitle>
            <DialogDescription>
              Create an account with a name, email, and password.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateUser} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="user-name">Name</Label>
              <Input
                id="user-name"
                autoComplete="name"
                className="rounded-sm"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-email">Email</Label>
              <Input
                id="user-email"
                type="email"
                autoComplete="email"
                className="rounded-sm"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-password">Password</Label>
              <Input
                id="user-password"
                type="password"
                autoComplete="new-password"
                className="rounded-sm"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                required
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="rounded-sm"
                onClick={() => setIsCreateOpen(false)}
                disabled={isCreating}
              >
                Cancel
              </Button>
              <Button type="submit" className="rounded-sm cursor-pointer" disabled={isCreating}>
                {isCreating && <Loader2 className="animate-spin" />}
                Create Account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {/* <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User details</DialogTitle>
            <DialogDescription>
              Account information returned by the backend.
            </DialogDescription>
          </DialogHeader>
          {isLoadingDetails ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              <Loader2 className="mr-2 inline size-4 animate-spin" />
              Loading user details...
            </div>
          ) : selectedUser ? (
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Name</dt>
                <dd className="font-medium">{selectedUser.name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="break-all">{selectedUser.email}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Created</dt>
                <dd>{new Date(selectedUser.createdAt).toLocaleString()}</dd>
              </div>
            </dl>
          ) : (
            <p className="py-4 text-sm text-muted-foreground">
              User details are unavailable.
            </p>
          )}
        </DialogContent>
      </Dialog> */}
      {/* <AlertDialog
        open={userToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setUserToDelete(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user account?</AlertDialogTitle>
            <AlertDialogDescription>
              {userToDelete
                ? `This will permanently delete ${userToDelete.name}'s account. This action cannot be undone.`
                : "This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={(event) => {
                event.preventDefault()
                void confirmDeleteUser()
              }}
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="animate-spin" />}
              Delete user
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog> */}
    </>
  )
}
