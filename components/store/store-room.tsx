'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { hangerPose, walls } from './fixtures'
import { architecture } from './architecture'
import Image from 'next/image'
import { Group, PerspectiveCamera, Scene } from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js'
import type { Hoodie } from '@/lib/products'

const quarter = Math.PI / 2
type Props = { onSelect: (item: Hoodie) => void }

const portraits = [
  ['james', 'LeBron James', 'Erik Drost · CC BY 2.0'],
  ['jordan', 'Michael Jordan', 'Lipofsky Basketballphoto.com · CC BY-SA 3.0'],
  ['king', 'Dr. Martin Luther King Jr.', 'Dick DeMarsico'],
  ['ali', 'Muhammad Ali', 'Ira Rosenberg'],
]
const running = ['Sprinter at the start', 'Track from above', 'Runners climbing a ridge', 'Stadium stairs']

function Gallery({ wall }: { wall: number }) {
  return [0, 1].map((side) => {
    const index = wall * 2 + side
    const portrait = portraits[index]
    const label = portrait ? portrait[1] + ' by ' + portrait[2] : running[index - 4]
    return (
      <figure
        key={side}
        className={'wall-print ' + (portrait ? 'portrait' : 'landscape')}
        style={{ left: side ? '70%' : '30%' }}
        title={label}
      >
        <div>
          <Image
            src={portrait ? '/gallery/' + portrait[0] + '.webp' : '/gallery/running.webp'}
            alt={label}
            unoptimized
            loading="eager"
            width={portrait ? 700 : 1536}
            height={portrait ? 900 : 1024}
            style={portrait ? undefined : { left: side ? '-100%' : 0, top: wall === 3 ? '-100%' : 0 }}
          />
        </div>
        <a
          href="/gallery/credits.html"
          target="_blank"
          rel="noopener"
          aria-label={label + ' — gallery credits'}
          className="absolute inset-0"
          draggable={false}
        />
      </figure>
    )
  })
}

function Mark() {
  return (
    <svg
      className="monogram"
      viewBox="0 0 82 46"
      fill="none"
      stroke="#181818"
      strokeWidth="7"
      aria-label="Excelsior Sportswear"
      role="img"
    >
      <path d="M41 4H14C0 4 0 23 14 23H35H14C0 23 0 42 14 42H41M81 4H55C41 4 41 23 55 23H68C82 23 82 42 68 42H42" />
    </svg>
  )
}

// Keep only one logo visible as the sleeve rotates past the chest.
function rackView(profile: number) {
  return profile < 0.31 ? 'front' : profile < 0.72 ? 'quarter' : 'side'
}

