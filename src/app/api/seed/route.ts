import { db } from "@/lib/db"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    // Create family code if not exists
    const existingCode = await db.familyCode.findFirst()
    if (!existingCode) {
      await db.familyCode.create({
        data: {
          code: "MIMIH_JUNIAH",
          isActive: true,
        },
      })
    }

    // Create admin user if not exists
    const existingAdmin = await db.user.findUnique({
      where: { email: "admin@keluarga.id" },
    })
    if (!existingAdmin) {
      await db.user.create({
        data: {
          email: "admin@keluarga.id",
          name: "Admin Keluarga",
          role: "admin",
          familyCodeVerified: true,
        },
      })
    }

    // Create sample family members if none exist
    const memberCount = await db.familyMember.count()
    if (memberCount === 0) {
      const grandpa = await db.familyMember.create({
        data: {
          fullName: "Kakek Mimin",
          nickname: "Kakek",
          gender: "male",
          generation: 1,
          branch: "Mimin",
        },
      })

      const grandma = await db.familyMember.create({
        data: {
          fullName: "Nenek Juniah",
          nickname: "Nenek",
          gender: "female",
          generation: 1,
          branch: "Juniah",
        },
      })

      // Create their marriage
      const marriage = await db.marriage.create({
        data: {
          husbandId: grandpa.id,
          wifeId: grandma.id,
          status: "married",
        },
      })

      // Create children
      const father = await db.familyMember.create({
        data: {
          fullName: "Bapak Ahmad Mimin",
          nickname: "Ahmad",
          gender: "male",
          generation: 2,
          branch: "Mimin",
        },
      })

      const mother = await db.familyMember.create({
        data: {
          fullName: "Ibu Siti Nurhaliza",
          nickname: "Siti",
          gender: "female",
          generation: 2,
          branch: "Nurhaliza",
        },
      })

      const aunt = await db.familyMember.create({
        data: {
          fullName: "Tante Dewi Mimin",
          nickname: "Dewi",
          gender: "female",
          generation: 2,
          branch: "Mimin",
        },
      })

      // Link children to grandpa-grandma marriage
      await db.parentChild.createMany({
        data: [
          {
            marriageId: marriage.id,
            parentId: grandpa.id,
            childId: father.id,
            relation: "biological",
          },
          {
            marriageId: marriage.id,
            parentId: grandpa.id,
            childId: aunt.id,
            relation: "biological",
          },
        ],
      })

      // Create father-mother marriage
      const marriage2 = await db.marriage.create({
        data: {
          husbandId: father.id,
          wifeId: mother.id,
          status: "married",
        },
      })

      // Create grandchildren
      const child1 = await db.familyMember.create({
        data: {
          fullName: "Muhammad Rizki",
          nickname: "Rizki",
          gender: "male",
          generation: 3,
          branch: "Mimin",
        },
      })

      const child2 = await db.familyMember.create({
        data: {
          fullName: "Aisyah Putri",
          nickname: "Aisyah",
          gender: "female",
          generation: 3,
          branch: "Mimin",
        },
      })

      await db.parentChild.createMany({
        data: [
          {
            marriageId: marriage2.id,
            parentId: father.id,
            childId: child1.id,
            relation: "biological",
          },
          {
            marriageId: marriage2.id,
            parentId: father.id,
            childId: child2.id,
            relation: "biological",
          },
        ],
      })
    }

    return NextResponse.json({
      success: true,
      message: "Database seeded successfully",
    })
  } catch (error) {
    console.error("Seed error:", error)
    return NextResponse.json({ error: "Seed failed" }, { status: 500 })
  }
}
