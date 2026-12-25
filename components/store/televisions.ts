import {
  BoxGeometry,
  CanvasTexture,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Scene,
} from 'three'

function load(name: string) {
  const image = new Image()
  image.src = '/signal/' + name + '.webp'
  return image
}

// One bank of six signals drives both ends of the room.
export function televisions(room: Scene, draw: () => void) {
  const casing = load('tv')
  const footage = load('transmissions')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const body = new BoxGeometry(190, 164, 64)
  const shell = new MeshBasicMaterial({ color: 0x18121e })
  const face = new PlaneGeometry(202, 174)
  const banks = [-1, 1].map((sign) => {
    const bank = new Group()
    bank.rotation.y = sign === 1 ? 0 : Math.PI
    room.add(bank)
    return bank
  })
  const noise = document.createElement('canvas')
  noise.width = 192
  noise.height = 144
  const snow = noise.getContext('2d')!
  const pixels = snow.createImageData(192, 144)
  const screens = Array.from({ length: 6 }, (_, i) => {
    const canvas = document.createElement('canvas')
    canvas.width = 384
    canvas.height = 330
    const ctx = canvas.getContext('2d')!
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.generateMipmaps = false
    map.minFilter = LinearFilter
    const material = new MeshBasicMaterial({ map, alphaTest: 0.45 })
    for (const bank of banks) {
      const cabinet = new Mesh(body, shell)
      const glass = new Mesh(face, material)
      const x = i < 3 ? -544 : 544
      const y = 85 - (i % 3) * 174
      cabinet.position.set(x, y, -698)
      glass.position.set(x, y, -665)
      bank.add(cabinet, glass)
    }
    return { ctx, material, map }
  })
  let timer: number | undefined
  let disposed = false
  let start = 0
  function update() {
    if (disposed) return
    if (start && (document.hidden || document.querySelector('dialog[open]'))) return
    const intro = document.querySelector('.store-intro')
    if (!intro && !start) start = performance.now()
    const time = reduced.matches || intro ? 0 : (performance.now() - start) / 1000
    const data = pixels.data
    for (let k = 0; k < data.length; k += 4) {
      const v = Math.random() * 206 + 14
      data[k] = data[k + 1] = data[k + 2] = v
      data[k + 3] = 255
    }
    snow.putImageData(pixels, 0, 0)
    screens.forEach(({ ctx, map }, i) => {
      ctx.clearRect(0, 0, 384, 330)
      ctx.drawImage(casing, -36, 0, 456, 330)
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(44, 43, 294, 205, 24)
      ctx.clip()
      ctx.drawImage(noise, 44, 43, 294, 205)
      const cycle = 6.8 + i * 0.41
      const t = time + [1, 4, 1.7, 5, 1.3, 2][i]
      const phase = t % cycle
      // Crossfade through static without a white flash.
      const strength = Math.min(1, phase / 0.6, (3.6 - phase) / 0.6)
      if (strength > 0) {
        ctx.globalAlpha = strength * 0.87
        const channel = ([0, 3, 2, 0, 1, 3][i] + Math.floor(t / cycle)) % 6
        if (channel < 4) {
          ctx.drawImage(
            footage,
            (channel % 2) * 400,
            Math.floor(channel / 2) * 300,
            400,
            300,
            44,
            43,
            294,
            205,
          )
        } else {
          ctx.fillStyle = '#08080c'
          ctx.fillRect(44, 43, 294, 205)
          ctx.fillStyle = 'white'
          ctx.textAlign = 'center'
          ctx.font = 'bold 32px monospace'
          ctx.fillText(channel === 4 ? 'QUIET CLIMB' : 'EXCELSIOR', 191, 154)
        }
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = '#0906154d'
      for (let y = 43; y < 249; y += 4) ctx.fillRect(44, y, 294, 1.5)
      ctx.fillStyle = '#ffffff26'
      ctx.fillRect(44, 43 + ((time * 38 + i * 50) % 205), 294, 4)
      const shade = ctx.createRadialGradient(191, 146, 45, 191, 146, 179)
      shade.addColorStop(0, '#0000')
      shade.addColorStop(1, '#000a')
      ctx.fillStyle = shade
      ctx.fillRect(44, 43, 294, 205)
      ctx.restore()
      map.needsUpdate = true
    })
    draw()
  }
  function play() {
    clearInterval(timer)
    update()
    if (!reduced.matches)
      timer = window.setInterval(() => {
        if (!document.querySelector('.store-intro')) update()
      }, 125)
  }
  const ready = Promise.all([casing.decode(), footage.decode()])
    .then(() => {
      if (disposed) return
      play()
      reduced.addEventListener('change', play)
    })
    .catch(() => banks.forEach((bank) => (bank.visible = false)))
  return {
    ready,
    dispose() {
      disposed = true
      clearInterval(timer)
      reduced.removeEventListener('change', play)
      for (const bank of banks) room.remove(bank)
      for (const { map, material } of screens) {
        map.dispose()
        material.dispose()
      }
      body.dispose()
      shell.dispose()
      face.dispose()
    },
  }
}
