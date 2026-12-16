// Scenery behind the sprites, one per theme. Canvas drawing only; checked in the browser.

export const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'

/**
 * @typedef {{ update(dt: number): void, draw(ctx: CanvasRenderingContext2D, t: number): void }} Scene
 * @param {string} themeId
 * @param {{ width: number, height: number }} screen
 * @returns {Scene}
 */
export function createScene(themeId, screen) {
  if (themeId === 'space') return spaceScene(screen)
  if (themeId === 'animals') return meadowScene(screen)
  if (themeId === 'elves') return winterScene(screen)
  return oceanScene(screen)
}

const rand = (min, max) => min + Math.random() * (max - min)

// ---------- ocean: blue water, sandy floor with seaweed and coral, rising bubbles ----------

function oceanScene(screen) {
  const { width: w, height: h } = screen
  const unit = Math.min(w, h)
  const floorY = h * 0.92
  const count = Math.max(4, Math.round(w / 140))
  const decor = Array.from({ length: count }, (_, i) => ({
    emoji: i % 3 === 1 ? '🪸' : '🌿',
    x: ((i + 0.5) / count) * w + rand(-20, 20),
    size: unit * rand(0.07, 0.11),
    phase: rand(0, Math.PI * 2),
  }))
  const newBubble = (anywhere) => ({
    x: rand(0, w),
    y: anywhere ? rand(0, h) : h + 10,
    r: rand(2, 7),
    speed: rand(20, 60),
    phase: rand(0, Math.PI * 2),
  })
  const bubbles = Array.from({ length: 25 }, () => newBubble(true))

  return {
    update(dt) {
      for (let i = 0; i < bubbles.length; i++) {
        bubbles[i].y -= bubbles[i].speed * dt
        if (bubbles[i].y < -10) bubbles[i] = newBubble(false)
      }
    },
    draw(ctx, t) {
      const sea = ctx.createLinearGradient(0, 0, 0, h)
      sea.addColorStop(0, '#2fa6d9')
      sea.addColorStop(0.55, '#136ba8')
      sea.addColorStop(1, '#0b3d6b')
      ctx.fillStyle = sea
      ctx.fillRect(0, 0, w, h)

      ctx.fillStyle = '#e8c27a'
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x < w; x += 20) ctx.lineTo(x, floorY + Math.sin(x / 60) * 8)
      ctx.lineTo(w, floorY + Math.sin(w / 60) * 8)
      ctx.lineTo(w, h)
      ctx.closePath()
      ctx.fill()

      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      for (const d of decor) {
        ctx.save()
        ctx.translate(d.x, floorY + 12)
        ctx.rotate(Math.sin(t * 1.2 + d.phase) * 0.08)
        ctx.font = `${d.size}px ${EMOJI_FONT}`
        ctx.fillText(d.emoji, 0, 0)
        ctx.restore()
      }

      ctx.strokeStyle = 'rgb(255 255 255 / 0.45)'
      ctx.lineWidth = 1.5
      for (const b of bubbles) {
        ctx.beginPath()
        ctx.arc(b.x + Math.sin(t * 2 + b.phase) * 4, b.y, b.r, 0, Math.PI * 2)
        ctx.stroke()
      }
    },
  }
}

// ---------- animals: sunny sky with drifting clouds, green hills, flowers and trees ----------

