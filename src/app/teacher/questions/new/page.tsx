"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import {
  Shield, CheckCircle, XCircle, Loader2, ChevronDown, ChevronUp, Minus, Plus,
} from "lucide-react"
import PageHeader from "@/components/ui/PageHeader"

type Subject = { id: string; name: string }
type Topic = { id: string; name: string; _count?: { questions: number } }

type Option = { optionText: string; isCorrect: boolean }

type ValidationResult = {
  isDuplicate: boolean
  similarityScore: number
  confidenceScore: number
  feedback: string
  similarQuestions: string[]
  existingQuestionsChecked: number
}

const TYPES = ["MCQ", "SHORT_ANSWER", "LONG_ANSWER"] as const
const DIFFS = ["EASY", "MEDIUM", "HARD"] as const

const typeLabel: Record<string, string> = {
  MCQ: "MCQ",
  SHORT_ANSWER: "Short Answer",
  LONG_ANSWER: "Long Answer",
}

const diffStyle: Record<string, string> = {
  EASY: "border-green-400 bg-green-50 text-green-700",
  MEDIUM: "border-amber-400 bg-amber-50 text-amber-700",
  HARD: "border-red-400 bg-red-50 text-red-700",
}

const inpCls = "w-full h-11 rounded-lg border border-slate-200 bg-white text-sm px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-slate-400"
const selCls = "w-full h-11 rounded-lg border border-slate-200 bg-white text-sm px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"

