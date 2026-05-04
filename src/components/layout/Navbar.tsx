"use client"

import { useSession, signOut } from "next-auth/react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import {
  Bell,
  Menu,
  X,
  LogOut,
  User,
  Settings,
  Check,
  ChevronRight,
  BookOpen,
  CreditCard,
  Trophy,
  Zap,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { toast } from "sonner"

type Notification = {
  id: string
  type: string
  title: string
  message: string
  isRead: boolean
  createdAt: string
}

function getNotificationIcon(type: string) {
  switch (type) {
    case "QUESTION":
      return BookOpen
    case "PAYMENT":
      return CreditCard
    case "TEST":
      return Check
    case "ACHIEVEMENT":
      return Trophy
    default:
      return Bell
  }
}

function formatTime(date: string) {
  const now = new Date()
  const diffMs = now.getTime() - new Date(date).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  if (hrs < 48) return "yesterday"
  return `${Math.floor(hrs / 24)}d ago`
}

function getRoleBadgeColor(role: string) {
  if (role === "ADMIN") return "bg-red-500 text-white"
  if (role === "TEACHER") return "bg-blue-500 text-white"
  if (role === "STUDENT") return "bg-green-500 text-white"
  return "bg-gray-500 text-white"
}

function getNavLinks(role: string) {
  if (role === "ADMIN")
    return [
      { href: "/admin", label: "Dashboard" },
      { href: "/admin/subjects", label: "Subjects" },
      { href: "/admin/users", label: "Users" },
    ]
  if (role === "TEACHER")
    return [
      { href: "/teacher", label: "Dashboard" },
      { href: "/teacher/questions/new", label: "Add Question" },
      { href: "/teacher/papers/new", label: "Generate Paper" },
    ]
  if (role === "STUDENT")
    return [
      { href: "/student", label: "Dashboard" },
      { href: "/student/mock-test", label: "Mock Test" },
      { href: "/student/mock-test/history", label: "My Performance" },
    ]
  return []
}

function getDashboardHref(role: string) {
  if (role === "ADMIN") return "/admin"
  if (role === "TEACHER") return "/teacher"
  if (role === "STUDENT") return "/student"
  return "/"
}

/* ── Notification Panel (shared between mobile & desktop) ── */
function NotificationList({
  notifications,
  unreadCount,
  onMarkAllRead,
  onMarkRead,
}: {
  notifications: Notification[]
  unreadCount: number
  onMarkAllRead: () => void
  onMarkRead: (id: string) => void
}) {
  return (
    <>
      <div className="flex items-center justify-between py-3 px-3 border-b">
        <span className="font-semibold text-sm">Notifications</span>
        {unreadCount > 0 && (
          <button
            onClick={onMarkAllRead}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
          >
            <Check className="h-3 w-3" />
            Mark all read
          </button>
        )}
      </div>
      <div className="max-h-96 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Bell className="h-8 w-8 text-slate-300 mb-2" />
            <p className="text-sm text-slate-500">No notifications yet</p>
          </div>
        ) : (
          notifications.map((n) => {
            const Icon = getNotificationIcon(n.type)
            return (
              <DropdownMenuItem
                key={n.id}
                className={`flex items-start gap-3 p-3 cursor-pointer border-l-2 rounded-none ${
                  !n.isRead ? "border-l-blue-500 bg-blue-50" : "border-l-transparent"
                }`}
                onClick={() => !n.isRead && onMarkRead(n.id)}
              >
                <div
                  className={`mt-0.5 h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                    !n.isRead ? "bg-blue-100" : "bg-slate-100"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${!n.isRead ? "text-blue-600" : "text-slate-500"}`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-slate-900 leading-tight">{n.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">{n.message}</p>
                  <p className="text-xs text-slate-400 mt-1">{formatTime(n.createdAt)}</p>
                </div>
                {!n.isRead && (
                  <div className="h-2 w-2 bg-blue-600 rounded-full mt-1.5 flex-shrink-0" />
                )}
              </DropdownMenuItem>
            )
          })
        )}
      </div>
    </>
  )
}

