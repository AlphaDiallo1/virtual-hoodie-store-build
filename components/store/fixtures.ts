import {
  CanvasTexture,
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

// Coordinates are shared with the CSS3D garment layer, relative to the rack feet.
export function rackLayout(side: number) {
  return side % 2
    ? [
        { x: -358, scale: 0.79 },
        { x: 358, scale: 0.79 },
      ]
    : [{ x: 0, scale: 1 }]
}

export function installFixtures(scene: Scene) {
  const group = new Group()
  scene.add(group)
  group.add(new HemisphereLight(0xffffff, 0x999999, 1.1))
  for (let i = 0; i < 4; i++) {
    const phi = (i * Math.PI) / 2 + 0.35
    const light = new DirectionalLight(i % 2 ? 0xffffff : 0xf6f9ff, 1.3)
    light.position.set(Math.cos(phi), 0.8, Math.sin(phi))
    group.add(light)
  }
  const tube = new CylinderGeometry(1, 1, 1, 32)
  const finish = new MeshPhongMaterial({ specular: 0xffffff, shininess: 58 })
  const metal = new InstancedMesh(tube, finish, 256)
  metal.count = 0
  group.add(metal)
  const piece = new Object3D(),
    frame = new Object3D()
  frame.add(piece)
  const steel = 0x98989a,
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
  const fabric = new PlaneGeometry(144, 746, 96, 18)
  const points = fabric.attributes.position
  for (let j = 0; j < points.count; j++) {
    const y = points.getY(j) / 746
    const phase = points.getX(j) * 0.245 + 0.4 * Math.cos(y * 6 + points.getX(j) * 0.025)
    points.setZ(j, (9 + 3 * y) * Math.sin(phase) + 2 * Math.cos(2 * phase))
  }
  fabric.computeVertexNormals()
  const velvet = new MeshPhongMaterial({ color: 0x898988, specular: 0x181818, shininess: 7 })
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
    for (const sign of [-1, 1]) {
      const curtain = new Mesh(fabric, velvet)
      curtain.position.set(710 * sign, 32, -774)
      wall.add(curtain)
    }
    for (const { x, scale } of rackLayout(side)) {
      frame.rotation.y = wall.rotation.y
      frame.position.set(x, -350, -650).applyEuler(frame.rotation)
      frame.scale.setScalar(scale)
      cylinder(0, 454, 0, 8, 785, steel, 'x')
      // Match the 730-unit garment row in the CSS3D layer.
      for (const slot of [-1, 0, 1]) {
        const hook = new Mesh(hookShape, chrome)
        hook.position.set(x + (scale * slot * 730) / 3, -350 + 454 * scale, -650)
        hook.scale.setScalar(scale)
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
          wheel.scale.set(0.38 * scale, 0.15 * scale, 1)
          wheel.position.set(x + u * scale, -348, -650 + end * 56 * scale)
          wall.add(wheel)
        }
        const contact = new Mesh(patch, shadow)
        contact.rotation.x = -Math.PI / 2
        contact.position.set(x + u * scale, -349, -650)
        wall.add(contact)
      }
    }
  }
  return {
    lift(index: number) {
      hooks.forEach((hook, i) => {
        hook.visible = i !== index
      })
    },
    dispose() {
      scene.remove(group)
      for (const item of [hookShape, chrome, metal, tube, finish, fabric, velvet, map, shadow, patch])
        item.dispose()
    },
  }
}
