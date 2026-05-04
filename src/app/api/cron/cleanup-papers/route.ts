import { NextRequest, NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization")
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)

    const expiredPapers = await prisma.questionPaper.findMany({
      where: { createdAt: { lt: oneHourAgo } },
      select: { id: true },
    })

    let deletedCount = 0
    for (const paper of expiredPapers) {
      try {
        await prisma.questionPaperItem.deleteMany({ where: { paperId: paper.id } })
        await prisma.questionPaper.delete({ where: { id: paper.id } })
        deletedCount++
      } catch (err) {
        console.error(`Failed to delete paper ${paper.id}:`, err)
      }
    }

    return NextResponse.json({ success: true, deletedCount, message: `Cleaned up ${deletedCount} expired papers` })
  } catch (error) {
    console.error("Cron cleanup error:", error)
    return NextResponse.json({ error: "Cleanup failed" }, { status: 500 })
  }
}
