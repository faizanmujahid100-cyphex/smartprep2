import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params
    const session = await auth()

    if (!session) {
      return NextResponse.json({ error: "You must be logged in" }, { status: 401 })
    }

    // Find result with attempt and paper info
    const result = await prisma.result.findUnique({
      where: { attemptId },
      include: {
        attempt: {
          include: {
            paper: true,
          },
        },
      },
    })

    if (!result) {
      return NextResponse.json({ error: "Result not found" }, { status: 404 })
    }

    // Verify result belongs to user
    if (result.attempt.studentId !== session.user.id) {
      return NextResponse.json(
        { error: "This result does not belong to you" },
        { status: 403 }
      )
    }

    // Calculate time analysis
    const timeSpentSeconds = result.attempt.timeSpentSeconds ?? 0
    const timeAnalysis = {
      totalSeconds: timeSpentSeconds,
      minutes: Math.floor(timeSpentSeconds / 60),
      seconds: timeSpentSeconds % 60,
      formatted: `${Math.floor(timeSpentSeconds / 60)}m ${timeSpentSeconds % 60}s`,
    }

    return NextResponse.json({
      result: {
        id: result.id,
        obtainedMarks: result.obtainedMarks,
        totalMarks: result.totalMarks,
        percentage: result.percentage,
        grade: result.grade,
        correctAnswers: result.correctAnswers,
        wrongAnswers: result.wrongAnswers,
        skippedQuestions: result.skippedQuestions,
        accuracy: result.accuracy,
        topicWiseAccuracy: result.topicWiseAccuracy,
        timeAnalysis,
        gradedAt: result.gradedAt,
      },
      attempt: {
        id: result.attempt.id,
        startedAt: result.attempt.startedAt,
        submittedAt: result.attempt.submittedAt,
        status: result.attempt.status,
      },
      paper: {
        id: result.attempt.paper.id,
        title: result.attempt.paper.title,
        totalQuestions: result.attempt.paper.totalQuestions,
        totalMarks: result.attempt.paper.totalMarks,
      },
    })
  } catch (error) {
    console.error("Get result error:", error)
    return NextResponse.json(
      { error: "Failed to fetch result. Please try again." },
      { status: 500 }
    )
  }
}
