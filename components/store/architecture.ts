import { televisions } from './televisions'
import { installFixtures } from './fixtures'
import {
  CanvasTexture,
  Texture,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three'

function ceilingMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1600
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#19141f'
  ctx.fillRect(0, 0, 1600, 1600)
  for (let i = 0; i < 1600; i += 100) {
    ctx.fillStyle = '#0c0a0f'
    ctx.fillRect(i, 0, 7, 1600)
    ctx.fillRect(0, i, 1600, 7)
    ctx.fillStyle = '#42304a'
    ctx.fillRect(i, 0, 2, 1600)
    ctx.fillRect(0, i, 1600, 2)
  }
  ctx.translate(800, 800)
  for (let side = 0; side < 4; side++) {
    ctx.rotate(Math.PI / 2)
    for (const x of [-440, 40]) {
      ctx.fillStyle = '#08060b'
      ctx.fillRect(x, -527, 400, 54)
      ctx.shadowColor = '#bb4eff'
      for (const width of [92, 26, 8]) {
        ctx.shadowBlur = width
        ctx.fillStyle = '#f3dfff'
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
  wash.addColorStop(0, '#16141d')
  wash.addColorStop(0.72, '#302438')
  wash.addColorStop(1, '#0b0810')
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
      glow.addColorStop(0, '#e6aaffaa')
      glow.addColorStop(0.45, '#bf6fff36')
      glow.addColorStop(1, '#b775ff00')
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
        reflection.addColorStop(0, '#05030af0')
        reflection.addColorStop(0.16, '#a597c055')
        reflection.addColorStop(0.65, '#25133235')
        reflection.addColorStop(1, '#150f1e00')
        ctx.fillStyle = reflection
        ctx.filter = 'blur(15px)'
        ctx.fillRect(-96, -45, 192, 395)
        ctx.restore()
      }
    }
    ctx.restore()
  }
  for (let i = 0; i < 32000; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff09' : '#00000014'
    ctx.fillRect(Math.random() * 1600, Math.random() * 1600, Math.random() * 29, 1)
  }
  ctx.strokeStyle = '#00000035'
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
  const backdrop = new Image()
  backdrop.src = '/signal/wall.webp'
  const wall = new Texture(backdrop)
  wall.colorSpace = SRGBColorSpace
  const draw = () => renderer.render(room, camera)
  const tv = televisions(room, draw)
  const ready = Promise.allSettled([
    tv.ready,
    backdrop.decode().then(() => {
      if (!canvas.isConnected) return
      wall.needsUpdate = true
      draw()
    }),
  ])
  const material = new MeshBasicMaterial({ map: wall, color: 0xd5ccd9 })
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
  const light = new MeshBasicMaterial({ color: 0xbc81db })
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
