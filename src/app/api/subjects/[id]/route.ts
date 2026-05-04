import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const subject = await prisma.subject.findUnique({
      where: { id },
      include: {
        topics: {
          orderBy: { sequenceNumber: "asc" },
          include: {
            _count: {
              select: { questions: true },
            },
          },
        },
        _count: {
          select: { topics: true },
        },
      },
    })

    if (!subject) {
      return NextResponse.json(
        { error: "Subject not found" },
        { status: 404 }
      )
    }

    return NextResponse.json({ subject })
  } catch (error) {
    console.error("Get subject error:", error)
    return NextResponse.json(
      { error: "Failed to fetch subject" },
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
    const { name, courseCode, description } = body

    const subject = await prisma.subject.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(courseCode !== undefined && { courseCode: courseCode?.trim() || null }),
        ...(description !== undefined && { description: description?.trim() || null }),
      },
    })

    return NextResponse.json(
      { message: "Subject updated successfully", subject }
    )
  } catch (error) {
    console.error("Update subject error:", error)
    return NextResponse.json(
      { error: "Failed to update subject" },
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

    const subject = await prisma.subject.findUnique({
      where: { id },
      include: {
        _count: { select: { topics: true } },
      },
    })

    if (!subject) {
      return NextResponse.json(
        { error: "Subject not found" },
        { status: 404 }
      )
    }

    if (subject._count.topics > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete subject. It has ${subject._count.topics} topic(s). Delete all topics first.`,
        },
        { status: 409 }
      )
    }

    await prisma.subject.delete({
      where: { id },
    })

    return NextResponse.json(
      { message: "Subject deleted successfully" }
    )
  } catch (error) {
    console.error("Delete subject error:", error)
    return NextResponse.json(
      { error: "Failed to delete subject" },
      { status: 500 }
    )
  }
}
