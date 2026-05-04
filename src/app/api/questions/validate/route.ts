import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"
import { geminiModel } from "@/lib/gemini"

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session) {
      return NextResponse.json(
        { error: "You must be logged in" },
        { status: 401 }
      )
    }

    if (!["TEACHER", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json(
        { error: "Only teachers and admins can validate questions" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { questionText, topicId, questionId } = body

    if (!questionText || !topicId) {
      return NextResponse.json(
        { error: "questionText and topicId are required" },
        { status: 400 }
      )
    }

    if (questionText.trim().length < 10) {
      return NextResponse.json(
        { error: "Question text must be at least 10 characters" },
        { status: 400 }
      )
    }

    // Fetch existing approved questions for this topic
    const existingQuestions = await prisma.question.findMany({
      where: {
        topicId,
        isApproved: true,
        // Exclude the question being edited if updating
        ...(questionId && { id: { not: questionId } }),
      },
      select: {
        id: true,
        text: true,
        difficulty: true,
      },
      take: 50, // limit to last 50 to keep prompt size manageable
    })

    // If no existing questions, it cannot be a duplicate
    if (existingQuestions.length === 0) {
      return NextResponse.json({
        isDuplicate: false,
        similarityScore: 0,
        confidenceScore: 1,
        similarQuestions: [],
        feedback: "No existing questions found for this topic. Question is unique.",
        existingQuestionsChecked: 0,
      })
    }

    // Build the Gemini prompt
    const existingQuestionsText = existingQuestions
      .map((q, i) => `${i + 1}. [ID: ${q.id}] ${q.text}`)
      .join("\n")

    const prompt = `You are an academic question bank validator. Your job is to detect semantically duplicate questions even if they are worded differently.

NEW QUESTION TO VALIDATE:
"${questionText.trim()}"

EXISTING QUESTIONS IN THE SAME TOPIC:
${existingQuestionsText}

TASK:
Analyze if the new question is semantically similar or duplicate to any existing question. Two questions are duplicates if they test the same concept in essentially the same way, even if worded differently.

Respond with ONLY a valid JSON object in this exact format, no markdown, no explanation:
{
  "similarityScore": 0.0,
  "confidenceScore": 0.0,
  "isDuplicate": false,
  "similarQuestions": [],
  "feedback": "explanation here"
}

Rules:
- similarityScore: float between 0.0 (completely unique) and 1.0 (exact duplicate)
- confidenceScore: float between 0.0 and 1.0 representing your confidence in this assessment
- isDuplicate: true if similarityScore >= 0.8
- similarQuestions: array of IDs of questions that are similar (empty array if none)
- feedback: one sentence explaining your decision
- Keep feedback under 100 words`

    // Call Gemini API
    const result = await geminiModel.generateContent(prompt)
    const responseText = result.response.text().trim()

    // Parse Gemini response - strip markdown if present
    let parsed
    try {
      const cleaned = responseText
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim()
      parsed = JSON.parse(cleaned)
    } catch {
      console.error("Failed to parse Gemini response:", responseText)
      return NextResponse.json(
        { error: "AI validation failed. Please try again." },
        { status: 500 }
      )
    }

    const validationResult = {
      isDuplicate: Boolean(parsed.isDuplicate),
      similarityScore: Math.min(1, Math.max(0, Number(parsed.similarityScore) || 0)),
      confidenceScore: Math.min(1, Math.max(0, Number(parsed.confidenceScore) || 0)),
      similarQuestions: Array.isArray(parsed.similarQuestions) ? parsed.similarQuestions : [],
      feedback: String(parsed.feedback || "Validation complete"),
      existingQuestionsChecked: existingQuestions.length,
    }

    // If questionId provided, save validation result to AIValidation table
    if (questionId) {
      await prisma.aIValidation.upsert({
        where: { questionId },
        create: {
          questionId,
          isDuplicate: validationResult.isDuplicate,
          similarityScore: validationResult.similarityScore,
          confidenceScore: validationResult.confidenceScore,
          similarQuestions: validationResult.similarQuestions,
          validationStatus: validationResult.isDuplicate ? "REJECTED" : "APPROVED",
          feedback: validationResult.feedback,
        },
        update: {
          isDuplicate: validationResult.isDuplicate,
          similarityScore: validationResult.similarityScore,
          confidenceScore: validationResult.confidenceScore,
          similarQuestions: validationResult.similarQuestions,
          validationStatus: validationResult.isDuplicate ? "REJECTED" : "APPROVED",
          feedback: validationResult.feedback,
        },
      })

      // If not duplicate, approve the question and reward teacher
      if (!validationResult.isDuplicate) {
        const question = await prisma.question.findUnique({
          where: { id: questionId },
          select: { teacherId: true },
        })

        if (question) {
          const teacher = await prisma.user.findUnique({
            where: { id: question.teacherId },
            select: { points: true },
          })

          if (teacher) {
            await prisma.$transaction([
              prisma.question.update({
                where: { id: questionId },
                data: { isApproved: true },
              }),
              prisma.user.update({
                where: { id: question.teacherId },
                data: { points: { increment: 10 } },
              }),
              prisma.transaction.create({
                data: {
                  userId: question.teacherId,
                  type: "EARN",
                  amountPoints: 10,
                  reason: "Question passed AI duplicate check",
                  referenceType: "question",
                  referenceId: questionId,
                  balanceBefore: teacher.points,
                  balanceAfter: teacher.points + 10,
                },
              }),
              prisma.notification.create({
                data: {
                  userId: question.teacherId,
                  type: "QUESTION",
                  title: "Question Approved",
                  message: `Your question passed AI validation. +10 points awarded. ${validationResult.feedback}`,
                  referenceType: "question",
                  referenceId: questionId,
                },
              }),
            ])
          }
        }
      } else {
        // Notify teacher of rejection
        const question = await prisma.question.findUnique({
          where: { id: questionId },
          select: { teacherId: true },
        })

        if (question) {
          await prisma.notification.create({
            data: {
              userId: question.teacherId,
              type: "QUESTION",
              title: "Question Rejected",
              message: `Your question was flagged as duplicate. ${validationResult.feedback}`,
              referenceType: "question",
              referenceId: questionId,
            },
          })
        }
      }
    }

    return NextResponse.json(validationResult)
  } catch (error) {
    console.error("Validation error:", error)
    return NextResponse.json(
      { error: "Validation failed. Please try again." },
      { status: 500 }
    )
  }
}
