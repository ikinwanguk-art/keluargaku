import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

// GET /api/admin - Get admin dashboard data
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden - Admin only" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const action = searchParams.get("action")

    switch (action) {
      case "users": {
        const users = await db.user.findMany({
          include: {
            familyMember: { select: { id: true, fullName: true, profileImage: true } },
          },
          orderBy: { createdAt: "desc" },
        })
        return NextResponse.json({ users })
      }

      case "reported-posts": {
        // Return posts with most reports or flagged content
        const posts = await db.post.findMany({
          include: {
            author: { select: { id: true, name: true, email: true, image: true } },
            _count: { select: { comments: true, reactions: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 50,
        })
        return NextResponse.json({ posts })
      }

      case "statistics": {
        const [
          totalUsers,
          totalMembers,
          totalPosts,
          totalComments,
          totalEvents,
          totalAlbums,
          totalPhotos,
          totalChatGroups,
          verifiedUsers,
          blockedUsers,
        ] = await Promise.all([
          db.user.count(),
          db.familyMember.count(),
          db.post.count(),
          db.comment.count(),
          db.familyEvent.count(),
          db.album.count(),
          db.photo.count(),
          db.chatGroup.count(),
          db.user.count({ where: { familyCodeVerified: true } }),
          db.user.count({ where: { isBlocked: true } }),
        ])

        return NextResponse.json({
          statistics: {
            totalUsers,
            totalMembers,
            totalPosts,
            totalComments,
            totalEvents,
            totalAlbums,
            totalPhotos,
            totalChatGroups,
            verifiedUsers,
            blockedUsers,
          },
        })
      }

      case "app-settings": {
        const settings = await db.appSetting.findMany()
        const settingsMap = settings.reduce(
          (acc, setting) => {
            acc[setting.key] = setting.value
            return acc
          },
          {} as Record<string, string>
        )
        return NextResponse.json({ settings: settingsMap })
      }

      default:
        return NextResponse.json({ error: "Action tidak valid" }, { status: 400 })
    }
  } catch (error) {
    console.error("Admin GET error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// PUT /api/admin - Admin actions
export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden - Admin only" }, { status: 403 })
    }

    const body = await req.json()
    const { action, userId, role, isBlocked, familyCodeVerified, settingKey, settingValue } = body

    switch (action) {
      case "update-user-role": {
        if (!userId || !role) {
          return NextResponse.json({ error: "userId dan role diperlukan" }, { status: 400 })
        }
        if (!["admin", "member"].includes(role)) {
          return NextResponse.json({ error: "Role tidak valid" }, { status: 400 })
        }
        await db.user.update({ where: { id: userId }, data: { role } })
        return NextResponse.json({ success: true, message: "Role pengguna berhasil diperbarui" })
      }

      case "toggle-block": {
        if (!userId) {
          return NextResponse.json({ error: "userId diperlukan" }, { status: 400 })
        }
        const user = await db.user.findUnique({ where: { id: userId } })
        if (!user) {
          return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 })
        }
        await db.user.update({ where: { id: userId }, data: { isBlocked: isBlocked ?? !user.isBlocked } })
        return NextResponse.json({ success: true, message: `Pengguna ${isBlocked ? "diblokir" : "dibuka blokirnya"}` })
      }

      case "verify-user": {
        if (!userId) {
          return NextResponse.json({ error: "userId diperlukan" }, { status: 400 })
        }
        await db.user.update({
          where: { id: userId },
          data: { familyCodeVerified: familyCodeVerified ?? true },
        })
        return NextResponse.json({ success: true, message: "Status verifikasi diperbarui" })
      }

      case "update-setting": {
        if (!settingKey || settingValue === undefined) {
          return NextResponse.json({ error: "settingKey dan settingValue diperlukan" }, { status: 400 })
        }
        const existing = await db.appSetting.findUnique({ where: { key: settingKey } })
        if (existing) {
          await db.appSetting.update({ where: { key: settingKey }, data: { value: settingValue } })
        } else {
          await db.appSetting.create({ data: { key: settingKey, value: settingValue } })
        }
        return NextResponse.json({ success: true, message: "Pengaturan berhasil diperbarui" })
      }

      default:
        return NextResponse.json({ error: "Action tidak valid" }, { status: 400 })
    }
  } catch (error) {
    console.error("Admin PUT error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// DELETE /api/admin - Admin delete actions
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
    const action = searchParams.get("action")
    const id = searchParams.get("id")

    switch (action) {
      case "delete-user": {
        if (!id) {
          return NextResponse.json({ error: "ID pengguna diperlukan" }, { status: 400 })
        }
        const user = await db.user.findUnique({ where: { id } })
        if (!user) {
          return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 })
        }
        if (user.role === "admin") {
          return NextResponse.json({ error: "Tidak dapat menghapus admin" }, { status: 400 })
        }
        await db.user.delete({ where: { id } })
        return NextResponse.json({ success: true, message: "Pengguna berhasil dihapus" })
      }

      case "delete-post": {
        if (!id) {
          return NextResponse.json({ error: "ID post diperlukan" }, { status: 400 })
        }
        await db.post.delete({ where: { id } })
        return NextResponse.json({ success: true, message: "Post berhasil dihapus" })
      }

      case "delete-event": {
        if (!id) {
          return NextResponse.json({ error: "ID acara diperlukan" }, { status: 400 })
        }
        await db.familyEvent.delete({ where: { id } })
        return NextResponse.json({ success: true, message: "Acara berhasil dihapus" })
      }

      default:
        return NextResponse.json({ error: "Action tidak valid" }, { status: 400 })
    }
  } catch (error) {
    console.error("Admin DELETE error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}
