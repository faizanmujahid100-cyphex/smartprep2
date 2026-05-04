import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await auth()

    if (!session) {
      return NextResponse.json({ error: "You must be logged in" }, { status: 401 })
    }

    const papers = await prisma.questionPaper.findMany({
      where: {
        createdBy: session.user.id,
      },
      include: {
        _count: {
          select: { items: true },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return NextResponse.json({ papers })
  } catch (error) {
    console.error("Get papers error:", error)
    return NextResponse.json({ error: "Failed to fetch papers" }, { status: 500 })
  }
}
