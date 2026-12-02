'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Problem, TopoMarker, CragRegion } from '@/lib/mock-data'
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Mountain,
  Layers,
  Compass,
  Hand,
  Anchor,
  ThumbsUp,
  Video,
  AlertCircle,
  Plus,
  ExternalLink,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Share2,
  CheckCircle2,
  MapPin,
  Wrench,
  Calendar,
  UserCheck,
  Youtube,
  Eye,
  EyeOff,
  Copy,
  Check,
  X,
  Navigation,
  ArrowDownToLine,
  Backpack,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Heart,
} from 'lucide-react'
import { useTheme } from '@/lib/theme-context'
import { useAuth } from '@/lib/auth-context'
import { isInWishlist, toggleWishlist } from '@/lib/wishlist-store'
import {
  isUserCheckedInAtCrag,
  checkInUserAtCrag,
  checkOutUserFromCrag,
  getCragCheckInCount,
} from '@/lib/crag-checkin-store'
import {
  getGradeEquivalence,
  getProblemPhotos,
  getDefaultRequiredEquipment,
  getDefaultDescendingDetails,
  getDefaultApproachingDetails,
  getDefaultBoltUpdateInfo,
} from '@/lib/problem-helpers'
import { QRCodeSVG } from 'qrcode.react'
import Pictogram from '@/components/common/Pictogram'

interface TopoCanvasProps {
  problem: Problem
  imageUrl: string
  region?: CragRegion
  sectorName?: string
  onFilterBySetter?: (setterName: string) => void
  onLogAscent?: () => void
  onSetNewRoute?: () => void
}

const markerStyle: Record<string, { bg: string; text: string; glow: string; label: string }> = {
  S: { bg: '#CCFF00', text: '#12161A', glow: 'rgba(204,255,0,0.6)', label: 'START' },
  B: { bg: '#94A3B8', text: '#0F172A', glow: 'rgba(148,163,184,0.6)', label: 'HANGER' },
  H: { bg: '#06B6D4', text: '#12161A', glow: 'rgba(6,182,212,0.6)', label: 'HAND HOLD' },
  Z: { bg: '#FE7733', text: '#FFFFFF', glow: 'rgba(254,119,51,0.6)', label: 'CRUX' },
  P: { bg: '#FF6B00', text: '#FFFFFF', glow: 'rgba(255,107,0,0.6)', label: 'PITCH' },
  T: { bg: '#EF4444', text: '#FFFFFF', glow: 'rgba(239,68,68,0.6)', label: 'TOP' },
}

function HangerSymbol() {
  return (
    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.4">
      <circle cx="12" cy="7" r="2.2" fill="currentColor" />
      <path d="M8 8 C8 4 16 4 16 8 C16 11 19 14 19 17 C19 20 16 21 12 21 C8 21 5 20 5 17 C5 14 8 11 8 8 Z" fill="none" />
      <circle cx="12" cy="16" r="2" fill="none" />
    </svg>
  )
}

function TopoMarkerPin({
  marker,
  index,
  isMultiPitch,
  totalMarkers,
  isLeadRoute,
}: {
  marker: TopoMarker
  index: number
  isMultiPitch: boolean
  totalMarkers: number
  isLeadRoute?: boolean
}) {
  const isRopedRoute = Boolean(isLeadRoute || isMultiPitch)
  const isHanger =
    isRopedRoute &&
    (marker.type === 'B' ||
      marker.type === 'H' ||
      (marker.type !== 'S' && marker.type !== 'T' && marker.type !== 'P' && marker.type !== 'Z'))

  const boulderHoldStyle = { bg: '#06B6D4', text: '#12161A', glow: 'rgba(6,182,212,0.6)', label: 'HAND HOLD' }
  const style = isHanger
    ? markerStyle.B
    : !isRopedRoute && (marker.type === 'B' || marker.type === 'H')
    ? boulderHoldStyle
    : markerStyle[marker.type] || boulderHoldStyle

  const displayLabel =
    marker.label ||
    (isMultiPitch && marker.type === 'P'
      ? `P${index}`
      : isMultiPitch && marker.type === 'T'
      ? 'TOP'
      : !isRopedRoute && marker.type === 'B'
      ? `H${index}`
      : marker.type)

  const tooltipLabel = isMultiPitch
    ? marker.type === 'S'
      ? 'Base / Start P1'
      : marker.type === 'T'
      ? `Summit / Top Out (P${totalMarkers - 1})`
      : isHanger
      ? `Bolt Hanger #${index}`
      : `Belay Station ${displayLabel} (Anchor)`
    : isHanger
    ? `Bolt Hanger #${index} (Quickdraw Clip)`
    : `${style.label} (${marker.x.toFixed(0)}%, ${marker.y.toFixed(0)}%)`

  return (
    <motion.div
      className="absolute flex flex-col items-center cursor-pointer group"
      style={{
        left: `${marker.x}%`,
        top: `${marker.y}%`,
        transform: 'translate(-50%, -50%)',
        zIndex: 25,
      }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: index * 0.08, type: 'spring', stiffness: 300, damping: 20 }}
      whileHover={{ scale: 1.25 }}
      whileTap={{ scale: 0.95 }}
    >
      {/* Tooltip on Hover */}
      <div className="absolute -top-8 opacity-0 group-hover:opacity-100 transition-opacity bg-black/90 border border-white/20 text-chalk text-[9px] font-mono px-2 py-0.5 rounded-lg pointer-events-none whitespace-nowrap shadow-2xl z-30">
        {tooltipLabel}
      </div>

      <div
        className={`rounded-full flex items-center justify-center font-black shadow-lg border-2 border-white/40 transition-all ${
          isMultiPitch && marker.type === 'P'
            ? 'w-8 h-8 md:w-9 md:h-9 text-xs md:text-sm font-mono'
            : 'w-7 h-7 md:w-8 md:h-8 text-xs md:text-sm'
        }`}
        style={{
          backgroundColor: style.bg,
          color: style.text,
          boxShadow: `0 0 16px ${style.glow}`,
        }}
      >
        {isHanger ? <HangerSymbol /> : displayLabel}
      </div>
      {/* Anchor line pin */}
      <div
        className="w-px h-3 md:h-4"
        style={{ backgroundColor: style.bg + '90' }}
      />
      <div
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: style.bg }}
      />
    </motion.div>
  )
}

