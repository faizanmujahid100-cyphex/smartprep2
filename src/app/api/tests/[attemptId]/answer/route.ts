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

    const body = await req.json()
    const { questionId, selectedOptionId } = body

    if (!questionId || !selectedOptionId) {
      return NextResponse.json(
        { error: "questionId and selectedOptionId are required" },
        { status: 400 }
      )
    }

    // Verify attempt exists and belongs to user
    const attempt = await prisma.testAttempt.findUnique({
      where: { id: attemptId },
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

    // Find the correct answer
    const correctOption = await prisma.questionOption.findFirst({
      where: {
        questionId,
        isCorrect: true,
      },
    })

    if (!correctOption) {
      return NextResponse.json(
        { error: "Question or correct answer not found" },
        { status: 404 }
      )
    }

    const isCorrect = correctOption.id === selectedOptionId

    // Check if answer already exists
    const existingResponse = await prisma.testResponse.findFirst({
      where: {
        attemptId,
        questionId,
      },
    })

    let response
    if (existingResponse) {
      // Update existing response
      response = await prisma.testResponse.update({
        where: { id: existingResponse.id },
        data: {
          selectedOptionId,
          isCorrect,
        },
      })
    } else {
      // Create new response
      response = await prisma.testResponse.create({
        data: {
          attemptId,
          questionId,
          selectedOptionId,
          isCorrect,
        },
      })
    }

    return NextResponse.json({
      saved: true,
      responseId: response.id,
      isCorrect, // Optional: you can remove this if you don't want to reveal correctness immediately
    })
  } catch (error) {
    console.error("Save answer error:", error)
    return NextResponse.json(
      { error: "Failed to save answer. Please try again." },
      { status: 500 }
    )
  }
}
