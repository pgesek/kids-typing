import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_VOICES, createAudio } from '../src/audio.js'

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
