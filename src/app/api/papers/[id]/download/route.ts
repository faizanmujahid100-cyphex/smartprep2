import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: paperId } = await params
    const session = await auth()

    if (!session || !["TEACHER", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const paper = await prisma.questionPaper.findUnique({
      where: { id: paperId },
      select: { createdBy: true },
    })

    if (!paper) {
      return NextResponse.json({ success: true, message: "Paper already deleted" })
    }

    if (paper.createdBy !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await prisma.questionPaperItem.deleteMany({ where: { paperId } })
    await prisma.questionPaper.delete({ where: { id: paperId } })

    return NextResponse.json({ success: true, message: "Paper deleted from database after download" })
  } catch (error) {
    console.error("Paper delete error:", error)
    return NextResponse.json({ error: "Delete failed" }, { status: 500 })
  }
}
