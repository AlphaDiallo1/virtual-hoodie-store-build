import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'

type Finish = 'knit' | 'steel' | 'plaster' | 'concrete'
const size = 256
const pixels = size * size
const index = (x: number, y: number) => (y & 255) * size + (x & 255)

// Periodic height fields keep the lighting seamless across tiled panels and sleeves.
function generate(finish: Finish) {
  let seed = 39481
  const grain = Float32Array.from({ length: pixels }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296 - 0.5
  })
  const height = new Float32Array(pixels)
  const normal = new Uint8Array(pixels * 4)
  const rough = new Uint8Array(pixels * 4)
  const wave = (Math.PI * 2) / size
  for (let i = 0; i < pixels; i++) {
    const x = i % size,
      y = Math.floor(i / size)
    const fiber = grain[i]
    let r: number
    if (finish === 'knit') {
      const stitch = Math.cos(x * wave * 32 + 1.6 * Math.abs(Math.sin(y * wave * 16)))
      height[i] = 0.19 * stitch + 0.26 * fiber + 0.05 * Math.sin(y * wave * 32)
      r = 0.87 + 0.07 * stitch + 0.1 * fiber
    } else if (finish === 'steel') {
      const brush = grain[x] + 0.18 * fiber
      height[i] = 0.055 * brush
      r = 0.24 + 0.17 * brush
    } else {
      const pore = grain[index(x >> 1, y >> 1)]
      const clouds = Math.sin(x * wave * 3 + Math.cos(y * wave * 5)) * Math.cos(y * wave * 4)
      if (finish === 'plaster') {
        height[i] = 0.07 * fiber + 0.035 * pore
        r = 0.87 + 0.14 * fiber
      } else {
        const distance = Math.min(x, y, size - x, size - y)
        const grout = Math.max(0, 1 - distance / 2)
        height[i] = 0.045 * fiber + 0.024 * pore + 0.08 * clouds - 0.24 * grout
        r = 0.52 + 0.06 * clouds + 0.1 * pore + 0.3 * grout
      }
    }
    // Three.js samples the green channel for roughness.
    rough[4 * i + 1] = Math.round(r * 255)
    rough[4 * i + 3] = 255
  }
  for (let i = 0; i < pixels; i++) {
    const x = i % size,
      y = Math.floor(i / size)
    const dx = height[index(x - 1, y)] - height[index(x + 1, y)]
    const dy = height[index(x, y - 1)] - height[index(x, y + 1)]
    const scale = 127 / Math.sqrt(1 + dx * dx + dy * dy)
    normal[4 * i] = Math.round(128 + dx * scale)
    normal[4 * i + 1] = Math.round(128 + dy * scale)
    normal[4 * i + 2] = Math.round(128 + scale)
    normal[4 * i + 3] = 255
  }
  return { normal, rough }
}

// Share immutable pixels across color changes. Each renderer owns its GPU textures.
const cache = new Map<Finish, ReturnType<typeof generate>>()
export function surfaceMaps(finish: Finish, across: number, down: number) {
  const data = cache.get(finish) ?? generate(finish)
  cache.set(finish, data)
  function texture(bytes: Uint8Array) {
    const map = new DataTexture(bytes, size, size)
    map.wrapS = map.wrapT = RepeatWrapping
    map.repeat.set(across, down)
    map.magFilter = LinearFilter
    map.minFilter = LinearMipmapLinearFilter
    map.generateMipmaps = true
    map.needsUpdate = true
    return map
  }
  return { normalMap: texture(data.normal), roughnessMap: texture(data.rough) }
}
