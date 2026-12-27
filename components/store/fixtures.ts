import {
  CanvasTexture,
  EquirectangularReflectionMapping,
  SRGBColorSpace,
  MixOperation,
  CatmullRomCurve3,
  TubeGeometry,
  Vector3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  Object3D,
  PlaneGeometry,
  Scene,
} from 'three'

import { HOODIES, PANTS } from '@/lib/products'

// Each SKU has one home on the four continuous rails.
const featured = [6, 3, 4, 5, 7]
const classics = [8, 0, 1, 2]
export const walls = [
  featured.map((i) => HOODIES[i]),
  classics.map((i) => HOODIES[i]),
  featured.map((i) => PANTS[i]),
  classics.map((i) => PANTS[i]),
]

export function hangerPose(index: number, active: number, count: number) {
  const spacing = count === 5 ? 117 : 150
  const offset = index - active
  const x = (index - (count - 1) / 2) * spacing + Math.sign(offset) * 71
  // Compensate for the wider viewing angle near each end of the rail.
  const angle = Math.sign(offset) * 1.08 - Math.atan(x / 650)
  return { x, angle: offset ? angle : 0 }
}

// A small studio environment creates moving specular bands as the camera turns.
function chromeEnvironment() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createLinearGradient(0, 0, 0, 256)
  const bands = [
    '#24152e',
    '#714693',
    '#140f1e',
    '#f5edff',
    '#5d536c',
    '#171220',
    '#09080d',
    '#ac71d5',
    '#ffffff',
    '#231932',
    '#16131e',
  ]
  bands.forEach((color, i) => gradient.addColorStop(i / (bands.length - 1), color))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 512, 256)
  for (let x = 20; x < 512; x += 128) {
    ctx.fillStyle = '#f8f1ff'
    ctx.fillRect(x, 64, 12, 145)
    ctx.fillStyle = '#1a1422'
    ctx.fillRect(x + 15, 48, 25, 172)
  }
  const map = new CanvasTexture(canvas)
  map.mapping = EquirectangularReflectionMapping
  map.colorSpace = SRGBColorSpace
  return map
}

export function installFixtures(scene: Scene) {
  const group = new Group()
  scene.add(group)
  group.add(new HemisphereLight(0xf7d7ff, 0x77558a, 1.1))
  for (let i = 0; i < 4; i++) {
    const phi = (i * Math.PI) / 2 + 0.35
    const light = new DirectionalLight(i % 2 ? 0xe0a7ff : 0xffedff, 1.3)
    light.position.set(Math.cos(phi), 0.8, Math.sin(phi))
    group.add(light)
  }
  const tube = new CylinderGeometry(1, 1, 1, 32)
  const environment = chromeEnvironment()
  const finish = new MeshPhongMaterial({
    specular: 0xffffff,
    shininess: 58,
    envMap: environment,
    combine: MixOperation,
    reflectivity: 0.49,
  })
  const metal = new InstancedMesh(tube, finish, 256)
  metal.count = 0
  group.add(metal)
  const piece = new Object3D(),
    frame = new Object3D()
  frame.add(piece)
  const steel = 0xa590ae,
    graphite = 0x292a2c,
    rubber = 0x1b1917
  function cylinder(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    tint: number,
    axis: 'x' | 'y' | 'z' = 'y',
  ) {
    piece.position.set(x, y, z)
    piece.rotation.set(axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0)
    piece.scale.set(r, h, r)
    piece.updateWorldMatrix(true, false)
    metal.setMatrixAt(metal.count, piece.matrixWorld)
    metal.setColorAt(metal.count++, new Color(tint))
  }
  // Rail radius 8, hook radius 2. The hook is tangent to the top of the rail.
  const curve = new CatmullRomCurve3([
    new Vector3(-8, -2, -10),
    new Vector3(-6, 6, -8),
    new Vector3(0, 10, 0),
    new Vector3(6, 6, 8),
    new Vector3(8, 0, 10),
    new Vector3(6, -7, 8),
    new Vector3(0, -15, 0),
    new Vector3(0, -27, 0),
    new Vector3(0, -35, 0),
  ])
  const hookShape = new TubeGeometry(curve, 40, 2, 12, false)
  const chrome = new MeshPhongMaterial({ color: 0xa2a4a6, specular: 0xffffff, shininess: 40 })
  const hooks: Mesh[] = []
  const shade = document.createElement('canvas')
  shade.width = shade.height = 128
  const ctx = shade.getContext('2d')!
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#0007')
  gradient.addColorStop(1, '#0000')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const map = new CanvasTexture(shade)
  const shadow = new MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  const patch = new PlaneGeometry(210, 280)
  for (let side = 0; side < 4; side++) {
    const wall = new Group()
    wall.rotation.y = (-side * Math.PI) / 2
    group.add(wall)

    frame.rotation.y = wall.rotation.y
    frame.position.set(0, -350, -650).applyEuler(frame.rotation)
    cylinder(0, 454, 0, 8, 785, steel, 'x')
    const count = walls[side].length
    for (let slot = 0; slot < count; slot++) {
      const hook = new Mesh(hookShape, chrome)
      const { x } = hangerPose(slot, Math.floor(count / 2), count)
      hook.position.set(x, 104, -650)
      hooks.push(hook)
      wall.add(hook)
    }
    for (const sign of [-1, 1]) {
      const u = sign * 391
      cylinder(u, 236, 0, 9, 446, steel)
      cylinder(u, 453, 0, 13, 27, graphite)
      cylinder(u, 468, 0, 11, 4, steel)
      cylinder(u, 453, 13, 3, 3, rubber, 'z')
      cylinder(u, 453, 15, 1.5, 2, graphite, 'z')
      for (const y of [38, 130, 434]) {
        cylinder(u, y, 0, 10, 9, graphite)
        cylinder(u, y + 5, 0, 10, 2, rubber)
      }
      cylinder(u, 17, 0, 10, 138, steel, 'z')
      cylinder(u, 23, 0, 14, 19, graphite)
      for (const end of [-1, 1]) {
        cylinder(u, 17, end * 68, 10.5, 6, graphite, 'z')
        cylinder(u, 5, end * 56, 12, 10, rubber)
      }
      // Keep tight wheel shadows inside the broader pool of shade under the stand.
      for (const end of [-1, 1]) {
        const wheel = new Mesh(patch, shadow)
        wheel.rotation.x = -Math.PI / 2
        wheel.scale.set(0.38, 0.15, 1)
        wheel.position.set(u, -348, -650 + end * 56)
        wall.add(wheel)
      }
      const contact = new Mesh(patch, shadow)
      contact.rotation.x = -Math.PI / 2
      contact.position.set(u, -349, -650)
      wall.add(contact)
    }
  }
  return {
    slide(index: number, x: number) {
      hooks[index].position.x = x
    },
    lift(index: number) {
      hooks.forEach((hook, i) => {
        hook.visible = i !== index
      })
    },
    dispose() {
      scene.remove(group)
      for (const item of [hookShape, chrome, metal, tube, finish, environment, map, shadow, patch])
        item.dispose()
    },
  }
}