export default function TopoCanvas({
  problem,
  imageUrl,
  region,
  sectorName,
  onFilterBySetter,
  onLogAscent,
  onSetNewRoute,
}: TopoCanvasProps) {
  const { theme } = useTheme()
  const { user } = useAuth()
  const isSandstone = theme === 'sandstone'
  const [scale, setScale] = useState(1)
  const [activePitch, setActivePitch] = useState<number | null>(null)
  const [showTopo, setShowTopo] = useState(true)
  const [showShareModal, setShowShareModal] = useState(false)
  const [showSetterModal, setShowSetterModal] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const categorizedPhotos = getProblemPhotos(problem, imageUrl)
  const allImages = categorizedPhotos.map((p) => p.url)
  const [photoIndex, setPhotoIndex] = useState(0)
  const activePhotoObj = categorizedPhotos[photoIndex] || categorizedPhotos[0]
  const activeImage = activePhotoObj?.url || problem.imageUrl || imageUrl

  const selectPhotoIndex = (idx: number) => {
    setPhotoIndex(idx)
    if (idx === 0) {
      setShowTopo(true)
    } else {
      setShowTopo(false)
    }
  }

  useEffect(() => {
    setPhotoIndex(0)
    setActivePitch(null)
    setScale(1)
    setShowTopo(true)
  }, [problem.id])

  const [wishlisted, setWishlisted] = useState(false)
  useEffect(() => {
    setWishlisted(isInWishlist(problem.id))
    const handleUpdate = () => setWishlisted(isInWishlist(problem.id))
    window.addEventListener('wishlist-updated', handleUpdate)
    return () => window.removeEventListener('wishlist-updated', handleUpdate)
  }, [problem.id])

  const cragId = region?.id || `crag-${problem.id}`
  const cragDisplayName = region?.name || sectorName || 'Climbing Crag'
  const [isCheckedIn, setIsCheckedIn] = useState(false)
  const [checkInCount, setCheckInCount] = useState(0)
  const [checkInToast, setCheckInToast] = useState<string | null>(null)

  useEffect(() => {
    setIsCheckedIn(isUserCheckedInAtCrag(cragId, user?.id || 'user-1'))
    setCheckInCount(getCragCheckInCount(cragId))
  }, [cragId, user?.id])

  const handleToggleCheckIn = () => {
    if (isCheckedIn) {
      checkOutUserFromCrag(cragId, user?.id || 'user-1')
      setIsCheckedIn(false)
      setCheckInCount((prev) => Math.max(0, prev - 1))
      setCheckInToast(`Checked out from ${cragDisplayName}. Stay safe on your descent!`)
    } else {
      checkInUserAtCrag(
        cragId,
        cragDisplayName,
        user?.id || 'user-1',
        user?.name || 'Ahmad Rizki Nugraha'
      )
      setIsCheckedIn(true)
      setCheckInCount((prev) => prev + 1)
      setCheckInToast(`Checked in at ${cragDisplayName}! Have an epic & safe session on ${problem.name}.`)
    }
    setTimeout(() => setCheckInToast(null), 3500)
  }

  const handleToggleWishlist = () => {
    const updated = toggleWishlist({
      id: problem.id,
      type: 'problem',
      title: problem.name,
      subtitle: `${problem.grade} · ${problem.discipline || 'Bouldering'}`,
      image: activeImage,
      location: sectorName || region?.name || (problem as any).sectorName || 'Crag',
      grade: problem.grade,
      discipline: problem.discipline,
    })
    setWishlisted(updated)
  }

  const isMultiPitch = problem.discipline === 'multipitch'
  const isSport = problem.discipline === 'sport'
  const lineColor = isMultiPitch ? '#FF6B00' : isSport ? '#CCFF00' : '#06B6D4'
  const glowColor = isMultiPitch
    ? 'rgba(255,107,0,0.75)'
    : isSport
    ? 'rgba(204,255,0,0.7)'
    : 'rgba(6,182,212,0.7)'

  const category =
    problem.category ||
    (problem.discipline === 'sport' || problem.discipline === 'lead'
      ? 'lead'
      : problem.discipline === 'multipitch' || problem.discipline === 'trad'
      ? 'trad'
      : 'boulder')

  const normalizedCategory: 'boulder' | 'lead' | 'trad' =
    category === 'lead' || category === 'trad' ? category : 'boulder'

  const gradeEq = getGradeEquivalence(problem.grade, problem.fontGrade)
  const boltInfo = getDefaultBoltUpdateInfo(normalizedCategory, problem)
  const descendingInfo = getDefaultDescendingDetails(normalizedCategory, problem)
  const approachInfo = getDefaultApproachingDetails(problem, region)
  const requiredEquipment = getDefaultRequiredEquipment(normalizedCategory, problem)
  const yearSetDisplay = problem.yearSet || problem.faDate?.match(/\d{4}/)?.[0] || '2021'

  const etiquette = problem.climbingEtiquette || region?.climbingEtiquette || {
    governmentRegulations: [
      'Register at the local forestry / tourism counter and pay official crag retribution.',
      'Obtain necessary climbing permits for multi-pitch walls or conservation zones.',
    ],
    localNorms: [
      'Greet local residents & village caretakers politely; respect nearby prayer hours and village access paths.',
      'Park only at official community parking spots and support local basecamp stalls.',
    ],
    environmentalRules: [
      'Strict Leave No Trace: carry out all trash, food wrappers, tape, and micro-litter.',
      'Brush off excessive white chalk tick marks after sending and keep music at low volume.',
    ],
  }

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/beta?problem=${encodeURIComponent(problem.id)}`
      : `https://jalur.world/beta?problem=${encodeURIComponent(problem.id)}`
  const shareText = `Check out "${problem.name}" (${problem.grade}${
    gradeEq.font ? ` / ${gradeEq.font}` : ''
  }) at ${cragDisplayName} on Jalur!`

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2500)
    } catch {
      // Fallback ignored
    }
  }

  const heightDisplay = problem.height || problem.pitchLength || problem.totalHeight || (category === 'boulder' ? '4.0m' : '22m')

  const isBoulder = category === 'boulder' || problem.discipline === 'bouldering'

  const holdsCountDisplay =
    problem.holdsCount !== undefined
      ? problem.holdsCount
      : problem.markers && problem.markers.length > 0
      ? problem.markers.length
      : undefined

  const holdDetailsDisplay =
    problem.holdDetails ||
    (() => {
      if (problem.markers && problem.markers.length > 0) {
        const startCount = problem.markers.filter((m) => m.type === 'S').length
        const topCount = problem.markers.filter((m) => m.type === 'T').length
        const cruxCount = problem.markers.filter((m) => m.type === 'Z').length
        const handCount = problem.markers.filter((m) => m.type === 'H' || m.type === 'B').length
        const parts: string[] = []
        if (startCount > 0) parts.push(`${startCount} Start hold`)
        if (handCount > 0) parts.push(`${handCount} ${isBoulder ? 'Hand hold' : 'Protection point'}`)
        if (cruxCount > 0) parts.push(`${cruxCount} Crux hold`)
        if (topCount > 0) parts.push(`${topCount} Top-out finish`)
        if (parts.length > 0) return parts.join(', ')
      }
      return isBoulder
        ? 'Jalur boulder alami dengan susunan pegangan yang dipetakan pada topo.'
        : 'Jalur panjat dengan titik pengaman dan pegangan alami menuju anchor.'
    })()

  const isLeadOrTrad = category === 'lead' || category === 'trad' || problem.discipline === 'sport' || problem.discipline === 'multipitch'
  const anchorCountDisplay =
    problem.anchorCount ||
    problem.boltCount ||
    (problem.markers && problem.markers.length > 0
      ? problem.markers.filter((m) => m.type === 'B' || m.type === 'H').length || (isLeadOrTrad ? 9 : undefined)
      : isLeadOrTrad
      ? 9
      : undefined)
  const anchorTypeDisplay = problem.anchorType || (isLeadOrTrad ? 'Double Ring Stainless Chain Anchor' : 'N/A (Bouldering Crashpad landing)')
  const totalVotes = (problem.gradeVotes || []).reduce((acc, v) => acc + v.votes, 0)

  // Full SVG line connecting all markers
  const svgPathD =
    problem.markers.length >= 2
      ? problem.markers.reduce((acc, m, idx) => {
          return idx === 0 ? `M ${m.x} ${m.y}` : `${acc} L ${m.x} ${m.y}`
        }, '')
      : ''

  // Pitch detail for the currently selected pitch
  const activePitchDetail =
    isMultiPitch && activePitch && problem.pitchBreakdown
      ? problem.pitchBreakdown.find((p) => p.pitchNumber === activePitch)
      : null

  const handleZoomIn = () => {
    setScale((s) => Math.min(Number((s + 0.5).toFixed(1)), 3))
  }

  const handleZoomOut = () => {
    setScale((s) => Math.max(Number((s - 0.5).toFixed(1)), 1))
  }

  const handleResetZoom = () => {
    setScale(1)
  }

  const handleDoubleTap = () => {
    setScale((s) => (s > 1 ? 1 : 2))
  }

  return (
    <div className="space-y-3">
      {/* ============================================================ */}
      {/* 1. PHOTO CANVAS AREA (Full Frame)                            */}
      {/* ============================================================ */}
      <div
        ref={containerRef}
        onDoubleClick={handleDoubleTap}
        className={`relative w-full overflow-hidden rounded-none md:rounded-2xl h-[56vh] sm:h-[500px] md:h-[560px] lg:h-[620px] border-y md:border transition-colors select-none ${
          isSandstone
            ? 'bg-[#1a1815]/10 border-[#1a1815]/20'
            : 'bg-black border-white/10'
        } ${scale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}`}
      >
        {/* Pan and Zoom Layer */}
        <motion.div
          drag={scale > 1}
          dragConstraints={{
            left: -240 * (scale - 1),
            right: 240 * (scale - 1),
            top: -340 * (scale - 1),
            bottom: 340 * (scale - 1),
          }}
          dragElastic={0.1}
          dragMomentum={false}
          animate={{
            scale,
            x: scale === 1 ? 0 : undefined,
            y: scale === 1 ? 0 : undefined,
          }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className={`absolute inset-0 w-full h-full origin-center ${
            scale > 1 ? 'touch-none cursor-grab active:cursor-grabbing' : 'cursor-default'
          }`}
        >
          {/* Topo Cliff Photo — Full frame */}
          <div
            className="absolute inset-0 bg-cover bg-center w-full h-full transition-all duration-300"
            style={{
              backgroundImage: `url(${activeImage})`,
            }}
          />

          {/* CONNECTED TOPO VECTOR PATH (SVG) — PURE SOLID WHITE LINE (NO DASH) */}
          {showTopo && svgPathD && (
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {/* Clean solid pure white line */}
              <path
                d={svgPathD}
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                style={{ filter: 'drop-shadow(0 0 4px rgba(0,0,0,0.9))' }}
              />

              {/* MULTI PITCH: Highlighted active pitch segment */}
              {isMultiPitch && activePitch && problem.markers.length >= 2 && (
                (() => {
                  const segIdx = activePitch - 1
                  const m1 = problem.markers[segIdx]
                  const m2 = problem.markers[segIdx + 1]
                  if (!m1 || !m2) return null
                  const highlightD = `M ${m1.x} ${m1.y} L ${m2.x} ${m2.y}`
                  return (
                    <g>
                      <path
                        d={highlightD}
                        stroke="#FFFFFF"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        fill="none"
                        style={{ filter: 'drop-shadow(0 0 6px rgba(0,0,0,0.9))' }}
                      />
                    </g>
                  )
                })()
              )}
            </svg>
          )}

          {/* MULTI PITCH: Visual Pitch Labels along the route segments */}
          {showTopo && isMultiPitch && problem.markers.length >= 2 && (
            <div className="absolute inset-0 w-full h-full pointer-events-none">
              {problem.markers.slice(0, -1).map((m, idx) => {
                const nextM = problem.markers[idx + 1]
                const pitchNum = idx + 1
                const midX = (m.x + nextM.x) / 2
                const midY = (m.y + nextM.y) / 2
                const pitchDetail = problem.pitchBreakdown?.[idx]
                const isSelected = activePitch === pitchNum
                const offsetX = midX > 50 ? -12 : 12

                return (
                  <div
                    key={`pitch-badge-${pitchNum}`}
                    style={{
                      left: `${Math.min(86, Math.max(14, midX + offsetX))}%`,
                      top: `${midY}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className="absolute pointer-events-auto z-20"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setActivePitch(isSelected ? null : pitchNum)
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl cursor-pointer transition-all backdrop-blur-md shadow-2xl ${
                        isSelected
                          ? 'bg-project text-white border-2 border-white scale-110 shadow-[0_0_18px_rgba(255,107,0,0.85)] font-bold'
                          : 'bg-black/85 border border-project/60 text-chalk hover:border-project hover:bg-black/95 hover:scale-105'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isSelected ? 'bg-white animate-ping' : 'bg-project'
                        }`}
                      />
                      <span className="font-mono font-black text-xs text-project">
                        Pitch {pitchNum}
                      </span>
                      {pitchDetail && (
                        <span className="font-mono text-[10px] text-chalk/90 font-medium">
                          · {pitchDetail.grade}{' '}
                          <span className="text-slate-ash font-normal">({pitchDetail.length})</span>
                        </span>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {/* Vector Markers / Pins (Start, Belay Stations P1-P3, Top, Bolt Hangers) */}
          {showTopo && (
            <div className="absolute inset-0 w-full h-full">
              {problem.markers.map((marker, idx) => (
                <TopoMarkerPin
                  key={marker.id}
                  marker={marker}
                  index={idx}
                  isMultiPitch={isMultiPitch}
                  totalMarkers={problem.markers.length}
                  isLeadRoute={isLeadOrTrad}
                />
              ))}
            </div>
          )}
        </motion.div>

        {/* Active Categorized Photo Pill Overlay */}
        {activePhotoObj && (
          <div className="absolute bottom-3 left-3 z-20 max-w-[65%] sm:max-w-xs px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white truncate shadow-md pointer-events-none">
            {activePhotoObj.label}
          </div>
        )}

        {/* SLIDESHOW NAVIGATION ARROWS & INDICATOR */}
        {allImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                const nextIdx = photoIndex > 0 ? photoIndex - 1 : allImages.length - 1
                selectPhotoIndex(nextIdx)
              }}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center z-30 transition-all border border-white/20 shadow-lg cursor-pointer"
              title="Previous photo"
            >
              <ChevronLeftIcon size={18} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                const nextIdx = photoIndex < allImages.length - 1 ? photoIndex + 1 : 0
                selectPhotoIndex(nextIdx)
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center z-30 transition-all border border-white/20 shadow-lg cursor-pointer"
              title="Next photo"
            >
              <ChevronRightIcon size={18} />
            </button>
            <div className="absolute bottom-3 right-3 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md z-30 border border-white/20 text-[11px] text-white font-mono shadow-md">
              <span>{photoIndex + 1} / {allImages.length}</span>
            </div>
          </>
        )}

        {/* MULTI PITCH: Top Pitch Navigator Bar */}
        {isMultiPitch && problem.pitchBreakdown && problem.pitchBreakdown.length > 0 && (
          <div className="absolute top-3 left-3 right-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar z-30 pb-1">
            <button
              onClick={() => setActivePitch(null)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-mono transition-all flex-shrink-0 backdrop-blur-md ${
                activePitch === null
                  ? 'bg-project text-white font-bold shadow-lg border border-white/40'
                  : 'bg-black/75 text-slate-ash hover:text-chalk border border-white/10'
              }`}
            >
              All Pitches ({problem.pitchBreakdown.length}P)
            </button>
            {problem.pitchBreakdown.map((p) => {
              const isSelected = activePitch === p.pitchNumber
              return (
                <button
                  key={p.pitchNumber}
                  onClick={() => setActivePitch(isSelected ? null : p.pitchNumber)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-mono flex items-center gap-1.5 transition-all flex-shrink-0 backdrop-blur-md ${
                    isSelected
                      ? 'bg-project text-white font-bold shadow-lg border border-white/40 scale-105'
                      : 'bg-black/75 text-chalk/90 hover:text-chalk border border-white/10'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-white' : 'bg-project'
                    }`}
                  />
                  <span className="font-bold text-project">P{p.pitchNumber}</span>
                  <span className="text-slate-ash">·</span>
                  <span>{p.grade}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* CATEGORIZED DYNAMIC PHOTOS SWITCHER (4 ROUTE DOCUMENTATION VIEWS) */}
      {/* ============================================================ */}
      <div className="mx-4 md:mx-0 space-y-2">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {categorizedPhotos.map((photo, idx) => {
            const active = photoIndex === idx
            return (
              <button
                key={photo.label}
                type="button"
                onClick={() => selectPhotoIndex(idx)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all border flex-shrink-0 ${
                  active
                    ? 'bg-[#FF6B00] text-white border-[#FF6B00] shadow-sm'
                    : isSandstone
                    ? 'bg-black/5 border-[#1a1815]/15 text-[#1a1815]/80 hover:border-[#FF6B00]/50'
                    : 'bg-white/5 border-white/10 text-chalk/80 hover:border-[#FF6B00]/50'
                }`}
              >
                {photo.label}
              </button>
            )
          })}
        </div>
        {activePhotoObj?.caption && (
          <p
            className={`text-[11px] px-3 py-1.5 rounded-xl border leading-relaxed ${
              isSandstone
                ? 'bg-[#1a1815]/5 border-[#1a1815]/10 text-[#1a1815]/80'
                : 'bg-white/[0.03] border-white/10 text-slate-ash'
            }`}
          >
            <span className="font-bold text-[#FF6B00] mr-1">{activePhotoObj.label}:</span>
            {activePhotoObj.caption}
          </p>
        )}
      </div>

      {/* ============================================================ */}
      {/* PHOTO CONTROLS TOOLBAR (TOPO CTA, ZOOM, CHECK IN, WISHLIST, SHARE) */}
      {/* ============================================================ */}
      <div className="flex items-center justify-between px-4 md:px-0 py-1 gap-2 flex-wrap">
        {/* Zoom Controls Outside Photo + Topo Toggle CTA */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-black/30 dark:bg-white/5 p-1 rounded-xl border border-white/10 shadow-sm">
            <button
              onClick={handleZoomOut}
              disabled={scale <= 1}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-transparent flex items-center justify-center text-white transition-all"
              title="Zoom Out (-)"
              aria-label="Zoom Out"
            >
              <ZoomOut size={14} />
            </button>
            <button
              onClick={handleResetZoom}
              className="px-2 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-[10px] font-mono font-bold text-white transition-all"
              title="Reset Zoom (1.0x)"
            >
              {scale.toFixed(1)}x
            </button>
            <button
              onClick={handleZoomIn}
              disabled={scale >= 3}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-transparent flex items-center justify-center text-white transition-all"
              title="Zoom In (+)"
              aria-label="Zoom In"
            >
              <ZoomIn size={14} />
            </button>
            {scale > 1 && (
              <button
                onClick={handleResetZoom}
                className="w-7 h-7 rounded-lg bg-[#FF6B00]/20 hover:bg-[#FF6B00]/30 text-[#FF6B00] flex items-center justify-center transition-all"
                title="Reset Zoom"
              >
                <RotateCcw size={12} />
              </button>
            )}
          </div>

          {/* Topo Overlay Toggle CTA Button */}
          <button
            type="button"
            onClick={() => setShowTopo((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              showTopo
                ? isSandstone
                  ? 'bg-[#1a1815] text-white border-[#1a1815]'
                  : 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50'
                : isSandstone
                ? 'bg-black/5 text-[#1a1815]/75 border-[#1a1815]/20 hover:bg-black/10'
                : 'bg-white/5 text-slate-ash border-white/15 hover:text-chalk'
            }`}
            title="Toggle Topo Markings (Start, Pitch/Hanger, Top)"
          >
            {showTopo ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>{showTopo ? 'Topo: ON' : 'Topo: OFF'}</span>
            <span className="text-[10px] font-mono opacity-75">
              ({isMultiPitch ? 'S·P·T' : isSport ? 'S·H·T' : 'S·Z·T'})
            </span>
          </button>
        </div>

        {/* Action CTAs: Check In Crags, Save to Wishlist, Share Link */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Check In Crags CTA Button */}
          <button
            type="button"
            onClick={handleToggleCheckIn}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              isCheckedIn
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                : isSandstone
                ? 'bg-[#059669]/10 text-[#047857] border-[#059669]/30 hover:bg-[#059669]/20'
                : 'bg-emerald-500/10 text-emerald-300 border-emerald-400/30 hover:bg-emerald-500/20'
            }`}
          >
            {isCheckedIn ? <CheckCircle2 size={14} /> : <MapPin size={14} />}
            <span>{isCheckedIn ? 'Checked In' : 'Check In Crag'}</span>
            {checkInCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-black/25 text-[10px] font-mono">
                {checkInCount}
              </span>
            )}
          </button>

          {/* Save to Wishlist Button */}
          <button
            type="button"
            onClick={handleToggleWishlist}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              wishlisted
                ? 'bg-[#F90657]/15 border-[#F90657] text-[#F90657]'
                : isSandstone
                ? 'border-[#1a1815]/20 text-[#1a1815] hover:border-[#F90657] hover:text-[#F90657]'
                : 'border-white/15 text-white hover:border-[#F90657] hover:text-[#F90657]'
            }`}
            title={wishlisted ? "Remove from Wishlist" : "Save to Wishlist"}
          >
            <Pictogram
              name={wishlisted ? "wishlisted" : "wishlist"}
              size={14}
              className={wishlisted ? "text-[#F90657]" : "text-current"}
            />
            <span>{wishlisted ? 'Wishlisted' : 'Wishlist'}</span>
          </button>

          {/* Share Link CTA Button */}
          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              isSandstone
                ? 'border-[#1a1815]/25 text-[#1a1815] hover:bg-[#1a1815]/10'
                : 'border-white/20 text-chalk hover:bg-white/10'
            }`}
          >
            <Share2 size={14} />
            <span>Share</span>
          </button>
        </div>
      </div>

      {/* Check-In Confirmation Toast */}
      {checkInToast && (
        <div className="mx-4 md:mx-0 px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 size={15} className="flex-shrink-0" />
          <span>{checkInToast}</span>
        </div>
      )}

      {/* ============================================================ */}
      {/* 2. ROUTE DETAILS & TOPO LEGEND (OUTSIDE / BELOW PHOTO BOX)    */}
      {/* ============================================================ */}
      <div
        className={`mx-4 md:mx-0 p-4 rounded-2xl border space-y-3 transition-colors ${
          isSandstone
            ? 'bg-transparent border-[#1a1815]/20 text-[#1a1815]'
            : 'bg-transparent border-white/10 text-chalk'
        }`}
      >
        {/* Header: Name, Grade & Discipline */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              {/* Discipline Tag */}
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-mono px-2.5 py-0.5 rounded-full border font-bold uppercase ${
                  isSandstone
                    ? 'border-[#1a1815]/30 text-[#1a1815]'
                    : isSport
                    ? 'border-lime/40 text-lime'
                    : isMultiPitch
                    ? 'border-project/40 text-project'
                    : 'border-cyan-climb/40 text-cyan-climb'
                }`}
              >
                {isSport && <Mountain size={11} />}
                {isMultiPitch && <Layers size={11} />}
                {!isSport && !isMultiPitch && <Compass size={11} />}
                <span>
                  {isMultiPitch
                    ? `MULTI PITCH (${problem.totalPitches || 4} PITCHES)`
                    : isSport
                    ? 'SPORT CLIMBING'
                    : 'BOULDERING'}
                </span>
              </span>

              {problem.startType && !isMultiPitch && (
                <span
                  className={`text-[10px] font-light px-2 py-0.5 rounded-full border ${
                    isSandstone
                      ? 'border-[#1a1815]/20 text-[#1a1815]/70'
                      : 'border-white/10 text-slate-ash'
                  }`}
                >
                  {problem.startType}
                </span>
              )}

              {/* Static Year of Route Setted Badge */}
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                  isSandstone
                    ? 'border-[#1a1815]/20 text-[#1a1815]/80'
                    : 'border-white/15 text-chalk/80'
                }`}
              >
                <Calendar size={10} />
                <span>Set {yearSetDisplay}</span>
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-black tracking-tight leading-tight">
              {problem.name}
            </h1>

            {/* Route Setters CTA Button + Static Year Set */}
            <div className="flex items-center gap-2 flex-wrap mt-1.5">
              <button
                type="button"
                onClick={() => setShowSetterModal(true)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all border ${
                  isSandstone
                    ? 'bg-black/5 border-[#1a1815]/20 text-[#1a1815] hover:border-[#FF6B00] hover:text-[#FF6B00]'
                    : 'bg-white/5 border-white/15 text-chalk hover:border-[#FF6B00] hover:text-[#FF6B00]'
                }`}
                title="View Route Setter Info & Filter Routes"
              >
                <UserCheck size={13} className="text-[#FF6B00]" />
                <span>Route Setter: {problem.fa}</span>
                <ChevronRightIcon size={12} className="opacity-60" />
              </button>
              <span
                className={`text-[11px] font-mono ${
                  isSandstone ? 'text-[#1a1815]/70' : 'text-slate-ash'
                }`}
              >
                Year Set: <strong className="font-bold">{yearSetDisplay}</strong> ({problem.faDate})
              </span>
            </div>
          </div>

          {/* Grade Badge */}
          <div
            className={`flex flex-col items-end px-3 py-1.5 rounded-xl border flex-shrink-0 ${
              isSandstone
                ? 'border-[#1a1815]/30 text-[#1a1815]'
                : 'border-lime/40 text-lime'
            }`}
          >
            <span className="text-xl md:text-2xl font-black font-mono leading-none">
              {problem.grade}
            </span>
            <span
              className={`text-[10px] font-bold font-mono ${
                isSandstone ? 'text-[#1a1815]/70' : 'text-slate-ash'
              }`}
            >
              {gradeEq.font || problem.fontGrade}
            </span>
          </div>
        </div>

        {/* Grade Conversion Table — tailored per discipline */}
        <div
          className={`p-3 rounded-xl border ${
            isSandstone
              ? 'bg-[#1a1815]/5 border-[#1a1815]/10'
              : 'bg-granite/60 border-white/10'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <span
              className={`text-[10px] font-bold uppercase tracking-widest ${
                isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'
              }`}
            >
              {isSport || isMultiPitch ? 'Rope Grade Conversion' : 'Boulder Grade Conversion'}
            </span>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#FF6B00]/15 text-[#FF6B00] border border-[#FF6B00]/30">
              {gradeEq.levelLabel}
            </span>
          </div>
          {isSport || isMultiPitch ? (
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className={`p-2 rounded-lg border ${isSandstone ? 'bg-white/60 border-[#1a1815]/10' : 'bg-crag/70 border-white/5'}`}>
                <div className="text-[9px] uppercase font-bold opacity-60">YDS (US Rope)</div>
                <div className="text-xs sm:text-sm font-mono font-bold mt-0.5">{gradeEq.yds}</div>
              </div>
              <div className={`p-2 rounded-lg border ${isSandstone ? 'bg-white/60 border-[#1a1815]/10' : 'bg-crag/70 border-white/5'}`}>
                <div className="text-[9px] uppercase font-bold opacity-60">French Sport</div>
                <div className="text-xs sm:text-sm font-mono font-bold mt-0.5">{gradeEq.french}</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className={`p-2 rounded-lg border ${isSandstone ? 'bg-white/60 border-[#1a1815]/10' : 'bg-crag/70 border-white/5'}`}>
                <div className="text-[9px] uppercase font-bold opacity-60">V-Scale (Hueco)</div>
                <div className="text-xs sm:text-sm font-mono font-bold mt-0.5">{gradeEq.vScale}</div>
              </div>
              <div className={`p-2 rounded-lg border ${isSandstone ? 'bg-white/60 border-[#1a1815]/10' : 'bg-crag/70 border-white/5'}`}>
                <div className="text-[9px] uppercase font-bold opacity-60">Fontainebleau</div>
                <div className="text-xs sm:text-sm font-mono font-bold mt-0.5">{gradeEq.font}</div>
              </div>
            </div>
          )}
        </div>

        {/* Topo Pin Legend Row */}
        <div
          className={`pt-2.5 border-t flex items-center justify-between gap-2 flex-wrap text-xs ${
            isSandstone ? 'border-[#1a1815]/15' : 'border-white/10'
          }`}
        >
          <span
            className={`text-[10px] uppercase font-bold tracking-widest ${
              isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'
            }`}
          >
            Topo Legend ({isMultiPitch ? 'Multipitch' : isSport ? 'Lead' : 'Boulder'}):
          </span>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-lime text-granite flex items-center justify-center font-bold text-[9px]">
                S
              </span>
              <span
                className={`text-[11px] ${
                  isSandstone ? 'text-[#1a1815]' : 'text-chalk'
                }`}
              >
                {isMultiPitch ? 'Base / Start' : 'Start'}
              </span>
            </div>

            {(isSport || isMultiPitch) && (
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#94A3B8] text-[#0F172A] flex items-center justify-center font-bold">
                  <HangerSymbol />
                </span>
                <span
                  className={`text-[11px] ${
                    isSandstone ? 'text-[#1a1815]' : 'text-chalk'
                  }`}
                >
                  Hanger / Bolt
                </span>
              </div>
            )}

            {!isSport && !isMultiPitch && (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-cyan-climb text-granite flex items-center justify-center font-bold text-[9px]">
                    H
                  </span>
                  <span
                    className={`text-[11px] ${
                      isSandstone ? 'text-[#1a1815]' : 'text-chalk'
                    }`}
                  >
                    Hand Hold
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-[#FE7733] text-white flex items-center justify-center font-bold text-[9px]">
                    Z
                  </span>
                  <span
                    className={`text-[11px] ${
                      isSandstone ? 'text-[#1a1815]' : 'text-chalk'
                    }`}
                  >
                    Crux / Zone
                  </span>
                </div>
              </>
            )}

            {isMultiPitch && (
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-project text-white flex items-center justify-center font-bold text-[8px]">
                  P
                </span>
                <span
                  className={`text-[11px] ${
                    isSandstone ? 'text-[#1a1815]' : 'text-chalk'
                  }`}
                >
                  Pitch / Belay
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-redpoint text-white flex items-center justify-center font-bold text-[9px]">
                T
              </span>
              <span
                className={`text-[11px] ${
                  isSandstone ? 'text-[#1a1815]' : 'text-chalk'
                }`}
              >
                {isMultiPitch ? 'Summit' : 'Top Out'}
              </span>
            </div>
          </div>
        </div>

        {/* Multi-Pitch Active Pitch Detail Panel */}
        {isMultiPitch && activePitch && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-3 rounded-xl border mt-2 ${
              isSandstone
                ? 'border-project/40 bg-project/5 text-[#1a1815]'
                : 'border-project/40 bg-project/10 text-chalk'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="px-2 py-0.5 rounded bg-project text-white text-xs font-mono font-bold">
                PITCH {activePitch}
              </span>
              {activePitchDetail && (
                <span className="font-mono text-xs font-bold">
                  Grade: {activePitchDetail.grade} · Length: {activePitchDetail.length}
                </span>
              )}
            </div>
            <p className="text-xs font-light leading-relaxed">
              {activePitchDetail?.description ||
                `Pitch ${activePitch} climbing segment leading to the belay anchor.`}
            </p>
          </motion.div>
        )}

        {/* Log Ascent / Completed Route Button */}
        {onLogAscent && (
          <div className="pt-3 border-t border-black/10 dark:border-white/10 mt-2">
            <button
              onClick={onLogAscent}
              className="w-full py-3 px-4 rounded-xl bg-lime hover:bg-lime-dim text-granite font-bold text-sm flex items-center justify-center gap-2 shadow-lime-glow-sm transition-all touch-ripple"
            >
              <span>Log Ascent / Completed Route</span>
            </button>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 3. QUICK SPECS STRIP — Tailored per discipline               */}
      {/* ============================================================ */}
      <div className="mx-4 md:mx-0 grid grid-cols-3 gap-2.5 text-center">
        {isBoulder ? (
          <>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Boulder Height
              </div>
              <div className={`text-base font-bold font-mono mt-1 ${isSandstone ? 'text-[#1a1815]' : 'text-chalk'}`}>
                {heightDisplay}
              </div>
            </div>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Total Holds
              </div>
              <div className={`text-base font-bold font-mono mt-1 ${isSandstone ? 'text-[#1a1815]' : 'text-cyan-400'}`}>
                {holdsCountDisplay !== undefined ? `${holdsCountDisplay} Holds` : 'Belum diisi'}
              </div>
            </div>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Protection
              </div>
              <div className={`text-base font-bold font-mono mt-1 truncate ${isSandstone ? 'text-[#1a1815]' : 'text-lime'}`}>
                {problem.padRecommendation || 'Crashpad'}
              </div>
            </div>
          </>
        ) : isSport ? (
          <>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Wall Height
              </div>
              <div className={`text-base font-bold font-mono mt-1 ${isSandstone ? 'text-[#1a1815]' : 'text-chalk'}`}>
                {problem.pitchLength || heightDisplay}
              </div>
            </div>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Bolts Count
              </div>
              <div className={`text-base font-bold font-mono mt-1 ${isSandstone ? 'text-[#1a1815]' : 'text-cyan-400'}`}>
                {anchorCountDisplay || 8} Bolts
              </div>
            </div>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Top Anchor
              </div>
              <div className={`text-base font-bold font-mono mt-1 truncate ${isSandstone ? 'text-[#1a1815]' : 'text-lime'}`}>
                {problem.anchorType || 'Double Ring'}
              </div>
            </div>
          </>
        ) : isMultiPitch ? (
          <>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Total Height
              </div>
              <div className={`text-base font-bold font-mono mt-1 ${isSandstone ? 'text-[#1a1815]' : 'text-chalk'}`}>
                {problem.totalHeight || heightDisplay}
              </div>
            </div>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Pitches
              </div>
              <div className={`text-base font-bold font-mono mt-1 ${isSandstone ? 'text-[#1a1815]' : 'text-cyan-400'}`}>
                {problem.totalPitches || problem.pitchBreakdown?.length || 3} Pitches
              </div>
            </div>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Descent
              </div>
              <div className={`text-base font-bold font-mono mt-1 truncate ${isSandstone ? 'text-[#1a1815]' : 'text-lime'}`}>
                {problem.descentInfo ? 'Rappel / Walk-off' : 'Double Rope'}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Route Height
              </div>
              <div className={`text-base font-bold font-mono mt-1 ${isSandstone ? 'text-[#1a1815]' : 'text-chalk'}`}>
                {heightDisplay}
              </div>
            </div>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Protection
              </div>
              <div className={`text-base font-bold font-mono mt-1 ${isSandstone ? 'text-[#1a1815]' : 'text-cyan-400'}`}>
                Cam Rack
              </div>
            </div>
            <div className={`p-3 rounded-2xl border ${isSandstone ? 'bg-white/60 border-[#1a1815]/15 shadow-sm' : 'bg-crag/50 border-white/5'}`}>
              <div className={`text-[10px] uppercase font-bold tracking-wider ${isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'}`}>
                Anchor
              </div>
              <div className={`text-base font-bold font-mono mt-1 truncate ${isSandstone ? 'text-[#1a1815]' : 'text-lime'}`}>
                Gear Anchor
              </div>
            </div>
          </>
        )}
      </div>

      {/* ============================================================ */}
      {/* SECTION: SPECS & ROUTE CHARACTERISTICS                       */}
      {/* ============================================================ */}
      <div
        className={`mx-4 md:mx-0 p-4 rounded-2xl border space-y-4 transition-colors ${
          isSandstone
            ? 'bg-transparent border-[#1a1815]/20 text-[#1a1815]'
            : 'bg-transparent border-white/10 text-chalk'
        }`}
      >
        <div className="flex items-center gap-2 pb-2.5 border-b border-current/10">
          <Layers size={16} className={isSandstone ? 'text-[#1a1815]' : 'text-lime'} />
          <h3 className="font-bold text-sm uppercase tracking-wider">
            Specs & Route Characteristics
          </h3>
        </div>

        {/* Route Description */}
        <div>
          <div className={`text-[11px] font-bold uppercase tracking-wider mb-1 ${
            isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'
          }`}>
            Route Characteristics & Description
          </div>
          <p className={`text-xs md:text-sm leading-relaxed ${isSandstone ? 'text-[#1a1815]/85' : 'text-chalk/85'}`}>
            {problem.description || 'Challenging outdoor climbing route featuring natural rock characteristics and technical sequencing.'}
          </p>
        </div>

        {/* Grip Characteristics & Start Position */}
        <div className={`p-3.5 rounded-xl border ${
          isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
        }`}>
          <div className="flex items-center gap-1.5 mb-1.5 text-xs font-bold uppercase tracking-wider">
            <Hand size={14} className={isSandstone ? 'text-[#1a1815]' : 'text-cyan-400'} />
            <span>{isBoulder ? 'Holds & Grip Details' : isSport ? 'Wall Character & Grip' : isMultiPitch ? 'Route Character' : 'Crack & Protection'}</span>
          </div>
          <p className={`text-xs leading-relaxed mb-2.5 ${isSandstone ? 'text-[#1a1815]/80' : 'text-slate-ash'}`}>
            {holdDetailsDisplay}
          </p>
          <div className="flex items-center gap-2 text-[11px] font-mono flex-wrap">
            {isBoulder && (
              <>
                <span className={`px-2 py-0.5 rounded ${
                  isSandstone ? 'bg-white text-[#1a1815] border border-[#1a1815]/15' : 'bg-crag text-chalk'
                }`}>
                  Total Holds: {holdsCountDisplay !== undefined ? `${holdsCountDisplay} Holds` : 'Belum diisi'}
                </span>
                <span className={`px-2 py-0.5 rounded ${
                  isSandstone ? 'bg-white text-[#1a1815] border border-[#1a1815]/15' : 'bg-crag text-chalk'
                }`}>
                  Start: {problem.startType || 'Sit Start (SS)'}
                </span>
              </>
            )}
            {isSport && (
              <>
                <span className={`px-2 py-0.5 rounded ${
                  isSandstone ? 'bg-white text-[#1a1815] border border-[#1a1815]/15' : 'bg-crag text-chalk'
                }`}>
                  Pitch Length: {problem.pitchLength || heightDisplay}
                </span>
                <span className={`px-2 py-0.5 rounded ${
                  isSandstone ? 'bg-white text-[#1a1815] border border-[#1a1815]/15' : 'bg-crag text-chalk'
                }`}>
                  Bolts: {anchorCountDisplay || 8}
                </span>
              </>
            )}
            {isMultiPitch && (
              <>
                <span className={`px-2 py-0.5 rounded ${
                  isSandstone ? 'bg-white text-[#1a1815] border border-[#1a1815]/15' : 'bg-crag text-chalk'
                }`}>
                  Pitches: {problem.totalPitches || problem.pitchBreakdown?.length || 3}
                </span>
                <span className={`px-2 py-0.5 rounded ${
                  isSandstone ? 'bg-white text-[#1a1815] border border-[#1a1815]/15' : 'bg-crag text-chalk'
                }`}>
                  Total Height: {problem.totalHeight || heightDisplay}
                </span>
              </>
            )}
            {!isBoulder && !isSport && !isMultiPitch && (
              <span className={`px-2 py-0.5 rounded ${
                isSandstone ? 'bg-white text-[#1a1815] border border-[#1a1815]/15' : 'bg-crag text-chalk'
              }`}>
                Rack Required
              </span>
            )}
          </div>
        </div>

        {/* Multi-Pitch Breakdown Table */}
        {isMultiPitch && problem.pitchBreakdown && problem.pitchBreakdown.length > 0 && (
          <div className={`p-3.5 rounded-xl border space-y-2 ${
            isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
          }`}>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
              <Layers size={14} className="text-[#FF6B00]" />
              <span>Pitch-by-Pitch Breakdown ({problem.pitchBreakdown.length} Pitches)</span>
            </div>
            <div className="space-y-1.5">
              {problem.pitchBreakdown.map((p) => (
                <div
                  key={p.pitchNumber}
                  className={`flex items-start justify-between gap-3 p-2.5 rounded-lg border text-xs ${
                    isSandstone ? 'bg-white/70 border-[#1a1815]/10' : 'bg-crag/70 border-white/5'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="px-2 py-0.5 rounded bg-[#FF6B00]/20 text-[#FF6B00] font-mono font-bold text-[11px] shrink-0">
                      P{p.pitchNumber}
                    </span>
                    <span className="leading-snug opacity-90">{p.description}</span>
                  </div>
                  <div className="font-mono text-[11px] font-bold shrink-0 text-right">
                    <div>{p.grade}</div>
                    <div className="opacity-65 font-normal">{p.length}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Discipline-Specific Protection / Landing / Anchors */}
        <div className={`p-3.5 rounded-xl border ${
          isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
        }`}>
          <div className="flex items-center gap-1.5 mb-1.5 text-xs font-bold uppercase tracking-wider">
            <Anchor size={14} className={isSandstone ? 'text-[#1a1815]' : 'text-lime'} />
            <span>
              {isBoulder
                ? 'Landing Zone & Crashpad'
                : isMultiPitch
                ? 'Belay Anchors & Descent Strategy'
                : isSport
                ? 'Bolts, Anchor & Rope Protection'
                : 'Protection Gear & Anchors'}
            </span>
          </div>
          {isSport ? (
            <div className="space-y-1 text-xs">
              <p><span className="font-bold">Protection Bolts:</span> {anchorCountDisplay} stainless expansion bolt protection points.</p>
              <p><span className="font-bold">Top Anchor Type:</span> {anchorTypeDisplay}.</p>
              <p><span className="font-bold">Rope Recommendation:</span> 60m – 70m Single Dynamic Rope + {Number(anchorCountDisplay || 8) + 2} Quickdraws.</p>
            </div>
          ) : isMultiPitch ? (
            <div className="space-y-1 text-xs">
              <p><span className="font-bold">Total Pitches / Height:</span> {problem.totalPitches || problem.pitchBreakdown?.length || 3} Pitches · {problem.totalHeight || heightDisplay}.</p>
              <p><span className="font-bold">Belay Station Anchor:</span> {anchorTypeDisplay}.</p>
              <p><span className="font-bold">Descent / Rappel:</span> {problem.descentInfo || descendingInfo.description}</p>
            </div>
          ) : isLeadOrTrad ? (
            <div className="space-y-1 text-xs">
              <p><span className="font-bold">Protection Gear:</span> Standard Trad Rack (Cams #0.3–#3, Nuts & Alpine Draws).</p>
              <p><span className="font-bold">Anchor Type:</span> {anchorTypeDisplay}.</p>
            </div>
          ) : (
            <div className="space-y-1 text-xs">
              <p><span className="font-bold">Landing Zone:</span> {problem.landingQuality || 'Flat dirt & grass'}.</p>
              <p><span className="font-bold">Crashpad Recommendation:</span> {problem.padRecommendation || 'Minimum 2 crashpads & 1 spotter'}.</p>
            </div>
          )}
        </div>

        {/* Community Grade Consensus */}
        {problem.gradeVotes && problem.gradeVotes.length > 0 && (
          <div className={`p-3.5 rounded-xl border ${
            isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <ThumbsUp size={13} className={isSandstone ? 'text-[#1a1815]' : 'text-lime'} />
                <span>Community Grade Consensus</span>
              </div>
              <span className="text-[11px] font-mono opacity-70">
                {problem.ascentCount || 0} Recorded Ascents
              </span>
            </div>
            <div className="space-y-1.5">
              {problem.gradeVotes.map(v => {
                const pct = totalVotes > 0 ? Math.round((v.votes / totalVotes) * 100) : 0
                return (
                  <div key={v.grade} className="flex items-center gap-2 text-xs">
                    <span className="font-mono w-10 text-right opacity-70">{v.grade}</span>
                    <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${
                      isSandstone ? 'bg-[#1a1815]/10' : 'bg-crag-light'
                    }`}>
                      <div
                        className={`h-full rounded-full ${isSandstone ? 'bg-[#1a1815]' : 'bg-lime'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono w-8 text-right font-medium">{pct}%</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* 5. BAGIAN 2: TOPO MARKERS SEQUENCE                           */}
      {/* ============================================================ */}
      <div
        className={`mx-4 md:mx-0 p-4 rounded-2xl border space-y-3 transition-colors ${
          isSandstone
            ? 'bg-transparent border-[#1a1815]/20 text-[#1a1815]'
            : 'bg-transparent border-white/10 text-chalk'
        }`}
      >
        <div className="flex items-center gap-2 pb-2.5 border-b border-current/10">
          <Compass size={16} className={isSandstone ? 'text-[#1a1815]' : 'text-cyan-400'} />
          <h3 className="font-bold text-sm uppercase tracking-wider">
            Topo Markers Sequence
          </h3>
        </div>

        <div className="space-y-2">
          {problem.markers.map((m, idx) => {
            const isRoped = isSport || isMultiPitch
            const normalizedType = !isRoped && m.type === 'B' ? 'H' : m.type
            const mStyle = markerStyle[normalizedType] || markerStyle.H
            return (
              <div
                key={m.id || idx}
                className={`flex items-center justify-between p-2.5 rounded-xl border ${
                  isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-5 h-5 rounded-full text-[10px] font-mono font-bold flex items-center justify-center flex-shrink-0 shadow-sm"
                    style={{ backgroundColor: mStyle.bg, color: mStyle.text }}
                  >
                    {normalizedType}
                  </span>
                  <span className="font-medium text-xs">
                    {m.label || mStyle.label}
                  </span>
                </div>
                <span className={`font-mono text-[11px] ${
                  isSandstone ? 'text-[#1a1815]/60' : 'text-slate-ash'
                }`}>
                  Coord: {m.x}%, {m.y}%
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ============================================================ */}
      {/* SECTION: ROUTE SET HISTORY & UPDATED BOLTS RECORD            */}
      {/* ============================================================ */}
      <div
        className={`mx-4 md:mx-0 p-4 rounded-2xl border space-y-3 transition-colors ${
          isSandstone
            ? 'bg-transparent border-[#1a1815]/20 text-[#1a1815]'
            : 'bg-transparent border-white/10 text-chalk'
        }`}
      >
        <div className="flex items-center gap-2 pb-2.5 border-b border-current/10">
          <Wrench size={16} className={isSandstone ? 'text-[#1a1815]' : 'text-[#FF6B00]'} />
          <h3 className="font-bold text-sm uppercase tracking-wider">
            {isBoulder ? 'Route Set History & First Ascent' : 'Route Set History & Updated Bolts'}
          </h3>
        </div>

        <div className={`grid grid-cols-1 ${isBoulder ? '' : 'sm:grid-cols-2'} gap-3`}>
          <div
            className={`p-3 rounded-xl border ${
              isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
              <Calendar size={12} />
              <span>Year of Route Setted</span>
            </div>
            <div className="text-lg font-black font-mono">{yearSetDisplay}</div>
            <p className="text-[11px] opacity-75 mt-0.5">
              First Ascent by <span className="font-bold">{problem.fa}</span> ({problem.faDate})
            </p>
          </div>

          {!isBoulder && (
            <div
              className={`p-3 rounded-xl border ${
                isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
                <Wrench size={12} />
                <span>Year of Updated Bolts</span>
              </div>
              <div className={`text-lg font-black font-mono ${boltInfo.isBolted ? 'text-emerald-400' : 'opacity-80'}`}>
                {boltInfo.year}
              </div>
              <p className="text-[11px] opacity-80 mt-0.5 leading-relaxed">{boltInfo.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* SECTION: DESCENDING DETAILS (RAPPELLING / TOP OUT / TREK)   */}
      {/* ============================================================ */}
      <div
        className={`mx-4 md:mx-0 p-4 rounded-2xl border space-y-3 transition-colors ${
          isSandstone
            ? 'bg-transparent border-[#1a1815]/20 text-[#1a1815]'
            : 'bg-transparent border-white/10 text-chalk'
        }`}
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-current/10 flex-wrap">
          <div className="flex items-center gap-2">
            <ArrowDownToLine size={16} className={isSandstone ? 'text-[#1a1815]' : 'text-cyan-400'} />
            <h3 className="font-bold text-sm uppercase tracking-wider">
              Descending Details
            </h3>
          </div>
          <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
            {descendingInfo.method}
          </span>
        </div>

        <p
          className={`text-xs md:text-sm leading-relaxed p-3 rounded-xl border ${
            isSandstone
              ? 'bg-[#1a1815]/5 border-[#1a1815]/10 text-[#1a1815]/85'
              : 'bg-granite/70 border-white/5 text-chalk/90'
          }`}
        >
          {descendingInfo.description}
        </p>
      </div>

      {/* ============================================================ */}
      {/* SECTION: REQUIRED EQUIPMENT (TYPES & SIZES)                  */}
      {/* ============================================================ */}
      <div
        className={`mx-4 md:mx-0 p-4 rounded-2xl border space-y-3 transition-colors ${
          isSandstone
            ? 'bg-transparent border-[#1a1815]/20 text-[#1a1815]'
            : 'bg-transparent border-white/10 text-chalk'
        }`}
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-current/10 flex-wrap">
          <div className="flex items-center gap-2">
            <Backpack size={16} className={isSandstone ? 'text-[#1a1815]' : 'text-[#FF6B00]'} />
            <h3 className="font-bold text-sm uppercase tracking-wider">
              Required Safety Equipment
            </h3>
          </div>
          <span className="text-[10px] uppercase tracking-wider font-mono opacity-70">
            {isMultiPitch ? 'Multipitch Kit' : isSport ? 'Lead / Sport Kit' : 'Boulder Kit'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {requiredEquipment.map((eq, i) => (
            <div
              key={`${eq.item}-${i}`}
              className={`p-3 rounded-xl border flex flex-col gap-0.5 ${
                isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
              }`}
            >
              <div className="text-xs font-bold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                <span>{eq.item}</span>
              </div>
              <p className={`text-[11px] font-mono pl-3 ${isSandstone ? 'text-[#1a1815]/75' : 'text-slate-ash'}`}>
                {eq.spec}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ============================================================ */}
      {/* SECTION: APPROACHING PROBLEMS (MEETING POINT / PARKING / TRAIL) */}
      {/* ============================================================ */}
      <div
        className={`mx-4 md:mx-0 p-4 rounded-2xl border space-y-3.5 transition-colors ${
          isSandstone
            ? 'bg-transparent border-[#1a1815]/20 text-[#1a1815]'
            : 'bg-transparent border-white/10 text-chalk'
        }`}
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-current/10 flex-wrap">
          <div className="flex items-center gap-2">
            <Navigation size={16} className={isSandstone ? 'text-[#1a1815]' : 'text-lime'} />
            <h3 className="font-bold text-sm uppercase tracking-wider">
              Approaching Problems
            </h3>
          </div>
          {approachInfo.gmapsUrl && (
            <a
              href={approachInfo.gmapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-bold bg-[#FF6B00] text-white hover:opacity-90 transition-opacity"
            >
              <MapPin size={12} />
              <span>Google Maps Approach</span>
              <ExternalLink size={11} />
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`p-3 rounded-xl border text-xs space-y-1 ${
            isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
          }`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B00] block">
              From Meeting Point
            </span>
            <p className="leading-relaxed opacity-90">{approachInfo.fromMeetingPoint}</p>
          </div>
          <div className={`p-3 rounded-xl border text-xs space-y-1 ${
            isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
          }`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 block">
              From Parking Spot
            </span>
            <p className="leading-relaxed opacity-90">{approachInfo.fromParkingSpot}</p>
          </div>
        </div>

        {/* Point-to-Point Route Steps */}
        <div className={`p-3 rounded-xl border space-y-2 ${
          isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
        }`}>
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-70 block">
            Point-to-Point Approach Trail
          </span>
          <ol className="space-y-1.5">
            {approachInfo.pointToPointSteps.map((step, sIdx) => (
              <li key={sIdx} className="flex items-start gap-2 text-xs leading-relaxed">
                <span className="w-5 h-5 rounded-full bg-[#FF6B00]/20 text-[#FF6B00] font-mono font-bold text-[10px] flex items-center justify-center flex-shrink-0 mt-0.5">
                  {sIdx + 1}
                </span>
                <span className="opacity-90">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* ============================================================ */}
      {/* SECTION: BETA & CRUX SEQUENCE                                */}
      {/* ============================================================ */}
      <div
        className={`mx-4 md:mx-0 p-4 rounded-2xl border space-y-4 transition-colors ${
          isSandstone
            ? 'bg-transparent border-[#1a1815]/20 text-[#1a1815]'
            : 'bg-transparent border-white/10 text-chalk'
        }`}
      >
        <div className="flex items-center gap-2 pb-2.5 border-b border-current/10">
          <Video size={16} className={isSandstone ? 'text-[#1a1815]' : 'text-lime'} />
          <h3 className="font-bold text-sm uppercase tracking-wider">
            Beta & Crux Sequence
          </h3>
        </div>

        {/* Crux Sequence & Beta Tips */}
        <div>
          <div className={`text-[11px] font-bold uppercase tracking-wider mb-1.5 ${
            isSandstone ? 'text-[#1a1815]' : 'text-lime'
          }`}>
            Crux Sequence & Beta Tips
          </div>
          <p className={`text-xs md:text-sm leading-relaxed p-3.5 rounded-xl border ${
            isSandstone
              ? 'bg-[#1a1815]/5 border-[#1a1815]/10 text-[#1a1815]/90'
              : 'bg-granite/70 border-white/5 text-chalk/90'
          }`}>
            {problem.betaText ||
              'The crux of this route is at the 4th move transition. Place a high heel hook on the left arête, execute a precise deadpoint to a micro crimp with your right hand, engage your core, and shift feet onto the small ledge.'}
          </p>
        </div>

        {/* Beta Video Documentation (Jalur Official YouTube Channel) */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Youtube size={16} className="text-red-500" />
              <span
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  isSandstone ? 'text-[#1a1815]/75' : 'text-slate-ash'
                }`}
              >
                Beta Video · Jalur Official YouTube
              </span>
            </div>
            <a
              href={
                problem.betaVideoUrl
                  ? problem.betaVideoUrl.replace('/embed/', '/watch?v=')
                  : 'https://www.youtube.com/@JalurClimbing'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-red-500 hover:underline"
            >
              <span>@JalurClimbing</span>
              <ExternalLink size={11} />
            </a>
          </div>
          {problem.betaVideoUrl ? (
            <div className="rounded-2xl overflow-hidden aspect-video border border-current/15 shadow-lg bg-black">
              <iframe
                src={problem.betaVideoUrl}
                className="w-full h-full"
                allowFullScreen
                title={`Jalur Official YouTube Beta - ${problem.name}`}
              />
            </div>
          ) : (
            <div
              className={`aspect-video rounded-2xl border flex flex-col items-center justify-center gap-3 p-5 text-center ${
                isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center">
                <Youtube size={26} />
              </div>
              <div className="space-y-1 max-w-sm">
                <p className="text-xs font-bold">Jalur YouTube Send Archive (@JalurClimbing)</p>
                <p className={`text-xs ${isSandstone ? 'text-[#1a1815]/70' : 'text-slate-ash'}`}>
                  Official beta reference video for &ldquo;{problem.name}&rdquo; is being queued on Jalur&apos;s YouTube channel.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap justify-center">
                <a
                  href={`https://www.youtube.com/results?search_query=Jalur+Climbing+${encodeURIComponent(problem.name)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors"
                >
                  <Youtube size={14} />
                  <span>Watch on Jalur YouTube</span>
                </a>
                {onLogAscent && (
                  <button
                    onClick={onLogAscent}
                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl transition-colors ${
                      isSandstone ? 'bg-[#1a1815] text-white hover:bg-black' : 'bg-lime text-granite hover:bg-lime-dim'
                    }`}
                  >
                    <ExternalLink size={12} /> Log Ascent &amp; Link Beta
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/* SECTION: CLIMBING ETIQUETTE & CRAG ACCESS                    */}
      {/* ============================================================ */}
      <div
        className={`mx-4 md:mx-0 p-4 rounded-2xl border space-y-4 transition-colors ${
          isSandstone
            ? 'bg-transparent border-[#1a1815]/20 text-[#1a1815]'
            : 'bg-transparent border-white/10 text-chalk'
        }`}
      >
        <div className="flex items-center gap-2 pb-2.5 border-b border-current/10">
          <ShieldCheck size={16} className="text-project" />
          <h3 className="font-bold text-sm uppercase tracking-wider text-project">
            Climbing Etiquette &amp; Crag Access
          </h3>
        </div>

        <p className="text-xs leading-relaxed opacity-90">
          {problem.accessInfo ||
            'Check in with the local ranger station / basecamp coordinator upon arrival. Pack out all trash, brush off excess chalk, and use a landing ground tarp where appropriate.'}
        </p>

        {/* 3-Pillar Climbing Etiquette Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div
            className={`p-3 rounded-xl border space-y-1.5 ${
              isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#FF6B00]">
              <AlertCircle size={12} />
              <span>Government &amp; Permits</span>
            </div>
            <ul className="space-y-1 text-[11px] opacity-85 list-disc pl-3.5">
              {etiquette.governmentRegulations.map((rule, idx) => (
                <li key={idx} className="leading-relaxed">{rule}</li>
              ))}
            </ul>
          </div>

          <div
            className={`p-3 rounded-xl border space-y-1.5 ${
              isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-400">
              <UserCheck size={12} />
              <span>Local Community Norms</span>
            </div>
            <ul className="space-y-1 text-[11px] opacity-85 list-disc pl-3.5">
              {etiquette.localNorms.map((norm, idx) => (
                <li key={idx} className="leading-relaxed">{norm}</li>
              ))}
            </ul>
          </div>

          <div
            className={`p-3 rounded-xl border space-y-1.5 ${
              isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              <Sparkles size={12} />
              <span>Environmental &amp; LNT</span>
            </div>
            <ul className="space-y-1 text-[11px] opacity-85 list-disc pl-3.5">
              {etiquette.environmentalRules.map((env, idx) => (
                <li key={idx} className="leading-relaxed">{env}</li>
              ))}
            </ul>
          </div>
        </div>

        <div
          className={`p-3 rounded-xl border text-xs ${
            isSandstone ? 'bg-[#1a1815]/5 border-[#1a1815]/10' : 'bg-granite/70 border-white/5'
          }`}
        >
          <span className="font-bold block mb-0.5 opacity-70">Local Contact / Basecamp Coordinator:</span>
          <span className="font-medium">{problem.localContact || 'Crag Management & Local Climbing Community'}</span>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 8. PROBLEMS CALL TO ACTIONS (DUAL CTAs)                       */}
      {/* ============================================================ */}
      <div className="mx-4 md:mx-0 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 pb-6">
        {onLogAscent && (
          <button
            onClick={onLogAscent}
            className={`h-12 w-full rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all shadow-md active:scale-[0.98] ${
              isSandstone
                ? 'bg-[#1a1815] text-white hover:bg-black'
                : 'bg-lime text-granite hover:bg-lime-dim shadow-lime-glow'
            }`}
          >
            <span>Submit Sent (Log Ascent)</span>
          </button>
        )}

        {onSetNewRoute && (
          <button
            onClick={onSetNewRoute}
            className={`h-12 w-full rounded-xl flex items-center justify-center gap-2 text-sm font-bold border transition-all active:scale-[0.98] ${
              isSandstone
                ? 'border-[#1a1815]/40 text-[#1a1815] hover:bg-[#1a1815]/5'
                : 'border-white/20 text-chalk hover:bg-white/5 hover:border-lime/40'
            }`}
          >
            <Plus size={16} />
            <span>Set New Route</span>
          </button>
        )}
      </div>

      {/* ============================================================ */}
      {/* SHARE PROBLEM LINK MODAL (QR, COPY URL, WHATSAPP, TELEGRAM)  */}
      {/* ============================================================ */}
      <AnimatePresence>
        {showShareModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowShareModal(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md rounded-3xl border p-5 space-y-4 shadow-2xl ${
                isSandstone
                  ? 'bg-[#e8dcc8] border-[#1a1815]/20 text-[#1a1815]'
                  : 'bg-[#1A1D22] border-white/15 text-chalk'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-black text-base">Share Problem Topo</h4>
                  <p className="text-xs opacity-70 truncate max-w-[260px]">
                    {problem.name} · {problem.grade} ({cragDisplayName})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  className="w-8 h-8 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center hover:opacity-75"
                  aria-label="Close Share Modal"
                >
                  <X size={16} />
                </button>
              </div>

              {/* QR Code Preview */}
              <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white text-[#1a1815] gap-2 shadow-inner">
                <QRCodeSVG value={shareUrl} size={140} />
                <span className="text-[11px] font-mono font-bold tracking-tight text-center">
                  Scan QR for {problem.name} Topo
                </span>
              </div>

              {/* Copy URL Box */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className={`flex-1 px-3 py-2 rounded-xl text-xs font-mono border outline-none ${
                    isSandstone
                      ? 'bg-white/70 border-[#1a1815]/20 text-[#1a1815]'
                      : 'bg-black/40 border-white/15 text-chalk'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="px-3.5 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold flex items-center gap-1.5 hover:opacity-90 flex-shrink-0"
                >
                  {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              {/* Direct Chat / Social Send Buttons */}
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                >
                  <MessageCircle size={15} />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-colors"
                >
                  <Send size={15} />
                  <span>Telegram</span>
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============================================================ */}
      {/* ROUTE SETTER PROFILE & FILTER MODAL                          */}
      {/* ============================================================ */}
      <AnimatePresence>
        {showSetterModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowSetterModal(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md rounded-3xl border p-5 space-y-4 shadow-2xl ${
                isSandstone
                  ? 'bg-[#e8dcc8] border-[#1a1815]/20 text-[#1a1815]'
                  : 'bg-[#1A1D22] border-white/15 text-chalk'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center">
                    <UserCheck size={20} />
                  </div>
                  <div>
                    <h4 className="font-black text-base">{problem.fa}</h4>
                    <p className="text-[11px] font-mono opacity-70">Verified Jalur Route Setter / FA</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSetterModal(false)}
                  className="w-8 h-8 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center hover:opacity-75"
                  aria-label="Close Setter Modal"
                >
                  <X size={16} />
                </button>
              </div>

              <div
                className={`p-3.5 rounded-2xl border space-y-2 text-xs ${
                  isSandstone ? 'bg-white/50 border-[#1a1815]/10' : 'bg-white/5 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="opacity-70">First Ascent Route:</span>
                  <span className="font-bold">{problem.name} ({problem.grade})</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="opacity-70">Year Route Setted:</span>
                  <span className="font-mono font-bold">{yearSetDisplay} ({problem.faDate})</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="opacity-70">Latest Hardware Check:</span>
                  <span className="font-mono font-bold text-emerald-400">{boltInfo.year}</span>
                </div>
              </div>

              <p className="text-xs leading-relaxed opacity-85">
                First Ascent &amp; route cleaning curated under Indonesian outdoor climbing conservation ethics.
                Report loose holds or hardware wear via Jalur Route Draft feedback.
              </p>

              <div className="flex items-center gap-2">
                {onFilterBySetter && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowSetterModal(false)
                      onFilterBySetter(problem.fa)
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-[#FF6B00] text-white text-xs font-bold hover:opacity-90 transition-opacity"
                  >
                    Filter All Problems by {problem.fa}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSetterModal(false)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold border ${
                    isSandstone
                      ? 'border-[#1a1815]/20 hover:bg-black/5'
                      : 'border-white/15 hover:bg-white/5'
                  }`}
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
