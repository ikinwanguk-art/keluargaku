'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send, Plus, ChevronLeft, Smile, Image as ImageIcon,
  Users, MoreVertical, Search, MessageCircle, Hash, Paperclip
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { format, parseISO, isToday, isYesterday } from 'date-fns'
import { id as localeId } from 'date-fns/locale'

interface ChatMember {
  id: string
  role: string
  user: { id: string; name: string | null; image: string | null }
  joinedAt: string
}

interface ChatGroup {
  id: string
  name: string
  image: string | null
  isPrivate: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
  members: ChatMember[]
  messages: { id: string; content: string | null; sender: { id: string; name: string | null }; createdAt: string }[]
  _count: { members: number; messages: number }
}

interface ChatMessage {
  id: string
  groupId: string | null
  senderId: string
  sender: { id: string; name: string | null; image: string | null }
  receiverId: string | null
  content: string | null
  imageUrl: string | null
  emoji: string | null
  isRead: boolean
  createdAt: string
}

const EMOJI_LIST = ['😀', '😂', '😍', '🥰', '😎', '🤗', '👍', '❤️', '🎉', '🙏', '😊', '🥳', '💯', '🔥', '✨', '🌟', '👋', '🤝', '💕', '😘']

function formatMessageTime(dateStr: string) {
  const date = parseISO(dateStr)
  if (isToday(date)) return format(date, 'HH:mm')
  if (isYesterday(date)) return `Kemarin ${format(date, 'HH:mm')}`
  return format(date, 'd/MM HH:mm')
}

function ChatSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-64" />
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyChats() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      <div className="rounded-full bg-amber-50 p-6 mb-4">
        <MessageCircle className="size-12 text-amber-400" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">Belum ada percakapan</h3>
      <p className="text-muted-foreground text-sm max-w-xs">
        Buat grup chat atau mulai percakapan dengan anggota keluarga!
      </p>
    </motion.div>
  )
}

