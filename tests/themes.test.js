import { describe, expect, it } from 'vitest'
import {
  DEFAULT_THEME,
  THEMES,
  creatureForChar,
  loadTheme,
  saveTheme,
  shouldMirror,
  themeById,
} from '../src/themes.js'

const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
const MOTIONS = ['glide', 'rise', 'fall']

function memoryStorage(initial = {}) {
  const data = { ...initial }
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v)
    },
    data,
  }
}

describe('THEMES', () => {
  it('has ocean first (the default) and space second', () => {
    expect(THEMES.map((t) => t.id)).toEqual(['ocean', 'space'])
    expect(DEFAULT_THEME.id).toBe('ocean')
  })

  it.each(THEMES)('$id has everything the game needs', (theme) => {
    expect(theme.label).toBeTruthy()
    expect(theme.title).toBeTruthy()
    expect(theme.creatures.length).toBeGreaterThanOrEqual(8)
    for (const c of [...theme.creatures, theme.digit, theme.burst]) {
      expect(MOTIONS).toContain(c.motion)
      expect(c.emoji).toBeTruthy()
      if (c.faces) expect(c.motion).toBe('glide')
    }
    expect(theme.letterFill).toMatch(/^#[0-9a-f]{6}$/i)
    expect(theme.letterStroke).toMatch(/^#[0-9a-f]{6}$/i)
    expect(theme.themeColor).toMatch(/^#[0-9a-f]{6}$/i)
    expect(['sine', 'triangle', 'square', 'sawtooth']).toContain(theme.sound.wave)
    expect(theme.sound.bend).toBeGreaterThan(0)
  })

  it('themes do not share creatures', () => {
    const [ocean, space] = THEMES.map((t) => new Set(t.creatures.map((c) => c.emoji)))
    expect([...ocean].filter((e) => space.has(e))).toEqual([])
  })
})

describe('creatureForChar', () => {
  it.each(THEMES)('$id: same letter, same creature, from this theme', (theme) => {
    expect(creatureForChar('B', theme)).toBe(creatureForChar('B', theme))
    expect(theme.creatures).toContain(creatureForChar('Ą', theme))
  })

  it.each(THEMES)("$id: digits bring the theme's star", (theme) => {
    expect(creatureForChar('0', theme)).toBe(theme.digit)
    expect(creatureForChar('9', theme)).toBe(theme.digit)
  })

  it.each(THEMES)('$id: the alphabet uses every creature', (theme) => {
    const used = new Set(ALPHABET.map((c) => creatureForChar(c, theme).emoji))
    expect(used.size).toBe(theme.creatures.length)
  })
})

describe('shouldMirror', () => {
  it('turns gliders to face where they go', () => {
    const left = { emoji: '🐟', motion: 'glide', faces: 'left' }
    const right = { emoji: '🐢', motion: 'glide', faces: 'right' }
    expect(shouldMirror(left, 10)).toBe(true)
    expect(shouldMirror(left, -10)).toBe(false)
    expect(shouldMirror(right, -10)).toBe(true)
    expect(shouldMirror(right, 10)).toBe(false)
  })

  it('never mirrors symmetric or non-gliding sprites', () => {
    expect(shouldMirror({ emoji: '🛸', motion: 'glide' }, 10)).toBe(false)
    expect(shouldMirror({ emoji: '🚀', motion: 'rise', faces: 'right' }, -10)).toBe(false)
  })
})

describe('theme storage', () => {
  it('saves and loads the chosen theme', () => {
    const storage = memoryStorage()
    expect(loadTheme(storage)).toBe(DEFAULT_THEME)
    saveTheme(themeById('space'), storage)
    expect(storage.data['kids-typing:theme']).toBe('space')
    expect(loadTheme(storage).id).toBe('space')
  })

  it('falls back to the default for unknown or unreadable values', () => {
    expect(loadTheme(memoryStorage({ 'kids-typing:theme': 'jungle' }))).toBe(DEFAULT_THEME)
    const broken = {
      getItem() {
        throw new Error('blocked')
      },
      setItem() {
        throw new Error('blocked')
      },
    }
    expect(loadTheme(broken)).toBe(DEFAULT_THEME)
    expect(() => saveTheme(DEFAULT_THEME, broken)).not.toThrow()
    expect(themeById(undefined)).toBe(DEFAULT_THEME)
  })
})