function Rack({ items, onSelect }: Props & { items: Hoodie[] }) {
  const rail = useRef<HTMLDivElement>(null)
  const active = useRef(Math.floor(items.length / 2))
  const motion = useRef(0)
  const opening = useRef(false)
  const preview = useRef<number | null>(null)
  const touch = useRef(false)
  useLayoutEffect(() => () => cancelAnimationFrame(motion.current), [])
  function face(index: number) {
    if (opening.current) return
    preview.current = index
    rail.current!.classList.add('previewing')
    if (active.current === index) return
    const row = rail.current!
    const buttons = Array.from(row.querySelectorAll('button'))
    const from = buttons.map((button) => ({
      x: Number(button.dataset.x),
      profile: Number(button.dataset.profile),
    }))
    active.current = index
    buttons.forEach((button, i) => button.toggleAttribute('data-front', i === index))
    const duration = items[index].kind === 'hoodie' ? 340 : 285
    const start = performance.now()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    cancelAnimationFrame(motion.current)
    function step(now: number) {
      const t = reduced ? 1 : Math.min(1, Math.max(0, now - start) / 285)
      const ease = t * t * (3 - 2 * t)
      buttons.forEach((button, i) => {
        const to = hangerPose(i, index, items.length)
        const x = from[i].x + (to.x - from[i].x) * ease
        const profile = from[i].profile + (to.profile - from[i].profile) * ease
        button.dataset.x = String(x)
        button.dataset.profile = String(profile)
        button.dataset.view = rackView(profile)
        button.style.transform = 'translateX(' + x + 'px)'
        button.style.setProperty('--profile', String(profile))
      })
      row.dispatchEvent(new Event('railmove', { bubbles: true }))
      if (t < 1) {
        motion.current = requestAnimationFrame(step)
      } else {
        motion.current = 0
        if (opening.current) {
          opening.current = false
          onSelect(items[index])
        }
      }
    }
    motion.current = requestAnimationFrame(step)
  }
  function choose(index: number, keyboard: boolean) {
    if (touch.current && !keyboard && preview.current !== index) {
      face(index)
      return
    }
    if (opening.current) return
    face(index)
    if (motion.current) opening.current = true
    else onSelect(items[index])
  }
  return (
    <div className="fixture">
      <div className="crossbar" />
      {['left', 'right'].map((side) => (
        <div className={'post ' + side} key={side}>
          <i />
          <i />
          <i />
          <div className="foot" />
        </div>
      ))}
      <div className="clothes" ref={rail}>
        {items.map((item, index) => {
          const src = item.kind === 'hoodie' ? `/rack/${item.id}.webp` : item.image
          const initial = Math.floor(items.length / 2)
          const { x, profile } = hangerPose(index, initial, items.length)
          return (
            <button
              ref={(button) => {
                if (!button) return
                const skim = () => face(index)
                button.addEventListener('preview', skim)
                return () => button.removeEventListener('preview', skim)
              }}
              id={`rack-${item.id}`}
              key={item.id}
              aria-label={item.name}
              data-x={x}
              data-profile={profile}
              data-view={rackView(profile)}
              data-front={index === initial ? '' : undefined}
              style={
                {
                  transform: 'translateX(' + x + 'px)',
                  '--profile': profile,
                  '--collar': item.glow,
                } as React.CSSProperties
              }
              onPointerDown={(e) => {
                touch.current = e.pointerType !== 'mouse'
              }}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' && !e.buttons) face(index)
              }}
              onPointerMove={(e) => {
                if (e.pointerType === 'mouse' && !e.buttons) face(index)
              }}
              onFocus={(e) => {
                if (!touch.current && e.currentTarget.matches(':focus-visible')) face(index)
              }}
              onClick={(e) => choose(index, e.detail === 0)}
            >
              <i
                className={'cast ' + item.kind}
                aria-hidden
                style={{ backgroundImage: 'url(' + src + ')' }}
              />
              <svg className="hook" viewBox="0 0 32 54" fill="none" aria-hidden>
                <path d="M5 15a11 11 0 1 1 18 8Q16 27 16 34V51" stroke="#554632" strokeWidth="6" />
                <path d="M5 15a11 11 0 1 1 18 8Q16 27 16 34V51" stroke="#ffdfae" strokeWidth="2.6" />
              </svg>
              <div className={'garment ' + item.kind}>
                <Image fill src={src} alt="" draggable={false} unoptimized loading="eager" />
                {item.kind === 'hoodie' && (
                  <Image
                    className="quarter-view"
                    fill
                    src={`/turn/${item.id}.webp`}
                    alt=""
                    draggable={false}
                    unoptimized
                    loading="eager"
                  />
                )}
                <Image
                  className="side-view"
                  fill
                  src={`/profiles/${item.id}.webp`}
                  alt=""
                  draggable={false}
                  unoptimized
                  loading="eager"
                />
                {item.kind === 'pants' && <div className="clips" />}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function StoreRoom({ onSelect, onReady }: Props & { onReady: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const [faces, setFaces] = useState<HTMLElement[]>([])
  useEffect(() => {
    if (!faces.length) return
    let active = true
    let frame = 0
    // Give the browser a paint between decoding and revealing the filtered layers.
    const images = faces.flatMap((face) => Array.from(face.querySelectorAll('img')))
    const reveal = () => {
      if (!active) return
      active = false
      window.clearTimeout(timeout)
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(onReady)
      })
    }
    // A stalled image must not trap customers behind the intro.
    const timeout = window.setTimeout(reveal, 10000)
    Promise.allSettled(images.map((image) => image.decode())).then(reveal)
    return () => {
      active = false
      window.clearTimeout(timeout)
      cancelAnimationFrame(frame)
    }
  }, [faces, onReady])

  useLayoutEffect(() => {
    const host = root.current!
    const scene = new Scene()
    const camera = new PerspectiveCamera(60, 1, 1, 3000)
    const renderer = new CSS3DRenderer()
    host.append(renderer.domElement)
    const surface = (className: string) => {
      const node = document.createElement('div')
      node.className = className
      return new CSS3DObject(node)
    }
    const background = architecture(host, camera)
    host.classList.toggle('fallback', !background)
    if (!background) {
      const floor = surface('marble')
      floor.rotation.x = -quarter
      floor.position.y = -350
      const ceiling = surface('soffit')
      ceiling.rotation.x = quarter
      ceiling.position.y = 450
      scene.add(floor, ceiling)
    }
    const panels = walls.map((_, i) => {
      const group = new Group()
      group.rotation.y = -i * quarter
      const panel = surface('wall')
      panel.position.set(0, 50, -800)
      group.add(panel)
      scene.add(group)
      return panel.element
    })
    setFaces(panels)

    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let yaw = 0
    let angularSpeed = 0
    let target = 0
    let frame = 0
    let depth = 0
    let desiredDepth = 0
    let glide = 0
    let travel = 72
    // Translate the shared camera, keeping the horizon level and the ceiling out of reach.
    function lower(value: number) {
      desiredDepth = Math.max(0, Math.min(1, value))
      if (glide) return
      let last = performance.now()
      function step(now: number) {
        glide = 0
        const remaining = desiredDepth - depth
        if (reduced.matches || Math.abs(remaining) < 0.001) {
          depth = desiredDepth
        } else {
          depth += remaining * (1 - Math.exp(-Math.max(0, now - last) / 85))
          last = now
          glide = requestAnimationFrame(step)
        }
        draw()
      }
      glide = requestAnimationFrame(step)
    }
    function draw() {
      camera.position.y = -depth * travel
      camera.rotation.y = yaw
      background?.draw()
      renderer.render(scene, camera)
    }
    function resize() {
      const w = host.clientWidth,
        h = host.clientHeight
      if (!w || !h) return
      // A portrait phone has room above and below the rail. Use its width
      // to frame the 800-unit stand at a depth of 650, leaving both feet visible.
      const portrait = Math.max(0, Math.min(1, (h / w - 1) / 0.5))
      const focal = Math.min(h * 0.625, w * (0.475 + 0.215 * portrait))
      travel = Math.min(145, Math.max(72, (h / focal) * 40))
      camera.aspect = w / h
      camera.fov = (2 * Math.atan(h / (2 * focal)) * 180) / Math.PI
      camera.updateProjectionMatrix()
      background?.resize(w, h)
      renderer.setSize(w, h)
      draw()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    const slide = () => {
      host.querySelectorAll<HTMLElement>('.clothes button').forEach((button, i) => {
        background?.slide(i, Number(button.dataset.x))
      })
      draw()
    }
    host.addEventListener('railmove', slide)
    const lifted = new MutationObserver(() => {
      const buttons = Array.from(host.querySelectorAll('.clothes button'))
      background?.lift(buttons.findIndex((button) => button.classList.contains('lifted')))
      draw()
    })
    lifted.observe(host, { subtree: true, attributes: true, attributeFilter: ['class'] })
    resize()
    let edge = 0
    let hoverTimer = 0
    function cancelHover() {
      window.clearTimeout(hoverTimer)
      edge = 0
    }
    function hover(e: PointerEvent) {
      if (e.pointerType !== 'mouse' || e.buttons || reduced.matches || drag) return cancelHover()
      const width = Math.min(72, host.clientWidth * 0.06)
      const side = e.clientX < width ? 1 : e.clientX > host.clientWidth - width ? -1 : 0
      if (!side || (e.target as Element).closest('button, a, .clothes')) return cancelHover()
      if (edge === side) return
      cancelHover()
      edge = side
      hoverTimer = window.setTimeout(() => {
        if (document.hidden || reduced.matches || drag || !host.matches(':hover') ||
            host.closest('[inert]') || document.querySelector('dialog[open]')) return
        turn(target + side * quarter)
        // Stay disarmed until the pointer leaves this edge.
        edge = side
      }, 2000)
    }
    function turn(angle: number, release = false) {
      cancelHover()
      cancelAnimationFrame(frame)
      target = angle
      const from = yaw
      const distance = angle - from
      const walls = Math.abs(distance) / quarter
      const duration = release ? 360 * Math.sqrt(walls) : 510 * Math.sqrt(Math.min(walls, 2))
      // Match the previous turn's velocity at the join. Limit the tangent
      // so a short turn or a reversal never overshoots the requested wall.
      const slope = release ? 2 : distance ? Math.max(0, Math.min(3, angularSpeed * duration / distance)) : 0
      const start = performance.now()
      function animate(now: number) {
        const t = Math.min(1, Math.max(0, now - start) / duration)
        const rest = 1 - t
        const progress = t * t * (3 - 2 * t) + slope * t * rest * rest
        angularSpeed = distance / duration * rest * (6 * t + slope * (1 - 3 * t))
        yaw = t === 1 ? angle : from + distance * progress
        draw()
        if (t < 1) frame = requestAnimationFrame(animate)
      }
      if (reduced.matches || from === angle) {
        angularSpeed = 0
        yaw = angle
        draw()
      } else frame = requestAnimationFrame(animate)
    }
    let drag: {
      id: number
      x: number
      y: number
      startDepth: number
      wall: number
      from: number
      rail: HTMLElement | null
      axis?: 'horizontal' | 'vertical' | 'skim'
    } | null = null
    let suppress = false
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0) return
      cancelHover()
      suppress = false
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        wall: target,
        from: yaw,
        startDepth: desiredDepth,
        rail: (e.target as Element).closest<HTMLElement>('.clothes'),
      }
    }
    function move(e: PointerEvent) {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      if (!drag.axis) {
        if (Math.hypot(dx, dy) < 7) return
        drag.axis = Math.abs(dx) > Math.abs(dy) ? (drag.rail ? 'skim' : 'horizontal') : 'vertical'
        host.setPointerCapture(e.pointerId)
        if (drag.axis === 'horizontal') {
          cancelAnimationFrame(frame)
          angularSpeed = 0
          drag.from = yaw
        }
      }
      if (drag.axis === 'skim' && drag.rail) {
        const buttons = Array.from(drag.rail.querySelectorAll('button'))
        // Use fixed slots so a sliding hanger cannot move the next hit target.
        const bounds = drag.rail.getBoundingClientRect()
        const slot = Math.floor(((e.clientX - bounds.left) / bounds.width) * buttons.length)
        const button = buttons[Math.max(0, Math.min(buttons.length - 1, slot))]
        button?.dispatchEvent(new Event('preview'))
        return
      }
      if (drag.axis === 'vertical') {
        lower(drag.startDepth - dy / Math.min(300, host.clientHeight * 0.36))
        return
      }
      if (reduced.matches) return
      const distance = Math.min(host.clientWidth * 0.78, 640)
      const progress = Math.min(1, Math.abs(dx) / distance)
      yaw = drag.from + (drag.wall + Math.sign(dx) * quarter - drag.from) * progress
      draw()
    }
    function up(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return
      suppress = !!drag.axis
      if (drag.axis === 'horizontal') {
        const dx = e.clientX - drag.x
        const commit = e.type === 'pointerup' && Math.abs(dx) >= Math.min(80, host.clientWidth * 0.13)
        turn(drag.wall + (commit ? Math.sign(dx) * quarter : 0), true)
      }
      drag = null
    }
    function click(e: MouseEvent) {
      if (suppress && e.detail) {
        e.stopPropagation()
        e.preventDefault()
      }
      suppress = false
    }
    // Trackpads send a tail of wheel events after the fingers lift.
    let wheelEnd = 0
    let wheelDistance = 0
    let wheelTurned = false
    function wheel(e: WheelEvent) {
      cancelHover()
      if (e.ctrlKey || drag) return
      e.preventDefault()
      if (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        const pixels = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? host.clientHeight : 1
        lower(desiredDepth + (e.deltaY * pixels) / 380)
        return
      }
      if (e.timeStamp - wheelEnd > 180) {
        wheelDistance = 0
        wheelTurned = false
      }
      wheelEnd = e.timeStamp
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? host.clientWidth : 1
      wheelDistance += (e.deltaX || e.deltaY) * unit
      if (!wheelTurned && Math.abs(wheelDistance) >= 32) {
        wheelTurned = true
        turn(target - Math.sign(wheelDistance) * quarter)
      }
    }
    function key(e: KeyboardEvent) {
      if (drag || host.closest('[inert]') || document.querySelector('dialog[open]')) return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        lower(desiredDepth + (e.key === 'ArrowDown' ? 0.25 : -0.25))
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        if (!e.repeat) turn(target + (e.key === 'ArrowLeft' ? quarter : -quarter))
      }
    }
    function focus(e: FocusEvent) {
      if (drag) return
      const button = e.target as HTMLElement
      if (!button.matches('button:focus-visible, .wall-print a:focus-visible')) return
      const index = panels.findIndex((panel) => panel.contains(button))
      if (index < 0) return
      const angle = -index * quarter
      turn(angle + Math.round((yaw - angle) / (4 * quarter)) * 4 * quarter)
    }
    const ctrl = new AbortController()
    const { signal } = ctrl
    host.addEventListener('pointerdown', down, { signal })
    host.addEventListener('pointermove', move, { signal })
    host.addEventListener('pointermove', hover, { signal })
    host.addEventListener('pointerleave', cancelHover, { signal })
    window.addEventListener('blur', cancelHover, { signal })
    document.addEventListener('visibilitychange', cancelHover, { signal })
    // A stationary cursor over the intro should not lift a hoodie on entry.
    host.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'mouse') host.classList.add('mouse-active')
      },
      { once: true, signal },
    )
    host.addEventListener('pointerup', up, { signal })
    host.addEventListener('pointercancel', up, { signal })
    host.addEventListener('click', click, { capture: true, signal })
    host.addEventListener('wheel', wheel, { passive: false, signal })
    host.addEventListener('focusin', focus, { signal })
    window.addEventListener('keydown', key, { signal })
    return () => {
      cancelHover()
      cancelAnimationFrame(glide)
      ctrl.abort()
      host.removeEventListener('railmove', slide)
      lifted.disconnect()
      observer.disconnect()
      background?.dispose()
      cancelAnimationFrame(frame)
      renderer.domElement.remove()
    }
  }, [])
  return (
    <div className="showroom" ref={root} role="region" aria-label="Excelsior Sportswear">
      {faces.map((panel, i) =>
        createPortal(
          <>
            <Gallery wall={i} />
            <Mark />
            <div className="wall-name" aria-hidden="true">
              EXCELSIOR
              <span>SPORTSWEAR</span>
            </div>
            <div className="stand" style={{ transform: 'translateZ(150px)' }}>
              <Rack items={walls[i]} onSelect={onSelect} />
            </div>
          </>,
          panel,
          i.toString(),
        ),
      )}
    </div>
  )
}
