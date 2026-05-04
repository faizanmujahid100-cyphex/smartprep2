"use client"

import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import { ShieldX } from "lucide-react"

export default function UnauthorizedPage() {
  const { data: session } = useSession()
  const router = useRouter()

  const getDashboardLink = () => {
    if (session?.user?.role === "ADMIN") return "/admin"
    if (session?.user?.role === "TEACHER") return "/teacher"
    if (session?.user?.role === "STUDENT") return "/student"
    return "/"
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-16">
      <div className="flex flex-col items-center text-center space-y-6 max-w-md w-full">

        <div className="h-24 w-24 rounded-full bg-red-50 flex items-center justify-center">
          <ShieldX className="h-12 w-12 text-red-500" />
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-gray-900">Access Denied</h1>
          <p className="text-slate-600">
            You don&apos;t have permission to access this page.
          </p>
          {session?.user?.role && (
            <p className="text-sm text-slate-500">
              You are signed in as{" "}
              <span className="font-semibold text-slate-700">{session.user.role}</span>.
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {session?.user ? (
            <button
              onClick={() => router.push(getDashboardLink())}
              className="inline-flex items-center justify-center px-8 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
            >
              Go to My Dashboard
            </button>
          ) : (
            <button
              onClick={() => router.push("/login")}
              className="inline-flex items-center justify-center px-8 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
            >
              Sign In
            </button>
          )}
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="inline-flex items-center justify-center px-8 py-2.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 text-sm font-semibold transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  )
}
