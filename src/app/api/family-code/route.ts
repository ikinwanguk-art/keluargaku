import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { code } = await req.json()
    if (!code) {
      return NextResponse.json(
        { error: "Kode sakti diperlukan!" },
        { status: 400 }
      )
    }

    const familyCode = await db.familyCode.findFirst({
      where: { isActive: true },
    })

    if (!familyCode || familyCode.code !== code.toUpperCase()) {
      return NextResponse.json(
        { error: "Kode sakti salah! Akses ditolak." },
        { status: 403 }
      )
    }

    await db.user.update({
      where: { id: session.user.id },
      data: { familyCodeVerified: true },
    })

    return NextResponse.json({
      success: true,
      message: "Kode sakti terverifikasi! Selamat datang.",
    })
  } catch (error) {
    console.error("Family code verify error:", error)
    return NextResponse.json(
      { error: "Terjadi kesalahan" },
      { status: 500 }
    )
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user || session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { code } = await req.json()
    if (!code || code.trim().length < 3) {
      return NextResponse.json(
        { error: "Kode minimal 3 karakter" },
        { status: 400 }
      )
    }

    const existing = await db.familyCode.findFirst()
    if (existing) {
      await db.familyCode.update({
        where: { id: existing.id },
        data: { code: code.toUpperCase() },
      })
    } else {
      await db.familyCode.create({
        data: { code: code.toUpperCase() },
      })
    }

    return NextResponse.json({
      success: true,
      message: "Kode sakti berhasil diperbarui",
    })
  } catch (error) {
    console.error("Family code update error:", error)
    return NextResponse.json(
      { error: "Terjadi kesalahan" },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const familyCode = await db.familyCode.findFirst({
      where: { isActive: true },
    })
    return NextResponse.json({
      exists: !!familyCode,
      isActive: familyCode?.isActive ?? false,
    })
  } catch (error) {
    console.error("Family code fetch error:", error)
    return NextResponse.json(
      { error: "Terjadi kesalahan" },
      { status: 500 }
    )
  }
}
