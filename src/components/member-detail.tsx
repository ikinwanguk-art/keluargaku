'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { motion } from 'framer-motion'
import {
  User, Phone, Mail, MapPin, Briefcase, GraduationCap,
  Heart, Edit2, Camera, QrCode, Calendar, Droplet,
  Users, ArrowLeft, Loader2, Globe, Instagram, Twitter,
  Github, Linkedin, Info, Save, X, ChevronRight
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useAppStore } from '@/lib/store'
import { cn } from '@/lib/utils'

// Types
interface FamilyMemberDetail {
  id: string
  userId: string | null
  fullName: string
  nickname: string | null
  gender: string
  birthPlace: string | null
  birthDate: string | null
  isDeceased: boolean
  deathDate: string | null
  bloodType: string | null
  phone: string | null
  email: string | null
  address: string | null
  occupation: string | null
  education: string | null
  bio: string | null
  hobbies: string | null
  profileImage: string | null
  branch: string | null
  generation: number
  locationLat: number | null
  locationLng: number | null
  socialMedia: string | null
  qrCode: string | null
  adoptionType: string | null
  father: { id: string; fullName: string } | null
  mother: { id: string; fullName: string } | null
  marriagesAsHusband: Array<{
    id: string; status: string; marriedDate: string | null; divorcedDate: string | null
    wife: { id: string; fullName: string; profileImage: string | null }
  }>
  marriagesAsWife: Array<{
    id: string; status: string; marriedDate: string | null; divorcedDate: string | null
    husband: { id: string; fullName: string; profileImage: string | null }
  }>
  galleryPhotos: Array<{ id: string; url: string; caption: string | null }>
  user: { id: string; email: string; name: string | null; image: string | null } | null
}

interface MarriageWithChildren {
  id: string
  status: string
  marriedDate: string | null
  husband: { id: string; fullName: string; nickname: string | null; profileImage: string | null; gender: string }
  wife: { id: string; fullName: string; nickname: string | null; profileImage: string | null; gender: string }
  children: Array<{
    id: string
    relation: string
    child: { id: string; fullName: string; nickname: string | null; gender: string; profileImage: string | null }
  }>
}

function formatBirthDate(dateStr: string | null): string {
  if (!dateStr) return '-'
  try {
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: 'numeric', month: 'long', year: 'numeric'
    })
  } catch {
    return dateStr
  }
}

function parseSocialMedia(json: string | null): Record<string, string> {
  if (!json) return {}
  try {
    return JSON.parse(json)
  } catch {
    return {}
  }
}

// Family Connection Card
function FamilyCard({ name, image, relation, onClick, extra }: {
  name: string
  image: string | null
  relation: string
  onClick?: () => void
  extra?: string
}) {
  return (
    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
      <Card
        className="cursor-pointer hover:shadow-md transition-shadow"
        onClick={onClick}
      >
        <CardContent className="p-3 flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src={image || undefined} />
            <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate">{name}</p>
            <p className="text-xs text-muted-foreground">{relation}</p>
            {extra && <p className="text-xs text-muted-foreground">{extra}</p>}
          </div>
          {onClick && <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />}
        </CardContent>
      </Card>
    </motion.div>
  )
}

// Info Row
function InfoRow({ icon: Icon, label, value }: {
  icon: React.ElementType
  label: string
  value: string | null | undefined
}) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm">{value}</p>
      </div>
    </div>
  )
}

