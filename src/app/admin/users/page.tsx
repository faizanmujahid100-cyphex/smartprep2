"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import {
  Search,
  Users,
  Loader2,
  TrendingUp,
  TrendingDown,
  ShieldAlert,
  CheckCircle,
  XCircle,
} from "lucide-react"
import { toast } from "sonner"
import PageHeader from "@/components/ui/PageHeader"

interface User {
  id: string
  name: string
  email: string
  role: "ADMIN" | "TEACHER" | "STUDENT"
  points: number
  isActive: boolean
  createdAt: string
  _count: { questions: number; papers: number }
}

function roleBadge(role: string) {
  switch (role) {
    case "ADMIN":   return "bg-red-100 text-red-700"
    case "TEACHER": return "bg-blue-100 text-blue-700"
    default:        return "bg-green-100 text-green-700"
  }
}

function initials(name: string) {
  return name.split(" ").map((p) => p[0]).join("").toUpperCase().slice(0, 2)
}

export default function UserManagement() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState("")
  const [pointsDialog, setPointsDialog] = useState<User | null>(null)
  const [adjustment, setAdjustment] = useState("")
  const [reason, setReason] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login")
    if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.replace("/unauthorized")
    }
  }, [status, session, router])

  function fetchUsers() {
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (roleFilter) params.set("role", roleFilter)
    setLoading(true)
    fetch(`/api/admin/users?${params}`)
      .then((r) => r.json())
      .then((d) => { setUsers(d.users ?? []); setTotal(d.total ?? 0) })
      .catch(() => toast.error("Failed to load users"))
      .finally(() => setLoading(false))
  }

  useEffect(() => { if (status === "authenticated") fetchUsers() }, [status]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (status !== "authenticated") return
    const t = setTimeout(fetchUsers, 400)
    return () => clearTimeout(t)
  }, [search, roleFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  async function toggleActive(user: User) {
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      })
      if (!res.ok) { toast.error("Failed to update user"); return }
      setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, isActive: !u.isActive } : u))
      toast.success(`User ${user.isActive ? "deactivated" : "activated"}`)
    } catch {
      toast.error("Network error")
    }
  }

  async function adjustPoints() {
    if (!pointsDialog) return
    const adj = parseInt(adjustment)
    if (isNaN(adj) || adj === 0) { toast.error("Enter a valid non-zero number"); return }
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/users/${pointsDialog.id}/points`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adjustment: adj, reason: reason || undefined }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error ?? "Failed to adjust points"); return }
      setUsers((prev) => prev.map((u) => u.id === pointsDialog.id ? { ...u, points: data.user.points } : u))
      toast.success("Points adjusted successfully")
      setPointsDialog(null)
      setAdjustment("")
      setReason("")
    } catch {
      toast.error("Network error")
    } finally {
      setSaving(false)
    }
  }

  if (status === "loading") {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="h-8 w-48 bg-slate-200 animate-pulse rounded mb-6" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-slate-100 animate-pulse rounded-xl" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <PageHeader
        title="User Management"
        description={`${total} user${total !== 1 ? "s" : ""} total`}
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Users" }]}
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="">All Roles</option>
          <option value="ADMIN">Admin</option>
          <option value="TEACHER">Teacher</option>
          <option value="STUDENT">Student</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-slate-100 animate-pulse rounded-xl" />)}
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-16 border rounded-xl bg-white">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">No users found</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block bg-white border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b">
                <tr>
                  {["User", "Email", "Role", "Points", "Questions", "Status", "Joined", "Actions"].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {initials(u.name)}
                        </div>
                        <span className="font-medium text-slate-800">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${roleBadge(u.role)}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-amber-600">{u.points}</td>
                    <td className="px-4 py-3 text-slate-600">{u._count.questions}</td>
                    <td className="px-4 py-3">
                      {u.isActive ? (
                        <span className="flex items-center gap-1 text-green-600 text-xs">
                          <CheckCircle className="w-3.5 h-3.5" /> Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-red-500 text-xs">
                          <XCircle className="w-3.5 h-3.5" /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">
                      {new Date(u.createdAt).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleActive(u)}
                          title={u.isActive ? "Deactivate" : "Activate"}
                          className={`p-1.5 rounded-lg ${u.isActive ? "text-red-500 hover:bg-red-50" : "text-green-600 hover:bg-green-50"} transition-colors`}
                        >
                          {u.isActive ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => { setPointsDialog(u); setAdjustment(""); setReason("") }}
                          title="Adjust points"
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <TrendingUp className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {users.map((u) => (
              <div key={u.id} className="bg-white border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold shrink-0">
                    {initials(u.name)}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-800">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${roleBadge(u.role)}`}>
                    {u.role}
                  </span>
                </div>
                <div className="flex gap-3 text-sm text-slate-600">
                  <span>⭐ {u.points} pts</span>
                  <span>📝 {u._count.questions} Q</span>
                  <span className={u.isActive ? "text-green-600" : "text-red-500"}>
                    {u.isActive ? "✓ Active" : "✗ Inactive"}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => toggleActive(u)} className="flex-1 py-1.5 rounded-lg border text-sm text-center hover:bg-slate-50">
                    {u.isActive ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    onClick={() => { setPointsDialog(u); setAdjustment(""); setReason("") }}
                    className="flex-1 py-1.5 rounded-lg border border-blue-200 text-blue-600 text-sm text-center hover:bg-blue-50"
                  >
                    Adjust Points
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Adjust points dialog */}
      {pointsDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4 space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <ShieldAlert className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900">Adjust Points</h3>
            </div>
            <p className="text-sm text-slate-600">
              Adjusting points for <strong>{pointsDialog.name}</strong>
              <br />Current balance: <strong className="text-amber-600">{pointsDialog.points} pts</strong>
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-500 font-medium block mb-1">
                  Adjustment (use negative to deduct)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setAdjustment((v) => String((parseInt(v) || 0) - 10))}
                    className="p-2 rounded-lg border hover:bg-slate-50"
                  >
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  </button>
                  <input
                    type="number"
                    value={adjustment}
                    onChange={(e) => setAdjustment(e.target.value)}
                    placeholder="e.g. 50 or -20"
                    className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={() => setAdjustment((v) => String((parseInt(v) || 0) + 10))}
                    className="p-2 rounded-lg border hover:bg-slate-50"
                  >
                    <TrendingUp className="w-4 h-4 text-green-600" />
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500 font-medium block mb-1">Reason (optional)</label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Bonus for contribution"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            {adjustment && !isNaN(parseInt(adjustment)) && (
              <p className="text-sm text-slate-500">
                New balance will be:{" "}
                <strong className="text-blue-600">
                  {Math.max(0, pointsDialog.points + parseInt(adjustment))} pts
                </strong>
              </p>
            )}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setPointsDialog(null)} className="flex-1 py-2 rounded-lg border text-sm hover:bg-slate-50">
                Cancel
              </button>
              <button
                onClick={adjustPoints}
                disabled={saving}
                className="flex-1 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
