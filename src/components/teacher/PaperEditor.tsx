"use client"

import { useState } from "react"
import {
  ArrowUp, ArrowDown, RefreshCw, Trash2, Plus,
  GripVertical, Edit, Loader2, CheckCircle, X,
} from "lucide-react"
import { toast } from "sonner"

export interface EditorQuestion {
  id: string
  sequenceNumber: number
  text: string
  type: "MCQ" | "SHORT_ANSWER" | "LONG_ANSWER"
  difficulty: string
  marks: number
  source: string
  topicId: string
  topicName: string
  options: { optionText: string; isCorrect: boolean; sequence: number }[]
  correctAnswer: string
  isCustom: boolean
}

export interface PaperDetails {
  id: string
  title: string
  subjectId: string
  subjectName: string
  totalMarks: number
  durationMinutes: number
  totalQuestions: number
  mixDbPercentage: number
  mixAiPercentage: number
  mixPastPaperPercentage: number
}

interface PaperEditorProps {
  paperId: string
  initialQuestions: EditorQuestion[]
  paperDetails: PaperDetails
  onDownload: (questions: EditorQuestion[]) => void
  onCancel: () => void
  isDownloading?: boolean
}

const TYPE_BADGE: Record<string, string> = {
  MCQ: "bg-blue-100 text-blue-700",
  SHORT_ANSWER: "bg-amber-100 text-amber-700",
  LONG_ANSWER: "bg-purple-100 text-purple-700",
}
const TYPE_LABEL: Record<string, string> = {
  MCQ: "MCQ", SHORT_ANSWER: "Short", LONG_ANSWER: "Long",
}
const SOURCE_BADGE: Record<string, string> = {
  DATABASE: "bg-slate-100 text-slate-600",
  AI_GENERATED: "bg-purple-100 text-purple-600",
  PAST_PAPER: "bg-amber-100 text-amber-600",
  CUSTOM: "bg-green-100 text-green-700",
}
const SOURCE_LABEL: Record<string, string> = {
  DATABASE: "DB", AI_GENERATED: "AI", PAST_PAPER: "Past", CUSTOM: "Custom",
}

const emptyCustom = () => ({
  text: "",
  type: "MCQ" as "MCQ" | "SHORT_ANSWER" | "LONG_ANSWER",
  marks: 1,
  options: [
    { optionText: "", isCorrect: true, sequence: 1 },
    { optionText: "", isCorrect: false, sequence: 2 },
    { optionText: "", isCorrect: false, sequence: 3 },
    { optionText: "", isCorrect: false, sequence: 4 },
  ],
  correctAnswer: "",
})

