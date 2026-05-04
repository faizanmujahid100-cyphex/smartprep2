import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await auth()

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const search = searchParams.get("search") ?? ""
    const role = searchParams.get("role") ?? ""

    const where = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
      ...(role ? { role: role as "ADMIN" | "TEACHER" | "STUDENT" } : {}),
    }

    const [users, total, byRole] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          points: true,
          isActive: true,
          createdAt: true,
          _count: {
            select: { questions: true, papers: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.user.count({ where }),
      prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    ])

    const roleCounts = Object.fromEntries(
      byRole.map((r) => [r.role, r._count._all])
    )

    return NextResponse.json({ users, total, roleCounts })
  } catch (error) {
    console.error("Admin users error:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}
