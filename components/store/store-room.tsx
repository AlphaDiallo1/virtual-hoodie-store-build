'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { rackLayout } from './fixtures'
import { architecture } from './architecture'
import Image from 'next/image'
import { Group, PerspectiveCamera, Scene } from 'three'
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js'
import { HOODIES, PANTS, type Hoodie } from '@/lib/products'

const quarter = Math.PI / 2
const walls = [
  [HOODIES.slice(3, 6)],
  [HOODIES.slice(6), PANTS.slice(6)],
  [PANTS.slice(3, 6)],
  [PANTS.slice(0, 3), HOODIES.slice(0, 3)],
]
type Props = { onSelect: (item: Hoodie) => void }

const portraits = [
  ['james', 'LeBron James', 'Erik Drost · CC BY 2.0'],
  ['jordan', 'Michael Jordan', 'Lipofsky Basketballphoto.com · CC BY-SA 3.0'],
  ['king', 'Dr. Martin Luther King Jr.', 'Dick DeMarsico'],
  ['ali', 'Muhammad Ali', 'Ira Rosenberg'],
]
const running = [
  'Sprinter at the start',
  'Track from above',
  'Runners climbing a ridge',
  'Stadium stairs',
]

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
            style={
              portrait ? undefined : { left: side ? '-100%' : 0, top: wall === 3 ? '-100%' : 0 }
            }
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

function Mark({ wall }: { wall: number }) {
  return (
    <svg
      className="monogram"
      viewBox="0 0 82 46"
      fill="none"
      stroke={`url(#chrome-${wall})`}
      strokeWidth="7"
      aria-label="Excelsior Sportswear"
      role="img"
    >
      <defs>
        <linearGradient id={`chrome-${wall}`} x2="0" y2="1">
          <stop stopColor="#eee2ff" />
          <stop offset=".35" stopColor="#8e6993" />
          <stop offset=".49" stopColor="white" />
          <stop offset=".55" stopColor="#462d50" />
          <stop offset="1" stopColor="#f9eaff" />
        </linearGradient>
      </defs>
      <path d="M41 4H14C0 4 0 23 14 23H35H14C0 23 0 42 14 42H41M81 4H55C41 4 41 23 55 23H68C82 23 82 42 68 42H42" />
    </svg>
  )
}

