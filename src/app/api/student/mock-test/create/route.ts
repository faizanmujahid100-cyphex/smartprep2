import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== "STUDENT") {
      return NextResponse.json({ error: "Student access required" }, { status: 403 })
    }

    const body = await req.json()
    const {
      subjectId,
      topicIds,
      mcqCount = 10,
      difficulty = "MIXED",
    } = body as {
      subjectId: string
      topicIds: string[]
      mcqCount?: number
      difficulty?: string
    }

    if (!subjectId || !topicIds || topicIds.length === 0) {
      return NextResponse.json(
        { error: "Please select a subject and at least one topic" },
        { status: 400 }
      )
    }
    if (mcqCount < 5 || mcqCount > 50) {
      return NextResponse.json(
        { error: "MCQ count must be between 5 and 50" },
        { status: 400 }
      )
    }

    const availableQuestions = await prisma.question.findMany({
      where: {
        topicId: { in: topicIds },
        isApproved: true,
        type: "MCQ",
        ...(difficulty !== "MIXED" ? { difficulty: difficulty as "EASY" | "MEDIUM" | "HARD" } : {}),
      },
      include: {
        options: { orderBy: { sequence: "asc" } },
        topic: { select: { name: true, id: true } },
      },
    })

    if (availableQuestions.length === 0) {
      return NextResponse.json(
        {
          error: "No MCQ questions available for selected topics.",
          hint: "Try selecting different topics or difficulty level.",
        },
        { status: 400 }
      )
    }

    const shuffled = availableQuestions.sort(() => Math.random() - 0.5)
    const selected = shuffled.slice(0, Math.min(mcqCount, shuffled.length))
    const actualCount = selected.length
    const durationMinutes = Math.max(10, actualCount * 2)

    const subject = await prisma.subject.findUnique({
      where: { id: subjectId },
      select: { name: true },
    })

    const topics = await prisma.topic.findMany({
      where: { id: { in: topicIds } },
      select: { id: true, name: true },
    })

    const mockPaper = await prisma.questionPaper.create({
      data: {
        title: `Mock Test — ${subject?.name ?? "Practice"} — ${new Date().toLocaleDateString("en-PK")}`,
        createdBy: session.user.id,
        totalMarks: actualCount,
        durationMinutes,
        totalQuestions: actualCount,
        mixDbPercentage: 100,
        mixAiPercentage: 0,
        mixPastPaperPercentage: 0,
        isPublished: false,
        expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000),
        items: {
          create: selected.map((q, i) => ({
            questionId: q.id,
            sequenceNumber: i + 1,
            marks: 1,
          })),
        },
      },
    })

    const attempt = await prisma.testAttempt.create({
      data: {
        paperId: mockPaper.id,
        studentId: session.user.id,
        status: "IN_PROGRESS",
      },
    })

    const questionsForTest = selected.map((q, i) => ({
      id: q.id,
      sequenceNumber: i + 1,
      text: q.text,
      difficulty: q.difficulty,
      topicId: q.topic.id,
      topicName: q.topic.name,
      marks: 1,
      options: q.options.map(opt => ({
        id: opt.id,
        optionText: opt.optionText,
        sequence: opt.sequence,
      })),
    }))

    return NextResponse.json({
      success: true,
      attemptId: attempt.id,
      paperId: mockPaper.id,
      questions: questionsForTest,
      totalQuestions: actualCount,
      totalMarks: actualCount,
      durationMinutes,
      subjectName: subject?.name ?? "",
      topics: topics.map(t => t.name),
      warningMessage:
        actualCount < mcqCount
          ? `Only ${actualCount} questions available. Test will have ${actualCount} questions.`
          : null,
    })
  } catch (error) {
    console.error("Mock test create error:", error)
    return NextResponse.json(
      { error: "Failed to create mock test. Please try again." },
      { status: 500 }
    )
  }
}
