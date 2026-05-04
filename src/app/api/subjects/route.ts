import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function GET() {
  try {
    const subjects = await prisma.subject.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { topics: true },
        },
      },
    })

    return NextResponse.json({ subjects })
  } catch (error) {
    console.error("Get subjects error:", error)
    return NextResponse.json(
      { error: "Failed to fetch subjects" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session) {
      return NextResponse.json(
        { error: "You must be logged in" },
        { status: 401 }
      )
    }

    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only admins can create subjects" },
        { status: 403 }
      )
    }

    const body = await req.json()
    const { name, courseCode, description } = body

    if (!name || name.trim().length < 2) {
      return NextResponse.json(
        { error: "Subject name must be at least 2 characters" },
        { status: 400 }
      )
    }

    const existing = await prisma.subject.findUnique({
      where: { name: name.trim() },
    })

    if (existing) {
      return NextResponse.json(
        { error: "A subject with this name already exists" },
        { status: 409 }
      )
    }

    const subject = await prisma.subject.create({
      data: {
        name: name.trim(),
        courseCode: courseCode?.trim() || null,
        description: description?.trim() || null,
      },
    })

    return NextResponse.json(
      { message: "Subject created successfully", subject },
      { status: 201 }
    )
  } catch (error) {
    console.error("Create subject error:", error)
    return NextResponse.json(
      { error: "Failed to create subject" },
      { status: 500 }
    )
  }
}
