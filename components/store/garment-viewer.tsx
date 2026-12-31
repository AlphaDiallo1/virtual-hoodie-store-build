'use client'
import { useLayoutEffect, useRef, useState } from 'react'
import * as T from 'three'
import Image from 'next/image'
import { describeHoodie, type Hoodie } from '@/lib/products'
import { makeGarment } from './garment'

export function GarmentViewer({ item }: { item: Hoodie }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [fallback, setFallback] = useState(false)
  const update = useRef<((product: Hoodie) => void) | null>(null)
  useLayoutEffect(() => {
    const node = canvas.current!
    const context = node.getContext('webgl2', { alpha: true, antialias: true })
    if (!context) {
      setFallback(true)
      return
    }
    const renderer = new T.WebGLRenderer({ canvas: node, context, alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    const scene = new T.Scene()
    const camera = new T.OrthographicCamera(-500, 500, 500, -500, 1, 4000)
    camera.position.z = 2100
    const pivot = new T.Group()
    scene.add(pivot, new T.HemisphereLight(0xffffff, 0xd3d2ce, 1.12))
    for (const [x, y, z, power] of [
      [-4, 6, 5, 2.35],
      [5, 2, 3, 0.72],
      [1, 5, -5, 3.3],
    ]) {
      const lamp = new T.DirectionalLight(0xffffff, power)
      lamp.position.set(x, y, z)
      scene.add(lamp)
    }
    let zoom = false
    const draw = () => renderer.render(scene, camera)
    function resize() {
      const w = node.clientWidth,
        h = node.clientHeight
      if (!w || !h) return
      const scale = Math.max(1030 / h, 762 / w)
      Object.assign(camera, {
        left: (-w * scale) / 2,
        right: (w * scale) / 2,
        top: (h * scale) / 2,
        bottom: (-h * scale) / 2,
      })
      camera.zoom = zoom ? 1.7 : 1
      camera.position.y = zoom ? 125 : 0
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      draw()
    }
    let current: ReturnType<typeof makeGarment> | undefined
    update.current = (product) => {
      pivot.clear()
      current?.dispose()
      current = makeGarment(product, draw)
      pivot.add(current.model)
      resize()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(node)
    let drag: { id: number; x: number; y: number; angle: number; tilt: number } | undefined
    node.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return
      node.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: pivot.rotation.y, tilt: pivot.rotation.x }
    }
    node.onpointermove = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      pivot.rotation.y = drag.angle + ((e.clientX - drag.x) * Math.PI * 1.6) / node.clientWidth
      pivot.rotation.x = T.MathUtils.clamp(drag.tilt + (e.clientY - drag.y) * 0.004, -0.32, 0.32)
      draw()
    }
    node.onlostpointercapture = () => {
      drag = undefined
    }
    node.ondblclick = () => {
      zoom = !zoom
      resize()
    }
    node.onkeydown = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        pivot.rotation.y += ((e.key === 'ArrowLeft' ? -1 : 1) * Math.PI) / 8
      else if (e.key === 'Home') pivot.rotation.set(0, 0, 0)
      else if (e.key === 'End') pivot.rotation.set(0, Math.PI, 0)
      else if (e.key === 'Enter') {
        zoom = !zoom
        resize()
      } else return
      e.preventDefault()
      draw()
    }
    return () => {
      observer.disconnect()
      update.current = null
      node.onpointerdown =
        node.onpointermove =
        node.onlostpointercapture =
        node.ondblclick =
        node.onkeydown =
          null
      current?.dispose()
      renderer.dispose()
    }
  }, [])
  useLayoutEffect(() => update.current?.(item), [item])
  if (fallback)
    return <Image fill unoptimized className="object-contain" src={item.image} alt={describeHoodie(item)} />
  return (
    <canvas
      ref={canvas}
      tabIndex={0}
      role="group"
      aria-label={
        item.name +
        '. Drag or use arrow keys to rotate. Home for front, End for back. Double-click or press Enter to zoom.'
      }
      className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
    />
  )
}
