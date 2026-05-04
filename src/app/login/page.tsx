"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import {
  Loader2,
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  Lock,
  Info,
  Building2,
} from "lucide-react"

const DEMO = [
  { role: "Admin", email: "admin@smartprep.com", password: "Admin@1234" },
  { role: "Teacher", email: "teacher@smartprep.com", password: "Teacher@1234" },
  { role: "Student", email: "student@smartprep.com", password: "Student@1234" },
]

export default function LoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      toast.error("Email and password are required")
      return
    }
    setLoading(true)
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      })
      if (result?.error) {
        toast.error(result.error || "Invalid email or password")
      } else {
        toast.success("Login successful!", { description: "Redirecting to dashboard…" })
        const res = await fetch("/api/auth/session")
        const sess = await res.json()
        const role: string = sess?.user?.role ?? ""
        if (role === "ADMIN") router.push("/admin")
        else if (role === "TEACHER") router.push("/teacher")
        else router.push("/student")
      }
    } catch {
      toast.error("An unexpected error occurred. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (e: string, p: string) => {
    setEmail(e)
    setPassword(p)
    toast.success("Demo credentials filled — click Sign In")
  }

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
          {/* Crest placeholder */}
          <div className="flex justify-center">
            <div
              className="h-24 w-24 rounded-full flex items-center justify-center"
              style={{ border: "3px solid #F59E0B", background: "rgba(255,255,255,0.1)" }}
            >
              <Building2 className="h-12 w-12 text-yellow-300" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-white mb-2">SmartPrep</h1>
            <p className="text-blue-200 text-base">Examination Management System</p>
          </div>
          <div className="w-16 h-0.5 mx-auto" style={{ background: "#F59E0B" }} />
          <div className="space-y-4 text-left">
            {[
              "Automated question paper generation",
              "Secure exam management",
              "Student performance analytics",
            ].map((f) => (
              <div key={f} className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-300 flex-shrink-0" />
                <span className="text-blue-100">{f}</span>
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
              <h2 className="text-2xl font-bold text-[#1E3A8A]">Welcome Back</h2>
              <p className="text-slate-500 mt-1">Sign in to your account</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                    className="w-full pl-10 pr-4 h-11 rounded-lg border border-slate-200 bg-white text-sm text-gray-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] focus:border-transparent disabled:opacity-50"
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
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    disabled={loading}
                    className="w-full pl-10 pr-11 h-11 rounded-lg border border-slate-200 bg-white text-sm text-gray-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] focus:border-transparent disabled:opacity-50"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-lg text-white text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ background: loading ? "#1E3A8A99" : "#1E3A8A" }}
                onMouseEnter={(e) => { if (!loading) (e.currentTarget as HTMLButtonElement).style.background = "#1d4ed8" }}
                onMouseLeave={(e) => { if (!loading) (e.currentTarget as HTMLButtonElement).style.background = "#1E3A8A" }}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  "Sign In"
                )}
              </button>
            </form>

            <p className="text-center text-sm text-slate-600">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="font-semibold hover:underline" style={{ color: "#1E3A8A" }}>
                Create one
              </Link>
            </p>

            {/* Demo Accounts */}
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Info className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-semibold text-blue-800">Demo Credentials</span>
                <span className="text-xs text-blue-400 ml-auto">click row to fill</span>
              </div>
              <div className="overflow-hidden rounded-lg border border-blue-200 bg-white">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ background: "#1E3A8A" }}>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-white">Role</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-white">Email</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-white">Password</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DEMO.map((cred, i) => (
                      <tr
                        key={cred.role}
                        onClick={() => fillDemo(cred.email, cred.password)}
                        className={`cursor-pointer hover:bg-blue-50 transition-colors ${
                          i < DEMO.length - 1 ? "border-b border-slate-100" : ""
                        }`}
                      >
                        <td className="px-3 py-2.5 font-medium text-slate-800">{cred.role}</td>
                        <td className="px-3 py-2.5 text-slate-600 text-xs truncate max-w-[120px]">
                          {cred.email}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 font-mono text-xs">
                          {cred.password}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
