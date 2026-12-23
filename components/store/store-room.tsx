'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { HOODIES, HOODIE_PRICE, formatPrice, type Hoodie } from '@/lib/products'
import { cn } from '@/lib/utils'

const RACKS: { side: 'left' | 'center' | 'right'; label: string; items: Hoodie[] }[] = [
  { side: 'left', label: 'Left wall', items: HOODIES.slice(0, 3) },
  { side: 'center', label: 'Center rack', items: HOODIES.slice(3, 6) },
  { side: 'right', label: 'Right wall', items: HOODIES.slice(6, 9) },
]

function HangerHook() {
  return (
    <svg className="es-hanger" viewBox="0 0 24 48" aria-hidden focusable="false">
      <defs>
        <linearGradient id="es-chrome" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#5b5955" />
          <stop offset="0.45" stopColor="#f2efe8" />
          <stop offset="1" stopColor="#6e6c67" />
        </linearGradient>
        <linearGradient id="es-collar" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#3a3936" />
          <stop offset="0.5" stopColor="#c9c6bf" />
          <stop offset="1" stopColor="#3a3936" />
        </linearGradient>
      </defs>
      <path
        d="M6 15.5 C6 10.5 8.8 7.5 12 7.5 C15.4 7.5 18 10 18 13.2 C18 16.2 15.6 17.4 13.6 19 C12.4 20 12 21.2 12 23 L12 44"
        fill="none"
        stroke="#1a1a1c"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M6 15.5 C6 10.5 8.8 7.5 12 7.5 C15.4 7.5 18 10 18 13.2 C18 16.2 15.6 17.4 13.6 19 C12.4 20 12 21.2 12 23 L12 44"
        fill="none"
        stroke="url(#es-chrome)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect x="9.2" y="38" width="5.6" height="8" rx="1.4" fill="url(#es-collar)" stroke="#1a1a1c" strokeWidth="0.8" />
    </svg>
  )
}

export function StoreRoom({ onSelect }: { onSelect: (h: Hoodie) => void }) {
  const roomRef = useRef<HTMLElement>(null)
  const [activeId, setActiveId] = useState<string | null>(null)

  useEffect(() => {
    const room = roomRef.current
    if (!room) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const target = { x: 0, y: 0 }
    const current = { x: 0, y: 0 }
    const touch = { id: -1, startX: 0, base: 0 }
    let raf = 0

    const tick = () => {
      current.x += (target.x - current.x) * 0.08
      current.y += (target.y - current.y) * 0.08
      room.style.setProperty('--mx', current.x.toFixed(4))
      room.style.setProperty('--my', current.y.toFixed(4))
      raf =
        Math.abs(target.x - current.x) > 0.001 || Math.abs(target.y - current.y) > 0.001
          ? requestAnimationFrame(tick)
          : 0
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    const clamp = (v: number) => Math.max(-1, Math.min(1, v))

    const onMove = (e: PointerEvent) => {
      if (reduce.matches) return
      const rect = room.getBoundingClientRect()
      if (e.pointerType === 'mouse') {
        target.x = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2)
        target.y = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2)
        kick()
      } else if (e.pointerId === touch.id) {
        target.x = clamp(touch.base - ((e.clientX - touch.startX) / rect.width) * 2.5)
        kick()
      }
    }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') touch.id = e.pointerId
      touch.startX = e.clientX
      touch.base = target.x
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerId === touch.id) touch.id = -1
    }
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      target.x = 0
      target.y = 0
      kick()
    }

    room.addEventListener('pointermove', onMove, { passive: true })
    room.addEventListener('pointerdown', onDown, { passive: true })
    room.addEventListener('pointerup', onUp, { passive: true })
    room.addEventListener('pointercancel', onUp, { passive: true })
    room.addEventListener('pointerleave', onLeave, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      room.removeEventListener('pointermove', onMove)
      room.removeEventListener('pointerdown', onDown)
      room.removeEventListener('pointerup', onUp)
      room.removeEventListener('pointercancel', onUp)
      room.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  const tapRef = useRef<{ touch: boolean; wasActive: boolean }>({ touch: false, wasActive: false })

  const handleHoodiePointerDown = (h: Hoodie, e: React.PointerEvent) => {
    tapRef.current = { touch: e.pointerType !== 'mouse', wasActive: activeId === h.id }
  }

  const handleHoodieClick = (h: Hoodie) => {
    const tap = tapRef.current
    tapRef.current = { touch: false, wasActive: false }
    if (tap.touch && !tap.wasActive) {
      setActiveId(h.id)
      return
    }
    onSelect(h)
  }

  return (
    <section
      ref={roomRef}
      aria-label="Excelsior Sportswear store room"
      className="es-room relative w-full"
      data-active={activeId ? 'true' : undefined}
    >
      <div className="es-wall" aria-hidden>
        <div className="es-wall-panels" />
      </div>

      <div className="es-sign">
        <span className="es-mark" role="img" aria-label="ES" />
        <span className="es-wordmark font-serif">Excelsior Sportswear</span>
      </div>

      <div className="es-floor-wrap" aria-hidden>
        <div className="es-floor" />
        <div className="es-floor-fade" />
      </div>

      <div className="es-stage">
        <ul className="es-racks" aria-label="Hoodies on display">
          {RACKS.map((rack) => (
            <li key={rack.side} className="es-rack" data-side={rack.side} aria-label={rack.label}>
              <div className="es-rail" aria-hidden />
              <div className="es-upright es-upright-l" aria-hidden />
              <div className="es-upright es-upright-r" aria-hidden />
              <ul className="es-hangers">
                {rack.items.map((h) => {
                  const active = activeId === h.id
                  return (
                    <li key={h.id} className="es-slot" style={{ '--glow': h.glow } as React.CSSProperties}>
                      <button
                        type="button"
                        className={cn('es-hoodie', active && 'is-active')}
                        aria-label={`${h.name}, ${formatPrice(HOODIE_PRICE)}. View details`}
                        onMouseEnter={() => setActiveId(h.id)}
                        onMouseLeave={() => setActiveId((id) => (id === h.id ? null : id))}
                        onFocus={() => setActiveId(h.id)}
                        onBlur={() => setActiveId((id) => (id === h.id ? null : id))}
                        onPointerDown={(e) => handleHoodiePointerDown(h, e)}
                        onClick={() => handleHoodieClick(h)}
                      >
                        <span className="es-halo" aria-hidden />
                        <span className="es-photo">
                          <Image
                            src={h.image}
                            alt=""
                            fill
                            sizes="(max-width: 640px) 30vw, 200px"
                            className="object-contain"
                            draggable={false}
                            priority={rack.side === 'center'}
                          />
                        </span>
                        <HangerHook />
                        <span className="es-pool" aria-hidden />
                        <span className="es-label" aria-hidden>
                          <span className="font-serif text-sm font-semibold uppercase tracking-wider">{h.name}</span>
                          <span className="font-sans text-sm tabular-nums text-primary">{formatPrice(HOODIE_PRICE)}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ul>
      </div>

      <p className="es-cue">Scroll down for the full lineup</p>
    </section>
  )
}
