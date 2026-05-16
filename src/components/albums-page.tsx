'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, ChevronLeft, X, Image as ImageIcon, Camera,
  ZoomIn, Trash2, Upload, Images
} from 'lucide-react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { format, parseISO } from 'date-fns'
import { id as localeId } from 'date-fns/locale'

interface AlbumPhoto {
  id: string
  url: string
  caption: string | null
  uploadedBy: string
  uploader: { id: string; name: string | null; image: string | null }
  createdAt: string
}

interface Album {
  id: string
  title: string
  description: string | null
  coverImage: string | null
  createdBy: string
  creator: { id: string; name: string | null; image: string | null }
  isPublic: boolean
  createdAt: string
  updatedAt: string
  photos?: AlbumPhoto[]
  _count?: { photos: number }
  photos_preview?: { url: string }[]
}

function AlbumCardSkeleton() {
  return (
    <Card className="overflow-hidden">
      <Skeleton className="aspect-square w-full" />
      <CardContent className="p-3">
        <Skeleton className="h-4 w-3/4 mb-1" />
        <Skeleton className="h-3 w-1/2" />
      </CardContent>
    </Card>
  )
}

function EmptyAlbums() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      <div className="rounded-full bg-amber-50 p-6 mb-4">
        <Images className="size-12 text-amber-400" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">Belum ada album</h3>
      <p className="text-muted-foreground text-sm max-w-xs">
        Buat album foto pertama untuk menyimpan kenangan keluarga!
      </p>
    </motion.div>
  )
}

