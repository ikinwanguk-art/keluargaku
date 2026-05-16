'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ShieldCheck, KeyRound, CheckCircle2, XCircle, ArrowRight, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { useAppStore } from '@/lib/store'

const shakeAnimation = {
  x: [0, -10, 10, -10, 10, -5, 5, 0],
  transition: { duration: 0.5 },
}

export default function CodeVerify() {
  const { navigate } = useAppStore()
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [shake, setShake] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) return

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/family-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Kode salah!')
        setShake(true)
        setTimeout(() => setShake(false), 500)
        return
      }

      setSuccess(true)
      setTimeout(() => navigate('dashboard'), 1500)
    } catch {
      setError('Terjadi kesalahan jaringan')
      setShake(true)
      setTimeout(() => setShake(false), 500)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50">
      {/* Decorative background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-amber-200/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-orange-200/20 rounded-full blur-3xl" />
      </div>

      <motion.div
        className="w-full max-w-md mx-4 z-10"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <AnimatePresence mode="wait">
          {success ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex flex-col items-center gap-6 py-12"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
              >
                <CheckCircle2 className="w-24 h-24 text-emerald-500" />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-center"
              >
                <h2 className="text-2xl font-bold text-emerald-700">
                  Selamat Datang!
                </h2>
                <p className="text-emerald-600/70 mt-2">
                  Kode sakti terverifikasi. Mengalihkan...
                </p>
              </motion.div>
              <motion.div
                className="w-8 h-8 border-3 border-emerald-300 border-t-emerald-600 rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
            </motion.div>
          ) : (
            <motion.div
              key="form"
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <Card className="border-0 shadow-2xl shadow-amber-900/10 bg-white/80 backdrop-blur-xl">
                <CardHeader className="text-center pb-2">
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center gap-4"
                  >
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/30">
                      <ShieldCheck className="w-10 h-10 text-white" />
                    </div>

                    <div>
                      <h2 className="text-2xl font-bold bg-gradient-to-r from-amber-700 via-orange-600 to-rose-600 bg-clip-text text-transparent">
                        Kode Sakti Keluarga
                      </h2>
                      <p className="text-amber-700/60 mt-2 text-sm max-w-xs mx-auto">
                        Hanya anggota keluarga yang memiliki kode sakti yang bisa mengakses ruang ini
                      </p>
                    </div>
                  </motion.div>
                </CardHeader>

                <CardContent>
                  <motion.form
                    onSubmit={handleSubmit}
                    animate={shake ? shakeAnimation : {}}
                    className="space-y-5"
                  >
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-400" />
                      <Input
                        type="text"
                        placeholder="Masukkan kode sakti..."
                        value={code}
                        onChange={(e) => {
                          setCode(e.target.value)
                          setError('')
                        }}
                        className="pl-10 h-12 text-center text-lg tracking-widest font-mono border-amber-200 focus:border-amber-400 focus:ring-amber-400/20 rounded-xl bg-amber-50/50 placeholder:text-amber-300 placeholder:text-sm placeholder:tracking-normal placeholder:font-sans uppercase"
                        autoComplete="off"
                        autoFocus
                      />
                    </div>

                    <AnimatePresence>
                      {error && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-3 rounded-xl"
                        >
                          <XCircle className="w-4 h-4 shrink-0" />
                          <span>{error}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <Button
                      type="submit"
                      disabled={loading || !code.trim()}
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
                          Verifikasi Kode
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </>
                      )}
                    </Button>
                  </motion.form>

                  <div className="mt-5 text-center">
                    <p className="text-xs text-amber-600/40">
                      Hubungi admin keluarga jika Anda belum memiliki kode
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
