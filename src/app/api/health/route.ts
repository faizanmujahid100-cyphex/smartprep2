import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"

export async function GET() {
  try {
    // Query the database for user count
    const userCount = await prisma.user.count()

    // Return success response
    return NextResponse.json({
      status: "ok",
      userCount,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    // Return error response if database connection fails
    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "Database connection failed",
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}
