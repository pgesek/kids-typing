import { describe, expect, it } from 'vitest'
import {
  DEFAULT_LANG,
  LANGUAGES,
  MESSAGES,
  detectLanguage,
  loadLanguage,
  saveLanguage,
  t,
} from '../src/i18n.js'
import { THEMES } from '../src/themes.js'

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

describe('messages', () => {
  it('offers English (default) and Polish', () => {
    expect(LANGUAGES.map((l) => l.id)).toEqual(['en', 'pl'])
    expect(DEFAULT_LANG).toBe('en')
  })

  it.each(LANGUAGES)('$id has every text, none empty', ({ id }) => {
    expect(Object.keys(MESSAGES[id]).sort()).toEqual(Object.keys(MESSAGES.en).sort())
    for (const text of Object.values(MESSAGES[id])) expect(text.trim()).not.toBe('')
  })

  it.each(LANGUAGES)('$id names every theme', ({ id }) => {
    for (const theme of THEMES) expect(MESSAGES[id][`theme.${theme.id}`]).toBeTruthy()
  })

  it('translates, falling back to English and then to the key', () => {
    expect(t('pl', 'play')).toBe('▶ Graj')
    expect(t('en', 'play')).toBe('▶ Play')
    expect(t('de', 'play')).toBe('▶ Play')
    expect(t('pl', 'no.such.key')).toBe('no.such.key')
  })
})

describe('language choice', () => {
  it("follows the browser's first supported language", () => {
    expect(detectLanguage(['pl-PL', 'en-US'])).toBe('pl')
    expect(detectLanguage(['de-DE', 'PL'])).toBe('pl')
    expect(detectLanguage(['en-GB', 'pl'])).toBe('en')
    expect(detectLanguage(['fr'])).toBe('en')
    expect(detectLanguage(undefined)).toBe('en')
  })

  it('a saved choice wins over the browser', () => {
    const storage = memoryStorage()
    expect(loadLanguage(storage, ['pl-PL'])).toBe('pl')
    saveLanguage('en', storage)
    expect(storage.data['kids-typing:lang']).toBe('en')
    expect(loadLanguage(storage, ['pl-PL'])).toBe('en')
  })

  it('ignores unknown saved values and blocked storage', () => {
    expect(loadLanguage(memoryStorage({ 'kids-typing:lang': 'xx' }), ['pl'])).toBe('pl')
    const broken = {
      getItem() {
        throw new Error('blocked')
      },
      setItem() {
        throw new Error('blocked')
      },
    }
    expect(loadLanguage(broken, ['pl'])).toBe('pl')
    expect(() => saveLanguage('pl', broken)).not.toThrow()
  })
})
