"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Search, Shield, CheckCircle, XCircle, Loader2, BookOpen, Sparkles } from "lucide-react"
import { toast } from "sonner"
import PageHeader from "@/components/ui/PageHeader"

interface Question {
  id: string
  text: string
  type: string
  difficulty: string
  marks: number
  isApproved: boolean
  approvalNotes: string | null
  createdAt: string
  topic: { id: string; name: string; subject: { id: string; name: string } }
  teacher: { id: string; name: string; email: string }
}

interface ValidationResult {
  isDuplicate: boolean
  similarityScore: number
  feedback: string
  similarQuestions?: string[]
}

function difficultyColor(d: string) {
  switch (d) {
    case "EASY":   return "bg-green-100 text-green-700"
    case "MEDIUM": return "bg-amber-100 text-amber-700"
    default:       return "bg-red-100 text-red-700"
  }
}

export default function AdminQuestionsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [rejectDialog, setRejectDialog] = useState<Question | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [actionId, setActionId] = useState<string | null>(null)
  const [aiResults, setAiResults] = useState<Record<string, ValidationResult>>({})
  const [aiChecking, setAiChecking] = useState<string | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login")
    if (status === "authenticated" && session?.user?.role !== "ADMIN") router.replace("/unauthorized")
  }, [status, session, router])

  useEffect(() => {
    if (status !== "authenticated") return
    fetch("/api/questions?isApproved=false")
      .then((r) => r.json())
      .then((d) => setQuestions(d.questions ?? []))
      .catch(() => toast.error("Failed to load questions"))
      .finally(() => setLoading(false))
  }, [status])

  async function handleApprove(q: Question, approved: boolean, notes?: string) {
    setActionId(q.id)
    try {
      const res = await fetch(`/api/questions/${q.id}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved, notes }),
      })
      if (!res.ok) { toast.error("Action failed"); return }
      setQuestions((prev) => prev.filter((x) => x.id !== q.id))
      toast.success(approved ? "Question approved" : "Question rejected")
      setRejectDialog(null)
      setRejectReason("")
    } catch {
      toast.error("Network error")
    } finally {
      setActionId(null)
    }
  }

  async function aiCheck(q: Question) {
    setAiChecking(q.id)
    try {
      const res = await fetch("/api/questions/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionText: q.text, topicId: q.topic.id, questionId: q.id }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error("AI check failed"); return }
      setAiResults((prev) => ({ ...prev, [q.id]: data }))
    } catch {
      toast.error("Network error")
    } finally {
      setAiChecking(null)
    }
  }

  const filtered = questions.filter(
    (q) =>
      q.text.toLowerCase().includes(search.toLowerCase()) ||
      q.teacher.name.toLowerCase().includes(search.toLowerCase()) ||
      q.topic.name.toLowerCase().includes(search.toLowerCase())
  )

  if (status === "loading" || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="h-8 w-56 bg-slate-200 animate-pulse rounded mb-6" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="h-28 bg-slate-100 animate-pulse rounded-xl" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <PageHeader
        title="Review Questions"
        description="Approve or reject pending questions submitted by teachers"
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Questions" }]}
      />

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search questions, teachers, topics…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 border rounded-xl bg-white">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">
            {questions.length === 0 ? "No pending questions" : "No matching questions"}
          </p>
          <p className="text-slate-400 text-sm">
            {questions.length === 0 ? "All questions have been reviewed." : "Try a different search."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((q) => {
            const aiResult = aiResults[q.id]
            return (
              <div key={q.id} className="bg-white border rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-800 font-medium leading-relaxed line-clamp-3">{q.text}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                        {q.topic.subject.name} › {q.topic.name}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${difficultyColor(q.difficulty)}`}>
                        {q.difficulty}
                      </span>
                      <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                        {q.type} · {q.marks}m
                      </span>
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-400 shrink-0">
                    <p className="font-medium text-slate-600">{q.teacher.name}</p>
                    <p>{new Date(q.createdAt).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}</p>
                  </div>
                </div>

                {/* AI Result inline */}
                {aiResult && (
                  <div className={`rounded-lg p-3 text-sm border ${aiResult.isDuplicate ? "bg-red-50 border-red-200" : "bg-green-50 border-green-200"}`}>
                    <div className="flex items-center gap-2 font-semibold mb-1">
                      {aiResult.isDuplicate
                        ? <><XCircle className="w-4 h-4 text-red-600" /> Duplicate detected ({Math.round(aiResult.similarityScore * 100)}% similar)</>
                        : <><CheckCircle className="w-4 h-4 text-green-600" /> Unique ({Math.round(aiResult.similarityScore * 100)}% similarity)</>
                      }
                    </div>
                    <p className="text-slate-600 text-xs">{aiResult.feedback}</p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-1 border-t">
                  <button
                    onClick={() => aiCheck(q)}
                    disabled={aiChecking === q.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-purple-200 text-purple-600 text-xs font-medium hover:bg-purple-50 disabled:opacity-50"
                  >
                    {aiChecking === q.id
                      ? <><Loader2 className="w-3 h-3 animate-spin" /> Checking…</>
                      : <><Sparkles className="w-3 h-3" /> AI Check</>
                    }
                  </button>
                  <button
                    onClick={() => handleApprove(q, true)}
                    disabled={actionId === q.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-medium hover:bg-green-700 disabled:opacity-50"
                  >
                    {actionId === q.id
                      ? <Loader2 className="w-3 h-3 animate-spin" />
                      : <><CheckCircle className="w-3.5 h-3.5" /> Approve</>
                    }
                  </button>
                  <button
                    onClick={() => { setRejectDialog(q); setRejectReason("") }}
                    disabled={actionId === q.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700 disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Reject dialog */}
      {rejectDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4 space-y-4 shadow-xl">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-red-600" />
              <h3 className="font-bold text-slate-900">Reject Question</h3>
            </div>
            <p className="text-sm text-slate-600 line-clamp-3">{rejectDialog.text}</p>
            <div>
              <label className="text-xs text-slate-500 font-medium block mb-1">
                Reason for rejection (optional)
              </label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Duplicate question, unclear phrasing…"
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
              />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setRejectDialog(null)} className="flex-1 py-2 rounded-lg border text-sm hover:bg-slate-50">
                Cancel
              </button>
              <button
                onClick={() => handleApprove(rejectDialog, false, rejectReason || undefined)}
                disabled={actionId === rejectDialog.id}
                className="flex-1 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionId === rejectDialog.id
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Rejecting…</>
                  : "Reject"
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
