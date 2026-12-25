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
  wash.addColorStop(0, '#302639')
  wash.addColorStop(0.72, '#47334e')
  wash.addColorStop(1, '#120f19')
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
      ctx.scale(1, 4)
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 110)
      glow.addColorStop(0, '#e6aaff85')
      glow.addColorStop(0.45, '#bf6fff36')
      glow.addColorStop(1, '#b775ff00')
      ctx.fillStyle = glow
      ctx.fillRect(-110, -110, 220, 220)
      ctx.restore()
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
  const light = new MeshBasicMaterial({ color: 0xa668c8 })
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
    lift: fixtures.lift,
    resize: (w: number, h: number) => renderer.setSize(w, h),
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
