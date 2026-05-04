"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import {
  Users, BookOpen, FileText, Clock, CheckCircle, XCircle, X, Loader2,
} from "lucide-react"
import StatsCard from "@/components/ui/StatsCard"
import { StatsRowSkeleton, TableSkeleton } from "@/components/ui/LoadingSkeleton"

type Question = {
  id: string
  text: string
  type: string
  difficulty: string
  isApproved: boolean
  marks: number
  createdAt: string
  topic: { id: string; name: string; subject: { id: string; name: string } }
  teacher: { id: string; name: string; email: string }
}

const DIFF_COLOR: Record<string, string> = {
  EASY: "bg-green-100 text-green-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  HARD: "bg-red-100 text-red-700",
}

export default function AdminDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ users: 0, questions: 0, papers: 0, pending: 0 })
  const [pending, setPending] = useState<Question[]>([])
  const [rejectId, setRejectId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") { router.push("/login"); return }
    if (status === "authenticated" && session.user.role !== "ADMIN") { router.push("/unauthorized"); return }
    if (status === "authenticated") fetchData()
  }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchData = async () => {
    try {
      const [uRes, qRes, pRes, pendRes] = await Promise.all([
        fetch("/api/admin/users"),
        fetch("/api/questions"),
        fetch("/api/papers"),
        fetch("/api/questions?isApproved=false"),
      ])
      const [uData, qData, pData, pendData] = await Promise.all([
        uRes.json(), qRes.json(), pRes.json(), pendRes.json(),
      ])
      setStats({
        users: uData.total ?? 0,
        questions: qData.questions?.length ?? 0,
        papers: pData.papers?.length ?? 0,
        pending: pendData.questions?.length ?? 0,
      })
      setPending((pendData.questions ?? []).slice(0, 10))
    } catch {
      toast.error("Failed to load dashboard data")
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id: string) => {
    setActionLoading(id)
    try {
      const res = await fetch(`/api/questions/${id}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: true }),
      })
      if (res.ok) {
        setPending((prev) => prev.filter((q) => q.id !== id))
        setStats((s) => ({ ...s, pending: s.pending - 1 }))
        toast.success("Question approved successfully!")
      } else {
        const d = await res.json()
        toast.error(d.error || "Failed to approve question")
      }
    } catch {
      toast.error("Failed to approve question")
    } finally {
      setActionLoading(null)
    }
  }

  const handleReject = async () => {
    if (!rejectId) return
    setActionLoading(rejectId)
    try {
      const res = await fetch(`/api/questions/${rejectId}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: false, notes: rejectReason }),
      })
      if (res.ok) {
        setPending((prev) => prev.filter((q) => q.id !== rejectId))
        setStats((s) => ({ ...s, pending: s.pending - 1 }))
        toast.success("Question rejected")
      } else {
        const d = await res.json()
        toast.error(d.error || "Failed to reject question")
      }
    } catch {
      toast.error("Failed to reject question")
    } finally {
      setActionLoading(null)
      setRejectId(null)
      setRejectReason("")
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <StatsRowSkeleton />
        <TableSkeleton rows={6} />
      </div>
    )
  }

  if (!session) return null

  return (
    <>
      {/* Reject Dialog */}
      {rejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Reject Question</h3>
              <button onClick={() => { setRejectId(null); setRejectReason("") }} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600">Provide a reason for rejection (optional)</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Question is too vague or overlaps with existing content"
              rows={3}
              className="w-full rounded-lg border border-slate-200 text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
            />
            <div className="flex gap-3">
              <button onClick={() => { setRejectId(null); setRejectReason("") }}
                className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={handleReject} disabled={!!actionLoading}
                className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
                {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                Reject
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* Welcome */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-slate-500 mt-1">Platform overview and moderation</p>
          </div>
          <span className="inline-flex w-fit items-center px-3 py-1 rounded-full bg-red-100 text-red-700 text-sm font-semibold">
            Admin
          </span>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatsCard icon={Users}     title="Total Users"       value={stats.users}     color="blue" />
          <StatsCard icon={BookOpen}  title="Total Questions"   value={stats.questions} color="green" />
          <StatsCard icon={FileText}  title="Papers Generated"  value={stats.papers}    color="purple" />
          <StatsCard icon={Clock}     title="Pending Approvals" value={stats.pending}   color="amber"
            subtitle={stats.pending > 0 ? "Needs review" : "All clear"} />
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Quick Actions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Manage Subjects",  href: "/admin/subjects",   color: "blue" },
              { label: "Manage Users",     href: "/admin/users",      color: "green" },
              { label: "Review Questions", href: "/admin/questions",  color: "amber" },
              { label: "View All Papers",  href: "/admin/papers",     color: "purple" },
            ].map(({ label, href, color }) => (
              <Link key={href} href={href}
                className={`p-4 bg-${color}-50 border border-${color}-200 hover:bg-${color}-100 rounded-xl text-sm font-semibold text-${color}-700 transition-colors text-center`}>
                {label}
              </Link>
            ))}
          </div>
        </div>

        {/* Pending Approvals */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-900">
              Pending Question Approvals
              {stats.pending > 0 && (
                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">
                  {stats.pending}
                </span>
              )}
            </h2>
            <Link href="/admin/questions" className="text-sm font-medium hover:underline" style={{ color: "#1E3A8A" }}>
              View All →
            </Link>
          </div>

          {pending.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <CheckCircle className="h-10 w-10 text-green-400 mx-auto mb-3" />
              <p className="text-slate-600 font-medium">All caught up!</p>
              <p className="text-slate-400 text-sm">No questions pending approval</p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block bg-white border border-red-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead style={{ background: "#1E3A8A" }}>
                      <tr>
                        {["Question", "Teacher", "Topic", "Difficulty", "Submitted", "Actions"].map((h) => (
                          <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-white uppercase tracking-wide">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pending.map((q, idx) => (
                        <tr key={q.id} className={idx % 2 === 0 ? "bg-white hover:bg-blue-50" : "bg-slate-50 hover:bg-blue-50"}>
                          <td className="px-4 py-3 max-w-xs" title={q.text}>
                            {q.text.length > 55 ? q.text.slice(0, 55) + "…" : q.text}
                          </td>
                          <td className="px-4 py-3 text-slate-500 text-xs">{q.teacher?.name ?? "—"}</td>
                          <td className="px-4 py-3 text-slate-500 text-xs">{q.topic?.name ?? "—"}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${DIFF_COLOR[q.difficulty] ?? "bg-slate-100 text-slate-600"}`}>
                              {q.difficulty}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-400 text-xs">{new Date(q.createdAt).toLocaleDateString()}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleApprove(q.id)}
                                disabled={!!actionLoading}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors"
                              >
                                {actionLoading === q.id
                                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  : <CheckCircle className="h-3.5 w-3.5" />
                                }
                                Approve
                              </button>
                              <button
                                onClick={() => { setRejectId(q.id); setRejectReason("") }}
                                disabled={!!actionLoading}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors"
                              >
                                <XCircle className="h-3.5 w-3.5" />Reject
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
                {pending.map((q) => (
                  <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <p className="text-sm text-slate-800">{q.text.length > 100 ? q.text.slice(0, 100) + "…" : q.text}</p>
                    <div className="flex flex-wrap gap-2">
                      <span className="text-xs text-slate-500">By: {q.teacher?.name}</span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-500">{q.topic?.name}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${DIFF_COLOR[q.difficulty] ?? ""}`}>{q.difficulty}</span>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleApprove(q.id)} disabled={!!actionLoading}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg text-xs font-semibold disabled:opacity-50">
                        <CheckCircle className="h-3.5 w-3.5" />Approve
                      </button>
                      <button onClick={() => { setRejectId(q.id); setRejectReason("") }} disabled={!!actionLoading}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-xs font-semibold disabled:opacity-50">
                        <XCircle className="h-3.5 w-3.5" />Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
