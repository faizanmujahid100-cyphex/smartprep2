"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter, useParams } from "next/navigation"
import Link from "next/link"
import {
  Loader2,
  Sparkles,
  CheckCircle,
  XCircle,
  MinusCircle,
  RotateCcw,
  Bot,
} from "lucide-react"
import { toast } from "sonner"
import PageHeader from "@/components/ui/PageHeader"

interface ResultData {
  result: {
    id: string
    obtainedMarks: number
    totalMarks: number
    percentage: number
    grade: string
    correctAnswers: number | null
    wrongAnswers: number | null
    skippedQuestions: number | null
    accuracy: number | null
    topicWiseAccuracy: Record<string, { correct: number; total: number; percentage: number }> | null
    timeAnalysis: { totalSeconds?: number; timeSpentSeconds?: number } | null
    gradedAt: string
  }
  attempt: { id: string; startedAt: string; submittedAt: string | null; status: string }
  paper: { id: string; title: string; totalQuestions: number; totalMarks: number }
}

interface ReviewData {
  attempt: {
    paper: {
      items: Array<{
        id: string
        sequenceNumber: number
        question: {
          id: string
          text: string
          type: string
          options: Array<{ id: string; optionText: string; isCorrect: boolean; sequence: number }>
        }
      }>
    }
    responses: Array<{ questionId: string; selectedOptionId: string | null; isCorrect: boolean | null }>
  }
}

function gradeColor(grade: string) {
  switch (grade) {
    case "A": return "text-green-600"
    case "B": return "text-blue-600"
    case "C": return "text-amber-600"
    case "D": return "text-orange-600"
    default:  return "text-red-600"
  }
}

