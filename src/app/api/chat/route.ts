import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

// GET /api/chat - List chat groups or messages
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
    const groupId = searchParams.get("groupId")
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "50")

    // If groupId is provided, get messages for that group
    if (groupId) {
      const group = await db.chatGroup.findUnique({ where: { id: groupId } })
      if (!group) {
        return NextResponse.json({ error: "Grup chat tidak ditemukan" }, { status: 404 })
      }

      // Check membership for private groups
      if (group.isPrivate) {
        const membership = await db.chatGroupMember.findUnique({
          where: { groupId_userId: { groupId, userId: session.user.id } },
        })
        if (!membership && session.user.role !== "admin") {
          return NextResponse.json({ error: "Anda bukan anggota grup ini" }, { status: 403 })
        }
      }

      const [messages, total] = await Promise.all([
        db.chatMessage.findMany({
          where: { groupId },
          include: {
            sender: { select: { id: true, name: true, image: true } },
          },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
        db.chatMessage.count({ where: { groupId } }),
      ])

      return NextResponse.json({
        messages: messages.reverse(),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      })
    }

    // List all groups the user is part of + public groups
    const groups = await db.chatGroup.findMany({
      where: {
        OR: [
          { isPrivate: false },
          {
            members: {
              some: { userId: session.user.id },
            },
          },
        ],
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, image: true } },
          },
        },
        messages: {
          take: 1,
          orderBy: { createdAt: "desc" },
          include: {
            sender: { select: { id: true, name: true } },
          },
        },
        _count: { select: { members: true, messages: true } },
      },
      orderBy: { updatedAt: "desc" },
    })

    return NextResponse.json({ groups })
  } catch (error) {
    console.error("Chat GET error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// POST /api/chat - Create group or send message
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
    const { name, image, isPrivate, memberIds, groupId, content, imageUrl, emoji, receiverId } = body

    // Send message to group
    if (groupId) {
      // Verify membership
      const membership = await db.chatGroupMember.findUnique({
        where: { groupId_userId: { groupId, userId: session.user.id } },
      })
      const group = await db.chatGroup.findUnique({ where: { id: groupId } })

      if (!group) {
        return NextResponse.json({ error: "Grup tidak ditemukan" }, { status: 404 })
      }

      if (group.isPrivate && !membership && session.user.role !== "admin") {
        return NextResponse.json({ error: "Anda bukan anggota grup ini" }, { status: 403 })
      }

      if (!content && !imageUrl && !emoji) {
        return NextResponse.json(
          { error: "Pesan tidak boleh kosong" },
          { status: 400 }
        )
      }

      const message = await db.chatMessage.create({
        data: {
          groupId,
          senderId: session.user.id,
          content: content?.trim() || null,
          imageUrl: imageUrl?.trim() || null,
          emoji: emoji || null,
        },
        include: {
          sender: { select: { id: true, name: true, image: true } },
        },
      })

      // Update group timestamp
      await db.chatGroup.update({
        where: { id: groupId },
        data: { updatedAt: new Date() },
      })

      return NextResponse.json({ message }, { status: 201 })
    }

    // Send direct message
    if (receiverId) {
      if (!content && !imageUrl && !emoji) {
        return NextResponse.json(
          { error: "Pesan tidak boleh kosong" },
          { status: 400 }
        )
      }

      const message = await db.chatMessage.create({
        data: {
          senderId: session.user.id,
          receiverId,
          content: content?.trim() || null,
          imageUrl: imageUrl?.trim() || null,
          emoji: emoji || null,
        },
        include: {
          sender: { select: { id: true, name: true, image: true } },
        },
      })

      return NextResponse.json({ message }, { status: 201 })
    }

    // Create new group
    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: "Nama grup wajib diisi" },
        { status: 400 }
      )
    }

    const group = await db.chatGroup.create({
      data: {
        name: name.trim(),
        image: image?.trim() || null,
        isPrivate: isPrivate ?? false,
        createdBy: session.user.id,
      },
    })

    // Add creator as admin member
    await db.chatGroupMember.create({
      data: {
        groupId: group.id,
        userId: session.user.id,
        role: "admin",
      },
    })

    // Add other members
    if (memberIds && Array.isArray(memberIds)) {
      const memberData = memberIds
        .filter((uid: string) => uid !== session.user.id)
        .map((uid: string) => ({
          groupId: group.id,
          userId: uid,
          role: "member",
        }))

      if (memberData.length > 0) {
        await db.chatGroupMember.createMany({ data: memberData })
      }
    }

    const fullGroup = await db.chatGroup.findUnique({
      where: { id: group.id },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, image: true } } },
        },
      },
    })

    return NextResponse.json({ group: fullGroup }, { status: 201 })
  } catch (error) {
    console.error("Chat POST error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// PUT /api/chat - Update group or add member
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
    const { groupId, name, image, isPrivate, addMemberIds, removeMemberIds, markRead } = body

    // Mark messages as read
    if (markRead && groupId) {
      await db.chatMessage.updateMany({
        where: {
          groupId,
          isRead: false,
          senderId: { not: session.user.id },
        },
        data: { isRead: true },
      })
      return NextResponse.json({ success: true })
    }

    if (!groupId) {
      return NextResponse.json({ error: "groupId diperlukan" }, { status: 400 })
    }

    const group = await db.chatGroup.findUnique({ where: { id: groupId } })
    if (!group) {
      return NextResponse.json({ error: "Grup tidak ditemukan" }, { status: 404 })
    }

    // Check if user is group admin or system admin
    const membership = await db.chatGroupMember.findUnique({
      where: { groupId_userId: { groupId, userId: session.user.id } },
    })

    if (group.createdBy !== session.user.id && membership?.role !== "admin" && session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Update group info
    if (name || image !== undefined || isPrivate !== undefined) {
      const data: Record<string, unknown> = {}
      if (name) data.name = name.trim()
      if (image !== undefined) data.image = image?.trim() || null
      if (isPrivate !== undefined) data.isPrivate = isPrivate

      await db.chatGroup.update({
        where: { id: groupId },
        data,
      })
    }

    // Add members
    if (addMemberIds && Array.isArray(addMemberIds)) {
      const memberData = addMemberIds
        .filter((uid: string) => uid !== session.user.id)
        .map((uid: string) => ({
          groupId,
          userId: uid,
          role: "member" as const,
        }))

      if (memberData.length > 0) {
        await db.chatGroupMember.createMany({
          data: memberData,
          skipDuplicates: true,
        })
      }
    }

    // Remove members
    if (removeMemberIds && Array.isArray(removeMemberIds)) {
      await db.chatGroupMember.deleteMany({
        where: {
          groupId,
          userId: { in: removeMemberIds },
        },
      })
    }

    const updatedGroup = await db.chatGroup.findUnique({
      where: { id: groupId },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, image: true } } },
        },
      },
    })

    return NextResponse.json({ group: updatedGroup })
  } catch (error) {
    console.error("Chat PUT error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// DELETE /api/chat - Delete group
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const groupId = searchParams.get("groupId")
    const messageId = searchParams.get("messageId")

    // Delete single message
    if (messageId) {
      const message = await db.chatMessage.findUnique({ where: { id: messageId } })
      if (!message) {
        return NextResponse.json({ error: "Pesan tidak ditemukan" }, { status: 404 })
      }
      if (message.senderId !== session.user.id && session.user.role !== "admin") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }

      await db.chatMessage.delete({ where: { id: messageId } })
      return NextResponse.json({ success: true, message: "Pesan berhasil dihapus" })
    }

    // Delete group
    if (!groupId) {
      return NextResponse.json({ error: "groupId diperlukan" }, { status: 400 })
    }

    const group = await db.chatGroup.findUnique({ where: { id: groupId } })
    if (!group) {
      return NextResponse.json({ error: "Grup tidak ditemukan" }, { status: 404 })
    }

    if (group.createdBy !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await db.chatGroup.delete({ where: { id: groupId } })

    return NextResponse.json({ success: true, message: "Grup berhasil dihapus" })
  } catch (error) {
    console.error("Chat DELETE error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}
