"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  Plus, Trash2, ChevronDown, ChevronUp, BookOpen, Loader2, X,
} from "lucide-react"
import PageHeader from "@/components/ui/PageHeader"

type Topic = {
  id: string
  name: string
  sequenceNumber?: number
  _count?: { questions: number }
}

type Subject = {
  id: string
  name: string
  code?: string | null
  description?: string | null
  _count: { topics: number }
  topics?: Topic[]
}

const inpCls = "w-full h-10 rounded-lg border border-slate-200 bg-white text-sm px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-slate-400"

export default function SubjectsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [subjects, setSubjects] = useState<Subject[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [topicsMap, setTopicsMap] = useState<Record<string, Topic[]>>({})
  const [topicsLoading, setTopicsLoading] = useState<string | null>(null)

  // New subject form
  const [newName, setNewName] = useState("")
  const [newCode, setNewCode] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [addingSubject, setAddingSubject] = useState(false)

  // New topic forms per subject
  const [topicForms, setTopicForms] = useState<Record<string, { name: string; seq: string }>>({})
  const [addingTopic, setAddingTopic] = useState<string | null>(null)

  // Delete confirm
  const [deleteSubjectId, setDeleteSubjectId] = useState<string | null>(null)
  const [deleteTopicId, setDeleteTopicId] = useState<{ topicId: string; subjectId: string } | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") { router.push("/login"); return }
    if (status === "authenticated" && session.user.role !== "ADMIN") { router.push("/unauthorized"); return }
    if (status === "authenticated") fetchSubjects()
  }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchSubjects = async () => {
    try {
      const res = await fetch("/api/subjects")
      const d = await res.json()
      if (d.subjects) setSubjects(d.subjects)
    } catch {
      toast.error("Failed to load subjects")
    } finally {
      setLoading(false)
    }
  }

  const fetchTopics = async (subjectId: string) => {
    if (topicsMap[subjectId]) return
    setTopicsLoading(subjectId)
    try {
      const res = await fetch(`/api/topics?subjectId=${subjectId}`)
      const d = await res.json()
      if (d.topics) setTopicsMap((prev) => ({ ...prev, [subjectId]: d.topics }))
    } catch {
      toast.error("Failed to load topics")
    } finally {
      setTopicsLoading(null)
    }
  }

  const toggleExpand = (id: string) => {
    if (expanded === id) {
      setExpanded(null)
    } else {
      setExpanded(id)
      fetchTopics(id)
    }
  }

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    setAddingSubject(true)
    try {
      const res = await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), code: newCode.trim() || undefined, description: newDesc.trim() || undefined }),
      })
      const d = await res.json()
      if (!res.ok) { toast.error(d.error || "Failed to add subject"); return }
      toast.success(`Subject "${newName}" added!`)
      setNewName(""); setNewCode(""); setNewDesc("")
      await fetchSubjects()
    } catch {
      toast.error("Failed to add subject")
    } finally {
      setAddingSubject(false)
    }
  }

  const handleAddTopic = async (subjectId: string) => {
    const form = topicForms[subjectId]
    if (!form?.name?.trim()) { toast.error("Topic name is required"); return }
    setAddingTopic(subjectId)
    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          subjectId,
          ...(form.seq && { sequenceNumber: parseInt(form.seq) }),
        }),
      })
      const d = await res.json()
      if (!res.ok) { toast.error(d.error || "Failed to add topic"); return }
      toast.success(`Topic "${form.name}" added!`)
      setTopicForms((prev) => ({ ...prev, [subjectId]: { name: "", seq: "" } }))
      // Refresh topics for this subject
      setTopicsMap((prev) => {
        const existing = prev[subjectId] ?? []
        return { ...prev, [subjectId]: [...existing, d.topic ?? d] }
      })
      setSubjects((prev) =>
        prev.map((s) =>
          s.id === subjectId ? { ...s, _count: { topics: s._count.topics + 1 } } : s
        )
      )
    } catch {
      toast.error("Failed to add topic")
    } finally {
      setAddingTopic(null)
    }
  }

  const handleDeleteSubject = async () => {
    if (!deleteSubjectId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/subjects/${deleteSubjectId}`, { method: "DELETE" })
      if (res.ok) {
        setSubjects((prev) => prev.filter((s) => s.id !== deleteSubjectId))
        toast.success("Subject deleted")
      } else {
        const d = await res.json()
        toast.error(d.error || "Failed to delete subject")
      }
    } catch {
      toast.error("Failed to delete subject")
    } finally {
      setDeleting(false)
      setDeleteSubjectId(null)
    }
  }

  const handleDeleteTopic = async () => {
    if (!deleteTopicId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/topics/${deleteTopicId.topicId}`, { method: "DELETE" })
      if (res.ok) {
        const sid = deleteTopicId.subjectId
        setTopicsMap((prev) => ({
          ...prev,
          [sid]: (prev[sid] ?? []).filter((t) => t.id !== deleteTopicId.topicId),
        }))
        setSubjects((prev) =>
          prev.map((s) =>
            s.id === sid ? { ...s, _count: { topics: Math.max(0, s._count.topics - 1) } } : s
          )
        )
        toast.success("Topic deleted")
      } else {
        const d = await res.json()
        toast.error(d.error || "Failed to delete topic")
      }
    } catch {
      toast.error("Failed to delete topic")
    } finally {
      setDeleting(false)
      setDeleteTopicId(null)
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="animate-pulse bg-slate-200 h-20 rounded-xl" />
        ))}
      </div>
    )
  }

  if (!session) return null

  return (
    <>
      {/* Delete Subject Confirm */}
      {deleteSubjectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Delete Subject</h3>
              <button onClick={() => setDeleteSubjectId(null)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
            </div>
            <p className="text-sm text-slate-600">Are you sure? All topics and questions in this subject will be affected.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteSubjectId(null)}
                className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={handleDeleteSubject} disabled={deleting}
                className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-50">
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Topic Confirm */}
      {deleteTopicId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Delete Topic</h3>
              <button onClick={() => setDeleteTopicId(null)} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
            </div>
            <p className="text-sm text-slate-600">Delete this topic? Questions linked to it will be unlinked.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTopicId(null)}
                className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button onClick={handleDeleteTopic} disabled={deleting}
                className="flex-1 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-50">
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PageHeader
          title="Subject Management"
          description="Manage subjects and their topics"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Subjects" }]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Left: Add Subject ── */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-semibold text-gray-900">Add New Subject</h2>
              <form onSubmit={handleAddSubject} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Subject Name <span className="text-red-500">*</span></label>
                  <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Object-Oriented Programming" required className={inpCls} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Course Code</label>
                  <input type="text" value={newCode} onChange={(e) => setNewCode(e.target.value)}
                    placeholder="e.g. CS-301" className={inpCls} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Description</label>
                  <textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Brief description (optional)" rows={3}
                    className="w-full rounded-lg border border-slate-200 bg-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-slate-400 resize-none" />
                </div>
                <button type="submit" disabled={addingSubject || !newName.trim()}
                  className="w-full h-10 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
                  {addingSubject ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  Add Subject
                </button>
              </form>
            </div>
          </div>

          {/* ── Right: Subjects List ── */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">
                Subjects
                <span className="ml-2 text-sm text-slate-500 font-normal">({subjects.length})</span>
              </h2>
            </div>

            {subjects.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                <BookOpen className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-600 font-medium">No subjects yet</p>
                <p className="text-slate-400 text-sm">Add your first subject using the form on the left</p>
              </div>
            ) : (
              subjects.map((subject) => {
                const isOpen = expanded === subject.id
                const subjectTopics = topicsMap[subject.id] ?? []
                const topicForm = topicForms[subject.id] ?? { name: "", seq: "" }

                return (
                  <div key={subject.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    {/* Subject header */}
                    <div className="flex items-center gap-3 px-5 py-4">
                      <button onClick={() => toggleExpand(subject.id)}
                        className="flex-1 flex items-center gap-3 text-left min-w-0">
                        <div className="h-9 w-9 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                          <BookOpen className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{subject.name}</p>
                          {subject.code && <p className="text-xs text-slate-400">{subject.code}</p>}
                        </div>
                        <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full flex-shrink-0">
                          {subject._count.topics} topic{subject._count.topics !== 1 ? "s" : ""}
                        </span>
                        {topicsLoading === subject.id
                          ? <Loader2 className="h-4 w-4 text-slate-400 animate-spin flex-shrink-0" />
                          : isOpen
                            ? <ChevronUp className="h-4 w-4 text-slate-400 flex-shrink-0" />
                            : <ChevronDown className="h-4 w-4 text-slate-400 flex-shrink-0" />
                        }
                      </button>
                      {subject._count.topics === 0 && (
                        <button onClick={() => setDeleteSubjectId(subject.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Expanded: topics + add topic */}
                    {isOpen && (
                      <div className="border-t border-slate-100 bg-slate-50">
                        {/* Topics list */}
                        {subjectTopics.length > 0 ? (
                          <div className="divide-y divide-slate-100">
                            {subjectTopics.map((t) => (
                              <div key={t.id} className="flex items-center justify-between px-5 py-3">
                                <div>
                                  <p className="text-sm font-medium text-gray-800">{t.name}</p>
                                  {t._count && (
                                    <p className="text-xs text-slate-400">{t._count.questions} question{t._count.questions !== 1 ? "s" : ""}</p>
                                  )}
                                </div>
                                <button
                                  onClick={() => setDeleteTopicId({ topicId: t.id, subjectId: subject.id })}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="px-5 py-3 text-sm text-slate-400">No topics yet</p>
                        )}

                        {/* Add topic inline form */}
                        <div className="px-5 py-3 border-t border-slate-100 bg-white">
                          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Add Topic</p>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              placeholder="Topic name"
                              value={topicForm.name}
                              onChange={(e) =>
                                setTopicForms((prev) => ({ ...prev, [subject.id]: { ...topicForm, name: e.target.value } }))
                              }
                              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddTopic(subject.id) } }}
                              className="flex-1 h-9 rounded-lg border border-slate-200 bg-white text-sm px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <input
                              type="number"
                              placeholder="Seq"
                              value={topicForm.seq}
                              onChange={(e) =>
                                setTopicForms((prev) => ({ ...prev, [subject.id]: { ...topicForm, seq: e.target.value } }))
                              }
                              className="w-16 h-9 rounded-lg border border-slate-200 bg-white text-sm px-2 text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                              onClick={() => handleAddTopic(subject.id)}
                              disabled={addingTopic === subject.id || !topicForm.name?.trim()}
                              className="h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-1.5 transition-colors flex-shrink-0"
                            >
                              {addingTopic === subject.id
                                ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                : <Plus className="h-3.5 w-3.5" />
                              }
                              Add
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </>
  )
}
