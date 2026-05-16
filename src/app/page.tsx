'use client'

import { useSession } from 'next-auth/react'
import { useAppStore, type Page } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Home, TreePine, Users, MessageSquare, Calendar,
  ImageIcon, Settings, Bell, Shield, LogOut, Menu, X,
  Search, ChevronRight
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect, lazy, Suspense } from 'react'
import { signIn, signOut } from 'next-auth/react'

// Lazy-loaded page components for better performance
const Dashboard = lazy(() => import('@/components/dashboard'))
const FamilyTree = lazy(() => import('@/components/family-tree'))
const Forum = lazy(() => import('@/components/forum'))
const ProfilePage = lazy(() => import('@/components/profile-page'))
const MemberDetail = lazy(() => import('@/components/member-detail'))
const EventsPage = lazy(() => import('@/components/events-page'))
const ChatPage = lazy(() => import('@/components/chat-page'))
const AlbumsPage = lazy(() => import('@/components/albums-page'))
const AdminPanel = lazy(() => import('@/components/admin-panel'))
const NotificationsPage = lazy(() => import('@/components/notifications-page'))
const SettingsPage = lazy(() => import('@/components/settings-page'))

// Loading fallback
function PageLoader() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
    </div>
  )
}

// Navigation items
const NAV_ITEMS: { page: Page; label: string; icon: React.ElementType }[] = [
  { page: 'dashboard', label: 'Dashboard', icon: Home },
  { page: 'family-tree', label: 'Pohon Keluarga', icon: TreePine },
  { page: 'forum', label: 'Forum', icon: MessageSquare },
  { page: 'events', label: 'Acara', icon: Calendar },
  { page: 'albums', label: 'Album', icon: ImageIcon },
  { page: 'chat', label: 'Chat', icon: Users },
]

