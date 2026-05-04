"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import {
  Trophy,
  BarChart2,
  CheckCircle2,
  XCircle,
  MinusCircle,
  BookOpen,
  Clock,
  Share2,
  ChevronDown,
  ChevronUp,
  Loader2,
} from "lucide-react"

interface TopicAccuracy {
  correct: number
  total: number
  percentage: number
  category: string
}

interface QuestionReview {
  questionId: string
  questionText: string
  topicName: string
  status: "correct" | "wrong" | "skipped"
  selectedOptionText: string | null
  correctOptionText: string | null
  allOptions: { id: string; text: string; isCorrect: boolean; wasSelected: boolean }[]
}

interface TestResult {
  attemptId: string
  obtainedMarks: number
  totalMarks: number
  percentage: number
  grade: string
  correctCount: number
  wrongCount: number
  skippedCount: number
  timeSpentSeconds: number
  topicWiseAccuracy: Record<string, TopicAccuracy>
  questionReview: QuestionReview[]
  aiRecommendations: string
}

function gradeGradient(grade: string) {
  if (grade === "A") return "from-green-600 to-emerald-700"
  if (grade === "B") return "from-blue-600 to-indigo-700"
  if (grade === "C") return "from-indigo-500 to-purple-600"
  if (grade === "D") return "from-amber-500 to-orange-600"
  return "from-red-600 to-rose-700"
}

function pctBarColor(pct: number) {
  if (pct >= 75) return "bg-green-500"
  if (pct >= 50) return "bg-amber-500"
  return "bg-red-500"
}

function categoryBadge(category: string) {
  if (category === "strong") return "bg-green-100 text-green-700"
  if (category === "average") return "bg-amber-100 text-amber-700"
  return "bg-red-100 text-red-700"
}

function categoryLabel(category: string) {
  if (category === "strong") return "Strong 💪"
  if (category === "average") return "Average 📈"
  return "Needs Work ⚠️"
}

function MarkdownText({ text }: { text: string }) {
  const lines = text.split("\n")
  return (
    <div className="space-y-2 text-sm text-slate-700">
      {lines.map((line, i) => {
        if (line.startsWith("## ")) {
          return (
            <p key={i} className="font-bold text-[#1E3A8A] text-base mt-4 first:mt-0">
              {line.replace("## ", "")}
            </p>
          )
        }
        if (line.startsWith("- ") || line.startsWith("• ")) {
          return (
            <div key={i} className="flex gap-2">
              <span className="text-slate-400 flex-shrink-0">•</span>
              <span>{line.replace(/^[-•]\s+/, "")}</span>
            </div>
          )
        }
        if (line.trim() === "") return <div key={i} className="h-1" />
        return <p key={i}>{line}</p>
      })}
    </div>
  )
}