function meadowScene(screen) {
  const { width: w, height: h } = screen
  const unit = Math.min(w, h)
  const hillY = h * 0.7 // top of the far hills
  const groundY = h * 0.82 // top of the near meadow
  const sun = { x: w * 0.86, y: h * 0.14, r: unit * 0.07 }
  const newCloud = (anywhere) => ({
    x: anywhere ? rand(0, w) : -unit * 0.3,
    y: rand(h * 0.06, h * 0.4),
    s: unit * rand(0.05, 0.09),
    speed: rand(6, 16),
  })
  const clouds = Array.from({ length: Math.max(3, Math.round(w / 350)) }, () => newCloud(true))
  const count = Math.max(5, Math.round(w / 120))
  const decor = Array.from({ length: count }, (_, i) => ({
    emoji: i % 4 === 1 ? '🌳' : i % 4 === 3 ? '🌷' : '🌼',
    x: ((i + 0.5) / count) * w + rand(-20, 20),
    y: groundY + (h - groundY) * rand(0.2, 0.45),
    size: unit * (i % 4 === 1 ? rand(0.12, 0.16) : rand(0.05, 0.07)),
    phase: rand(0, Math.PI * 2),
  }))
  // Trees stand behind the flowers.
  decor.sort((a, b) => b.size - a.size)

  function cloud(ctx, c) {
    ctx.beginPath()
    ctx.arc(c.x, c.y, c.s, 0, Math.PI * 2)
    ctx.arc(c.x + c.s * 1.1, c.y - c.s * 0.4, c.s * 1.2, 0, Math.PI * 2)
    ctx.arc(c.x + c.s * 2.3, c.y, c.s * 0.95, 0, Math.PI * 2)
    ctx.rect(c.x, c.y, c.s * 2.3, c.s * 0.9)
    ctx.fill()
  }

  function hill(ctx, top, amp, len, shift, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let x = 0; x < w; x += 20) ctx.lineTo(x, top + Math.sin(x / len + shift) * amp)
    ctx.lineTo(w, top + Math.sin(w / len + shift) * amp)
    ctx.lineTo(w, h)
    ctx.closePath()
    ctx.fill()
  }

  return {
    update(dt) {
      for (let i = 0; i < clouds.length; i++) {
        clouds[i].x += clouds[i].speed * dt
        if (clouds[i].x > w + clouds[i].s) clouds[i] = newCloud(false)
      }
    },
    draw(ctx, t) {
      const sky = ctx.createLinearGradient(0, 0, 0, groundY)
      sky.addColorStop(0, '#5bb8f0')
      sky.addColorStop(1, '#c9ecff')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h)

      // Sun with slowly turning rays.
      ctx.save()
      ctx.translate(sun.x, sun.y)
      ctx.rotate(t * 0.15)
      ctx.strokeStyle = 'rgb(255 214 64 / 0.8)'
      ctx.lineWidth = sun.r * 0.18
      ctx.lineCap = 'round'
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6)
        ctx.beginPath()
        ctx.moveTo(sun.r * 1.3, 0)
        ctx.lineTo(sun.r * 1.7, 0)
        ctx.stroke()
      }
      ctx.fillStyle = '#ffd83d'
      ctx.beginPath()
      ctx.arc(0, 0, sun.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      ctx.fillStyle = 'rgb(255 255 255 / 0.9)'
      for (const c of clouds) cloud(ctx, c)

      hill(ctx, hillY, h * 0.04, 140, 1, '#8fd46a')
      hill(ctx, groundY, h * 0.02, 90, 0, '#5fb548')

      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      for (const d of decor) {
        ctx.save()
        ctx.translate(d.x, d.y)
        ctx.rotate(Math.sin(t * 1.5 + d.phase) * 0.05)
        ctx.font = `${d.size}px ${EMOJI_FONT}`
        ctx.fillText(d.emoji, 0, 0)
        ctx.restore()
      }
    },
  }
}

// ---------- elves: snowy night, a string of twinkling lights, Christmas trees, falling snow ----------

const BULB_COLORS = ['#ff4d4d', '#ffd23f', '#3ddc84', '#4dabff', '#ff8fd1']

