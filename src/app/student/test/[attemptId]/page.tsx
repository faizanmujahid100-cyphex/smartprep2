"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { useSession } from "next-auth/react"
import { useRouter, useParams } from "next/navigation"
import { Loader2, ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react"
import { toast } from "sonner"

interface Option {
  id: string
  optionText: string
  sequence: number
  questionId: string
}

interface Question {
  id: string
  text: string
  type: string
  difficulty: string
  marks: number
  options: Option[]
  topic: { id: string; name: string }
}

interface PaperItem {
  id: string
  sequenceNumber: number
  marks: number
  question: Question
}

interface Paper {
  id: string
  title: string
  durationMinutes: number
  totalMarks: number
  totalQuestions: number
  items: PaperItem[]
}

interface AttemptData {
  id: string
  paperId: string
  startedAt: string
  status: string
  paper: Paper
}

type Answers = Record<string, string> // questionId -> optionId
type AnswerState = "saving" | "saved" | null

export default function TakeTestPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams<{ attemptId: string }>()
  const attemptId = params.attemptId

  const [attempt, setAttempt] = useState<AttemptData | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState<Answers>({})
  const [visited, setVisited] = useState<Set<string>>(new Set())
  const [answerState, setAnswerState] = useState<AnswerState>(null)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [showSubmitDialog, setShowSubmitDialog] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login")
  }, [status, router])

  // Load attempt
  useEffect(() => {
    if (status !== "authenticated") return
    fetch(`/api/tests/${attemptId}/details`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) { toast.error(data.error); router.replace("/student/papers"); return }
        const a: AttemptData = data.attempt
        setAttempt(a)
        // Restore answers from existing responses
        const savedAnswers: Answers = {}
        const savedVisited = new Set<string>()
        for (const r of (data.responses ?? [])) {
          if (r.selectedOptionId) {
            savedAnswers[r.questionId] = r.selectedOptionId
          }
          savedVisited.add(r.questionId)
        }
        setAnswers(savedAnswers)
        setVisited(savedVisited)

        // Set timer
        const elapsed = Math.floor(
          (Date.now() - new Date(a.startedAt).getTime()) / 1000
        )
        const totalSeconds = a.paper.durationMinutes * 60
        const remaining = Math.max(0, totalSeconds - elapsed)
        setSecondsLeft(remaining)
      })
      .catch(() => { toast.error("Failed to load test"); router.replace("/student/papers") })
      .finally(() => setLoading(false))
  }, [status, attemptId, router])

  // Countdown timer
  useEffect(() => {
    if (!attempt || secondsLeft <= 0) return
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timerRef.current!)
          handleAutoSubmit()
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt])

  const handleAutoSubmit = useCallback(async () => {
    if (submitting) return
    toast.info("Time is up! Submitting automatically…")
    await submitTest()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitting])

  async function submitTest() {
    setSubmitting(true)
    try {
      const res = await fetch(`/api/tests/${attemptId}/submit`, { method: "POST" })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error ?? "Failed to submit"); setSubmitting(false); return }
      toast.success("Test submitted!")
      router.replace(`/student/results/${attemptId}`)
    } catch {
      toast.error("Network error. Try again.")
      setSubmitting(false)
    }
  }

  async function selectOption(questionId: string, optionId: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }))
    setVisited((prev) => new Set(prev).add(questionId))
    setAnswerState("saving")
    try {
      const res = await fetch(`/api/tests/${attemptId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, selectedOptionId: optionId }),
      })
      if (!res.ok) { toast.error("Failed to save answer"); return }
      setAnswerState("saved")
      setTimeout(() => setAnswerState(null), 1000)
    } catch {
      toast.error("Network error saving answer")
      setAnswerState(null)
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="fixed inset-0 z-50 bg-gray-950 flex items-center justify-center">
        <div className="text-center text-white space-y-3">
          <Loader2 className="w-10 h-10 animate-spin mx-auto text-blue-400" />
          <p className="text-slate-300">Loading test…</p>
        </div>
      </div>
    )
  }

  if (!attempt) return null

  const items = attempt.paper.items
  const current = items[currentIdx]
  const question = current?.question
  const answeredCount = Object.keys(answers).length
  const totalQ = items.length

  // Timer display
  const mins = Math.floor(secondsLeft / 60)
  const secs = secondsLeft % 60
  const timerStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
  const timerColor =
    secondsLeft <= 60
      ? "text-red-400 animate-pulse"
      : secondsLeft <= 300
      ? "text-amber-400"
      : "text-white"

  function questionNavColor(item: PaperItem, idx: number) {
    const qId = item.question.id
    if (idx === currentIdx) return "bg-blue-600 text-white"
    if (answers[qId]) return "bg-green-600 text-white"
    if (visited.has(qId)) return "border-2 border-blue-400 text-blue-600 bg-white"
    return "bg-white border border-slate-300 text-slate-600 hover:bg-slate-50"
  }

  return (
    <>
      {/* Full-screen overlay covering navbar */}
      <div className="fixed inset-0 z-50 flex flex-col bg-gray-50">
        {/* Dark header bar */}
        <header className="bg-gray-900 text-white px-4 py-3 flex items-center gap-4 shrink-0">
          <p className="truncate text-sm font-medium max-w-[200px] sm:max-w-xs">
            {attempt.paper.title}
          </p>
          <div className="flex-1 flex justify-center">
            <span className={`text-2xl font-mono font-bold ${timerColor}`}>
              {timerStr}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-400 hidden sm:block">
              {currentIdx + 1} / {totalQ}
            </span>
            <button
              onClick={() => setShowSubmitDialog(true)}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-medium"
            >
              Submit Test
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Main question area */}
          <main className="flex-1 overflow-y-auto px-4 py-6">
            <div className="max-w-3xl mx-auto space-y-6">
              {question && (
                <>
                  {/* Question */}
                  <div className="bg-white border rounded-xl p-6 space-y-2">
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-700 text-xs font-bold">
                        Q.{currentIdx + 1}
                      </span>
                      <span className="text-xs text-slate-500 ml-auto">
                        ({current.marks} mark{current.marks > 1 ? "s" : ""})
                      </span>
                      {answerState === "saving" && (
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Saving…
                        </span>
                      )}
                      {answerState === "saved" && (
                        <span className="text-xs text-green-600">✓ Saved</span>
                      )}
                    </div>
                    <p className="text-lg text-slate-800 leading-relaxed">{question.text}</p>
                  </div>

                  {/* Options */}
                  {question.type === "MCQ" && (
                    <div className="space-y-3">
                      {question.options.map((opt) => {
                        const selected = answers[question.id] === opt.id
                        return (
                          <button
                            key={opt.id}
                            onClick={() => selectOption(question.id, opt.id)}
                            className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${
                              selected
                                ? "border-blue-600 bg-blue-50"
                                : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50"
                            }`}
                          >
                            <div
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                selected
                                  ? "border-blue-600 bg-blue-600"
                                  : "border-slate-300"
                              }`}
                            >
                              {selected && <div className="w-2 h-2 rounded-full bg-white" />}
                            </div>
                            <span className="text-slate-800">{opt.optionText}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {/* Navigation */}
                  <div className="flex items-center justify-between pt-2">
                    <button
                      onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                      disabled={currentIdx === 0}
                      className="flex items-center gap-1 px-4 py-2 rounded-lg border text-sm font-medium disabled:opacity-40 hover:bg-slate-50"
                    >
                      <ChevronLeft className="w-4 h-4" /> Previous
                    </button>
                    <span className="text-sm text-slate-500">
                      Question {currentIdx + 1} of {totalQ}
                    </span>
                    <button
                      onClick={() => {
                        setVisited((v) => new Set(v).add(question.id))
                        setCurrentIdx((i) => Math.min(totalQ - 1, i + 1))
                      }}
                      disabled={currentIdx === totalQ - 1}
                      className="flex items-center gap-1 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium disabled:opacity-40 hover:bg-blue-700"
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </main>

          {/* Sidebar — question navigator */}
          <aside className="hidden lg:flex flex-col w-56 bg-white border-l p-4 gap-4 overflow-y-auto shrink-0">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Questions</p>
            <div className="grid grid-cols-5 gap-1.5">
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setVisited((v) => new Set(v).add(items[currentIdx].question.id))
                    setCurrentIdx(idx)
                  }}
                  className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all ${questionNavColor(item, idx)}`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
            <div className="text-xs text-slate-500 space-y-1 mt-2">
              <p className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-600 inline-block" /> Answered</p>
              <p className="flex items-center gap-1"><span className="w-3 h-3 rounded border-2 border-blue-400 inline-block" /> Visited</p>
              <p className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-600 inline-block" /> Current</p>
            </div>
            <div className="mt-auto">
              <p className="text-xs text-slate-400 mb-2">{answeredCount}/{totalQ} answered</p>
              <button
                onClick={() => setShowSubmitDialog(true)}
                className="w-full py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700"
              >
                Submit Test
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Submit confirmation dialog */}
      {showSubmitDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4 space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0" />
              <h3 className="text-lg font-bold text-slate-900">Submit Test?</h3>
            </div>
            <div className="text-sm text-slate-600 space-y-1">
              <p>You have answered <strong>{answeredCount}</strong> of <strong>{totalQ}</strong> questions.</p>
              {totalQ - answeredCount > 0 && (
                <p className="text-amber-600">
                  {totalQ - answeredCount} question{totalQ - answeredCount > 1 ? "s" : ""} unanswered.
                </p>
              )}
              <p className="text-slate-500 text-xs">You cannot change answers after submission.</p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowSubmitDialog(false)}
                className="flex-1 py-2 rounded-lg border text-sm font-medium hover:bg-slate-50"
              >
                Continue Test
              </button>
              <button
                onClick={() => { setShowSubmitDialog(false); submitTest() }}
                disabled={submitting}
                className="flex-1 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting…</> : "Submit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading overlay during submit */}
      {submitting && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70">
          <div className="bg-white rounded-xl p-8 text-center space-y-3 shadow-xl">
            <Loader2 className="w-10 h-10 animate-spin text-blue-600 mx-auto" />
            <p className="font-semibold text-slate-800">Calculating your results…</p>
            <p className="text-sm text-slate-500">Please wait</p>
          </div>
        </div>
      )}
    </>
  )
}
