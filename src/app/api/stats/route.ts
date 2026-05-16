import { db } from "@/lib/db"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

// GET /api/stats - Dashboard statistics
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (!session.user.familyCodeVerified) {
      return NextResponse.json({ error: "Family code not verified" }, { status: 403 })
    }

    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    // Run all queries in parallel
    const [
      totalMembers,
      totalUsers,
      totalPosts,
      totalEvents,
      totalAlbums,
      totalPhotos,
      deceasedMembers,
      recentMembers,
      recentUsers,
      upcomingEvents,
      upcomingBirthdays,
      memberByGeneration,
      memberByBranch,
      memberByGender,
      postsThisMonth,
      eventsThisMonth,
    ] = await Promise.all([
      // Total family members
      db.familyMember.count(),

      // Total registered users
      db.user.count({ where: { isBlocked: false } }),

      // Total posts
      db.post.count(),

      // Total events
      db.familyEvent.count(),

      // Total albums
      db.album.count(),

      // Total photos
      db.photo.count(),

      // Deceased members
      db.familyMember.count({ where: { isDeceased: true } }),

      // Recent members (last 30 days)
      db.familyMember.findMany({
        where: { createdAt: { gte: thirtyDaysAgo } },
        select: {
          id: true,
          fullName: true,
          nickname: true,
          profileImage: true,
          gender: true,
          generation: true,
          branch: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),

      // Recent registered users
      db.user.findMany({
        where: { createdAt: { gte: thirtyDaysAgo }, isBlocked: false },
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          familyCodeVerified: true,
          createdAt: true,
          familyMember: { select: { id: true, fullName: true, profileImage: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),

      // Upcoming events
      db.familyEvent.findMany({
        where: { eventDate: { gte: now } },
        include: {
          attendees: {
            include: { user: { select: { id: true, name: true, image: true } } },
          },
        },
        orderBy: { eventDate: "asc" },
        take: 5,
      }),

      // Upcoming birthdays (members with birthDate in next 30 days)
      db.familyMember.findMany({
        where: {
          birthDate: { not: null },
          isDeceased: false,
        },
        select: {
          id: true,
          fullName: true,
          nickname: true,
          profileImage: true,
          birthDate: true,
        },
      }),

      // Members by generation
      db.familyMember.groupBy({
        by: ["generation"],
        _count: { id: true },
        orderBy: { generation: "asc" },
      }),

      // Members by branch
      db.familyMember.groupBy({
        by: ["branch"],
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
      }),

      // Members by gender
      db.familyMember.groupBy({
        by: ["gender"],
        _count: { id: true },
      }),

      // Posts this month
      db.post.count({
        where: { createdAt: { gte: startOfMonth } },
      }),

      // Events this month
      db.familyEvent.count({
        where: { eventDate: { gte: startOfMonth } },
      }),
    ])

    // Filter upcoming birthdays (calculated in JS since SQLite doesn't support month/day extraction easily)
    const upcomingBirthdayList = upcomingBirthdays
      .filter((member) => {
        if (!member.birthDate) return false
        const bd = new Date(member.birthDate)
        const thisYear = now.getFullYear()
        let nextBirthday = new Date(thisYear, bd.getMonth(), bd.getDate())
        if (nextBirthday < now) {
          nextBirthday = new Date(thisYear + 1, bd.getMonth(), bd.getDate())
        }
        const diffDays = Math.ceil((nextBirthday.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        return diffDays <= 30
      })
      .map((member) => {
        const bd = new Date(member.birthDate!)
        const thisYear = now.getFullYear()
        let nextBirthday = new Date(thisYear, bd.getMonth(), bd.getDate())
        if (nextBirthday < now) {
          nextBirthday = new Date(thisYear + 1, bd.getMonth(), bd.getDate())
        }
        const age = nextBirthday.getFullYear() - bd.getFullYear()
        const diffDays = Math.ceil((nextBirthday.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        return {
          ...member,
          upcomingAge: age,
          daysUntilBirthday: diffDays,
        }
      })
      .sort((a, b) => a.daysUntilBirthday - b.daysUntilBirthday)
      .slice(0, 5)

    return NextResponse.json({
      stats: {
        totalMembers,
        totalUsers,
        totalPosts,
        totalEvents,
        totalAlbums,
        totalPhotos,
        deceasedMembers,
        postsThisMonth,
        eventsThisMonth,
        memberByGeneration: memberByGeneration.map((g) => ({
          generation: g.generation,
          count: g._count.id,
        })),
        memberByBranch: memberByBranch
          .filter((b) => b.branch !== null)
          .map((b) => ({
            branch: b.branch,
            count: b._count.id,
          })),
        memberByGender: memberByGender.map((g) => ({
          gender: g.gender,
          count: g._count.id,
        })),
      },
      recentMembers,
      recentUsers,
      upcomingEvents,
      upcomingBirthdays: upcomingBirthdayList,
    })
  } catch (error) {
    console.error("Stats GET error:", error)
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 })
  }
}
