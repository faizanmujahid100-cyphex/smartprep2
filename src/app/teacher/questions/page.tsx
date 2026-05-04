"use client"

import { useEffect, useState, useMemo } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import { Plus, Search, Pencil, Trash2, BookOpen, ChevronLeft, ChevronRight, X } from "lucide-react"
import PageHeader from "@/components/ui/PageHeader"
import { TableSkeleton } from "@/components/ui/LoadingSkeleton"

type Question = {
  id: string
  text: string
  type: string
  difficulty: string
  isApproved: boolean
  marks: number
  source: string
  createdAt: string
  topic: { id: string; name: string; subject: { id: string; name: string } }
  teacher: { id: string; name: string; email: string }
}

const DIFF_COLOR: Record<string, string> = {
  EASY: "bg-green-100 text-green-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  HARD: "bg-red-100 text-red-700",
}

const PAGE_SIZE = 10

export default function QuestionsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [diffFilter, setDiffFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [topicFilter, setTopicFilter] = useState("")
  const [page, setPage] = useState(1)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") { router.push("/login"); return }
    if (status === "authenticated" && session.user.role !== "TEACHER") { router.push("/unauthorized"); return }
    if (status === "authenticated") fetchQuestions()
  }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchQuestions = async () => {
    try {
      const res = await fetch("/api/questions")
      const data = await res.json()
      if (data.questions) setQuestions(data.questions)
    } catch {
      toast.error("Failed to load questions")
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/questions/${deleteId}`, { method: "DELETE" })
      if (res.ok) {
        setQuestions((prev) => prev.filter((q) => q.id !== deleteId))
        toast.success("Question deleted successfully")
      } else {
        const d = await res.json()
        toast.error(d.error || "Failed to delete question")
      }
    } catch {
      toast.error("Failed to delete question")
    } finally {
      setDeleting(false)
      setDeleteId(null)
    }
  }

  const myQuestions = questions.filter((q) => q.teacher?.id === session?.user?.id)

  const uniqueTopics = useMemo(() => {
    const seen = new Set<string>()
    return myQuestions
      .filter((q) => q.topic?.name && !seen.has(q.topic.name) && seen.add(q.topic.name))
      .map((q) => q.topic.name)
  }, [myQuestions])

  const filtered = useMemo(() => {
    return myQuestions.filter((q) => {
      const matchSearch = !search || q.text.toLowerCase().includes(search.toLowerCase())
      const matchDiff = !diffFilter || q.difficulty === diffFilter
      const matchStatus =
        !statusFilter ||
        (statusFilter === "APPROVED" && q.isApproved) ||
        (statusFilter === "PENDING" && !q.isApproved)
      const matchTopic = !topicFilter || q.topic?.name === topicFilter
      return matchSearch && matchDiff && matchStatus && matchTopic
    })
  }, [myQuestions, search, diffFilter, statusFilter, topicFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const selCls = "h-10 rounded-lg border border-slate-200 bg-white text-sm px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"

  if (status === "loading" || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <TableSkeleton rows={8} />
      </div>
    )
  }

  if (!session) return null

  return (
    <>
      {/* Delete Confirm Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Delete Question</h3>
              <button onClick={() => setDeleteId(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-slate-600 text-sm">
              Are you sure you want to delete this question? This action cannot be undone.
            </p>
            <div className="flex gap-3 pt-1">
              <button onClick={() => setDeleteId(null)}
                className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={deleting}
                className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-50">
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <PageHeader
          title="Question Bank"
          description="Manage and review your submitted questions"
          breadcrumbs={[{ label: "Teacher", href: "/teacher" }, { label: "Questions" }]}
          action={{ label: "Add Question", href: "/teacher/questions/new", icon: Plus }}
        />

        {/* Filter Bar */}
        <div className="flex flex-wrap gap-3 bg-white border border-slate-200 rounded-xl p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search questions…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="w-full h-10 pl-9 pr-4 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select value={diffFilter} onChange={(e) => { setDiffFilter(e.target.value); setPage(1) }} className={selCls}>
            <option value="">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className={selCls}>
            <option value="">All Statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending</option>
          </select>
          <select value={topicFilter} onChange={(e) => { setTopicFilter(e.target.value); setPage(1) }} className={selCls}>
            <option value="">All Topics</option>
            {uniqueTopics.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <span className="inline-flex items-center px-3 py-1 bg-slate-100 text-slate-600 text-sm rounded-lg">
            {filtered.length} result{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600 font-medium">No questions found</p>
            <p className="text-slate-400 text-sm mb-4">
              {myQuestions.length === 0 ? "You haven't submitted any questions yet" : "Try adjusting your filters"}
            </p>
            <Link href="/teacher/questions/new"
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold">
              <Plus className="h-4 w-4" />Add Question
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-100">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide w-8">#</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Question</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Type</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Difficulty</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Topic</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Marks</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Status</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600 uppercase tracking-wide">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginated.map((q, i) => (
                      <tr key={q.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 text-slate-400 text-xs">
                          {(page - 1) * PAGE_SIZE + i + 1}
                        </td>
                        <td className="px-4 py-3 max-w-xs" title={q.text}>
                          {q.text.length > 60 ? q.text.slice(0, 60) + "…" : q.text}
                        </td>
                        <td className="px-4 py-3 text-slate-500 text-xs">{q.type.replace("_", " ")}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${DIFF_COLOR[q.difficulty] ?? "bg-slate-100 text-slate-600"}`}>
                            {q.difficulty}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500 text-xs">{q.topic?.name ?? "—"}</td>
                        <td className="px-4 py-3 text-slate-600 text-xs">{q.marks}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${q.isApproved ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                            {q.isApproved ? "Approved" : "Pending"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Link href={`/teacher/questions/${q.id}/edit`}
                              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                              <Pencil className="h-3.5 w-3.5" />
                            </Link>
                            <button onClick={() => setDeleteId(q.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {paginated.map((q, i) => (
                <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-slate-800 flex-1 leading-relaxed">
                      {q.text.length > 100 ? q.text.slice(0, 100) + "…" : q.text}
                    </p>
                    <span className="text-xs text-slate-400 flex-shrink-0">
                      #{(page - 1) * PAGE_SIZE + i + 1}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{q.topic?.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${DIFF_COLOR[q.difficulty] ?? ""}`}>{q.difficulty}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${q.isApproved ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                      {q.isApproved ? "Approved" : "Pending"}
                    </span>
                    <span className="text-xs text-slate-400">{q.marks} mark{q.marks !== 1 ? "s" : ""}</span>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Link href={`/teacher/questions/${q.id}/edit`}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50">
                      <Pencil className="h-3.5 w-3.5" />Edit
                    </Link>
                    <button onClick={() => setDeleteId(q.id)}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-1.5 border border-red-200 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50">
                      <Trash2 className="h-3.5 w-3.5" />Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3">
                <p className="text-sm text-slate-500">
                  Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => p - 1)}
                    disabled={page === 1}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-sm text-slate-700 font-medium px-2">
                    {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={page === totalPages}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
