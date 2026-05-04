import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const question = await prisma.question.findUnique({
      where: { id },
      include: {
        topic: {
          select: {
            id: true,
            name: true,
            subject: {
              select: {
                id: true,
                name: true,
                courseCode: true,
              },
            },
          },
        },
        options: {
          orderBy: { sequence: "asc" },
        },
        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    if (!question) {
      return NextResponse.json(
        { error: "Question not found" },
        { status: 404 }
      )
    }

    return NextResponse.json({ question })
  } catch (error) {
    console.error("Get question error:", error)
    return NextResponse.json(
      { error: "Failed to fetch question" },
      { status: 500 }
    )
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await auth()

    if (!session) {
      return NextResponse.json(
        { error: "You must be logged in" },
        { status: 401 }
      )
    }

    // Fetch the question to check ownership
    const existingQuestion = await prisma.question.findUnique({
      where: { id },
      include: {
        teacher: {
          select: { id: true },
        },
      },
    })

    if (!existingQuestion) {
      return NextResponse.json(
        { error: "Question not found" },
        { status: 404 }
      )
    }

    // Check permissions
    const isAdmin = session.user.role === "ADMIN"
    const isOwner = existingQuestion.teacher?.id === session.user.id
    const isTeacher = session.user.role === "TEACHER"

    if (!isAdmin && !(isTeacher && isOwner)) {
      return NextResponse.json(
        { error: "You can only edit your own questions" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { text, difficulty, marks, correctAnswer, options } = body

    // Validate marks if provided
    if (marks !== undefined && (marks < 1 || marks > 10)) {
      return NextResponse.json(
        { error: "Marks must be between 1 and 10" },
        { status: 400 }
      )
    }

    // Update question and options in a transaction
    const updatedQuestion = await prisma.$transaction(async (tx) => {
      // Update question
      const question = await tx.question.update({
        where: { id },
        data: {
          ...(text && { text: text.trim() }),
          ...(difficulty && { difficulty }),
          ...(marks !== undefined && { marks }),
          ...(correctAnswer !== undefined && {
            correctAnswer: correctAnswer?.trim() || null,
          }),
        },
      })

      // Update options if provided
      if (options && Array.isArray(options)) {
        // Delete existing options
        await tx.questionOption.deleteMany({
          where: { questionId: id },
        })

        // Create new options
        if (options.length > 0) {
          await tx.questionOption.createMany({
            data: options.map((opt: any, index: number) => ({
              questionId: id,
              optionText: opt.optionText.trim(),
              isCorrect: opt.isCorrect || false,
              sequence: opt.sequence !== undefined ? opt.sequence : index + 1,
            })),
          })
        }
      }

      // Fetch updated question with options
      return await tx.question.findUnique({
        where: { id },
        include: {
          options: {
            orderBy: { sequence: "asc" },
          },
          topic: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      })
    })

    return NextResponse.json({
      message: "Question updated successfully",
      question: updatedQuestion,
    })
  } catch (error) {
    console.error("Update question error:", error)
    return NextResponse.json(
      { error: "Failed to update question" },
      { status: 500 }
    )
  }
}

export async function DELETE(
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

    // Check if question exists
    const question = await prisma.question.findUnique({
      where: { id },
      include: {
        _count: {
          select: { paperItems: true },
        },
      },
    })

    if (!question) {
      return NextResponse.json(
        { error: "Question not found" },
        { status: 404 }
      )
    }

    // Check if question is referenced in any question papers
    if (question._count.paperItems > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete question. It is used in ${question._count.paperItems} question paper(s). Remove it from all papers first.`,
        },
        { status: 409 }
      )
    }

    // Delete question and its options in a transaction
    await prisma.$transaction(async (tx) => {
      // Delete options first (due to foreign key constraint)
      await tx.questionOption.deleteMany({
        where: { questionId: id },
      })

      // Delete AI validations if any
      await tx.aIValidation.deleteMany({
        where: { questionId: id },
      })

      // Delete the question
      await tx.question.delete({
        where: { id },
      })
    })

    return NextResponse.json({ message: "Question deleted successfully" })
  } catch (error) {
    console.error("Delete question error:", error)
    return NextResponse.json(
      { error: "Failed to delete question" },
      { status: 500 }
    )
  }
}
