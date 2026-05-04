"use client"

import { useEffect, useState, useRef } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  FileText, Sparkles, Archive, Database, Loader2, CheckCircle,
  RotateCcw, BookOpen, Download, ShieldAlert,
} from "lucide-react"
import PageHeader from "@/components/ui/PageHeader"
import PaperEditor, { type EditorQuestion, type PaperDetails } from "@/components/teacher/PaperEditor"

type Subject = { id: string; name: string }
type Topic = { id: string; name: string; _count?: { questions: number } }
type Phase = "configure" | "edit" | "download"

const inpCls = "w-full h-11 rounded-lg border border-slate-200 bg-white text-sm px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
const selCls = "w-full h-11 rounded-lg border border-slate-200 bg-white text-sm px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
const numCls = "w-20 h-10 rounded-lg border border-slate-200 bg-white text-sm px-2 text-center focus:outline-none focus:ring-2 focus:ring-blue-500"

export default function GeneratePaperPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  // ── Configure phase state ──────────────────────────────────────────────────
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [subjectId, setSubjectId] = useState("")
  const [selectedTopics, setSelectedTopics] = useState<string[]>([])
  const [title, setTitle] = useState("")
  const [duration, setDuration] = useState(60)
  const [diff, setDiff] = useState("MIXED")
  const [mix, setMix] = useState({ db: 40, ai: 40, past: 20 })
  const [generating, setGenerating] = useState(false)
  const [mcqCount, setMcqCount] = useState(5)
  const [shortCount, setShortCount] = useState(3)
  const [longCount, setLongCount] = useState(2)
  const [mcqMarks, setMcqMarks] = useState(2)
  const [shortMarks, setShortMarks] = useState(5)
  const [longMarks, setLongMarks] = useState(10)

  // ── Phase management ───────────────────────────────────────────────────────
  const [phase, setPhase] = useState<Phase>("configure")
  const [generatedPaperId, setGeneratedPaperId] = useState<string | null>(null)
  const [editorQuestions, setEditorQuestions] = useState<EditorQuestion[]>([])
  const [paperDetails, setPaperDetails] = useState<PaperDetails | null>(null)
  const paperDeletedRef = useRef(false)

  // ── Download phase state ───────────────────────────────────────────────────
  const [isDownloading, setIsDownloading] = useState(false)
  const [questionPaperB64, setQuestionPaperB64] = useState<string | null>(null)
  const [answerKeyB64, setAnswerKeyB64] = useState<string | null>(null)
  const [downloadFilename, setDownloadFilename] = useState("")
  const [questionPaperDownloaded, setQuestionPaperDownloaded] = useState(false)
  const [answerKeyDownloaded, setAnswerKeyDownloaded] = useState(false)

  const totalQuestions = mcqCount + shortCount + longCount
  const totalMarks = mcqCount * mcqMarks + shortCount * shortMarks + longCount * longMarks
  const estimatedDuration = totalQuestions * 2
  const extraPoints = Math.floor(totalQuestions / 10)
  const totalCost = 5 + extraPoints
  const mixTotal = mix.db + mix.ai + mix.past

  // ── Auth guard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (status === "unauthenticated") { router.push("/login"); return }
    if (status === "authenticated" && session.user.role !== "TEACHER") { router.push("/unauthorized"); return }
    if (status === "authenticated") loadSubjects()
  }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Warn before unload if paper in flight ─────────────────────────────────
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if ((phase === "edit" || phase === "download") && generatedPaperId && !paperDeletedRef.current) {
        e.preventDefault()
        e.returnValue = "Your paper may not be saved. Are you sure you want to leave?"
      }
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [phase, generatedPaperId])

  // ── Auto-delete on unmount ─────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (generatedPaperId && !paperDeletedRef.current) {
        fetch(`/api/papers/${generatedPaperId}/download`, { method: "DELETE", keepalive: true }).catch(() => {})
      }
    }
  }, [generatedPaperId])

  const loadSubjects = async () => {
    try {
      const res = await fetch("/api/subjects")
      const d = await res.json()
      if (d.subjects) setSubjects(d.subjects)
    } catch { toast.error("Failed to load subjects") }
  }

  const handleSubjectChange = async (id: string) => {
    setSubjectId(id); setTopics([]); setSelectedTopics([])
    if (!id) return
    try {
      const res = await fetch(`/api/topics?subjectId=${id}`)
      const d = await res.json()
      if (d.topics) setTopics(d.topics)
    } catch { toast.error("Failed to load topics") }
  }

  const toggleTopic = (id: string) =>
    setSelectedTopics(prev => prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id])

  const toggleAll = () =>
    setSelectedTopics(selectedTopics.length === topics.length ? [] : topics.map(t => t.id))

  const handleMixChange = (key: "db" | "ai" | "past", val: number) => {
    setMix(prev => {
      if (key === "db") return { db: val, ai: prev.ai, past: Math.max(0, Math.min(100, 100 - val - prev.ai)) }
      if (key === "ai") return { db: prev.db, ai: val, past: Math.max(0, Math.min(100, 100 - prev.db - val)) }
      return { db: prev.db, ai: Math.max(0, Math.min(100, 100 - prev.db - val)), past: val }
    })
  }

  // ── Phase 1 → Phase 2: Generate questions ─────────────────────────────────
  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subjectId) { toast.error("Please select a subject"); return }
    if (selectedTopics.length === 0) { toast.error("Please select at least one topic"); return }
    if (mixTotal !== 100) { toast.error("Mix percentages must add up to exactly 100%"); return }
    if (totalQuestions === 0) { toast.error("Add at least 1 question"); return }
    if ((session?.user?.points ?? 0) < totalCost) { toast.error(`Insufficient points. Need ${totalCost} pts`); return }

    setGenerating(true)
    try {
      const res = await fetch("/api/papers/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(), subjectId, topicIds: selectedTopics,
          totalQuestions, totalMarks, durationMinutes: duration,
          difficulty: diff,
          mixDbPercentage: mix.db, mixAiPercentage: mix.ai, mixPastPaperPercentage: mix.past,
          questionTypeDistribution: {
            mcq: { count: mcqCount, marksEach: mcqMarks },
            short: { count: shortCount, marksEach: shortMarks },
            long: { count: longCount, marksEach: longMarks },
          },
        }),
      })
      const d = await res.json()
      if (!res.ok) { toast.error(d.error || "Failed to generate paper"); return }

      setGeneratedPaperId(d.paperId)
      setEditorQuestions(d.questions)
      setPaperDetails(d.paperDetails)
      paperDeletedRef.current = false
      setPhase("edit")
      toast.success("Questions ready! Review and edit before downloading.")
    } catch { toast.error("Failed to generate paper") }
    finally { setGenerating(false) }
  }

  // ── Phase 2 → Phase 3: Generate PDFs ──────────────────────────────────────
  const handleEditorDownload = async (editedQuestions: EditorQuestion[]) => {
    if (!generatedPaperId || !paperDetails) return
    setIsDownloading(true)
    try {
      const res = await fetch(`/api/papers/${generatedPaperId}/generate-pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: editedQuestions, paperDetails }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || "Failed to generate PDF"); return }

      paperDeletedRef.current = true // generate-pdf route deletes from DB
      setQuestionPaperB64(data.questionPaperBase64)
      setAnswerKeyB64(data.answerKeyBase64)
      setDownloadFilename(data.filename)
      setPhase("download")
    } catch { toast.error("Failed to generate PDF") }
    finally { setIsDownloading(false) }
  }

  // ── Phase 2 cancel: delete paper and go back ──────────────────────────────
  const handleEditorCancel = async () => {
    if (generatedPaperId && !paperDeletedRef.current) {
      await fetch(`/api/papers/${generatedPaperId}/download`, { method: "DELETE" }).catch(() => {})
      paperDeletedRef.current = true
    }
    resetAll()
  }

  const resetAll = () => {
    setPhase("configure")
    setGeneratedPaperId(null)
    setEditorQuestions([])
    setPaperDetails(null)
    paperDeletedRef.current = false
    setQuestionPaperB64(null)
    setAnswerKeyB64(null)
    setDownloadFilename("")
    setQuestionPaperDownloaded(false)
    setAnswerKeyDownloaded(false)
    setTitle(""); setSubjectId(""); setTopics([]); setSelectedTopics([])
    setDuration(60); setDiff("MIXED"); setMix({ db: 40, ai: 40, past: 20 })
    setMcqCount(5); setShortCount(3); setLongCount(2)
    setMcqMarks(2); setShortMarks(5); setLongMarks(10)
  }

  const downloadFile = (b64: string, filename: string) => {
    const link = document.createElement("a")
    link.href = b64
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (status === "loading") {
    return <div className="max-w-4xl mx-auto px-4 py-8"><div className="animate-pulse bg-slate-200 h-96 rounded-xl" /></div>
  }
  if (!session) return null

  // ── PHASE 2: Editor ────────────────────────────────────────────────────────
  if (phase === "edit" && paperDetails) {
    return (
      <PaperEditor
        paperId={generatedPaperId!}
        initialQuestions={editorQuestions}
        paperDetails={paperDetails}
        onDownload={handleEditorDownload}
        onCancel={handleEditorCancel}
        isDownloading={isDownloading}
      />
    )
  }

  // ── PHASE 3: Download ──────────────────────────────────────────────────────
  if (phase === "download") {
    const bothDownloaded = questionPaperDownloaded && answerKeyDownloaded
    const finalMarks = editorQuestions.reduce((s, q) => s + q.marks, 0)

    return (
      <div className="max-w-2xl mx-auto px-4 py-10 space-y-5">
        <div className="text-center space-y-2">
          <div className="h-16 w-16 rounded-full bg-green-50 flex items-center justify-center mx-auto">
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Paper Ready to Download</h2>
          <p className="text-slate-500 text-sm">{paperDetails?.title}</p>
          <div className="flex items-center justify-center gap-3 text-sm text-slate-600 pt-1">
            <span><b>{editorQuestions.length}</b> questions</span>
            <span className="text-slate-300">|</span>
            <span><b>{finalMarks}</b> marks</span>
            <span className="text-slate-300">|</span>
            <span><b>{paperDetails?.durationMinutes}</b> mins</span>
          </div>
        </div>

        {/* Warning box */}
        <div className="bg-red-50 border-2 border-red-300 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-red-700 font-bold">
            <ShieldAlert className="h-5 w-5 flex-shrink-0" />
            IMPORTANT — Download Both Files Now
          </div>
          <ul className="text-sm text-red-700 space-y-1 list-disc list-inside">
            <li>This paper is <strong>NOT saved</strong> in the database</li>
            <li>Students <strong>cannot</strong> access this paper</li>
            <li>After you leave this page, you <strong>cannot re-download</strong></li>
            <li>Print and store safely</li>
          </ul>
        </div>

        {!bothDownloaded ? (
          <div className="space-y-3">
            <button
              onClick={() => {
                downloadFile(questionPaperB64!, downloadFilename)
                setQuestionPaperDownloaded(true)
                toast.success("Question paper downloaded!")
              }}
              className={`w-full flex items-center justify-center gap-3 h-14 rounded-xl font-bold text-base transition-colors ${
                questionPaperDownloaded
                  ? "bg-green-100 text-green-700 border-2 border-green-300"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              }`}
            >
              <Download className="h-5 w-5" />
              {questionPaperDownloaded ? "✓ Question Paper Downloaded" : "Download Question Paper (PDF)"}
            </button>
            <button
              onClick={() => {
                downloadFile(answerKeyB64!, "ANSWER_KEY_" + downloadFilename)
                setAnswerKeyDownloaded(true)
                toast.success("Answer key downloaded!")
              }}
              className={`w-full flex items-center justify-center gap-3 h-14 rounded-xl font-bold text-base transition-colors ${
                answerKeyDownloaded
                  ? "bg-green-100 text-green-700 border-2 border-green-300"
                  : "bg-red-600 hover:bg-red-700 text-white"
              }`}
            >
              <Download className="h-5 w-5" />
              {answerKeyDownloaded ? "✓ Answer Key Downloaded" : "Download Answer Key (PDF) — Confidential"}
            </button>
          </div>
        ) : (
          <div className="bg-green-50 border border-green-200 rounded-xl p-5 text-center space-y-3">
            <CheckCircle className="h-8 w-8 text-green-500 mx-auto" />
            <p className="font-semibold text-green-800">Both files downloaded successfully.</p>
            <p className="text-sm text-green-700">
              Paper has been permanently deleted from the database.
              Students cannot access this exam paper.
            </p>
            <button
              onClick={resetAll}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm transition-colors"
            >
              <RotateCcw className="h-4 w-4" />Generate Another Paper
            </button>
          </div>
        )}
      </div>
    )
  }

  // ── PHASE 1: Configure ─────────────────────────────────────────────────────
  const insufficientPoints = (session.user.points ?? 0) < totalCost

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <PageHeader
        title="Generate Question Paper"
        description="Use the Mix Module to blend questions from multiple sources"
        breadcrumbs={[{ label: "Teacher", href: "/teacher" }, { label: "Generate Paper" }]}
      />

      <form onSubmit={handleGenerate} className="space-y-6">

        {/* Section 1: Paper Details */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-500" />Paper Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-sm font-medium text-gray-700">Paper Title <span className="text-red-500">*</span></label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} required
                placeholder="e.g. Mid-Term Exam 2026 — Data Structures" className={inpCls} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Subject <span className="text-red-500">*</span></label>
              <select value={subjectId} onChange={e => handleSubjectChange(e.target.value)} required className={selCls}>
                <option value="">Select subject…</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Difficulty</label>
              <select value={diff} onChange={e => setDiff(e.target.value)} className={selCls}>
                <option value="MIXED">Mixed</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Duration (minutes)</label>
              <input type="number" value={duration} onChange={e => setDuration(Number(e.target.value))}
                min={30} max={180} required className={inpCls} />
            </div>
          </div>
        </div>

        {/* Section 2: Question Type Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-indigo-500" />Question Type Distribution
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">Define how many of each question type to include</p>
          </div>

          {[
            { label: "MCQ", sub: "Auto-graded", color: "blue", count: mcqCount, setCount: setMcqCount, marks: mcqMarks, setMarks: setMcqMarks },
            { label: "SHORT", sub: "Manual grading", color: "amber", count: shortCount, setCount: setShortCount, marks: shortMarks, setMarks: setShortMarks },
            { label: "LONG", sub: "Manual grading", color: "purple", count: longCount, setCount: setLongCount, marks: longMarks, setMarks: setLongMarks },
          ].map(row => (
            <div key={row.label} className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-lg border border-${row.color}-100 bg-${row.color}-50/40`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-${row.color}-100 text-${row.color}-700`}>{row.label}</span>
                  <span className="text-sm font-medium text-gray-900">
                    {row.label === "MCQ" ? "Multiple Choice Questions" : row.label === "SHORT" ? "Short Answer Questions" : "Long Answer Questions"}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{row.sub}</p>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="space-y-1 text-center">
                  <p className="text-xs text-slate-500">Count</p>
                  <input type="number" value={row.count} onChange={e => row.setCount(Math.max(0, Math.min(50, Number(e.target.value))))} min={0} max={50} className={numCls} />
                </div>
                <div className="space-y-1 text-center">
                  <p className="text-xs text-slate-500">Marks each</p>
                  <input type="number" value={row.marks} onChange={e => row.setMarks(Math.max(1, Math.min(20, Number(e.target.value))))} min={1} max={20} className={numCls} />
                </div>
                <span className={`h-10 flex items-center px-3 rounded-lg bg-${row.color}-100 text-${row.color}-700 text-sm font-semibold whitespace-nowrap`}>
                  {row.count * row.marks} marks
                </span>
              </div>
            </div>
          ))}

          {totalQuestions === 0 ? (
            <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600 font-medium">
              ✗ Add at least 1 question to continue
            </div>
          ) : (
            <div className="px-4 py-3 bg-slate-100 rounded-lg text-sm text-slate-600">
              Total Questions: <span className="text-gray-900 font-bold">{totalQuestions}</span>
              <span className="mx-2 text-slate-300">|</span>
              Total Marks: <span className="text-gray-900 font-bold">{totalMarks}</span>
              <span className="mx-2 text-slate-300">|</span>
              Est. Duration: <span className="text-gray-900 font-bold">{estimatedDuration} mins</span>
            </div>
          )}
        </div>

        {/* Section 3: Topic Selection */}
        {topics.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Select Topics to Include</h2>
              <button type="button" onClick={toggleAll} className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                {selectedTopics.length === topics.length ? "Deselect All" : "Select All"}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {topics.map(t => (
                <label key={t.id} className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${selectedTopics.includes(t.id) ? "border-blue-500 bg-blue-50" : "border-slate-200 hover:border-slate-300"}`}>
                  <input type="checkbox" checked={selectedTopics.includes(t.id)} onChange={() => toggleTopic(t.id)} className="h-4 w-4 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{t.name}</p>
                    {t._count && <p className="text-xs text-slate-400">{t._count.questions} questions</p>}
                  </div>
                </label>
              ))}
            </div>
            {selectedTopics.length === 0 && (
              <p className="text-sm text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">⚠ Select at least one topic</p>
            )}
          </div>
        )}

        {/* Section 4: Mix Module */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-500" />Question Source Mix
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">Percentages must add up to exactly 100%</p>
          </div>

          {[
            { key: "db" as const, icon: Database, label: "From Question Bank", hex: "#2563eb", val: mix.db },
            { key: "ai" as const, icon: Sparkles, label: "Auto Generated", hex: "#7c3aed", val: mix.ai },
            { key: "past" as const, icon: Archive, label: "From Past Papers", hex: "#d97706", val: mix.past },
          ].map(s => (
            <div key={s.key} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <s.icon className="h-4 w-4" style={{ color: s.hex }} />
                  <span className="text-sm font-medium text-gray-700">{s.label}</span>
                </div>
                <span className="text-sm font-bold w-10 text-right" style={{ color: s.hex }}>{s.val}%</span>
              </div>
              <div className="relative w-full">
                <input
                  type="range"
                  min={0} max={100} step={5}
                  value={s.val}
                  onChange={e => handleMixChange(s.key, Number(e.target.value))}
                  className="w-full rounded-lg appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, ${s.hex} ${s.val}%, #e2e8f0 ${s.val}%)`,
                    accentColor: s.hex,
                  }}
                />
              </div>
              <p className="text-xs text-slate-400">~{Math.round(totalQuestions * s.val / 100)} questions</p>
            </div>
          ))}

          <div className="space-y-2 pt-1">
            <div className="h-3 bg-slate-100 rounded-full overflow-hidden flex">
              <div className="bg-blue-500 transition-all" style={{ width: `${mix.db}%` }} />
              <div className="bg-purple-500 transition-all" style={{ width: `${mix.ai}%` }} />
              <div className="bg-amber-500 transition-all" style={{ width: `${mix.past}%` }} />
            </div>
            <div className={`flex items-center gap-2 text-sm font-semibold px-3 py-2 rounded-lg ${mixTotal === 100 ? "bg-green-50 text-green-700" : mixTotal < 100 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"}`}>
              {mixTotal === 100 ? "✓ Perfect mix — 100%" : mixTotal < 100 ? `⚠ ${100 - mixTotal}% remaining` : `✗ Over by ${mixTotal - 100}%`}
            </div>
          </div>
        </div>

        {/* Section 5: Cost */}
        <div className={`bg-white border rounded-xl p-5 ${insufficientPoints ? "border-red-300 bg-red-50" : "border-slate-200"}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-gray-900">Cost Preview</p>
              <p className="text-sm text-slate-500 mt-0.5">5 base + {extraPoints} for {totalQuestions} questions = {totalCost} pts</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-blue-600">{totalCost} pts</p>
              <p className={`text-xs mt-0.5 ${insufficientPoints ? "text-red-600 font-semibold" : "text-slate-400"}`}>
                Balance: {session.user.points} pts
              </p>
            </div>
          </div>
          {insufficientPoints && (
            <p className="mt-3 text-sm text-red-600 bg-red-100 px-3 py-2 rounded-lg">
              ⚠ Insufficient points. Need {totalCost} pts.
            </p>
          )}
        </div>

        <button type="submit"
          disabled={generating || mixTotal !== 100 || insufficientPoints || selectedTopics.length === 0 || totalQuestions === 0}
          className="w-full h-14 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 transition-colors shadow-sm">
          {generating
            ? <><Loader2 className="h-5 w-5 animate-spin" />Generating Questions — this may take 10–30 seconds…</>
            : <><Sparkles className="h-5 w-5" />Generate Paper with Mix Module</>
          }
        </button>
        {generating && <p className="text-center text-sm text-slate-500">Processing your request and generating questions. Please wait…</p>}
      </form>
    </div>
  )
}
