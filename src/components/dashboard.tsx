'use client'

import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Users, UserPlus, Cake, Heart, MessageSquare, CalendarDays,
  TreePine, Megaphone, Clock, ChevronRight, TrendingUp,
  UserCheck, Star, Activity, Gift
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { useAppStore } from '@/lib/store'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts'
import { format } from 'date-fns'
import { id as localeId } from 'date-fns/locale'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
}

const PIE_COLORS = ['#f59e0b', '#ef4444', '#10b981', '#6366f1', '#ec4899', '#14b8a6']

interface Stats {
  totalMembers: number
  totalUsers: number
  totalPosts: number
  totalEvents: number
  totalAlbums: number
  totalPhotos: number
  deceasedMembers: number
  postsThisMonth: number
  eventsThisMonth: number
  memberByGeneration: { generation: number | null; count: number }[]
  memberByBranch: { branch: string | null; count: number }[]
  memberByGender: { gender: string; count: number }[]
}

interface RecentMember {
  id: string
  fullName: string
  nickname: string | null
  profileImage: string | null
  gender: string
  generation: number | null
  branch: string | null
  createdAt: string
}

interface UpcomingEvent {
  id: string
  title: string
  description: string | null
  eventDate: string
  location: string | null
  type: string
  attendees: { status: string }[]
}

interface UpcomingBirthday {
  id: string
  fullName: string
  nickname: string | null
  profileImage: string | null
  upcomingAge: number
  daysUntilBirthday: number
}

interface Post {
  id: string
  content: string
  createdAt: string
  isPinned: boolean
  isAnnouncement: boolean
  author: {
    id: string
    name: string | null
    image: string | null
    familyMember: { fullName: string; profileImage: string | null } | null
  }
  comments: unknown[]
  reactions: unknown[]
}

