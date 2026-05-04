"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { BookOpen, Clock, Target, Trophy, BarChart2 } from "lucide-react"
import { toast } from "sonner"
import PageHeader from "@/components/ui/PageHeader"
import { StatsRowSkeleton } from "@/components/ui/LoadingSkeleton"

interface Attempt {
  id: string
  startedAt: string
  submittedAt: string | null
  timeSpentSeconds: number | null
  paper: { id: string; title: string; totalMarks: number; totalQuestions: number }
  result: {
    id: string
    percentage: number
    grade: string
    obtainedMarks: number
    totalMarks: number
    correctAnswers: number | null
    wrongAnswers: number | null
    skippedQuestions: number | null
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

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}m ${s}s`
}

export default function MyResults() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [attempts, setAttempts] = useState<Attempt[]>([])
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
      .catch(() => toast.error("Failed to load results"))
      .finally(() => setLoading(false))
  }, [status])

  if (status === "loading" || loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="h-8 w-48 bg-slate-200 animate-pulse rounded mb-6" />
        <StatsRowSkeleton />
      </div>
    )
  }

  const completedAttempts = attempts.filter((a) => a.result)
  const totalTimeSec = stats?.totalTimeSeconds ?? 0

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <PageHeader
        title="My Test Results"
        description="Your complete test history and performance"
        breadcrumbs={[{ label: "Student", href: "/student" }, { label: "Results" }]}
      />

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: BookOpen,  label: "Total Tests",  val: stats?.totalTests ?? 0,              color: "text-blue-600",   bg: "bg-blue-50"   },
          { icon: BarChart2, label: "Avg Score",     val: `${stats?.avgPercentage ?? 0}%`,     color: "text-green-600",  bg: "bg-green-50"  },
          { icon: Trophy,    label: "Best Score",    val: `${stats?.bestPercentage ?? 0}%`,    color: "text-amber-600",  bg: "bg-amber-50"  },
          { icon: Clock,     label: "Total Time",    val: formatTime(totalTimeSec),            color: "text-purple-600", bg: "bg-purple-50" },
        ].map(({ icon: Icon, label, val, color, bg }) => (
          <div key={label} className={`${bg} rounded-xl p-4 flex items-center gap-3`}>
            <Icon className={`w-6 h-6 ${color} shrink-0`} />
            <div>
              <p className="text-xs text-slate-500">{label}</p>
              <p className={`text-xl font-bold ${color}`}>{val}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Results list */}
      {completedAttempts.length === 0 ? (
        <div className="text-center py-16 border rounded-xl bg-white">
          <Target className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">No results yet</p>
          <p className="text-slate-400 text-sm mb-4">Take a test to see your results here</p>
          <Link
            href="/student/papers"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
          >
            Browse Papers
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {completedAttempts.map((a) => {
            const r = a.result!
            const time = a.timeSpentSeconds ?? 0
            return (
              <div key={a.id} className="bg-white border rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-800 text-base">{a.paper.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {new Date(r.gradedAt).toLocaleDateString("en-PK", {
                        day: "numeric", month: "long", year: "numeric",
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-3xl font-bold ${pctColor(r.percentage)}`}>
                      {r.percentage}%
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-sm font-bold ${gradeColor(r.grade)}`}>
                      {r.grade}
                    </span>
                  </div>
                </div>

                <div className="text-sm text-slate-600">
                  {r.obtainedMarks}/{r.totalMarks} marks
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium">
                    ✓ {r.correctAnswers ?? 0} correct
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-xs font-medium">
                    ✗ {r.wrongAnswers ?? 0} wrong
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                    — {r.skippedQuestions ?? 0} skipped
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-medium flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatTime(time)}
                  </span>
                </div>

                <Link
                  href={`/student/results/${a.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-blue-200 text-blue-600 text-sm hover:bg-blue-50 transition-colors"
                >
                  View Details →
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
