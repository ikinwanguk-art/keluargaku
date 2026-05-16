'use client'

import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  Filter,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Download,
  Heart,
  Cross,
  Crown,
  RotateCcw,
  Users,
  X,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { useAppStore } from '@/lib/store'
import {
  type MemberData,
  type MarriageData,
  type PositionedNode,
  type SpouseConnection,
  type ParentChildConnection,
  buildFamilyTree,
  getBirthYear,
  getRelationshipLabel,
  getMarriageStatusLabel,
  getMarriageStatusColor,
  getTreeBounds,
  getUniqueBranches,
  searchMembers,
  NODE_WIDTH,
  NODE_HEIGHT,
  SPOUSE_GAP,
} from '@/lib/tree-utils'

// ─── Data Fetching ──────────────────────────────────────────────────────────

function useFamilyData() {
  const membersQuery = useQuery({
    queryKey: ['members-all'],
    queryFn: async () => {
      const res = await fetch('/api/members?limit=500')
      if (!res.ok) throw new Error('Failed to fetch members')
      const data = await res.json()
      return data.members as MemberData[]
    },
  })

  const marriagesQuery = useQuery({
    queryKey: ['marriages-all'],
    queryFn: async () => {
      const res = await fetch('/api/marriages')
      if (!res.ok) throw new Error('Failed to fetch marriages')
      const data = await res.json()
      return data.marriages as MarriageData[]
    },
  })

  return {
    members: membersQuery.data ?? [],
    marriages: marriagesQuery.data ?? [],
    isLoading: membersQuery.isLoading || marriagesQuery.isLoading,
    isError: membersQuery.isError || marriagesQuery.isError,
    error: membersQuery.error || marriagesQuery.error,
  }
}

// ─── Transform State ────────────────────────────────────────────────────────

interface Transform {
  x: number
  y: number
  scale: number
}

// ─── Member Node Component ──────────────────────────────────────────────────

function MemberNode({
  node,
  isHighlighted,
  isSearchMatch,
  onClick,
}: {
  node: PositionedNode
  isHighlighted: boolean
  isSearchMatch: boolean
  onClick: () => void
}) {
  const { member } = node
  const isMale = member.gender === 'male'
  const isDeceased = member.isDeceased

  // Background color based on gender and deceased status
  let bgClass = isMale
    ? 'bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200'
    : 'bg-gradient-to-br from-rose-50 to-pink-50 border-rose-200'

  if (isDeceased) {
    bgClass = 'bg-gradient-to-br from-gray-50 to-slate-100 border-gray-300'
  }

  // Border for admin
  const adminRing = node.isAdmin ? 'ring-2 ring-amber-400 ring-offset-1' : ''

  // Dim non-matching nodes during search
  const dimClass = !isSearchMatch ? 'opacity-40' : ''

  // Highlight animation
  const highlightClass = isHighlighted ? 'ring-2 ring-sky-400 ring-offset-2 shadow-lg shadow-sky-200' : ''

  const initials = member.fullName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const relationLabel = getRelationshipLabel(node.relation, member.gender)

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, delay: node.generation * 0.05 }}
      style={{
        position: 'absolute',
        left: node.x,
        top: node.y,
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
      }}
      className={`${dimClass} transition-opacity duration-300`}
    >
      <Card
        className={`
          ${bgClass} ${adminRing} ${highlightClass}
          cursor-pointer hover:shadow-lg hover:scale-[1.03] transition-all duration-200
          p-2.5 flex flex-col items-center gap-1 h-full border-2 relative overflow-hidden
        `}
        onClick={onClick}
      >
        {/* Status icons */}
        <div className="absolute top-1 right-1 flex gap-0.5">
          {isDeceased && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-gray-400">
                    <Cross className="w-3.5 h-3.5" />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top">Almarhum/Almarhumah</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {node.isAdmin && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-amber-500">
                    <Crown className="w-3.5 h-3.5" />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top">Admin</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>

        {/* Avatar */}
        <Avatar className="w-10 h-10 border-2 border-white shadow-sm shrink-0">
          <AvatarImage src={member.profileImage || undefined} alt={member.fullName} />
          <AvatarFallback
            className={`text-xs font-bold ${
              isDeceased
                ? 'bg-gray-200 text-gray-600'
                : isMale
                ? 'bg-amber-200 text-amber-800'
                : 'bg-rose-200 text-rose-800'
            }`}
          >
            {initials}
          </AvatarFallback>
        </Avatar>

        {/* Name */}
        <div className="text-center leading-tight w-full min-w-0">
          <p className={`font-semibold text-[11px] truncate ${isDeceased ? 'text-gray-600' : 'text-gray-800'}`}>
            {member.fullName}
          </p>
          {member.nickname && (
            <p className="text-[9px] text-gray-500 truncate">&ldquo;{member.nickname}&rdquo;</p>
          )}
        </div>

        {/* Birth year */}
        <p className="text-[9px] text-gray-400">
          {getBirthYear(member.birthDate)}
          {isDeceased && member.deathDate ? ` - ${getBirthYear(member.deathDate)}` : ''}
        </p>

        {/* Relationship label */}
        {relationLabel && (
          <Badge
            variant="outline"
            className="text-[8px] px-1 py-0 h-4 leading-none border-amber-300 text-amber-700 bg-amber-50"
          >
            {relationLabel}
          </Badge>
        )}
      </Card>
    </motion.div>
  )
}

