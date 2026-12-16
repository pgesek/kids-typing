import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_THEME,
  THEMES,
  creatureForChar,
  creaturesFor,
  loadTheme,
  saveTheme,
  shouldMirror,
  themeById,
} from '../src/themes.js'
import { ELVES } from '../src/elves.js'

const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
const MOTIONS = ['glide', 'rise', 'fall']
/** What a creature looks like: its drawn picture, else its emoji. */
const look = (c) => c.art ?? c.emoji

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
  it('has ocean first (the default), then space, animals and elves', () => {
    expect(THEMES.map((t) => t.id)).toEqual(['ocean', 'space', 'animals', 'elves'])
    expect(DEFAULT_THEME.id).toBe('ocean')
  })

  it.each(THEMES)('$id has everything the game needs', (theme) => {
    expect(theme.emoji).toBeTruthy()
    expect(theme.titleEmoji).toHaveLength(2)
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

  // (The Polish animals may repeat ocean creatures: 🐬 delfin, 🦈 rekin are Paweł's picks.)
  it('themes do not share creatures', () => {
    const all = THEMES.flatMap((t) => t.creatures.map(look))
    expect(new Set(all).size).toBe(all.length)
  })

  it.each(THEMES)('$id: every voice has a sound file', (theme) => {
    const all = [...theme.creatures, ...Object.keys(theme.letters ?? {}).flatMap((l) => creaturesFor(theme, l))]
    for (const c of all) {
      if (c.voice) expect(existsSync(new URL(`../src/sounds/${c.voice}.mp3`, import.meta.url))).toBe(true)
    }
  })
})

describe('animals theme', () => {
  const animals = themeById('animals')

  it('gives every letter its own animal, whose name starts with that letter', () => {
    expect(Object.keys(animals.letters.en)).toEqual(ALPHABET)
    for (const letter of ALPHABET) {
      const animal = creatureForChar(letter, animals, 'en')
      expect(animal).toBe(animals.letters.en[letter])
      // Q is the quacking duck: there is no well-known Q animal emoji.
      expect(animal.name?.[0].toUpperCase()).toBe(letter)
    }
    expect(creatureForChar('D', animals).name).toBe('dog')
    expect(creatureForChar('C', animals).name).toBe('cat')
  })

  it('most animals make their own sound', () => {
    const voiced = animals.creatures.filter((c) => c.voice)
    expect(voiced.length).toBeGreaterThanOrEqual(18)
    expect(creatureForChar('D', animals).voice).toBe('dog')
  })

  it('accented letters bring the animal of their base letter', () => {
    expect(creatureForChar('Ż', animals).name).toBe('zebra')
    expect(creatureForChar('Ś', animals).name).toBe('sheep')
    expect(creatureForChar('Ą', animals).name).toBe('alligator')
  })

  it('Polish animals start with their letter; several per letter are picked at random', () => {
    for (const [letter, entry] of Object.entries(animals.letters.pl)) {
      const options = [entry].flat()
      for (const c of options) {
        expect(c.name?.[0].toLocaleUpperCase('pl')).toBe(letter)
        expect(MOTIONS).toContain(c.motion)
      }
      // random() picks: first, last
      expect(creatureForChar(letter, animals, 'pl', () => 0)).toBe(options[0])
      expect(creatureForChar(letter, animals, 'pl', () => 0.999)).toBe(options.at(-1))
    }
    expect(creatureForChar('P', animals, 'pl').name).toBe('pies')
    expect(['kot', 'koń', 'krowa']).toContain(creatureForChar('K', animals, 'pl').name)
  })

  it('Polish letters without an animal: base letter, else one of the Polish animals', () => {
    expect(creatureForChar('Ż', animals, 'pl').name).toBe('zebra')
    expect(creatureForChar('Ś', animals, 'pl').name).toBe('słoń')
    const polish = creaturesFor(animals, 'pl')
    for (const letter of ['Ł', 'Q', 'V', 'X', 'Y']) {
      expect(polish).toContain(creatureForChar(letter, animals, 'pl'))
      expect(creatureForChar(letter, animals, 'pl')).toBe(creatureForChar(letter, animals, 'pl'))
    }
  })

  it('other languages use the English animals', () => {
    expect(creatureForChar('P', animals, 'de').name).toBe('pig')
    expect(creaturesFor(animals, 'de')).toEqual(animals.creatures)
  })

  it("a language's own map wins, including its own accented letters", () => {
    const pies = { emoji: '🐶', motion: 'glide', name: 'pies' }
    const zaba = { emoji: '🐸', motion: 'glide', name: 'żaba' }
    const theme = { ...animals, letters: { ...animals.letters, pl: { P: pies, Ż: zaba } } }
    expect(creatureForChar('P', theme, 'pl')).toBe(pies)
    expect(creatureForChar('Ż', theme, 'pl')).toBe(zaba)
    expect(creatureForChar('P', theme, 'en').name).toBe('pig')
    expect(creatureForChar('Ż', theme, 'en').name).toBe('zebra')
  })

  it('letters without a base letter still bring a stable animal', () => {
    expect(animals.creatures).toContain(creatureForChar('Ł', animals))
    expect(creatureForChar('Ł', animals)).toBe(creatureForChar('Ł', animals))
    expect(animals.creatures).toContain(creatureForChar('Ж', animals))
  })
})

describe('elves theme', () => {
  const elves = themeById('elves')
  const isElf = (c) => Boolean(c.art?.startsWith('elf-'))

  it('every elf picture exists', () => {
    const ids = new Set(ELVES.map((e) => e.id))
    for (const c of elves.creatures.filter((c) => c.art)) expect(ids.has(c.art)).toBe(true)
    expect(elves.creatures.filter(isElf)).toHaveLength(ELVES.length)
  })

  it('plays Christmas music, and only this theme has music', () => {
    expect(elves.music?.length).toBeGreaterThanOrEqual(3)
    for (const name of elves.music) {
      expect(existsSync(new URL(`../src/music/${name}.mp3`, import.meta.url))).toBe(true)
    }
    expect(THEMES.filter((t) => t.music).map((t) => t.id)).toEqual(['elves'])
  })

  it('mostly brings elves, plus Santa and the snowman', () => {
    const letters = ALPHABET.map((c) => creatureForChar(c, elves))
    expect(letters.filter(isElf).length).toBeGreaterThanOrEqual(18)
    const emoji = elves.creatures.map((c) => c.emoji)
    expect(emoji).toContain('🎅')
    expect(emoji).toContain('⛄')
    // Polish letters too (Ł, Ż...), and taps pick from the same pool.
    expect(creaturesFor(elves, 'pl')).toEqual(elves.creatures)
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
    const used = new Set(ALPHABET.map((c) => look(creatureForChar(c, theme))))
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
