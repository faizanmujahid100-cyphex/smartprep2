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
                    options: {
                      select: {
                        id: true,
                        optionText: true,
                        sequence: true,
                        questionId: true,
                        // isCorrect intentionally excluded — answers hidden during test
                      },
                      orderBy: { sequence: "asc" },
                    },
                    topic: { select: { id: true, name: true } },
                  },
                },
              },
              orderBy: { sequenceNumber: "asc" },
            },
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

    if (attempt.status === "SUBMITTED") {
      return NextResponse.json(
        { error: "This test has already been submitted" },
        { status: 400 }
      )
    }

    // Fetch existing responses
    const responses = await prisma.testResponse.findMany({
      where: { attemptId },
      select: { questionId: true, selectedOptionId: true, isCorrect: true },
    })

    return NextResponse.json({ attempt, responses })
  } catch (error) {
    console.error("Test details error:", error)
    return NextResponse.json(
      { error: "Failed to fetch test details" },
      { status: 500 }
    )
  }
}
