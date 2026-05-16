'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatDistanceToNow } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import {
  Heart, ThumbsUp, Laugh, CircleAlert, Frown, Angry,
  MessageCircle, Send, ImagePlus, X, Search, Pin,
  Megaphone, MoreHorizontal, Trash2, ChevronDown,
  ChevronUp, Loader2, Camera
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogClose
} from '@/components/ui/dialog'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { useAppStore } from '@/lib/store'
import { cn } from '@/lib/utils'

// Types
interface AuthorInfo {
  id: string
  name: string | null
  image: string | null
  email: string
  role?: string
  familyMember?: { id: string; fullName: string; profileImage: string | null } | null
}

interface ReactionInfo {
  id: string
  type: string
  userId: string
  user: { id: string; name: string | null }
}

interface CommentInfo {
  id: string
  postId: string
  authorId: string
  content: string
  parentId: string | null
  createdAt: string
  author: AuthorInfo
  reactions: ReactionInfo[]
}

interface PostInfo {
  id: string
  authorId: string
  content: string
  images: string | null
  isPinned: boolean
  isAnnouncement: boolean
  createdAt: string
  author: AuthorInfo
  comments: CommentInfo[]
  reactions: ReactionInfo[]
}

const REACTION_EMOJIS: Record<string, { emoji: string; label: string; icon: React.ElementType; color: string }> = {
  like: { emoji: '👍', label: 'Suka', icon: ThumbsUp, color: 'text-blue-500' },
  love: { emoji: '❤️', label: 'Cinta', icon: Heart, color: 'text-red-500' },
  haha: { emoji: '😂', label: 'Haha', icon: Laugh, color: 'text-yellow-500' },
  wow: { emoji: '😮', label: 'Wow', icon: CircleAlert, color: 'text-orange-500' },
  sad: { emoji: '😢', label: 'Sedih', icon: Frown, color: 'text-purple-500' },
  angry: { emoji: '😠', label: 'Marah', icon: Angry, color: 'text-red-600' },
}

function getAuthorName(author: AuthorInfo): string {
  return author.familyMember?.fullName || author.name || author.email.split('@')[0]
}

function getAuthorImage(author: AuthorInfo): string | null {
  return author.familyMember?.profileImage || author.image
}

function formatTimeAgo(dateStr: string): string {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: idLocale })
  } catch {
    return ''
  }
}

function parseImages(images: string | null): string[] {
  if (!images) return []
  try {
    return JSON.parse(images)
  } catch {
    return []
  }
}

// Reaction Picker Component
function ReactionPicker({ onReact, show, onClose }: {
  onReact: (type: string) => void
  show: boolean
  onClose: () => void
}) {
  const pickerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!show) return
    const handleClick = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [show, onClose])

  if (!show) return null

  return (
    <motion.div
      ref={pickerRef}
      initial={{ opacity: 0, scale: 0.8, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.8, y: 10 }}
      className="absolute bottom-full left-0 mb-2 bg-card rounded-full shadow-lg border p-1.5 flex gap-0.5 z-50"
    >
      {Object.entries(REACTION_EMOJIS).map(([type, { emoji, label }]) => (
        <button
          key={type}
          onClick={() => { onReact(type); onClose() }}
          className="p-1.5 hover:bg-accent rounded-full transition-transform hover:scale-125"
          title={label}
        >
          <span className="text-xl">{emoji}</span>
        </button>
      ))}
    </motion.div>
  )
}

// Reaction Summary
function ReactionSummary({ reactions, userReaction, onReact }: {
  reactions: ReactionInfo[]
  userReaction: string | null
  onReact: (type: string) => void
}) {
  const [showPicker, setShowPicker] = useState(false)

  const grouped = reactions.reduce<Record<string, number>>((acc, r) => {
    acc[r.type] = (acc[r.type] || 0) + 1
    return acc
  }, {})

  const topReactions = Object.entries(grouped)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)

  if (reactions.length === 0) return null

  return (
    <div className="relative">
      <button
        onClick={() => onReact(userReaction || 'like')}
        onMouseEnter={() => setShowPicker(true)}
        onMouseLeave={() => setShowPicker(false)}
        className="flex items-center gap-1 px-2 py-1 rounded-full hover:bg-accent transition-colors text-sm"
      >
        {topReactions.map(([type]) => (
          <span key={type} className="text-sm">{REACTION_EMOJIS[type]?.emoji}</span>
        ))}
        <span className="text-muted-foreground">{reactions.length}</span>
      </button>
      <div onMouseEnter={() => setShowPicker(true)} onMouseLeave={() => setShowPicker(false)}>
        <ReactionPicker
          show={showPicker}
          onReact={onReact}
          onClose={() => setShowPicker(false)}
        />
      </div>
    </div>
  )
}

