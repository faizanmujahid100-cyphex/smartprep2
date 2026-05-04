import Link from "next/link"
import { ChevronRight } from "lucide-react"
import type { LucideIcon } from "lucide-react"

type Breadcrumb = { label: string; href?: string }

type Action = {
  label: string
  href?: string
  onClick?: () => void
  icon?: LucideIcon
  variant?: "primary" | "outline"
}

type Props = {
  title: string
  description?: string
  breadcrumbs?: Breadcrumb[]
  action?: Action
}

export default function PageHeader({ title, description, breadcrumbs, action }: Props) {
  return (
    <div className="mb-6">
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav className="flex items-center gap-1 text-sm text-slate-500 mb-3 flex-wrap">
          {breadcrumbs.map((crumb, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className="hover:text-blue-600 transition-colors"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-slate-700 font-medium">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{title}</h1>
          {description && (
            <p className="text-slate-500 mt-1 text-sm sm:text-base">{description}</p>
          )}
        </div>
        {action && (
          action.href ? (
            <Link
              href={action.href}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex-shrink-0 ${
                action.variant === "outline"
                  ? "border border-slate-200 text-slate-700 hover:bg-slate-50"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              }`}
            >
              {action.icon && <action.icon className="h-4 w-4" />}
              {action.label}
            </Link>
          ) : (
            <button
              onClick={action.onClick}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex-shrink-0 ${
                action.variant === "outline"
                  ? "border border-slate-200 text-slate-700 hover:bg-slate-50"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              }`}
            >
              {action.icon && <action.icon className="h-4 w-4" />}
              {action.label}
            </button>
          )
        )}
      </div>
    </div>
  )
}
