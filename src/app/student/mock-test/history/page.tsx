"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  History,
  Trophy,
  TrendingUp,
  AlertTriangle,
  BookOpen,
  Loader2,
  BarChart2,
  CheckCircle2,
  XCircle,
  MinusCircle,
} from "lucide-react"
import { toast } from "sonner"

interface TopicPerf {
  topicName: string
  percentage: number
  totalCorrect: number
  totalQuestions: number
  testCount: number
  category: "strong" | "average" | "weak"
}

interface AttemptResult {
  percentage: number
  grade: string
  obtainedMarks: number
  totalMarks: number
  correctAnswers: number | null
  wrongAnswers: number | null
  skippedQuestions: number | null
  topicWiseAccuracy: Record<string, { percentage: number; correct: number; total: number }> | null
}

interface AttemptRow {
  attemptId: string
  startedAt: string
  submittedAt: string | null
  timeSpentSeconds: number | null
  result: AttemptResult | null
}

interface HistoryData {
  attempts: AttemptRow[]
  stats: { totalTests: number; avgPercentage: number; bestPercentage: number; uniqueTopics: number }
  topicPerformance: TopicPerf[]
  summary: { strong: TopicPerf[]; average: TopicPerf[]; weak: TopicPerf[] }
}

function gradeColor(grade: string) {
  if (grade === "A") return "text-green-600"
  if (grade === "B") return "text-blue-600"
  if (grade === "C") return "text-amber-600"
  if (grade === "D") return "text-orange-600"
  return "text-red-600"
}

