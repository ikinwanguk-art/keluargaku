import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

// GET /api/members - List all family members with optional search/filter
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
    const search = searchParams.get("search") || ""
    const gender = searchParams.get("gender") || ""
    const generation = searchParams.get("generation") || ""
    const branch = searchParams.get("branch") || ""
    const isDeceased = searchParams.get("isDeceased")
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "50")

    const where: Record<string, unknown> = {}

    if (search) {
      where.OR = [
        { fullName: { contains: search } },
        { nickname: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
        { occupation: { contains: search } },
        { address: { contains: search } },
      ]
    }

    if (gender) {
      where.gender = gender
    }

    if (generation) {
      where.generation = parseInt(generation)
    }

    if (branch) {
      where.branch = { contains: branch }
    }

    if (isDeceased !== null && isDeceased !== undefined) {
      where.isDeceased = isDeceased === "true"
    }

    const [members, total] = await Promise.all([
      db.familyMember.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, name: true, image: true } },
          father: { select: { id: true, fullName: true } },
          mother: { select: { id: true, fullName: true } },
          marriagesAsHusband: {
            include: {
              wife: { select: { id: true, fullName: true } },
            },
          },
          marriagesAsWife: {
            include: {
              husband: { select: { id: true, fullName: true } },
            },
          },
          galleryPhotos: true,
        },
        orderBy: [{ generation: "asc" }, { fullName: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.familyMember.count({ where }),
    ])

    return NextResponse.json({
      members,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    console.error("Members GET error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// POST /api/members - Create new family member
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
    const {
      fullName,
      nickname,
      gender,
      birthPlace,
      birthDate,
      isDeceased,
      deathDate,
      bloodType,
      phone,
      email,
      address,
      occupation,
      education,
      bio,
      hobbies,
      profileImage,
      branch,
      generation,
      locationLat,
      locationLng,
      socialMedia,
      fatherId,
      motherId,
      adoptionType,
      userId,
    } = body

    if (!fullName || fullName.trim().length < 2) {
      return NextResponse.json(
        { error: "Nama lengkap wajib diisi (minimal 2 karakter)" },
        { status: 400 }
      )
    }

    const member = await db.familyMember.create({
      data: {
        fullName: fullName.trim(),
        nickname: nickname?.trim() || null,
        gender: gender || "male",
        birthPlace: birthPlace?.trim() || null,
        birthDate: birthDate ? new Date(birthDate) : null,
        isDeceased: isDeceased ?? false,
        deathDate: deathDate ? new Date(deathDate) : null,
        bloodType: bloodType?.trim() || null,
        phone: phone?.trim() || null,
        email: email?.trim() || null,
        address: address?.trim() || null,
        occupation: occupation?.trim() || null,
        education: education?.trim() || null,
        bio: bio?.trim() || null,
        hobbies: hobbies?.trim() || null,
        profileImage: profileImage?.trim() || null,
        branch: branch?.trim() || null,
        generation: generation ? parseInt(generation) : 1,
        locationLat: locationLat ? parseFloat(locationLat) : null,
        locationLng: locationLng ? parseFloat(locationLng) : null,
        socialMedia: socialMedia || null,
        fatherId: fatherId || null,
        motherId: motherId || null,
        adoptionType: adoptionType || null,
        userId: userId || null,
      },
      include: {
        user: { select: { id: true, email: true, name: true } },
        father: { select: { id: true, fullName: true } },
        mother: { select: { id: true, fullName: true } },
      },
    })

    return NextResponse.json({ member }, { status: 201 })
  } catch (error) {
    console.error("Members POST error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// PUT /api/members - Update family member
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
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json({ error: "ID anggota diperlukan" }, { status: 400 })
    }

    const existing = await db.familyMember.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Anggota tidak ditemukan" }, { status: 404 })
    }

    // Prepare update data with proper type conversion
    const data: Record<string, unknown> = {}
    const stringFields = [
      "fullName", "nickname", "gender", "birthPlace", "bloodType",
      "phone", "email", "address", "occupation", "education",
      "bio", "hobbies", "profileImage", "branch", "socialMedia",
      "adoptionType", "userId",
    ]
    const booleanFields = ["isDeceased"]
    const dateFields = ["birthDate", "deathDate"]
    const floatFields = ["locationLat", "locationLng"]
    const intFields = ["generation"]

    for (const [key, value] of Object.entries(updateData)) {
      if (value === undefined) continue
      if (stringFields.includes(key)) data[key] = value?.trim() || null
      if (booleanFields.includes(key)) data[key] = Boolean(value)
      if (dateFields.includes(key) && value) data[key] = new Date(value as string)
      if (dateFields.includes(key) && !value) data[key] = null
      if (floatFields.includes(key) && value) data[key] = parseFloat(value as string)
      if (intFields.includes(key) && value) data[key] = parseInt(value as string)
      if (key === "fatherId") data[key] = value || null
      if (key === "motherId") data[key] = value || null
    }

    const member = await db.familyMember.update({
      where: { id },
      data,
      include: {
        user: { select: { id: true, email: true, name: true } },
        father: { select: { id: true, fullName: true } },
        mother: { select: { id: true, fullName: true } },
      },
    })

    return NextResponse.json({ member })
  } catch (error) {
    console.error("Members PUT error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}

// DELETE /api/members - Delete family member (admin only)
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
      return NextResponse.json({ error: "ID anggota diperlukan" }, { status: 400 })
    }

    const existing = await db.familyMember.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Anggota tidak ditemukan" }, { status: 404 })
    }

    await db.familyMember.delete({ where: { id } })

    return NextResponse.json({ success: true, message: "Anggota berhasil dihapus" })
  } catch (error) {
    console.error("Members DELETE error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}
