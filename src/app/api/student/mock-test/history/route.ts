import { NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET() {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const attempts = await prisma.testAttempt.findMany({
      where: { studentId: session.user.id, status: "SUBMITTED" },
      include: { result: true },
      orderBy: { startedAt: "desc" },
    })

    const completedAttempts = attempts.filter(a => a.result)
    const totalTests = completedAttempts.length
    const avgPercentage =
      totalTests > 0
        ? Math.round(
            completedAttempts.reduce((sum, a) => sum + (a.result?.percentage ?? 0), 0) / totalTests
          )
        : 0
    const bestPercentage =
      totalTests > 0
        ? Math.max(...completedAttempts.map(a => a.result?.percentage ?? 0))
        : 0

    const topicMap: Record<
      string,
      { topicName: string; totalCorrect: number; totalQuestions: number; testCount: number }
    > = {}

    completedAttempts.forEach(attempt => {
      if (!attempt.result?.topicWiseAccuracy) return
      const topicData = attempt.result.topicWiseAccuracy as Record<
        string,
        { correct: number; total: number }
      >
      Object.entries(topicData).forEach(([topicName, data]) => {
        if (!topicMap[topicName]) {
          topicMap[topicName] = { topicName, totalCorrect: 0, totalQuestions: 0, testCount: 0 }
        }
        topicMap[topicName].totalCorrect += data.correct ?? 0
        topicMap[topicName].totalQuestions += data.total ?? 0
        topicMap[topicName].testCount += 1
      })
    })

    const topicPerformance = Object.values(topicMap)
      .map(topic => {
        const percentage =
          topic.totalQuestions > 0
            ? Math.round((topic.totalCorrect / topic.totalQuestions) * 100)
            : 0
        return {
          topicName: topic.topicName,
          percentage,
          totalCorrect: topic.totalCorrect,
          totalQuestions: topic.totalQuestions,
          testCount: topic.testCount,
          category: percentage >= 75 ? "strong" : percentage >= 50 ? "average" : "weak",
        }
      })
      .sort((a, b) => b.percentage - a.percentage)

    const uniqueTopics = Object.keys(topicMap).length

    return NextResponse.json({
      attempts: attempts.map(a => ({
        attemptId: a.id,
        startedAt: a.startedAt,
        submittedAt: a.submittedAt,
        timeSpentSeconds: a.timeSpentSeconds,
        result: a.result
          ? {
              percentage: a.result.percentage,
              grade: a.result.grade,
              obtainedMarks: a.result.obtainedMarks,
              totalMarks: a.result.totalMarks,
              correctAnswers: a.result.correctAnswers,
              wrongAnswers: a.result.wrongAnswers,
              skippedQuestions: a.result.skippedQuestions,
              topicWiseAccuracy: a.result.topicWiseAccuracy,
            }
          : null,
      })),
      stats: { totalTests, avgPercentage, bestPercentage, uniqueTopics },
      topicPerformance,
      summary: {
        strong: topicPerformance.filter(t => t.category === "strong"),
        average: topicPerformance.filter(t => t.category === "average"),
        weak: topicPerformance.filter(t => t.category === "weak"),
      },
    })
  } catch (error) {
    console.error("Mock test history error:", error)
    return NextResponse.json({ error: "Failed to fetch history" }, { status: 500 })
  }
}
