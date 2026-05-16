'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bell, CheckCircle, MessageSquare, Heart, Calendar, Users,
  UserPlus, Megaphone, Shield, Trash2, CheckCheck
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useAppStore } from '@/lib/store'
import { formatDistanceToNow } from 'date-fns'
import { id as localeId } from 'date-fns/locale'

interface Notification {
  id: string
  type: string
  title: string
  message: string
  link: string | null
  isRead: boolean
  createdAt: string
}

const NOTIFICATION_ICONS: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  post: { icon: MessageSquare, color: 'text-amber-600', bg: 'bg-amber-100' },
  comment: { icon: MessageSquare, color: 'text-emerald-600', bg: 'bg-emerald-100' },
  reaction: { icon: Heart, color: 'text-rose-600', bg: 'bg-rose-100' },
  event: { icon: Calendar, color: 'text-teal-600', bg: 'bg-teal-100' },
  mention: { icon: Users, color: 'text-orange-600', bg: 'bg-orange-100' },
  member: { icon: UserPlus, color: 'text-violet-600', bg: 'bg-violet-100' },
  admin: { icon: Shield, color: 'text-amber-700', bg: 'bg-amber-100' },
  announcement: { icon: Megaphone, color: 'text-red-600', bg: 'bg-red-100' },
}

export default function NotificationsPage() {
  const { navigate } = useAppStore()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications')
      if (res.ok) {
        const data = await res.json()
        setNotifications(data.notifications || [])
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchNotifications() }, [fetchNotifications])

  const markAllRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      })
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
    } catch {
      // silently fail
    }
  }

  const markAsRead = async (id: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isRead: true }),
      })
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n))
    } catch {
      // silently fail
    }
  }

  const deleteNotification = async (id: string) => {
    try {
      await fetch(`/api/notifications?id=${id}`, { method: 'DELETE' })
      setNotifications(prev => prev.filter(n => n.id !== id))
    } catch {
      // silently fail
    }
  }

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) markAsRead(notification.id)
    if (notification.link) {
      // Navigate based on link
      if (notification.link.includes('forum')) navigate('forum')
      else if (notification.link.includes('event')) navigate('events')
      else if (notification.link.includes('member') || notification.link.includes('profile')) navigate('profile')
    }
  }

  const unreadCount = notifications.filter(n => !n.isRead).length

  if (loading) {
    return (
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-8 w-24" />
        </div>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4 p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Notifikasi</h1>
          <p className="text-sm text-muted-foreground">
            {unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead} className="gap-1.5">
            <CheckCheck className="size-4" />
            Tandai Semua Dibaca
          </Button>
        )}
      </div>

      {/* Notifications List */}
      {notifications.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-16 text-center"
        >
          <div className="rounded-full bg-amber-50 p-6 mb-4">
            <Bell className="size-12 text-amber-400" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Belum ada notifikasi</h3>
          <p className="text-muted-foreground text-sm max-w-xs">
            Notifikasi akan muncul ketika ada aktivitas dari keluarga
          </p>
        </motion.div>
      ) : (
        <ScrollArea className="max-h-[calc(100vh-12rem)]">
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {notifications.map((notification, idx) => {
                const config = NOTIFICATION_ICONS[notification.type] || NOTIFICATION_ICONS.admin
                const Icon = config.icon
                return (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: idx * 0.03 }}
                  >
                    <Card
                      className={`cursor-pointer hover:shadow-md transition-all border-0 shadow-sm ${
                        !notification.isRead ? 'bg-amber-50/60 border-l-4 border-l-amber-400' : 'bg-card'
                      }`}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <CardContent className="p-3">
                        <div className="flex items-start gap-3">
                          <div className={`size-9 rounded-full ${config.bg} flex items-center justify-center shrink-0 mt-0.5`}>
                            <Icon className={`size-4 ${config.color}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className={`text-sm ${!notification.isRead ? 'font-semibold' : 'font-medium'}`}>
                                  {notification.title}
                                </p>
                                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                                  {notification.message}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {!notification.isRead && (
                                  <div className="size-2 rounded-full bg-amber-500" />
                                )}
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-7 opacity-0 group-hover:opacity-100"
                                  onClick={(e) => { e.stopPropagation(); deleteNotification(notification.id) }}
                                >
                                  <Trash2 className="size-3" />
                                </Button>
                              </div>
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-1">
                              {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true, locale: localeId })}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        </ScrollArea>
      )}
    </div>
  )
}
