import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

// GET /api/events - List events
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
    const type = searchParams.get("type") || ""
    const upcoming = searchParams.get("upcoming") === "true"
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "20")

    const where: Record<string, unknown> = {}
    if (type) where.type = type
    if (upcoming) {
      where.eventDate = { gte: new Date() }
    }

    const [events, total] = await Promise.all([
      db.familyEvent.findMany({
        where,
        include: {
          attendees: {
            include: {
              user: { select: { id: true, name: true, image: true } },
            },
          },
          eventPhotos: true,
        },
        orderBy: { eventDate: upcoming ? "asc" : "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.familyEvent.count({ where }),
    ])

    return NextResponse.json({
      events,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Events GET error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// POST /api/events - Create event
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
    const { title, description, type, eventDate, endDate, location, mapUrl, image } = body

    if (!title || title.trim().length === 0) {
      return NextResponse.json(
        { error: "Judul acara wajib diisi" },
        { status: 400 }
      )
    }
    if (!eventDate) {
      return NextResponse.json(
        { error: "Tanggal acara wajib diisi" },
        { status: 400 }
      )
    }

    const event = await db.familyEvent.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        type: type || "other",
        eventDate: new Date(eventDate),
        endDate: endDate ? new Date(endDate) : null,
        location: location?.trim() || null,
        mapUrl: mapUrl?.trim() || null,
        image: image?.trim() || null,
        createdBy: session.user.id,
      },
      include: {
        attendees: true,
      },
    })

    // Auto-RSVP creator as attending
    await db.eventAttendee.create({
      data: {
        eventId: event.id,
        userId: session.user.id,
        status: "attending",
      },
    })

    return NextResponse.json({ event }, { status: 201 })
  } catch (error) {
    console.error("Events POST error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// PUT /api/events - Update event or RSVP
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
    const { id, rsvp, title, description, type, eventDate, endDate, location, mapUrl, image } = body

    if (!id) {
      return NextResponse.json({ error: "ID acara diperlukan" }, { status: 400 })
    }

    const existing = await db.familyEvent.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Acara tidak ditemukan" }, { status: 404 })
    }

    // Handle RSVP
    if (rsvp) {
      const validStatuses = ["attending", "declined", "maybe"]
      if (!validStatuses.includes(rsvp)) {
        return NextResponse.json(
          { error: `Status RSVP tidak valid. Pilihan: ${validStatuses.join(", ")}` },
          { status: 400 }
        )
      }

      const existingRSVP = await db.eventAttendee.findUnique({
        where: { eventId_userId: { eventId: id, userId: session.user.id } },
      })

      if (existingRSVP) {
        await db.eventAttendee.update({
          where: { id: existingRSVP.id },
          data: { status: rsvp },
        })
      } else {
        await db.eventAttendee.create({
          data: {
            eventId: id,
            userId: session.user.id,
            status: rsvp,
          },
        })
      }

      return NextResponse.json({ success: true, rsvp })
    }

    // Update event details (only creator or admin)
    if (existing.createdBy !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const data: Record<string, unknown> = {}
    if (title !== undefined) data.title = title.trim()
    if (description !== undefined) data.description = description?.trim() || null
    if (type !== undefined) data.type = type
    if (eventDate !== undefined) data.eventDate = new Date(eventDate)
    if (endDate !== undefined) data.endDate = endDate ? new Date(endDate) : null
    if (location !== undefined) data.location = location?.trim() || null
    if (mapUrl !== undefined) data.mapUrl = mapUrl?.trim() || null
    if (image !== undefined) data.image = image?.trim() || null

    const event = await db.familyEvent.update({
      where: { id },
      data,
      include: {
        attendees: {
          include: { user: { select: { id: true, name: true, image: true } } },
        },
      },
    })

    return NextResponse.json({ event })
  } catch (error) {
    console.error("Events PUT error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// DELETE /api/events - Delete event (creator or admin)
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID acara diperlukan" }, { status: 400 })
    }

    const existing = await db.familyEvent.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Acara tidak ditemukan" }, { status: 404 })
    }

    if (existing.createdBy !== session.user.id && session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    await db.familyEvent.delete({ where: { id } })

    return NextResponse.json({ success: true, message: "Acara berhasil dihapus" })
  } catch (error) {
    console.error("Events DELETE error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}