function Rack({ items, onSelect }: Props & { items: Hoodie[] }) {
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
      <div className="clothes">
        {items.map((item) => (
          <button
            id={`rack-${item.id}`}
            key={item.id}
            aria-label={item.name}
            onClick={() => onSelect(item)}
          >
            <svg className="hook" viewBox="0 0 32 54" fill="none" aria-hidden>
              <path d="M5 15a11 11 0 1 1 18 8Q16 27 16 34V51" stroke="#554632" strokeWidth="6" />
              <path d="M5 15a11 11 0 1 1 18 8Q16 27 16 34V51" stroke="#ffdfae" strokeWidth="2.6" />
            </svg>
            <div className={'garment ' + item.kind}>
              <Image
                fill
                src={item.kind === 'hoodie' ? `/rack/${item.id}.webp` : item.image}
                alt=""
                draggable={false}
                unoptimized
                loading="eager"
              />
              {item.kind === 'pants' && <div className="clips" />}
            </div>
            <span>{item.color}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function StoreRoom({ onSelect, onReady }: Props & { onReady: () => void }) {
  const scenery = useRef<Promise<unknown> | undefined>(undefined)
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
    Promise.allSettled([scenery.current, ...images.map((image) => image.decode())]).then(reveal)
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
    scenery.current = background?.ready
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
    // Keep the horizon upright even when looking straight toward the ceiling.
    const limitPitch = (angle: number) => Math.max(-quarter, Math.min(quarter, angle))
    let pitch = 0,
      targetPitch = 0,
      yaw = 0,
      target = 0,
      frame = 0,
      horizontalRate = 0,
      verticalRate = 0,
      last = 0
    function draw() {
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      background?.draw()
      renderer.render(scene, camera)
    }
    function resize() {
      const w = host.clientWidth,
        h = host.clientHeight
      if (!w || !h) return
      // Use continuous framing across orientation changes. A full drag pans
      // one visible field of view, even on tall screens with a short focal length.
      const focal = Math.max(Math.min(h * 0.77, w * 0.505), w * 0.41)
      horizontalRate = (2 * Math.atan(w / (2 * focal))) / w
      verticalRate = Math.min(quarter, 2 * Math.atan(h / (2 * focal))) / h
      camera.aspect = w / h
      camera.fov = (2 * Math.atan(h / (2 * focal)) * 180) / Math.PI
      camera.updateProjectionMatrix()
      background?.resize(w, h)
      renderer.setSize(w, h)
      draw()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    const lifted = new MutationObserver(() => {
      const buttons = Array.from(host.querySelectorAll('.clothes button'))
      background?.lift(buttons.findIndex((button) => button.classList.contains('lifted')))
      draw()
    })
    lifted.observe(host, { subtree: true, attributes: true, attributeFilter: ['class'] })
    resize()
    function animate(t: number) {
      const blend = 1 - Math.exp(-Math.max(0, t - last) / 105)
      yaw += (target - yaw) * blend
      pitch += (targetPitch - pitch) * blend
      if (Math.abs(targetPitch - pitch) < 0.0004) pitch = targetPitch
      last = t
      if (Math.abs(target - yaw) < 0.0004) yaw = target
      draw()
      frame = yaw === target && pitch === targetPitch ? 0 : requestAnimationFrame(animate)
    }
    function turn(angle: number, tilt = targetPitch) {
      targetPitch = limitPitch(tilt)
      target = angle
      if (reduced.matches) {
        pitch = targetPitch
        yaw = target
        draw()
      } else if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(animate)
      }
    }
    let drag: {
      id: number
      x: number
      y: number
      moved: boolean
    } | null = null
    let suppress = false
    // Only keyboard navigation eases toward a target. Direct manipulation
    // always cancels any unfinished turn and stops where the user stops.
    function pan(dx: number, dy: number) {
      cancelAnimationFrame(frame)
      frame = 0
      yaw += dx * horizontalRate
      pitch = limitPitch(pitch + dy * verticalRate)
      target = yaw
      targetPitch = pitch
      if (dx || dy) draw()
    }
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0) return
      pan(0, 0)
      suppress = false
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        moved: false,
      }
    }
    function move(e: PointerEvent) {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      if (!drag.moved && Math.hypot(dx, dy) < 5) return
      drag.moved = true
      host.setPointerCapture(e.pointerId)
      drag.x = e.clientX
      drag.y = e.clientY
      pan(dx, dy)
    }
    function up(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return
      suppress = drag.moved
      drag = null
    }
    function click(e: MouseEvent) {
      if (suppress && e.detail) {
        e.stopPropagation()
        e.preventDefault()
      }
      suppress = false
    }
    function wheel(e: WheelEvent) {
      if (e.ctrlKey) return
      e.preventDefault()
      if (drag) return
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? host.clientHeight : 1
      const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX
      pan(-dx * unit, e.shiftKey ? 0 : -e.deltaY * unit)
    }
    function key(e: KeyboardEvent) {
      if (drag || host.closest('[inert]') || document.querySelector('dialog[open]')) return
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault()
        turn(target, targetPitch + ((e.key === 'ArrowUp' ? 1 : -1) * quarter) / 6)
      } else if (e.key === 'Home') {
        e.preventDefault()
        turn(target, 0)
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        turn((Math.round(target / quarter) + (e.key === 'ArrowLeft' ? 1 : -1)) * quarter)
      }
    }
    function focus(e: FocusEvent) {
      if (drag) return
      const button = e.target as HTMLElement
      if (!button.matches('button:focus-visible, .wall-print a:focus-visible')) return
      const index = panels.findIndex((panel) => panel.contains(button))
      if (index < 0) return
      const offset = Number(button.closest<HTMLElement>('[data-offset]')?.dataset.offset || 0)
      const angle = -index * quarter - Math.atan(offset / 650)
      turn(angle + Math.round((yaw - angle) / (4 * quarter)) * 4 * quarter, 0)
    }
    const ctrl = new AbortController()
    const { signal } = ctrl
    host.addEventListener('pointerdown', down, { signal })
    host.addEventListener('pointermove', move, { signal })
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
      ctrl.abort()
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
            <Mark wall={i} />
            <div className="wall-name" aria-hidden="true">
              EXCELSIOR
            </div>
            {walls[i].map((items, j) => {
              const { x, scale } = rackLayout(i)[j]
              return (
                <div
                  className="stand"
                  key={j}
                  data-offset={x}
                  style={{ transform: `translate3d(${x}px,0,150px) scale(${scale})` }}
                >
                  <Rack items={items} onSelect={onSelect} />
                </div>
              )
            })}
          </>,
          panel,
          i.toString(),
        ),
      )}
    </div>
  )
}
