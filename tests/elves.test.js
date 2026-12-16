import { describe, expect, it } from 'vitest'
import { ELF_ASPECT, ELVES, elfSvg, shade } from '../src/elves.js'

describe('ELVES', () => {
  it('has unique ids and valid colours', () => {
    expect(new Set(ELVES.map((e) => e.id)).size).toBe(ELVES.length)
    for (const elf of ELVES) {
      for (const colour of [elf.suit, elf.hat ?? elf.suit, elf.skin, elf.hair]) {
        expect(colour).toMatch(/^#[0-9a-f]{6}$/i)
      }
      expect([-1, 1]).toContain(elf.look)
    }
  })

  it('mixes boys and girls, red and green suits, skin tones and stockings', () => {
    expect(ELVES.some((e) => e.braids)).toBe(true)
    expect(ELVES.some((e) => !e.braids)).toBe(true)
    expect(new Set(ELVES.map((e) => e.suit)).size).toBeGreaterThanOrEqual(2)
    expect(new Set(ELVES.map((e) => e.skin)).size).toBeGreaterThanOrEqual(3)
    expect(ELVES.some((e) => e.stripes)).toBe(true)
  })
})

describe('elfSvg', () => {
  it.each(ELVES)('$id is complete SVG markup', (elf) => {
    const svg = elfSvg(elf)
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
    expect(svg.trim().endsWith('</svg>')).toBe(true)
    expect(svg).not.toMatch(/undefined|NaN|null/)
    expect(svg).toContain(elf.suit)
    expect(svg.includes('url(#stripes)')).toBe(Boolean(elf.stripes))
  })

  it('sizes the picture to the viewBox aspect', () => {
    const svg = elfSvg(ELVES[0], 200)
    expect(svg).toContain('width="200"')
    expect(svg).toContain(`height="${Math.round(200 / ELF_ASPECT)}"`)
  })

  it('pupils look the way the elf looks', () => {
    const right = elfSvg({ ...ELVES[0], look: 1 })
    const left = elfSvg({ ...ELVES[0], look: -1 })
    expect(right).toContain('cx="45.1"')
    expect(left).toContain('cx="41.9"')
  })
})

describe('shade', () => {
  it('darkens colours', () => {
    expect(shade('#ffffff', 0.5)).toBe('#808080')
    expect(shade('#d62839', 0)).toBe('#d62839')
    expect(shade('#000000', 0.3)).toBe('#000000')
  })
})
