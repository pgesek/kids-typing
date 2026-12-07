// Scenery behind the sprites, one per theme. Canvas drawing only; checked in the browser.

export const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'

/**
 * @typedef {{ update(dt: number): void, draw(ctx: CanvasRenderingContext2D, t: number): void }} Scene
 * @param {string} themeId
 * @param {{ width: number, height: number }} screen
 * @returns {Scene}
 */
export function createScene(themeId, screen) {
  return themeId === 'space' ? spaceScene(screen) : oceanScene(screen)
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