export default function AddQuestionPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [subjects, setSubjects] = useState<Subject[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [subjectId, setSubjectId] = useState("")
  const [topicId, setTopicId] = useState("")
  const [qType, setQType] = useState<string>("MCQ")
  const [difficulty, setDifficulty] = useState<string>("MEDIUM")
  const [marks, setMarks] = useState(1)
  const [text, setText] = useState("")
  const [options, setOptions] = useState<Option[]>([
    { optionText: "", isCorrect: true },
    { optionText: "", isCorrect: false },
    { optionText: "", isCorrect: false },
    { optionText: "", isCorrect: false },
  ])
  const [pastPaperOpen, setPastPaperOpen] = useState(false)
  const [pastYear, setPastYear] = useState("")
  const [pastSession, setPastSession] = useState("")
  const [validating, setValidating] = useState(false)
  const [validation, setValidation] = useState<ValidationResult | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") { router.push("/login"); return }
    if (status === "authenticated" && session.user.role !== "TEACHER") { router.push("/unauthorized"); return }
    if (status === "authenticated") loadSubjects()
  }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  const loadSubjects = async () => {
    try {
      const res = await fetch("/api/subjects")
      const d = await res.json()
      if (d.subjects) setSubjects(d.subjects)
    } catch { toast.error("Failed to load subjects") }
  }

  const handleSubjectChange = async (id: string) => {
    setSubjectId(id)
    setTopicId("")
    setTopics([])
    if (!id) return
    try {
      const res = await fetch(`/api/topics?subjectId=${id}`)
      const d = await res.json()
      if (d.topics) setTopics(d.topics)
    } catch { toast.error("Failed to load topics") }
  }

  const handleValidate = async () => {
    if (!text.trim() || text.trim().length < 10) { toast.error("Question text must be at least 10 characters"); return }
    if (!topicId) { toast.error("Please select a topic first"); return }
    setValidating(true)
    setValidation(null)
    try {
      const res = await fetch("/api/questions/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionText: text.trim(), topicId }),
      })
      const d = await res.json()
      if (!res.ok) { toast.error(d.error || "Validation failed"); return }
      setValidation(d)
    } catch { toast.error("Validation request failed") }
    finally { setValidating(false) }
  }

  const setCorrect = (idx: number) => {
    setOptions((prev) => prev.map((o, i) => ({ ...o, isCorrect: i === idx })))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!topicId) { toast.error("Please select a topic"); return }
    if (text.trim().length < 10) { toast.error("Question text too short"); return }
    if (qType === "MCQ") {
      const filled = options.filter((o) => o.optionText.trim())
      if (filled.length < 2) { toast.error("Please provide at least 2 options"); return }
      const correct = options.filter((o) => o.isCorrect && o.optionText.trim())
      if (correct.length !== 1) { toast.error("Please mark exactly one correct option"); return }
    }
    setSubmitting(true)
    try {
      const body: Record<string, unknown> = {
        topicId,
        text: text.trim(),
        type: qType,
        difficulty,
        marks,
        source: pastPaperOpen ? "PAST_PAPER" : "DATABASE",
        ...(pastPaperOpen && pastYear && { yearPosted: parseInt(pastYear) }),
        ...(pastPaperOpen && pastSession && { boardSession: pastSession }),
        ...(qType === "MCQ" && {
          options: options
            .filter((o) => o.optionText.trim())
            .map((o, i) => ({ optionText: o.optionText.trim(), isCorrect: o.isCorrect, sequence: i + 1 })),
        }),
      }
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const d = await res.json()
      if (!res.ok) { toast.error(d.error || "Failed to create question"); return }
      toast.success("Question submitted successfully!")
      router.push("/teacher/questions")
    } catch { toast.error("Failed to submit question") }
    finally { setSubmitting(false) }
  }

  if (status === "loading") return <div className="max-w-7xl mx-auto px-4 py-8"><div className="animate-pulse bg-slate-200 h-96 rounded-xl" /></div>
  if (!session) return null

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <PageHeader
        title="Add New Question"
        description="Submit a question for AI duplicate validation and admin approval"
        breadcrumbs={[
          { label: "Teacher", href: "/teacher" },
          { label: "Questions", href: "/teacher/questions" },
          { label: "New" },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left: Form ── */}
        <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-6">

          {/* Section 1: Question Details */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-semibold text-gray-900 text-base">Question Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Subject</label>
                <select value={subjectId} onChange={(e) => handleSubjectChange(e.target.value)} required className={selCls}>
                  <option value="">Select subject…</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Topic <span className="text-red-500">*</span></label>
                <select value={topicId} onChange={(e) => setTopicId(e.target.value)} required disabled={!subjectId} className={`${selCls} disabled:opacity-50 disabled:cursor-not-allowed`}>
                  <option value="">Select topic…</option>
                  {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            </div>

            {/* Type */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Question Type</label>
              <div className="flex flex-wrap gap-2">
                {TYPES.map((t) => (
                  <button key={t} type="button" onClick={() => setQType(t)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium border-2 transition-all ${qType === t ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600 hover:border-slate-300"}`}>
                    {typeLabel[t]}
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Difficulty</label>
              <div className="flex flex-wrap gap-2">
                {DIFFS.map((d) => (
                  <button key={d} type="button" onClick={() => setDifficulty(d)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium border-2 transition-all ${difficulty === d ? diffStyle[d] : "border-slate-200 text-slate-600 hover:border-slate-300"}`}>
                    {d.charAt(0) + d.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Marks */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Marks (1–10)</label>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setMarks((m) => Math.max(1, m - 1))}
                  className="h-9 w-9 flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                  <Minus className="h-4 w-4" />
                </button>
                <span className="text-lg font-bold text-gray-900 w-8 text-center">{marks}</span>
                <button type="button" onClick={() => setMarks((m) => Math.min(10, m + 1))}
                  className="h-9 w-9 flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Section 2: Question Text */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="font-semibold text-gray-900 text-base">Question Text</h2>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your question here…"
              rows={5}
              required
              className="w-full rounded-lg border border-slate-200 bg-white text-sm px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-slate-400 resize-y"
            />
            <div className="flex items-center justify-between">
              <span className={`text-xs ${text.length < 10 ? "text-red-500" : "text-slate-400"}`}>
                {text.length} chars {text.length < 10 ? `(need ${10 - text.length} more)` : "✓"}
              </span>
              <button type="button" onClick={handleValidate} disabled={validating || text.length < 10 || !topicId}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-blue-500 text-blue-600 text-sm font-semibold hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                {validating ? <><Loader2 className="h-4 w-4 animate-spin" />Checking…</> : <><Shield className="h-4 w-4" />Check for Duplicates</>}
              </button>
            </div>
          </div>

          {/* Section 3: MCQ Options */}
          {qType === "MCQ" && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-semibold text-gray-900 text-base">Answer Options</h2>
              <p className="text-xs text-slate-500">Click the radio button to mark the correct answer</p>
              {options.map((opt, i) => (
                <div key={i} className="flex items-center gap-3">
                  <input type="radio" name="correct" checked={opt.isCorrect} onChange={() => setCorrect(i)}
                    className="h-4 w-4 text-blue-600 flex-shrink-0" />
                  <input
                    type="text"
                    value={opt.optionText}
                    onChange={(e) => setOptions((prev) => prev.map((o, j) => j === i ? { ...o, optionText: e.target.value } : o))}
                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                    className={`${inpCls} flex-1`}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Section 4: Past Paper (collapsible) */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <button type="button" onClick={() => setPastPaperOpen((o) => !o)}
              className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-slate-50 transition-colors">
              <span className="text-sm font-medium text-slate-700">This is a past paper question</span>
              {pastPaperOpen ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
            </button>
            {pastPaperOpen && (
              <div className="px-6 pb-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Year</label>
                  <input type="number" value={pastYear} onChange={(e) => setPastYear(e.target.value)}
                    placeholder="e.g. 2023" min="1990" max="2030" className={inpCls} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Board / Session</label>
                  <input type="text" value={pastSession} onChange={(e) => setPastSession(e.target.value)}
                    placeholder="e.g. Punjab — Annual 2023" className={inpCls} />
                </div>
              </div>
            )}
          </div>

          {/* Submit */}
          <button type="submit" disabled={submitting}
            className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
            {submitting ? <><Loader2 className="h-5 w-5 animate-spin" />Submitting…</> : "Add Question"}
          </button>
        </form>

        {/* ── Right: Smart Validation Panel ── */}
        <div className="lg:col-span-1">
          <div className="sticky top-24">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-semibold text-gray-900 text-base mb-4">Smart Validation</h2>
              {!validation && !validating && (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Shield className="h-12 w-12 text-slate-300 mb-3" />
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Click <strong>Check for Duplicates</strong> to validate your question against the existing question bank using the Smart Validation Engine.
                  </p>
                </div>
              )}
              {validating && (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Loader2 className="h-10 w-10 text-blue-500 animate-spin mb-3" />
                  <p className="text-sm text-slate-600">Checking against existing questions…</p>
                  <p className="text-xs text-slate-400 mt-1">Powered by SmartPrep Engine</p>
                </div>
              )}
              {validation && !validating && (
                <div className="space-y-4">
                  <div className={`flex items-center gap-3 p-3 rounded-xl ${validation.isDuplicate ? "bg-red-50" : "bg-green-50"}`}>
                    {validation.isDuplicate
                      ? <XCircle className="h-7 w-7 text-red-500 flex-shrink-0" />
                      : <CheckCircle className="h-7 w-7 text-green-500 flex-shrink-0" />
                    }
                    <div>
                      <p className={`font-semibold text-sm ${validation.isDuplicate ? "text-red-700" : "text-green-700"}`}>
                        {validation.isDuplicate ? "Duplicate Detected" : "Question is Unique"}
                      </p>
                      <span className={`inline-block text-xs px-2 py-0.5 rounded-full mt-0.5 ${validation.isDuplicate ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                        {validation.isDuplicate ? "Please revise your question" : "Safe to Submit"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Similarity Score</span>
                      <span className={`font-semibold ${validation.similarityScore > 0.7 ? "text-red-600" : "text-green-600"}`}>
                        {Math.round(validation.similarityScore * 100)}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${validation.similarityScore > 0.7 ? "bg-red-500" : "bg-green-500"}`}
                        style={{ width: `${validation.similarityScore * 100}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 bg-slate-50 rounded-lg p-3 leading-relaxed">
                    {validation.feedback}
                  </p>

                  <p className="text-xs text-slate-400">
                    Checked against {validation.existingQuestionsChecked} existing questions
                  </p>

                  {validation.isDuplicate && validation.similarQuestions.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-red-600">Similar question IDs:</p>
                      {validation.similarQuestions.map((id) => (
                        <p key={id} className="text-xs text-slate-500 font-mono bg-slate-50 px-2 py-1 rounded">{id}</p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
