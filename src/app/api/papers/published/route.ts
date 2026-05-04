import { NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET() {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ error: "You must be logged in" }, { status: 401 })
    }

    const papers = await prisma.questionPaper.findMany({
      where: { isPublished: true },
      include: {
        items: {
          include: {
            question: {
              include: {
                topic: {
                  include: {
                    subject: {
                      select: { id: true, name: true, courseCode: true },
                    },
                  },
                },
              },
            },
          },
          take: 1,
          orderBy: { sequenceNumber: "asc" },
        },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
    })

    // Attach subject derived from first item's topic
    const papersWithSubject = papers.map((p) => ({
      id: p.id,
      title: p.title,
      totalMarks: p.totalMarks,
      totalQuestions: p.totalQuestions,
      durationMinutes: p.durationMinutes,
      mixDbPercentage: p.mixDbPercentage,
      mixAiPercentage: p.mixAiPercentage,
      mixPastPaperPercentage: p.mixPastPaperPercentage,
      isPublished: p.isPublished,
      createdAt: p.createdAt,
      subject: p.items[0]?.question?.topic?.subject ?? null,
      _count: p._count,
    }))

    // For each paper, check if the current user has already attempted it
    const attemptedPaperIds = await prisma.testAttempt.findMany({
      where: {
        studentId: session.user.id,
        status: "SUBMITTED",
      },
      select: { paperId: true, id: true },
    })
    const attemptedMap = new Map(
      attemptedPaperIds.map((a) => [a.paperId, a.id])
    )

    const papersWithStatus = papersWithSubject.map((p) => ({
      ...p,
      attempted: attemptedMap.has(p.id),
      attemptId: attemptedMap.get(p.id) ?? null,
    }))

    return NextResponse.json({ papers: papersWithStatus })
  } catch (error) {
    console.error("Published papers error:", error)
    return NextResponse.json(
      { error: "Failed to fetch papers" },
      { status: 500 }
    )
  }
}
