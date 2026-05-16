import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

const VALID_REACTION_TYPES = ["like", "love", "haha", "wow", "sad", "angry"]

// POST /api/reactions - Toggle reaction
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
    const { type, postId, commentId } = body

    if (!type || !VALID_REACTION_TYPES.includes(type)) {
      return NextResponse.json(
        { error: `Tipe reaksi tidak valid. Pilihan: ${VALID_REACTION_TYPES.join(", ")}` },
        { status: 400 }
      )
    }

    if (!postId && !commentId) {
      return NextResponse.json(
        { error: "postId atau commentId diperlukan" },
        { status: 400 }
      )
    }

    if (postId && commentId) {
      return NextResponse.json(
        { error: "Hanya bisa bereaksi terhadap satu konten sekaligus" },
        { status: 400 }
      )
    }

    // Verify target exists
    if (postId) {
      const post = await db.post.findUnique({ where: { id: postId } })
      if (!post) {
        return NextResponse.json({ error: "Post tidak ditemukan" }, { status: 404 })
      }
    }

    if (commentId) {
      const comment = await db.comment.findUnique({ where: { id: commentId } })
      if (!comment) {
        return NextResponse.json({ error: "Komentar tidak ditemukan" }, { status: 404 })
      }
    }

    // Check if user already reacted with this type
    const existingWhere: Record<string, unknown> = {
      userId: session.user.id,
      type,
    }
    if (postId) existingWhere.postId = postId
    if (commentId) existingWhere.commentId = commentId

    const existing = await db.reaction.findFirst({ where: existingWhere })

    if (existing) {
      // Toggle off - remove reaction
      await db.reaction.delete({ where: { id: existing.id } })
      return NextResponse.json({ reacted: false, type })
    } else {
      // Check if user reacted with a different type on the same target
      const otherReactionWhere: Record<string, unknown> = {
        userId: session.user.id,
      }
      if (postId) otherReactionWhere.postId = postId
      if (commentId) otherReactionWhere.commentId = commentId

      const otherReaction = await db.reaction.findFirst({ where: otherReactionWhere })

      if (otherReaction) {
        // Replace existing reaction with new type
        await db.reaction.update({
          where: { id: otherReaction.id },
          data: { type },
        })
        return NextResponse.json({ reacted: true, type, replaced: true })
      }

      // Create new reaction
      await db.reaction.create({
        data: {
          userId: session.user.id,
          type,
          postId: postId || null,
          commentId: commentId || null,
        },
      })

      // Create notification for content author
      let authorId: string | null = null
      if (postId) {
        const post = await db.post.findUnique({ where: { id: postId } })
        authorId = post?.authorId ?? null
      } else if (commentId) {
        const comment = await db.comment.findUnique({ where: { id: commentId } })
        authorId = comment?.authorId ?? null
      }

      if (authorId && authorId !== session.user.id) {
        await db.notification.create({
          data: {
            userId: authorId,
            type: "reaction",
            title: "Reaksi baru",
            message: `${session.user.name || "Seseorang"} memberikan reaksi ${type} pada konten Anda`,
            link: `/forum`,
          },
        })
      }

      return NextResponse.json({ reacted: true, type }, { status: 201 })
    }
  } catch (error) {
    console.error("Reactions POST error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// GET /api/reactions - Get reactions for a post or comment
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
    const commentId = searchParams.get("commentId")

    if (!postId && !commentId) {
      return NextResponse.json(
        { error: "postId atau commentId diperlukan" },
        { status: 400 }
      )
    }

    const where: Record<string, unknown> = {}
    if (postId) where.postId = postId
    if (commentId) where.commentId = commentId

    const reactions = await db.reaction.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, image: true } },
      },
    })

    // Group by type
    const grouped = reactions.reduce(
      (acc, reaction) => {
        if (!acc[reaction.type]) {
          acc[reaction.type] = []
        }
        acc[reaction.type].push(reaction)
        return acc
      },
      {} as Record<string, typeof reactions>
    )

    // Check current user's reaction
    const userReaction = reactions.find((r) => r.userId === session.user.id)

    return NextResponse.json({
      reactions: grouped,
      total: reactions.length,
      userReaction: userReaction?.type || null,
    })
  } catch (error) {
    console.error("Reactions GET error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}