function gradeBg(grade: string) {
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

function barColor(pct: number) {
  if (pct >= 70) return "bg-green-500"
  if (pct >= 50) return "bg-amber-500"
  return "bg-red-500"
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}m ${s}s`
}

function RoadmapText({ text }: { text: string }) {
  const lines = text.split("\n")
  return (
    <div className="space-y-2 text-sm text-slate-700">
      {lines.map((line, i) => {
        if (line.startsWith("## "))
          return <h3 key={i} className="text-base font-bold text-slate-900 mt-4 first:mt-0">{line.replace("## ", "")}</h3>
        if (line.startsWith("# "))
          return <h2 key={i} className="text-lg font-bold text-slate-900 mt-4 first:mt-0">{line.replace("# ", "")}</h2>
        if (line.startsWith("- ") || line.startsWith("* "))
          return <p key={i} className="pl-3 border-l-2 border-slate-200">{line.slice(2)}</p>
        if (line.trim() === "") return <div key={i} className="h-1" />
        return <p key={i}>{line}</p>
      })}
    </div>
  )
}

export default function ResultDetailPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId

  const [resultData, setResultData] = useState<ResultData | null>(null)
  const [reviewData, setReviewData] = useState<ReviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [reviewFilter, setReviewFilter] = useState<"all" | "wrong">("all")
  const [roadmap, setRoadmap] = useState<string | null>(null)
  const [roadmapLoading, setRoadmapLoading] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login")
    if (status === "authenticated" && session?.user?.role !== "STUDENT") {
      router.replace("/unauthorized")
    }
  }, [status, session, router])

  useEffect(() => {
    if (status !== "authenticated") return
    Promise.all([
      fetch(`/api/tests/${attemptId}/result`).then((r) => r.json()),
      fetch(`/api/tests/${attemptId}/review`).then((r) => r.json()),
    ])
      .then(([rData, rvData]) => {
        if (rData.error) { toast.error(rData.error); router.replace("/student/results"); return }
        setResultData(rData)
        if (!rvData.error) setReviewData(rvData)
      })
      .catch(() => toast.error("Failed to load result"))
      .finally(() => setLoading(false))
  }, [status, attemptId, router])

  async function generateRoadmap() {
    setRoadmapLoading(true)
    try {
      const res = await fetch(`/api/tests/${attemptId}/roadmap`, { method: "POST" })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error ?? "Failed to generate roadmap"); return }
      setRoadmap(data.roadmap)
    } catch {
      toast.error("Network error. Try again.")
    } finally {
      setRoadmapLoading(false)
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="h-8 w-48 bg-slate-200 animate-pulse rounded mb-6" />
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {[1, 2, 3].map((i) => <div key={i} className="h-40 bg-slate-100 animate-pulse rounded-xl" />)}
          </div>
          <div className="h-80 bg-slate-100 animate-pulse rounded-xl" />
        </div>
      </div>
    )
  }

  if (!resultData) return null

  const { result, attempt, paper } = resultData
  const topicStats = result.topicWiseAccuracy ?? {}
  const timeSec = result.timeAnalysis?.totalSeconds ?? result.timeAnalysis?.timeSpentSeconds ?? 0

  const responseMap = new Map(
    (reviewData?.attempt.responses ?? []).map((r) => [r.questionId, r])
  )

  const reviewItems = reviewData?.attempt.paper.items ?? []
  const filteredItems = reviewFilter === "wrong"
    ? reviewItems.filter((item) => {
        const resp = responseMap.get(item.question.id)
        return resp && !resp.isCorrect
      })
    : reviewItems

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <PageHeader
        title="Test Result"
        description={paper.title}
        breadcrumbs={[
          { label: "Student", href: "/student" },
          { label: "Results", href: "/student/results" },
          { label: "Detail" },
        ]}
      />

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Score hero */}
          <div className="bg-white border rounded-xl p-8 text-center">
            <p className={`text-7xl font-bold ${pctColor(result.percentage)}`}>
              {result.percentage}%
            </p>
            <span className={`inline-block mt-2 px-3 py-1 rounded-full font-bold text-base ${gradeBg(result.grade)}`}>
              Grade {result.grade}
            </span>
            <p className="text-slate-500 mt-2 text-lg">
              {result.obtainedMarks} / {result.totalMarks} marks
            </p>
            <div className="flex flex-wrap justify-center gap-3 mt-4">
              <span className="px-3 py-1.5 rounded-full bg-green-100 text-green-700 text-sm font-medium">
                ✓ {result.correctAnswers ?? 0} correct
              </span>
              <span className="px-3 py-1.5 rounded-full bg-red-100 text-red-700 text-sm font-medium">
                ✗ {result.wrongAnswers ?? 0} wrong
              </span>
              <span className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-sm font-medium">
                — {result.skippedQuestions ?? 0} skipped
              </span>
              <span className="px-3 py-1.5 rounded-full bg-purple-100 text-purple-700 text-sm font-medium">
                ⏱ {formatTime(timeSec)}
              </span>
            </div>
          </div>

          {/* Topic-wise performance */}
          <div className="bg-white border rounded-xl p-6 space-y-4">
            <h2 className="font-bold text-slate-900">Topic-wise Performance</h2>
            {Object.keys(topicStats).length === 0 ? (
              <p className="text-slate-400 text-sm">No topic data available</p>
            ) : (
              Object.entries(topicStats).map(([topic, stats]) => (
                <div key={topic} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-slate-700">{topic}</span>
                    <span className={`font-semibold ${pctColor(stats.percentage)}`}>
                      {stats.correct}/{stats.total} ({Math.round(stats.percentage)}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColor(stats.percentage)}`}
                      style={{ width: `${Math.min(100, stats.percentage)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Question review */}
          {reviewItems.length > 0 && (
            <div className="bg-white border rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900">Question Review</h2>
                <div className="flex rounded-lg border overflow-hidden text-sm">
                  <button
                    onClick={() => setReviewFilter("all")}
                    className={`px-3 py-1.5 ${reviewFilter === "all" ? "bg-blue-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
                  >
                    Show All
                  </button>
                  <button
                    onClick={() => setReviewFilter("wrong")}
                    className={`px-3 py-1.5 ${reviewFilter === "wrong" ? "bg-red-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
                  >
                    Wrong Only
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {filteredItems.map((item) => {
                  const resp = responseMap.get(item.question.id)
                  const isCorrect = resp?.isCorrect
                  const selectedOptId = resp?.selectedOptionId
                  const skipped = !resp || !selectedOptId
                  const correctOpt = item.question.options.find((o) => o.isCorrect)
                  const selectedOpt = item.question.options.find((o) => o.id === selectedOptId)

                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border-l-4 ${
                        isCorrect
                          ? "border-l-green-500 bg-green-50"
                          : skipped
                          ? "border-l-slate-300 bg-slate-50"
                          : "border-l-red-500 bg-red-50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="shrink-0 mt-0.5">
                          {isCorrect ? (
                            <CheckCircle className="w-5 h-5 text-green-600" />
                          ) : skipped ? (
                            <MinusCircle className="w-5 h-5 text-slate-400" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-500" />
                          )}
                        </div>
                        <div className="flex-1 space-y-2">
                          <p className="text-sm font-medium text-slate-800">{item.question.text}</p>
                          {isCorrect && (
                            <span className="text-xs text-green-700 font-medium">Correct</span>
                          )}
                          {skipped && (
                            <span className="text-xs text-slate-500 font-medium">Skipped</span>
                          )}
                          {!isCorrect && !skipped && (
                            <div className="text-xs space-y-1">
                              <p className="text-red-600">
                                Your answer: {selectedOpt?.optionText ?? "—"}
                              </p>
                              <p className="text-green-700 font-medium">
                                Correct answer: {correctOpt?.optionText ?? "—"}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
                {filteredItems.length === 0 && (
                  <p className="text-center text-slate-400 text-sm py-4">No wrong answers — great job! 🎉</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right column — Study Roadmap */}
        <div className="lg:col-span-1">
          <div className="bg-white border rounded-xl p-6 space-y-4 sticky top-4">
            {!roadmap && !roadmapLoading && (
              <>
                <div className="text-center py-4 space-y-3">
                  <div className="w-14 h-14 rounded-full bg-purple-100 flex items-center justify-center mx-auto">
                    <Bot className="w-7 h-7 text-purple-600" />
                  </div>
                  <h3 className="font-bold text-slate-900">Get Your Study Roadmap</h3>
                  <p className="text-sm text-slate-500">
                    Personalized recommendations based on your performance
                  </p>
                </div>
                <button
                  onClick={generateRoadmap}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-purple-600 text-white font-semibold hover:bg-purple-700 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  Generate Roadmap
                </button>
              </>
            )}

            {roadmapLoading && (
              <div className="text-center py-8 space-y-3">
                <Loader2 className="w-8 h-8 animate-spin text-purple-600 mx-auto" />
                <p className="text-sm font-medium text-slate-700">Analyzing your performance…</p>
                <p className="text-xs text-slate-500">This takes about 10 seconds</p>
              </div>
            )}

            {roadmap && (
              <>
                <div className="flex items-center gap-2 pb-2 border-b">
                  <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">Your Personalized Study Plan</h3>
                </div>
                <div className="max-h-[60vh] overflow-y-auto pr-1">
                  <RoadmapText text={roadmap} />
                </div>
                <button
                  onClick={generateRoadmap}
                  disabled={roadmapLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-purple-200 text-purple-600 text-sm font-medium hover:bg-purple-50 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" /> Regenerate
                </button>
              </>
            )}

            <div className="pt-2 border-t">
              <Link
                href="/student/papers"
                className="block text-center text-sm text-blue-600 hover:underline"
              >
                ← Take another test
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
