import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"
import { getGeminiModel } from "@/lib/gemini"

type TopicAccuracyEntry = { topicName: string; correct: number; total: number; percentage: number; category: string }

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { attemptId } = await req.json() as { attemptId: string }

    const attempt = await prisma.testAttempt.findUnique({
      where: { id: attemptId },
      include: {
        paper: {
          include: {
            items: {
              include: {
                question: {
                  include: {
                    topic: { select: { name: true, id: true } },
                    options: true,
                  },
                },
              },
              orderBy: { sequenceNumber: "asc" },
            },
          },
        },
        responses: true,
      },
    })

    if (!attempt || attempt.studentId !== session.user.id) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 })
    }
    if (attempt.status === "SUBMITTED") {
      return NextResponse.json({ error: "Test already submitted" }, { status: 400 })
    }

    const allQuestions = attempt.paper.items
    const responses = attempt.responses
    const totalQuestions = allQuestions.length
    const timeSpent = Math.floor((Date.now() - attempt.startedAt.getTime()) / 1000)

    let correctCount = 0
    let wrongCount = 0
    let skippedCount = 0

    const topicMap: Record<string, { topicName: string; correct: number; total: number }> = {}

    const questionReview = allQuestions.map(item => {
      const question = item.question
      const response = responses.find(r => r.questionId === question.id)
      const correctOption = question.options.find(o => o.isCorrect)
      const selectedOption = question.options.find(o => o.id === response?.selectedOptionId)

      const topicId = question.topic.id
      const topicName = question.topic.name

      if (!topicMap[topicId]) {
        topicMap[topicId] = { topicName, correct: 0, total: 0 }
      }
      topicMap[topicId].total += 1

      let status: "correct" | "wrong" | "skipped"
      if (!response?.selectedOptionId) {
        status = "skipped"
        skippedCount++
      } else if (response.isCorrect) {
        status = "correct"
        correctCount++
        topicMap[topicId].correct += 1
      } else {
        status = "wrong"
        wrongCount++
      }

      return {
        questionId: question.id,
        questionText: question.text,
        topicName,
        status,
        selectedOptionText: selectedOption?.optionText ?? null,
        correctOptionText: correctOption?.optionText ?? null,
        allOptions: question.options.map(o => ({
          id: o.id,
          text: o.optionText,
          isCorrect: o.isCorrect,
          wasSelected: o.id === response?.selectedOptionId,
        })),
      }
    })

    const topicWiseAccuracy: Record<string, TopicAccuracyEntry> = {}
    Object.values(topicMap).forEach(topic => {
      const percentage = topic.total > 0
        ? Math.round((topic.correct / topic.total) * 100)
        : 0
      topicWiseAccuracy[topic.topicName] = {
        topicName: topic.topicName,
        correct: topic.correct,
        total: topic.total,
        percentage,
        category: percentage >= 75 ? "strong" : percentage >= 50 ? "average" : "weak",
      }
    })

    const obtainedMarks = correctCount
    const totalMarks = totalQuestions
    const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100) : 0
    const accuracy = percentage

    const grade =
      percentage >= 90 ? "A"
      : percentage >= 80 ? "B"
      : percentage >= 70 ? "C"
      : percentage >= 60 ? "D"
      : "F"

    const weakTopics = Object.entries(topicWiseAccuracy)
      .filter(([, d]) => d.category === "weak")
      .map(([name, d]) => `${name}: ${d.percentage}%`)

    const averageTopics = Object.entries(topicWiseAccuracy)
      .filter(([, d]) => d.category === "average")
      .map(([name, d]) => `${name}: ${d.percentage}%`)

    const strongTopics = Object.entries(topicWiseAccuracy)
      .filter(([, d]) => d.category === "strong")
      .map(([name, d]) => `${name}: ${d.percentage}%`)

    let aiRecommendations = ""
    try {
      const prompt = `You are an academic advisor for a Pakistani university student (BS Computer Science).

A student just completed a mock test with these results:
- Score: ${obtainedMarks}/${totalMarks} (${percentage}%)
- Grade: ${grade}
- Correct: ${correctCount} | Wrong: ${wrongCount} | Skipped: ${skippedCount}

Topic Performance:
${strongTopics.length > 0 ? "STRONG (≥75%): " + strongTopics.join(", ") : ""}
${averageTopics.length > 0 ? "AVERAGE (50-74%): " + averageTopics.join(", ") : ""}
${weakTopics.length > 0 ? "WEAK (<50%): " + weakTopics.join(", ") : ""}

Write a SHORT personalized study advice in this exact format:

## Overall Assessment
[2 sentences about their performance]

## Strong Topics 💪
[List strong topics with one encouraging line each, or "None yet — keep practicing!"]

## Topics Needing Work ⚠️
[For each weak/average topic: specific study tip in 1-2 sentences]

## This Week's Study Plan 📅
[3-4 bullet points with specific daily actions]

## Motivation 🌟
[1 encouraging closing sentence in Urdu or English]

Keep it concise, practical and encouraging. Max 250 words.`

      const model = getGeminiModel()
      const result = await model.generateContent(prompt)
      aiRecommendations = result.response.text().trim()
    } catch (aiErr) {
      console.error("AI recommendations failed:", aiErr)
      aiRecommendations = `## Study Advice\n\nYou scored ${percentage}%. ${
        percentage >= 70
          ? "Great work! Review any topics below 75% for improvement."
          : "Keep practicing! Focus on your weak topics and attempt more mock tests."
      }`
    }

    const weakTopicNames = Object.entries(topicWiseAccuracy)
      .filter(([, d]) => d.category === "weak")
      .map(([name]) => name)

    await prisma.$transaction(async tx => {
      await tx.testAttempt.update({
        where: { id: attemptId },
        data: {
          status: "SUBMITTED",
          isSubmitted: true,
          submittedAt: new Date(),
          timeSpentSeconds: timeSpent,
        },
      })

      await tx.result.create({
        data: {
          attemptId,
          obtainedMarks,
          totalMarks,
          percentage,
          grade,
          questionsAttempted: correctCount + wrongCount,
          correctAnswers: correctCount,
          wrongAnswers: wrongCount,
          skippedQuestions: skippedCount,
          accuracy,
          topicWiseAccuracy,
          timeAnalysis: {
            totalTimeSeconds: timeSpent,
            averageTimePerQuestion: totalQuestions > 0 ? Math.round(timeSpent / totalQuestions) : 0,
          },
        },
      })

      await tx.notification.create({
        data: {
          userId: session.user.id,
          type: "TEST",
          title: "Mock Test Completed",
          message: `You scored ${percentage}% (${grade}). ${
            weakTopicNames.length > 0
              ? `Focus on: ${weakTopicNames.join(", ")}`
              : "Great performance!"
          }`,
        },
      })

      // Delete paper items to free space (keep attempt + result for history)
      await tx.questionPaperItem.deleteMany({ where: { paperId: attempt.paperId } })
    })

    return NextResponse.json({
      success: true,
      result: {
        attemptId,
        obtainedMarks,
        totalMarks,
        percentage,
        grade,
        correctCount,
        wrongCount,
        skippedCount,
        timeSpentSeconds: timeSpent,
        topicWiseAccuracy,
        questionReview,
        aiRecommendations,
      },
    })
  } catch (error) {
    console.error("Submit test error:", error)
    return NextResponse.json(
      { error: "Failed to submit test. Please try again." },
      { status: 500 }
    )
  }
}
