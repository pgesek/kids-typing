// Short "bloop" sounds with the Web Audio API. No audio files needed.

// C major pentatonic over two octaves: any sequence of these sounds pleasant.
const NOTES = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880]
const MUTE_KEY = 'kids-typing:muted'

/** Picks a note for a character so each letter has its own pitch. */
export function noteForChar(char) {
  const code = char.codePointAt(0) ?? 0
  return NOTES[code % NOTES.length]
}

export function createAudio(storage = globalThis.localStorage) {
  /** @type {AudioContext | null} */
  let ctx = null
  let muted = storage?.getItem(MUTE_KEY) === '1'

  // Browsers only allow audio after a user gesture, so create the context lazily.
  function ensureContext() {
    if (!ctx) {
      const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Ctx) return null
      ctx = new Ctx()
    }
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  }

  /**
   * @param {number} freq
   * @param {{ wave: OscillatorType, bend: number }} sound pitch bends by `bend` over 90 ms
   * @param {number} volume
   */
  function bloop(freq, sound, volume = 0.2) {
    if (muted) return
    const ac = ensureContext()
    if (!ac) return
    const t = ac.currentTime
    const osc = ac.createOscillator()
    const gain = ac.createGain()
    osc.type = sound.wave
    osc.frequency.setValueAtTime(freq, t)
    osc.frequency.exponentialRampToValueAtTime(freq * sound.bend, t + 0.09)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3)
    osc.connect(gain).connect(ac.destination)
    osc.start(t)
    osc.stop(t + 0.32)
  }

  return {
    unlock: ensureContext,
    playChar: (char, sound) => bloop(noteForChar(char), sound),
    playBurst: (sound) => bloop(700 + Math.random() * 400, sound, 0.08),
    isMuted: () => muted,
    toggleMute() {
      muted = !muted
      storage?.setItem(MUTE_KEY, muted ? '1' : '0')
      return muted
    },
  }
}