// Photo Grid
function PhotoGrid({ photos }: { photos: Array<{ id: string; url: string; caption: string | null }> }) {
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null)

  if (photos.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        Belum ada foto
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {photos.map(photo => (
          <button
            key={photo.id}
            onClick={() => setSelectedPhoto(photo.url)}
            className="aspect-square rounded-lg overflow-hidden hover:opacity-90 transition-opacity"
          >
            <img src={photo.url} alt={photo.caption || 'Foto'} className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
      <Dialog open={!!selectedPhoto} onOpenChange={() => setSelectedPhoto(null)}>
        <DialogContent className="max-w-3xl p-0 bg-black/95 border-none" showCloseButton>
          {selectedPhoto && (
            <img src={selectedPhoto} alt="Foto" className="w-full max-h-[80vh] object-contain" />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

// QR Code Display
function QRCodeDisplay({ memberId, name }: { memberId: string; name: string }) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!memberId) return
    import('qrcode').then(QRCode => {
      QRCode.toDataURL(memberId, {
        width: 200,
        margin: 2,
        color: { dark: '#1a1a1a', light: '#ffffff' }
      }).then(url => setQrDataUrl(url))
    }).catch(() => {})
  }, [memberId])

  return (
    <div className="flex flex-col items-center gap-3 py-4">
      {qrDataUrl ? (
        <img src={qrDataUrl} alt={`QR Code ${name}`} className="w-48 h-48 rounded-lg border p-2" />
      ) : (
        <div className="w-48 h-48 rounded-lg border p-2 flex items-center justify-center bg-muted">
          <QrCode className="h-20 w-20 text-muted-foreground" />
        </div>
      )}
      <p className="text-sm text-muted-foreground">Scan untuk melihat profil {name}</p>
    </div>
  )
}

// Edit Member Dialog
function EditMemberDialog({ member, onUpdate }: {
  member: FamilyMemberDetail
  onUpdate: () => void
}) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    fullName: member.fullName,
    nickname: member.nickname || '',
    phone: member.phone || '',
    email: member.email || '',
    address: member.address || '',
    occupation: member.occupation || '',
    education: member.education || '',
    bio: member.bio || '',
    hobbies: member.hobbies || '',
    bloodType: member.bloodType || '',
    birthPlace: member.birthPlace || '',
    birthDate: member.birthDate ? new Date(member.birthDate).toISOString().split('T')[0] : '',
    branch: member.branch || '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm({
      fullName: member.fullName,
      nickname: member.nickname || '',
      phone: member.phone || '',
      email: member.email || '',
      address: member.address || '',
      occupation: member.occupation || '',
      education: member.education || '',
      bio: member.bio || '',
      hobbies: member.hobbies || '',
      bloodType: member.bloodType || '',
      birthPlace: member.birthPlace || '',
      birthDate: member.birthDate ? new Date(member.birthDate).toISOString().split('T')[0] : '',
      branch: member.branch || '',
    })
  }, [member])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/members', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: member.id, ...form })
      })
      if (res.ok) {
        onUpdate()
        setOpen(false)
      }
    } catch (err) {
      console.error('Update error:', err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button variant="outline" size="sm" className="gap-2" onClick={() => setOpen(true)}>
        <Edit2 className="h-3.5 w-3.5" />
        Edit
      </Button>
      <DialogContent className="max-h-[90vh] overflow-y-auto max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Data Anggota</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-4">
          <div>
            <label className="text-sm font-medium">Nama Lengkap *</label>
            <Input value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} className="mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">Nama Panggilan</label>
              <Input value={form.nickname} onChange={e => setForm(f => ({ ...f, nickname: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">Golongan Darah</label>
              <Input value={form.bloodType} onChange={e => setForm(f => ({ ...f, bloodType: e.target.value }))} className="mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">Tempat Lahir</label>
              <Input value={form.birthPlace} onChange={e => setForm(f => ({ ...f, birthPlace: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">Tanggal Lahir</label>
              <Input type="date" value={form.birthDate} onChange={e => setForm(f => ({ ...f, birthDate: e.target.value }))} className="mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">Telepon</label>
              <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">Email</label>
              <Input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="mt-1" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Alamat</label>
            <Textarea value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} className="mt-1" rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">Pekerjaan</label>
              <Input value={form.occupation} onChange={e => setForm(f => ({ ...f, occupation: e.target.value }))} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium">Pendidikan</label>
              <Input value={form.education} onChange={e => setForm(f => ({ ...f, education: e.target.value }))} className="mt-1" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Cabang/Marga</label>
            <Input value={form.branch} onChange={e => setForm(f => ({ ...f, branch: e.target.value }))} className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium">Bio</label>
            <Textarea value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} className="mt-1" rows={3} />
          </div>
          <div>
            <label className="text-sm font-medium">Hobi (pisahkan dengan koma)</label>
            <Input value={form.hobbies} onChange={e => setForm(f => ({ ...f, hobbies: e.target.value }))} className="mt-1" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              <X className="h-4 w-4 mr-2" />
              Batal
            </Button>
            <Button onClick={handleSave} disabled={saving || !form.fullName.trim()}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Simpan
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Loading Skeleton
function MemberDetailSkeleton() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <Skeleton className="h-8 w-24" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <div className="flex gap-4 items-end -mt-12">
        <Skeleton className="h-24 w-24 rounded-full border-4 border-background" />
        <div className="flex-1 space-y-2 pb-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="space-y-4">
        {[0, 1, 2].map(i => (
          <Card key={i}><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
        ))}
      </div>
    </div>
  )
}

// Main Member Detail Component
export default function MemberDetail() {
  const { data: session } = useSession()
  const { selectedMemberId, selectMember, navigate } = useAppStore()
  const [member, setMember] = useState<FamilyMemberDetail | null>(null)
  const [marriages, setMarriages] = useState<MarriageWithChildren[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('info')

  const fetchMember = useCallback(async () => {
    if (!selectedMemberId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/members?id=${selectedMemberId}`)
      if (res.ok) {
        const data = await res.json()
        if (data.member) {
          setMember(data.member)
        } else if (data.members) {
          const found = data.members.find((m: FamilyMemberDetail) => m.id === selectedMemberId)
          setMember(found || null)
        }
      }
    } catch (err) {
      console.error('Member fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [selectedMemberId])

  const fetchMarriages = useCallback(async () => {
    try {
      const res = await fetch('/api/marriages')
      if (res.ok) {
        const data = await res.json()
        setMarriages(data.marriages)
      }
    } catch (err) {
      console.error('Marriages fetch error:', err)
    }
  }, [])

  useEffect(() => {
    fetchMember()
    fetchMarriages()
  }, [fetchMember, fetchMarriages])

  const socialMedia = parseSocialMedia(member?.socialMedia || null)
  const isAdmin = session?.user?.role === 'admin'

  // Find children from marriages
  const childrenFromMarriages = member
    ? marriages
        .filter(m => m.husband.id === member.id || m.wife.id === member.id)
        .flatMap(m => m.children.map(c => ({
          id: c.child.id,
          fullName: c.child.fullName,
          nickname: c.child.nickname,
          gender: c.child.gender,
          profileImage: c.child.profileImage,
          relation: c.relation,
          marriageStatus: m.status,
        })))
    : []

  // Find spouses
  const spouses = member
    ? [
        ...member.marriagesAsHusband.map(m => ({
          id: m.wife.id,
          fullName: m.wife.fullName,
          profileImage: m.wife.profileImage,
          status: m.status,
          marriedDate: m.marriedDate,
          divorcedDate: m.divorcedDate,
        })),
        ...member.marriagesAsWife.map(m => ({
          id: m.husband.id,
          fullName: m.husband.fullName,
          profileImage: m.husband.profileImage,
          status: m.status,
          marriedDate: m.marriedDate,
          divorcedDate: m.divorcedDate,
        }))
      ]
    : []

  // Find siblings (shared parent IDs)
  const siblingIds = new Set<string>()
  if (member) {
    marriages.forEach(m => {
      const isParentMarriage = m.husband.id === member.father?.id || m.wife.id === member.mother?.id
      if (isParentMarriage) {
        m.children.forEach(c => {
          if (c.child.id !== member.id) siblingIds.add(c.child.id)
        })
      }
    })
  }
  const siblings = marriages
    .filter(m => m.husband.id === member?.father?.id || m.wife.id === member?.mother?.id)
    .flatMap(m => m.children.filter(c => c.child.id !== member?.id).map(c => ({
      id: c.child.id,
      fullName: c.child.fullName,
      nickname: c.child.nickname,
      gender: c.child.gender,
      profileImage: c.child.profileImage,
      relation: c.relation,
    })))

  if (loading) return <MemberDetailSkeleton />

  if (!member) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-6 text-center">
        <Card>
          <CardContent className="p-8">
            <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold text-lg">Anggota Tidak Ditemukan</h3>
            <p className="text-muted-foreground text-sm mt-2">Data anggota keluarga tidak dapat ditemukan</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate('family-tree')}>
              Kembali ke Pohon Keluarga
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const displayImage = member.profileImage

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      {/* Back Button */}
      <Button variant="ghost" size="sm" onClick={() => navigate('family-tree')} className="gap-2">
        <ArrowLeft className="h-4 w-4" />
        Kembali
      </Button>

      {/* Profile Header */}
      <Card className="overflow-hidden">
        {/* Cover Image */}
        <div className={cn(
          "h-32 sm:h-40 relative",
          member.gender === 'male'
            ? "bg-gradient-to-br from-warm-300 via-warm-400 to-warm-600"
            : "bg-gradient-to-br from-pink-300 via-rose-400 to-pink-600"
        )}>
          <div className="absolute inset-0 bg-black/10" />
          {member.isDeceased && (
            <div className="absolute top-3 right-3">
              <Badge className="bg-black/50 text-white border-0">Alm.</Badge>
            </div>
          )}
        </div>

        {/* Profile Info */}
        <CardContent className="p-4 pt-0 relative">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end -mt-12 sm:-mt-14">
            <Avatar className="h-24 w-24 sm:h-28 sm:w-28 border-4 border-background shadow-lg">
              <AvatarImage src={displayImage || undefined} />
              <AvatarFallback className="text-2xl">
                {member.fullName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 pb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold">{member.fullName}</h2>
                {member.nickname && (
                  <span className="text-sm text-muted-foreground">&ldquo;{member.nickname}&rdquo;</span>
                )}
              </div>
              <div className="flex items-center gap-3 mt-1 flex-wrap text-xs text-muted-foreground">
                <Badge variant={member.gender === 'male' ? 'default' : 'secondary'} className="text-xs">
                  {member.gender === 'male' ? 'Laki-laki' : 'Perempuan'}
                </Badge>
                {member.branch && <span>Cabang: {member.branch}</span>}
                <span>Generasi ke-{member.generation}</span>
                {member.adoptionType && member.adoptionType !== 'biological' && (
                  <Badge variant="outline" className="text-xs">
                    {member.adoptionType === 'adopted' ? 'Angkat' : 'Tiri'}
                  </Badge>
                )}
              </div>
              {member.user && (
                <p className="text-xs text-muted-foreground mt-1">Akun: {member.user.email}</p>
              )}
            </div>
            {isAdmin && (
              <EditMemberDialog member={member} onUpdate={fetchMember} />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full">
          <TabsTrigger value="info" className="flex-1 gap-1.5">
            <Info className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Info</span>
          </TabsTrigger>
          <TabsTrigger value="family" className="flex-1 gap-1.5">
            <Users className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Keluarga</span>
          </TabsTrigger>
          <TabsTrigger value="gallery" className="flex-1 gap-1.5">
            <Camera className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Galeri</span>
          </TabsTrigger>
          <TabsTrigger value="qrcode" className="flex-1 gap-1.5">
            <QrCode className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">QR</span>
          </TabsTrigger>
        </TabsList>

        {/* Info Tab */}
        <TabsContent value="info" className="space-y-4 mt-4">
          {/* Info Pribadi */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Info Pribadi
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <InfoRow icon={User} label="Jenis Kelamin" value={member.gender === 'male' ? 'Laki-laki' : 'Perempuan'} />
              <InfoRow icon={MapPin} label="Tempat Lahir" value={member.birthPlace} />
              <InfoRow icon={Calendar} label="Tanggal Lahir" value={formatBirthDate(member.birthDate)} />
              <InfoRow icon={Droplet} label="Golongan Darah" value={member.bloodType} />
              {member.isDeceased && (
                <InfoRow icon={Heart} label="Tanggal Wafat" value={formatBirthDate(member.deathDate)} />
              )}
              {member.adoptionType && (
                <InfoRow icon={Users} label="Status Adopsi" value={
                  member.adoptionType === 'biological' ? 'Kandung' :
                  member.adoptionType === 'adopted' ? 'Angkat' :
                  member.adoptionType === 'step' ? 'Tiri' : member.adoptionType
                } />
              )}
            </CardContent>
          </Card>

          {/* Kontak */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary" />
                Kontak
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <InfoRow icon={Mail} label="Email" value={member.email} />
              <InfoRow icon={Phone} label="Telepon" value={member.phone} />
              <InfoRow icon={MapPin} label="Alamat" value={member.address} />
              {Object.entries(socialMedia).map(([key, value]) => {
                const icons: Record<string, React.ElementType> = {
                  instagram: Instagram,
                  twitter: Twitter,
                  github: Github,
                  linkedin: Linkedin,
                  website: Globe,
                }
                const Icon = icons[key.toLowerCase()] || Globe
                return <InfoRow key={key} icon={Icon} label={key.charAt(0).toUpperCase() + key.slice(1)} value={value} />
              })}
            </CardContent>
          </Card>

          {/* Pekerjaan & Pendidikan */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-primary" />
                Pekerjaan & Pendidikan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <InfoRow icon={Briefcase} label="Pekerjaan" value={member.occupation} />
              <InfoRow icon={GraduationCap} label="Pendidikan" value={member.education} />
            </CardContent>
          </Card>

          {/* Tentang */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Info className="h-4 w-4 text-primary" />
                Tentang
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <InfoRow icon={Info} label="Bio" value={member.bio} />
              {member.hobbies && (
                <div className="flex items-start gap-3 py-2">
                  <Heart className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Hobi</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {member.hobbies.split(',').map((hobby, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {hobby.trim()}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Family Tab */}
        <TabsContent value="family" className="space-y-4 mt-4">
          {/* Spouses */}
          {spouses.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Heart className="h-4 w-4 text-red-500" />
                  Pasangan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {spouses.map(spouse => (
                  <FamilyCard
                    key={spouse.id}
                    name={spouse.fullName}
                    image={spouse.profileImage}
                    relation={
                      spouse.status === 'married' ? 'Menikah' :
                      spouse.status === 'divorced' ? 'Bercerai' :
                      spouse.status === 'widowed' ? 'Ditinggal' :
                      spouse.status === 'separated' ? 'Berpisah' : spouse.status
                    }
                    extra={spouse.marriedDate ? `Sejak ${formatBirthDate(spouse.marriedDate)}` : undefined}
                    onClick={() => selectMember(spouse.id)}
                  />
                ))}
              </CardContent>
            </Card>
          )}

          {/* Children */}
          {childrenFromMarriages.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  Anak ({childrenFromMarriages.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-96 overflow-y-auto">
                {childrenFromMarriages.map(child => (
                  <FamilyCard
                    key={child.id}
                    name={child.fullName}
                    image={child.profileImage}
                    relation={
                      child.relation === 'biological' ? 'Kandung' :
                      child.relation === 'adopted' ? 'Angkat' :
                      child.relation === 'step' ? 'Tiri' : child.relation
                    }
                    extra={child.gender === 'male' ? 'Laki-laki' : 'Perempuan'}
                    onClick={() => selectMember(child.id)}
                  />
                ))}
              </CardContent>
            </Card>
          )}

          {/* Parents */}
          {(member.father || member.mother) && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  Orang Tua
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {member.father && (
                  <FamilyCard
                    name={member.father.fullName}
                    image={null}
                    relation="Ayah"
                    onClick={() => selectMember(member.father!.id)}
                  />
                )}
                {member.mother && (
                  <FamilyCard
                    name={member.mother.fullName}
                    image={null}
                    relation="Ibu"
                    onClick={() => selectMember(member.mother!.id)}
                  />
                )}
              </CardContent>
            </Card>
          )}

          {/* Siblings */}
          {siblings.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  Saudara ({siblings.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-96 overflow-y-auto">
                {siblings.map(sibling => (
                  <FamilyCard
                    key={sibling.id}
                    name={sibling.fullName}
                    image={sibling.profileImage}
                    relation={
                      sibling.relation === 'biological' ? 'Kandung' :
                      sibling.relation === 'adopted' ? 'Angkat' :
                      sibling.relation === 'step' ? 'Tiri' : sibling.relation
                    }
                    extra={sibling.gender === 'male' ? 'Laki-laki' : 'Perempuan'}
                    onClick={() => selectMember(sibling.id)}
                  />
                ))}
              </CardContent>
            </Card>
          )}

          {spouses.length === 0 && childrenFromMarriages.length === 0 && !member.father && !member.mother && siblings.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold">Belum Ada Data Keluarga</h3>
                <p className="text-muted-foreground text-sm mt-2">
                  Hubungan keluarga belum ditambahkan
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Gallery Tab */}
        <TabsContent value="gallery" className="mt-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Galeri Foto</CardTitle>
            </CardHeader>
            <CardContent>
              <PhotoGrid photos={member.galleryPhotos} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* QR Code Tab */}
        <TabsContent value="qrcode" className="mt-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <QrCode className="h-4 w-4 text-primary" />
                QR Code
              </CardTitle>
            </CardHeader>
            <CardContent>
              <QRCodeDisplay
                memberId={member.id}
                name={member.fullName}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
