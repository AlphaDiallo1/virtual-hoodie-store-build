import {
  BoxGeometry,
  CanvasTexture,
  Group,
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
  const alien = load('alien')
  const sports = new Image()
  sports.src = '/gallery/running.webp'
  const playlist = ['alien', 'ridge', 'WORK HARD', 'stairs', 'EXCELSIOR', 'sprint', 'QUIET CLIMB']
  const offsets = [0, 2, 4, 1, 6, 3]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const body = new BoxGeometry(190, 164, 64)
  const shell = new MeshBasicMaterial({ color: 0x191919 })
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
    // Keep default trilinear mipmaps so distant scan lines blend smoothly.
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
      const v = Math.random() * 134 + 30
      data[k] = data[k + 1] = data[k + 2] = v
      data[k + 3] = 255
    }
    snow.putImageData(pixels, 0, 0)
    screens.forEach(({ ctx, map }, i) => {
      ctx.clearRect(0, 0, 384, 330)
      ctx.filter = 'grayscale(1)'
      ctx.drawImage(casing, -36, 0, 456, 330)
      ctx.filter = 'none'
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(44, 43, 294, 205, 24)
      ctx.clip()
      ctx.drawImage(noise, 44, 43, 294, 205)
      // Every cut passes through a short burst of analog snow.
      const t = time + i * 0.67 + 0.8
      const phase = t % 5
      const strength = Math.min(1, phase / 0.32, (4.7 - phase) / 0.32)
      if (strength > 0) {
        ctx.globalAlpha = strength * 0.98
        const channel = playlist[(offsets[i] + Math.floor(t / 5)) % playlist.length]
        if (channel === 'alien') {
          ctx.drawImage(alien, 44, 43, 294, 205)
        } else if (channel === 'ridge' || channel === 'stairs' || channel === 'sprint') {
          // Reuse the four-panel running photo sheet from the gallery.
          const w = sports.naturalWidth / 2
          const h = sports.naturalHeight / 2
          const x = channel === 'stairs' ? w : 0
          const y = channel === 'sprint' ? 0 : h
          ctx.drawImage(sports, x + 4, y + 4, w - 8, h - 8, 44, 43, 294, 205)
        } else {
          ctx.fillStyle = '#08080c'
          ctx.fillRect(44, 43, 294, 205)
          ctx.fillStyle = 'white'
          ctx.textAlign = 'center'
          ctx.font = 'bold 32px monospace'
          ctx.fillText(channel, 191, 154)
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
  const ready = Promise.all([casing.decode(), alien.decode(), sports.decode()])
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