function gradeBg(grade: string) {
  if (grade === "A") return "bg-green-100 text-green-700"
  if (grade === "B") return "bg-blue-100 text-blue-700"
  if (grade === "C") return "bg-amber-100 text-amber-700"
  if (grade === "D") return "bg-orange-100 text-orange-700"
  return "bg-red-100 text-red-700"
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

export default function MockTestHistoryPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [data, setData] = useState<HistoryData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login")
    if (status === "authenticated" && session?.user?.role !== "STUDENT") {
      router.replace("/unauthorized")
    }
  }, [status, session, router])

  useEffect(() => {
    if (status !== "authenticated") return
    fetch("/api/student/mock-test/history")
      .then(r => r.json())
      .then(d => setData(d))
      .catch(() => toast.error("Failed to load history"))
      .finally(() => setLoading(false))
  }, [status])

  if (status === "loading" || loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-3" />
        <p className="text-slate-500">Loading your test history...</p>
      </div>
    )
  }

  if (!data) return null

  const { attempts, stats, summary } = data

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-purple-100 rounded-xl">
          <History className="h-6 w-6 text-purple-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Mock Test History</h1>
          <p className="text-slate-500 text-sm mt-0.5">Track your performance and identify areas for improvement</p>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Tests", value: stats.totalTests, icon: BookOpen, color: "blue" },
          { label: "Average Score", value: `${stats.avgPercentage}%`, icon: BarChart2, color: "green" },
          { label: "Best Score", value: `${stats.bestPercentage}%`, icon: Trophy, color: "amber" },
          { label: "Topics Covered", value: stats.uniqueTopics, icon: TrendingUp, color: "purple" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className={`h-9 w-9 rounded-lg bg-${color}-100 flex items-center justify-center mb-3`}>
              <Icon className={`h-5 w-5 text-${color}-600`} />
            </div>
            <p className="text-2xl font-bold text-slate-900">{value}</p>
            <p className="text-sm text-slate-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Topic Mastery */}
      {data.topicPerformance.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4">Topic Mastery Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Strong */}
            <div className="bg-green-50 border border-green-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Trophy className="h-5 w-5 text-green-600" />
                <h3 className="font-bold text-green-800">Strong Topics</h3>
              </div>
              <p className="text-xs text-green-700 mb-3">You are well prepared in these areas</p>
              {summary.strong.length === 0 ? (
                <p className="text-xs text-green-600 italic">Take more tests to identify strengths</p>
              ) : (
                <div className="space-y-2">
                  {summary.strong.map(t => (
                    <div key={t.topicName} className="flex items-center justify-between">
                      <span className="text-sm text-green-800 truncate flex-1 mr-2">{t.topicName}</span>
                      <span className="text-xs font-bold px-2 py-0.5 bg-green-200 text-green-800 rounded-full flex-shrink-0">
                        {t.percentage}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Average */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="h-5 w-5 text-amber-600" />
                <h3 className="font-bold text-amber-800">Average Topics</h3>
              </div>
              <p className="text-xs text-amber-700 mb-3">A bit more practice will make these strong</p>
              {summary.average.length === 0 ? (
                <p className="text-xs text-amber-600 italic">No average topics yet</p>
              ) : (
                <div className="space-y-2">
                  {summary.average.map(t => (
                    <div key={t.topicName} className="flex items-center justify-between gap-2">
                      <span className="text-sm text-amber-800 truncate flex-1">{t.topicName}</span>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="text-xs font-bold px-2 py-0.5 bg-amber-200 text-amber-800 rounded-full">
                          {t.percentage}%
                        </span>
                        <Link
                          href="/student/mock-test"
                          className="text-xs px-2 py-0.5 bg-amber-600 text-white rounded-full hover:bg-amber-700 transition-colors"
                        >
                          Practice
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Weak */}
            <div className="bg-red-50 border border-red-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <h3 className="font-bold text-red-800">Weak Topics</h3>
              </div>
              <p className="text-xs text-red-700 mb-3">These topics need your attention</p>
              {summary.weak.length === 0 ? (
                <p className="text-xs text-red-600 italic">No weak topics — great job!</p>
              ) : (
                <div className="space-y-2">
                  {summary.weak.map(t => (
                    <div key={t.topicName} className="flex items-center justify-between gap-2">
                      <span className="text-sm text-red-800 truncate flex-1">{t.topicName}</span>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="text-xs font-bold px-2 py-0.5 bg-red-200 text-red-800 rounded-full">
                          {t.percentage}%
                        </span>
                        <Link
                          href="/student/mock-test"
                          className="text-xs px-2 py-0.5 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors"
                        >
                          Practice
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Test History List */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 mb-4">Test History</h2>

        {attempts.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-slate-200 rounded-2xl bg-white">
            <BookOpen className="h-14 w-14 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600 font-semibold text-lg">No mock tests taken yet</p>
            <p className="text-slate-400 text-sm mt-1">
              Start your first practice test to track your progress
            </p>
            <Link
              href="/student/mock-test"
              className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-sm transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              Start Mock Test
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {attempts.map(attempt => {
              const r = attempt.result
              const topicNames = r?.topicWiseAccuracy
                ? Object.keys(r.topicWiseAccuracy).slice(0, 3).join(", ") +
                  (Object.keys(r.topicWiseAccuracy).length > 3
                    ? ` +${Object.keys(r.topicWiseAccuracy).length - 3} more`
                    : "")
                : ""

              return (
                <div
                  key={attempt.attemptId}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  {/* Date */}
                  <div className="flex-shrink-0 text-center sm:text-left min-w-[90px]">
                    <p className="text-sm font-semibold text-slate-800">
                      {attempt.submittedAt ? formatDate(attempt.submittedAt) : formatDate(attempt.startedAt)}
                    </p>
                    <p className="text-xs text-slate-400">
                      {attempt.submittedAt ? formatTime(attempt.submittedAt) : ""}
                    </p>
                  </div>

                  {/* Score */}
                  {r ? (
                    <>
                      <div className="flex items-center gap-4 flex-1">
                        <span className={`text-3xl font-black ${gradeColor(r.grade ?? "F")}`}>
                          {Math.round(r.percentage)}%
                        </span>
                        <div>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${gradeBg(r.grade ?? "F")}`}>
                            Grade {r.grade}
                          </span>
                          <p className="text-xs text-slate-500 mt-1">
                            {r.obtainedMarks}/{r.totalMarks} marks
                          </p>
                        </div>
                        <div className="hidden sm:flex items-center gap-2">
                          <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                            <CheckCircle2 className="h-3 w-3" />
                            {r.correctAnswers ?? 0}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-red-600 font-medium">
                            <XCircle className="h-3 w-3" />
                            {r.wrongAnswers ?? 0}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-slate-400 font-medium">
                            <MinusCircle className="h-3 w-3" />
                            {r.skippedQuestions ?? 0}
                          </span>
                        </div>
                        {topicNames && (
                          <p className="hidden lg:block text-xs text-slate-400 flex-1 truncate">
                            {topicNames}
                          </p>
                        )}
                      </div>

                      <Link
                        href={`/student/mock-test/${attempt.attemptId}/result`}
                        className="flex-shrink-0 text-sm px-4 py-2 border border-blue-200 text-blue-600 rounded-xl hover:bg-blue-50 transition-colors font-medium text-center"
                      >
                        View Details
                      </Link>
                    </>
                  ) : (
                    <p className="text-sm text-slate-400 flex-1">No result available</p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Bottom CTA */}
      <div className="flex justify-center pt-2">
        <Link
          href="/student/mock-test"
          className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold transition-colors"
        >
          <BookOpen className="h-4 w-4" />
          Start New Mock Test
        </Link>
      </div>
    </div>
  )
}