// ─── Connection Lines Component ─────────────────────────────────────────────

function ConnectionLines({
  spouseConnections,
  parentChildConnections,
  scale,
}: {
  spouseConnections: SpouseConnection[]
  parentChildConnections: ParentChildConnection[]
  scale: number
}) {
  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      style={{ overflow: 'visible' }}
    >
      {/* Spouse connections */}
      {spouseConnections.map((sc) => (
        <g key={sc.id}>
          <line
            x1={sc.x1}
            y1={sc.y1}
            x2={sc.x2}
            y2={sc.y2}
            stroke={sc.marriageStatus === 'married' ? '#f43f5e' : sc.marriageStatus === 'divorced' ? '#9ca3af' : '#f59e0b'}
            strokeWidth={2}
            strokeDasharray={sc.marriageStatus === 'divorced' ? '4,4' : sc.marriageStatus === 'separated' ? '6,3' : 'none'}
          />
          {/* Heart icon at midpoint */}
          <foreignObject
            x={sc.midX - 10}
            y={sc.midY - 10}
            width={20}
            height={20}
          >
            <div className="flex items-center justify-center w-full h-full">
              <Heart
                className={`w-3 h-3 ${
                  sc.marriageStatus === 'married'
                    ? 'text-rose-500 fill-rose-500'
                    : sc.marriageStatus === 'divorced'
                    ? 'text-gray-400'
                    : 'text-amber-500'
                }`}
              />
            </div>
          </foreignObject>
          {/* Marriage status label */}
          {sc.marriageStatus && sc.marriageStatus !== 'married' && (
            <foreignObject
              x={sc.midX - 30}
              y={sc.midY + 6}
              width={60}
              height={16}
            >
              <div className="flex items-center justify-center w-full">
                <span className={`text-[8px] font-medium ${getMarriageStatusColor(sc.marriageStatus)}`}>
                  {getMarriageStatusLabel(sc.marriageStatus)}
                </span>
              </div>
            </foreignObject>
          )}
        </g>
      ))}

      {/* Parent-child connections */}
      {parentChildConnections.map((pc) => {
        const midY = (pc.parentMidY + pc.childY) / 2

        return (
          <g key={pc.id}>
            {/* Vertical line from parent down */}
            <line
              x1={pc.parentMidX}
              y1={pc.parentMidY}
              x2={pc.parentMidX}
              y2={midY}
              stroke={pc.relation === 'adopted' ? '#d97706' : pc.relation === 'step' ? '#8b5cf6' : '#94a3b8'}
              strokeWidth={1.5}
              strokeDasharray={pc.relation === 'step' ? '3,3' : 'none'}
            />
            {/* Horizontal line to child */}
            <line
              x1={pc.parentMidX}
              y1={midY}
              x2={pc.childX}
              y2={midY}
              stroke={pc.relation === 'adopted' ? '#d97706' : pc.relation === 'step' ? '#8b5cf6' : '#94a3b8'}
              strokeWidth={1.5}
              strokeDasharray={pc.relation === 'step' ? '3,3' : 'none'}
            />
            {/* Vertical line down to child */}
            <line
              x1={pc.childX}
              y1={midY}
              x2={pc.childX}
              y2={pc.childY}
              stroke={pc.relation === 'adopted' ? '#d97706' : pc.relation === 'step' ? '#8b5cf6' : '#94a3b8'}
              strokeWidth={1.5}
              strokeDasharray={pc.relation === 'step' ? '3,3' : 'none'}
            />
            {/* Small circle at child connection point */}
            <circle
              cx={pc.childX}
              cy={pc.childY}
              r={3}
              fill={pc.relation === 'adopted' ? '#d97706' : pc.relation === 'step' ? '#8b5cf6' : '#94a3b8'}
            />
          </g>
        )
      })}
    </svg>
  )
}