/* ── Main Navbar ── */
export default function Navbar() {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifications, setNotifications] = useState<Notification[]>([])

  /* fetch unread count on mount */
  useEffect(() => {
    if (!session) return
    fetch("/api/notifications?unreadOnly=true")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.unreadCount === "number") setUnreadCount(d.unreadCount)
      })
      .catch(() => {})
  }, [session])

  const fetchNotifications = async () => {
    if (!session) return
    try {
      const d = await fetch("/api/notifications?limit=10").then((r) => r.json())
      if (d.notifications) setNotifications(d.notifications)
    } catch {}
  }

  const handleNotifOpenChange = (open: boolean) => {
    setNotifOpen(open)
    if (open) fetchNotifications()
  }

  const markAllAsRead = async () => {
    try {
      const r = await fetch("/api/notifications/read-all", { method: "POST" })
      if (r.ok) {
        setUnreadCount(0)
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
        toast.success("All notifications marked as read")
      }
    } catch {
      toast.error("Failed to mark notifications as read")
    }
  }

  const markAsRead = async (id: string) => {
    try {
      const r = await fetch(`/api/notifications/${id}/read`, { method: "POST" })
      if (r.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        )
        setUnreadCount((c) => Math.max(0, c - 1))
      }
    } catch {}
  }

  const handleSignOut = async () => {
    try {
      await signOut({ redirect: false })
    } catch (error) {
      console.error("SignOut error:", error)
    } finally {
      window.location.replace("/login")
    }
  }

  const navLinks = session ? getNavLinks(session.user.role) : []
  const userInitial = session?.user?.name?.charAt(0).toUpperCase() ?? "U"

  /* shared bell trigger classes */
  const bellTriggerCls =
    "relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"

  return (
    <nav className="sticky top-0 z-50 border-b bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* ── Logo ── */}
          <Link href="/" className="flex items-center gap-2 flex-shrink-0">
            <div
              className="h-8 w-8 rounded-lg flex items-center justify-center font-black text-white text-sm"
              style={{ background: "#1E3A8A" }}
            >
              S
            </div>
            <div>
              <span className="text-lg font-bold text-[#1E3A8A]">SmartPrep</span>
              <div className="text-[10px] text-slate-400 leading-none hidden sm:block">Examination System</div>
            </div>
          </Link>

          {/* ── Desktop Centre Nav ── */}
          {session && (
            <div className="hidden md:flex items-center gap-6">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm font-medium transition-colors ${
                    pathname === link.href
                      ? "text-blue-600 border-b-2 border-blue-600 pb-0.5"
                      : "text-slate-600 hover:text-blue-600"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          )}

          {/* ── Desktop Right Actions ── */}
          <div className="hidden md:flex items-center gap-2">
            {status === "loading" ? (
              <div className="h-8 w-24 bg-slate-100 rounded animate-pulse" />
            ) : session ? (
              <>
                {/* Points pill */}
                <div className="flex items-center gap-1 px-3 py-1 bg-amber-50 border border-amber-200 rounded-full">
                  <Zap className="h-3.5 w-3.5 text-amber-500" />
                  <span className="text-xs font-semibold text-amber-700">
                    {(session.user as { points?: number }).points ?? 0} pts
                  </span>
                </div>

                {/* Notifications */}
                <DropdownMenu open={notifOpen} onOpenChange={handleNotifOpenChange}>
                  <DropdownMenuTrigger className={bellTriggerCls}>
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-80 p-0">
                    <NotificationList
                      notifications={notifications}
                      unreadCount={unreadCount}
                      onMarkAllRead={markAllAsRead}
                      onMarkRead={markAsRead}
                    />
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* User menu */}
                <DropdownMenu open={userMenuOpen} onOpenChange={setUserMenuOpen}>
                  <DropdownMenuTrigger className="inline-flex items-center gap-2 h-10 px-2 rounded-lg hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-sm font-semibold">
                        {userInitial}
                      </AvatarFallback>
                    </Avatar>
                    <div className="hidden xl:block text-left">
                      <div className="text-sm font-medium leading-tight text-gray-900">
                        {session.user.name}
                      </div>
                      <div className="text-xs text-slate-500">{session.user.role}</div>
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="px-2 py-2 border-b">
                      <div className="flex flex-col gap-1">
                        <p className="text-sm font-semibold">{session.user.name}</p>
                        <p className="text-xs text-slate-500">{session.user.email}</p>
                        <span
                          className={`inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-medium ${getRoleBadgeColor(
                            session.user.role
                          )}`}
                        >
                          {session.user.role}
                        </span>
                      </div>
                    </div>
                    <DropdownMenuItem
                      className="cursor-pointer gap-2"
                      onClick={() => router.push("/profile")}
                    >
                      <User className="h-4 w-4" />
                      Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="cursor-pointer gap-2"
                      onClick={() => router.push("/settings")}
                    >
                      <Settings className="h-4 w-4" />
                      Settings
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="cursor-pointer gap-2 text-red-600 focus:text-red-600 focus:bg-red-50"
                      onClick={handleSignOut}
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-medium text-slate-600 hover:text-blue-600 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* ── Mobile: Bell + Hamburger ── */}
          <div className="md:hidden flex items-center gap-1">
            {session && (
              <DropdownMenu open={notifOpen} onOpenChange={handleNotifOpenChange}>
                <DropdownMenuTrigger className={bellTriggerCls}>
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 p-0">
                  <NotificationList
                    notifications={notifications}
                    unreadCount={unreadCount}
                    onMarkAllRead={markAllAsRead}
                    onMarkRead={markAsRead}
                  />
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <button
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile Slide-Down Panel ── */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out border-t bg-white ${
          mobileOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="px-4 py-4 space-y-3">
          {session ? (
            <>
              {/* User info */}
              <div className="flex items-center gap-3 pb-3 border-b">
                <Avatar className="h-11 w-11">
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-semibold">
                    {userInitial}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 truncate">{session.user.name}</div>
                  <div className="text-xs text-gray-500 truncate">{session.user.email}</div>
                  <span
                    className={`inline-flex mt-0.5 items-center rounded-full px-2 py-0.5 text-xs font-medium ${getRoleBadgeColor(
                      session.user.role
                    )}`}
                  >
                    {session.user.role}
                  </span>
                </div>
              </div>

              {/* Points */}
              <div className="flex items-center justify-between px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg">
                <span className="text-sm font-medium text-amber-800">Your Points</span>
                <div className="flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 text-amber-500" />
                  <span className="text-sm font-bold text-amber-700">
                    {(session.user as { points?: number }).points ?? 0} pts
                  </span>
                </div>
              </div>

              {/* Nav links */}
              <div className="space-y-0.5">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      pathname === link.href
                        ? "bg-blue-50 text-blue-600"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {link.label}
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </Link>
                ))}
              </div>

              {/* Extra links + sign out */}
              <div className="pt-1 border-t space-y-0.5">
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Profile
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </Link>
                <Link
                  href="/settings"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Settings
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false)
                    handleSignOut()
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-red-600 font-medium hover:bg-red-50 transition-colors rounded-lg"
                >
                  <LogOut className="h-5 w-5" />
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-2 py-2">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-center rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Login
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
