'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Calendar, Plus, MapPin, Clock, Users, ChevronLeft,
  CheckCircle, XCircle, HelpCircle, Upload, Image as ImageIcon,
  PartyPopper, Heart, BookOpen, Gift, Cake, Star, MoreHorizontal
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { format, differenceInDays, differenceInHours, differenceInMinutes, isAfter, isBefore, parseISO } from 'date-fns'
import { id as localeId } from 'date-fns/locale'

interface Attendee {
  id: string
  status: string
  user: { id: string; name: string | null; image: string | null }
}

interface EventPhoto {
  id: string
  url: string
  caption: string | null
  uploadedBy: string
  createdAt: string
}

interface FamilyEvent {
  id: string
  title: string
  description: string | null
  type: string
  eventDate: string
  endDate: string | null
  location: string | null
  mapUrl: string | null
  image: string | null
  createdBy: string
  createdAt: string
  attendees: Attendee[]
  eventPhotos: EventPhoto[]
}

const EVENT_TYPES: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  reunion: { label: 'Reuni', icon: <PartyPopper className="size-3.5" />, color: 'bg-amber-100 text-amber-800' },
  wedding: { label: 'Pernikahan', icon: <Heart className="size-3.5" />, color: 'bg-rose-100 text-rose-800' },
  tahlilan: { label: 'Tahlilan', icon: <BookOpen className="size-3.5" />, color: 'bg-emerald-100 text-emerald-800' },
  arisan: { label: 'Arisan', icon: <Gift className="size-3.5" />, color: 'bg-orange-100 text-orange-800' },
  pengajian: { label: 'Pengajian', icon: <BookOpen className="size-3.5" />, color: 'bg-teal-100 text-teal-800' },
  birthday: { label: 'Ulang Tahun', icon: <Cake className="size-3.5" />, color: 'bg-pink-100 text-pink-800' },
  other: { label: 'Lainnya', icon: <Star className="size-3.5" />, color: 'bg-gray-100 text-gray-800' },
}

function getCountdown(eventDate: string) {
  const now = new Date()
  const target = parseISO(eventDate)
  if (isBefore(target, now)) return null
  const days = differenceInDays(target, now)
  if (days > 0) return `${days} hari lagi`
  const hours = differenceInHours(target, now)
  if (hours > 0) return `${hours} jam lagi`
  const minutes = differenceInMinutes(target, now)
  return `${minutes} menit lagi`
}

function EventCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <Skeleton className="h-40 w-full" />
      <CardContent className="p-4">
        <Skeleton className="h-5 w-3/4 mb-2" />
        <Skeleton className="h-4 w-1/2 mb-3" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-6 w-20" />
        </div>
      </CardContent>
    </Card>
  )
}

function EmptyEvents() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      <div className="rounded-full bg-amber-50 p-6 mb-4">
        <Calendar className="size-12 text-amber-400" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">Belum ada acara</h3>
      <p className="text-muted-foreground text-sm max-w-xs">
        Buat acara keluarga pertama untuk mengumpulkan semua anggota keluarga!
      </p>
    </motion.div>
  )
}