export default function Dashboard() {
  const { navigate } = useAppStore()

  const { data: meData, isLoading: meLoading } = useQuery({
    queryKey: ['me'],
    queryFn: () => fetch('/api/me').then((r) => r.json()),
  })

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['stats'],
    queryFn: () => fetch('/api/stats').then((r) => r.json()),
  })

  const { data: postsData, isLoading: postsLoading } = useQuery({
    queryKey: ['posts-recent'],
    queryFn: () => fetch('/api/posts?limit=5').then((r) => r.json()),
  })

  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['events-upcoming'],
    queryFn: () => fetch('/api/events?upcoming=true&limit=5').then((r) => r.json()),
  })

  const stats: Stats | undefined = statsData?.stats
  const recentMembers: RecentMember[] = statsData?.recentMembers || []
  const upcomingBirthdays: UpcomingBirthday[] = statsData?.upcomingBirthdays || []
  const upcomingEventsFromStats: UpcomingEvent[] = statsData?.upcomingEvents || []
  const recentPosts: Post[] = postsData?.posts || []
  const upcomingEvents: UpcomingEvent[] = eventsData?.events || upcomingEventsFromStats

  const user = meData?.user
  const today = new Date()
  const greeting = getGreeting(today)

  const statCards = [
    {
      title: 'Total Anggota',
      value: stats?.totalMembers ?? 0,
      icon: Users,
      color: 'from-amber-400 to-amber-500',
      shadow: 'shadow-amber-500/20',
    },
    {
      title: 'Anggota Terbaru',
      value: recentMembers.length,
      icon: UserPlus,
      color: 'from-emerald-400 to-emerald-500',
      shadow: 'shadow-emerald-500/20',
    },
    {
      title: 'Ulang Tahun Terdekat',
      value: upcomingBirthdays.length,
      icon: Cake,
      color: 'from-rose-400 to-rose-500',
      shadow: 'shadow-rose-500/20',
    },
    {
      title: 'Anggota Wafat',
      value: stats?.deceasedMembers ?? 0,
      icon: Heart,
      color: 'from-gray-400 to-gray-500',
      shadow: 'shadow-gray-500/20',
    },
    {
      title: 'Total Postingan',
      value: stats?.totalPosts ?? 0,
      icon: MessageSquare,
      color: 'from-orange-400 to-orange-500',
      shadow: 'shadow-orange-500/20',
    },
    {
      title: 'Total Acara',
      value: stats?.totalEvents ?? 0,
      icon: CalendarDays,
      color: 'from-teal-400 to-teal-500',
      shadow: 'shadow-teal-500/20',
    },
  ]

  const quickActions = [
    {
      label: 'Tambah Anggota',
      icon: UserPlus,
      page: 'member-detail' as const,
      color: 'from-amber-500 to-orange-500',
    },
    {
      label: 'Pohon Keluarga',
      icon: TreePine,
      page: 'family-tree' as const,
      color: 'from-emerald-500 to-teal-500',
    },
    {
      label: 'Forum Keluarga',
      icon: MessageSquare,
      page: 'forum' as const,
      color: 'from-rose-500 to-pink-500',
    },
    {
      label: 'Acara',
      icon: CalendarDays,
      page: 'events' as const,
      color: 'from-violet-500 to-purple-500',
    },
  ]

  return (
    <motion.div
      className="min-h-screen bg-gradient-to-br from-amber-50/50 via-orange-50/30 to-rose-50/50"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Welcome Header */}
        <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-amber-900">
              {greeting}, {meLoading ? <Skeleton className="inline w-32 h-8" /> : (user?.name || 'Keluarga')}! 👋
            </h1>
            <p className="text-amber-700/60 mt-1">
              {format(today, 'EEEE, dd MMMM yyyy', { locale: localeId })}
            </p>
          </div>
          <Badge variant="outline" className="w-fit border-amber-300 text-amber-700 bg-amber-50">
            <Activity className="w-3 h-3 mr-1" />
            {stats?.totalUsers ?? '...'} pengguna aktif
          </Badge>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {statCards.map((card, i) => (
            <motion.div key={card.title} variants={itemVariants}>
              <Card className="border-0 shadow-md hover:shadow-lg transition-shadow bg-white/80 overflow-hidden">
                <CardContent className="p-4">
                  {statsLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-8 w-8 rounded-lg" />
                      <Skeleton className="h-6 w-12" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  ) : (
                    <>
                      <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${card.color} ${card.shadow} shadow-md flex items-center justify-center mb-2`}>
                        <card.icon className="w-4 h-4 text-white" />
                      </div>
                      <p className="text-2xl font-bold text-amber-900">{card.value}</p>
                      <p className="text-xs text-amber-700/60 mt-0.5">{card.title}</p>
                    </>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Quick Actions */}
        <motion.div variants={itemVariants}>
          <h2 className="text-lg font-semibold text-amber-900 mb-3">Aksi Cepat</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickActions.map((action) => (
              <motion.div key={action.label} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  onClick={() => navigate(action.page)}
                  variant="outline"
                  className="w-full h-auto py-4 flex flex-col items-center gap-2 border-amber-200 bg-white/80 hover:bg-amber-50 hover:border-amber-300 transition-all rounded-xl"
                >
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${action.color} flex items-center justify-center shadow-md`}>
                    <action.icon className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xs font-medium text-amber-800">{action.label}</span>
                </Button>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Charts + Recent Posts */}
          <div className="lg:col-span-2 space-y-6">
            {/* Charts */}
            {(stats?.memberByGeneration && stats.memberByGeneration.length > 0) && (
              <motion.div variants={itemVariants}>
                <Card className="border-0 shadow-md bg-white/80">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base text-amber-900 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-amber-500" />
                      Anggota per Generasi
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.memberByGeneration.map((g) => ({
                          name: g.generation ? `Gen ${g.generation}` : 'N/A',
                          jumlah: g.count,
                        }))}>
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#d97706" />
                          <YAxis tick={{ fontSize: 12 }} stroke="#d97706" />
                          <Tooltip
                            contentStyle={{
                              borderRadius: '12px',
                              border: 'none',
                              boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                              fontSize: '12px',
                            }}
                          />
                          <Bar dataKey="jumlah" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Gender Pie Chart + Branch Chart side by side */}
            {(stats?.memberByGender && stats.memberByGender.length > 0) && (
              <motion.div variants={itemVariants}>
                <Card className="border-0 shadow-md bg-white/80">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base text-amber-900 flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-amber-500" />
                      Distribusi Anggota
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Gender Pie */}
                      <div>
                        <p className="text-xs text-amber-700/60 mb-2 text-center">Berdasarkan Gender</p>
                        <div className="h-44 flex items-center justify-center">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={stats.memberByGender.map((g) => ({
                                  name: g.gender === 'MALE' ? 'Laki-laki' : g.gender === 'FEMALE' ? 'Perempuan' : g.gender,
                                  value: g.count,
                                }))}
                                cx="50%"
                                cy="50%"
                                innerRadius={40}
                                outerRadius={65}
                                paddingAngle={4}
                                dataKey="value"
                              >
                                {stats.memberByGender.map((_, index) => (
                                  <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip
                                contentStyle={{
                                  borderRadius: '12px',
                                  border: 'none',
                                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                                  fontSize: '12px',
                                }}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="flex justify-center gap-4 mt-1">
                          {stats.memberByGender.map((g, i) => (
                            <div key={g.gender} className="flex items-center gap-1.5 text-xs">
                              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                              <span className="text-amber-800">
                                {g.gender === 'MALE' ? 'Laki-laki' : g.gender === 'FEMALE' ? 'Perempuan' : g.gender} ({g.count})
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Branch Bar */}
                      {stats.memberByBranch && stats.memberByBranch.length > 0 && (
                        <div>
                          <p className="text-xs text-amber-700/60 mb-2 text-center">Berdasarkan Cabang</p>
                          <div className="h-44">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                layout="vertical"
                                data={stats.memberByBranch.slice(0, 5).map((b) => ({
                                  name: b.branch || 'Lainnya',
                                  jumlah: b.count,
                                }))}
                              >
                                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#d97706" />
                                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} stroke="#d97706" width={70} />
                                <Tooltip
                                  contentStyle={{
                                    borderRadius: '12px',
                                    border: 'none',
                                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                                    fontSize: '12px',
                                  }}
                                />
                                <Bar dataKey="jumlah" fill="#fb923c" radius={[0, 6, 6, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Recent Posts */}
            <motion.div variants={itemVariants}>
              <Card className="border-0 shadow-md bg-white/80">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base text-amber-900 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-amber-500" />
                      Aktivitas Terbaru
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate('forum')}
                      className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                    >
                      Lihat Semua
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {postsLoading ? (
                    <div className="space-y-4">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="flex gap-3">
                          <Skeleton className="w-10 h-10 rounded-full" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-1/3" />
                            <Skeleton className="h-3 w-full" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : recentPosts.length === 0 ? (
                    <div className="text-center py-8">
                      <MessageSquare className="w-12 h-12 text-amber-300 mx-auto mb-3" />
                      <p className="text-amber-700/60 text-sm">Belum ada postingan</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate('forum')}
                        className="mt-3 border-amber-300 text-amber-700 hover:bg-amber-50"
                      >
                        Buat Postingan Pertama
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
                      {recentPosts.map((post) => (
                        <motion.div
                          key={post.id}
                          className="flex gap-3 p-3 rounded-xl hover:bg-amber-50/50 transition-colors cursor-pointer"
                          onClick={() => navigate('forum')}
                          whileHover={{ x: 2 }}
                        >
                          <Avatar className="w-10 h-10 shrink-0 border border-amber-200">
                            <AvatarImage src={post.author.image || post.author.familyMember?.profileImage || undefined} />
                            <AvatarFallback className="bg-amber-100 text-amber-700 text-xs">
                              {(post.author.familyMember?.fullName || post.author.name || '?').charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-amber-900 truncate">
                                {post.author.familyMember?.fullName || post.author.name || 'Anonim'}
                              </span>
                              {post.isAnnouncement && (
                                <Badge variant="secondary" className="bg-amber-100 text-amber-700 text-[10px] px-1.5 py-0">
                                  <Megaphone className="w-2.5 h-2.5 mr-0.5" />
                                  Pengumuman
                                </Badge>
                              )}
                              {post.isPinned && (
                                <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                              )}
                            </div>
                            <p className="text-xs text-amber-700/60 line-clamp-2 mt-0.5">
                              {post.content}
                            </p>
                            <div className="flex items-center gap-3 mt-1.5 text-[10px] text-amber-600/50">
                              <span className="flex items-center gap-0.5">
                                <Clock className="w-2.5 h-2.5" />
                                {format(new Date(post.createdAt), 'dd MMM', { locale: localeId })}
                              </span>
                              <span>{post.comments?.length || 0} komentar</span>
                              <span>{post.reactions?.length || 0} reaksi</span>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Right Column - Events, Birthdays, Recent Members */}
          <div className="space-y-6">
            {/* Upcoming Events */}
            <motion.div variants={itemVariants}>
              <Card className="border-0 shadow-md bg-white/80">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base text-amber-900 flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-amber-500" />
                      Acara Mendatang
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate('events')}
                      className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                    >
                      Semua
                      <ChevronRight className="w-4 h-4 ml-0.5" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {eventsLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full rounded-xl" />
                      ))}
                    </div>
                  ) : upcomingEvents.length === 0 ? (
                    <div className="text-center py-6">
                      <CalendarDays className="w-10 h-10 text-amber-300 mx-auto mb-2" />
                      <p className="text-amber-700/60 text-sm">Tidak ada acara mendatang</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                      {upcomingEvents.slice(0, 5).map((event) => (
                        <motion.div
                          key={event.id}
                          className="p-3 rounded-xl border border-amber-100 bg-amber-50/30 hover:bg-amber-50/60 transition-colors cursor-pointer"
                          onClick={() => navigate('events')}
                          whileHover={{ x: 2 }}
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-amber-400 to-orange-400 flex flex-col items-center justify-center text-white shrink-0 shadow-sm">
                              <span className="text-[10px] font-medium leading-none">
                                {format(new Date(event.eventDate), 'MMM', { locale: localeId })}
                              </span>
                              <span className="text-sm font-bold leading-none">
                                {format(new Date(event.eventDate), 'dd')}
                              </span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-amber-900 truncate">
                                {event.title}
                              </p>
                              {event.location && (
                                <p className="text-[11px] text-amber-700/50 truncate mt-0.5">
                                  📍 {event.location}
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="secondary" className="bg-amber-100/80 text-amber-700 text-[10px] px-1.5 py-0">
                                  {getEventTypeLabel(event.type)}
                                </Badge>
                                <span className="text-[10px] text-amber-600/50">
                                  {event.attendees?.length || 0} hadir
                                </span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Upcoming Birthdays */}
            <motion.div variants={itemVariants}>
              <Card className="border-0 shadow-md bg-white/80">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base text-amber-900 flex items-center gap-2">
                    <Gift className="w-4 h-4 text-rose-500" />
                    Ulang Tahun Terdekat
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {statsLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className="h-12 w-full rounded-xl" />
                      ))}
                    </div>
                  ) : upcomingBirthdays.length === 0 ? (
                    <div className="text-center py-6">
                      <Cake className="w-10 h-10 text-rose-300 mx-auto mb-2" />
                      <p className="text-amber-700/60 text-sm">Tidak ada ulang tahun dalam 30 hari</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                      {upcomingBirthdays.map((bd) => (
                        <div
                          key={bd.id}
                          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-rose-50/50 transition-colors"
                        >
                          <Avatar className="w-9 h-9 border-2 border-rose-200">
                            <AvatarImage src={bd.profileImage || undefined} />
                            <AvatarFallback className="bg-rose-100 text-rose-700 text-xs">
                              {bd.fullName.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-amber-900 truncate">
                              {bd.nickname || bd.fullName}
                            </p>
                            <p className="text-[11px] text-amber-700/50">
                              Usia {bd.upcomingAge} tahun
                            </p>
                          </div>
                          <Badge
                            variant="secondary"
                            className={`text-[10px] px-1.5 py-0 ${
                              bd.daysUntilBirthday <= 3
                                ? 'bg-rose-100 text-rose-700'
                                : bd.daysUntilBirthday <= 7
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {bd.daysUntilBirthday === 0
                              ? 'Hari ini! 🎉'
                              : bd.daysUntilBirthday === 1
                              ? 'Besok!'
                              : `${bd.daysUntilBirthday} hari`}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Recent Members */}
            <motion.div variants={itemVariants}>
              <Card className="border-0 shadow-md bg-white/80">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base text-amber-900 flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-emerald-500" />
                    Anggota Terbaru
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {statsLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-10 w-full rounded-xl" />
                      ))}
                    </div>
                  ) : recentMembers.length === 0 ? (
                    <div className="text-center py-6">
                      <Users className="w-10 h-10 text-emerald-300 mx-auto mb-2" />
                      <p className="text-amber-700/60 text-sm">Belum ada anggota baru</p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                      {recentMembers.slice(0, 8).map((member) => (
                        <div
                          key={member.id}
                          className="flex items-center gap-3 p-2 rounded-xl hover:bg-emerald-50/50 transition-colors cursor-pointer"
                          onClick={() => {
                            const { selectMember } = useAppStore.getState()
                            selectMember(member.id)
                          }}
                        >
                          <Avatar className="w-8 h-8 border border-emerald-200">
                            <AvatarImage src={member.profileImage || undefined} />
                            <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs">
                              {member.fullName.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-amber-900 truncate">
                              {member.nickname || member.fullName}
                            </p>
                            <p className="text-[10px] text-amber-700/50">
                              {member.generation ? `Gen ${member.generation}` : ''} {member.branch ? `• ${member.branch}` : ''}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function getGreeting(date: Date): string {
  const hour = date.getHours()
  if (hour < 12) return 'Selamat Pagi'
  if (hour < 15) return 'Selamat Siang'
  if (hour < 18) return 'Selamat Sore'
  return 'Selamat Malam'
}

function getEventTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    gathering: 'Kumpul Keluarga',
    wedding: 'Pernikahan',
    birthday: 'Ulang Tahun',
    funeral: 'Pemakaman',
    aqiqah: 'Aqiqah',
    graduation: 'Wisuda',
    other: 'Lainnya',
  }
  return labels[type] || type
}
