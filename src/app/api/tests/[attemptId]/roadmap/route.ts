import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"
import { geminiModel } from "@/lib/gemini"

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params
    const session = await auth()

    if (!session || session.user.role !== "STUDENT") {
      return NextResponse.json(
        { error: "Student access required" },
        { status: 403 }
      )
    }

    // Fetch result with attempt and paper info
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

    // Verify attempt is submitted
    if (result.attempt.status !== "SUBMITTED") {
      return NextResponse.json(
        { error: "Test must be submitted before generating roadmap" },
        { status: 400 }
      )
    }

    // Format topic-wise accuracy for prompt
    const topicStats = result.topicWiseAccuracy as Record<
      string,
      { correct: number; total: number; percentage: number }
    >

    const topicPerformanceText = Object.entries(topicStats)
      .map(
        ([topic, stats]) =>
          `  - ${topic}: ${stats.correct}/${stats.total} correct (${stats.percentage}%)`
      )
      .join("\n")

    // Build Gemini prompt
    const prompt = `You are an academic advisor for a Pakistani university student.
A student just completed a mock test with these results:
- Paper: ${result.attempt.paper.title}
- Score: ${result.obtainedMarks}/${result.totalMarks} (${result.percentage}%)
- Grade: ${result.grade}
- Accuracy: ${result.accuracy}%
- Correct Answers: ${result.correctAnswers}
- Wrong Answers: ${result.wrongAnswers}
- Skipped Questions: ${result.skippedQuestions}

Topic Performance:
${topicPerformanceText}

Generate a personalized study roadmap with:
1. Overall assessment (2 sentences)
2. Strong topics (topics above 70%)
3. Weak topics needing focus (topics below 70%)
4. Specific study recommendations for each weak topic
5. Suggested study schedule for the next 7 days
6. Motivational closing message

Keep it practical, specific, and encouraging.
Format with clear headings using ## for sections.`

    try {
      const aiResult = await geminiModel.generateContent(prompt)
      const roadmap = aiResult.response.text().trim()

      return NextResponse.json({
        roadmap,
        result: {
          percentage: result.percentage,
          grade: result.grade,
          obtainedMarks: result.obtainedMarks,
          totalMarks: result.totalMarks,
          topicWiseAccuracy: topicStats,
        },
      })
    } catch (error) {
      console.error("Gemini API error:", error)
      return NextResponse.json(
        { error: "Failed to generate roadmap. Please try again." },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Generate roadmap error:", error)
    return NextResponse.json(
      { error: "Failed to generate roadmap. Please try again." },
      { status: 500 }
    )
  }
}