// Login Page
function LoginPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const { navigate } = useAppStore()

  const handleDemoLogin = async () => {
    if (!email.trim()) return
    setLoading(true)
    const result = await signIn('credentials', {
      email: email.trim(),
      redirect: false,
    })
    if (result?.ok) {
      navigate('dashboard')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {/* Decorative Elements */}
        <div className="absolute top-20 left-10 w-32 h-32 bg-amber-200/30 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-40 h-40 bg-rose-200/30 rounded-full blur-3xl" />
        
        {/* Logo & Title */}
        <div className="text-center mb-8 relative">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', delay: 0.2 }}
            className="h-20 w-20 rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 mx-auto flex items-center justify-center mb-4 shadow-xl shadow-amber-500/30"
          >
            <TreePine className="h-10 w-10 text-white" />
          </motion.div>
          <motion.h1
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-3xl font-bold bg-gradient-to-r from-amber-700 via-orange-600 to-rose-600 bg-clip-text text-transparent"
          >
            Silsilah Keluarga
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-amber-700/60 mt-2 text-sm"
          >
            Ruang Keluarga Digital
          </motion.p>
        </div>

        {/* Login Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white/80 backdrop-blur-xl rounded-2xl border border-amber-100 shadow-xl p-6 space-y-5"
        >
          <div>
            <label className="text-sm font-medium text-amber-900">Email</label>
            <Input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="admin@keluarga.id"
              className="mt-1.5 border-amber-200 focus-visible:ring-amber-500"
              onKeyDown={e => e.key === 'Enter' && handleDemoLogin()}
            />
          </div>

          <Button
            onClick={handleDemoLogin}
            className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-md shadow-amber-500/20"
            disabled={loading || !email.trim()}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                Memuat...
              </span>
            ) : 'Masuk'}
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-amber-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white/80 px-3 text-amber-600">atau masuk dengan</span>
            </div>
          </div>

          <Button
            variant="outline"
            className="w-full border-amber-200 hover:bg-amber-50 hover:border-amber-300"
            onClick={() => signIn('google')}
          >
            <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Masuk dengan Google
          </Button>
        </motion.div>

        <p className="text-center text-xs text-amber-600/50 mt-4">
          Demo: gunakan email apapun untuk masuk
        </p>
      </motion.div>
    </div>
  )
}

// Verify Code Page
function VerifyCodePage() {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const { navigate } = useAppStore()

  const handleVerify = async () => {
    if (!code.trim()) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/family-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() })
      })
      const data = await res.json()
      if (res.ok) {
        setSuccess(true)
        setTimeout(() => navigate('dashboard'), 1500)
      } else {
        setError(data.error || 'Kode keluarga tidak valid')
      }
    } catch {
      setError('Gagal memverifikasi kode')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring' }}
            className="h-16 w-16 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 mx-auto flex items-center justify-center mb-4 shadow-lg"
          >
            <Shield className="h-8 w-8 text-amber-600" />
          </motion.div>
          <h1 className="text-2xl font-bold text-amber-900">Kode Sakti Keluarga</h1>
          <p className="text-amber-700/60 mt-2 text-sm">
            Masukkan kode keluarga untuk mendapatkan akses penuh ke aplikasi
          </p>
        </div>

        <AnimatePresence mode="wait">
          {success ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white/80 backdrop-blur-xl rounded-2xl border border-emerald-200 shadow-xl p-8 text-center"
            >
              <div className="h-16 w-16 rounded-full bg-emerald-100 mx-auto flex items-center justify-center mb-4">
                <span className="text-3xl">✓</span>
              </div>
              <h2 className="text-xl font-bold text-emerald-700">Kode Terverifikasi!</h2>
              <p className="text-emerald-600/70 mt-2 text-sm">Mengalihkan ke dashboard...</p>
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-white/80 backdrop-blur-xl rounded-2xl border border-amber-100 shadow-xl p-6 space-y-4"
            >
              <div>
                <label className="text-sm font-medium text-amber-900">Kode Keluarga</label>
                <Input
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  placeholder="Masukkan kode sakti keluarga"
                  className="mt-1.5 text-center text-lg tracking-widest font-mono border-amber-200 focus-visible:ring-amber-500"
                  onKeyDown={e => e.key === 'Enter' && handleVerify()}
                />
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="text-sm text-red-600 text-center bg-red-50 rounded-lg p-2.5 border border-red-200"
                  >
                    ⛔ {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <Button
                onClick={handleVerify}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-md"
                disabled={loading || !code.trim()}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Memverifikasi...
                  </span>
                ) : 'Verifikasi Kode'}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-center text-xs text-amber-600/50 mt-4">
          Hanya anggota keluarga yang dapat mengakses aplikasi ini
        </p>
      </motion.div>
    </div>
  )
}

// Sidebar Component
function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: session } = useSession()
  const { currentPage, navigate } = useAppStore()

  const navItems = [
    ...NAV_ITEMS,
    { page: 'admin' as Page, label: 'Admin', icon: Shield },
    { page: 'settings' as Page, label: 'Pengaturan', icon: Settings },
  ].filter(item => {
    if (item.page === 'admin' && session?.user?.role !== 'admin') return false
    return true
  })

  return (
    <>
      {/* Overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-72 bg-card border-r z-50 transition-transform duration-300
        ${open ? "translate-x-0" : "-translate-x-full"}
      `}>
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
              <TreePine className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-amber-900">Silsilah Keluarga</span>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* User Info */}
        <div className="p-4 border-b">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 border-2 border-amber-200">
              <AvatarImage src={session?.user?.image || undefined} />
              <AvatarFallback className="bg-amber-100 text-amber-800">
                {(session?.user?.name || 'U').charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{session?.user?.name || 'User'}</p>
              <p className="text-xs text-muted-foreground truncate">{session?.user?.email}</p>
            </div>
            {session?.user?.role === 'admin' && (
              <Badge className="text-[10px] px-1.5 py-0 bg-amber-500 text-white">Admin</Badge>
            )}
          </div>
        </div>

        {/* Nav Items */}
        <nav className="p-2 space-y-1 overflow-y-auto max-h-[calc(100vh-12rem)]">
          {navItems.map(item => {
            const isActive = currentPage === item.page
            return (
              <button
                key={item.page}
                onClick={() => { navigate(item.page); onClose() }}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all
                  ${isActive
                    ? "bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/20"
                    : "hover:bg-amber-50 text-foreground"
                  }
                `}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Logout */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t bg-card">
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-red-600 hover:text-red-700 hover:bg-red-50"
            onClick={() => signOut()}
          >
            <LogOut className="h-4 w-4" />
            Keluar
          </Button>
        </div>
      </aside>
    </>
  )
}

// Main App Shell
function AppShell() {
  const { data: session } = useSession()
  const { currentPage, navigate } = useAppStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [unreadNotif, setUnreadNotif] = useState(0)

  // Fetch unread notification count
  useEffect(() => {
    const fetchNotifCount = async () => {
      try {
        const res = await fetch('/api/notifications')
        if (res.ok) {
          const data = await res.json()
          const unread = (data.notifications || []).filter((n: { isRead: boolean }) => !n.isRead).length
          setUnreadNotif(unread)
        }
      } catch {
        // silently fail
      }
    }
    fetchNotifCount()
    const interval = setInterval(fetchNotifCount, 30000)
    return () => clearInterval(interval)
  }, [])

  // Seed the database on first load
  useEffect(() => {
    fetch('/api/seed').catch(() => {})
  }, [])

  const needsVerification = session?.user ? !session.user.familyCodeVerified : false

  if (needsVerification) {
    return <VerifyCodePage />
  }

  const pageTitle: Record<Page, string> = {
    login: 'Masuk',
    'verify-code': 'Verifikasi',
    dashboard: 'Dashboard',
    'family-tree': 'Pohon Keluarga',
    profile: 'Profil',
    'member-detail': 'Detail Anggota',
    forum: 'Forum Keluarga',
    events: 'Acara',
    chat: 'Chat',
    albums: 'Album',
    admin: 'Admin',
    notifications: 'Notifikasi',
    settings: 'Pengaturan',
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />
      case 'forum':
        return <Forum />
      case 'profile':
        return <ProfilePage />
      case 'member-detail':
        return <MemberDetail />
      case 'family-tree':
        return (
          <div className="h-[calc(100vh-7.5rem)]">
            <FamilyTree />
          </div>
        )
      case 'events':
        return <EventsPage />
      case 'chat':
        return <ChatPage />
      case 'albums':
        return <AlbumsPage />
      case 'admin':
        return <AdminPanel />
      case 'notifications':
        return <NotificationsPage />
      case 'settings':
        return <SettingsPage />
      default:
        return <Dashboard />
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-card/80 backdrop-blur-md border-b border-amber-100/50">
        <div className="flex items-center gap-3 px-4 h-14">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 hover:bg-amber-50"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold text-lg text-amber-900">{pageTitle[currentPage]}</h1>
          <div className="flex-1" />
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 relative hover:bg-amber-50"
            onClick={() => navigate('notifications')}
          >
            <Bell className="h-4 w-4" />
            {unreadNotif > 0 && (
              <span className="absolute -top-0.5 -right-0.5 size-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadNotif > 9 ? '9+' : unreadNotif}
              </span>
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 hover:bg-amber-50"
            onClick={() => navigate('profile')}
          >
            <Avatar className="h-7 w-7 border border-amber-200">
              <AvatarImage src={session?.user?.image || undefined} />
              <AvatarFallback className="text-[10px] bg-amber-100 text-amber-800">
                {(session?.user?.name || 'U').charAt(0)}
              </AvatarFallback>
            </Avatar>
          </Button>
        </div>
      </header>

      {/* Page Content */}
      <main className="page-enter pb-20 lg:pb-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <Suspense fallback={<PageLoader />}>
              {renderPage()}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation for Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/90 dark:bg-card/90 backdrop-blur-md border-t border-amber-100/50 z-30 lg:hidden safe-area-bottom">
        <div className="flex items-center justify-around h-16 px-2">
          {NAV_ITEMS.slice(0, 5).map(item => {
            const isActive = currentPage === item.page
            return (
              <button
                key={item.page}
                onClick={() => navigate(item.page)}
                className={`
                  flex flex-col items-center gap-0.5 py-1 px-2 rounded-xl transition-all min-w-[52px]
                  ${isActive 
                    ? "text-amber-600 bg-amber-50" 
                    : "text-muted-foreground hover:text-amber-600"
                  }
                `}
              >
                <item.icon className={`h-5 w-5 ${isActive ? 'text-amber-600' : ''}`} />
                <span className={`text-[10px] font-medium ${isActive ? 'text-amber-700' : ''}`}>
                  {item.label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

// Root Page
export default function HomePage() {
  const { data: session, status } = useSession()
  const { currentPage, navigate } = useAppStore()

  useEffect(() => {
    if (status === 'unauthenticated') {
      navigate('login')
    } else if (status === 'authenticated') {
      if (currentPage === 'login' || currentPage === 'verify-code') {
        if (!session?.user?.familyCodeVerified) {
          navigate('verify-code')
        } else {
          navigate('dashboard')
        }
      }
    }
  }, [status, currentPage, navigate, session?.user?.familyCodeVerified])

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-rose-50">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 mx-auto flex items-center justify-center mb-4 shadow-xl shadow-amber-500/30 animate-pulse">
            <TreePine className="h-8 w-8 text-white" />
          </div>
          <p className="text-amber-700/60 text-sm">Memuat...</p>
        </motion.div>
      </div>
    )
  }

  if (!session) {
    return <LoginPage />
  }

  return <AppShell />
}
