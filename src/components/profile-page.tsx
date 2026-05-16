'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { motion } from 'framer-motion'
import {
  User, Phone, Mail, MapPin, Briefcase, GraduationCap,
  Heart, Edit2, Camera, QrCode, Calendar, Droplet,
  Users, ArrowLeft, Loader2, Globe, Github, Twitter,
  Instagram, Linkedin, Save, X, ChevronRight, Info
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { useAppStore } from '@/lib/store'
import { cn } from '@/lib/utils'

// Types
interface FamilyMemberInfo {
  id: string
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
  socialMedia: string | null
  qrCode: string | null
  adoptionType: string | null
  father: { id: string; fullName: string } | null
  mother: { id: string; fullName: string } | null
  marriagesAsHusband: Array<{
    id: string; status: string; marriedDate: string | null
    wife: { id: string; fullName: string; profileImage: string | null }
  }>
  marriagesAsWife: Array<{
    id: string; status: string; marriedDate: string | null
    husband: { id: string; fullName: string; profileImage: string | null }
  }>
  galleryPhotos: Array<{ id: string; url: string; caption: string | null }>
}

interface UserInfo {
  id: string
  email: string
  name: string | null
  image: string | null
  role: string
  phone: string | null
  address: string | null
  bio: string | null
  familyCodeVerified: boolean
  isBlocked: boolean
  familyMember: FamilyMemberInfo | null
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
function QRCodeDisplay({ data, name }: { data: string | null; name: string }) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!data) return
    import('qrcode').then(QRCode => {
      QRCode.toDataURL(data, {
        width: 200,
        margin: 2,
        color: { dark: '#1a1a1a', light: '#ffffff' }
      }).then(url => setQrDataUrl(url))
    }).catch(() => {})
  }, [data])

  if (!data && !qrDataUrl) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        QR Code belum tersedia
      </div>
    )
  }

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