export default function PaperEditor({
  initialQuestions,
  paperDetails,
  onDownload,
  onCancel,
  isDownloading = false,
}: PaperEditorProps) {
  const [questions, setQuestions] = useState<EditorQuestion[]>(initialQuestions)
  const [showAddCustom, setShowAddCustom] = useState(false)
  const [customQ, setCustomQ] = useState(emptyCustom())
  const [replacingId, setReplacingId] = useState<string | null>(null)
  const [replacements, setReplacements] = useState<EditorQuestion[]>([])
  const [loadingReplacements, setLoadingReplacements] = useState(false)
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  const totalMarks = questions.reduce((s, q) => s + q.marks, 0)

  // ── Move Up / Down ────────────────────────────────────────────────────────
  const move = (index: number, dir: "up" | "down") => {
    const swap = dir === "up" ? index - 1 : index + 1
    const newQ = [...questions]
    ;[newQ[index], newQ[swap]] = [newQ[swap], newQ[index]]
    setQuestions(newQ.map((q, i) => ({ ...q, sequenceNumber: i + 1 })))
  }

  // ── Remove ────────────────────────────────────────────────────────────────
  const remove = (id: string) => {
    const remaining = questions.filter(q => q.id !== id)
    setQuestions(remaining.map((q, i) => ({ ...q, sequenceNumber: i + 1 })))
    setConfirmRemoveId(null)
    toast.success(`Question removed. ${remaining.length} question${remaining.length !== 1 ? "s" : ""} remaining.`)
  }

  // ── Replace ───────────────────────────────────────────────────────────────
  const startReplace = async (q: EditorQuestion) => {
    if (replacingId === q.id) { setReplacingId(null); return }
    setReplacingId(q.id)
    setReplacements([])
    setLoadingReplacements(true)
    try {
      const params = new URLSearchParams({ isApproved: "true", type: q.type })
      if (q.topicId) params.set("topicId", q.topicId)
      const res = await fetch(`/api/questions?${params}`)
      const data = await res.json()
      const excludeIds = new Set(questions.map(eq => eq.id))
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const opts = (data.questions ?? []).filter((r: any) => !excludeIds.has(r.id)).map((r: any) => ({
        id: r.id,
        sequenceNumber: 0,
        text: r.text,
        type: r.type,
        difficulty: r.difficulty,
        marks: r.marks,
        source: r.source ?? "DATABASE",
        topicId: r.topic?.id ?? "",
        topicName: r.topic?.name ?? "",
        options: r.options ?? [],
        correctAnswer: r.correctAnswer ?? "",
        isCustom: false,
      }))
      setReplacements(opts)
    } catch {
      toast.error("Failed to load replacement questions")
    } finally {
      setLoadingReplacements(false)
    }
  }

  const applyReplacement = (original: EditorQuestion, replacement: EditorQuestion) => {
    setQuestions(prev =>
      prev.map(q =>
        q.id === original.id
          ? { ...replacement, sequenceNumber: q.sequenceNumber, marks: q.marks }
          : q
      )
    )
    setReplacingId(null)
    toast.success("Question replaced!")
  }

  // ── Drag & Drop ───────────────────────────────────────────────────────────
  const onDragStart = (e: React.DragEvent, index: number) => {
    setDragIndex(index)
    e.dataTransfer.effectAllowed = "move"
  }
  const onDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    setDragOverIndex(index)
  }
  const onDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault()
    if (dragIndex === null || dragIndex === dropIndex) {
      setDragIndex(null); setDragOverIndex(null); return
    }
    const newQ = [...questions]
    const [dragged] = newQ.splice(dragIndex, 1)
    newQ.splice(dropIndex, 0, dragged)
    setQuestions(newQ.map((q, i) => ({ ...q, sequenceNumber: i + 1 })))
    setDragIndex(null); setDragOverIndex(null)
  }
  const onDragEnd = () => { setDragIndex(null); setDragOverIndex(null) }

  // ── Add Custom ────────────────────────────────────────────────────────────
  const handleAddCustom = () => {
    if (customQ.text.trim().length < 10) { toast.error("Question text must be at least 10 characters"); return }
    if (customQ.type === "MCQ") {
      if (customQ.options.some(o => !o.optionText.trim())) { toast.error("All 4 options are required"); return }
      if (!customQ.options.some(o => o.isCorrect)) { toast.error("Mark one option as correct"); return }
    }
    if (customQ.marks < 1 || customQ.marks > 20) { toast.error("Marks must be between 1 and 20"); return }

    setQuestions(prev => [...prev, {
      id: `custom_${Date.now()}`,
      sequenceNumber: prev.length + 1,
      text: customQ.text.trim(),
      type: customQ.type,
      difficulty: "MEDIUM",
      marks: customQ.marks,
      source: "CUSTOM",
      topicId: "",
      topicName: "Custom",
      options: customQ.type === "MCQ" ? customQ.options.map((o, i) => ({ ...o, sequence: i + 1 })) : [],
      correctAnswer: customQ.correctAnswer,
      isCustom: true,
    }])
    setCustomQ(emptyCustom())
    setShowAddCustom(false)
    toast.success("Custom question added!")
  }

  const setCustomOption = (index: number, text: string) =>
    setCustomQ(prev => ({ ...prev, options: prev.options.map((o, i) => i === index ? { ...o, optionText: text } : o) }))

  const setCorrectOption = (index: number) =>
    setCustomQ(prev => ({ ...prev, options: prev.options.map((o, i) => ({ ...o, isCorrect: i === index })) }))

  return (
    <div className="max-w-4xl mx-auto px-4 pb-32">
      {/* ── Header ── */}
      <div className="py-6 space-y-3">
        <div className="flex items-center gap-2">
          <Edit className="h-5 w-5 text-blue-600" />
          <h1 className="text-xl font-bold text-gray-900">Review &amp; Edit Paper</h1>
        </div>
        <p className="text-sm text-slate-500">
          Review generated questions. Remove, replace, reorder by dragging, or add your own.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 bg-slate-100 rounded-full text-sm font-medium text-slate-700">
            {questions.length} Questions
          </span>
          <span className="px-3 py-1 bg-slate-100 rounded-full text-sm font-medium text-slate-700">
            {totalMarks} Marks
          </span>
          <span className="px-3 py-1 bg-slate-100 rounded-full text-sm font-medium text-slate-700">
            {paperDetails.durationMinutes} mins
          </span>
          <span className="px-3 py-1 bg-amber-50 border border-amber-200 rounded-full text-xs font-medium text-amber-700">
            ⚠ Paper deletes from DB when you download
          </span>
        </div>
      </div>

      {/* ── Question Cards ── */}
      <div className="space-y-3">
        {questions.map((q, index) => {
          const sectionIdx = questions.slice(0, index).filter(prev => prev.type === q.type).length
          const prefix = q.type === "MCQ" ? "A" : q.type === "SHORT_ANSWER" ? "B" : "C"
          const qLabel = `${prefix}${sectionIdx + 1}`

          return (
            <div
              key={q.id}
              draggable
              onDragStart={e => onDragStart(e, index)}
              onDragOver={e => onDragOver(e, index)}
              onDrop={e => onDrop(e, index)}
              onDragEnd={onDragEnd}
              className={`bg-white border rounded-xl transition-all select-none ${
                dragIndex === index ? "opacity-50 scale-[0.99]" : ""
              } ${
                dragOverIndex === index && dragIndex !== index
                  ? "border-blue-400 shadow-md ring-2 ring-blue-200"
                  : "border-slate-200"
              }`}
            >
              <div className="flex items-start gap-3 p-4">
                {/* Drag handle + label */}
                <div className="flex flex-col items-center gap-1.5 flex-shrink-0 pt-0.5">
                  <GripVertical className="h-4 w-4 text-slate-300 cursor-grab active:cursor-grabbing" />
                  <div className="h-7 w-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                    {qLabel}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${TYPE_BADGE[q.type]}`}>
                      {TYPE_LABEL[q.type]}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${SOURCE_BADGE[q.source] ?? "bg-slate-100 text-slate-600"}`}>
                      {SOURCE_LABEL[q.source] ?? q.source}
                    </span>
                    {q.topicName && (
                      <span className="text-xs text-slate-400">{q.topicName}</span>
                    )}
                    <span className="text-xs font-medium text-slate-500 ml-auto flex-shrink-0">
                      {q.marks} mark{q.marks !== 1 ? "s" : ""}
                    </span>
                  </div>

                  <p className="text-sm text-gray-900 leading-relaxed">{q.text}</p>

                  {q.type === "MCQ" && q.options.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                      {q.options.map((opt, oi) => {
                        const lbl = ["a", "b", "c", "d"][oi] ?? String(oi + 1)
                        return (
                          <div
                            key={oi}
                            className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs ${
                              opt.isCorrect
                                ? "bg-green-50 border border-green-200 text-green-700 font-medium"
                                : "text-slate-500"
                            }`}
                          >
                            <span className="font-medium">({lbl})</span>
                            <span className="flex-1 min-w-0">{opt.optionText}</span>
                            {opt.isCorrect && <CheckCircle className="h-3 w-3 flex-shrink-0" />}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex flex-col gap-1 flex-shrink-0">
                  <button
                    onClick={() => move(index, "up")}
                    disabled={index === 0}
                    title="Move up"
                    className="h-7 w-7 rounded-md border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => move(index, "down")}
                    disabled={index === questions.length - 1}
                    title="Move down"
                    className="h-7 w-7 rounded-md border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => startReplace(q)}
                    disabled={q.isCustom}
                    title={q.isCustom ? "Cannot replace custom questions" : "Replace with another question"}
                    className={`h-7 w-7 rounded-md border flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
                      replacingId === q.id
                        ? "border-blue-400 bg-blue-50 text-blue-600"
                        : "border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50"
                    }`}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setConfirmRemoveId(q.id)}
                    title="Remove question"
                    className="h-7 w-7 rounded-md border border-slate-200 flex items-center justify-center text-slate-400 hover:text-red-600 hover:border-red-300 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Remove confirmation */}
              {confirmRemoveId === q.id && (
                <div className="border-t border-red-100 bg-red-50 rounded-b-xl px-4 py-3 flex items-center justify-between gap-3">
                  <p className="text-sm text-red-700 font-medium">
                    Remove this question? ({q.marks} mark{q.marks !== 1 ? "s" : ""} deducted)
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setConfirmRemoveId(null)}
                      className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-white transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => remove(q.id)}
                      className="px-3 py-1.5 text-xs font-bold bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}

              {/* Replace panel */}
              {replacingId === q.id && (
                <div className="border-t border-blue-100 bg-blue-50/40 rounded-b-xl px-4 py-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-blue-800">
                      Select replacement ({TYPE_LABEL[q.type]})
                    </p>
                    <button onClick={() => setReplacingId(null)} className="text-slate-400 hover:text-slate-600">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {loadingReplacements ? (
                    <div className="flex items-center gap-2 text-sm text-slate-500 py-2">
                      <Loader2 className="h-4 w-4 animate-spin" />Loading alternatives…
                    </div>
                  ) : replacements.length === 0 ? (
                    <p className="text-sm text-slate-500 py-1">No alternatives found for this topic/type.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                      {replacements.map(r => (
                        <button
                          key={r.id}
                          onClick={() => applyReplacement(q, r)}
                          className="w-full text-left px-3 py-2 rounded-lg bg-white border border-blue-200 hover:border-blue-400 hover:bg-blue-50 text-sm text-gray-800 transition-colors"
                        >
                          <p className="line-clamp-2">{r.text}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* ── Add Custom Question ── */}
      <div className="mt-4">
        {!showAddCustom ? (
          <button
            onClick={() => setShowAddCustom(true)}
            className="w-full h-12 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/30 text-sm font-medium text-slate-500 hover:text-blue-600 flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Your Own Question
          </button>
        ) : (
          <div className="bg-white border-2 border-blue-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Add Custom Question</h3>
              <button
                onClick={() => { setShowAddCustom(false); setCustomQ(emptyCustom()) }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-700">Question Type</label>
                <select
                  value={customQ.type}
                  onChange={e => setCustomQ(prev => ({ ...prev, type: e.target.value as "MCQ" | "SHORT_ANSWER" | "LONG_ANSWER" }))}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white text-sm px-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="MCQ">MCQ</option>
                  <option value="SHORT_ANSWER">Short Answer</option>
                  <option value="LONG_ANSWER">Long Answer</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-700">Marks (1–20)</label>
                <input
                  type="number" min={1} max={20}
                  value={customQ.marks}
                  onChange={e => setCustomQ(prev => ({ ...prev, marks: Math.max(1, Math.min(20, Number(e.target.value))) }))}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-white text-sm px-2 text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-700">
                Question Text <span className="text-red-500">*</span>
              </label>
              <textarea
                value={customQ.text}
                onChange={e => setCustomQ(prev => ({ ...prev, text: e.target.value }))}
                placeholder="Type your question here… (min 10 characters)"
                rows={3}
                className="w-full rounded-lg border border-slate-200 bg-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            {customQ.type === "MCQ" && (
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-700">
                  Options — click radio button to mark correct answer
                </label>
                {customQ.options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctCustomOption"
                      checked={opt.isCorrect}
                      onChange={() => setCorrectOption(i)}
                      className="h-4 w-4 text-green-600 flex-shrink-0"
                    />
                    <span className="text-xs font-medium text-slate-500 w-6">
                      ({["A", "B", "C", "D"][i]})
                    </span>
                    <input
                      type="text"
                      value={opt.optionText}
                      onChange={e => setCustomOption(i, e.target.value)}
                      placeholder={`Option ${["A", "B", "C", "D"][i]}`}
                      className="flex-1 h-8 rounded-lg border border-slate-200 bg-white text-sm px-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ))}
              </div>
            )}

            {(customQ.type === "SHORT_ANSWER" || customQ.type === "LONG_ANSWER") && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-700">
                  Answer / Key Points{" "}
                  <span className="text-slate-400 font-normal">(optional — used in answer key)</span>
                </label>
                <textarea
                  value={customQ.correctAnswer}
                  onChange={e => setCustomQ(prev => ({ ...prev, correctAnswer: e.target.value }))}
                  placeholder="Expected answer or key points…"
                  rows={2}
                  className="w-full rounded-lg border border-slate-200 bg-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                onClick={handleAddCustom}
                className="flex-1 h-10 rounded-lg bg-green-600 hover:bg-green-700 text-white font-semibold text-sm transition-colors"
              >
                Add to Paper
              </button>
              <button
                onClick={() => { setShowAddCustom(false); setCustomQ(emptyCustom()) }}
                className="px-4 h-10 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Sticky Bottom Action Bar ── */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="text-sm text-slate-600">
            <span className="font-semibold text-gray-900">{questions.length}</span>{" "}
            question{questions.length !== 1 ? "s" : ""}
            <span className="mx-2 text-slate-300">|</span>
            <span className="font-semibold text-gray-900">{totalMarks}</span> total marks
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onCancel}
              disabled={isDownloading}
              className="px-4 h-10 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => onDownload(questions)}
              disabled={isDownloading || questions.length === 0}
              className="px-5 h-10 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-50 flex items-center gap-2 transition-colors"
            >
              {isDownloading
                ? <><Loader2 className="h-4 w-4 animate-spin" />Generating PDF…</>
                : "Download Paper"
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
