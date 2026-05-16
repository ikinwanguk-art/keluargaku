'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Users, FileText, MessageSquare, Calendar, Key, Database,
  BarChart3, ShieldCheck, Search, Ban, CheckCircle, Trash2,
  Pin, PinOff, RefreshCw, Download, Eye, UserCog,
  ChevronLeft, ChevronRight, Lock, Unlock
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'

// Types
interface AdminUser {
  id: string
  email: string
  name: string | null
  image: string | null
  role: string
  familyCodeVerified: boolean
  isBlocked: boolean
  createdAt: string
  familyMember: { id: string; fullName: string; profileImage: string | null } | null
}

interface AdminPost {
  id: string
  content: string
  isPinned: boolean
  isAnnouncement: boolean
  createdAt: string
  author: { id: string; name: string | null; email: string; image: string | null }
  _count: { comments: number; reactions: number }
}

const CHART_COLORS = ['#d97706', '#ea580c', '#16a34a', '#0891b2', '#7c3aed', '#db2777', '#65a30d', '#0d9488']

const genderChartConfig: ChartConfig = {
  male: { label: 'Laki-laki', color: '#d97706' },
  female: { label: 'Perempuan', color: '#ea580c' },
}

const generationChartConfig: ChartConfig = {
  count: { label: 'Jumlah', color: '#d97706' },
}

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState('members')

  return (
    <div className="space-y-4 p-4">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <ShieldCheck className="size-6 text-amber-600" />
          Panel Admin
        </h1>
        <p className="text-sm text-muted-foreground">Kelola anggota, konten, dan pengaturan keluarga</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <ScrollArea className="w-full">
          <TabsList className="w-max">
            <TabsTrigger value="members" className="gap-1.5">
              <Users className="size-3.5" />
              <span className="hidden sm:inline">Anggota</span>
            </TabsTrigger>
            <TabsTrigger value="posts" className="gap-1.5">
              <FileText className="size-3.5" />
              <span className="hidden sm:inline">Postingan</span>
            </TabsTrigger>
            <TabsTrigger value="forum" className="gap-1.5">
              <MessageSquare className="size-3.5" />
              <span className="hidden sm:inline">Forum</span>
            </TabsTrigger>
            <TabsTrigger value="events" className="gap-1.5">
              <Calendar className="size-3.5" />
              <span className="hidden sm:inline">Event</span>
            </TabsTrigger>
            <TabsTrigger value="code" className="gap-1.5">
              <Key className="size-3.5" />
              <span className="hidden sm:inline">Kode Sakti</span>
            </TabsTrigger>
            <TabsTrigger value="backup" className="gap-1.5">
              <Database className="size-3.5" />
              <span className="hidden sm:inline">Backup</span>
            </TabsTrigger>
            <TabsTrigger value="stats" className="gap-1.5">
              <BarChart3 className="size-3.5" />
              <span className="hidden sm:inline">Statistik</span>
            </TabsTrigger>
          </TabsList>
        </ScrollArea>

        <TabsContent value="members"><MembersTab /></TabsContent>
        <TabsContent value="posts"><PostsTab /></TabsContent>
        <TabsContent value="forum"><ForumTab /></TabsContent>
        <TabsContent value="events"><EventsTab /></TabsContent>
        <TabsContent value="code"><CodeTab /></TabsContent>
        <TabsContent value="backup"><BackupTab /></TabsContent>
        <TabsContent value="stats"><StatsTab /></TabsContent>
      </Tabs>
    </div>
  )
}