// Edit Profile Dialog
function EditProfileDialog({ user, onUpdate }: {
  user: UserInfo
  onUpdate: () => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(user.name || '')
  const [phone, setPhone] = useState(user.phone || '')
  const [address, setAddress] = useState(user.address || '')
  const [bio, setBio] = useState(user.bio || '')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, address, bio })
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
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Edit2 className="h-3.5 w-3.5" />
          Edit Profil
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Profil</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-4">
          <div>
            <label className="text-sm font-medium">Nama</label>
            <Input value={name} onChange={e => setName(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium">Telepon</label>
            <Input value={phone} onChange={e => setPhone(e.target.value)} className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium">Alamat</label>
            <Textarea value={address} onChange={e => setAddress(e.target.value)} className="mt-1" rows={2} />
          </div>
          <div>
            <label className="text-sm font-medium">Bio</label>
            <Textarea value={bio} onChange={e => setBio(e.target.value)} className="mt-1" rows={3} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              <X className="h-4 w-4 mr-2" />
              Batal
            </Button>
            <Button onClick={handleSave} disabled={saving}>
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
function ProfileSkeleton() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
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

// Main Profile Page Component
export default function ProfilePage() {
  const { data: session } = useSession()
  const { selectedUserId, selectUser, selectMember, navigate } = useAppStore()
  const [userData, setUserData] = useState<UserInfo | null>(null)
  const [marriages, setMarriages] = useState<MarriageWithChildren[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('info')

  const isOwnProfile = !selectedUserId || selectedUserId === session?.user?.id

  const fetchProfile = useCallback(async () => {
    setLoading(true)
    try {
      if (isOwnProfile) {
        const res = await fetch('/api/me')
        if (res.ok) {
          const data = await res.json()
          setUserData(data.user)
        }
      } else {
        // Fetch user by ID - use members API to get family member
        const res = await fetch(`/api/members?id=${selectedUserId}`)
        if (res.ok) {
          const data = await res.json()
          // Try to find the user data
          if (data.member) {
            // This is a family member, convert to our format
            setUserData({
              id: data.member.userId || data.member.id,
              email: data.member.email || '',
              name: data.member.fullName,
              image: data.member.profileImage,
              role: 'member',
              phone: data.member.phone,
              address: data.member.address,
              bio: data.member.bio,
              familyCodeVerified: true,
              isBlocked: false,
              familyMember: data.member,
            })
          }
        }
      }
    } catch (err) {
      console.error('Profile fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [isOwnProfile, selectedUserId])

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
    fetchProfile()
    fetchMarriages()
  }, [fetchProfile, fetchMarriages])

  const member = userData?.familyMember
  const socialMedia = parseSocialMedia(member?.socialMedia || null)

  // Find children from marriages
  const childrenFromMarriages = marriages
    .filter(m => {
      const husbandId = m.husband.id
      const wifeId = m.wife.id
      return member && (husbandId === member.id || wifeId === member.id)
    })
    .flatMap(m => m.children.map(c => ({
      id: c.child.id,
      fullName: c.child.fullName,
      nickname: c.child.nickname,
      gender: c.child.gender,
      profileImage: c.child.profileImage,
      relation: c.relation,
      marriageStatus: m.status,
    })))

  // Find spouses
  const spouses = member
    ? [
        ...member.marriagesAsHusband.map(m => ({
          id: m.wife.id,
          fullName: m.wife.fullName,
          profileImage: m.wife.profileImage,
          status: m.status,
          marriedDate: m.marriedDate,
        })),
        ...member.marriagesAsWife.map(m => ({
          id: m.husband.id,
          fullName: m.husband.fullName,
          profileImage: m.husband.profileImage,
          status: m.status,
          marriedDate: m.marriedDate,
        }))
      ]
    : []

  // Find siblings (same father or mother)
  // We'll derive this from the family tree

  if (loading) return <ProfileSkeleton />

  if (!userData) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-6 text-center">
        <Card>
          <CardContent className="p-8">
            <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold text-lg">Profil Tidak Ditemukan</h3>
            <p className="text-muted-foreground text-sm mt-2">Profil pengguna tidak dapat ditemukan</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate('dashboard')}>
              Kembali ke Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const displayName = member?.fullName || userData.name || userData.email.split('@')[0]
  const displayImage = member?.profileImage || userData.image

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      {/* Back button if viewing other profile */}
      {!isOwnProfile && (
        <Button variant="ghost" size="sm" onClick={() => navigate('dashboard')} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Button>
      )}

      {/* Profile Header */}
      <Card className="overflow-hidden">
        {/* Cover Image */}
        <div className="h-32 sm:h-40 bg-gradient-to-br from-warm-300 via-warm-400 to-warm-600 relative">
          <div className="absolute inset-0 bg-black/10" />
        </div>

        {/* Profile Info */}
        <CardContent className="p-4 pt-0 relative">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end -mt-12 sm:-mt-14">
            <Avatar className="h-24 w-24 sm:h-28 sm:w-28 border-4 border-background shadow-lg">
              <AvatarImage src={displayImage || undefined} />
              <AvatarFallback className="text-2xl">
                {displayName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 pb-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold">{displayName}</h2>
                {userData.role === 'admin' && (
                  <Badge className="bg-warm-500 text-white border-warm-500">Admin</Badge>
                )}
                {userData.role !== 'admin' && (
                  <Badge variant="secondary">Anggota</Badge>
                )}
              </div>
              {member?.nickname && (
                <p className="text-sm text-muted-foreground">&ldquo;{member.nickname}&rdquo;</p>
              )}
              {member && (
                <div className="flex items-center gap-3 mt-1 flex-wrap text-xs text-muted-foreground">
                  {member.branch && <span>Cabang: {member.branch}</span>}
                  <span>Generasi ke-{member.generation}</span>
                  {member.isDeceased && <Badge variant="outline" className="text-xs">Alm.</Badge>}
                </div>
              )}
            </div>
            {isOwnProfile && (
              <EditProfileDialog user={userData} onUpdate={fetchProfile} />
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
              <InfoRow icon={User} label="Jenis Kelamin" value={member?.gender === 'male' ? 'Laki-laki' : member?.gender === 'female' ? 'Perempuan' : undefined} />
              <InfoRow icon={MapPin} label="Tempat Lahir" value={member?.birthPlace} />
              <InfoRow icon={Calendar} label="Tanggal Lahir" value={formatBirthDate(member?.birthDate || null)} />
              <InfoRow icon={Droplet} label="Golongan Darah" value={member?.bloodType} />
              {member?.isDeceased && (
                <InfoRow icon={Heart} label="Tanggal Wafat" value={formatBirthDate(member.deathDate || null)} />
              )}
              {member?.adoptionType && (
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
              <InfoRow icon={Mail} label="Email" value={member?.email || userData.email} />
              <InfoRow icon={Phone} label="Telepon" value={member?.phone || userData.phone} />
              <InfoRow icon={MapPin} label="Alamat" value={member?.address || userData.address} />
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
              <InfoRow icon={Briefcase} label="Pekerjaan" value={member?.occupation} />
              <InfoRow icon={GraduationCap} label="Pendidikan" value={member?.education} />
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
              <InfoRow icon={Info} label="Bio" value={member?.bio || userData.bio} />
              {member?.hobbies && (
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
                  Anak
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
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
          {(member?.father || member?.mother) && (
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

          {spouses.length === 0 && childrenFromMarriages.length === 0 && !member?.father && !member?.mother && (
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
              <PhotoGrid photos={member?.galleryPhotos || []} />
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
                data={member?.id || userData.id}
                name={displayName}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
