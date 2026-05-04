"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  FileText,
  Trophy,
  BarChart2,
  Target,
  BookOpen,
  ChevronRight,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"
import StatsCard from "@/components/ui/StatsCard"
import { StatsRowSkeleton, CardGridSkeleton } from "@/components/ui/LoadingSkeleton"

interface TestAttempt {
  id: string
  paperId: string
  status: string
  startedAt: string
  submittedAt: string | null
  timeSpentSeconds: number | null
  paper: { id: string; title: string; totalMarks: number; totalQuestions: number }
  result: {
    percentage: number
    grade: string
    obtainedMarks: number
    totalMarks: number
    correctAnswers: number | null
    wrongAnswers: number | null
    gradedAt: string
  } | null
}

interface Stats {
  totalTests: number
  avgPercentage: number
  bestPercentage: number
  totalTimeSeconds: number
}

function gradeColor(grade: string) {
  switch (grade) {
    case "A": return "bg-green-100 text-green-700"
    case "B": return "bg-blue-100 text-blue-700"
    case "C": return "bg-amber-100 text-amber-700"
    case "D": return "bg-orange-100 text-orange-700"
    default:  return "bg-red-100 text-red-700"
  }
}

function pctColor(pct: number) {
  if (pct >= 70) return "text-green-600"
  if (pct >= 50) return "text-amber-600"
  return "text-red-600"
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return "Good morning"
  if (h < 17) return "Good afternoon"
  return "Good evening"
}

export default function StudentDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [attempts, setAttempts] = useState<TestAttempt[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login")
    if (status === "authenticated" && session?.user?.role !== "STUDENT") {
      router.replace("/unauthorized")
    }
  }, [status, session, router])

  useEffect(() => {
    if (status !== "authenticated") return
    fetch("/api/tests/history")
      .then((r) => r.json())
      .then((data) => {
        setAttempts(data.attempts ?? [])
        setStats(data.stats ?? null)
      })
      .catch(() => toast.error("Failed to load dashboard data"))
      .finally(() => setLoading(false))
  }, [status])

  if (status === "loading" || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="h-8 w-64 bg-slate-200 animate-pulse rounded mb-2" />
        <div className="h-4 w-48 bg-slate-100 animate-pulse rounded mb-8" />
        <StatsRowSkeleton />
        <div className="mt-8"><CardGridSkeleton /></div>
      </div>
    )
  }

  if (!session) return null

  const recent = attempts.filter((a) => a.result).slice(0, 3)
  const chartData = attempts.filter((a) => a.result).slice(0, 7).reverse()

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {greeting()}, {session.user.name?.split(" ")[0]}
          </h1>
          <p className="text-slate-500 mt-1">Student | Dept. of Computer Science</p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border"
            style={{ background: "#FEF3C7", borderColor: "#D97706", color: "#92400E" }}
          >
            <Trophy className="h-3.5 w-3.5" style={{ color: "#D97706" }} />
            {session.user.points ?? 0} pts
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700 w-fit">
            Student
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard icon={FileText}  title="Tests Taken"    value={stats?.totalTests ?? 0}          color="blue"   />
        <StatsCard icon={Trophy}    title="Points Balance" value={session.user.points ?? 0}         color="amber"  />
        <StatsCard icon={BarChart2} title="Avg Score"      value={`${stats?.avgPercentage ?? 0}%`}  color="green"  />
        <StatsCard icon={Target}    title="Best Score"     value={`${stats?.bestPercentage ?? 0}%`} color="purple" />
      </div>

      {/* Info box */}
      <div className="flex items-start gap-3 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
        <BookOpen className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-600" />
        <p>
          <span className="font-semibold">Practice-only platform.</span>{" "}
          Exam papers are distributed by your teacher in the exam hall and are not available here.
          Use this dashboard to review your past results and track your progress.
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          {
            href: "/student/mock-test",
            icon: BookOpen,
            label: "Start Mock Test",
            sub: "Practice with timed MCQ test",
            bg: "#16a34a",
          },
          {
            href: "/student/generate",
            icon: FileText,
            label: "Generate Practice PDF",
            sub: "Download MCQ practice paper",
            bg: "#1E3A8A",
          },
          {
            href: "/student/mock-test/history",
            icon: BarChart2,
            label: "My Performance",
            sub: "View topic analysis",
            bg: "#7c3aed",
          },
          {
            href: "/student/wallet",
            icon: Wallet,
            label: "My Wallet",
            sub: "Manage points",
            bg: "#d97706",
          },
        ].map(({ href, icon: Icon, label, sub, bg }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-4 p-5 rounded-xl text-white transition-opacity hover:opacity-90 group"
            style={{ background: bg }}
          >
            <div className="p-2.5 bg-white/20 rounded-xl">
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="font-semibold">{label}</p>
              <p className="text-sm text-white/70">{sub}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-white/50 group-hover:text-white transition-colors" />
          </Link>
        ))}
      </div>

      {/* Recent Results */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Recent Test Results</h2>
          <Link href="/student/results" className="text-sm font-medium hover:underline" style={{ color: "#1E3A8A" }}>
            View All →
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="text-center py-12 border rounded-xl bg-white">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No tests taken yet</p>
            <p className="text-slate-400 text-sm">Complete a paper in your exam hall to see results here</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recent.map((a) => (
              <div key={a.id} className="bg-white border rounded-xl p-5 space-y-3">
                <p className="font-semibold text-slate-800 truncate" title={a.paper.title}>
                  {a.paper.title}
                </p>
                <div className="flex items-end gap-2">
                  <span className={`text-4xl font-bold ${pctColor(a.result!.percentage)}`}>
                    {a.result!.percentage}
                  </span>
                  <span className={`text-lg font-bold ${pctColor(a.result!.percentage)}`}>%</span>
                  <span className={`ml-auto px-2 py-0.5 rounded-full text-xs font-bold ${gradeColor(a.result!.grade)}`}>
                    {a.result!.grade}
                  </span>
                </div>
                <p className="text-sm text-slate-500">
                  {a.result!.obtainedMarks}/{a.result!.totalMarks} marks
                </p>
                <p className="text-xs text-slate-400">
                  {new Date(a.result!.gradedAt).toLocaleDateString("en-PK", {
                    day: "numeric", month: "short", year: "numeric",
                  })}
                </p>
                <Link
                  href={`/student/results/${a.id}`}
                  className="block w-full text-center text-sm py-2 rounded-lg border border-blue-200 text-blue-600 hover:bg-blue-50 transition-colors"
                >
                  View Details
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Score Trend */}
      {chartData.length >= 2 && (
        <section>
          <h2 className="text-lg font-bold text-slate-900 mb-4">Score Trend</h2>
          <div className="bg-white border rounded-xl p-6">
            <div className="flex items-end gap-3 h-40">
              {chartData.map((a, i) => {
                const pct = a.result?.percentage ?? 0
                const barH = Math.max(8, (pct / 100) * 128)
                const barColor = pct >= 70 ? "bg-green-500" : pct >= 50 ? "bg-amber-500" : "bg-red-500"
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-xs font-medium text-slate-600">{Math.round(pct)}%</span>
                    <div className={`w-full rounded-t-md ${barColor}`} style={{ height: `${barH}px` }} />
                    <span className="text-xs text-slate-400 truncate w-full text-center" title={a.paper.title}>
                      {a.paper.title.substring(0, 10)}…
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
