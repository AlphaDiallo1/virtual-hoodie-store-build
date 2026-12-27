import { televisions } from './televisions'
import { installFixtures } from './fixtures'
import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three'

function wallMap() {
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 800
  const ctx = canvas.getContext('2d')!
  const base = ctx.createLinearGradient(0, 0, 0, 800)
  base.addColorStop(0, '#aaa9a6')
  base.addColorStop(0.09, '#d6d5d1')
  base.addColorStop(0.68, '#e7e6e2')
  base.addColorStop(0.97, '#cfceca')
  base.addColorStop(1, '#aaa9a6')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 1600, 800)
  for (const x of [280, 800, 1320]) {
    ctx.save()
    ctx.translate(x, 124)
    ctx.scale(1, 1.9)
    const spot = ctx.createRadialGradient(0, 0, 0, 0, 0, 315)
    spot.addColorStop(0, '#fffffff5')
    spot.addColorStop(0.6, '#ffffff75')
    spot.addColorStop(1, '#ffffff00')
    ctx.fillStyle = spot
    ctx.fillRect(-315, -90, 630, 460)
    ctx.restore()
  }
  for (let x = 160; x < 1600; x += 320) {
    ctx.fillStyle = '#00000016'
    ctx.fillRect(x, 0, 1, 784)
    ctx.fillStyle = '#ffffff70'
    ctx.fillRect(x + 1, 0, 2, 784)
  }
  ctx.fillStyle = '#bcbcb9'
  ctx.fillRect(0, 780, 1600, 4)
  ctx.fillStyle = '#f4f4f1'
  ctx.fillRect(0, 784, 1600, 10)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

function ceilingMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1600
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#e2e2de'
  ctx.fillRect(0, 0, 1600, 1600)
  for (let i = 0; i < 1600; i += 100) {
    ctx.fillStyle = '#c9c9c6'
    ctx.fillRect(i, 0, 7, 1600)
    ctx.fillRect(0, i, 1600, 7)
    ctx.fillStyle = '#a8a8a6'
    ctx.fillRect(i, 0, 2, 1600)
    ctx.fillRect(0, i, 1600, 2)
  }
  ctx.translate(800, 800)
  for (let side = 0; side < 4; side++) {
    ctx.rotate(Math.PI / 2)
    for (const x of [-440, 40]) {
      ctx.fillStyle = '#9d9e9c'
      ctx.fillRect(x, -527, 400, 54)
      ctx.shadowColor = '#ffffff'
      for (const width of [92, 26, 8]) {
        ctx.shadowBlur = width
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(x + 12, -510, 376, 6)
        ctx.fillRect(x + 12, -496, 376, 6)
      }
      ctx.shadowBlur = 0
    }
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

function floorMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1600
  const ctx = canvas.getContext('2d')!
  const wash = ctx.createRadialGradient(800, 800, 100, 800, 800, 1000)
  wash.addColorStop(0, '#f3f3f0')
  wash.addColorStop(0.72, '#d3d2cf')
  wash.addColorStop(1, '#92928f')
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, 1600, 1600)
  // Long, soft pools of reflected tube light on polished concrete.
  for (let side = 0; side < 4; side++) {
    ctx.save()
    ctx.translate(800, 800)
    ctx.rotate((side * Math.PI) / 2)
    for (const x of [-510, -280, 0, 280, 510]) {
      ctx.save()
      ctx.translate(x, -720)
      ctx.scale(0.84, 4)
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 110)
      glow.addColorStop(0, '#ffffffdb')
      glow.addColorStop(0.45, '#ffffff66')
      glow.addColorStop(1, '#ffffff00')
      ctx.fillStyle = glow
      ctx.fillRect(-110, -110, 220, 220)
      ctx.restore()
    }
    // Anchor the TV cabinets and pick up the cool spill from the glass.
    if (side % 2 === 0) {
      for (const x of [-544, 544]) {
        ctx.save()
        ctx.translate(x, -665)
        ctx.transform(1, 0, -x / 665, 1, 0, 0)
        const reflection = ctx.createLinearGradient(0, 0, 0, 350)
        reflection.addColorStop(0, '#19191adc')
        reflection.addColorStop(0.16, '#46464866')
        reflection.addColorStop(0.65, '#36363830')
        reflection.addColorStop(1, '#25252500')
        ctx.fillStyle = reflection
        ctx.filter = 'blur(15px)'
        ctx.fillRect(-96, -45, 192, 395)
        ctx.restore()
      }
    }
    ctx.restore()
  }
  for (let i = 0; i < 32000; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff09' : '#00000008'
    ctx.fillRect(Math.random() * 1600, Math.random() * 1600, Math.random() * 29, 1)
  }
  ctx.strokeStyle = '#00000019'
  for (let x = 0; x < 1600; x += 320) {
    for (let y = 0; y < 1600; y += 320) ctx.strokeRect(x, y, 320, 320)
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

export function architecture(host: HTMLElement, camera: PerspectiveCamera) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true })
  if (!context) return null
  const renderer = new WebGLRenderer({ canvas, context })
  const room = new Scene()
  const wall = wallMap()
  const draw = () => renderer.render(room, camera)
  const tv = televisions(room, draw)
  const ready = tv.ready
  const material = new MeshBasicMaterial({ map: wall })
  const panel = new PlaneGeometry(1600, 800)
  for (let i = 0; i < 4; i++) {
    const face = new Mesh(panel, material)
    face.rotation.y = (-i * Math.PI) / 2
    face.translateZ(-800)
    face.position.y = 50
    room.add(face)
  }
  const surface = new PlaneGeometry(1600, 1600)
  const lid = ceilingMap()
  const ceiling = new Mesh(surface, new MeshBasicMaterial({ map: lid }))
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.y = 450
  const tiles = floorMap()
  tiles.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  const floor = new Mesh(surface, new MeshBasicMaterial({ map: tiles }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -350
  room.add(floor, ceiling)
  const trim = new PlaneGeometry(1320, 4)
  const light = new MeshBasicMaterial({ color: 0xffffff })
  for (let i = 0; i < 4; i++) {
    const bar = new Mesh(trim, light)
    bar.rotation.y = (i * Math.PI) / 2
    bar.translateZ(-660)
    bar.position.y = 449
    bar.rotateX(Math.PI / 2)
    room.add(bar)
  }
  const fixtures = installFixtures(room)
  host.prepend(canvas)
  return {
    slide: fixtures.slide,
    lift: fixtures.lift,
    resize(w: number, h: number) {
      // Match dense displays without allocating a full 3x framebuffer on large phones.
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3000000 / (w * h)))
      renderer.setDrawingBufferSize(w, h, Math.max(1, ratio))
      canvas.style.width = w + 'px'
      canvas.style.height = h + 'px'
    },
    draw,
    ready,
    dispose() {
      tv.dispose()
      fixtures.dispose()
      for (const resource of [
        wall,
        tiles,
        lid,
        material,
        light,
        ceiling.material,
        floor.material,
        panel,
        surface,
        trim,
        renderer,
      ])
        resource.dispose()
      canvas.remove()
    },
  }
}