// ─── Tree Controls ──────────────────────────────────────────────────────────

function TreeControls({
  searchQuery,
  setSearchQuery,
  branchFilter,
  setBranchFilter,
  branches,
  transform,
  onZoomIn,
  onZoomOut,
  onReset,
  onFitToView,
  onFullscreen,
  isFullscreen,
  onExportPNG,
  onExportPDF,
  memberCount,
}: {
  searchQuery: string
  setSearchQuery: (q: string) => void
  branchFilter: string
  setBranchFilter: (b: string) => void
  branches: string[]
  transform: Transform
  onZoomIn: () => void
  onZoomOut: () => void
  onReset: () => void
  onFitToView: () => void
  onFullscreen: () => void
  isFullscreen: boolean
  onExportPNG: () => void
  onExportPDF: () => void
  memberCount: number
}) {
  const zoomPercent = Math.round(transform.scale * 100)

  return (
    <div className="absolute top-0 left-0 right-0 z-20 p-3 flex flex-wrap items-center gap-2 bg-gradient-to-b from-white/90 via-white/70 to-transparent dark:from-gray-900/90 dark:via-gray-900/70 dark:to-transparent backdrop-blur-sm">
      {/* Search */}
      <div className="relative flex-1 min-w-[180px] max-w-xs">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari anggota keluarga..."
          className="pl-9 h-9 text-sm bg-white/80 dark:bg-gray-800/80 border-gray-200"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Branch filter */}
      {branches.length > 0 && (
        <Select value={branchFilter} onValueChange={setBranchFilter}>
          <SelectTrigger className="w-[140px] h-9 text-sm bg-white/80 dark:bg-gray-800/80 border-gray-200">
            <Filter className="w-3.5 h-3.5 mr-1 text-gray-400" />
            <SelectValue placeholder="Semua Marga" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Marga</SelectItem>
            {branches.map((b) => (
              <SelectItem key={b} value={b}>
                {b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Member count badge */}
      <Badge variant="secondary" className="h-9 px-3 text-xs bg-white/80 dark:bg-gray-800/80 border-gray-200">
        <Users className="w-3.5 h-3.5 mr-1" />
        {memberCount} anggota
      </Badge>

      {/* Zoom controls */}
      <div className="flex items-center gap-1 bg-white/80 dark:bg-gray-800/80 border border-gray-200 rounded-lg px-1.5 py-0.5">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onZoomOut}>
                <ZoomOut className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Perkecil</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <span className="text-xs font-medium text-gray-600 w-10 text-center">{zoomPercent}%</span>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onZoomIn}>
                <ZoomIn className="w-3.5 h-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Perbesar</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" className="h-9 w-9 bg-white/80" onClick={onReset}>
                <RotateCcw className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Reset Tampilan</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" className="h-9 w-9 bg-white/80" onClick={onFitToView}>
                <Maximize2 className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Sesuaikan Layar</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-9 w-9 bg-white/80"
                onClick={onFullscreen}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}</TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" className="h-9 w-9 bg-white/80" onClick={onExportPNG}>
                <Download className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Export PNG</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  )
}

// ─── Mobile Bottom Controls ─────────────────────────────────────────────────

function MobileControls({
  transform,
  onZoomIn,
  onZoomOut,
  onFitToView,
  onFullscreen,
  isFullscreen,
}: {
  transform: Transform
  onZoomIn: () => void
  onZoomOut: () => void
  onFitToView: () => void
  onFullscreen: () => void
  isFullscreen: boolean
}) {
  return (
    <div className="absolute bottom-0 left-0 right-0 z-20 p-3 flex items-center justify-center gap-2 bg-gradient-to-t from-white/90 via-white/70 to-transparent dark:from-gray-900/90 dark:via-gray-900/70 dark:to-transparent backdrop-blur-sm sm:hidden">
      <Button variant="outline" size="icon" className="h-10 w-10 rounded-full bg-white/80" onClick={onZoomOut}>
        <ZoomOut className="w-5 h-5" />
      </Button>
      <span className="text-xs font-medium text-gray-600 min-w-[3rem] text-center">
        {Math.round(transform.scale * 100)}%
      </span>
      <Button variant="outline" size="icon" className="h-10 w-10 rounded-full bg-white/80" onClick={onZoomIn}>
        <ZoomIn className="w-5 h-5" />
      </Button>
      <Button variant="outline" size="icon" className="h-10 w-10 rounded-full bg-white/80" onClick={onFitToView}>
        <Maximize2 className="w-5 h-5" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className="h-10 w-10 rounded-full bg-white/80"
        onClick={onFullscreen}
      >
        {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
      </Button>
    </div>
  )
}

// ─── Loading Skeleton ───────────────────────────────────────────────────────

function TreeLoadingSkeleton() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 p-8">
      <div className="flex items-center gap-3">
        <Users className="w-8 h-8 text-amber-400 animate-pulse" />
        <h2 className="text-xl font-bold text-gray-700">Memuat Silsilah Keluarga...</h2>
      </div>
      <div className="flex flex-col items-center gap-4 w-full max-w-md">
        {/* Generation 1 */}
        <div className="flex gap-4">
          <Skeleton className="w-[170px] h-[130px] rounded-xl" />
          <Skeleton className="w-[170px] h-[130px] rounded-xl" />
        </div>
        {/* Generation 2 */}
        <div className="flex gap-3">
          <Skeleton className="w-[170px] h-[130px] rounded-xl" />
          <Skeleton className="w-[170px] h-[130px] rounded-xl" />
          <Skeleton className="w-[170px] h-[130px] rounded-xl" />
        </div>
        {/* Generation 3 */}
        <div className="flex gap-2">
          <Skeleton className="w-[170px] h-[130px] rounded-xl" />
          <Skeleton className="w-[170px] h-[130px] rounded-xl" />
        </div>
      </div>
    </div>
  )
}