export default function ChatPage() {
  const { selectedChatId, selectChat } = useAppStore()
  const [groups, setGroups] = useState<ChatGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  // Create group form
  const [formName, setFormName] = useState('')
  const [creating, setCreating] = useState(false)

  const fetchGroups = useCallback(async () => {
    try {
      const res = await fetch('/api/chat')
      if (res.ok) {
        const data = await res.json()
        setGroups(data.groups || [])
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchGroups()
    fetch('/api/me').then(r => r.json()).then(d => { if (d.user) setCurrentUserId(d.user.id) }).catch(() => {})
  }, [fetchGroups])

  const handleCreateGroup = async () => {
    if (!formName.trim()) return
    setCreating(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: formName.trim() }),
      })
      if (res.ok) {
        setShowCreateDialog(false)
        setFormName('')
        fetchGroups()
      }
    } catch {
      // silently fail
    } finally {
      setCreating(false)
    }
  }

  if (loading) {
    return <ChatSkeleton />
  }

  // If a chat is selected, show the chat view
  if (selectedChatId) {
    return (
      <ChatView
        groupId={selectedChatId}
        currentUserId={currentUserId}
        onBack={() => selectChat('')}
        groupName={groups.find(g => g.id === selectedChatId)?.name || 'Chat'}
        groupImage={groups.find(g => g.id === selectedChatId)?.image || null}
        memberCount={groups.find(g => g.id === selectedChatId)?._count?.members || 0}
      />
    )
  }

  return (
    <div className="space-y-4 p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Chat Keluarga</h1>
          <p className="text-sm text-muted-foreground">Percakapan dan grup diskusi</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-amber-600 hover:bg-amber-700">
              <Plus className="size-4 mr-1" />
              Grup Baru
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Buat Grup Chat</DialogTitle>
              <DialogDescription>Buat grup percakapan baru untuk keluarga</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Nama Grup *</Label>
                <Input value={formName} onChange={e => setFormName(e.target.value)} placeholder="Contoh: Grup Keluarga Besar" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Batal</Button>
              <Button onClick={handleCreateGroup} disabled={creating || !formName.trim()} className="bg-amber-600 hover:bg-amber-700">
                {creating ? 'Membuat...' : 'Buat Grup'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Chat List */}
      {groups.length === 0 ? (
        <EmptyChats />
      ) : (
        <div className="space-y-1">
          <AnimatePresence mode="popLayout">
            {groups.map((group, idx) => {
              const lastMsg = group.messages?.[0]
              const unread = 0 // We could compute this from the data

              return (
                <motion.div
                  key={group.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <Card
                    className="cursor-pointer hover:bg-amber-50/50 transition-colors border-0 shadow-none rounded-xl"
                    onClick={() => selectChat(group.id)}
                  >
                    <div className="flex items-center gap-3 p-3">
                      <div className="relative">
                        <Avatar className="size-12">
                          <AvatarImage src={group.image || undefined} />
                          <AvatarFallback className="bg-amber-100 text-amber-800 text-lg">
                            {group.isPrivate ? <Hash className="size-5" /> : group.name[0]?.toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        {/* Online dot indicator */}
                        <div className="absolute bottom-0 right-0 size-3 rounded-full bg-emerald-500 border-2 border-background" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium text-foreground truncate">{group.name}</h3>
                          {lastMsg && (
                            <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                              {formatMessageTime(lastMsg.createdAt)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-muted-foreground truncate">
                            {lastMsg
                              ? `${lastMsg.sender.name}: ${lastMsg.content || '📷 Foto'}`
                              : 'Belum ada pesan'
                            }
                          </p>
                          {unread > 0 && (
                            <Badge className="bg-amber-600 text-white text-[10px] min-w-[18px] h-[18px] flex items-center justify-center ml-2">
                              {unread}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

function ChatView({ groupId, currentUserId, onBack, groupName, groupImage, memberCount }: {
  groupId: string
  currentUserId: string | null
  onBack: () => void
  groupName: string
  groupImage: string | null
  memberCount: number
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [showEmoji, setShowEmoji] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(true)
  const [uploading, setUploading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/chat?groupId=${groupId}&limit=100`)
      if (res.ok) {
        const data = await res.json()
        setMessages(prev => {
          const newMsgs = data.messages || []
          // Only update if there are new messages
          if (newMsgs.length !== prev.length) return newMsgs
          return prev
        })
      }
    } catch {
      // silently fail
    } finally {
      setLoadingMessages(false)
    }
  }, [groupId])

  // Initial fetch
  useEffect(() => {
    fetchMessages()
  }, [fetchMessages])

  // Poll for new messages every 5 seconds
  useEffect(() => {
    const interval = setInterval(fetchMessages, 5000)
    return () => clearInterval(interval)
  }, [fetchMessages])

  // Mark as read
  useEffect(() => {
    if (messages.length > 0) {
      fetch('/api/chat', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupId, markRead: true }),
      }).catch(() => {})
    }
  }, [groupId, messages.length])

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const handleSend = async () => {
    const content = newMessage.trim()
    if (!content) return
    setSending(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupId, content }),
      })
      if (res.ok) {
        setNewMessage('')
        fetchMessages()
      }
    } catch {
      // silently fail
    } finally {
      setSending(false)
    }
  }

  const handleSendEmoji = async (emoji: string) => {
    setShowEmoji(false)
    setSending(true)
    try {
      await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupId, emoji }),
      })
      fetchMessages()
    } catch {
      // silently fail
    } finally {
      setSending(false)
    }
  }

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData })
      if (uploadRes.ok) {
        const { url } = await uploadRes.json()
        await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ groupId, imageUrl: url }),
        })
        fetchMessages()
      }
    } catch {
      // silently fail
    } finally {
      setUploading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (loadingMessages) {
    return (
      <div className="flex flex-col h-[calc(100vh-8rem)] p-4">
        <div className="flex items-center gap-3 mb-4">
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="h-5 w-32" />
        </div>
        <div className="flex-1 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
              <Skeleton className={`h-10 rounded-2xl ${i % 2 === 0 ? 'w-48' : 'w-36'}`} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Chat Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b bg-background sticky top-0 z-10">
        <Button variant="ghost" size="icon" onClick={onBack} className="shrink-0">
          <ChevronLeft className="size-5" />
        </Button>
        <Avatar className="size-10">
          <AvatarImage src={groupImage || undefined} />
          <AvatarFallback className="bg-amber-100 text-amber-800">
            {groupName[0]?.toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground truncate">{groupName}</h3>
          <p className="text-xs text-muted-foreground">{memberCount} anggota</p>
        </div>
        <Button variant="ghost" size="icon" className="shrink-0">
          <MoreVertical className="size-5" />
        </Button>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-4">
        <div className="py-4 space-y-1">
          {messages.length === 0 && (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">Mulai percakapan! 👋</p>
            </div>
          )}
          <AnimatePresence>
            {messages.map((msg, idx) => {
              const isOwn = msg.senderId === currentUserId
              const showAvatar = !isOwn && (idx === 0 || messages[idx - 1]?.senderId !== msg.senderId)
              const isConsecutive = idx > 0 && messages[idx - 1]?.senderId === msg.senderId

              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${isOwn ? 'justify-end' : 'justify-start'} ${isConsecutive ? 'mt-0.5' : 'mt-3'}`}
                >
                  {!isOwn && (
                    <div className="w-8 shrink-0 mr-2">
                      {showAvatar && (
                        <Avatar className="size-7">
                          <AvatarImage src={msg.sender.image || undefined} />
                          <AvatarFallback className="text-[10px] bg-amber-100 text-amber-800">
                            {(msg.sender.name || '?')[0]}
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  )}
                  <div className={`max-w-[75%] ${isOwn ? 'items-end' : 'items-start'}`}>
                    {!isOwn && showAvatar && (
                      <div className="text-xs text-muted-foreground mb-0.5 ml-1">{msg.sender.name}</div>
                    )}
                    <div
                      className={`rounded-2xl px-3 py-2 text-sm ${
                        isOwn
                          ? 'bg-amber-600 text-white rounded-br-md'
                          : 'bg-muted rounded-bl-md'
                      }`}
                    >
                      {msg.imageUrl && (
                        <div className="mb-1 rounded-lg overflow-hidden">
                          <img src={msg.imageUrl} alt="Foto" className="max-w-full rounded-lg" />
                        </div>
                      )}
                      {msg.emoji && <span className="text-2xl">{msg.emoji}</span>}
                      {msg.content && <span className="whitespace-pre-wrap break-words">{msg.content}</span>}
                    </div>
                    <div className={`flex items-center gap-1 mt-0.5 ${isOwn ? 'justify-end' : 'justify-start'} px-1`}>
                      <span className="text-[10px] text-muted-foreground">{formatMessageTime(msg.createdAt)}</span>
                      {isOwn && (
                        <span className="text-[10px] text-muted-foreground">
                          {msg.isRead ? '✓✓' : '✓'}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Emoji Picker */}
      <AnimatePresence>
        {showEmoji && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t bg-background overflow-hidden"
          >
            <div className="p-3 grid grid-cols-10 gap-1">
              {EMOJI_LIST.map(emoji => (
                <button
                  key={emoji}
                  className="text-2xl hover:bg-amber-50 rounded-lg p-1 transition-colors"
                  onClick={() => handleSendEmoji(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message Input */}
      <div className="border-t bg-background px-3 py-2">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground" onClick={() => setShowEmoji(!showEmoji)}>
            <Smile className="size-5" />
          </Button>
          <label className="cursor-pointer">
            <input type="file" accept="image/*" className="hidden" onChange={handleUploadImage} disabled={uploading} />
            <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground" disabled={uploading} asChild>
              <span>
                <ImageIcon className="size-5" />
              </span>
            </Button>
          </label>
          <Input
            ref={inputRef}
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Ketik pesan..."
            className="flex-1 rounded-full bg-muted border-0 focus-visible:ring-amber-500"
          />
          <Button
            size="icon"
            className="shrink-0 rounded-full bg-amber-600 hover:bg-amber-700"
            onClick={handleSend}
            disabled={sending || !newMessage.trim()}
          >
            <Send className="size-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  )
}
