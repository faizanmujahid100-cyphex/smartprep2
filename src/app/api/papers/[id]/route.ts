import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await auth()

    if (!session) {
      return NextResponse.json({ error: "You must be logged in" }, { status: 401 })
    }

    const paper = await prisma.questionPaper.findUnique({
      where: { id },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        items: {
          include: {
            question: {
              include: {
                options: {
                  orderBy: { sequence: "asc" },
                },
                topic: {
                  select: {
                    id: true,
                    name: true,
                    description: true,
                  },
                },
                teacher: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
          orderBy: { sequenceNumber: "asc" },
        },
      },
    })

    if (!paper) {
      return NextResponse.json({ error: "Paper not found" }, { status: 404 })
    }

    return NextResponse.json({ paper })
  } catch (error) {
    console.error("Get paper error:", error)
    return NextResponse.json({ error: "Failed to fetch paper" }, { status: 500 })
  }
}
