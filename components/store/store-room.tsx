'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { HOODIES, HOODIE_PRICE, formatPrice, type Hoodie } from '@/lib/products'
import { cn } from '@/lib/utils'

const RACKS: Hoodie[][] = [HOODIES.slice(0, 3), HOODIES.slice(3, 6), HOODIES.slice(6, 9)]

export function StoreRoom({ onSelect }: { onSelect: (h: Hoodie) => void }) {
  const sceneRef = useRef<HTMLDivElement>(null)
  const roomRef = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [hasMoved, setHasMoved] = useState(false)
  const dragRef = useRef({ down: false, startX: 0, startScroll: 0, moved: false })

  useEffect(() => {
    const scene = sceneRef.current
    const room = roomRef.current
    if (!scene || !room) return

    let userScrolled = false
    const center = () => {
      if (!userScrolled) scene.scrollLeft = (scene.scrollWidth - scene.clientWidth) / 2
    }
    center()
    const ro = new ResizeObserver(() => {
      center()
      write()
    })
    ro.observe(room)
    ro.observe(scene)
    const markUser = () => {
      userScrolled = true
    }
    scene.addEventListener('pointerdown', markUser, { passive: true })
    scene.addEventListener('wheel', markUser, { passive: true })
    scene.addEventListener('touchstart', markUser, { passive: true })
    scene.addEventListener('keydown', markUser)

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const target = { x: 0, y: 0 }
    const current = { x: 0, y: 0 }
    let raf = 0

    const write = () => {
      const max = Math.max(1, scene.scrollWidth - scene.clientWidth)
      const progress = scene.scrollLeft / max - 0.5
      room.style.setProperty('--sx', `${(scene.scrollLeft - max / 2).toFixed(1)}px`)
      room.style.setProperty('--sp', progress.toFixed(4))
      room.style.setProperty('--mx', current.x.toFixed(4))
      room.style.setProperty('--my', current.y.toFixed(4))
    }

    const tick = () => {
      current.x += (target.x - current.x) * 0.08
      current.y += (target.y - current.y) * 0.08
      write()
      if (Math.abs(target.x - current.x) > 0.001 || Math.abs(target.y - current.y) > 0.001) {
        raf = requestAnimationFrame(tick)
      } else {
        raf = 0
      }
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const onPointerMove = (e: PointerEvent) => {
      if (reduce.matches || e.pointerType !== 'mouse') return
      const rect = scene.getBoundingClientRect()
      target.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      target.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2
      kick()
    }
    const onScroll = () => {
      setHasMoved(true)
      if (reduce.matches) return
      kick()
    }

    write()
    scene.addEventListener('pointermove', onPointerMove, { passive: true })
    scene.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      scene.removeEventListener('pointerdown', markUser)
      scene.removeEventListener('wheel', markUser)
      scene.removeEventListener('touchstart', markUser)
      scene.removeEventListener('keydown', markUser)
      scene.removeEventListener('pointermove', onPointerMove)
      scene.removeEventListener('scroll', onScroll)
    }
  }, [])

  const look = (dir: -1 | 1) => {
    const scene = sceneRef.current
    if (!scene) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scene.scrollBy({ left: dir * scene.clientWidth * 0.6, behavior: reduce ? 'auto' : 'smooth' })
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const scene = sceneRef.current
    if (!scene) return
    dragRef.current = { down: true, startX: e.clientX, startScroll: scene.scrollLeft, moved: false }
  }
  const onPointerMoveDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    const scene = sceneRef.current
    if (!d.down || !scene) return
    const dx = e.clientX - d.startX
    if (Math.abs(dx) > 5 && !d.moved) {
      d.moved = true
      scene.setPointerCapture(e.pointerId)
      scene.dataset.dragging = 'true'
    }
    if (d.moved) scene.scrollLeft = d.startScroll - dx
  }
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const scene = sceneRef.current
    dragRef.current.down = false
    if (scene) {
      delete scene.dataset.dragging
      if (scene.hasPointerCapture(e.pointerId)) scene.releasePointerCapture(e.pointerId)
    }
  }
  const onClickCapture = (e: React.MouseEvent) => {
    if (dragRef.current.moved) {
      e.preventDefault()
      e.stopPropagation()
      dragRef.current.moved = false
    }
  }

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
    <section aria-label="Excelsior Sportswear store room" className="relative h-full w-full">
      <div
        ref={sceneRef}
        className="es-scene h-full w-full overflow-x-auto overflow-y-hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMoveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
      >
        <div ref={roomRef} className="es-room relative h-full" data-active={activeId ? 'true' : undefined}>
          <div className="es-wall" aria-hidden>
            <div className="es-wall-panels" />
            <div className="es-sign">
              <span className="es-sign-main font-serif">Excelsior</span>
              <span className="es-sign-sub font-serif">Sportswear</span>
            </div>
          </div>

          <div className="es-floor-wrap" aria-hidden>
            <div className="es-floor" />
            <div className="es-floor-fade" />
          </div>

          <ul className="es-racks" aria-label="Hoodies on display">
            {RACKS.map((rack, i) => (
              <li key={i} className="es-rack">
                <div className="es-rail" aria-hidden />
                <div className="es-upright es-upright-l" aria-hidden />
                <div className="es-upright es-upright-r" aria-hidden />
                <ul className="es-hangers">
                  {rack.map((h) => {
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
                          <span className="es-hanger" aria-hidden />
                          <span className="es-halo" aria-hidden />
                          <span className="es-photo">
                            <Image
                              src={h.image}
                              alt=""
                              fill
                              sizes="(max-width: 768px) 45vw, 280px"
                              className="object-contain"
                              draggable={false}
                              priority={h.id === 'navy' || h.id === 'royal-blue' || h.id === 'red'}
                            />
                          </span>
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
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex items-center justify-between gap-4 px-4">
        <button
          type="button"
          onClick={() => look(-1)}
          className="pointer-events-auto flex size-11 items-center justify-center rounded-full border border-border bg-background/70 text-foreground backdrop-blur transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          <ChevronLeft className="size-5" aria-hidden />
          <span className="sr-only">Look left</span>
        </button>
        <p
          className={cn(
            'rounded-full bg-background/70 px-4 py-2 text-center text-sm text-muted-foreground backdrop-blur transition-opacity duration-700',
            hasMoved && 'opacity-0',
          )}
        >
          Drag to look around
        </p>
        <button
          type="button"
          onClick={() => look(1)}
          className="pointer-events-auto flex size-11 items-center justify-center rounded-full border border-border bg-background/70 text-foreground backdrop-blur transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
        >
          <ChevronRight className="size-5" aria-hidden />
          <span className="sr-only">Look right</span>
        </button>
      </div>
    </section>
  )
}
