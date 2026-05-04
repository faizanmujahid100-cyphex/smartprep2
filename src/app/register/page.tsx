"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import {
  Loader2,
  CheckCircle2,
  TrendingUp,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Briefcase,
  BookOpen,
  X,
  Building2,
  ShieldCheck,
} from "lucide-react"

function calcStrength(pw: string): number {
  let s = 0
  if (pw.length >= 8) s++
  if (/[A-Z]/.test(pw)) s++
  if (/[0-9]/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw)) s++
  return s
}

const STRENGTH_META = [
  { label: "Weak", color: "bg-red-500" },
  { label: "Fair", color: "bg-orange-500" },
  { label: "Good", color: "bg-yellow-500" },
  { label: "Strong", color: "bg-green-500" },
]

export default function RegisterPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [role, setRole] = useState<"TEACHER" | "STUDENT" | "">("")

  const strength = calcStrength(password)
  const strengthMeta = password ? STRENGTH_META[strength - 1] : null
  const passwordsMatch = confirm.length > 0 && password === confirm

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!role) { toast.error("Please select a role"); return }
    if (password !== confirm) { toast.error("Passwords do not match"); return }
    if (strength < 2) { toast.error("Password is too weak"); return }

    setLoading(true)
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error("Registration failed", { description: data.error || "Please try again" })
      } else {
        toast.success("Account created!", { description: "Please sign in with your credentials" })
        router.push("/login")
      }
    } catch {
      toast.error("An unexpected error occurred. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const inputCls =
    "w-full h-11 rounded-lg border border-slate-200 bg-white text-sm text-gray-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] focus:border-transparent disabled:opacity-50"

  return (
    <div className="flex min-h-[calc(100vh-64px)]">

      {/* ── Left Panel (lg+) ── */}
      <div
        className="hidden lg:flex lg:w-1/2 items-center justify-center p-12 relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%)" }}
      >
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "40px 40px",
          }}
        />
        <div className="relative z-10 text-white space-y-8 max-w-md w-full text-center">
          <div className="flex justify-center">
            <div
              className="h-24 w-24 rounded-full flex items-center justify-center"
              style={{ border: "3px solid #F59E0B", background: "rgba(255,255,255,0.1)" }}
            >
              <Building2 className="h-12 w-12 text-yellow-300" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-white mb-2">Join SmartPrep</h1>
            <p className="text-blue-200 text-base">Examination Management System</p>
          </div>
          <div className="w-16 h-0.5 mx-auto" style={{ background: "#F59E0B" }} />
          <div className="space-y-4 text-left">
            {[
              { icon: CheckCircle2, text: "Free to get started, no credit card" },
              { icon: ShieldCheck, text: "Automated question paper generation" },
              { icon: TrendingUp, text: "Personalised study roadmaps" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <Icon className="h-5 w-5 text-green-300 flex-shrink-0" />
                <span className="text-blue-100">{text}</span>
              </div>
            ))}
          </div>
          <div className="pt-4 space-y-1">
            <p className="text-blue-300 text-sm font-medium">Dept. of Computer Science</p>
            <p className="text-blue-400 text-xs">Govt. Islamia Graduate College</p>
          </div>
        </div>
      </div>

      {/* ── Right Panel ── */}
      <div className="flex-1 flex items-center justify-center px-4 py-12 bg-gray-50">
        <div className="w-full max-w-md space-y-6">

          {/* Mobile logo */}
          <div className="lg:hidden text-center">
            <div className="flex justify-center mb-3">
              <div
                className="h-12 w-12 rounded-xl flex items-center justify-center font-black text-white text-lg"
                style={{ background: "#1E3A8A" }}
              >
                S
              </div>
            </div>
            <p className="text-xl font-bold text-gray-900">SmartPrep</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-5">
            <div>
              <h2 className="text-2xl font-bold text-[#1E3A8A]">Create Your Account</h2>
              <p className="text-slate-500 mt-1">Join SmartPrep today</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Full Name */}
              <div className="space-y-1.5">
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Muhammad Ali"
                    required
                    disabled={loading}
                    className={`${inputCls} pl-10 pr-4`}
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    disabled={loading}
                    className={`${inputCls} pl-10 pr-4`}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="password"
                    type={showPw ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    disabled={loading}
                    className={`${inputCls} pl-10 pr-11`}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPw((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {password && (
                  <div className="space-y-1 pt-1">
                    <div className="flex gap-1">
                      {[0, 1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className={`h-1.5 flex-1 rounded-full transition-all ${
                            i < strength && strengthMeta
                              ? strengthMeta.color
                              : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                    {strengthMeta && (
                      <p className="text-xs text-slate-600">
                        Strength:{" "}
                        <span
                          className={
                            strength === 4
                              ? "text-green-600 font-semibold"
                              : strength === 3
                              ? "text-yellow-600 font-semibold"
                              : strength === 2
                              ? "text-orange-600 font-semibold"
                              : "text-red-600 font-semibold"
                          }
                        >
                          {strengthMeta.label}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label htmlFor="confirm" className="block text-sm font-medium text-gray-700">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="confirm"
                    type={showConfirm ? "text" : "password"}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="••••••••"
                    required
                    disabled={loading}
                    className={`${inputCls} pl-10 pr-11`}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowConfirm((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {confirm && (
                  <p className="text-xs pt-0.5 flex items-center gap-1">
                    {passwordsMatch ? (
                      <span className="text-green-600 flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Passwords match
                      </span>
                    ) : (
                      <span className="text-red-600 flex items-center gap-1">
                        <X className="h-3 w-3" />
                        Passwords do not match
                      </span>
                    )}
                  </p>
                )}
              </div>

              {/* Role selector */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">I am a…</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setRole("TEACHER")}
                    className={`flex flex-col items-center p-4 rounded-xl border-2 transition-all ${
                      role === "TEACHER"
                        ? "border-[#1E3A8A] bg-blue-50"
                        : "border-slate-200 hover:border-slate-300"
                    } disabled:opacity-50`}
                  >
                    <Briefcase
                      className={`h-6 w-6 mb-2 ${role === "TEACHER" ? "text-[#1E3A8A]" : "text-slate-400"}`}
                    />
                    <span className="font-semibold text-sm text-gray-900">Teacher</span>
                    <span className="text-xs text-slate-500 mt-0.5 text-center leading-tight">
                      Create papers and manage questions
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setRole("STUDENT")}
                    className={`flex flex-col items-center p-4 rounded-xl border-2 transition-all ${
                      role === "STUDENT"
                        ? "border-green-500 bg-green-50"
                        : "border-slate-200 hover:border-slate-300"
                    } disabled:opacity-50`}
                  >
                    <BookOpen
                      className={`h-6 w-6 mb-2 ${role === "STUDENT" ? "text-green-600" : "text-slate-400"}`}
                    />
                    <span className="font-semibold text-sm text-gray-900">Student</span>
                    <span className="text-xs text-slate-500 mt-0.5 text-center leading-tight">
                      Practice tests and track progress
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !role}
                className="w-full h-11 rounded-lg text-white text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
                style={{ background: "#1E3A8A" }}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating account…
                  </>
                ) : (
                  "Create Account"
                )}
              </button>
            </form>

            <p className="text-center text-sm text-slate-600">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold hover:underline" style={{ color: "#1E3A8A" }}>
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
