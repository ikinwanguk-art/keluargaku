import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

// GET /api/posts - List posts with pagination, author, comments, reactions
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
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "10")
    const tag = searchParams.get("tag") || ""
    const authorId = searchParams.get("authorId") || ""

    const where: Record<string, unknown> = {}
    if (tag) {
      where.tags = { contains: tag }
    }
    if (authorId) {
      where.authorId = authorId
    }

    const [posts, total] = await Promise.all([
      db.post.findMany({
        where,
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              role: true,
              familyMember: { select: { id: true, fullName: true, profileImage: true } },
            },
          },
          comments: {
            include: {
              author: {
                select: {
                  id: true,
                  name: true,
                  image: true,
                  role: true,
                  familyMember: { select: { id: true, fullName: true, profileImage: true } },
                },
              },
              reactions: {
                include: {
                  user: { select: { id: true, name: true } },
                },
              },
            },
            orderBy: { createdAt: "asc" },
          },
          reactions: {
            include: {
              user: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: [
          { isPinned: "desc" },
          { isAnnouncement: "desc" },
          { createdAt: "desc" },
        ],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.post.count({ where }),
    ])

    return NextResponse.json({
      posts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Posts GET error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// POST /api/posts - Create post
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
    const { content, images, videoUrl, isAnnouncement, mentionIds, tags } = body

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: "Konten post tidak boleh kosong" },
        { status: 400 }
      )
    }

    const post = await db.post.create({
      data: {
        authorId: session.user.id,
        content: content.trim(),
        images: images ? JSON.stringify(images) : null,
        videoUrl: videoUrl?.trim() || null,
        isAnnouncement: session.user.role === "admin" ? (isAnnouncement ?? false) : false,
        mentionIds: mentionIds ? JSON.stringify(mentionIds) : null,
        tags: tags?.trim() || null,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
    })

    // Create notifications for mentions
    if (mentionIds && Array.isArray(mentionIds)) {
      const notifications = mentionIds
        .filter((uid: string) => uid !== session.user.id)
        .map((uid: string) => ({
          userId: uid,
          type: "mention",
          title: "Anda disebutkan dalam post",
          message: `${session.user.name || "Seseorang"} menyebut Anda dalam post`,
          link: `/forum`,
        }))

      if (notifications.length > 0) {
        await db.notification.createMany({ data: notifications })
      }
    }

    return NextResponse.json({ post }, { status: 201 })
  } catch (error) {
    console.error("Posts POST error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// PUT /api/posts - Update post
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
    const { id, content, images, videoUrl, isPinned, isAnnouncement, mentionIds, tags } = body

    if (!id) {
      return NextResponse.json({ error: "ID post diperlukan" }, { status: 400 })
    }

    const existing = await db.post.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Post tidak ditemukan" }, { status: 404 })
    }

    // Only author or admin can update
    if (existing.authorId !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const data: Record<string, unknown> = {}
    if (content !== undefined) data.content = content.trim()
    if (images !== undefined) data.images = images ? JSON.stringify(images) : null
    if (videoUrl !== undefined) data.videoUrl = videoUrl?.trim() || null
    if (tags !== undefined) data.tags = tags?.trim() || null
    if (mentionIds !== undefined) data.mentionIds = mentionIds ? JSON.stringify(mentionIds) : null

    // Only admin can pin/announce
    if (session.user.role === "admin") {
      if (isPinned !== undefined) data.isPinned = isPinned
      if (isAnnouncement !== undefined) data.isAnnouncement = isAnnouncement
    }

    const post = await db.post.update({
      where: { id },
      data,
      include: {
        author: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
    })

    return NextResponse.json({ post })
  } catch (error) {
    console.error("Posts PUT error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// DELETE /api/posts - Delete post (author or admin)
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID post diperlukan" }, { status: 400 })
    }

    const existing = await db.post.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Post tidak ditemukan" }, { status: 404 })
    }

    // Only author or admin can delete
    if (existing.authorId !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await db.post.delete({ where: { id } })

    return NextResponse.json({ success: true, message: "Post berhasil dihapus" })
  } catch (error) {
    console.error("Posts DELETE error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}
