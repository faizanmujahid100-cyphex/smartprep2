"use client"

import Link from "next/link"
import { useSession } from "next-auth/react"
import {
  Shield,
  FileText,
  Clock,
  BarChart3,
  Trophy,
  BookOpen,
  Layers,
  TrendingUp,
  ArrowRight,
  Building2,
  CheckCircle2,
} from "lucide-react"

export default function Home() {
  const { data: session } = useSession()

  const getDashboardLink = () => {
    if (session?.user?.role === "ADMIN") return "/admin"
    if (session?.user?.role === "TEACHER") return "/teacher"
    if (session?.user?.role === "STUDENT") return "/student"
    return "/login"
  }

  const features = [
    {
      icon: FileText,
      color: "bg-[#1E3A8A]",
      title: "Automated Paper Generation",
      description:
        "Generate balanced question papers instantly with custom difficulty and topic distribution.",
    },
    {
     
      color: "bg-green-600",
      title: "Duplicate Detection",
      // description:
      //   "Smart validation prevents repeated questions and maintains question bank quality.",
    },
    {
      icon: Layers,
      color: "bg-indigo-600",
      title: "Mix Module",
      description:
        "Blend questions from your bank, auto-generated content and past papers in any ratio.",
    },
    {
      icon: Clock,
      color: "bg-amber-500",
      title: "Timed Mock Tests",
      description:
        "Students practice under real exam conditions with instant scoring and feedback.",
    },
    {
      icon: BarChart3,
      color: "bg-purple-600",
      title: "Performance Analytics",
      description:
        "Topic-wise accuracy tracking identifies student strengths and weak areas.",
    },
    {
      // icon: Trophy,
      color: "bg-yellow-500",
      title: "Points & Rewards",
      description:
        "Teachers earn points for quality questions, creating a sustainable content ecosystem.",
    },
  ]

  const steps = [
    {
      number: "1",
      // icon: BookOpen,
      title: "Build Question Bank",
      description:
        "Teachers submit questions. System validates uniqueness and awards points on approval.",
    },
    {
      number: "2",
      icon: FileText,
      title: "Generate Exam Paper",
      description:
        "Use Mix Module to combine sources. Edit questions before downloading. Paper deleted after download.",
    },
    {
      number: "3",
      icon: BarChart3,
      title: "Track Performance",
      description:
        "Students take practice tests. System identifies weak topics and suggests personalised study plans.",
    },
  ]

  return (
    <div className="flex flex-col min-h-screen">

      {/* ── Hero ── */}
      <section
        className="relative overflow-hidden text-white min-h-[90vh] flex items-center"
        style={{ background: "linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%)" }}
      >
        {/* Grid overlay */}
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)",
            backgroundSize: "40px 40px",
          }}
        />

        <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center space-y-6 max-w-4xl mx-auto">

            {/* University badge */}
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-sm font-medium">
              <Building2 className="h-4 w-4 text-yellow-300" />
              Govt. Islamia Graduate College, Lahore
            </span>

            {/* Main heading */}
            <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-tight">
              <span className="text-white">Smart</span>
              <br />
              <span style={{ color: "#F59E0B" }}>Prep</span>
              <br />
              <span className="text-2xl md:text-3xl font-semibold text-white/80">
                Automated Examination Management System
              </span>
            </h1>

            <p className="text-lg text-blue-200 max-w-2xl mx-auto leading-relaxed">
              Automate question paper creation, manage examination workflows, and track student
              performance for Punjab University affiliated colleges.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              {session ? (
                <Link
                  href={getDashboardLink()}
                  className="inline-flex items-center gap-2 bg-white text-[#1E3A8A] bg-whites hover:text-[#0F172A] font-bold px-8 py-3 rounded-xl transition-all text-base shadow-lg"
                >
                  Go to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 bg-white text-[#1E3A8A] hover:bg-yellow-400 hover:text-[#0F172A] font-bold px-8 py-3 rounded-xl transition-all text-base shadow-lg"
                  >
                    Get Started Free
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 border-2 border-white/40 text-white hover:bg-white/10 font-semibold px-8 py-3 rounded-xl transition-colors text-base"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>

            {/* Trust badges */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {["Punjab University Aligned", "Secure Exam Papers", "Free to Start"].map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full text-sm font-medium"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-300" />
                  {pill}
                </span>
              ))}
            </div>
          </div>

          {/* Stats cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16 max-w-3xl mx-auto">
            {[
              { value: "3", label: "Subjects" },
              { value: "13+", label: "Topics" },
              { value: "Secure", label: "Exam Papers" },
              { value: "Free", label: "Forever" },
            ].map((s) => (
              <div
                key={s.label}
                className="text-center rounded-xl p-5"
                style={{
                  background: "rgba(255,255,255,0.10)",
                  backdropFilter: "blur(10px)",
                  border: "1px solid rgba(255,255,255,0.20)",
                }}
              >
                <div className="text-2xl font-black text-white mb-1">{s.value}</div>
                <div className="text-xs text-blue-200 font-medium">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="py-20 sm:py-28" style={{ background: "#F8FAFC" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 mb-14">
            <p className="text-xs font-bold tracking-widest text-[#1E3A8A] uppercase">
              Core Features
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">
              Everything you need for modern examination management
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => {
              const Icon = f.icon
              return (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-2xl p-6 card-hover"
                >
                  <div
                    className={`h-10 w-10 rounded-xl flex items-center justify-center mb-4 ${f.color}`}
                  >
                    {Icon && <Icon className="h-5 w-5 text-white" />}
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">{f.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{f.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="py-20 sm:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 mb-14">
            <p className="text-xs font-bold tracking-widest text-[#1E3A8A] uppercase">
              How It Works
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">
              Three simple steps to smarter exams
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {steps.map((step, i) => {
              const StepIcon = step.icon
              return (
              <div key={i} className="relative flex flex-col items-center text-center">
                <div
                  className="h-14 w-14 rounded-full flex items-center justify-center mb-4 shadow-lg text-white font-black text-xl"
                  style={{ background: "#1E3A8A" }}
                >
                  {step.number}
                </div>
                {StepIcon && (
                <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center mb-3">
                  <StepIcon className="h-5 w-5 text-[#1E3A8A]" />
                </div>
                )}
                <h3 className="text-lg font-bold text-gray-900 mb-3">{step.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed max-w-xs">
                  {step.description}
                </p>
                {i < steps.length - 1 && (
                  <div className="hidden md:flex absolute top-7 right-0 translate-x-1/2 items-center justify-center">
                    <ArrowRight className="h-6 w-6 text-blue-300" />
                  </div>
                )}
              </div>
            )
            })}
          </div>
        </div>
      </section>

      {/* ── Stats Bar ── */}
      <section className="py-14" style={{ background: "#1E3A8A" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { value: "3", label: "Subjects" },
              { value: "13", label: "Topics" },
              { value: "Secure", label: "Papers" },
              { value: "Free", label: "Forever" },
            ].map((s, i) => (
              <div key={i}>
                <div className="text-3xl sm:text-4xl font-black mb-1 text-white">{s.value}</div>
                <div className="text-sm font-semibold" style={{ color: "#F59E0B" }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 sm:py-28" style={{ background: "#0F172A" }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-bold text-white">
            Ready to modernize your examination system?
          </h2>
          <p className="text-lg text-blue-200">
            Join SmartPrep today — it is completely free to start.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            {session ? (
              <Link
                href={getDashboardLink()}
                className="inline-flex items-center gap-2 bg-white bg-white text-[#1E3A8A] font-bold px-8 py-3 rounded-xl transition-all text-base shadow-lg"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 bg-white hover:bg-yellow-400 text-[#1E3A8A] font-bold px-8 py-3 rounded-xl transition-all text-base shadow-lg"
                >
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 border-2 border-white/30 text-white hover:bg-white/10 font-semibold px-8 py-3 rounded-xl transition-colors text-base"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ background: "#0F172A" }} className="text-slate-400 py-12 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div
                  className="h-8 w-8 rounded-lg flex items-center justify-center font-black text-white text-sm"
                  style={{ background: "#1E3A8A" }}
                >
                  S
                </div>
                <span className="text-xl font-bold text-white">SmartPrep</span>
              </div>
              <p className="text-xs text-slate-500">Examination Management System</p>
            </div>
            <div className="flex flex-wrap gap-6 text-sm">
              <Link href="/login" className="hover:text-white transition-colors">
                Login
              </Link>
              <Link href="/register" className="hover:text-white transition-colors">
                Register
              </Link>
              <Link href="/" className="hover:text-white transition-colors">
                About
              </Link>
            </div>
          </div>
          <div className="border-t border-white/10 pt-8 text-center text-sm space-y-1">
            <p className="text-slate-400">
              Department of Computer Science | Govt. Islamia Graduate College, Civil Lines, Lahore
            </p>
            <p className="text-slate-500">
              © 2026 SmartPrep — Final Year Project | BS Computer Science
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
