import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params
    const session = await auth()

    if (!session) {
      return NextResponse.json({ error: "You must be logged in" }, { status: 401 })
    }

    // Verify attempt exists and belongs to user
    const attempt = await prisma.testAttempt.findUnique({
      where: { id: attemptId },
      include: {
        paper: {
          include: {
            items: {
              include: {
                question: {
                  include: {
                    topic: {
                      select: { id: true, name: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!attempt) {
      return NextResponse.json({ error: "Test attempt not found" }, { status: 404 })
    }

    if (attempt.studentId !== session.user.id) {
      return NextResponse.json(
        { error: "This test attempt does not belong to you" },
        { status: 403 }
      )
    }

    if (attempt.status !== "IN_PROGRESS") {
      return NextResponse.json(
        { error: "This test has already been submitted" },
        { status: 400 }
      )
    }

    // Calculate time spent
    const timeSpentSeconds = Math.floor(
      (new Date().getTime() - attempt.startedAt.getTime()) / 1000
    )

    // Fetch all responses for this attempt
    const responses = await prisma.testResponse.findMany({
      where: { attemptId },
      include: {
        question: {
          include: {
            topic: {
              select: { id: true, name: true },
            },
          },
        },
      },
    })

    // Calculate marks
    const totalQuestions = attempt.paper.items.length
    const totalMarks = attempt.paper.totalMarks
    const correctAnswers = responses.filter((r) => r.isCorrect).length
    const wrongAnswers = responses.filter((r) => !r.isCorrect).length
    const skippedQuestions = totalQuestions - responses.length

    // Calculate obtained marks (each question worth equal marks)
    const marksPerQuestion = totalMarks / totalQuestions
    const obtainedMarks = Math.round(correctAnswers * marksPerQuestion * 100) / 100

    const percentage = Math.round((obtainedMarks / totalMarks) * 100 * 100) / 100
    const accuracy = Math.round((correctAnswers / totalQuestions) * 100 * 100) / 100

    // Determine grade
    let grade: "A" | "B" | "C" | "D" | "F"
    if (percentage >= 90) grade = "A"
    else if (percentage >= 80) grade = "B"
    else if (percentage >= 70) grade = "C"
    else if (percentage >= 60) grade = "D"
    else grade = "F"

    // Calculate topic-wise accuracy
    const topicStats: Record<
      string,
      { correct: number; total: number; percentage: number }
    > = {}

    for (const item of attempt.paper.items) {
      const topicName = item.question.topic.name
      const response = responses.find((r) => r.questionId === item.questionId)

      if (!topicStats[topicName]) {
        topicStats[topicName] = { correct: 0, total: 0, percentage: 0 }
      }

      topicStats[topicName].total++
      if (response && response.isCorrect) {
        topicStats[topicName].correct++
      }
    }

    // Calculate percentages
    for (const topic in topicStats) {
      const stats = topicStats[topic]
      stats.percentage = Math.round((stats.correct / stats.total) * 100 * 100) / 100
    }

    // Update attempt and create result in transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update attempt
      await tx.testAttempt.update({
        where: { id: attemptId },
        data: {
          status: "SUBMITTED",
          isSubmitted: true,
          submittedAt: new Date(),
          timeSpentSeconds,
        },
      })

      // Create result
      const newResult = await tx.result.create({
        data: {
          attemptId,
          obtainedMarks,
          totalMarks,
          percentage,
          grade,
          correctAnswers,
          wrongAnswers,
          skippedQuestions,
          accuracy,
          timeAnalysis: { timeSpentSeconds },
          topicWiseAccuracy: topicStats as any,
        },
      })

      // Create notification
      await tx.notification.create({
        data: {
          userId: session.user.id,
          type: "TEST",
          title: "Test Submitted",
          message: `You scored ${obtainedMarks}/${totalMarks} (${percentage}%) - Grade: ${grade}`,
          referenceType: "test",
          referenceId: attemptId,
        },
      })

      return newResult
    })

    return NextResponse.json({
      message: "Test submitted successfully",
      result: {
        id: result.id,
        obtainedMarks,
        totalMarks,
        percentage,
        grade,
        correctAnswers,
        wrongAnswers,
        skippedQuestions,
        accuracy,
        timeSpentSeconds,
        topicWiseAccuracy: topicStats,
      },
    })
  } catch (error) {
    console.error("Submit test error:", error)
    return NextResponse.json(
      { error: "Failed to submit test. Please try again." },
      { status: 500 }
    )
  }
}
