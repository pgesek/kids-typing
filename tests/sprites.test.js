import { describe, expect, it } from 'vitest'
import {
  MAX_SPRITES,
  SPRITE_LIFE,
  addSprite,
  createRepeatLimiter,
  createSprite,
  printableChar,
  spriteLook,
  updateSprites,
} from '../src/sprites.js'
import { noteForChar } from '../src/audio.js'

const STAR = { emoji: '⭐', motion: 'fall' }

const screen = { width: 1000, height: 800 }
const half = () => 0.5

describe('printableChar', () => {
  it('upper-cases letters and keeps digits', () => {
    expect(printableChar('a')).toBe('A')
    expect(printableChar('Z')).toBe('Z')
    expect(printableChar('7')).toBe('7')
  })

  it('accepts non-English letters', () => {
    expect(printableChar('ł')).toBe('Ł')
    expect(printableChar('ż')).toBe('Ż')
  })

  it('ignores named keys, punctuation and space', () => {
    for (const key of ['Shift', 'Enter', 'ArrowLeft', 'F5', ' ', '.', '', undefined]) {
      expect(printableChar(key)).toBeNull()
    }
  })
})

describe('sprites', () => {
  it('gliders move sideways, risers go up, fallers go down', () => {
    const glide = createSprite({ emoji: '🐟', motion: 'glide' }, 500, 400, screen, half)
    const float = createSprite({ emoji: '🪼', motion: 'rise' }, 500, 400, screen, half)
    const sink = createSprite({ emoji: '⭐', motion: 'fall' }, 500, 400, screen, half)
    updateSprites([glide, float, sink], 1, screen)
    expect(glide.x).not.toBe(500)
    expect(float.y).toBeLessThan(400)
    expect(sink.y).toBeGreaterThan(400)
  })

  it('removes sprites that are too old or off screen', () => {
    const old = createSprite(STAR, 500, 400, screen, half)
    old.age = SPRITE_LIFE
    const gone = createSprite(STAR, -500, 400, screen, half)
    const fresh = createSprite(STAR, 500, 400, screen, half)
    expect(updateSprites([old, gone, fresh], 0.01, screen)).toEqual([fresh])
  })

  it('keeps at most MAX_SPRITES, dropping the oldest', () => {
    let list = []
    for (let i = 0; i < MAX_SPRITES + 5; i++) {
      list = addSprite(list, { id: i })
    }
    expect(list).toHaveLength(MAX_SPRITES)
    expect(list[0]).toEqual({ id: 5 })
    expect(list.at(-1)).toEqual({ id: MAX_SPRITES + 4 })
  })

  it('pops in from nothing and fades out at the end', () => {
    const s = createSprite(STAR, 500, 400, screen, half)
    expect(spriteLook(s).scale).toBeCloseTo(0)
    s.age = 1
    expect(spriteLook(s)).toEqual({ scale: 1, alpha: 1 })
    s.age = SPRITE_LIFE - 0.5
    expect(spriteLook(s).alpha).toBeCloseTo(0.5)
  })
})

describe('createRepeatLimiter', () => {
  it('always allows fresh presses but throttles held keys', () => {
    const ok = createRepeatLimiter(150)
    expect(ok(0, false)).toBe(true)
    expect(ok(50, true)).toBe(false)
    expect(ok(160, true)).toBe(true)
    expect(ok(170, false)).toBe(true)
  })
})

describe('noteForChar', () => {
  it('gives each character a stable, audible pitch', () => {
    expect(noteForChar('A')).toBe(noteForChar('A'))
    for (const c of 'ABCXYZ019') {
      expect(noteForChar(c)).toBeGreaterThan(200)
      expect(noteForChar(c)).toBeLessThan(1000)
    }
  })
})
