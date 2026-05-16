import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

// GET /api/comments - List comments for a post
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
    const postId = searchParams.get("postId")

    if (!postId) {
      return NextResponse.json({ error: "postId diperlukan" }, { status: 400 })
    }

    const comments = await db.comment.findMany({
      where: { postId },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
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
    })

    return NextResponse.json({ comments })
  } catch (error) {
    console.error("Comments GET error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// POST /api/comments - Create comment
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
    const { postId, content, parentId } = body

    if (!postId) {
      return NextResponse.json({ error: "postId diperlukan" }, { status: 400 })
    }
    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: "Konten komentar tidak boleh kosong" },
        { status: 400 }
      )
    }

    // Verify post exists
    const post = await db.post.findUnique({ where: { id: postId } })
    if (!post) {
      return NextResponse.json({ error: "Post tidak ditemukan" }, { status: 404 })
    }

    // If reply, verify parent comment exists and belongs to same post
    if (parentId) {
      const parentComment = await db.comment.findUnique({ where: { id: parentId } })
      if (!parentComment || parentComment.postId !== postId) {
        return NextResponse.json(
          { error: "Komentar induk tidak valid" },
          { status: 400 }
        )
      }
    }

    const comment = await db.comment.create({
      data: {
        postId,
        authorId: session.user.id,
        content: content.trim(),
        parentId: parentId || null,
      },
      include: {
        author: {
          select: { id: true, name: true, image: true },
        },
      },
    })

    // Create notification for post author
    if (post.authorId !== session.user.id) {
      await db.notification.create({
        data: {
          userId: post.authorId,
          type: "comment",
          title: "Komentar baru",
          message: `${session.user.name || "Seseorang"} mengomentari post Anda`,
          link: `/forum`,
        },
      })
    }

    // If reply, notify parent comment author too
    if (parentId) {
      const parentComment = await db.comment.findUnique({ where: { id: parentId } })
      if (parentComment && parentComment.authorId !== session.user.id) {
        await db.notification.create({
          data: {
            userId: parentComment.authorId,
            type: "comment",
            title: "Balasan komentar",
            message: `${session.user.name || "Seseorang"} membalas komentar Anda`,
            link: `/forum`,
          },
        })
      }
    }

    return NextResponse.json({ comment }, { status: 201 })
  } catch (error) {
    console.error("Comments POST error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// PUT /api/comments - Update comment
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
    const { id, content } = body

    if (!id) {
      return NextResponse.json({ error: "ID komentar diperlukan" }, { status: 400 })
    }

    const existing = await db.comment.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Komentar tidak ditemukan" }, { status: 404 })
    }

    // Only author or admin can update
    if (existing.authorId !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const comment = await db.comment.update({
      where: { id },
      data: { content: content?.trim() || existing.content },
      include: {
        author: { select: { id: true, name: true, image: true } },
      },
    })

    return NextResponse.json({ comment })
  } catch (error) {
    console.error("Comments PUT error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// DELETE /api/comments - Delete comment (author or admin)
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID komentar diperlukan" }, { status: 400 })
    }

    const existing = await db.comment.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Komentar tidak ditemukan" }, { status: 404 })
    }

    // Only author or admin can delete
    if (existing.authorId !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await db.comment.delete({ where: { id } })

    return NextResponse.json({ success: true, message: "Komentar berhasil dihapus" })
  } catch (error) {
    console.error("Comments DELETE error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}