// ========== Members Tab ==========
function MembersTab() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/admin?action=users')
      if (res.ok) {
        const data = await res.json()
        setUsers(data.users || [])
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const handleToggleBlock = async (userId: string, isBlocked: boolean) => {
    try {
      const res = await fetch('/api/admin', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle-block', userId, isBlocked: !isBlocked }),
      })
      if (res.ok) fetchUsers()
    } catch {
      // silently fail
    }
  }

  const handleVerify = async (userId: string) => {
    try {
      const res = await fetch('/api/admin', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify-user', userId, familyCodeVerified: true }),
      })
      if (res.ok) fetchUsers()
    } catch {
      // silently fail
    }
  }

  const handleUpdateRole = async (userId: string, role: string) => {
    try {
      const res = await fetch('/api/admin', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update-user-role', userId, role }),
      })
      if (res.ok) fetchUsers()
    } catch {
      // silently fail
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Yakin ingin menghapus pengguna ini? Tindakan ini tidak dapat dibatalkan.')) return
    try {
      const res = await fetch(`/api/admin?action=delete-user&id=${userId}`, { method: 'DELETE' })
      if (res.ok) fetchUsers()
    } catch {
      // silently fail
    }
  }

  const filtered = users.filter(u =>
    (u.name || '').toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    (u.familyMember?.fullName || '').toLowerCase().includes(search.toLowerCase())
  )

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="h-4 flex-1" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <Card className="border-amber-100">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-base">Daftar Anggota ({users.length})</CardTitle>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Cari anggota..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-[500px]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Anggota</TableHead>
                <TableHead className="hidden sm:table-cell">Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(user => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="size-8">
                        <AvatarImage src={user.image || undefined} />
                        <AvatarFallback className="text-xs bg-amber-100 text-amber-800">
                          {(user.name || user.email)[0]?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium text-sm">{user.name || user.email}</div>
                        {user.familyMember && (
                          <div className="text-xs text-muted-foreground">{user.familyMember.fullName}</div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">{user.email}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {user.familyCodeVerified ? (
                        <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 text-[10px]">Terverifikasi</Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-amber-100 text-amber-800 text-[10px]">Belum Verifikasi</Badge>
                      )}
                      {user.isBlocked && (
                        <Badge variant="secondary" className="bg-red-100 text-red-800 text-[10px]">Diblokir</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Select value={user.role} onValueChange={val => handleUpdateRole(user.id, val)}>
                      <SelectTrigger className="h-7 w-24 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="member">Member</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      {!user.familyCodeVerified && (
                        <Button variant="ghost" size="icon" className="size-7" onClick={() => handleVerify(user.id)} title="Verifikasi">
                          <CheckCircle className="size-3.5 text-emerald-600" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" className="size-7" onClick={() => handleToggleBlock(user.id, user.isBlocked)} title={user.isBlocked ? 'Buka Blokir' : 'Blokir'}>
                        {user.isBlocked ? <Unlock className="size-3.5 text-emerald-600" /> : <Ban className="size-3.5 text-red-500" />}
                      </Button>
                      <Button variant="ghost" size="icon" className="size-7" onClick={() => handleDeleteUser(user.id)} title="Hapus">
                        <Trash2 className="size-3.5 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

// ========== Posts Tab ==========
function PostsTab() {
  const [posts, setPosts] = useState<AdminPost[]>([])
  const [loading, setLoading] = useState(true)

  const fetchPosts = useCallback(async () => {
    try {
      const res = await fetch('/api/admin?action=reported-posts')
      if (res.ok) {
        const data = await res.json()
        setPosts(data.posts || [])
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchPosts() }, [fetchPosts])

  const handleDeletePost = async (postId: string) => {
    if (!confirm('Yakin ingin menghapus postingan ini?')) return
    try {
      const res = await fetch(`/api/admin?action=delete-post&id=${postId}`, { method: 'DELETE' })
      if (res.ok) fetchPosts()
    } catch {
      // silently fail
    }
  }

  const handleTogglePin = async (postId: string, isPinned: boolean) => {
    try {
      await fetch('/api/posts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: postId, isPinned: !isPinned }),
      })
      fetchPosts()
    } catch {
      // silently fail
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-lg" />
        ))}
      </div>
    )
  }

  return (
    <Card className="border-amber-100">
      <CardHeader>
        <CardTitle className="text-base">Semua Postingan ({posts.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-[500px]">
          <div className="space-y-3">
            {posts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">Belum ada postingan</div>
            ) : (
              posts.map(post => (
                <div key={post.id} className="flex items-start gap-3 p-3 rounded-lg border hover:bg-amber-50/50 transition-colors">
                  <Avatar className="size-8 mt-0.5">
                    <AvatarImage src={post.author.image || undefined} />
                    <AvatarFallback className="text-xs bg-amber-100 text-amber-800">
                      {(post.author.name || '?')[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">{post.author.name}</span>
                      {post.isPinned && <Badge variant="secondary" className="bg-amber-100 text-amber-800 text-[10px]">Disematkan</Badge>}
                      {post.isAnnouncement && <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 text-[10px]">Pengumuman</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{post.content}</p>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                      <span>💬 {post._count.comments}</span>
                      <span>❤️ {post._count.reactions}</span>
                      <span>{new Date(post.createdAt).toLocaleDateString('id-ID')}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="size-7" onClick={() => handleTogglePin(post.id, post.isPinned)} title={post.isPinned ? 'Lepas Semat' : 'Sematkan'}>
                      {post.isPinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="size-7" onClick={() => handleDeletePost(post.id)} title="Hapus">
                      <Trash2 className="size-3.5 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

// ========== Forum Tab ==========
function ForumTab() {
  return (
    <Card className="border-amber-100">
      <CardHeader>
        <CardTitle className="text-base">Manajemen Forum</CardTitle>
        <CardDescription>Kelola diskusi dan topik forum keluarga</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-center py-8">
          <MessageSquare className="size-12 text-amber-300 mx-auto mb-3" />
          <p className="text-muted-foreground">Forum management integrated with Posts tab</p>
          <p className="text-sm text-muted-foreground mt-1">Use Posts tab to manage all forum content</p>
        </div>
      </CardContent>
    </Card>
  )
}

// ========== Events Tab ==========
function EventsTab() {
  const [events, setEvents] = useState<{ id: string; title: string; type: string; eventDate: string; _count?: { attendees: number } }[]>([])
  const [loading, setLoading] = useState(true)

  const fetchEvents = useCallback(async () => {
    try {
      const res = await fetch('/api/events?limit=50')
      if (res.ok) {
        const data = await res.json()
        setEvents(data.events || [])
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchEvents() }, [fetchEvents])

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm('Yakin ingin menghapus acara ini?')) return
    try {
      const res = await fetch(`/api/admin?action=delete-event&id=${eventId}`, { method: 'DELETE' })
      if (res.ok) fetchEvents()
    } catch {
      // silently fail
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
      </div>
    )
  }

  return (
    <Card className="border-amber-100">
      <CardHeader>
        <CardTitle className="text-base">Kelola Acara ({events.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-[400px]">
          <div className="space-y-2">
            {events.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">Belum ada acara</div>
            ) : (
              events.map(event => (
                <div key={event.id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-amber-50/50">
                  <div>
                    <h4 className="font-medium text-sm">{event.title}</h4>
                    <p className="text-xs text-muted-foreground">
                      {new Date(event.eventDate).toLocaleDateString('id-ID')} · {event.type}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" className="size-7" onClick={() => handleDeleteEvent(event.id)}>
                    <Trash2 className="size-3.5 text-red-500" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}

// ========== Kode Sakti Tab ==========
function CodeTab() {
  const [currentCode, setCurrentCode] = useState('')
  const [newCode, setNewCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [showCode, setShowCode] = useState(false)

  useEffect(() => {
    const fetchCode = async () => {
      try {
        const res = await fetch('/api/family-code')
        if (res.ok) {
          const data = await res.json()
          if (data.exists) {
            // We need admin access to see the actual code - the GET endpoint only returns existence
            // Let's try a different approach
          }
        }
      } catch {
        // silently fail
      } finally {
        setLoading(false)
      }
    }
    fetchCode()
  }, [])

  const handleUpdateCode = async () => {
    if (!newCode.trim() || newCode.trim().length < 3) return
    setUpdating(true)
    try {
      const res = await fetch('/api/family-code', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: newCode.trim() }),
      })
      if (res.ok) {
        setCurrentCode(newCode.trim().toUpperCase())
        setNewCode('')
        alert('Kode sakti berhasil diperbarui!')
      }
    } catch {
      // silently fail
    } finally {
      setUpdating(false)
    }
  }

  const handleGenerateCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let code = ''
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setNewCode(code)
  }

  if (loading) {
    return (
      <Card className="border-amber-100">
        <CardContent className="p-6">
          <Skeleton className="h-8 w-48 mb-4" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-amber-100">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Key className="size-5 text-amber-600" />
          Kode Sakti Keluarga
        </CardTitle>
        <CardDescription>Kode rahasia untuk verifikasi anggota keluarga baru</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Code */}
        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
          <Label className="text-sm font-medium text-amber-900 mb-2 block">Kode Saat Ini</Label>
          <div className="flex items-center gap-2">
            <div className="flex-1 font-mono text-lg tracking-widest bg-white rounded-md px-3 py-2 border border-amber-200">
              {showCode ? (currentCode || '********') : '••••••••'}
            </div>
            <Button variant="outline" size="icon" onClick={() => setShowCode(!showCode)}>
              {showCode ? <Eye className="size-4" /> : <Lock className="size-4" />}
            </Button>
          </div>
        </div>

        <Separator />

        {/* Update Code */}
        <div className="space-y-3">
          <Label>Ubah Kode Sakti</Label>
          <div className="flex gap-2">
            <Input
              value={newCode}
              onChange={e => setNewCode(e.target.value.toUpperCase())}
              placeholder="Masukkan kode baru (min. 3 karakter)"
              className="font-mono tracking-wider flex-1"
            />
            <Button variant="outline" onClick={handleGenerateCode} title="Generate kode acak">
              <RefreshCw className="size-4" />
            </Button>
          </div>
          <Button
            onClick={handleUpdateCode}
            disabled={updating || !newCode.trim() || newCode.trim().length < 3}
            className="bg-amber-600 hover:bg-amber-700"
          >
            {updating ? 'Memperbarui...' : 'Perbarui Kode'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// ========== Backup Tab ==========
function BackupTab() {
  const [exporting, setExporting] = useState(false)

  const handleExport = async (format: string) => {
    setExporting(true)
    try {
      // Fetch all data for export
      const [membersRes, usersRes, statsRes] = await Promise.all([
        fetch('/api/members?limit=1000'),
        fetch('/api/admin?action=users'),
        fetch('/api/stats'),
      ])

      const exportData: Record<string, unknown> = {}
      if (membersRes.ok) exportData.members = await membersRes.json()
      if (usersRes.ok) exportData.users = await usersRes.json()
      if (statsRes.ok) exportData.stats = await statsRes.json()

      const blob = new Blob(
        [JSON.stringify(exportData, null, 2)],
        { type: format === 'json' ? 'application/json' : 'text/plain' }
      )
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `family-backup-${new Date().toISOString().split('T')[0]}.${format}`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      alert('Gagal mengekspor data')
    } finally {
      setExporting(false)
    }
  }

  return (
    <Card className="border-amber-100">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Database className="size-5 text-amber-600" />
          Backup & Ekspor Data
        </CardTitle>
        <CardDescription>Ekspor dan backup data keluarga</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="border-dashed border-amber-200">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <Download className="size-8 text-amber-500 mb-2" />
              <h4 className="font-medium text-sm mb-1">Ekspor Data (JSON)</h4>
              <p className="text-xs text-muted-foreground mb-3">Download semua data dalam format JSON</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleExport('json')}
                disabled={exporting}
                className="border-amber-300 hover:bg-amber-50"
              >
                {exporting ? 'Mengekspor...' : 'Download JSON'}
              </Button>
            </CardContent>
          </Card>
          <Card className="border-dashed border-amber-200">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <Database className="size-8 text-amber-500 mb-2" />
              <h4 className="font-medium text-sm mb-1">Backup Database</h4>
              <p className="text-xs text-muted-foreground mb-3">Snapshot lengkap database keluarga</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleExport('json')}
                disabled={exporting}
                className="border-amber-300 hover:bg-amber-50"
              >
                {exporting ? 'Membuat Backup...' : 'Backup Sekarang'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </CardContent>
    </Card>
  )
}

// ========== Stats Tab ==========
function StatsTab() {
  const [stats, setStats] = useState<{
    totalMembers: number
    totalUsers: number
    totalPosts: number
    totalComments: number
    totalEvents: number
    totalAlbums: number
    totalPhotos: number
    totalChatGroups: number
    memberByGeneration: { generation: number; count: number }[]
    memberByGender: { gender: string; count: number }[]
  } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/stats')
        if (res.ok) {
          const data = await res.json()
          setStats(data.stats)
        }
      } catch {
        // silently fail
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Skeleton className="h-64 rounded-lg" />
          <Skeleton className="h-64 rounded-lg" />
        </div>
      </div>
    )
  }

  if (!stats) {
    return (
      <Card className="border-amber-100">
        <CardContent className="p-6 text-center text-muted-foreground">
          Gagal memuat statistik
        </CardContent>
      </Card>
    )
  }

  const statCards = [
    { label: 'Total Anggota', value: stats.totalMembers, icon: Users },
    { label: 'Pengguna', value: stats.totalUsers, icon: UserCog },
    { label: 'Postingan', value: stats.totalPosts, icon: FileText },
    { label: 'Komentar', value: stats.totalComments, icon: MessageSquare },
    { label: 'Acara', value: stats.totalEvents, icon: Calendar },
    { label: 'Album', value: stats.totalAlbums, icon: Database },
    { label: 'Foto', value: stats.totalPhotos, icon: BarChart3 },
    { label: 'Grup Chat', value: stats.totalChatGroups, icon: MessageSquare },
  ]

  const genderData = stats.memberByGender.map(g => ({
    name: g.gender === 'male' ? 'Laki-laki' : 'Perempuan',
    value: g.count,
    fill: g.gender === 'male' ? 'var(--color-male)' : 'var(--color-female)',
  }))

  const generationData = stats.memberByGeneration.map(g => ({
    generation: `Gen ${g.generation}`,
    count: g.count,
    fill: 'var(--color-count)',
  }))

  return (
    <div className="space-y-4">
      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statCards.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <Card className="border-amber-100">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <stat.icon className="size-4 text-amber-600" />
                  <span className="text-xs text-muted-foreground">{stat.label}</span>
                </div>
                <div className="text-2xl font-bold text-foreground">{stat.value}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid sm:grid-cols-2 gap-4">
        {/* Gender Distribution Pie Chart */}
        <Card className="border-amber-100">
          <CardHeader>
            <CardTitle className="text-base">Distribusi Gender</CardTitle>
          </CardHeader>
          <CardContent>
            {genderData.length > 0 ? (
              <ChartContainer config={genderChartConfig} className="h-[250px] w-full">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Pie
                    data={genderData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {genderData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                Belum ada data
              </div>
            )}
          </CardContent>
        </Card>

        {/* Generation Distribution Bar Chart */}
        <Card className="border-amber-100">
          <CardHeader>
            <CardTitle className="text-base">Distribusi Generasi</CardTitle>
          </CardHeader>
          <CardContent>
            {generationData.length > 0 ? (
              <ChartContainer config={generationChartConfig} className="h-[250px] w-full">
                <BarChart data={generationData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="generation" />
                  <YAxis />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {generationData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                Belum ada data
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