export default function AlbumsPage() {
  const { selectedAlbumId, selectAlbum } = useAppStore()
  const [albums, setAlbums] = useState<Album[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateDialog, setShowCreateDialog] = useState(false)

  // Create form
  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formPublic, setFormPublic] = useState(true)
  const [creating, setCreating] = useState(false)

  const fetchAlbums = useCallback(async () => {
    try {
      const res = await fetch('/api/albums')
      if (res.ok) {
        const data = await res.json()
        setAlbums(data.albums || [])
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAlbums()
  }, [fetchAlbums])

  const handleCreateAlbum = async () => {
    if (!formTitle.trim()) return
    setCreating(true)
    try {
      const res = await fetch('/api/albums', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formTitle.trim(),
          description: formDesc.trim() || undefined,
          isPublic: formPublic,
        }),
      })
      if (res.ok) {
        setShowCreateDialog(false)
        setFormTitle('')
        setFormDesc('')
        setFormPublic(true)
        fetchAlbums()
      }
    } catch {
      // silently fail
    } finally {
      setCreating(false)
    }
  }

  // If an album is selected, show album detail
  if (selectedAlbumId) {
    return <AlbumDetail albumId={selectedAlbumId} onBack={() => selectAlbum('')} onRefresh={fetchAlbums} />
  }

  if (loading) {
    return (
      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <AlbumCardSkeleton key={i} />)}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 p-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Album Foto</h1>
          <p className="text-sm text-muted-foreground">Galeri kenangan keluarga</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-amber-600 hover:bg-amber-700">
              <Plus className="size-4 mr-1" />
              Buat Album
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Buat Album Baru</DialogTitle>
              <DialogDescription>Isi detail album foto keluarga</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Nama Album *</Label>
                <Input value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder="Contoh: Reuni 2024" />
              </div>
              <div className="space-y-2">
                <Label>Deskripsi</Label>
                <Textarea value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="Deskripsi album..." rows={3} />
              </div>
              <div className="flex items-center justify-between">
                <Label>Publik</Label>
                <Switch checked={formPublic} onCheckedChange={setFormPublic} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Batal</Button>
              <Button onClick={handleCreateAlbum} disabled={creating || !formTitle.trim()} className="bg-amber-600 hover:bg-amber-700">
                {creating ? 'Membuat...' : 'Buat Album'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Album Grid */}
      {albums.length === 0 ? (
        <EmptyAlbums />
      ) : (
        <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {albums.map((album, idx) => (
              <motion.div
                key={album.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card
                  className="overflow-hidden cursor-pointer hover:shadow-md transition-all border-amber-100"
                  onClick={() => selectAlbum(album.id)}
                >
                  <div className="aspect-square bg-amber-50 overflow-hidden relative">
                    {album.coverImage || (album.photos_preview && album.photos_preview.length > 0) ? (
                      <img
                        src={album.coverImage || album.photos_preview?.[0]?.url || ''}
                        alt={album.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Camera className="size-10 text-amber-300" />
                      </div>
                    )}
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/50 to-transparent p-2">
                      <span className="text-white text-xs flex items-center gap-1">
                        <ImageIcon className="size-3" />
                        {album._count?.photos || 0} foto
                      </span>
                    </div>
                  </div>
                  <CardContent className="p-3">
                    <h3 className="font-medium text-sm text-foreground line-clamp-1">{album.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {format(parseISO(album.createdAt), 'd MMM yyyy', { locale: localeId })}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

function AlbumDetail({ albumId, onBack, onRefresh }: { albumId: string; onBack: () => void; onRefresh: () => void }) {
  const [album, setAlbum] = useState<Album | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedPhoto, setSelectedPhoto] = useState<AlbumPhoto | null>(null)
  const [uploading, setUploading] = useState(false)

  const fetchAlbum = useCallback(async () => {
    try {
      const res = await fetch(`/api/albums?albumId=${albumId}`)
      if (res.ok) {
        const data = await res.json()
        setAlbum(data.album)
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [albumId])

  useEffect(() => {
    fetchAlbum()
  }, [fetchAlbum])

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    setUploading(true)
    try {
      for (const file of Array.from(files)) {
        const formData = new FormData()
        formData.append('file', file)
        const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData })
        if (uploadRes.ok) {
          const { url } = await uploadRes.json()
          await fetch('/api/albums', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ albumId, url }),
          })
        }
      }
      fetchAlbum()
      onRefresh()
    } catch {
      // silently fail
    } finally {
      setUploading(false)
    }
  }

  const handleDeletePhoto = async (photoId: string) => {
    try {
      const res = await fetch(`/api/albums?photoId=${photoId}`, { method: 'DELETE' })
      if (res.ok) {
        fetchAlbum()
        onRefresh()
      }
    } catch {
      // silently fail
    }
  }

  if (loading) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="aspect-square rounded-lg" />)}
        </div>
      </div>
    )
  }

  if (!album) {
    return (
      <div className="p-4 text-center">
        <p className="text-muted-foreground">Album tidak ditemukan</p>
        <Button variant="outline" size="sm" onClick={onBack} className="mt-4">Kembali</Button>
      </div>
    )
  }

  const photos = album.photos || []

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="p-4 space-y-4">
      {/* Back */}
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ChevronLeft className="size-4 mr-1" />
        Kembali
      </Button>

      {/* Album Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">{album.title}</h2>
          {album.description && <p className="text-sm text-muted-foreground mt-1">{album.description}</p>}
          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
            <span>{photos.length} foto</span>
            <span>·</span>
            <span>{format(parseISO(album.createdAt), 'd MMM yyyy', { locale: localeId })}</span>
            {album.creator && (
              <>
                <span>·</span>
                <div className="flex items-center gap-1">
                  <Avatar className="size-4">
                    <AvatarImage src={album.creator.image || undefined} />
                    <AvatarFallback className="text-[8px]">{(album.creator.name || '?')[0]}</AvatarFallback>
                  </Avatar>
                  <span>{album.creator.name}</span>
                </div>
              </>
            )}
          </div>
        </div>
        <label className="cursor-pointer">
          <input type="file" accept="image/*" multiple className="hidden" onChange={handleUploadPhotos} disabled={uploading} />
          <Button variant="outline" size="sm" disabled={uploading} asChild>
            <span>
              <Upload className="size-3.5 mr-1" />
              {uploading ? 'Mengunggah...' : 'Upload Foto'}
            </span>
          </Button>
        </label>
      </div>

      {/* Photo Grid */}
      {photos.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <div className="rounded-full bg-amber-50 p-6 mb-4">
            <Camera className="size-12 text-amber-400" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Album kosong</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Upload foto pertama untuk mengisi album ini!</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {photos.map((photo, idx) => (
            <motion.div
              key={photo.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.03 }}
              className="aspect-square rounded-lg overflow-hidden bg-amber-50 relative group"
            >
              <img
                src={photo.url}
                alt={photo.caption || 'Foto'}
                className="w-full h-full object-cover"
                onClick={() => setSelectedPhoto(photo)}
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <ZoomIn className="size-6 text-white" />
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Photo Lightbox */}
      {selectedPhoto && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 text-white hover:bg-white/20"
            onClick={() => setSelectedPhoto(null)}
          >
            <X className="size-6" />
          </Button>
          <div className="max-w-4xl max-h-[85vh] relative" onClick={e => e.stopPropagation()}>
            <img
              src={selectedPhoto.url}
              alt={selectedPhoto.caption || 'Foto'}
              className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
            {selectedPhoto.caption && (
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-4 rounded-b-lg">
                <p className="text-white text-sm">{selectedPhoto.caption}</p>
              </div>
            )}
            <div className="absolute top-4 left-4 flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20"
                onClick={() => handleDeletePhoto(selectedPhoto.id)}
              >
                <Trash2 className="size-5" />
              </Button>
            </div>
            <div className="absolute bottom-4 right-4">
              <div className="flex items-center gap-1.5 bg-black/50 rounded-full px-2 py-1">
                <Avatar className="size-4">
                  <AvatarImage src={selectedPhoto.uploader.image || undefined} />
                  <AvatarFallback className="text-[8px]">{(selectedPhoto.uploader.name || '?')[0]}</AvatarFallback>
                </Avatar>
                <span className="text-white text-xs">{selectedPhoto.uploader.name}</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
