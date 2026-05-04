"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, BookOpen, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface QuestionOption {
  id: string
  optionText: string
  sequence: number
}

interface TestQuestion {
  id: string
  sequenceNumber: number
  text: string
  difficulty: string
  topicId: string
  topicName: string
  marks: number
  options: QuestionOption[]
}

interface TestData {
  questions: TestQuestion[]
  totalQuestions: number
  durationMinutes: number
  subjectName: string
  topics: string[]
}

type QuestionStatus = "unvisited" | "skipped" | "answered"

function diffColor(d: string) {
  if (d === "EASY") return "bg-green-100 text-green-700"
  if (d === "HARD") return "bg-red-100 text-red-700"
  return "bg-amber-100 text-amber-700"
}

function padTime(n: number) {
  return String(n).padStart(2, "0")
}

export default function MockTestPage() {
  const { attemptId } = useParams<{ attemptId: string }>()
  const router = useRouter()

  const [testData, setTestData] = useState<TestData | null>(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({}) // questionId → optionId
  const [statuses, setStatuses] = useState<Record<string, QuestionStatus>>({})
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const savingRef = useRef<Set<string>>(new Set())
  const submittedRef = useRef(false)

  // Load from sessionStorage
  useEffect(() => {
    const raw = sessionStorage.getItem(`mocktest_${attemptId}`)
    if (!raw) {
      router.replace("/student/mock-test")
      return
    }
    const data = JSON.parse(raw) as TestData
    setTestData(data)
    setSecondsLeft(data.durationMinutes * 60)
    const init: Record<string, QuestionStatus> = {}
    data.questions.forEach(q => { init[q.id] = "unvisited" })
    setStatuses(init)
  }, [attemptId, router])

  const submitTest = useCallback(async () => {
    if (submittedRef.current || submitting) return
    submittedRef.current = true
    setSubmitting(true)
    try {
      const res = await fetch("/api/student/mock-test/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error ?? "Failed to submit test")
        submittedRef.current = false
        setSubmitting(false)
        return
      }
      sessionStorage.setItem(`mocktest_result_${attemptId}`, JSON.stringify(data.result))
      sessionStorage.removeItem(`mocktest_${attemptId}`)
      router.replace(`/student/mock-test/${attemptId}/result`)
    } catch {
      toast.error("Failed to submit. Please try again.")
      submittedRef.current = false
      setSubmitting(false)
    }
  }, [attemptId, router, submitting])

  // Timer
  useEffect(() => {
    if (!testData || secondsLeft <= 0) return
    const id = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(id)
          // Start countdown then submit
          setCountdown(3)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [testData, secondsLeft])

  // Auto-submit countdown
  useEffect(() => {
    if (countdown === null) return
    if (countdown <= 0) {
      submitTest()
      return
    }
    const id = setTimeout(() => setCountdown(c => (c ?? 1) - 1), 1000)
    return () => clearTimeout(id)
  }, [countdown, submitTest])

  const saveAnswer = async (questionId: string, optionId: string) => {
    if (savingRef.current.has(questionId)) return
    savingRef.current.add(questionId)
    try {
      await fetch("/api/student/mock-test/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, questionId, selectedOptionId: optionId }),
      })
    } catch {
      // non-critical, answer is in local state
    } finally {
      savingRef.current.delete(questionId)
    }
  }

  const selectOption = (question: TestQuestion, optionId: string) => {
    setAnswers(prev => ({ ...prev, [question.id]: optionId }))
    setStatuses(prev => ({ ...prev, [question.id]: "answered" }))
    saveAnswer(question.id, optionId)
  }

  const goTo = (idx: number) => {
    if (!testData) return
    const q = testData.questions[currentIdx]
    if (q && statuses[q.id] === "unvisited") {
      setStatuses(prev => ({ ...prev, [q.id]: "skipped" }))
    }
    setCurrentIdx(idx)
  }

  if (!testData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    )
  }

  const questions = testData.questions
  const currentQ = questions[currentIdx]
  const answeredCount = Object.keys(answers).length
  const mins = Math.floor(secondsLeft / 60)
  const secs = secondsLeft % 60
  const timerColor =
    secondsLeft > 300 ? "text-green-400" : secondsLeft > 60 ? "text-amber-400" : "text-red-400"

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Time-up countdown overlay */}
      {countdown !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/90 flex items-center justify-center">
          <div className="text-center text-white">
            <p className="text-2xl font-bold mb-2">Time&apos;s up!</p>
            <p className="text-slate-300">Submitting your test in {countdown}...</p>
          </div>
        </div>
      )}

      {/* Submitting overlay */}
      {submitting && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center">
          <div className="text-center text-white">
            <Loader2 className="h-10 w-10 animate-spin mx-auto mb-3" />
            <p className="text-lg font-semibold">Submitting your test...</p>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="sticky top-0 z-30 bg-slate-900 text-white px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-4">
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <BookOpen className="h-4 w-4 text-blue-400" />
            <span className="text-xs font-semibold text-slate-300 hidden sm:block">SmartPrep</span>
          </div>

          <div className="flex-1 text-center">
            <p className="text-sm font-semibold truncate">{testData.subjectName} Mock Test</p>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <span className={`text-lg font-mono font-bold ${timerColor} ${secondsLeft <= 60 ? "animate-pulse" : ""}`}>
              {padTime(mins)}:{padTime(secs)}
            </span>
            <span className="text-xs text-slate-400 hidden sm:block">
              Q {currentIdx + 1}/{testData.totalQuestions}
            </span>
            <button
              onClick={() => {
                if (confirm("Submit the test now? You cannot change answers after submitting.")) {
                  submitTest()
                }
              }}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 rounded-lg text-xs font-semibold transition-colors"
            >
              Submit
            </button>
          </div>
        </div>
      </div>

      {/* Question Nav Bar */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 overflow-x-auto">
        <div className="max-w-5xl mx-auto flex gap-1.5">
          {questions.map((q, i) => {
            const st = statuses[q.id] ?? "unvisited"
            const isCurrent = i === currentIdx
            const isAnswered = st === "answered"
            const isSkipped = st === "skipped"
            return (
              <button
                key={q.id}
                onClick={() => goTo(i)}
                className={`min-w-[32px] h-8 rounded-lg text-xs font-bold transition-all flex-shrink-0 ${
                  isCurrent
                    ? "bg-slate-800 text-white"
                    : isAnswered
                    ? "bg-green-500 text-white"
                    : isSkipped
                    ? "border-2 border-blue-400 text-blue-600"
                    : "bg-white border border-slate-200 text-slate-500 hover:border-blue-300"
                }`}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
        {/* Question Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-4">
            <span className="px-2.5 py-1 bg-slate-800 text-white text-xs font-bold rounded-lg">
              Q{currentIdx + 1}
            </span>
            <span className="text-xs px-2 py-1 bg-slate-100 text-slate-600 rounded-lg">
              {currentQ.topicName}
            </span>
            <span className={`text-xs px-2 py-1 rounded-lg font-medium ${diffColor(currentQ.difficulty)}`}>
              {currentQ.difficulty.charAt(0) + currentQ.difficulty.slice(1).toLowerCase()}
            </span>
          </div>

          <p className="text-lg font-medium text-slate-900 leading-relaxed mb-6">
            {currentQ.text}
          </p>

          <div className="space-y-3">
            {currentQ.options.map(opt => {
              const selected = answers[currentQ.id] === opt.id
              return (
                <button
                  key={opt.id}
                  onClick={() => selectOption(currentQ, opt.id)}
                  className={`w-full min-h-14 flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all ${
                    selected
                      ? "border-blue-600 bg-blue-50"
                      : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50"
                  }`}
                >
                  <div
                    className={`h-5 w-5 rounded-full border-2 flex-shrink-0 transition-colors ${
                      selected ? "border-blue-600 bg-blue-600" : "border-slate-300"
                    }`}
                  >
                    {selected && (
                      <div className="h-full w-full rounded-full flex items-center justify-center">
                        <div className="h-2 w-2 bg-white rounded-full" />
                      </div>
                    )}
                  </div>
                  <span className="text-sm text-slate-800 font-medium">{opt.optionText}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => goTo(currentIdx - 1)}
            disabled={currentIdx === 0}
            className="flex items-center gap-1 px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>

          <span className="text-sm text-slate-500 font-medium">
            Q {currentIdx + 1} of {testData.totalQuestions}
          </span>

          <button
            onClick={() => goTo(currentIdx + 1)}
            disabled={currentIdx === questions.length - 1}
            className="flex items-center gap-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-xl text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Progress */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>{answeredCount} of {testData.totalQuestions} answered</span>
            <span>{Math.round((answeredCount / testData.totalQuestions) * 100)}%</span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full transition-all"
              style={{ width: `${(answeredCount / testData.totalQuestions) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
