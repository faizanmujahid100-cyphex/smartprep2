import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const topic = await prisma.topic.findUnique({
      where: { id },
      include: {
        subject: {
          select: { id: true, name: true },
        },
        _count: {
          select: { questions: true },
        },
      },
    })

    if (!topic) {
      return NextResponse.json(
        { error: "Topic not found" },
        { status: 404 }
      )
    }

    return NextResponse.json({ topic })
  } catch (error) {
    console.error("Get topic error:", error)
    return NextResponse.json(
      { error: "Failed to fetch topic" },
      { status: 500 }
    )
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await auth()

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { name, description, sequenceNumber } = body

    const topic = await prisma.topic.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(description !== undefined && {
          description: description?.trim() || null,
        }),
        ...(sequenceNumber !== undefined && { sequenceNumber }),
      },
    })

    return NextResponse.json(
      { message: "Topic updated successfully", topic }
    )
  } catch (error) {
    console.error("Update topic error:", error)
    return NextResponse.json(
      { error: "Failed to update topic" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await auth()

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      )
    }

    const topic = await prisma.topic.findUnique({
      where: { id },
      include: {
        _count: { select: { questions: true } },
      },
    })

    if (!topic) {
      return NextResponse.json(
        { error: "Topic not found" },
        { status: 404 }
      )
    }

    if (topic._count.questions > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete topic. It has ${topic._count.questions} question(s). Delete all questions first.`,
        },
        { status: 409 }
      )
    }

    await prisma.topic.delete({
      where: { id },
    })

    return NextResponse.json(
      { message: "Topic deleted successfully" }
    )
  } catch (error) {
    console.error("Delete topic error:", error)
    return NextResponse.json(
      { error: "Failed to delete topic" },
      { status: 500 }
    )
  }
}
