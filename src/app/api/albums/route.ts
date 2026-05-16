import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

// GET /api/albums - List albums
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
    const albumId = searchParams.get("albumId")
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "20")

    // If albumId is provided, return the album with its photos
    if (albumId) {
      const album = await db.album.findUnique({
        where: { id: albumId },
        include: {
          photos: {
            include: {
              uploader: { select: { id: true, name: true, image: true } },
            },
            orderBy: { createdAt: "desc" },
          },
          creator: { select: { id: true, name: true, image: true } },
        },
      })

      if (!album) {
        return NextResponse.json({ error: "Album tidak ditemukan" }, { status: 404 })
      }

      // Non-public albums only visible to creator or admin
      if (!album.isPublic && album.createdBy !== session.user.id && session.user.role !== "admin") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }

      return NextResponse.json({ album })
    }

    // List all albums
    const where: Record<string, unknown> = {}
    // Non-admin users can only see public albums + their own
    if (session.user.role !== "admin") {
      where.OR = [
        { isPublic: true },
        { createdBy: session.user.id },
      ]
    }

    const [albums, total] = await Promise.all([
      db.album.findMany({
        where,
        include: {
          creator: { select: { id: true, name: true, image: true } },
          photos: {
            take: 1,
            orderBy: { createdAt: "desc" },
          },
          _count: { select: { photos: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.album.count({ where }),
    ])

    return NextResponse.json({
      albums,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Albums GET error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// POST /api/albums - Create album or add photo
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
    const { title, description, coverImage, isPublic, albumId, url, caption } = body

    // If albumId is provided, add a photo to existing album
    if (albumId) {
      if (!url) {
        return NextResponse.json(
          { error: "URL foto diperlukan" },
          { status: 400 }
        )
      }

      const album = await db.album.findUnique({ where: { id: albumId } })
      if (!album) {
        return NextResponse.json({ error: "Album tidak ditemukan" }, { status: 404 })
      }

      const photo = await db.photo.create({
        data: {
          albumId,
          url: url.trim(),
          caption: caption?.trim() || null,
          uploadedBy: session.user.id,
        },
      })

      // Update album cover if not set
      if (!album.coverImage) {
        await db.album.update({
          where: { id: albumId },
          data: { coverImage: url.trim() },
        })
      }

      return NextResponse.json({ photo }, { status: 201 })
    }

    // Create new album
    if (!title || title.trim().length === 0) {
      return NextResponse.json(
        { error: "Judul album wajib diisi" },
        { status: 400 }
      )
    }

    const album = await db.album.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        coverImage: coverImage?.trim() || null,
        createdBy: session.user.id,
        isPublic: isPublic ?? true,
      },
    })

    return NextResponse.json({ album }, { status: 201 })
  } catch (error) {
    console.error("Albums POST error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// PUT /api/albums - Update album or photo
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
    const { id, photoId, title, description, coverImage, isPublic, caption } = body

    // Update photo caption
    if (photoId) {
      const photo = await db.photo.findUnique({ where: { id: photoId } })
      if (!photo) {
        return NextResponse.json({ error: "Foto tidak ditemukan" }, { status: 404 })
      }

      await db.photo.update({
        where: { id: photoId },
        data: { caption: caption?.trim() || null },
      })

      return NextResponse.json({ success: true })
    }

    // Update album
    if (!id) {
      return NextResponse.json({ error: "ID album diperlukan" }, { status: 400 })
    }

    const existing = await db.album.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Album tidak ditemukan" }, { status: 404 })
    }

    if (existing.createdBy !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const data: Record<string, unknown> = {}
    if (title !== undefined) data.title = title.trim()
    if (description !== undefined) data.description = description?.trim() || null
    if (coverImage !== undefined) data.coverImage = coverImage?.trim() || null
    if (isPublic !== undefined) data.isPublic = isPublic

    const album = await db.album.update({
      where: { id },
      data,
    })

    return NextResponse.json({ album })
  } catch (error) {
    console.error("Albums PUT error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// DELETE /api/albums - Delete album or photo
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")
    const photoId = searchParams.get("photoId")

    // Delete photo
    if (photoId) {
      const photo = await db.photo.findUnique({ where: { id: photoId } })
      if (!photo) {
        return NextResponse.json({ error: "Foto tidak ditemukan" }, { status: 404 })
      }

      const album = await db.album.findUnique({ where: { id: photo.albumId } })
      if (album && (album.createdBy !== session.user.id && photo.uploadedBy !== session.user.id && session.user.role !== "admin")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
      }

      await db.photo.delete({ where: { id: photoId } })
      return NextResponse.json({ success: true, message: "Foto berhasil dihapus" })
    }

    // Delete album
    if (!id) {
      return NextResponse.json({ error: "ID album diperlukan" }, { status: 400 })
    }

    const existing = await db.album.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Album tidak ditemukan" }, { status: 404 })
    }

    if (existing.createdBy !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await db.album.delete({ where: { id } })

    return NextResponse.json({ success: true, message: "Album berhasil dihapus" })
  } catch (error) {
    console.error("Albums DELETE error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}
