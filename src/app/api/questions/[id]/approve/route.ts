import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await auth()

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { approved, notes } = body

    if (typeof approved !== "boolean") {
      return NextResponse.json(
        { error: "approved field must be a boolean" },
        { status: 400 }
      )
    }

    // Fetch the question to get submitter info
    const existingQuestion = await prisma.question.findUnique({
      where: { id },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    })

    if (!existingQuestion) {
      return NextResponse.json(
        { error: "Question not found" },
        { status: 404 }
      )
    }

    // Don't process if already in the same state
    if (existingQuestion.isApproved === approved) {
      return NextResponse.json(
        {
          error: `Question is already ${approved ? "approved" : "rejected"}`,
        },
        { status: 400 }
      )
    }

    // Process approval/rejection in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update question approval status
      const question = await tx.question.update({
        where: { id },
        data: {
          isApproved: approved,
          approvalNotes: notes || null,
        },
      })

      let notification
      let transaction
      let aiValidation

      if (approved) {
        // Create AI validation record for approved question
        aiValidation = await tx.aIValidation.create({
          data: {
            questionId: id,
            validationStatus: "APPROVED",
            isDuplicate: false,
            validatedAt: new Date(),
          },
        })

        // Credit points to teacher (only if submitter is a TEACHER)
        if (existingQuestion.teacher?.role === "TEACHER") {
          const currentUser = await tx.user.findUnique({
            where: { id: existingQuestion.teacher.id },
            select: { points: true },
          })
          const balanceBefore = currentUser?.points ?? 0

          await tx.user.update({
            where: { id: existingQuestion.teacher.id },
            data: { points: { increment: 10 } },
          })

          // Create transaction record
          transaction = await tx.transaction.create({
            data: {
              userId: existingQuestion.teacher.id,
              type: "EARN",
              amountPoints: 10,
              reason: "Question approved",
              referenceType: "question",
              referenceId: id,
              balanceBefore,
              balanceAfter: balanceBefore + 10,
            },
          })
        }

        // Create notification for teacher
        if (existingQuestion.teacher) {
          notification = await tx.notification.create({
            data: {
              userId: existingQuestion.teacher.id,
              type: "QUESTION",
              title: "Question Approved",
              message: `Your question has been approved${
                existingQuestion.teacher.role === "TEACHER"
                  ? " and you earned 10 points"
                  : ""
              }!`,
              referenceId: id,
            },
          })
        }
      } else {
        // Create notification for rejection
        if (existingQuestion.teacher) {
          notification = await tx.notification.create({
            data: {
              userId: existingQuestion.teacher.id,
              type: "QUESTION",
              title: "Question Rejected",
              message: notes
                ? `Your question was rejected. Reason: ${notes}`
                : "Your question was rejected. Please review and resubmit.",
              referenceId: id,
            },
          })
        }
      }

      return { question, notification, transaction, aiValidation }
    })

    return NextResponse.json({
      message: `Question ${approved ? "approved" : "rejected"} successfully`,
      question: result.question,
      pointsAwarded: approved && existingQuestion.teacher?.role === "TEACHER" ? 10 : 0,
    })
  } catch (error) {
    console.error("Approve question error:", error)
    return NextResponse.json(
      { error: "Failed to process question approval" },
      { status: 500 }
    )
  }
}
