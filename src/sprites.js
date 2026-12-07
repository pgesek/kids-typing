// Pure sprite logic: no DOM, no canvas. Everything here is unit-tested.

export const MAX_SPRITES = 60
export const SPRITE_LIFE = 7 // seconds
const POP_IN = 0.35 // seconds of the "pop" scale-in animation
const FADE_OUT = 1 // seconds of fade at the end of life

/**
 * Turns a KeyboardEvent.key into the character to show, or null if the key
 * isn't a printable letter or digit.
 * @param {string} key
 * @returns {string | null}
 */
export function printableChar(key) {
  if (typeof key !== 'string' || [...key].length !== 1) return null
  return /^[\p{L}\p{N}]$/u.test(key) ? key.toUpperCase() : null
}

/**
 * Creates a sprite at (x, y) on a screen of the given size.
 * @param {import('./themes.js').Creature} creature
 * @param {number} x
 * @param {number} y
 * @param {{ width: number, height: number }} screen
 * @param {() => number} [random]
 */
export function createSprite(creature, x, y, screen, random = Math.random) {
  const unit = Math.min(screen.width, screen.height)
  const size = unit * (0.09 + random() * 0.07)
  const dir = random() < 0.5 ? -1 : 1
  let vx = 0
  let vy = 0
  if (creature.motion === 'glide') vx = dir * unit * (0.08 + random() * 0.08)
  if (creature.motion === 'rise') vy = -unit * (0.05 + random() * 0.05)
  if (creature.motion === 'fall') vy = unit * (0.04 + random() * 0.04)
  return {
    creature,
    emoji: creature.emoji,
    motion: creature.motion,
    x,
    y,
    baseY: y,
    vx,
    vy,
    size,
    dir,
    age: 0,
    rotation: 0,
    spin: creature.motion === 'fall' ? (random() - 0.5) * 2 : 0,
    phase: random() * Math.PI * 2,
  }
}

/**
 * Adds a sprite, dropping the oldest ones so there are never more than max.
 * Returns a new array.
 */
export function addSprite(sprites, sprite, max = MAX_SPRITES) {
  const next = [...sprites, sprite]
  return next.length > max ? next.slice(next.length - max) : next
}

/**
 * Moves sprites forward by dt seconds and removes the finished ones.
 * Returns a new array; sprites are updated in place for speed.
 * @param {ReturnType<typeof createSprite>[]} sprites
 * @param {number} dt
 * @param {{ width: number, height: number }} screen
 */
export function updateSprites(sprites, dt, screen) {
  const alive = []
  for (const s of sprites) {
    s.age += dt
    s.x += s.vx * dt
    if (s.motion === 'glide') {
      s.baseY += s.vy * dt
      s.y = s.baseY + Math.sin(s.age * 3 + s.phase) * s.size * 0.3
    } else {
      s.y += s.vy * dt
      s.x += Math.sin(s.age * 2 + s.phase) * s.size * 0.4 * dt
    }
    s.rotation += s.spin * dt
    if (!isFinished(s, screen)) alive.push(s)
  }
  return alive
}

function isFinished(s, screen) {
  if (s.age >= SPRITE_LIFE) return true
  const m = s.size
  return s.x < -m || s.x > screen.width + m || s.y < -m || s.y > screen.height + m
}

/** Scale (pop-in with a little overshoot) and opacity (fade-out) for drawing. */
export function spriteLook(s) {
  let scale = 1
  if (s.age < POP_IN) {
    // easeOutBack: 0 -> ~1.1 -> 1
    const u = s.age / POP_IN - 1
    scale = Math.max(0, 1 + 2.70158 * u ** 3 + 1.70158 * u ** 2)
  }
  const left = SPRITE_LIFE - s.age
  const alpha = left < FADE_OUT ? Math.max(0, left / FADE_OUT) : 1
  return { scale, alpha }
}

/**
 * Limits how often a held-down key spawns sprites.
 * @param {number} intervalMs
 */
export function createRepeatLimiter(intervalMs = 150) {
  let last = -Infinity
  return (now, isRepeat) => {
    if (isRepeat && now - last < intervalMs) return false
    last = now
    return true
  }
}
