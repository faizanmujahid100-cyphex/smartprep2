import { NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET() {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ error: "You must be logged in" }, { status: 401 })
    }

    const attempts = await prisma.testAttempt.findMany({
      where: { studentId: session.user.id },
      include: {
        paper: {
          select: {
            id: true,
            title: true,
            totalMarks: true,
            totalQuestions: true,
            durationMinutes: true,
          },
        },
        result: true,
      },
      orderBy: { startedAt: "desc" },
    })

    const completedAttempts = attempts.filter((a) => a.result)
    const totalTests = attempts.length
    const avgPercentage =
      completedAttempts.length > 0
        ? Math.round(
            (completedAttempts.reduce(
              (sum, a) => sum + (a.result?.percentage ?? 0),
              0
            ) /
              completedAttempts.length) *
              100
          ) / 100
        : 0
    const bestPercentage =
      completedAttempts.length > 0
        ? Math.max(...completedAttempts.map((a) => a.result?.percentage ?? 0))
        : 0
    const totalTimeSeconds = attempts.reduce(
      (sum, a) => sum + (a.timeSpentSeconds ?? 0),
      0
    )

    return NextResponse.json({
      attempts,
      stats: { totalTests, avgPercentage, bestPercentage, totalTimeSeconds },
    })
  } catch (error) {
    console.error("History error:", error)
    return NextResponse.json({ error: "Failed to fetch history" }, { status: 500 })
  }
}
