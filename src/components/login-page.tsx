'use client'

import { signIn } from 'next-auth/react'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Heart, TreePine, Mail, Lock, ArrowRight, Users, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: 'easeOut' },
  },
}

const floatingVariants = {
  initial: { y: 0 },
  animate: {
    y: [-5, 5, -5],
    transition: {
      duration: 4,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  const handleDemoLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    await signIn('credentials', { email: email.trim(), callbackUrl: '/' })
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50">
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-10 w-72 h-72 bg-amber-200/30 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-orange-200/30 rounded-full blur-3xl" />
        <div className="absolute top-1/3 right-1/4 w-64 h-64 bg-rose-200/20 rounded-full blur-3xl" />

        {/* Floating decorative icons */}
        <motion.div
          className="absolute top-20 left-[15%] text-amber-300/40"
          variants={floatingVariants}
          initial="initial"
          animate="animate"
        >
          <Heart className="w-8 h-8" />
        </motion.div>
        <motion.div
          className="absolute bottom-32 left-[20%] text-orange-300/40"
          variants={floatingVariants}
          initial="initial"
          animate="animate"
          transition={{ delay: 1 }}
        >
          <TreePine className="w-10 h-10" />
        </motion.div>
        <motion.div
          className="absolute top-32 right-[15%] text-rose-300/40"
          variants={floatingVariants}
          initial="initial"
          animate="animate"
          transition={{ delay: 2 }}
        >
          <Users className="w-9 h-9" />
        </motion.div>
        <motion.div
          className="absolute bottom-20 right-[25%] text-amber-300/30"
          variants={floatingVariants}
          initial="initial"
          animate="animate"
          transition={{ delay: 0.5 }}
        >
          <Sparkles className="w-7 h-7" />
        </motion.div>
      </div>

      <motion.div
        className="w-full max-w-md mx-4 z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <Card className="border-0 shadow-2xl shadow-amber-900/10 bg-white/80 backdrop-blur-xl">
          <CardHeader className="text-center pb-2">
            <motion.div variants={itemVariants} className="flex flex-col items-center gap-4">
              {/* Logo / Family Tree Illustration */}
              <motion.div
                className="relative w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/30"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <TreePine className="w-12 h-12 text-white" />
                <motion.div
                  className="absolute -top-1 -right-1 w-6 h-6 bg-rose-400 rounded-full flex items-center justify-center"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Heart className="w-3 h-3 text-white fill-white" />
                </motion.div>
              </motion.div>

              <div>
                <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-amber-700 via-orange-600 to-rose-600 bg-clip-text text-transparent">
                  Silsilah Keluarga
                </h1>
                <p className="text-amber-700/60 mt-1 text-sm sm:text-base">
                  Ruang Keluarga Digital
                </p>
              </div>
            </motion.div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Google Sign-in */}
            <motion.div variants={itemVariants}>
              <Button
                onClick={() => signIn('google', { callbackUrl: '/' })}
                className="w-full h-12 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 shadow-sm hover:shadow-md transition-all duration-300 rounded-xl"
                variant="outline"
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                Masuk dengan Google
              </Button>
            </motion.div>

            {/* Divider */}
            <motion.div variants={itemVariants} className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-amber-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-amber-500">
                  atau masuk dengan email
                </span>
              </div>
            </motion.div>

            {/* Demo Login Form */}
            <motion.form
              onSubmit={handleDemoLogin}
              variants={itemVariants}
              className="space-y-4"
            >
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-400" />
                <Input
                  type="email"
                  placeholder="email@keluarga.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-12 border-amber-200 focus:border-amber-400 focus:ring-amber-400/20 rounded-xl bg-amber-50/50 placeholder:text-amber-300"
                  required
                />
              </div>
              <Button
                type="submit"
                disabled={loading || !email.trim()}
                className="w-full h-12 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 transition-all duration-300 rounded-xl font-medium"
              >
                {loading ? (
                  <motion.div
                    className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  />
                ) : (
                  <>
                    <Lock className="w-4 h-4 mr-2" />
                    Masuk ke Ruang Keluarga
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </motion.form>

            {/* Info text */}
            <motion.div
              variants={itemVariants}
              className="text-center text-xs text-amber-600/50 pt-2"
            >
              <p>Setelah masuk, masukkan Kode Sakti Keluarga</p>
              <p>untuk mengakses ruang keluarga</p>
            </motion.div>
          </CardContent>
        </Card>

        {/* Bottom tagline */}
        <motion.p
          variants={itemVariants}
          className="text-center mt-6 text-amber-700/40 text-xs"
        >
          Dibuat dengan{' '}
          <Heart className="w-3 h-3 inline fill-amber-400 text-amber-400" />{' '}
          untuk keluarga
        </motion.p>
      </motion.div>
    </div>
  )
}