// ─── Empty State ────────────────────────────────────────────────────────────

function TreeEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
      <div className="w-20 h-20 rounded-full bg-amber-100 flex items-center justify-center">
        <Users className="w-10 h-10 text-amber-500" />
      </div>
      <h2 className="text-xl font-bold text-gray-700">Belum Ada Data Keluarga</h2>
      <p className="text-gray-500 text-center max-w-sm">
        Silakan tambahkan anggota keluarga terlebih dahulu untuk melihat silsilah keluarga.
      </p>
    </div>
  )
}

// ─── Error State ────────────────────────────────────────────────────────────

function TreeErrorState({ error }: { error: Error | null }) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 p-8">
      <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center">
        <X className="w-10 h-10 text-red-500" />
      </div>
      <h2 className="text-xl font-bold text-gray-700">Gagal Memuat Data</h2>
      <p className="text-gray-500 text-center max-w-sm">
        {error?.message || 'Terjadi kesalahan saat memuat data silsilah keluarga.'}
      </p>
    </div>
  )
}

// ─── Demo Data (fallback when API is unavailable) ───────────────────────────

const DEMO_MEMBERS: MemberData[] = [
  { id: 'd1', fullName: 'Kakek Mimin', nickname: 'Kakek', gender: 'male', birthDate: '1940-03-15', isDeceased: true, deathDate: '2010-08-20', profileImage: null, branch: 'Mimin', generation: 1, fatherId: null, motherId: null, adoptionType: null, user: { id: 'u1', name: 'Admin', email: 'admin@keluarga.id', image: null, role: 'admin' } },
  { id: 'd2', fullName: 'Nenek Juniah', nickname: 'Nenek', gender: 'female', birthDate: '1945-07-22', isDeceased: false, deathDate: null, profileImage: null, branch: 'Juniah', generation: 1, fatherId: null, motherId: null, adoptionType: null },
  { id: 'd3', fullName: 'Bapak Ahmad Mimin', nickname: 'Ahmad', gender: 'male', birthDate: '1965-01-10', isDeceased: false, deathDate: null, profileImage: null, branch: 'Mimin', generation: 2, fatherId: 'd1', motherId: 'd2', adoptionType: null, user: { id: 'u2', name: 'Ahmad', email: 'ahmad@keluarga.id', image: null, role: 'admin' } },
  { id: 'd4', fullName: 'Ibu Siti Nurhaliza', nickname: 'Siti', gender: 'female', birthDate: '1970-05-18', isDeceased: false, deathDate: null, profileImage: null, branch: 'Nurhaliza', generation: 2, fatherId: null, motherId: null, adoptionType: null },
  { id: 'd5', fullName: 'Tante Dewi Mimin', nickname: 'Dewi', gender: 'female', birthDate: '1968-11-03', isDeceased: false, deathDate: null, profileImage: null, branch: 'Mimin', generation: 2, fatherId: 'd1', motherId: 'd2', adoptionType: null },
  { id: 'd6', fullName: 'Paman Budi Santoso', nickname: 'Budi', gender: 'male', birthDate: '1966-09-12', isDeceased: false, deathDate: null, profileImage: null, branch: 'Santoso', generation: 2, fatherId: null, motherId: null, adoptionType: null },
  { id: 'd7', fullName: 'Muhammad Rizki', nickname: 'Rizki', gender: 'male', birthDate: '1992-04-05', isDeceased: false, deathDate: null, profileImage: null, branch: 'Mimin', generation: 3, fatherId: 'd3', motherId: 'd4', adoptionType: null },
  { id: 'd8', fullName: 'Aisyah Putri', nickname: 'Aisyah', gender: 'female', birthDate: '1995-08-14', isDeceased: false, deathDate: null, profileImage: null, branch: 'Mimin', generation: 3, fatherId: 'd3', motherId: 'd4', adoptionType: null },
  { id: 'd9', fullName: 'Rina Dewi Santoso', nickname: 'Rina', gender: 'female', birthDate: '1993-06-20', isDeceased: false, deathDate: null, profileImage: null, branch: 'Santoso', generation: 3, fatherId: 'd6', motherId: 'd5', adoptionType: null },
  { id: 'd10', fullName: 'Andi Angkat', nickname: 'Andi', gender: 'male', birthDate: '1997-02-28', isDeceased: false, deathDate: null, profileImage: null, branch: 'Mimin', generation: 3, fatherId: 'd3', motherId: 'd4', adoptionType: 'adopted' },
  { id: 'd11', fullName: 'Pak Tiri Subur', nickname: 'Subur', gender: 'male', birthDate: '1958-12-01', isDeceased: false, deathDate: null, profileImage: null, branch: 'Subur', generation: 2, fatherId: null, motherId: null, adoptionType: null },
  { id: 'd12', fullName: 'Fatimah Step', nickname: 'Fatimah', gender: 'female', birthDate: '1990-10-10', isDeceased: false, deathDate: null, profileImage: null, branch: 'Subur', generation: 3, fatherId: 'd11', motherId: 'd2', adoptionType: 'step' },
]

