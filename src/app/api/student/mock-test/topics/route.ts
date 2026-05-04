import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== "STUDENT") {
      return NextResponse.json({ error: "Student access required" }, { status: 403 })
    }

    const subjectId = req.nextUrl.searchParams.get("subjectId")
    if (!subjectId) {
      return NextResponse.json({ error: "subjectId required" }, { status: 400 })
    }

    const topics = await prisma.topic.findMany({
      where: { subjectId },
      orderBy: { sequenceNumber: "asc" },
      select: { id: true, name: true, description: true },
    })

    const topicIds = topics.map(t => t.id)

    const counts = await prisma.question.groupBy({
      by: ["topicId"],
      where: { topicId: { in: topicIds }, type: "MCQ", isApproved: true },
      _count: { id: true },
    })

    const countMap = Object.fromEntries(counts.map(c => [c.topicId, c._count.id]))

    return NextResponse.json({
      topics: topics.map(t => ({
        id: t.id,
        name: t.name,
        description: t.description,
        mcqCount: countMap[t.id] ?? 0,
      })),
    })
  } catch (error) {
    console.error("Topics fetch error:", error)
    return NextResponse.json({ error: "Failed to fetch topics" }, { status: 500 })
  }
}