function winterScene(screen) {
  const { width: w, height: h } = screen
  const unit = Math.min(w, h)
  const hillY = h * 0.74
  const groundY = h * 0.84
  const moon = { x: w * 0.85, y: h * 0.2, r: unit * 0.06 }
  // The light string hangs in swags below the top bar; bulbs sit along it.
  const swag = Math.max(160, w / 5)
  const lightsTop = Math.max(64, h * 0.08)
  const sag = Math.min(30, h * 0.04)
  const wireY = (x) => lightsTop + Math.abs(Math.sin((x / swag) * Math.PI)) * sag
  const bulbs = Array.from({ length: Math.ceil(w / 36) + 1 }, (_, i) => ({
    x: i * 36 + 18,
    color: BULB_COLORS[i % BULB_COLORS.length],
    phase: rand(0, Math.PI * 2),
  }))
  const newFlake = (anywhere) => ({
    x: rand(0, w),
    y: anywhere ? rand(0, h) : -5,
    r: rand(1, 3.2),
    speed: rand(18, 50),
    phase: rand(0, Math.PI * 2),
  })
  const flakes = Array.from({ length: Math.round((w * h) / 9000) }, () => newFlake(true))
  const count = Math.max(4, Math.round(w / 160))
  const decor = Array.from({ length: count }, (_, i) => ({
    emoji: i % 5 === 2 ? '🎁' : '🎄',
    x: ((i + 0.5) / count) * w + rand(-25, 25),
    y: groundY + (h - groundY) * rand(0.15, 0.4),
    size: unit * (i % 5 === 2 ? rand(0.05, 0.065) : rand(0.1, 0.15)),
  }))
  decor.sort((a, b) => b.size - a.size)

  function snowHill(ctx, top, amp, len, shift, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, h)
    for (let x = 0; x < w; x += 20) ctx.lineTo(x, top + Math.sin(x / len + shift) * amp)
    ctx.lineTo(w, top + Math.sin(w / len + shift) * amp)
    ctx.lineTo(w, h)
    ctx.closePath()
    ctx.fill()
  }

  return {
    update(dt) {
      for (let i = 0; i < flakes.length; i++) {
        flakes[i].y += flakes[i].speed * dt
        if (flakes[i].y > h + 5) flakes[i] = newFlake(false)
      }
    },
    draw(ctx, t) {
      const sky = ctx.createLinearGradient(0, 0, 0, groundY)
      sky.addColorStop(0, '#0b1640')
      sky.addColorStop(0.7, '#23367a')
      sky.addColorStop(1, '#4a5fa8')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h)

      const glow = ctx.createRadialGradient(moon.x, moon.y, moon.r * 0.8, moon.x, moon.y, moon.r * 3)
      glow.addColorStop(0, 'rgb(255 248 220 / 0.35)')
      glow.addColorStop(1, 'rgb(255 248 220 / 0)')
      ctx.fillStyle = glow
      ctx.fillRect(moon.x - moon.r * 3, moon.y - moon.r * 3, moon.r * 6, moon.r * 6)
      ctx.fillStyle = '#fdf6d8'
      ctx.beginPath()
      ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2)
      ctx.fill()

      snowHill(ctx, hillY, h * 0.035, 150, 2, '#c9d8f0')
      snowHill(ctx, groundY, h * 0.02, 100, 0, '#f4f8ff')

      ctx.textAlign = 'center'
      ctx.textBaseline = 'bottom'
      for (const d of decor) {
        ctx.font = `${d.size}px ${EMOJI_FONT}`
        ctx.fillText(d.emoji, d.x, d.y)
      }

      ctx.fillStyle = '#ffffff'
      for (const f of flakes) {
        ctx.globalAlpha = 0.85
        ctx.beginPath()
        ctx.arc(f.x + Math.sin(t * 1.3 + f.phase) * 10, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // String of lights.
      ctx.strokeStyle = '#1c3b23'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, wireY(0))
      for (let x = 8; x <= w + 8; x += 8) ctx.lineTo(x, wireY(x))
      ctx.stroke()
      for (const b of bulbs) {
        const y = wireY(b.x)
        const on = 0.55 + 0.45 * Math.sin(t * 2.5 + b.phase)
        ctx.globalAlpha = 0.35 * on
        ctx.fillStyle = b.color
        ctx.beginPath()
        ctx.arc(b.x, y + 9, 11, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 0.5 + 0.5 * on
        ctx.beginPath()
        ctx.ellipse(b.x, y + 9, 4.5, 7, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.fillStyle = '#2e4d35'
        ctx.fillRect(b.x - 2.5, y - 1, 5, 4)
      }
    },
  }
}

// ---------- space: dark sky, twinkling stars drifting by, a moon surface with craters ----------

function spaceScene(screen) {
  const { width: w, height: h } = screen
  const unit = Math.min(w, h)
  const groundY = h * 0.9
  const stars = Array.from({ length: Math.round((w * h) / 6000) }, () => ({
    x: rand(0, w),
    y: rand(0, groundY),
    r: rand(0.6, 2.2),
    speed: rand(3, 14), // slow parallax drift to the left
    phase: rand(0, Math.PI * 2),
    twinkle: rand(1, 3),
  }))
  // Craters sit on the ground band, squashed for perspective.
  const craterCount = Math.max(3, Math.round(w / 220))
  const craters = Array.from({ length: craterCount }, (_, i) => ({
    x: ((i + 0.5) / craterCount) * w + rand(-30, 30),
    y: groundY + (h - groundY) * rand(0.35, 0.7),
    r: unit * rand(0.025, 0.05),
  }))
  const planet = { x: w * 0.12, y: h * 0.16, r: unit * 0.07 }

  return {
    update(dt) {
      for (const s of stars) {
        s.x -= s.speed * dt
        if (s.x < -3) {
          s.x = w + 3
          s.y = rand(0, groundY)
        }
      }
    },
    draw(ctx, t) {
      const sky = ctx.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#05051a')
      sky.addColorStop(0.6, '#1a0f45')
      sky.addColorStop(1, '#3b1a78')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h)

      for (const s of stars) {
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * s.twinkle + s.phase)
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // A ringed planet far away (drawn, not emoji, so it stays soft in the background).
      ctx.save()
      ctx.translate(planet.x, planet.y)
      ctx.globalAlpha = 0.85
      ctx.fillStyle = '#ff9f5a'
      ctx.beginPath()
      ctx.arc(0, 0, planet.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.rotate(-0.35)
      ctx.strokeStyle = '#ffd59e'
      ctx.lineWidth = planet.r * 0.12
      ctx.beginPath()
      ctx.ellipse(0, 0, planet.r * 1.7, planet.r * 0.45, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()

      // Moon surface.
      ctx.fillStyle = '#8c8aa3'
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x < w; x += 20) ctx.lineTo(x, groundY + Math.sin(x / 90) * 10)
      ctx.lineTo(w, groundY + Math.sin(w / 90) * 10)
      ctx.lineTo(w, h)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = '#6e6c86'
      for (const c of craters) {
        ctx.beginPath()
        ctx.ellipse(c.x, c.y, c.r, c.r * 0.4, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    },
  }
}
