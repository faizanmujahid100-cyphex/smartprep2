import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session || !["STUDENT", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json(
        { error: "Student or Admin access required" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { paperId } = body

    if (!paperId) {
      return NextResponse.json({ error: "paperId is required" }, { status: 400 })
    }

    // Check if paper exists
    const paper = await prisma.questionPaper.findUnique({
      where: { id: paperId },
      include: {
        items: {
          include: {
            question: {
              include: {
                options: {
                  orderBy: { sequence: "asc" },
                },
                topic: {
                  select: { id: true, name: true },
                },
              },
            },
          },
          orderBy: { sequenceNumber: "asc" },
        },
      },
    })

    if (!paper) {
      return NextResponse.json({ error: "Paper not found" }, { status: 404 })
    }

    // Check if student has already completed this paper
    const existingAttempt = await prisma.testAttempt.findFirst({
      where: {
        studentId: session.user.id,
        paperId,
        status: "SUBMITTED",
      },
    })

    if (existingAttempt) {
      return NextResponse.json(
        { error: "You have already attempted this paper" },
        { status: 409 }
      )
    }

    // Create test attempt
    const attempt = await prisma.testAttempt.create({
      data: {
        studentId: session.user.id,
        paperId,
        status: "IN_PROGRESS",
        startedAt: new Date(),
      },
    })

    // Shuffle options for each question and exclude isCorrect field
    const paperWithShuffledOptions = {
      ...paper,
      items: paper.items.map((item) => ({
        ...item,
        question: {
          ...item.question,
          options: item.question.options
            .map((opt) => ({
              id: opt.id,
              optionText: opt.optionText,
              sequence: opt.sequence,
              questionId: opt.questionId,
              createdAt: opt.createdAt,
              // isCorrect is excluded
            }))
            .sort(() => Math.random() - 0.5), // Shuffle
        },
      })),
    }

    return NextResponse.json({
      message: "Test started successfully",
      attemptId: attempt.id,
      paper: paperWithShuffledOptions,
      startedAt: attempt.startedAt,
    })
  } catch (error) {
    console.error("Start test error:", error)
    return NextResponse.json(
      { error: "Failed to start test. Please try again." },
      { status: 500 }
    )
  }
}
