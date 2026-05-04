import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { attemptId, questionId, selectedOptionId } = await req.json() as {
      attemptId: string
      questionId: string
      selectedOptionId: string
    }

    const attempt = await prisma.testAttempt.findUnique({
      where: { id: attemptId },
      select: { studentId: true, status: true },
    })

    if (!attempt || attempt.studentId !== session.user.id) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 })
    }
    if (attempt.status !== "IN_PROGRESS") {
      return NextResponse.json({ error: "Test already submitted" }, { status: 400 })
    }

    const selectedOption = await prisma.questionOption.findUnique({
      where: { id: selectedOptionId },
      select: { isCorrect: true },
    })

    const isCorrect = selectedOption?.isCorrect ?? false

    await prisma.testResponse.upsert({
      where: { attemptId_questionId: { attemptId, questionId } },
      create: { attemptId, questionId, selectedOptionId, isCorrect },
      update: { selectedOptionId, isCorrect },
    })

    return NextResponse.json({ saved: true, isCorrect })
  } catch (error) {
    console.error("Save answer error:", error)
    return NextResponse.json({ error: "Failed to save answer" }, { status: 500 })
  }
}
