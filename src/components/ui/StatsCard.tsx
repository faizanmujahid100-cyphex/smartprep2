import type { LucideIcon } from "lucide-react"

type Color = "blue" | "green" | "amber" | "purple" | "red" | "teal"

const colorMap: Record<Color, { bg: string; icon: string; text: string }> = {
  blue:   { bg: "bg-blue-50",   icon: "text-blue-600",   text: "text-blue-600" },
  green:  { bg: "bg-green-50",  icon: "text-green-600",  text: "text-green-600" },
  amber:  { bg: "bg-amber-50",  icon: "text-amber-600",  text: "text-amber-600" },
  purple: { bg: "bg-purple-50", icon: "text-purple-600", text: "text-purple-600" },
  red:    { bg: "bg-red-50",    icon: "text-red-600",    text: "text-red-600" },
  teal:   { bg: "bg-teal-50",   icon: "text-teal-600",   text: "text-teal-600" },
}

type Props = {
  icon: LucideIcon
  title: string
  value: string | number
  color?: Color
  subtitle?: string
}

export default function StatsCard({ icon: Icon, title, value, color = "blue", subtitle }: Props) {
  const c = colorMap[color]
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4">
      <div className={`h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0 ${c.bg}`}>
        <Icon className={`h-6 w-6 ${c.icon}`} />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500 truncate">{title}</p>
        <p className={`text-2xl font-bold leading-tight ${c.text}`}>{value}</p>
        {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  )
}
