import { installFixtures } from './fixtures'
import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
} from 'three'

// Bake the wall lighting once. All four sides share the same texture.
function wallMap() {
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 800
  const ctx = canvas.getContext('2d')!
  const plaster = ctx.createLinearGradient(0, 0, 0, 800)
  for (const [y, color] of [
    [0, '#161514'],
    [0.12, '#363532'],
    [0.54, '#272729'],
    [1, '#0d0d10'],
  ] as const)
    plaster.addColorStop(y, color)
  ctx.fillStyle = plaster
  ctx.fillRect(0, 0, 1600, 800)
  for (const x of [455, 800, 1145]) {
    ctx.save()
    ctx.translate(x, 30)
    ctx.scale(0.48, 1)
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 580)
    glow.addColorStop(0, '#ffe5bb29')
    glow.addColorStop(1, '#ffe5bb00')
    ctx.fillStyle = glow
    ctx.fillRect(-580, 0, 1160, 580)
    ctx.restore()
  }
  for (let x = 100; x < 1600; x += 280) {
    ctx.fillStyle = '#0006'
    ctx.fillRect(x, 0, 2, 800)
    ctx.fillStyle = '#ffffff12'
    ctx.fillRect(x + 2, 0, 1, 800)
  }
  const edges = ctx.createLinearGradient(0, 0, 1600, 0)
  edges.addColorStop(0, '#000c')
  edges.addColorStop(0.24, '#0000')
  edges.addColorStop(0.76, '#0000')
  edges.addColorStop(1, '#000c')
  ctx.fillStyle = edges
  ctx.fillRect(0, 0, 1600, 800)
  ctx.shadowColor = '#ffce8d'
  for (const blur of [60, 22, 8]) {
    ctx.shadowBlur = blur
    ctx.fillStyle = '#ffeaca'
    ctx.fillRect(0, 28, 1600, 4)
    ctx.fillStyle = '#8a7049'
    ctx.fillRect(0, 782, 1600, 2)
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
  const ceiling = new Mesh(surface, new MeshBasicMaterial({ color: 0x101011 }))
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.y = 450
  const marble = new TextureLoader().load('/store/marble-floor.png', () => {
    if (canvas.isConnected) renderer.render(room, camera)
  })
  marble.wrapS = marble.wrapT = RepeatWrapping
  marble.repeat.set(2, 2)
  marble.colorSpace = SRGBColorSpace
  marble.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  const floor = new Mesh(surface, new MeshBasicMaterial({ map: marble, color: 0xcacaca }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -350
  room.add(floor, ceiling)
  const trim = new PlaneGeometry(1320, 4)
  const light = new MeshBasicMaterial({ color: 0xe5d2af })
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
    draw: () => renderer.render(room, camera),
    dispose() {
      fixtures.dispose()
      for (const resource of [
        wall,
        marble,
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
