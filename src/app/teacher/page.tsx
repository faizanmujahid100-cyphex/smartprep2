"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import {
  BookOpen, FileText, Trophy, CheckCircle, Plus, List, AlertTriangle, ArrowRight,
} from "lucide-react"
import StatsCard from "@/components/ui/StatsCard"
import { StatsRowSkeleton, TableSkeleton, CardGridSkeleton } from "@/components/ui/LoadingSkeleton"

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

function getGreeting(name: string) {
  const h = new Date().getHours()
  const tod = h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"
  return `Good ${tod}, ${(name ?? "").split(" ")[0] || "Teacher"}`
}

export default function TeacherDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === "unauthenticated") { router.push("/login"); return }
    if (status === "authenticated" && session.user.role !== "TEACHER") { router.push("/unauthorized"); return }
    if (status === "authenticated") fetchData()
  }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchData = async () => {
    try {
      const qRes = await fetch("/api/questions")
      const qData = await qRes.json()
      if (qData.questions) setQuestions(qData.questions)
    } catch {
      toast.error("Failed to load dashboard data")
    } finally {
      setLoading(false)
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <StatsRowSkeleton />
        <TableSkeleton />
        <CardGridSkeleton />
      </div>
    )
  }

  if (!session) return null

  const myQ = questions.filter((q) => q.teacher?.id === session.user.id)
  const approvedQ = myQ.filter((q) => q.isApproved)
  const recentQ = myQ.slice(0, 5)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* Welcome bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            {getGreeting(session.user.name ?? "")}
          </h1>
          <p className="text-slate-500 mt-1">Teacher | Dept. of Computer Science</p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border"
            style={{ background: "#FEF3C7", borderColor: "#D97706", color: "#92400E" }}
          >
            <Trophy className="h-3.5 w-3.5" style={{ color: "#D97706" }} />
            {session.user.points ?? 0} pts
          </span>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-sm font-semibold">
            Teacher
          </span>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatsCard icon={BookOpen}    title="Questions Submitted"  value={myQ.length}           color="blue" />
        <StatsCard icon={CheckCircle} title="Approved Questions"   value={approvedQ.length}     color="teal" />
        <StatsCard icon={Trophy}      title="Points Balance"       value={session.user.points}  color="amber" />
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/teacher/questions/new"
            className="flex items-center gap-3 p-5 text-white rounded-xl transition-colors group"
            style={{ background: "#1E3A8A" }}
          >
            <div className="p-2 bg-white/20 rounded-lg">
              <Plus className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="font-semibold">Add New Question</p>
              <p className="text-blue-200 text-sm">Submit to question bank</p>
            </div>
            <ArrowRight className="h-4 w-4 text-white/50 group-hover:text-white transition-colors" />
          </Link>
          <Link
            href="/teacher/papers/new"
            className="flex items-center gap-3 p-5 bg-green-600 hover:bg-green-700 text-white rounded-xl transition-colors group"
          >
            <div className="p-2 bg-white/20 rounded-lg">
              <FileText className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="font-semibold">Generate Paper</p>
              <p className="text-green-200 text-sm">Create exam paper</p>
            </div>
            <ArrowRight className="h-4 w-4 text-white/50 group-hover:text-white transition-colors" />
          </Link>
          <Link
            href="/teacher/questions"
            className="flex items-center gap-3 p-5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl transition-colors group"
          >
            <div className="p-2 bg-slate-100 rounded-lg">
              <List className="h-5 w-5 text-slate-600" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900">My Questions</p>
              <p className="text-slate-400 text-sm">View all submissions</p>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
          </Link>
        </div>
      </div>

      {/* Recent Questions */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">Recent Submissions</h2>
          <Link href="/teacher/questions" className="text-sm font-medium hover:underline" style={{ color: "#1E3A8A" }}>
            View All →
          </Link>
        </div>
        {recentQ.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600 font-medium mb-1">No questions yet</p>
            <p className="text-slate-400 text-sm mb-4">Your submitted questions will appear here</p>
            <Link
              href="/teacher/questions/new"
              className="inline-flex items-center gap-2 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
              style={{ background: "#1E3A8A" }}
            >
              <Plus className="h-4 w-4" />Add your first question
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {/* Desktop */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead style={{ background: "#1E3A8A" }}>
                  <tr>
                    {["Question", "Topic", "Difficulty", "Status", "Date"].map((h) => (
                      <th key={h} className="text-left px-4 py-3 font-semibold text-white text-xs uppercase tracking-wide">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentQ.map((q, idx) => (
                    <tr key={q.id} className={idx % 2 === 0 ? "bg-white hover:bg-blue-50" : "bg-slate-50 hover:bg-blue-50"}>
                      <td className="px-4 py-3 text-slate-800 max-w-xs" title={q.text}>
                        {q.text.length > 60 ? q.text.slice(0, 60) + "…" : q.text}
                      </td>
                      <td className="px-4 py-3 text-slate-500">{q.topic?.name ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${DIFF_COLOR[q.difficulty] ?? "bg-slate-100 text-slate-600"}`}>
                          {q.difficulty}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${q.isApproved ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                          {q.isApproved ? "Approved" : "Pending"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-xs">{new Date(q.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile */}
            <div className="md:hidden divide-y divide-slate-100">
              {recentQ.map((q) => (
                <div key={q.id} className="p-4 space-y-2">
                  <p className="text-sm text-slate-800">{q.text.length > 80 ? q.text.slice(0, 80) + "…" : q.text}</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="text-xs text-slate-500">{q.topic?.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${DIFF_COLOR[q.difficulty] ?? ""}`}>{q.difficulty}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${q.isApproved ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                      {q.isApproved ? "Approved" : "Pending"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Paper Security Notice */}
      <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
        <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-amber-900 text-sm">Papers are never stored after download</p>
          <p className="text-amber-700 text-sm mt-0.5">
            Generated papers are deleted from the database as soon as you download them (or within 1 hour automatically).
            Students cannot browse or access any papers. Download your PDF immediately after generation.
          </p>
          <Link
            href="/teacher/papers/new"
            className="inline-flex items-center gap-1.5 mt-3 text-sm font-semibold text-amber-800 hover:text-amber-900 underline underline-offset-2"
          >
            <FileText className="h-4 w-4" />
            Generate a new paper
          </Link>
        </div>
      </div>
    </div>
  )
}
