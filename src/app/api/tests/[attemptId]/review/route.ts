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

    const attempt = await prisma.testAttempt.findUnique({
      where: { id: attemptId },
      include: {
        paper: {
          include: {
            items: {
              include: {
                question: {
                  include: {
                    options: { orderBy: { sequence: "asc" } },
                    topic: { select: { id: true, name: true } },
                  },
                },
              },
              orderBy: { sequenceNumber: "asc" },
            },
          },
        },
        responses: {
          select: {
            questionId: true,
            selectedOptionId: true,
            isCorrect: true,
          },
        },
      },
    })

    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 })
    }

    if (attempt.studentId !== session.user.id) {
      return NextResponse.json(
        { error: "This attempt does not belong to you" },
        { status: 403 }
      )
    }

    if (attempt.status !== "SUBMITTED") {
      return NextResponse.json(
        { error: "Test must be submitted before reviewing" },
        { status: 400 }
      )
    }

    return NextResponse.json({ attempt })
  } catch (error) {
    console.error("Review error:", error)
    return NextResponse.json(
      { error: "Failed to fetch review data" },
      { status: 500 }
    )
  }
}
