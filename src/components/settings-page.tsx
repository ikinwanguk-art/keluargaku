'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Settings, Moon, Sun, Globe, Lock, User, Bell, Palette,
  ChevronRight, LogOut, Shield, Info
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { useAppStore } from '@/lib/store'
import { useTheme } from 'next-themes'
import { signOut, useSession } from 'next-auth/react'

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { data: session } = useSession()
  const { navigate } = useAppStore()
  const [name, setName] = useState(session?.user?.name || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSaveProfile = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      if (res.ok) {
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
      }
    } catch {
      // silently fail
    } finally {
      setSaving(false)
    }
  }

  const settingSections = [
    {
      title: 'Tampilan',
      icon: Palette,
      items: [
        {
          label: 'Mode Gelap',
          description: 'Beralih antara tema terang dan gelap',
          action: (
            <Switch
              checked={theme === 'dark'}
              onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
            />
          ),
        },
      ],
    },
    {
      title: 'Notifikasi',
      icon: Bell,
      items: [
        {
          label: 'Notifikasi Postingan',
          description: 'Terima notifikasi untuk postingan baru',
          action: <Switch defaultChecked />,
        },
        {
          label: 'Notifikasi Acara',
          description: 'Terima pengingat acara keluarga',
          action: <Switch defaultChecked />,
        },
        {
          label: 'Notifikasi Ulang Tahun',
          description: 'Terima pengingat ulang tahun anggota',
          action: <Switch defaultChecked />,
        },
      ],
    },
    {
      title: 'Privasi & Keamanan',
      icon: Lock,
      items: [
        {
          label: 'Profil Terbuka',
          description: 'Izinkan anggota keluarga melihat profil Anda',
          action: <Switch defaultChecked />,
        },
        {
          label: 'Ubah Kode Sakti',
          description: 'Hanya admin yang dapat mengubah',
          action: (
            <Button
              variant="ghost"
              size="sm"
              className="text-amber-600"
              onClick={() => navigate('admin')}
              disabled={session?.user?.role !== 'admin'}
            >
              <ChevronRight className="size-4" />
            </Button>
          ),
        },
      ],
    },
  ]

  return (
    <div className="space-y-6 p-4 max-w-2xl mx-auto">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Settings className="size-6 text-amber-600" />
          Pengaturan
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Kelola akun dan preferensi Anda</p>
      </motion.div>

      {/* Profile Card */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <Card className="border-amber-100">
          <CardHeader>
            <CardTitle className="text-base">Profil</CardTitle>
            <CardDescription>Informasi dasar akun Anda</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar className="size-16 border-2 border-amber-200">
                <AvatarImage src={session?.user?.image || undefined} />
                <AvatarFallback className="bg-amber-100 text-amber-800 text-xl">
                  {(session?.user?.name || 'U').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">{session?.user?.name || 'User'}</p>
                <p className="text-sm text-muted-foreground">{session?.user?.email}</p>
                <Badge variant="secondary" className="mt-1 bg-amber-100 text-amber-800">
                  {session?.user?.role === 'admin' ? 'Admin Keluarga' : 'Anggota Keluarga'}
                </Badge>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="space-y-2">
                <Label>Nama Tampilan</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama Anda"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={handleSaveProfile}
                  disabled={saving || !name.trim()}
                  className="bg-amber-600 hover:bg-amber-700"
                  size="sm"
                >
                  {saving ? 'Menyimpan...' : saved ? '✓ Tersimpan' : 'Simpan'}
                </Button>
                <Button variant="outline" size="sm" onClick={() => navigate('profile')}>
                  <User className="size-3.5 mr-1" />
                  Edit Profil Lengkap
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Settings Sections */}
      {settingSections.map((section, sectionIdx) => (
        <motion.div
          key={section.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 + sectionIdx * 0.05 }}
        >
          <Card className="border-amber-100">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <section.icon className="size-4 text-amber-600" />
                {section.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {section.items.map((item, itemIdx) => (
                <div key={itemIdx}>
                  <div className="flex items-center justify-between py-3">
                    <div className="flex-1 mr-4">
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    </div>
                    {item.action}
                  </div>
                  {itemIdx < section.items.length - 1 && <Separator />}
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      ))}

      {/* About & Logout */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="border-amber-100">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Info className="size-4 text-amber-500" />
              <span>Silsilah Keluarga v1.0.0</span>
            </div>
            <Button
              variant="outline"
              className="w-full text-destructive hover:text-destructive hover:bg-red-50 border-red-200"
              onClick={() => signOut()}
            >
              <LogOut className="size-4 mr-2" />
              Keluar dari Akun
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