export default function EventsPage() {
  const { selectedEventId, selectEvent, navigate } = useAppStore()
  const [events, setEvents] = useState<FamilyEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showCalendar, setShowCalendar] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  // Create form state
  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formType, setFormType] = useState('other')
  const [formDate, setFormDate] = useState('')
  const [formEndDate, setFormEndDate] = useState('')
  const [formLocation, setFormLocation] = useState('')
  const [creating, setCreating] = useState(false)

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

  useEffect(() => {
    fetchEvents()
    fetch('/api/me').then(r => r.json()).then(d => { if (d.user) setCurrentUserId(d.user.id) }).catch(() => {})
  }, [fetchEvents])

  const handleCreateEvent = async () => {
    if (!formTitle.trim() || !formDate) return
    setCreating(true)
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formTitle.trim(),
          description: formDesc.trim() || undefined,
          type: formType,
          eventDate: formDate,
          endDate: formEndDate || undefined,
          location: formLocation.trim() || undefined,
        }),
      })
      if (res.ok) {
        setShowCreateDialog(false)
        setFormTitle('')
        setFormDesc('')
        setFormType('other')
        setFormDate('')
        setFormEndDate('')
        setFormLocation('')
        fetchEvents()
      }
    } catch {
      // silently fail
    } finally {
      setCreating(false)
    }
  }

  const selectedEvent = selectedEventId ? events.find(e => e.id === selectedEventId) : null

  if (loading) {
    return (
      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-9 w-24" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <EventCardSkeleton key={i} />)}
        </div>
      </div>
    )
  }

  if (selectedEvent) {
    return (
      <EventDetailView
        event={selectedEvent}
        currentUserId={currentUserId}
        onBack={() => selectEvent('')}
        onRefresh={fetchEvents}
      />
    )
  }

  return (
    <div className="space-y-4 p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Acara Keluarga</h1>
          <p className="text-sm text-muted-foreground">Kumpulan acara dan kegiatan keluarga</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowCalendar(!showCalendar)}>
            <Calendar className="size-4 mr-1" />
            {showCalendar ? 'Daftar' : 'Kalender'}
          </Button>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-amber-600 hover:bg-amber-700">
                <Plus className="size-4 mr-1" />
                Buat Acara
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Buat Acara Baru</DialogTitle>
                <DialogDescription>Isi detail acara keluarga</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Judul Acara *</Label>
                  <Input value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder="Contoh: Reuni Keluarga Besar" />
                </div>
                <div className="space-y-2">
                  <Label>Deskripsi</Label>
                  <Textarea value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="Detail acara..." rows={3} />
                </div>
                <div className="space-y-2">
                  <Label>Jenis Acara</Label>
                  <Select value={formType} onValueChange={setFormType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(EVENT_TYPES).map(([key, val]) => (
                        <SelectItem key={key} value={key}>{val.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Tanggal Mulai *</Label>
                    <Input type="datetime-local" value={formDate} onChange={e => setFormDate(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Tanggal Selesai</Label>
                    <Input type="datetime-local" value={formEndDate} onChange={e => setFormEndDate(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Lokasi</Label>
                  <Input value={formLocation} onChange={e => setFormLocation(e.target.value)} placeholder="Contoh: Gedung Serbaguna" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Batal</Button>
                <Button onClick={handleCreateEvent} disabled={creating || !formTitle.trim() || !formDate} className="bg-amber-600 hover:bg-amber-700">
                  {creating ? 'Membuat...' : 'Buat Acara'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Calendar or List View */}
      {showCalendar ? (
        <CalendarView events={events} onSelectEvent={(id) => selectEvent(id)} />
      ) : (
        <>
          {events.length === 0 ? (
            <EmptyEvents />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {events.map((event, idx) => (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <Card
                      className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow border-amber-100"
                      onClick={() => selectEvent(event.id)}
                    >
                      {event.image && (
                        <div className="h-40 w-full bg-amber-50 overflow-hidden">
                          <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      {!event.image && (
                        <div className="h-28 w-full bg-gradient-to-br from-amber-50 to-orange-50 flex items-center justify-center">
                          {EVENT_TYPES[event.type]?.icon || <Calendar className="size-10 text-amber-300" />}
                        </div>
                      )}
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-semibold text-foreground line-clamp-1">{event.title}</h3>
                          <Badge variant="secondary" className={EVENT_TYPES[event.type]?.color || 'bg-gray-100 text-gray-800'}>
                            {EVENT_TYPES[event.type]?.label || event.type}
                          </Badge>
                        </div>
                        <div className="space-y-1.5 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <Clock className="size-3.5" />
                            <span>{format(parseISO(event.eventDate), 'd MMM yyyy, HH:mm', { locale: localeId })}</span>
                          </div>
                          {event.location && (
                            <div className="flex items-center gap-1.5">
                              <MapPin className="size-3.5" />
                              <span className="line-clamp-1">{event.location}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between mt-3 pt-2 border-t border-amber-50">
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Users className="size-3.5" />
                            <span>{event.attendees.filter(a => a.status === 'attending').length} hadir</span>
                          </div>
                          {getCountdown(event.eventDate) && (
                            <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                              {getCountdown(event.eventDate)}
                            </Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function EventDetailView({ event, currentUserId, onBack, onRefresh }: {
  event: FamilyEvent
  currentUserId: string | null
  onBack: () => void
  onRefresh: () => void
}) {
  const [rsvpStatus, setRsvpStatus] = useState<string>('pending')
  const [uploading, setUploading] = useState(false)
  const [countdown, setCountdown] = useState<string | null>(getCountdown(event.eventDate))

  useEffect(() => {
    const existing = event.attendees.find(a => a.user.id === currentUserId)
    if (existing) setRsvpStatus(existing.status)

    const timer = setInterval(() => {
      setCountdown(getCountdown(event.eventDate))
    }, 60000)
    return () => clearInterval(timer)
  }, [event, currentUserId])

  const handleRsvp = async (status: string) => {
    try {
      const res = await fetch('/api/events', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: event.id, rsvp: status }),
      })
      if (res.ok) {
        setRsvpStatus(status)
        onRefresh()
      }
    } catch {
      // silently fail
    }
  }

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData })
      if (uploadRes.ok) {
        const { url } = await uploadRes.json()
        await fetch('/api/albums', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ albumId: event.id, url, caption: `Foto dari ${event.title}` }),
        })
        onRefresh()
      }
    } catch {
      // silently fail
    } finally {
      setUploading(false)
    }
  }

  const attending = event.attendees.filter(a => a.status === 'attending')
  const declined = event.attendees.filter(a => a.status === 'declined')
  const maybe = event.attendees.filter(a => a.status === 'maybe')
  const isUpcoming = isAfter(parseISO(event.eventDate), new Date())

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="p-4 space-y-4">
      {/* Back button */}
      <Button variant="ghost" size="sm" onClick={onBack} className="mb-2">
        <ChevronLeft className="size-4 mr-1" />
        Kembali
      </Button>

      {/* Event Header */}
      <Card className="overflow-hidden border-amber-100">
        {event.image && (
          <div className="h-48 w-full bg-amber-50 overflow-hidden">
            <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
          </div>
        )}
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <Badge variant="secondary" className={EVENT_TYPES[event.type]?.color || 'bg-gray-100'}>
                {EVENT_TYPES[event.type]?.label || event.type}
              </Badge>
              <CardTitle className="text-xl">{event.title}</CardTitle>
            </div>
            {isUpcoming && countdown && (
              <Badge className="bg-amber-100 text-amber-800 border-amber-200">{countdown}</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {event.description && (
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{event.description}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-amber-600" />
              <div>
                <div className="font-medium">{format(parseISO(event.eventDate), 'EEEE, d MMMM yyyy', { locale: localeId })}</div>
                <div className="text-muted-foreground">{format(parseISO(event.eventDate), 'HH:mm')}</div>
              </div>
            </div>
            {event.endDate && (
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-amber-600" />
                <div>
                  <div className="font-medium">Selesai</div>
                  <div className="text-muted-foreground">{format(parseISO(event.endDate), 'd MMM yyyy, HH:mm', { locale: localeId })}</div>
                </div>
              </div>
            )}
            {event.location && (
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-amber-600" />
                <div>
                  <div className="font-medium">{event.location}</div>
                  {event.mapUrl && (
                    <a href={event.mapUrl} target="_blank" rel="noopener noreferrer" className="text-amber-600 hover:underline text-xs">
                      Lihat peta
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RSVP Section */}
          {isUpcoming && (
            <div className="space-y-3">
              <Separator />
              <div>
                <h4 className="font-medium mb-3">Konfirmasi Kehadiran</h4>
                <div className="flex gap-2 flex-wrap">
                  <Button
                    size="sm"
                    variant={rsvpStatus === 'attending' ? 'default' : 'outline'}
                    className={rsvpStatus === 'attending' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
                    onClick={() => handleRsvp('attending')}
                  >
                    <CheckCircle className="size-4 mr-1" />
                    Hadir
                  </Button>
                  <Button
                    size="sm"
                    variant={rsvpStatus === 'declined' ? 'default' : 'outline'}
                    className={rsvpStatus === 'declined' ? 'bg-red-600 hover:bg-red-700' : ''}
                    onClick={() => handleRsvp('declined')}
                  >
                    <XCircle className="size-4 mr-1" />
                    Tidak
                  </Button>
                  <Button
                    size="sm"
                    variant={rsvpStatus === 'maybe' ? 'default' : 'outline'}
                    className={rsvpStatus === 'maybe' ? 'bg-amber-600 hover:bg-amber-700' : ''}
                    onClick={() => handleRsvp('maybe')}
                  >
                    <HelpCircle className="size-4 mr-1" />
                    Mungkin
                  </Button>
                </div>
              </div>

              {/* Attendee lists */}
              <div className="space-y-3">
                {attending.length > 0 && (
                  <div>
                    <div className="text-sm font-medium text-emerald-700 mb-1.5">Hadir ({attending.length})</div>
                    <div className="flex flex-wrap gap-2">
                      {attending.map(a => (
                        <div key={a.id} className="flex items-center gap-1.5 bg-emerald-50 rounded-full px-2 py-1">
                          <Avatar className="size-5">
                            <AvatarImage src={a.user.image || undefined} />
                            <AvatarFallback className="text-[10px] bg-emerald-200">{(a.user.name || '?')[0]}</AvatarFallback>
                          </Avatar>
                          <span className="text-xs">{a.user.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {maybe.length > 0 && (
                  <div>
                    <div className="text-sm font-medium text-amber-700 mb-1.5">Mungkin ({maybe.length})</div>
                    <div className="flex flex-wrap gap-2">
                      {maybe.map(a => (
                        <div key={a.id} className="flex items-center gap-1.5 bg-amber-50 rounded-full px-2 py-1">
                          <Avatar className="size-5">
                            <AvatarImage src={a.user.image || undefined} />
                            <AvatarFallback className="text-[10px] bg-amber-200">{(a.user.name || '?')[0]}</AvatarFallback>
                          </Avatar>
                          <span className="text-xs">{a.user.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {declined.length > 0 && (
                  <div>
                    <div className="text-sm font-medium text-red-700 mb-1.5">Tidak Hadir ({declined.length})</div>
                    <div className="flex flex-wrap gap-2">
                      {declined.map(a => (
                        <div key={a.id} className="flex items-center gap-1.5 bg-red-50 rounded-full px-2 py-1">
                          <Avatar className="size-5">
                            <AvatarImage src={a.user.image || undefined} />
                            <AvatarFallback className="text-[10px] bg-red-200">{(a.user.name || '?')[0]}</AvatarFallback>
                          </Avatar>
                          <span className="text-xs">{a.user.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Photo Gallery */}
          <div className="space-y-3">
            <Separator />
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Foto Acara</h4>
              <label className="cursor-pointer">
                <input type="file" accept="image/*" className="hidden" onChange={handleUploadPhoto} disabled={uploading} />
                <Button variant="outline" size="sm" disabled={uploading} asChild>
                  <span>
                    <Upload className="size-3.5 mr-1" />
                    {uploading ? 'Mengunggah...' : 'Upload Foto'}
                  </span>
                </Button>
              </label>
            </div>
            {event.eventPhotos.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {event.eventPhotos.map(photo => (
                  <div key={photo.id} className="aspect-square rounded-lg overflow-hidden bg-amber-50">
                    <img src={photo.url} alt={photo.caption || 'Foto acara'} className="w-full h-full object-cover hover:scale-105 transition-transform" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center py-6 text-center">
                <ImageIcon className="size-8 text-muted-foreground/50 mb-2" />
                <p className="text-sm text-muted-foreground">Belum ada foto. Upload foto pertama!</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function CalendarView({ events, onSelectEvent }: { events: FamilyEvent[]; onSelectEvent: (id: string) => void }) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const eventsByDate = events.reduce<Record<string, FamilyEvent[]>>((acc, event) => {
    const dateKey = format(parseISO(event.eventDate), 'yyyy-MM-dd')
    if (!acc[dateKey]) acc[dateKey] = []
    acc[dateKey].push(event)
    return acc
  }, {})

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  const days = Array.from({ length: 42 }, (_, i) => {
    const dayNum = i - firstDay + 1
    if (dayNum < 1 || dayNum > daysInMonth) return null
    return dayNum
  })

  return (
    <Card className="border-amber-100">
      <CardHeader>
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon" onClick={prevMonth}>
            <ChevronLeft className="size-4" />
          </Button>
          <CardTitle className="text-base">
            {format(currentDate, 'MMMM yyyy', { locale: localeId })}
          </CardTitle>
          <Button variant="ghost" size="icon" onClick={nextMonth}>
            <ChevronLeft className="size-4 rotate-180" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-1 text-center">
          {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(d => (
            <div key={d} className="text-xs font-medium text-muted-foreground py-1">{d}</div>
          ))}
          {days.map((day, i) => {
            if (!day) return <div key={`empty-${i}`} className="h-16" />
            const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            const dayEvents = eventsByDate[dateKey] || []
            const isToday = new Date().toDateString() === new Date(year, month, day).toDateString()
            return (
              <div
                key={dateKey}
                className={`h-16 p-1 rounded-md text-xs border border-transparent hover:border-amber-200 transition-colors ${
                  isToday ? 'bg-amber-50 border-amber-300' : ''
                }`}
              >
                <div className={`font-medium ${isToday ? 'text-amber-700' : ''}`}>{day}</div>
                <div className="space-y-0.5 mt-0.5">
                  {dayEvents.slice(0, 2).map(ev => (
                    <div
                      key={ev.id}
                      className="truncate rounded px-1 py-0.5 bg-amber-100 text-amber-800 cursor-pointer hover:bg-amber-200"
                      onClick={() => onSelectEvent(ev.id)}
                    >
                      {ev.title}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="text-amber-600 font-medium">+{dayEvents.length - 2}</div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