const DEMO_MARRIAGES: MarriageData[] = [
  {
    id: 'dm1', husbandId: 'd1', wifeId: 'd2', status: 'widowed', marriedDate: '1963-06-15', divorcedDate: null,
    husband: { id: 'd1', fullName: 'Kakek Mimin', nickname: 'Kakek', profileImage: null, gender: 'male' },
    wife: { id: 'd2', fullName: 'Nenek Juniah', nickname: 'Nenek', profileImage: null, gender: 'female' },
    children: [
      { id: 'dpc1', marriageId: 'dm1', childId: 'd3', parentId: 'd1', relation: 'biological', child: { id: 'd3', fullName: 'Bapak Ahmad Mimin', nickname: 'Ahmad', gender: 'male', profileImage: null } },
      { id: 'dpc2', marriageId: 'dm1', childId: 'd5', parentId: 'd1', relation: 'biological', child: { id: 'd5', fullName: 'Tante Dewi Mimin', nickname: 'Dewi', gender: 'female', profileImage: null } },
    ],
  },
  {
    id: 'dm2', husbandId: 'd3', wifeId: 'd4', status: 'married', marriedDate: '1990-12-20', divorcedDate: null,
    husband: { id: 'd3', fullName: 'Bapak Ahmad Mimin', nickname: 'Ahmad', profileImage: null, gender: 'male' },
    wife: { id: 'd4', fullName: 'Ibu Siti Nurhaliza', nickname: 'Siti', profileImage: null, gender: 'female' },
    children: [
      { id: 'dpc3', marriageId: 'dm2', childId: 'd7', parentId: 'd3', relation: 'biological', child: { id: 'd7', fullName: 'Muhammad Rizki', nickname: 'Rizki', gender: 'male', profileImage: null } },
      { id: 'dpc4', marriageId: 'dm2', childId: 'd8', parentId: 'd3', relation: 'biological', child: { id: 'd8', fullName: 'Aisyah Putri', nickname: 'Aisyah', gender: 'female', profileImage: null } },
      { id: 'dpc5', marriageId: 'dm2', childId: 'd10', parentId: 'd3', relation: 'adopted', child: { id: 'd10', fullName: 'Andi Angkat', nickname: 'Andi', gender: 'male', profileImage: null } },
    ],
  },
  {
    id: 'dm3', husbandId: 'd6', wifeId: 'd5', status: 'married', marriedDate: '1991-03-10', divorcedDate: null,
    husband: { id: 'd6', fullName: 'Paman Budi Santoso', nickname: 'Budi', profileImage: null, gender: 'male' },
    wife: { id: 'd5', fullName: 'Tante Dewi Mimin', nickname: 'Dewi', profileImage: null, gender: 'female' },
    children: [
      { id: 'dpc6', marriageId: 'dm3', childId: 'd9', parentId: 'd6', relation: 'biological', child: { id: 'd9', fullName: 'Rina Dewi Santoso', nickname: 'Rina', gender: 'female', profileImage: null } },
    ],
  },
  {
    id: 'dm4', husbandId: 'd11', wifeId: 'd2', status: 'separated', marriedDate: '2012-04-01', divorcedDate: null,
    husband: { id: 'd11', fullName: 'Pak Tiri Subur', nickname: 'Subur', profileImage: null, gender: 'male' },
    wife: { id: 'd2', fullName: 'Nenek Juniah', nickname: 'Nenek', profileImage: null, gender: 'female' },
    children: [
      { id: 'dpc7', marriageId: 'dm4', childId: 'd12', parentId: 'd11', relation: 'step', child: { id: 'd12', fullName: 'Fatimah Step', nickname: 'Fatimah', gender: 'female', profileImage: null } },
    ],
  },
]

