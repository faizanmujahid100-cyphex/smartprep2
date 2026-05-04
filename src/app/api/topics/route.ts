import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const subjectId = searchParams.get("subjectId")

    if (!subjectId) {
      return NextResponse.json(
        { error: "subjectId query parameter is required" },
        { status: 400 }
      )
    }

    const topics = await prisma.topic.findMany({
      where: { subjectId },
      orderBy: [
        { sequenceNumber: "asc" },
        { name: "asc" },
      ],
      include: {
        _count: {
          select: { questions: true },
        },
      },
    })

    return NextResponse.json({ topics })
  } catch (error) {
    console.error("Get topics error:", error)
    return NextResponse.json(
      { error: "Failed to fetch topics" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { subjectId, name, description, sequenceNumber } = body

    if (!subjectId || !name) {
      return NextResponse.json(
        { error: "subjectId and name are required" },
        { status: 400 }
      )
    }

    if (name.trim().length < 2) {
      return NextResponse.json(
        { error: "Topic name must be at least 2 characters" },
        { status: 400 }
      )
    }

    const subjectExists = await prisma.subject.findUnique({
      where: { id: subjectId },
    })

    if (!subjectExists) {
      return NextResponse.json(
        { error: "Subject not found" },
        { status: 404 }
      )
    }

    const existing = await prisma.topic.findUnique({
      where: {
        subjectId_name: {
          subjectId,
          name: name.trim(),
        },
      },
    })

    if (existing) {
      return NextResponse.json(
        { error: "A topic with this name already exists in this subject" },
        { status: 409 }
      )
    }

    const topic = await prisma.topic.create({
      data: {
        subjectId,
        name: name.trim(),
        description: description?.trim() || null,
        sequenceNumber: sequenceNumber || null,
      },
      include: {
        subject: {
          select: { name: true },
        },
      },
    })

    return NextResponse.json(
      { message: "Topic created successfully", topic },
      { status: 201 }
    )
  } catch (error) {
    console.error("Create topic error:", error)
    return NextResponse.json(
      { error: "Failed to create topic" },
      { status: 500 }
    )
  }
}