export default function ResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  const router = useRouter()

  const [result, setResult] = useState<TestResult | null>(null)
  const [showWrongOnly, setShowWrongOnly] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)

  useEffect(() => {
    const raw = sessionStorage.getItem(`mocktest_result_${attemptId}`)
    if (raw) {
      setResult(JSON.parse(raw) as TestResult)
    } else {
      fetch("/api/student/mock-test/history")
        .then(r => r.json())
        .then(d => {
          const attempt = (d.attempts ?? []).find(
            (a: { attemptId: string }) => a.attemptId === attemptId
          )
          if (!attempt?.result) {
            router.replace("/student/mock-test")
            return
          }
          setResult({
            attemptId,
            obtainedMarks: attempt.result.obtainedMarks,
            totalMarks: attempt.result.totalMarks,
            percentage: attempt.result.percentage,
            grade: attempt.result.grade ?? "F",
            correctCount: attempt.result.correctAnswers ?? 0,
            wrongCount: attempt.result.wrongAnswers ?? 0,
            skippedCount: attempt.result.skippedQuestions ?? 0,
            timeSpentSeconds: attempt.timeSpentSeconds ?? 0,
            topicWiseAccuracy: (attempt.result.topicWiseAccuracy as Record<string, TopicAccuracy>) ?? {},
            questionReview: [],
            aiRecommendations: "",
          })
        })
        .catch(() => router.replace("/student/mock-test"))
    }
  }, [attemptId, router])

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  const timeMin = Math.floor(result.timeSpentSeconds / 60)
  const timeSec = result.timeSpentSeconds % 60
  const topicEntries = Object.entries(result.topicWiseAccuracy)
  const weakTopicNames = topicEntries
    .filter(([, d]) => d.category === "weak" || d.category === "average")
    .map(([name]) => name)

  const reviewList = showWrongOnly
    ? result.questionReview.filter(q => q.status !== "correct")
    : result.questionReview

  const shareResult = () => {
    const text = `SmartPrep Mock Test Result\nScore: ${result.percentage}% (Grade ${result.grade})\n✓ ${result.correctCount} Correct  ✗ ${result.wrongCount} Wrong  - ${result.skippedCount} Skipped`
    navigator.clipboard.writeText(text).then(() => alert("Result copied to clipboard!")).catch(() => {})
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Score Hero */}
      <div className={`bg-gradient-to-br ${gradeGradient(result.grade)} rounded-2xl p-8 text-white text-center`}>
        {(result.grade === "A" || result.grade === "B") ? (
          <Trophy className="h-16 w-16 mx-auto mb-3 text-yellow-300" />
        ) : (
          <BarChart2 className="h-16 w-16 mx-auto mb-3 text-white/80" />
        )}

        <div className="text-7xl font-black mb-2">{Math.round(result.percentage)}%</div>
        <div className="inline-flex items-center px-5 py-1.5 bg-white/20 rounded-full text-lg font-bold mb-4 text-white">
          Grade {result.grade}
        </div>

        <p className="text-white/80 text-base mb-5">
          {result.obtainedMarks}/{result.totalMarks} marks
        </p>

        <div className="flex items-center justify-center gap-3 flex-wrap">
          <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 rounded-full text-sm font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            {result.correctCount} Correct
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 rounded-full text-sm font-semibold">
            <XCircle className="h-4 w-4" />
            {result.wrongCount} Wrong
          </span>
          <span className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 rounded-full text-sm font-semibold">
            <MinusCircle className="h-4 w-4" />
            {result.skippedCount} Skipped
          </span>
        </div>

        {result.timeSpentSeconds > 0 && (
          <p className="mt-3 flex items-center justify-center gap-1 text-white/70 text-sm">
            <Clock className="h-3.5 w-3.5" />
            Completed in {timeMin}m {timeSec}s
          </p>
        )}
      </div>

      {/* Topic Performance */}
      {topicEntries.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-bold text-slate-900 text-base mb-4">Topic Performance</h2>
          <div className="space-y-4">
            {topicEntries.map(([name, data]) => (
              <div key={name}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-700">{name}</span>
                  <span className="text-slate-500">
                    {data.percentage}% ({data.correct}/{data.total})
                  </span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden mb-1.5">
                  <div
                    className={`h-full rounded-full transition-all ${pctBarColor(data.percentage)}`}
                    style={{ width: `${data.percentage}%` }}
                  />
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${categoryBadge(data.category)}`}>
                  {categoryLabel(data.category)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Personalized Study Recommendations */}
      {result.aiRecommendations && (
        <div
          className="bg-white rounded-2xl p-6"
          style={{
            border: "1px solid #E2E8F0",
            borderLeft: "4px solid #F59E0B",
          }}
        >
          <div className="flex items-center gap-2 mb-4">
            <BookOpen className="h-5 w-5" style={{ color: "#F59E0B" }} />
            <h2 className="font-bold text-slate-900 text-base">Personalized Study Recommendations</h2>
          </div>
          {weakTopicNames.length > 0 && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-xs font-semibold text-red-700">
                Focus Areas: {weakTopicNames.join(", ")}
              </p>
            </div>
          )}
          <MarkdownText text={result.aiRecommendations} />
          {weakTopicNames.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-500 mb-2 font-medium">Practice weak topics:</p>
              <div className="flex flex-wrap gap-2">
                {weakTopicNames.map(name => (
                  <Link
                    key={name}
                    href="/student/mock-test"
                    className="px-3 py-1 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg hover:bg-red-100 transition-colors font-medium"
                  >
                    Practice {name} →
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Question Review */}
      {result.questionReview.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <button
            onClick={() => setReviewOpen(o => !o)}
            className="w-full flex items-center justify-between p-6 hover:bg-slate-50 transition-colors"
          >
            <h2 className="font-bold text-slate-900 text-base">Question Review</h2>
            {reviewOpen ? (
              <ChevronUp className="h-5 w-5 text-slate-400" />
            ) : (
              <ChevronDown className="h-5 w-5 text-slate-400" />
            )}
          </button>

          {reviewOpen && (
            <div className="border-t border-slate-100">
              <div className="flex items-center justify-between px-6 py-3 bg-slate-50 border-b border-slate-100">
                <span className="text-sm text-slate-500">
                  {result.questionReview.length} questions
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowWrongOnly(false)}
                    className={`text-xs px-3 py-1 rounded-full font-medium transition-colors ${
                      !showWrongOnly
                        ? "text-white"
                        : "border border-slate-200 text-slate-600"
                    }`}
                    style={!showWrongOnly ? { background: "#1E3A8A" } : {}}
                  >
                    Show All
                  </button>
                  <button
                    onClick={() => setShowWrongOnly(true)}
                    className={`text-xs px-3 py-1 rounded-full font-medium transition-colors ${
                      showWrongOnly
                        ? "text-white"
                        : "border border-slate-200 text-slate-600"
                    }`}
                    style={showWrongOnly ? { background: "#1E3A8A" } : {}}
                  >
                    Wrong Only
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {reviewList.map((q, i) => (
                  <div
                    key={q.questionId}
                    className={`p-5 border-l-4 ${
                      q.status === "correct"
                        ? "border-l-green-500"
                        : q.status === "wrong"
                        ? "border-l-red-500"
                        : "border-l-slate-300"
                    }`}
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <span className="text-xs font-bold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md flex-shrink-0">
                        Q{i + 1}
                      </span>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-800">{q.questionText}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{q.topicName}</p>
                      </div>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-semibold flex-shrink-0 ${
                          q.status === "correct"
                            ? "bg-green-100 text-green-700"
                            : q.status === "wrong"
                            ? "bg-red-100 text-red-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {q.status === "correct" ? "✓ Correct" : q.status === "wrong" ? "✗ Wrong" : "– Skipped"}
                      </span>
                    </div>

                    <div className="space-y-1.5 ml-7">
                      {q.allOptions.map(opt => (
                        <div
                          key={opt.id}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
                            opt.isCorrect
                              ? "bg-green-50 border border-green-200 text-green-800"
                              : opt.wasSelected && !opt.isCorrect
                              ? "bg-red-50 border border-red-200 text-red-800"
                              : "text-slate-600"
                          }`}
                        >
                          <span className="flex-1">{opt.text}</span>
                          {opt.isCorrect && (
                            <span className="text-xs text-green-600 font-semibold">✓ Correct</span>
                          )}
                          {opt.wasSelected && !opt.isCorrect && (
                            <span className="text-xs text-red-600 font-semibold">Your answer</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Link
          href="/student/mock-test"
          className="flex-1 flex items-center justify-center gap-2 py-3 text-white rounded-xl font-semibold text-sm transition-opacity hover:opacity-90"
          style={{ background: "#1E3A8A" }}
        >
          <BookOpen className="h-4 w-4" />
          Take Another Test
        </Link>
        <Link
          href="/student/mock-test/history"
          className="flex-1 flex items-center justify-center gap-2 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold text-sm transition-colors"
        >
          <BarChart2 className="h-4 w-4" />
          View History
        </Link>
        <button
          onClick={shareResult}
          className="flex items-center justify-center gap-2 px-5 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl font-semibold text-sm transition-colors"
        >
          <Share2 className="h-4 w-4" />
          Share
        </button>
      </div>
    </div>
  )
}