// ─── Main Family Tree Component ─────────────────────────────────────────────

export default function FamilyTree() {
  const { members: apiMembers, marriages: apiMarriages, isLoading, isError } = useFamilyData()
  const selectMember = useAppStore((s) => s.selectMember)

  // Use demo data as fallback when API is unavailable (e.g., not authenticated)
  const members = apiMembers.length > 0 ? apiMembers : (isError ? DEMO_MEMBERS : apiMembers)
  const marriages = apiMarriages.length > 0 ? apiMarriages : (isError ? DEMO_MARRIAGES : apiMarriages)
  const isDemoMode = isError && apiMembers.length === 0

  // UI state
  const [searchQuery, setSearchQuery] = useState('')
  const [branchFilter, setBranchFilter] = useState('all')
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Transform state for pan/zoom
  const [transform, setTransform] = useState<Transform>({ x: 0, y: 0, scale: 1 })
  const [isDraggingState, setIsDraggingState] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)
  const lastPos = useRef({ x: 0, y: 0 })
  const lastTouchDist = useRef(0)

  // Get branches for filter
  const branches = useMemo(() => getUniqueBranches(members), [members])

  // Filter members by branch
  const filteredMembers = useMemo(() => {
    if (branchFilter === 'all') return members
    return members.filter((m) => m.branch === branchFilter)
  }, [members, branchFilter])

  // Search matching
  const searchMatches = useMemo(() => searchMembers(filteredMembers, searchQuery), [filteredMembers, searchQuery])

  // Build tree layout
  const treeData = useMemo(
    () => buildFamilyTree(filteredMembers, marriages),
    [filteredMembers, marriages]
  )

  const { nodes, spouseConnections, parentChildConnections } = treeData
  const bounds = useMemo(() => getTreeBounds(nodes), [nodes])

  // ─── Pan & Zoom Handlers ───────────────────────────────────────────────

  const MIN_SCALE = 0.15
  const MAX_SCALE = 3

  const setScale = useCallback((newScale: number) => {
    setTransform((prev) => ({
      ...prev,
      scale: Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale)),
    }))
  }, [])

  const zoomIn = useCallback(() => setScale(transform.scale * 1.2), [transform.scale, setScale])
  const zoomOut = useCallback(() => setScale(transform.scale / 1.2), [transform.scale, setScale])

  const resetView = useCallback(() => {
    setTransform({ x: 0, y: 0, scale: 1 })
  }, [])

  const fitToView = useCallback(() => {
    if (!containerRef.current || nodes.length === 0) return

    const container = containerRef.current.getBoundingClientRect()
    const padding = 80

    const scaleX = (container.width - padding * 2) / (bounds.width + 100)
    const scaleY = (container.height - padding * 2) / (bounds.height + 100)
    const newScale = Math.min(scaleX, scaleY, 1.5)

    const centerX = bounds.minX + bounds.width / 2
    const centerY = bounds.minY + bounds.height / 2

    setTransform({
      x: container.width / 2 - centerX * newScale,
      y: container.height / 2 - centerY * newScale,
      scale: Math.max(MIN_SCALE, newScale),
    })
  }, [bounds, nodes])

  // Mouse wheel zoom
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault()
      const delta = e.deltaY > 0 ? 0.9 : 1.1
      const newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, transform.scale * delta))

      // Zoom towards mouse position
      const rect = containerRef.current?.getBoundingClientRect()
      if (rect) {
        const mouseX = e.clientX - rect.left
        const mouseY = e.clientY - rect.top

        const newX = mouseX - (mouseX - transform.x) * (newScale / transform.scale)
        const newY = mouseY - (mouseY - transform.y) * (newScale / transform.scale)

        setTransform({ x: newX, y: newY, scale: newScale })
      }
    },
    [transform]
  )

  // Mouse drag
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return // only left click
    isDragging.current = true
    setIsDraggingState(true)
    lastPos.current = { x: e.clientX, y: e.clientY }
  }, [])

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging.current) return
      const dx = e.clientX - lastPos.current.x
      const dy = e.clientY - lastPos.current.y
      lastPos.current = { x: e.clientX, y: e.clientY }
      setTransform((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }))
    },
    []
  )

  const handleMouseUp = useCallback(() => {
    isDragging.current = false
    setIsDraggingState(false)
  }, [])

  // Touch handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      isDragging.current = true
      setIsDraggingState(true)
      lastPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
    } else if (e.touches.length === 2) {
      isDragging.current = false
      setIsDraggingState(false)
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      )
      lastTouchDist.current = dist
    }
  }, [])

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length === 1 && isDragging.current) {
        const dx = e.touches[0].clientX - lastPos.current.x
        const dy = e.touches[0].clientY - lastPos.current.y
        lastPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
        setTransform((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }))
      } else if (e.touches.length === 2) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        )
        if (lastTouchDist.current > 0) {
          const scaleDelta = dist / lastTouchDist.current
          const newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, transform.scale * scaleDelta))
          setTransform((prev) => ({ ...prev, scale: newScale }))
        }
        lastTouchDist.current = dist
      }
    },
    [transform.scale]
  )

  const handleTouchEnd = useCallback(() => {
    isDragging.current = false
    setIsDraggingState(false)
    lastTouchDist.current = 0
  }, [])

  // Fullscreen
  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {})
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {})
    }
  }, [])

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  // Export PNG
  const exportPNG = useCallback(async () => {
    if (!canvasRef.current || nodes.length === 0) return

    try {
      // Use html2canvas-like approach via Canvas API
      const canvas = document.createElement('canvas')
      const padding = 40
      canvas.width = bounds.width + padding * 2
      canvas.height = bounds.height + padding * 2
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // White background
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // Draw connection lines
      ctx.strokeStyle = '#94a3b8'
      ctx.lineWidth = 1.5

      parentChildConnections.forEach((pc) => {
        const midY = (pc.parentMidY + pc.childY) / 2
        ctx.beginPath()
        ctx.moveTo(pc.parentMidX + padding, pc.parentMidY + padding)
        ctx.lineTo(pc.parentMidX + padding, midY + padding)
        ctx.lineTo(pc.childX + padding, midY + padding)
        ctx.lineTo(pc.childX + padding, pc.childY + padding)
        ctx.stroke()
      })

      // Draw spouse connections
      spouseConnections.forEach((sc) => {
        ctx.strokeStyle = sc.marriageStatus === 'married' ? '#f43f5e' : '#9ca3af'
        ctx.beginPath()
        ctx.moveTo(sc.x1 + padding, sc.y1 + padding)
        ctx.lineTo(sc.x2 + padding, sc.y2 + padding)
        ctx.stroke()
      })

      // Draw nodes
      nodes.forEach((node) => {
        const x = node.x + padding
        const y = node.y + padding
        const isMale = node.member.gender === 'male'
        const isDeceased = node.member.isDeceased

        // Background
        ctx.fillStyle = isDeceased ? '#f1f5f9' : isMale ? '#fffbeb' : '#fff1f2'
        ctx.strokeStyle = isDeceased ? '#d1d5db' : isMale ? '#fcd34d' : '#fda4af'
        ctx.lineWidth = 2
        roundRect(ctx, x, y, NODE_WIDTH, NODE_HEIGHT, 12)
        ctx.fill()
        ctx.stroke()

        // Name
        ctx.fillStyle = '#1f2937'
        ctx.font = 'bold 11px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(node.member.fullName, x + NODE_WIDTH / 2, y + NODE_HEIGHT / 2 + 4)

        // Birth year
        ctx.fillStyle = '#9ca3af'
        ctx.font = '9px sans-serif'
        ctx.fillText(getBirthYear(node.member.birthDate), x + NODE_WIDTH / 2, y + NODE_HEIGHT / 2 + 18)
      })

      // Download
      const link = document.createElement('a')
      link.download = 'silsilah-keluarga.png'
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (err) {
      console.error('Export PNG error:', err)
    }
  }, [nodes, bounds, spouseConnections, parentChildConnections])

  // Export PDF (simple approach - export as PNG and open in new tab for printing)
  const exportPDF = useCallback(async () => {
    // For a real PDF, we'd need a library. For now, use print dialog
    window.print()
  }, [])

  // Auto-fit on first load
  useEffect(() => {
    if (nodes.length > 0 && transform.x === 0 && transform.y === 0 && transform.scale === 1) {
      // Small delay to let container render
      const timer = setTimeout(fitToView, 100)
      return () => clearTimeout(timer)
    }
  }, [nodes.length, fitToView, transform])

  // ─── Render ────────────────────────────────────────────────────────────

  if (isLoading) return <TreeLoadingSkeleton />
  if (nodes.length === 0 && !isLoading) return <TreeEmptyState />

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-[500px] bg-gradient-to-br from-amber-50/50 via-white to-rose-50/50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 overflow-hidden select-none"
      style={{ cursor: isDraggingState ? 'grabbing' : 'grab' }}
    >
      {/* Demo mode banner */}
      {isDemoMode && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30">
          <Badge variant="outline" className="bg-amber-50 border-amber-300 text-amber-700 text-xs px-3 py-1 shadow-sm">
            📋 Mode Demo — Menampilkan data contoh
          </Badge>
        </div>
      )}

      {/* Controls */}
      <TreeControls
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        branchFilter={branchFilter}
        setBranchFilter={setBranchFilter}
        branches={branches}
        transform={transform}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onReset={resetView}
        onFitToView={fitToView}
        onFullscreen={toggleFullscreen}
        isFullscreen={isFullscreen}
        onExportPNG={exportPNG}
        onExportPDF={exportPDF}
        memberCount={filteredMembers.length}
      />

      {/* Canvas */}
      <div
        className="absolute inset-0"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          ref={canvasRef}
          className="origin-top-left"
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
            width: bounds.width + 200,
            height: bounds.height + 200,
            transition: isDraggingState ? 'none' : 'transform 0.1s ease-out',
          }}
        >
          {/* Padding offset for tree content */}
          <div style={{ paddingLeft: 60, paddingTop: 80 }}>
            {/* Connection Lines */}
            <ConnectionLines
              spouseConnections={spouseConnections}
              parentChildConnections={parentChildConnections}
              scale={transform.scale}
            />

            {/* Member Nodes */}
            {nodes.map((node) => (
              <MemberNode
                key={node.id}
                node={node}
                isHighlighted={false}
                isSearchMatch={searchMatches.has(node.id)}
                onClick={() => selectMember(node.member.id)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Mobile controls */}
      <MobileControls
        transform={transform}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onFitToView={fitToView}
        onFullscreen={toggleFullscreen}
        isFullscreen={isFullscreen}
      />

      {/* Legend */}
      <div className="absolute bottom-3 right-3 z-10 hidden sm:block">
        <Card className="p-3 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm border-gray-200 shadow-sm">
          <p className="text-[10px] font-semibold text-gray-500 mb-2">Keterangan</p>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <div className="w-4 h-3 rounded bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200" />
              <span className="text-[10px] text-gray-600">Laki-laki</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-3 rounded bg-gradient-to-br from-rose-50 to-pink-50 border border-rose-200" />
              <span className="text-[10px] text-gray-600">Perempuan</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-3 rounded bg-gradient-to-br from-gray-50 to-slate-100 border border-gray-300" />
              <span className="text-[10px] text-gray-600">Almarhum/ah</span>
            </div>
            <div className="flex items-center gap-2">
              <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
              <span className="text-[10px] text-gray-600">Menikah</span>
            </div>
            <div className="flex items-center gap-2">
              <Crown className="w-3 h-3 text-amber-500" />
              <span className="text-[10px] text-gray-600">Admin</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Generation labels */}
      {nodes.length > 0 && (
        <div
          className="absolute top-0 left-0 z-10 pointer-events-none"
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
            transformOrigin: 'top left',
          }}
        >
          {/* We'll show generation indicators on the left side */}
          {Array.from(new Set(nodes.map((n) => n.generation)))
            .sort((a, b) => a - b)
            .map((gen) => {
              const genNodes = nodes.filter((n) => n.generation === gen)
              const minY = Math.min(...genNodes.map((n) => n.y))
              return (
                <div
                  key={gen}
                  className="absolute flex items-center justify-center"
                  style={{
                    left: -50,
                    top: minY + 80,
                    transform: 'translateY(-50%)',
                  }}
                >
                  <span className="text-[10px] font-bold text-amber-400/60 whitespace-nowrap">
                    Gen {gen + 1}
                  </span>
                </div>
              )
            })}
        </div>
      )}
    </div>
  )
}

// Helper for canvas rounded rectangles
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}
