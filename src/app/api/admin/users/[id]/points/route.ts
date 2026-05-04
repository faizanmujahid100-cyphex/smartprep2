import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await auth()

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    const body = await req.json()
    const { adjustment, reason } = body as {
      adjustment: number
      reason?: string
    }

    if (typeof adjustment !== "number" || adjustment === 0) {
      return NextResponse.json(
        { error: "adjustment must be a non-zero number" },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({ where: { id }, select: { points: true, id: true } })
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const balanceBefore = user.points
    const balanceAfter = Math.max(0, balanceBefore + adjustment)

    const updatedUser = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: { points: balanceAfter },
        select: { id: true, name: true, email: true, points: true },
      })

      await tx.transaction.create({
        data: {
          userId: id,
          type: adjustment > 0 ? "EARN" : "DEDUCT",
          amountPoints: Math.abs(adjustment),
          reason: reason ?? "Admin manual adjustment",
          referenceType: "admin_adjustment",
          referenceId: session.user.id,
          balanceBefore,
          balanceAfter,
        },
      })

      await tx.notification.create({
        data: {
          userId: id,
          type: "SYSTEM",
          title: "Points Updated",
          message:
            adjustment > 0
              ? `+${adjustment} points added by admin. New balance: ${balanceAfter} pts`
              : `${adjustment} points deducted by admin. New balance: ${balanceAfter} pts`,
        },
      })

      return updated
    })

    return NextResponse.json({ user: updatedUser })
  } catch (error) {
    console.error("Adjust points error:", error)
    return NextResponse.json(
      { error: "Failed to adjust points" },
      { status: 500 }
    )
  }
}
