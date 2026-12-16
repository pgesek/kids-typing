// Short "bloop" sounds generated with the Web Audio API, recorded animal voices
// (small MP3 files, fetched only when the animal theme is used) and background music
// (streamed, only in themes that have it).

// C major pentatonic over two octaves: any sequence of these sounds pleasant.
const NOTES = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880]
const MUTE_KEY = 'kids-typing:muted'
const MUSIC_KEY = 'kids-typing:music'
// Background music stays well below the typing sounds.
export const MUSIC_VOLUME = 0.25
// Kids mash keys: at most this many recordings play at once, the oldest is cut off.
export const MAX_VOICES = 3
const VOICE_VOLUME = 0.8
// A voice still decoding when its animal appears only plays if it is ready this soon.
const VOICE_MAX_DELAY = 0.4 // seconds

/** Picks a note for a character so each letter has its own pitch. */
export function noteForChar(char) {
  const code = char.codePointAt(0) ?? 0
  return NOTES[code % NOTES.length]
}

/**
 * @param {Storage | undefined} [storage]
 * @param {{ createMediaElement?: () => HTMLAudioElement, random?: () => number }} [options]
 */
export function createAudio(storage = globalThis.localStorage, options = {}) {
  const { createMediaElement = () => new Audio(), random = Math.random } = options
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

  // ---------- recorded voices ----------

  /** @type {Map<string, string>} voice name -> URL */
  const voiceUrls = new Map()
  /** @type {Map<string, Promise<ArrayBuffer | null>>} downloads, started before audio is unlocked */
  const downloads = new Map()
  /** @type {Map<string, Promise<AudioBuffer | null>>} */
  const decoded = new Map()
  /** @type {{ src: AudioBufferSourceNode, gain: GainNode }[]} oldest first */
  let playing = []

  function download(name) {
    if (!downloads.has(name)) {
      const url = voiceUrls.get(name)
      const job = url
        ? fetch(url)
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .catch(() => null)
        : Promise.resolve(null)
      downloads.set(name, job)
    }
    return downloads.get(name)
  }

  /** Decodes a voice once; needs the audio context, so only after a user gesture. */
  function decode(name, ac) {
    if (!decoded.has(name)) {
      const job = download(name).then((data) =>
        data ? ac.decodeAudioData(data).catch(() => null) : null,
      )
      decoded.set(name, job)
    }
    return decoded.get(name)
  }

  function startVoice(ac, buffer) {
    while (playing.length >= MAX_VOICES) {
      const old = playing.shift()
      // Quick fade instead of a hard stop, which would click.
      old.gain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.02)
      old.src.stop(ac.currentTime + 0.1)
    }
    const src = ac.createBufferSource()
    const gain = ac.createGain()
    src.buffer = buffer
    gain.gain.value = VOICE_VOLUME
    src.connect(gain).connect(ac.destination)
    const voice = { src, gain }
    src.onended = () => {
      playing = playing.filter((v) => v !== voice)
    }
    playing.push(voice)
    src.start()
  }

  /**
   * Plays a recorded voice. Returns false when there is no such voice (the caller
   * then plays a generated sound instead).
   * @param {string | undefined} name
   */
  function playVoice(name) {
    if (!name || !voiceUrls.has(name)) return false
    if (muted) return true
    const ac = ensureContext()
    if (!ac) return false
    const asked = ac.currentTime
    decode(name, ac).then((buffer) => {
      if (buffer && !muted && ac.currentTime - asked <= VOICE_MAX_DELAY) startVoice(ac, buffer)
    })
    return true
  }

  // ---------- background music ----------

  let musicOn = storage?.getItem(MUSIC_KEY) !== '0'
  let unlocked = false // browsers only play audio after a user gesture
  let pageHidden = false
  /** @type {string[]} the current theme's tracks (URLs) */
  let tracks = []
  let trackIndex = 0
  /** @type {HTMLAudioElement | null} created on first play, so nothing downloads before that */
  let player = null

  function createPlayer(ac) {
    const el = createMediaElement()
    el.preload = 'auto'
    // Through Web Audio when possible: iOS ignores the element's own volume.
    try {
      const gain = ac.createGain()
      gain.gain.value = MUSIC_VOLUME
      ac.createMediaElementSource(el).connect(gain).connect(ac.destination)
    } catch {
      el.volume = MUSIC_VOLUME
    }
    el.addEventListener('ended', () => {
      trackIndex = (trackIndex + 1) % tracks.length
      el.src = tracks[trackIndex]
      syncMusic()
    })
    return el
  }

  function syncMusic() {
    const play = tracks.length > 0 && musicOn && !muted && unlocked && !pageHidden
    if (!play) {
      player?.pause()
      return
    }
    const ac = ensureContext()
    if (!ac) return
    if (!player) player = createPlayer(ac)
    if (!player.src) player.src = tracks[trackIndex]
    player.play()?.catch?.(() => {}) // blocked or interrupted: the next sync tries again
  }

  return {
    /** Call from a user gesture: starts audio, decodes the voices registered so far, starts music. */
    unlock() {
      const ac = ensureContext()
      if (ac) for (const name of voiceUrls.keys()) decode(name, ac)
      unlocked = Boolean(ac)
      syncMusic()
      return ac
    },
    /**
     * Sets the background music: a playlist that loops, starting at a random track.
     * An empty list stops the music. The same list again keeps the current track playing.
     * @param {string[]} urls
     */
    setMusic(urls) {
      if (urls.length === tracks.length && urls.every((u, i) => u === tracks[i])) return
      tracks = [...urls]
      trackIndex = Math.floor(random() * tracks.length) || 0
      if (player) {
        player.pause()
        player.removeAttribute('src')
      }
      syncMusic()
    },
    /** Pauses the music while the tab is hidden (browsers would keep playing it). */
    setPageHidden(hidden) {
      pageHidden = hidden
      syncMusic()
    },
    isMusicOn: () => musicOn,
    isMusicPlaying: () => Boolean(player && !player.paused),
    toggleMusic() {
      musicOn = !musicOn
      try {
        storage?.setItem(MUSIC_KEY, musicOn ? '1' : '0')
      } catch {
        // Not saved; the setting still applies for this visit.
      }
      syncMusic()
      return musicOn
    },
    /**
     * Registers recorded voices and starts downloading them (decoding waits for unlock).
     * @param {Record<string, string>} urls voice name -> URL
     */
    preloadVoices(urls) {
      for (const [name, url] of Object.entries(urls)) {
        voiceUrls.set(name, url)
        download(name)
      }
      if (ctx) for (const name of voiceUrls.keys()) decode(name, ctx)
    },
    playVoice,
    playChar: (char, sound) => bloop(noteForChar(char), sound),
    playBurst: (sound) => bloop(700 + Math.random() * 400, sound, 0.08),
    isMuted: () => muted,
    toggleMute() {
      muted = !muted
      if (muted && ctx) {
        for (const v of playing) v.src.stop()
        playing = []
      }
      storage?.setItem(MUTE_KEY, muted ? '1' : '0')
      syncMusic()
      return muted
    },
  }
}
