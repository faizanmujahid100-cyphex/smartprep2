"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import {
  BookOpen,
  Zap,
  Database,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react"
import { toast } from "sonner"

interface Subject {
  id: string
  name: string
  courseCode: string | null
  _count?: { topics: number }
}

interface Topic {
  id: string
  name: string
  description: string | null
  mcqCount: number
}

const PRESET_COUNTS = [5, 10, 15, 20, 30, 50]

const DIFFICULTIES = [
  { value: "EASY", label: "Easy", sub: "Basic concepts", color: "#16a34a" },
  { value: "MEDIUM", label: "Medium", sub: "Standard level", color: "#2563eb" },
  { value: "HARD", label: "Hard", sub: "Advanced questions", color: "#dc2626" },
  { value: "MIXED", label: "Mixed", sub: "All levels", color: "#7c3aed" },
]

export default function MockTestSetupPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [subjects, setSubjects] = useState<Subject[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null)
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([])
  const [mcqCount, setMcqCount] = useState(10)
  const [customCount, setCustomCount] = useState("")
  const [difficulty, setDifficulty] = useState("MEDIUM")
  const [loading, setLoading] = useState(false)
  const [subjectsLoading, setSubjectsLoading] = useState(true)
  const [topicsLoading, setTopicsLoading] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login")
    if (status === "authenticated" && session?.user?.role !== "STUDENT") {
      router.replace("/unauthorized")
    }
  }, [status, session, router])

  useEffect(() => {
    fetch("/api/subjects")
      .then(r => r.json())
      .then(d => setSubjects(d.subjects ?? d ?? []))
      .catch(() => toast.error("Failed to load subjects"))
      .finally(() => setSubjectsLoading(false))
  }, [])

  const selectSubject = (s: Subject) => {
    setSelectedSubject(s)
    setSelectedTopicIds([])
    setTopics([])
    setTopicsLoading(true)
    fetch(`/api/student/mock-test/topics?subjectId=${s.id}`)
      .then(r => r.json())
      .then(d => setTopics(d.topics ?? []))
      .catch(() => toast.error("Failed to load topics"))
      .finally(() => setTopicsLoading(false))
  }

  const toggleTopic = (id: string) => {
    setSelectedTopicIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  const selectAll = () =>
    setSelectedTopicIds(topics.filter(t => t.mcqCount > 0).map(t => t.id))

  const clearAll = () => setSelectedTopicIds([])

  const totalAvailable = topics
    .filter(t => selectedTopicIds.includes(t.id))
    .reduce((s, t) => s + t.mcqCount, 0)

  const effectiveCount = Math.min(mcqCount, totalAvailable)

  const handleStart = async () => {
    if (!selectedSubject || selectedTopicIds.length === 0) {
      toast.error("Please select a subject and at least one topic")
      return
    }
    if (totalAvailable === 0) {
      toast.error("No MCQ questions available for selected topics")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/student/mock-test/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: selectedSubject.id,
          topicIds: selectedTopicIds,
          mcqCount,
          difficulty,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error ?? "Failed to create test")
        return
      }
      if (data.warningMessage) toast.warning(data.warningMessage)

      sessionStorage.setItem(
        `mocktest_${data.attemptId}`,
        JSON.stringify({
          questions: data.questions,
          totalQuestions: data.totalQuestions,
          durationMinutes: data.durationMinutes,
          subjectName: data.subjectName,
          topics: data.topics,
        })
      )
      router.push(`/student/mock-test/${data.attemptId}`)
    } catch {
      toast.error("Failed to start test. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (status === "loading" || subjectsLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-3" />
        <p className="text-slate-500">Loading...</p>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-100 rounded-xl">
            <BookOpen className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Practice Mock Test</h1>
            <p className="text-slate-500 text-sm mt-0.5">Test your knowledge and track your progress</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full">
          <Zap className="h-3.5 w-3.5 text-amber-500" />
          <span className="text-xs font-semibold text-amber-700">{session?.user?.points ?? 0} pts</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Config */}
        <div className="lg:col-span-2 space-y-6">

          {/* Step 1: Subject */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-base font-bold text-slate-900 mb-4">1. Choose Subject</h2>
            {subjects.length === 0 ? (
              <p className="text-slate-400 text-sm">No subjects available.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {subjects.map(s => (
                  <button
                    key={s.id}
                    onClick={() => selectSubject(s)}
                    className={`text-left p-4 rounded-xl border-2 transition-all ${
                      selectedSubject?.id === s.id
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
                    }`}
                  >
                    <p className="font-semibold text-slate-800">{s.name}</p>
                    {s.courseCode && (
                      <p className="text-xs text-slate-500 mt-0.5">{s.courseCode}</p>
                    )}
                    {s._count && (
                      <span className="mt-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-blue-100 text-blue-700">
                        {s._count.topics} topics
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Step 2: Topics */}
          {selectedSubject && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-slate-900">2. Choose Topics</h2>
                <div className="flex gap-2">
                  <button
                    onClick={selectAll}
                    className="text-xs text-blue-600 hover:underline font-medium"
                  >
                    Select All
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    onClick={clearAll}
                    className="text-xs text-slate-500 hover:underline font-medium"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              {topicsLoading ? (
                <div className="flex items-center gap-2 text-slate-400 text-sm py-4">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading topics...
                </div>
              ) : topics.length === 0 ? (
                <p className="text-slate-400 text-sm">No topics found for this subject.</p>
              ) : (
                <div className="space-y-2">
                  {topics.map(t => {
                    const hasQuestions = t.mcqCount > 0
                    const selected = selectedTopicIds.includes(t.id)
                    return (
                      <label
                        key={t.id}
                        className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors ${
                          !hasQuestions
                            ? "opacity-50 cursor-not-allowed"
                            : selected
                            ? "bg-blue-50 border border-blue-200"
                            : "hover:bg-slate-50 border border-transparent"
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={!hasQuestions}
                          checked={selected}
                          onChange={() => hasQuestions && toggleTopic(t.id)}
                          className="h-4 w-4 text-blue-600 rounded"
                        />
                        <span className="flex-1 text-sm font-medium text-slate-700">{t.name}</span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            t.mcqCount === 0
                              ? "bg-slate-100 text-slate-400"
                              : t.mcqCount >= 10
                              ? "bg-green-100 text-green-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {t.mcqCount} MCQs
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Settings */}
          {selectedSubject && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <h2 className="text-base font-bold text-slate-900">3. Test Settings</h2>

              {/* MCQ Count */}
              <div>
                <p className="text-sm font-medium text-slate-700 mb-3">How many questions?</p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {PRESET_COUNTS.map(n => (
                    <button
                      key={n}
                      onClick={() => { setMcqCount(n); setCustomCount("") }}
                      className={`px-4 py-1.5 rounded-full text-sm font-semibold border-2 transition-all ${
                        mcqCount === n && !customCount
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "border-slate-200 text-slate-600 hover:border-blue-400"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Custom (5–50):</span>
                  <input
                    type="number"
                    min={5}
                    max={50}
                    value={customCount}
                    placeholder="e.g. 25"
                    onChange={e => {
                      const v = e.target.value
                      setCustomCount(v)
                      const n = parseInt(v)
                      if (!isNaN(n) && n >= 5 && n <= 50) setMcqCount(n)
                    }}
                    className="w-24 px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
                  />
                </div>
              </div>

              {/* Difficulty */}
              <div>
                <p className="text-sm font-medium text-slate-700 mb-3">Difficulty Level</p>
                <div className="grid grid-cols-2 gap-3">
                  {DIFFICULTIES.map(d => (
                    <button
                      key={d.value}
                      onClick={() => setDifficulty(d.value)}
                      className={`p-3 rounded-xl border-2 text-left transition-all ${
                        difficulty === d.value
                          ? "bg-blue-50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                      style={
                        difficulty === d.value
                          ? { borderColor: d.color }
                          : {}
                      }
                    >
                      <p className="font-semibold text-sm text-slate-800">{d.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{d.sub}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Summary Sidebar */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Test Summary</h3>

            <div className="space-y-3">
              {[
                { label: "Subject", value: selectedSubject?.name ?? "Not selected" },
                { label: "Topics", value: `${selectedTopicIds.length} selected` },
                { label: "Questions", value: `${mcqCount} MCQs` },
                { label: "Difficulty", value: difficulty.charAt(0) + difficulty.slice(1).toLowerCase() },
                { label: "Duration", value: `~${mcqCount * 2} minutes` },
                { label: "Marks", value: `${mcqCount} (1 each)` },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">{row.label}</span>
                  <span className="font-semibold text-slate-800">{row.value}</span>
                </div>
              ))}
            </div>

            {selectedTopicIds.length > 0 && (
              <>
                <div className="border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                    Topic Availability
                  </p>
                  <div className="space-y-2">
                    {topics
                      .filter(t => selectedTopicIds.includes(t.id))
                      .map(t => (
                        <div key={t.id} className="flex items-center gap-2">
                          {t.mcqCount === 0 ? (
                            <AlertCircle className="h-3.5 w-3.5 text-red-500 flex-shrink-0" />
                          ) : t.mcqCount >= mcqCount ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-green-500 flex-shrink-0" />
                          ) : (
                            <AlertCircle className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
                          )}
                          <span className="text-xs text-slate-600 flex-1 truncate">{t.name}</span>
                          <span className="text-xs font-semibold text-slate-500">{t.mcqCount}</span>
                        </div>
                      ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-slate-500">Total available</span>
                    <span className="font-bold text-slate-800">{totalAvailable}</span>
                  </div>
                  {effectiveCount < mcqCount && totalAvailable > 0 && (
                    <p className="mt-2 text-xs text-amber-600 bg-amber-50 rounded-lg px-2 py-1.5">
                      Only {totalAvailable} questions available — test will have {effectiveCount} questions
                    </p>
                  )}
                </div>
              </>
            )}

            <button
              onClick={handleStart}
              disabled={
                loading ||
                !selectedSubject ||
                selectedTopicIds.length === 0 ||
                totalAvailable === 0
              }
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-green-600 hover:bg-green-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold transition-colors"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <BookOpen className="h-4 w-4" />
              )}
              {loading ? "Starting..." : "Start Mock Test"}
            </button>

            <p className="text-xs text-center text-slate-400 flex items-center justify-center gap-1">
              <Database className="h-3 w-3" />
              Practice only — results saved for tracking
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
