import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

// GET /api/marriages - List all marriages
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (!session.user.familyCodeVerified) {
      return NextResponse.json({ error: "Family code not verified" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const status = searchParams.get("status") || ""

    const where: Record<string, unknown> = {}
    if (status) {
      where.status = status
    }

    const marriages = await db.marriage.findMany({
      where,
      include: {
        husband: {
          select: {
            id: true,
            fullName: true,
            nickname: true,
            profileImage: true,
            gender: true,
          },
        },
        wife: {
          select: {
            id: true,
            fullName: true,
            nickname: true,
            profileImage: true,
            gender: true,
          },
        },
        children: {
          include: {
            child: {
              select: {
                id: true,
                fullName: true,
                nickname: true,
                gender: true,
                profileImage: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({ marriages })
  } catch (error) {
    console.error("Marriages GET error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// POST /api/marriages - Create marriage
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (!session.user.familyCodeVerified) {
      return NextResponse.json({ error: "Family code not verified" }, { status: 403 })
    }

    const body = await req.json()
    const { husbandId, wifeId, status, marriedDate, divorcedDate } = body

    if (!husbandId || !wifeId) {
      return NextResponse.json(
        { error: "Suami dan istri harus dipilih" },
        { status: 400 }
      )
    }

    // Verify husband is male
    const husband = await db.familyMember.findUnique({ where: { id: husbandId } })
    if (!husband || husband.gender !== "male") {
      return NextResponse.json(
        { error: "Suami harus berjenis kelamin laki-laki" },
        { status: 400 }
      )
    }

    // Verify wife is female
    const wife = await db.familyMember.findUnique({ where: { id: wifeId } })
    if (!wife || wife.gender !== "female") {
      return NextResponse.json(
        { error: "Istri harus berjenis kelamin perempuan" },
        { status: 400 }
      )
    }

    const marriage = await db.marriage.create({
      data: {
        husbandId,
        wifeId,
        status: status || "married",
        marriedDate: marriedDate ? new Date(marriedDate) : null,
        divorcedDate: divorcedDate ? new Date(divorcedDate) : null,
      },
      include: {
        husband: { select: { id: true, fullName: true, nickname: true } },
        wife: { select: { id: true, fullName: true, nickname: true } },
      },
    })

    return NextResponse.json({ marriage }, { status: 201 })
  } catch (error) {
    console.error("Marriages POST error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// PUT /api/marriages - Update marriage status
export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (!session.user.familyCodeVerified) {
      return NextResponse.json({ error: "Family code not verified" }, { status: 403 })
    }

    const body = await req.json()
    const { id, status, marriedDate, divorcedDate, husbandId, wifeId } = body

    if (!id) {
      return NextResponse.json({ error: "ID pernikahan diperlukan" }, { status: 400 })
    }

    const existing = await db.marriage.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Pernikahan tidak ditemukan" }, { status: 404 })
    }

    const data: Record<string, unknown> = {}
    if (status) data.status = status
    if (marriedDate !== undefined) data.marriedDate = marriedDate ? new Date(marriedDate) : null
    if (divorcedDate !== undefined) data.divorcedDate = divorcedDate ? new Date(divorcedDate) : null
    if (husbandId) data.husbandId = husbandId
    if (wifeId) data.wifeId = wifeId

    const marriage = await db.marriage.update({
      where: { id },
      data,
      include: {
        husband: { select: { id: true, fullName: true, nickname: true } },
        wife: { select: { id: true, fullName: true, nickname: true } },
      },
    })

    return NextResponse.json({ marriage })
  } catch (error) {
    console.error("Marriages PUT error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// DELETE /api/marriages - Delete marriage (admin only)
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden - Admin only" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID pernikahan diperlukan" }, { status: 400 })
    }

    const existing = await db.marriage.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Pernikahan tidak ditemukan" }, { status: 404 })
    }

    await db.marriage.delete({ where: { id } })

    return NextResponse.json({ success: true, message: "Pernikahan berhasil dihapus" })
  } catch (error) {
    console.error("Marriages DELETE error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}