// Comment Item
function CommentItem({ comment, postId, currentUserId, onRefresh }: {
  comment: CommentInfo
  postId: string
  currentUserId: string
  onRefresh: () => void
}) {
  const [replying, setReplying] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showReactions, setShowReactions] = useState(false)
  const { selectUser } = useAppStore()

  const userReaction = comment.reactions.find(r => r.userId === currentUserId)?.type || null
  const commentReactions = comment.reactions || []

  const handleReply = async () => {
    if (!replyText.trim() || submitting) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, content: replyText, parentId: comment.id })
      })
      if (res.ok) {
        setReplyText('')
        setReplying(false)
        onRefresh()
      }
    } catch (err) {
      console.error('Reply error:', err)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReaction = async (type: string) => {
    try {
      await fetch('/api/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, commentId: comment.id })
      })
      onRefresh()
    } catch (err) {
      console.error('Reaction error:', err)
    }
  }

  return (
    <div className="flex gap-2.5 group">
      <Avatar
        className="h-7 w-7 cursor-pointer shrink-0 mt-0.5"
        onClick={() => selectUser(comment.authorId)}
      >
        <AvatarImage src={getAuthorImage(comment.author) || undefined} />
        <AvatarFallback className="text-[10px]">
          {getAuthorName(comment.author).charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="bg-muted/60 rounded-xl px-3 py-2">
          <button
            className="font-semibold text-sm hover:underline"
            onClick={() => selectUser(comment.authorId)}
          >
            {getAuthorName(comment.author)}
          </button>
          <p className="text-sm whitespace-pre-wrap break-words">{comment.content}</p>
        </div>
        <div className="flex items-center gap-3 mt-1 px-2">
          <span className="text-[11px] text-muted-foreground">{formatTimeAgo(comment.createdAt)}</span>
          <div className="relative">
            <button
              onClick={() => handleReaction(userReaction || 'like')}
              onMouseEnter={() => setShowReactions(true)}
              onMouseLeave={() => setShowReactions(false)}
              className={cn(
                "text-[11px] font-semibold transition-colors",
                userReaction ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {userReaction ? REACTION_EMOJIS[userReaction]?.emoji : ''} {userReaction ? REACTION_EMOJIS[userReaction]?.label : 'Suka'}
            </button>
            <div onMouseEnter={() => setShowReactions(true)} onMouseLeave={() => setShowReactions(false)}>
              <ReactionPicker show={showReactions} onReact={handleReaction} onClose={() => setShowReactions(false)} />
            </div>
          </div>
          <button
            onClick={() => setReplying(!replying)}
            className="text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            Balas
          </button>
          {commentReactions.length > 0 && (
            <div className="flex items-center gap-0.5 ml-auto">
              {Object.entries(
                commentReactions.reduce<Record<string, number>>((acc, r) => {
                  acc[r.type] = (acc[r.type] || 0) + 1
                  return acc
                }, {})
              ).slice(0, 2).map(([type, count]) => (
                <span key={type} className="text-[11px] flex items-center gap-0.5">
                  {REACTION_EMOJIS[type]?.emoji}{count > 1 && count}
                </span>
              ))}
            </div>
          )}
        </div>
        {replying && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="flex gap-2 mt-2 items-center"
          >
            <Input
              value={replyText}
              onChange={e => setReplyText(e.target.value)}
              placeholder="Tulis balasan..."
              className="text-sm h-8"
              onKeyDown={e => e.key === 'Enter' && handleReply()}
            />
            <Button size="sm" onClick={handleReply} disabled={submitting || !replyText.trim()} className="h-8 px-3">
              {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  )
}

// Photo Gallery
function PhotoGallery({ images }: { images: string[] }) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  if (images.length === 0) return null

  const gridClass = images.length === 1
    ? 'grid-cols-1 max-h-96'
    : images.length === 2
      ? 'grid-cols-2 max-h-72'
      : images.length <= 4
        ? 'grid-cols-2 max-h-96'
        : 'grid-cols-3 max-h-96'

  return (
    <>
      <div className={cn('grid gap-1 rounded-xl overflow-hidden', gridClass)}>
        {images.slice(0, 6).map((src, i) => (
          <button
            key={i}
            onClick={() => setLightboxIndex(i)}
            className={cn(
              'relative overflow-hidden bg-muted',
              images.length === 1 ? 'aspect-video' : 'aspect-square',
              'hover:opacity-90 transition-opacity cursor-pointer'
            )}
          >
            <img
              src={src}
              alt={`Foto ${i + 1}`}
              className="w-full h-full object-cover"
            />
            {i === 5 && images.length > 6 && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <span className="text-white text-xl font-bold">+{images.length - 6}</span>
              </div>
            )}
          </button>
        ))}
      </div>

      <Dialog open={lightboxIndex !== null} onOpenChange={() => setLightboxIndex(null)}>
        <DialogContent className="max-w-4xl p-0 bg-black/95 border-none" showCloseButton={false}>
          <DialogClose className="absolute top-4 right-4 z-10 text-white/70 hover:text-white">
            <X className="h-6 w-6" />
          </DialogClose>
          {lightboxIndex !== null && (
            <div className="relative flex items-center justify-center min-h-[60vh]">
              <img
                src={images[lightboxIndex]}
                alt={`Foto ${lightboxIndex + 1}`}
                className="max-w-full max-h-[80vh] object-contain"
              />
              {lightboxIndex > 0 && (
                <button
                  onClick={() => setLightboxIndex(lightboxIndex - 1)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/50 text-white rounded-full p-2 hover:bg-black/70"
                >
                  ‹
                </button>
              )}
              {lightboxIndex < images.length - 1 && (
                <button
                  onClick={() => setLightboxIndex(lightboxIndex + 1)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/50 text-white rounded-full p-2 hover:bg-black/70"
                >
                  ›
                </button>
              )}
              <div className="absolute bottom-4 text-white/70 text-sm">
                {lightboxIndex + 1} / {images.length}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

// Post Card
function PostCard({ post, currentUserId, userRole, onRefresh }: {
  post: PostInfo
  currentUserId: string
  userRole: string
  onRefresh: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showReactionPicker, setShowReactionPicker] = useState(false)
  const { selectUser } = useAppStore()

  const images = parseImages(post.images)
  const userReaction = post.reactions.find(r => r.userId === currentUserId)?.type || null

  // Build nested comments
  const topLevelComments = post.comments.filter(c => !c.parentId)
  const getReplies = (parentId: string) => post.comments.filter(c => c.parentId === parentId)
  const visibleComments = expanded
    ? post.comments
    : topLevelComments.slice(0, 2)

  const handleComment = async () => {
    if (!commentText.trim() || submitting) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId: post.id, content: commentText })
      })
      if (res.ok) {
        setCommentText('')
        onRefresh()
      }
    } catch (err) {
      console.error('Comment error:', err)
    } finally {
      setSubmitting(false)
    }
  }

  const handleReaction = async (type: string) => {
    try {
      await fetch('/api/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, postId: post.id })
      })
      onRefresh()
    } catch (err) {
      console.error('Reaction error:', err)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Hapus post ini?')) return
    try {
      await fetch(`/api/posts?id=${post.id}`, { method: 'DELETE' })
      onRefresh()
    } catch (err) {
      console.error('Delete error:', err)
    }
  }

  const handlePin = async () => {
    try {
      await fetch('/api/posts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: post.id, isPinned: !post.isPinned })
      })
      onRefresh()
    } catch (err) {
      console.error('Pin error:', err)
    }
  }

  const canModify = post.authorId === currentUserId || userRole === 'admin'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className={cn(
        "overflow-hidden",
        post.isAnnouncement && "border-warm-300 bg-warm-50/30 dark:border-warm-700 dark:bg-warm-900/10",
        post.isPinned && "border-primary/30"
      )}>
        <CardContent className="p-4 gap-3">
          {/* Header */}
          <div className="flex items-start gap-3">
            <Avatar
              className="h-10 w-10 cursor-pointer"
              onClick={() => selectUser(post.authorId)}
            >
              <AvatarImage src={getAuthorImage(post.author) || undefined} />
              <AvatarFallback>
                {getAuthorName(post.author).charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  className="font-semibold text-sm hover:underline"
                  onClick={() => selectUser(post.authorId)}
                >
                  {getAuthorName(post.author)}
                </button>
                {post.author.role === 'admin' && (
                  <Badge variant="default" className="text-[10px] px-1.5 py-0 h-4">Admin</Badge>
                )}
                {post.isAnnouncement && (
                  <Badge className="text-[10px] px-1.5 py-0 h-4 bg-warm-500 text-white border-warm-500">
                    <Megaphone className="h-2.5 w-2.5 mr-0.5" />
                    Pengumuman
                  </Badge>
                )}
                {post.isPinned && (
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                    <Pin className="h-2.5 w-2.5 mr-0.5" />
                    Disematkan
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{formatTimeAgo(post.createdAt)}</p>
            </div>
            {canModify && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {userRole === 'admin' && (
                    <DropdownMenuItem onClick={handlePin}>
                      <Pin className="h-4 w-4 mr-2" />
                      {post.isPinned ? 'Lepas Semat' : 'Sematkan'}
                    </DropdownMenuItem>
                  )}
                  {userRole === 'admin' && !post.isAnnouncement && (
                    <DropdownMenuItem onClick={async () => {
                      await fetch('/api/posts', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: post.id, isAnnouncement: true })
                      })
                      onRefresh()
                    }}>
                      <Megaphone className="h-4 w-4 mr-2" />
                      Jadikan Pengumuman
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={handleDelete} className="text-destructive">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Hapus
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          {/* Content */}
          <div className="mt-2">
            <p className="text-sm whitespace-pre-wrap break-words">{post.content}</p>
          </div>

          {/* Photos */}
          {images.length > 0 && (
            <div className="mt-3">
              <PhotoGallery images={images} />
            </div>
          )}

          {/* Reactions Summary */}
          <div className="flex items-center justify-between mt-3 pt-2 border-t">
            <ReactionSummary
              reactions={post.reactions}
              userReaction={userReaction}
              onReact={handleReaction}
            />
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {post.comments.length} komentar
            </button>
          </div>

          {/* Action Bar */}
          <div className="flex items-center gap-1 mt-2 pt-2 border-t">
            <div className="relative flex-1">
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "w-full text-sm gap-2",
                  userReaction && REACTION_EMOJIS[userReaction]?.color
                )}
                onClick={() => handleReaction(userReaction || 'like')}
                onMouseEnter={() => setShowReactionPicker(true)}
                onMouseLeave={() => setShowReactionPicker(false)}
              >
                {userReaction ? (
                  <>
                    <span>{REACTION_EMOJIS[userReaction]?.emoji}</span>
                    {REACTION_EMOJIS[userReaction]?.label}
                  </>
                ) : (
                  <>
                    <ThumbsUp className="h-4 w-4" />
                    Suka
                  </>
                )}
              </Button>
              <div onMouseEnter={() => setShowReactionPicker(true)} onMouseLeave={() => setShowReactionPicker(false)}>
                <ReactionPicker
                  show={showReactionPicker}
                  onReact={handleReaction}
                  onClose={() => setShowReactionPicker(false)}
                />
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 text-sm gap-2"
              onClick={() => setExpanded(!expanded)}
            >
              <MessageCircle className="h-4 w-4" />
              Komentar
            </Button>
          </div>

          {/* Comments Section */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 space-y-3 overflow-hidden"
              >
                {/* Existing comments */}
                {visibleComments.map(comment => (
                  <div key={comment.id}>
                    <CommentItem
                      comment={comment}
                      postId={post.id}
                      currentUserId={currentUserId}
                      onRefresh={onRefresh}
                    />
                    {/* Replies */}
                    {getReplies(comment.id).map(reply => (
                      <div key={reply.id} className="ml-8 mt-2">
                        <CommentItem
                          comment={reply}
                          postId={post.id}
                          currentUserId={currentUserId}
                          onRefresh={onRefresh}
                        />
                      </div>
                    ))}
                  </div>
                ))}

                {topLevelComments.length > 2 && !expanded && (
                  <button
                    onClick={() => setExpanded(true)}
                    className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"
                  >
                    <ChevronDown className="h-3 w-3" />
                    Lihat semua {post.comments.length} komentar
                  </button>
                )}

                {/* Comment Input */}
                <div className="flex gap-2 items-center pt-1">
                  <Avatar className="h-7 w-7 shrink-0">
                    <AvatarFallback className="text-[10px]">U</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 flex gap-2 items-center">
                    <Input
                      value={commentText}
                      onChange={e => setCommentText(e.target.value)}
                      placeholder="Tulis komentar..."
                      className="text-sm h-8"
                      onKeyDown={e => e.key === 'Enter' && handleComment()}
                    />
                    <Button
                      size="icon"
                      onClick={handleComment}
                      disabled={submitting || !commentText.trim()}
                      className="h-8 w-8 shrink-0"
                    >
                      {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {!expanded && post.comments.length > 0 && (
            <div className="mt-2">
              {topLevelComments.slice(0, 1).map(comment => (
                <div key={comment.id} className="flex gap-2 items-center">
                  <Avatar className="h-6 w-6 shrink-0">
                    <AvatarImage src={getAuthorImage(comment.author) || undefined} />
                    <AvatarFallback className="text-[9px]">
                      {getAuthorName(comment.author).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <p className="text-xs text-muted-foreground truncate">
                    <span className="font-semibold text-foreground">{getAuthorName(comment.author)}</span>{' '}
                    {comment.content}
                  </p>
                </div>
              ))}
              {post.comments.length > 1 && (
                <button
                  onClick={() => setExpanded(true)}
                  className="text-xs text-muted-foreground hover:text-foreground mt-1 ml-8 flex items-center gap-1"
                >
                  Lihat {post.comments.length} komentar lainnya
                  <ChevronDown className="h-3 w-3" />
                </button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}

// Create Post Form
function CreatePostForm({ onPostCreated }: { onPostCreated: () => void }) {
  const { data: session } = useSession()
  const [content, setContent] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [isAnnouncement, setIsAnnouncement] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleUpload = async (files: FileList) => {
    setUploading(true)
    const uploaded: string[] = []
    for (let i = 0; i < Math.min(files.length, 4); i++) {
      try {
        const formData = new FormData()
        formData.append('file', files[i])
        const res = await fetch('/api/upload', { method: 'POST', body: formData })
        if (res.ok) {
          const data = await res.json()
          uploaded.push(data.url)
        }
      } catch (err) {
        console.error('Upload error:', err)
      }
    }
    setImages(prev => [...prev, ...uploaded])
    setUploading(false)
  }

  const handleSubmit = async () => {
    if (!content.trim() || submitting) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          images: images.length > 0 ? images : undefined,
          isAnnouncement: session?.user?.role === 'admin' ? isAnnouncement : false,
        })
      })
      if (res.ok) {
        setContent('')
        setImages([])
        setIsAnnouncement(false)
        onPostCreated()
      }
    } catch (err) {
      console.error('Post error:', err)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card>
      <CardContent className="p-4 gap-3">
        <div className="flex gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src={session?.user?.image || undefined} />
            <AvatarFallback>
              {(session?.user?.name || 'U').charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <Textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Apa yang ingin Anda bagikan kepada keluarga?"
              className="resize-none min-h-[60px] text-sm"
              rows={2}
            />
          </div>
        </div>

        {/* Preview uploaded images */}
        {images.length > 0 && (
          <div className="flex gap-2 mt-2 flex-wrap">
            {images.map((src, i) => (
              <div key={i} className="relative group">
                <img
                  src={src}
                  alt={`Upload ${i + 1}`}
                  className="h-16 w-16 object-cover rounded-lg border"
                />
                <button
                  onClick={() => setImages(prev => prev.filter((_, idx) => idx !== i))}
                  className="absolute -top-1.5 -right-1.5 bg-destructive text-destructive-foreground rounded-full h-5 w-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between mt-2 pt-2 border-t">
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-sm gap-2"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              Foto
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={e => e.target.files && handleUpload(e.target.files)}
            />
          </div>
          <div className="flex items-center gap-2">
            {session?.user?.role === 'admin' && (
              <Button
                variant={isAnnouncement ? 'default' : 'outline'}
                size="sm"
                className="text-xs gap-1"
                onClick={() => setIsAnnouncement(!isAnnouncement)}
              >
                <Megaphone className="h-3 w-3" />
                Pengumuman
              </Button>
            )}
            <Button
              size="sm"
              onClick={handleSubmit}
              disabled={submitting || !content.trim()}
              className="gap-2"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Posting
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Loading Skeleton
function PostSkeleton() {
  return (
    <Card>
      <CardContent className="p-4 gap-3">
        <div className="flex gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
        <div className="space-y-2 mt-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
        <div className="flex gap-4 mt-3">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-8 w-24" />
        </div>
      </CardContent>
    </Card>
  )
}

// Empty State
function EmptyState() {
  return (
    <Card>
      <CardContent className="p-8 text-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
            <Camera className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="font-semibold text-lg">Belum Ada Post</h3>
          <p className="text-muted-foreground text-sm max-w-sm">
            Jadilah yang pertama berbagi cerita, foto, atau pengumuman untuk keluarga!
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

// Main Forum Component
export default function Forum() {
  const { data: session } = useSession()
  const [posts, setPosts] = useState<PostInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const observerRef = useRef<HTMLDivElement>(null)

  const fetchPosts = useCallback(async (pageNum: number, append = false) => {
    try {
      if (append) setLoadingMore(true)
      else setLoading(true)

      const params = new URLSearchParams({ page: String(pageNum), limit: '10' })
      const res = await fetch(`/api/posts?${params}`)
      if (res.ok) {
        const data = await res.json()
        const newPosts = data.posts as PostInfo[]
        if (append) {
          setPosts(prev => [...prev, ...newPosts])
        } else {
          setPosts(newPosts)
        }
        setHasMore(pageNum < data.pagination.totalPages)
      }
    } catch (err) {
      console.error('Fetch posts error:', err)
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  useEffect(() => {
    fetchPosts(1)
  }, [fetchPosts])

  // Infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          const nextPage = page + 1
          setPage(nextPage)
          fetchPosts(nextPage, true)
        }
      },
      { threshold: 0.5 }
    )
    if (observerRef.current) observer.observe(observerRef.current)
    return () => observer.disconnect()
  }, [hasMore, loadingMore, page, fetchPosts])

  const filteredPosts = searchQuery
    ? posts.filter(p =>
        p.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        getAuthorName(p.author).toLowerCase().includes(searchQuery.toLowerCase())
      )
    : posts

  const currentUserId = session?.user?.id || ''
  const userRole = session?.user?.role || 'member'

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Forum Keluarga</h1>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Cari post..."
          className="pl-9"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Create Post */}
      <CreatePostForm onPostCreated={() => fetchPosts(1)} />

      {/* Posts */}
      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map(i => <PostSkeleton key={i} />)}
        </div>
      ) : filteredPosts.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredPosts.map(post => (
              <PostCard
                key={post.id}
                post={post}
                currentUserId={currentUserId}
                userRole={userRole}
                onRefresh={() => fetchPosts(1)}
              />
            ))}
          </AnimatePresence>

          {/* Load more trigger */}
          {hasMore && (
            <div ref={observerRef} className="flex justify-center py-4">
              {loadingMore && <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}
            </div>
          )}

          {!hasMore && filteredPosts.length > 0 && (
            <p className="text-center text-sm text-muted-foreground py-4">
              Semua post sudah ditampilkan
            </p>
          )}
        </div>
      )}
    </div>
  )
}
