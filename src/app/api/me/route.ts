import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

// GET /api/me - Get current user with family member profile
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        role: true,
        phone: true,
        address: true,
        bio: true,
        familyCodeVerified: true,
        isBlocked: true,
        createdAt: true,
        updatedAt: true,
        familyMember: {
          include: {
            father: { select: { id: true, fullName: true } },
            mother: { select: { id: true, fullName: true } },
            marriagesAsHusband: {
              include: {
                wife: { select: { id: true, fullName: true, profileImage: true } },
              },
            },
            marriagesAsWife: {
              include: {
                husband: { select: { id: true, fullName: true, profileImage: true } },
              },
            },
            galleryPhotos: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 })
    }

    // Get unread notification count
    const unreadNotifications = await db.notification.count({
      where: { userId: session.user.id, isRead: false },
    })

    return NextResponse.json({
      user,
      unreadNotifications,
    })
  } catch (error) {
    console.error("Me GET error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// PUT /api/me - Update current user profile
export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { name, image, phone, address, bio, familyMemberId } = body

    // Update user profile
    const userData: Record<string, unknown> = {}
    if (name !== undefined) userData.name = name?.trim() || null
    if (image !== undefined) userData.image = image?.trim() || null
    if (phone !== undefined) userData.phone = phone?.trim() || null
    if (address !== undefined) userData.address = address?.trim() || null
    if (bio !== undefined) userData.bio = bio?.trim() || null

    // Link family member to user account
    if (familyMemberId !== undefined) {
      // Verify the family member exists and isn't linked to another user
      if (familyMemberId) {
        const member = await db.familyMember.findUnique({
          where: { id: familyMemberId },
        })
        if (!member) {
          return NextResponse.json(
            { error: "Anggota keluarga tidak ditemukan" },
            { status: 404 }
          )
        }
        if (member.userId && member.userId !== session.user.id) {
          return NextResponse.json(
            { error: "Anggota keluarga sudah terhubung dengan akun lain" },
            { status: 400 }
          )
        }
      }
      userData.familyMember = familyMemberId
        ? { connect: { id: familyMemberId } }
        : { disconnect: true }
    }

    const user = await db.user.update({
      where: { id: session.user.id },
      data: userData,
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        role: true,
        phone: true,
        address: true,
        bio: true,
        familyCodeVerified: true,
        isBlocked: true,
        familyMember: {
          select: {
            id: true,
            fullName: true,
            profileImage: true,
          },
        },
      },
    })

    return NextResponse.json({ user })
  } catch (error) {
    console.error("Me PUT error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}
