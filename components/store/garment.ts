import * as T from 'three'
import type { Hoodie } from '@/lib/products'

const dyes: Record<string, string> = {
  black: '#222226',
  grey: '#a6a4a2',
  navy: '#222e5c',
  'royal-blue': '#123dce',
  red: '#c20c2b',
  burgundy: '#80162d',
  tan: '#ceac8b',
  cream: '#efe3d1',
  yellow: '#ffdc69',
}
const { sin, cos, PI } = Math
const tau = 2 * PI
const bell = (n: number) => Math.exp(-n * n)
// Cross-sections measured down from the crown or waistband, in model units.
type Ring = [height: number, widthRadius: number, depthRadius: number, x?: number, z?: number]
type Point = (u: number, v: number) => T.Vector3

function fabricMap() {
  const data = new Uint8Array(256 * 256)
  for (let i = 0; i < data.length; i++) data[i] = 125 + Math.random() * 65 + 25 * sin((i * PI) / 2)
  const texture = new T.DataTexture(data, 256, 256, T.RedFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(6, 4)
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

export function makeGarment(item: Hoodie) {
  const model = new T.Group()
  const yarn = fabricMap()
  const tone = dyes[item.id.replace('pants-', '')]
  const cloth = new T.MeshStandardMaterial({
    color: tone,
    roughness: 0.96,
    side: T.DoubleSide,
    bumpMap: yarn,
    bumpScale: 0.22,
  })
  const edge = cloth.clone()
  edge.color.multiplyScalar(0.74)
  const black = new T.MeshStandardMaterial({ color: 0x17171c, side: T.DoubleSide, roughness: 1 })
  const inside = new T.MeshBasicMaterial({ color: 0x08080b, side: T.DoubleSide })
  const bone = new T.MeshStandardMaterial({ color: 0xf1e3cc, side: T.DoubleSide })
  const print = new T.MeshBasicMaterial({
    color: item.logo === 'black' || item.id === 'red' ? 0x101013 : 0xf9f8f5,
  })
  function add(geometry: T.BufferGeometry, material: T.Material) {
    const mesh = new T.Mesh(geometry, material)
    model.add(mesh)
    return mesh
  }
  function surface(at: Point, mat: T.Material = cloth, n = 80, m = 80, closed = true) {
    const positions = [],
      uv = [],
      indices = []
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const p = at(i / n, j / m)
        positions.push(p.x, p.y, p.z)
        uv.push(i / n, 1 - j / m)
        const k = j * (n + 1) + i
        if (i && j) indices.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    if (closed) {
      const normal = geo.getAttribute('normal')
      for (let j = 0; j <= m; j++) {
        const a = j * (n + 1),
          b = a + n
        const v = new T.Vector3()
          .fromBufferAttribute(normal, a)
          .add(new T.Vector3().fromBufferAttribute(normal, b))
          .normalize()
        normal.setXYZ(a, v.x, v.y, v.z)
        normal.setXYZ(b, v.x, v.y, v.z)
      }
    }
    add(geo, mat)
    return at
  }
  function piping(path: (t: number) => T.Vector3, r = 1.6, mat: T.Material = edge, steps = 52) {
    const curve = new T.CatmullRomCurve3(Array.from({ length: steps + 1 }, (_, i) => path(i / steps)))
    add(new T.TubeGeometry(curve, steps, r, 7, false), mat)
  }
  function profile(rows: Ring[]) {
    // Smoothly interpolate the radii and centers without overshooting tight hems.
    const centers = new T.CatmullRomCurve3(rows.map(([y, , , x = 0, z = 0]) => new T.Vector3(x, 500 - y, z)))
    const radii = new T.CatmullRomCurve3(rows.map(([, w, d]) => new T.Vector3(w, d, 0)))
    return (t: number) => [centers.getPoint(t), radii.getPoint(t)]
  }
  function loft(
    rows: Ring[],
    fold: (a: number, y: number) => number = () => 0,
    mat: T.Material = cloth,
    n = 88,
  ) {
    const cross = profile(rows)
    return surface(
      (u, v) => {
        const a = tau * u,
          [o, r] = cross(v),
          f = fold(a, 500 - o.y)
        return o.add(new T.Vector3((r.x + f) * sin(a), 0, (r.y + f) * cos(a)))
      },
      mat,
      n,
      rows.length * 7,
    )
  }
  function rib(rows: Ring[], count: number) {
    const band = loft(rows, (a) => 0.58 * sin(a * count), edge, count * 4)
    piping((u) => band(u, 0.08), 1.9)
    piping((u) => band(u, 0.94), 1.6)
  }
  // Embroidery follows the fabric curvature. Text is rasterized once per model.
  function embroidery(at: Point, back = false) {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = back ? 240 : 430
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = ctx.strokeStyle = '#fff'
    if (back) {
      ctx.textAlign = 'center'
      ctx.font = '900 134px Arial,sans-serif'
      ctx.fillText('EXCELSIOR', 384, 137, 738)
      ctx.font = 'bold 64px Arial,sans-serif'
      ctx.fillText('S P O R T S W E A R', 384, 218, 650)
    } else {
      ctx.scale(9, 9)
      ctx.translate(1.5, 1)
      ctx.lineWidth = 7
      ctx.stroke(
        new Path2D(
          'M41 4H14C0 4 0 23 14 23H35H14C0 23 0 42 14 42H41M81 4H55C41 4 41 23 55 23H68C82 23 82 42 68 42H42',
        ),
      )
    }
    const mat = print.clone()
    mat.map = new T.CanvasTexture(canvas)
    mat.transparent = true
    mat.side = T.DoubleSide
    surface(at, mat, 32, 14, false)
  }
  function patch(panel: Point, center: number, width: number, v: number, height: number, back = false) {
    embroidery((s, t) => {
      const u = center + (s - 0.5) * width
      return panel(u, v + t * height).add(new T.Vector3(2 * sin(u * tau), 0, 2 * cos(u * tau)))
    }, back)
  }
  if (item.kind === 'hoodie') {
    const torso = loft(
      [
        [287, 86, 79],
        [305, 140, 100],
        [340, 199, 116],
        [380, 222, 130],
        [455, 212, 136],
        [554, 201, 132],
        [680, 201, 130],
        [798, 204, 132],
        [858, 207, 132],
        [891, 204, 126],
        [916, 195, 120],
        [929, 184, 113],
      ],
      (a, y) =>
        (3 * sin(a * 7 + y * 0.011) + 2 * sin(13 * a - y * 0.018)) * bell((y - 700) / 350) +
        6 * sin(y * 0.087 + 3 * sin(a * 4)) * bell((y - 890) / 54),
    )
    patch(torso, 0.079, 0.061, 0.285, 0.045)
    patch(torso, 0.5, 0.061, 0.264, 0.031, true)
    rib(
      [
        [917, 192, 118],
        [924, 191, 116],
        [980, 187, 112],
        [987, 184, 110],
      ],
      116,
    )
    for (const s of [-1, 1]) {
      const sleeve = loft(
        [
          [332, 20, 36, s * 162],
          [355, 52, 72, s * 188],
          [406, 70, 93, s * 211],
          [497, 76, 96, s * 236],
          [602, 74, 91, s * 259],
          [709, 73, 85, s * 278, 7],
          [763, 76, 84, s * 282, 12],
          [820, 72, 81, s * 279, 18],
          [871, 71, 76, s * 268, 23],
          [905, 61, 68, s * 263, 28],
          [921, 53, 58, s * 259, 29],
        ],
        (a, y) =>
          2.4 * sin(6 * a + s * y * 0.02) +
          3.6 * bell((y - 616) / 142) * sin(y * 0.045 + s * 3 * sin(a * 2) + sin(a)) +
          bell((y - 806) / 112) *
            (6 * sin(y * 0.098 + s * 3 * sin(a) + cos(3 * a)) + 3 * sin(0.154 * y + 2 * cos(2 * a))),
      )
      rib(
        [
          [907, 56, 64, s * 262, 27],
          [915, 55, 63, s * 259, 29],
          [972, 50, 57, s * 249, 35],
          [978, 49, 56, s * 248, 35],
        ],
        54,
      )
      piping((t) => sleeve(t, 0.185 - s * 0.054 * sin(t * tau)), 1.4)
      const slit = (v: number, u: number) => torso(s * u, 0.52 + 0.26 * v).add(new T.Vector3(s * 2, 0, 2))
      surface((u, v) => slit(v, 0.113 + 0.026 * u), edge, 8, 26, false)
      piping((t) => slit(t, 0.113), 2)
      piping((t) => slit(t, 0.139), 2)
    }
    // The hood opens at the face and closes into a rounded crown and crossover neck.
    const cap = profile([
      [7, 1, 1, 0, -5],
      [14, 51, 64],
      [33, 92, 110],
      [66, 121, 147],
      [110, 136, 161],
      [161, 138, 161],
      [222, 130, 152],
      [270, 128, 143],
      [301, 132, 133],
      [319, 118, 126],
      [335, 80, 116],
    ])
    const hood = surface(
      (u, v) => {
        const [o, r] = cap(v)
        const opening = Math.sin(PI * Math.max(0, Math.min(1, (v - 0.265) / 0.708))) ** 0.65
        const gap = opening * 0.89
        const a = gap + u * (tau - 2 * gap)
        const f = bell((v - 0.79) / 0.17) * 4 * sin(v * 43 + 3 * sin(a * 2))
        return o.add(
          new T.Vector3(
            (r.x + f) * sin(a),
            -26 * v ** 4 * cos(a),
            (r.y + f) * cos(a) + opening * 43 * Math.max(0, cos(a)) ** 3,
          ),
        )
      },
      cloth,
      104,
      112,
      false,
    )
    for (const s of [0, 1]) {
      piping((t) => hood(s, 0.265 + t * 0.715), 6, cloth, 90)
      piping((t) => hood(s ? 0.986 : 0.014, 0.265 + t * 0.715), 1.5, edge, 90)
    }
    piping((t) => hood(0.5, t), 2)
    piping((t) => hood(t, 0.91), 2)
    loft(
      [
        [49, 10, 12],
        [91, 96, 110],
        [167, 118, 123],
        [258, 110, 111],
        [322, 83, 96],
      ],
      () => 0,
      inside,
    )
    const mask = loft(
      [
        [157, 113, 123, 0, 16],
        [160, 115, 124, 0, 17],
        [193, 113, 131, 0, 23],
        [234, 111, 121, 0, 23],
        [269, 105, 112, 0, 20],
        [305, 100, 108, 0, 12],
        [346, 73, 101, 0, 10],
      ],
      (a, y) => 2 * sin(y * 0.11 + 4 * cos(a * 2)) * bell((y - 250) / 45),
      black,
    )
    piping((t) => mask(t, 0.025), 2, black)
    for (const s of [1, -1])
      piping((t) => hood(s > 0 ? 0.02 + 0.25 * t : 0.98 - 0.25 * t, 0.99 - 0.15 * t), 5, cloth)
  } else {
    rib(
      [
        [10, 159, 106],
        [22, 163, 108],
        [52, 168, 111],
        [63, 170, 112],
      ],
      88,
    )
    // Each fabric half runs all the way from waistband to hem. Open half-ellipses
    // at the hips progressively close into independent leg rings at the inseam.
    for (const s of [-1, 1]) {
      const section = profile([
        [48, 160, 104],
        [67, 171, 112],
        [108, 190, 123],
        [182, 207, 132],
        [262, 212, 126],
        [351, 212, 111],
        [471, 210, 103],
        [582, 204, 99],
        [687, 200, 97],
        [780, 204, 99],
        [863, 209, 102],
        [929, 216, 105],
        [985, 219, 107],
      ])
      const leg = surface(
        (u, v) => {
          const [o, r] = section(v)
          const y = 500 - o.y
          const split = T.MathUtils.smoothstep(y, 161, 351)
          const drift = T.MathUtils.smoothstep(y, 340, 750) * 20 + T.MathUtils.smoothstep(y, 750, 985) * 5
          const a = PI * u
          const folds =
            (3 * sin(14 * a + y * 0.012) +
              2 * cos(20 * a - y * 0.014) +
              bell((y - 850) / 175) * 5 * sin(y * 0.057 + 4 * cos(2 * a) + s)) *
            Math.min(1, 6 * sin(a) + drift * 0.1)
          const x = r.x * ((1 - split) * sin(a) + split * sin(a) ** 2) + drift - folds * cos(2 * a)
          const z = r.y * ((1 - split) * cos(a) + split * sin(2 * a)) + folds * sin(2 * a)
          return new T.Vector3(s * x, o.y, z)
        },
        cloth,
        88,
        134,
        false,
      )
      if (s > 0) patch(leg, 0.232, 0.121, 0.241, 0.034)
      piping((t) => leg(t, 0.991), 2.25)
      piping((t) => leg(0.5, 0.059 + 0.94 * t), 1.45)
      piping((t) => leg(0.314 + 0.118 * t, 0.091 + 0.174 * t), 2.4)
      const lace = (u: number, v: number) =>
        new T.Vector3(
          s * (19 + 6 * sin(v * 4)) + (u - 0.5) * 16,
          459 - v * (236 + s * 9),
          117 + 29 * sin(v * 1.85) + 1.4 * cos(u * 5) + 3 * sin(v * 8),
        )
      surface(lace, bone, 9, 48, false)
      surface(
        (u, v) => lace(0.43 + 0.14 * u, 0.925 + v * 0.055).add(new T.Vector3(0, 0, 1)),
        black,
        4,
        4,
        false,
      )
    }
  }
  return {
    model,
    dispose() {
      const materials = new Set<T.Material>([cloth, black, inside, edge, print, bone])
      model.children.forEach((child) => {
        if (child instanceof T.Mesh) {
          child.geometry.dispose()
          materials.add(child.material)
        }
      })
      for (const mat of materials) {
        if (mat instanceof T.MeshBasicMaterial) mat.map?.dispose()
        mat.dispose()
      }
      yarn.dispose()
    },
  }
}
