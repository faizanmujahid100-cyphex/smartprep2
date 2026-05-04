import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"
import { geminiModel } from "@/lib/gemini"

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session || !["TEACHER", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json(
        { error: "Teacher or Admin access required" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { topicId, count = 5, difficulty = "MEDIUM" } = body

    if (!topicId) {
      return NextResponse.json(
        { error: "topicId is required" },
        { status: 400 }
      )
    }

    if (count < 1 || count > 20) {
      return NextResponse.json(
        { error: "count must be between 1 and 20" },
        { status: 400 }
      )
    }

    const topic = await prisma.topic.findUnique({
      where: { id: topicId },
      include: {
        subject: { select: { name: true } },
      },
    })

    if (!topic) {
      return NextResponse.json(
        { error: "Topic not found" },
        { status: 404 }
      )
    }

    const prompt = `You are an expert academic question generator for university-level Computer Science courses.

Generate exactly ${count} multiple choice questions (MCQs) for:
- Subject: ${topic.subject.name}
- Topic: ${topic.name}
- Difficulty: ${difficulty}
- Level: University undergraduate (BS Computer Science)

Requirements:
- Each question must have exactly 4 options
- Exactly 1 option must be correct
- Questions must be conceptual and test understanding, not just memory
- Questions must be unique and not repeat the same concept
- For EASY: test basic definitions and simple concepts
- For MEDIUM: test application and understanding
- For HARD: test analysis, comparison, and problem solving

Respond with ONLY a valid JSON array, no markdown, no explanation:
[
  {
    "text": "question text here",
    "difficulty": "${difficulty}",
    "marks": 2,
    "correctAnswer": "the correct option text",
    "options": [
      {"optionText": "option 1", "isCorrect": true, "sequence": 1},
      {"optionText": "option 2", "isCorrect": false, "sequence": 2},
      {"optionText": "option 3", "isCorrect": false, "sequence": 3},
      {"optionText": "option 4", "isCorrect": false, "sequence": 4}
    ]
  }
]`

    const result = await geminiModel.generateContent(prompt)
    const responseText = result.response.text().trim()

    let questions
    try {
      const cleaned = responseText
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim()
      questions = JSON.parse(cleaned)
    } catch {
      console.error("Failed to parse Gemini response:", responseText)
      return NextResponse.json(
        { error: "AI generation failed. Please try again." },
        { status: 500 }
      )
    }

    if (!Array.isArray(questions)) {
      return NextResponse.json(
        { error: "Invalid response from AI. Please try again." },
        { status: 500 }
      )
    }

    // Save generated questions to database
    const savedQuestions = await prisma.$transaction(
      questions.map((q: any) =>
        prisma.question.create({
          data: {
            topicId,
            teacherId: session.user.id,
            text: q.text,
            type: "MCQ",
            difficulty: difficulty as "EASY" | "MEDIUM" | "HARD",
            marks: q.marks || 2,
            correctAnswer: q.correctAnswer,
            source: "AI_GENERATED",
            isApproved: true, // AI generated questions are auto-approved
            options: {
              create: q.options.map((opt: any) => ({
                optionText: opt.optionText,
                isCorrect: opt.isCorrect,
                sequence: opt.sequence,
              })),
            },
          },
          include: { options: true },
        })
      )
    )

    return NextResponse.json({
      message: `${savedQuestions.length} questions generated and saved successfully`,
      questions: savedQuestions,
      topic: { id: topic.id, name: topic.name },
      subject: topic.subject.name,
    })
  } catch (error) {
    console.error("Generate questions error:", error)
    return NextResponse.json(
      { error: "Failed to generate questions. Please try again." },
      { status: 500 }
    )
  }
}
