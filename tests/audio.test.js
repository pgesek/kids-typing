import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_VOICES, MUSIC_VOLUME, createAudio } from '../src/audio.js'

// A minimal fake of the Web Audio API: records which sources were started and stopped.
class FakeAudioContext {
  static last = null
  constructor() {
    this.state = 'running'
    this.currentTime = 0
    this.destination = {}
    this.started = []
    this.stopped = []
    this.decoded = 0
    FakeAudioContext.last = this
  }
  resume() {}
  decodeAudioData() {
    this.decoded++
    return Promise.resolve({ duration: 1 })
  }
  createBufferSource() {
    const ctx = this
    const node = {
      connect: (g) => g,
      start() {
        ctx.started.push(node)
      },
      stop() {
        ctx.stopped.push(node)
      },
    }
    return node
  }
  createGain() {
    const param = { value: 1, setTargetAtTime() {}, setValueAtTime() {}, exponentialRampToValueAtTime() {} }
    return { gain: param, connect: (d) => d }
  }
  createMediaElementSource(el) {
    this.mediaSources = [...(this.mediaSources ?? []), el]
    return { connect: (g) => g }
  }
  createOscillator() {
    const ctx = this
    return {
      type: '',
      frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect: (g) => g,
      start() {
        ctx.started.push('bloop')
      },
      stop() {},
    }
  }
}

const storage = () => ({ getItem: () => null, setItem() {} })
const flush = () => new Promise((r) => setTimeout(r, 0))

describe('createAudio voices', () => {
  beforeEach(() => {
    FakeAudioContext.last = null
    vi.stubGlobal('AudioContext', FakeAudioContext)
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })))
  })
  afterEach(() => vi.unstubAllGlobals())

  it('downloads voices up front and decodes them once audio is unlocked', async () => {
    const audio = createAudio(storage())
    audio.preloadVoices({ dog: '/dog.mp3', cat: '/cat.mp3' })
    expect(fetch).toHaveBeenCalledTimes(2)
    audio.unlock()
    await flush()
    expect(FakeAudioContext.last.decoded).toBe(2)
  })

  it('plays a known voice and reports unknown ones so the caller can bloop', async () => {
    const audio = createAudio(storage())
    audio.preloadVoices({ dog: '/dog.mp3' })
    audio.unlock()
    expect(audio.playVoice('dog')).toBe(true)
    expect(audio.playVoice('tiger')).toBe(false)
    expect(audio.playVoice(undefined)).toBe(false)
    await flush()
    expect(FakeAudioContext.last.started).toHaveLength(1)
  })

  it(`never plays more than ${MAX_VOICES} voices at once`, async () => {
    const audio = createAudio(storage())
    audio.preloadVoices({ dog: '/dog.mp3' })
    audio.unlock()
    for (let i = 0; i < MAX_VOICES + 2; i++) audio.playVoice('dog')
    await flush()
    const ctx = FakeAudioContext.last
    expect(ctx.started).toHaveLength(MAX_VOICES + 2)
    expect(ctx.stopped).toEqual(ctx.started.slice(0, 2)) // the two oldest were cut off
  })

  it('stays quiet when muted', async () => {
    const audio = createAudio(storage())
    audio.preloadVoices({ dog: '/dog.mp3' })
    audio.toggleMute()
    expect(audio.playVoice('dog')).toBe(true) // handled: no bloop either
    await flush()
    expect(FakeAudioContext.last).toBeNull() // audio never even started
  })
})

// A minimal fake <audio> element: records the track and whether it plays.
class FakeMediaElement {
  constructor() {
    this.src = ''
    this.paused = true
    this.plays = 0
    this.listeners = {}
  }
  play() {
    this.paused = false
    this.plays++
    return Promise.resolve()
  }
  pause() {
    this.paused = true
  }
  removeAttribute(name) {
    if (name === 'src') this.src = ''
  }
  addEventListener(type, fn) {
    this.listeners[type] = fn
  }
  finish() {
    this.paused = true
    this.listeners.ended?.()
  }
}

function memoryStorage() {
  const data = {}
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => (data[k] = String(v)), data }
}

describe('createAudio music', () => {
  const TRACKS = ['/a.mp3', '/b.mp3', '/c.mp3']
  let elements
  const setup = (store = storage(), random = () => 0) => {
    elements = []
    return createAudio(store, {
      random,
      createMediaElement: () => {
        const el = new FakeMediaElement()
        elements.push(el)
        return el
      },
    })
  }

  beforeEach(() => {
    FakeAudioContext.last = null
    vi.stubGlobal('AudioContext', FakeAudioContext)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('waits for a user gesture, then plays at the music volume through Web Audio', () => {
    const audio = setup()
    audio.setMusic(TRACKS)
    expect(elements).toHaveLength(0) // nothing downloads before the first key press
    audio.unlock()
    expect(elements).toHaveLength(1)
    expect(elements[0].src).toBe('/a.mp3')
    expect(audio.isMusicPlaying()).toBe(true)
    expect(FakeAudioContext.last.mediaSources).toEqual([elements[0]])
    expect(MUSIC_VOLUME).toBeLessThan(0.5)
  })

  it('starts at a random track and loops through the playlist', () => {
    const audio = setup(storage(), () => 0.5) // 3 tracks: starts at the 2nd
    audio.setMusic(TRACKS)
    audio.unlock()
    const el = elements[0]
    expect(el.src).toBe('/b.mp3')
    el.finish()
    expect(el.src).toBe('/c.mp3')
    el.finish()
    expect(el.src).toBe('/a.mp3')
    expect(el.paused).toBe(false)
  })

  it('stops for themes without music and keeps playing when the playlist is the same', () => {
    const audio = setup()
    audio.setMusic(TRACKS)
    audio.unlock()
    const el = elements[0]
    audio.setMusic([...TRACKS])
    expect(el.plays).toBe(1) // not restarted
    audio.setMusic([])
    expect(el.paused).toBe(true)
    expect(el.src).toBe('')
    audio.unlock() // more key presses in another theme: still quiet
    expect(el.paused).toBe(true)
    expect(elements).toHaveLength(1)
  })

  it('follows mute, the music switch (remembered) and hidden tabs', () => {
    const store = memoryStorage()
    const audio = setup(store)
    audio.setMusic(TRACKS)
    audio.unlock()
    const el = elements[0]

    audio.toggleMute()
    expect(el.paused).toBe(true)
    audio.toggleMute()
    expect(el.paused).toBe(false)

    expect(audio.toggleMusic()).toBe(false)
    expect(el.paused).toBe(true)
    expect(store.data['kids-typing:music']).toBe('0')
    expect(setup(store).isMusicOn()).toBe(false)
    expect(audio.toggleMusic()).toBe(true)
    expect(el.paused).toBe(false)

    audio.setPageHidden(true)
    expect(el.paused).toBe(true)
    audio.setPageHidden(false)
    expect(el.paused).toBe(false)
  })

  it('starts muted visitors in silence', () => {
    const audio = setup({ getItem: (k) => (k === 'kids-typing:muted' ? '1' : null), setItem() {} })
    audio.setMusic(TRACKS)
    audio.unlock()
    expect(audio.isMusicPlaying()).toBe(false)
  })
})
