import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await auth()

    if (!session) {
      return NextResponse.json(
        { error: "You must be logged in" },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(req.url)
    const topicId = searchParams.get("topicId")
    const difficulty = searchParams.get("difficulty")
    const source = searchParams.get("source")
    const isApproved = searchParams.get("isApproved")

    const whereClause: any = {}

    if (topicId) {
      whereClause.topicId = topicId
    }

    if (difficulty) {
      whereClause.difficulty = difficulty
    }

    if (source) {
      whereClause.source = source
    }

    const type = searchParams.get("type")
    if (type) {
      whereClause.type = type
    }

    if (isApproved !== null && isApproved !== undefined) {
      whereClause.isApproved = isApproved === "true"
    }

    const questions = await prisma.question.findMany({
      where: whereClause,
      include: {
        topic: {
          select: {
            id: true,
            name: true,
            subject: {
              select: {
                id: true,
                name: true,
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
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({ questions })
  } catch (error) {
    console.error("Get questions error:", error)
    return NextResponse.json(
      { error: "Failed to fetch questions" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session) {
      return NextResponse.json(
        { error: "You must be logged in" },
        { status: 401 }
      )
    }

    if (session.user.role !== "TEACHER" && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only teachers and admins can create questions" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const {
      topicId,
      text,
      type,
      difficulty,
      marks,
      correctAnswer,
      source,
      yearPosted,
      boardSession,
      options,
    } = body

    // Validate required fields
    if (!topicId || !text || !type || !difficulty || !marks) {
      return NextResponse.json(
        { error: "topicId, text, type, difficulty, and marks are required" },
        { status: 400 }
      )
    }

    // Validate marks range
    if (marks < 1 || marks > 10) {
      return NextResponse.json(
        { error: "Marks must be between 1 and 10" },
        { status: 400 }
      )
    }

    // Validate topic exists
    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
    })

    if (!topic) {
      return NextResponse.json(
        { error: "Topic not found" },
        { status: 404 }
      )
    }

    // Validate MCQ questions
    if (type === "MCQ") {
      if (!options || options.length < 1) {
        return NextResponse.json(
          { error: "MCQ questions must have at least 1 option" },
          { status: 400 }
        )
      }

      const correctOptions = options.filter((opt: any) => opt.isCorrect)
      if (correctOptions.length !== 1) {
        return NextResponse.json(
          { error: "MCQ questions must have exactly 1 correct option" },
          { status: 400 }
        )
      }
    }

    // Create question and options in a transaction
    const question = await prisma.$transaction(async (tx) => {
      const newQuestion = await tx.question.create({
        data: {
          topicId,
          text: text.trim(),
          type,
          difficulty,
          marks,
          correctAnswer: correctAnswer?.trim() || null,
          source: source || "TEACHER",
          yearPosted: yearPosted || null,
          boardSession: boardSession || null,
          teacherId: session.user.id,
          isApproved: session.user.role === "ADMIN", // Auto-approve admin questions
        },
      })

      // Create options if provided
      if (options && options.length > 0) {
        await tx.questionOption.createMany({
          data: options.map((opt: any, index: number) => ({
            questionId: newQuestion.id,
            optionText: opt.optionText.trim(),
            isCorrect: opt.isCorrect || false,
            sequence: opt.sequence !== undefined ? opt.sequence : index + 1,
          })),
        })
      }

      // Fetch the created question with options
      return await tx.question.findUnique({
        where: { id: newQuestion.id },
        include: {
          options: {
            orderBy: { sequence: "asc" },
          },
          topic: {
            select: {
              id: true,
              name: true,
              subject: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      })
    })

    return NextResponse.json(
      { message: "Question created successfully", question },
      { status: 201 }
    )
  } catch (error) {
    console.error("Create question error:", error)
    return NextResponse.json(
      { error: "Failed to create question" },
      { status: 500 }
    )
  }
}
