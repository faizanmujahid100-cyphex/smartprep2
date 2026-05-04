import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"
import { getGeminiModel } from "@/lib/gemini"

type QuestionTypeDistribution = {
  mcq: { count: number; marksEach: number }
  short: { count: number; marksEach: number }
  long: { count: number; marksEach: number }
}

type CollectedQ = {
  id: string
  text: string
  type: string
  difficulty: string
  marks: number
  source: string
  correctAnswer: string | null
  topicId: string
  topic: { id: string; name: string } | null
  options: { id: string; optionText: string; isCorrect: boolean; sequence: number }[]
  questionSource: string
  marksEach: number
}

export async function POST(req: NextRequest) {
  console.log("=== PAPER GENERATION STARTED ===")

  try {
    const session = await auth()
    if (!session) return NextResponse.json({ error: "Login required" }, { status: 401 })
    if (!["TEACHER", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Teacher or Admin only" }, { status: 403 })
    }

    const body = await req.json()
    const {
      title, subjectId, topicIds,
      totalQuestions, totalMarks,
      durationMinutes = 60,
      mixDbPercentage = 100, mixAiPercentage = 0, mixPastPaperPercentage = 0,
      difficulty = "MEDIUM",
      questionTypeDistribution,
    } = body as {
      title: string; subjectId: string; topicIds: string[]
      totalQuestions: number; totalMarks: number
      durationMinutes?: number
      mixDbPercentage?: number; mixAiPercentage?: number; mixPastPaperPercentage?: number
      difficulty?: string
      questionTypeDistribution?: QuestionTypeDistribution
    }

    if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 })
    if (!subjectId) return NextResponse.json({ error: "SubjectId is required" }, { status: 400 })
    if (!topicIds || !Array.isArray(topicIds) || topicIds.length === 0) {
      return NextResponse.json({ error: "At least one topicId is required" }, { status: 400 })
    }
    if (mixDbPercentage + mixAiPercentage + mixPastPaperPercentage !== 100) {
      return NextResponse.json({ error: "Mix percentages must sum to 100" }, { status: 400 })
    }

    const dist: QuestionTypeDistribution = questionTypeDistribution ?? {
      mcq: { count: totalQuestions ?? 10, marksEach: Math.round((totalMarks ?? 20) / Math.max(1, totalQuestions ?? 10)) },
      short: { count: 0, marksEach: 5 },
      long: { count: 0, marksEach: 10 },
    }

    const totalNeeded = dist.mcq.count + dist.short.count + dist.long.count
    if (totalNeeded === 0) return NextResponse.json({ error: "At least 1 question required" }, { status: 400 })

    const totalCost = 5 + Math.floor(totalNeeded / 10)
    const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { points: true } })
    if (!user || user.points < totalCost) {
      return NextResponse.json({ error: `Insufficient points. Need ${totalCost} pts.` }, { status: 400 })
    }

    const subject = await prisma.subject.findUnique({ where: { id: subjectId }, select: { name: true } })
    const topics = await prisma.topic.findMany({ where: { id: { in: topicIds } }, select: { id: true, name: true } })
    const topicName = topics.map(t => t.name).join(", ")
    const subjectName = subject?.name ?? "the subject"
    const diffFilter = difficulty !== "MIXED" ? { difficulty: difficulty as "EASY" | "MEDIUM" | "HARD" } : {}

    // ── collectQuestions: fetch exact count for a given type ──────────────────
    const collectQuestions = async (
      type: "MCQ" | "SHORT_ANSWER" | "LONG_ANSWER",
      needed: number,
      marksEach: number
    ): Promise<CollectedQ[]> => {
      if (needed === 0) return []

      // Split needed count across sources using floor (no rounding errors)
      const fromPast = Math.floor(needed * mixPastPaperPercentage / 100)
      const fromAi = Math.floor(needed * mixAiPercentage / 100)
      // DB gets the rest (including any rounding remainder) to guarantee exact total
      const fromDb = needed - fromAi - fromPast

      const collected: CollectedQ[] = []
      const collectedIds = new Set<string>()

      const include = {
        options: { orderBy: { sequence: "asc" as const } },
        topic: { select: { id: true, name: true } },
      }

      // ── DB questions ──────────────────────────────────────────────────────
      if (fromDb > 0) {
        const rows = await prisma.question.findMany({
          where: {
            topicId: { in: topicIds },
            isApproved: true,
            type,
            source: { in: ["DATABASE", "AI_GENERATED"] },
            ...diffFilter,
          },
          include,
          take: fromDb * 4, // over-fetch then shuffle
        })
        const shuffled = rows.sort(() => Math.random() - 0.5).slice(0, fromDb)
        shuffled.forEach(q => {
          collected.push({ ...q, questionSource: "DATABASE", marksEach })
          collectedIds.add(q.id)
        })
      }

      // ── AI generation (if needed or DB was short) ─────────────────────────
      const dbShortfall = Math.max(0, fromDb - collected.length)
      const aiNeeded = fromAi + dbShortfall

      if (aiNeeded > 0) {
        if (type === "MCQ") {
          try {
            const prompt = `Generate exactly ${aiNeeded} MCQ for university undergraduate students.
Subject: ${subjectName}
Topics: ${topicName}
Difficulty: ${difficulty}
Generate ONLY multiple choice questions with exactly 4 options each.
Return ONLY a valid JSON array, no markdown:
[{"text":"question","correctAnswer":"correct option text","options":[{"optionText":"opt1","isCorrect":true,"sequence":1},{"optionText":"opt2","isCorrect":false,"sequence":2},{"optionText":"opt3","isCorrect":false,"sequence":3},{"optionText":"opt4","isCorrect":false,"sequence":4}]}]`

            const model = getGeminiModel()
            const raw = (await model.generateContent(prompt)).response.text().trim()
            const parsed = JSON.parse(raw.replace(/```json/gi, "").replace(/```/g, "").trim())

            if (Array.isArray(parsed)) {
              for (const q of parsed.slice(0, aiNeeded)) {
                try {
                  const saved = await prisma.question.create({
                    data: {
                      topicId: topicIds[0], teacherId: session.user.id,
                      text: q.text, type: "MCQ",
                      difficulty: difficulty === "MIXED" ? "MEDIUM" : difficulty as "EASY" | "MEDIUM" | "HARD",
                      marks: marksEach, correctAnswer: q.correctAnswer,
                      source: "AI_GENERATED", isApproved: true,
                      options: {
                        create: (q.options as { optionText: string; isCorrect: boolean; sequence: number }[])
                          .map(o => ({ optionText: o.optionText, isCorrect: o.isCorrect, sequence: o.sequence }))
                      },
                    },
                    include,
                  })
                  collected.push({ ...saved, questionSource: "AI_GENERATED", marksEach })
                  collectedIds.add(saved.id)
                } catch (e) { console.error("AI MCQ save failed:", e) }
              }
            }
          } catch (aiErr) {
            console.error("Gemini MCQ failed:", aiErr)
            // Fallback: try more from DB
            const extra = await prisma.question.findMany({
              where: {
                topicId: { in: topicIds }, isApproved: true, type: "MCQ",
                id: { notIn: [...collectedIds] },
              },
              include, take: aiNeeded,
            })
            extra.forEach(q => {
              collected.push({ ...q, questionSource: "DATABASE", marksEach })
              collectedIds.add(q.id)
            })
          }
        } else {
          // SHORT_ANSWER or LONG_ANSWER — try DB first, then AI
          const extra = await prisma.question.findMany({
            where: {
              topicId: { in: topicIds }, isApproved: true, type,
              source: { in: ["DATABASE", "AI_GENERATED"] },
              id: { notIn: [...collectedIds] },
            },
            include, take: aiNeeded,
          })
          extra.forEach(q => {
            collected.push({ ...q, questionSource: "DATABASE", marksEach })
            collectedIds.add(q.id)
          })

          // Still short? Generate with Gemini
          const stillNeeded = aiNeeded - extra.length
          if (stillNeeded > 0) {
            console.log(`${type}: DB short by ${stillNeeded}, generating with AI…`)
            try {
              const typeLabel = type === "SHORT_ANSWER" ? "short answer (2-3 sentences)" : "long answer essay"
              const prompt = `Generate exactly ${stillNeeded} ${typeLabel} questions for university undergraduate students.
Subject: ${subjectName}
Topics: ${topicName}
Difficulty: ${difficulty}
Return ONLY a valid JSON array, no markdown:
[{"text":"question text","correctAnswer":"key answer points"}]`

              const model = getGeminiModel()
              const raw = (await model.generateContent(prompt)).response.text().trim()
              const parsed = JSON.parse(raw.replace(/```json/gi, "").replace(/```/g, "").trim())

              if (Array.isArray(parsed)) {
                for (const q of parsed.slice(0, stillNeeded)) {
                  try {
                    const saved = await prisma.question.create({
                      data: {
                        topicId: topicIds[0], teacherId: session.user.id,
                        text: q.text, type,
                        difficulty: difficulty === "MIXED" ? "MEDIUM" : difficulty as "EASY" | "MEDIUM" | "HARD",
                        marks: marksEach, correctAnswer: q.correctAnswer ?? "",
                        source: "AI_GENERATED", isApproved: true,
                      },
                      include,
                    })
                    collected.push({ ...saved, questionSource: "AI_GENERATED", marksEach })
                    collectedIds.add(saved.id)
                  } catch (e) { console.error(`AI ${type} save failed:`, e) }
                }
              }
            } catch (aiErr) {
              console.error(`Gemini ${type} failed:`, aiErr)
            }
          }
        }
      }

      // ── Past paper questions ───────────────────────────────────────────────
      if (fromPast > 0) {
        const rows = await prisma.question.findMany({
          where: {
            topicId: { in: topicIds }, isApproved: true, type,
            source: "PAST_PAPER", id: { notIn: [...collectedIds] },
          },
          include, take: fromPast,
        })
        rows.forEach(q => {
          collected.push({ ...q, questionSource: "PAST_PAPER", marksEach })
          collectedIds.add(q.id)
        })
      }

      console.log(`${type}: needed ${needed}, collected ${collected.length}`)
      return collected
    }

    // ── Collect exact counts per type ─────────────────────────────────────────
    const mcqQuestions   = await collectQuestions("MCQ",          dist.mcq.count,   dist.mcq.marksEach)
    const shortQuestions = await collectQuestions("SHORT_ANSWER", dist.short.count, dist.short.marksEach)
    const longQuestions  = await collectQuestions("LONG_ANSWER",  dist.long.count,  dist.long.marksEach)
    const allQuestions   = [...mcqQuestions, ...shortQuestions, ...longQuestions]

    console.log("Final counts:", {
      mcq: mcqQuestions.length, short: shortQuestions.length, long: longQuestions.length,
      total: allQuestions.length,
      requested: { mcq: dist.mcq.count, short: dist.short.count, long: dist.long.count },
    })

    if (allQuestions.length === 0) {
      return NextResponse.json({
        error: "No questions available for the selected topics.",
        hint: "Add questions first or enable AI generation.",
      }, { status: 400 })
    }

    // ── Save paper (ephemeral — deleted after teacher downloads) ──────────────
    const computedTotalMarks = allQuestions.reduce((s, q) => s + q.marksEach, 0)
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000)

    const paper = await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: session.user.id }, data: { points: { decrement: totalCost } } })

      await tx.transaction.create({
        data: {
          userId: session.user.id, type: "DEDUCT", amountPoints: totalCost,
          reason: `Paper generated (${allQuestions.length} questions)`, referenceType: "paper",
          balanceBefore: user.points, balanceAfter: user.points - totalCost,
        },
      })

      const newPaper = await tx.questionPaper.create({
        data: {
          title, createdBy: session.user.id,
          totalMarks: computedTotalMarks, durationMinutes, totalQuestions: allQuestions.length,
          mixDbPercentage, mixAiPercentage, mixPastPaperPercentage,
          isPublished: false,
          expiresAt,
        },
      })

      for (let i = 0; i < allQuestions.length; i++) {
        await tx.questionPaperItem.create({
          data: {
            paperId: newPaper.id,
            questionId: allQuestions[i].id,
            sequenceNumber: i + 1,
            marks: allQuestions[i].marksEach,
          },
        })
      }

      await tx.notification.create({
        data: {
          userId: session.user.id, type: "SYSTEM",
          title: "Paper Ready — Review & Download",
          message: `"${title}" questions are ready for review. Edit as needed, then download.`,
        },
      })

      return newPaper
    })

    console.log("=== PAPER GENERATION SUCCESS ===", paper.id)

    return NextResponse.json({
      success: true,
      paperId: paper.id,
      questions: allQuestions.map((q, i) => ({
        id: q.id,
        sequenceNumber: i + 1,
        text: q.text,
        type: q.type as "MCQ" | "SHORT_ANSWER" | "LONG_ANSWER",
        difficulty: q.difficulty,
        marks: q.marksEach,
        source: q.questionSource,
        topicId: q.topic?.id ?? q.topicId,
        topicName: q.topic?.name ?? "",
        options: q.options,
        correctAnswer: q.correctAnswer ?? "",
        isCustom: false,
      })),
      paperDetails: {
        id: paper.id,
        title,
        subjectId,
        subjectName: subject?.name ?? "",
        totalMarks: computedTotalMarks,
        durationMinutes,
        totalQuestions: allQuestions.length,
        mixDbPercentage,
        mixAiPercentage,
        mixPastPaperPercentage,
      },
      breakdown: {
        mcq: { requested: dist.mcq.count, generated: mcqQuestions.length },
        short: { requested: dist.short.count, generated: shortQuestions.length },
        long: { requested: dist.long.count, generated: longQuestions.length },
        fromDatabase: allQuestions.filter(q => q.questionSource === "DATABASE").length,
        fromAI: allQuestions.filter(q => q.questionSource === "AI_GENERATED").length,
        fromPastPapers: allQuestions.filter(q => q.questionSource === "PAST_PAPER").length,
      },
      message: "Questions ready for review. Edit if needed then download PDF.",
    })
  } catch (error) {
    console.error("=== PAPER GENERATION FAILED ===", error instanceof Error ? error.message : error)
    return NextResponse.json(
      { error: "Failed to generate paper", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
