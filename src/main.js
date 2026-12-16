import './style.css'
import { artImage, preloadArt } from './art.js'
import { createAudio } from './audio.js'
import { EMOJI_FONT, createScene } from './scenes.js'
import {
  addSprite,
  createRepeatLimiter,
  createSprite,
  printableChar,
  spriteLook,
  updateSprites,
} from './sprites.js'
import { LANGUAGES, loadLanguage, saveLanguage, t } from './i18n.js'
import {
  THEMES,
  creatureForChar,
  creaturesFor,
  loadTheme,
  saveTheme,
  shouldMirror,
  themeById,
} from './themes.js'
import { MUSIC_URLS } from './music.js'
import { VOICE_URLS } from './voices.js'

const LETTER_FONT = getComputedStyle(document.documentElement).getPropertyValue('--kid-font')
const LETTER_LIFE = 1.2 // seconds the big letter stays on screen
const MAX_TYPED = 40
const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph', 'Fn'])
// Keys a grown-up may still need: full screen and dev tools.
const PASSTHROUGH_KEYS = new Set(['F11', 'F12'])
// Keys that operate a dropdown (theme, language) when it has keyboard focus.
const SELECT_KEYS = new Set(['ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown', 'Enter', ' ', 'Escape'])

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('scene'))
const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'))
const typedEl = /** @type {HTMLElement} */ (document.getElementById('typed'))
const startEl = /** @type {HTMLElement} */ (document.getElementById('start'))
const titleEl = /** @type {HTMLElement} */ (document.getElementById('title'))
const themeSelect = /** @type {HTMLSelectElement} */ (document.getElementById('theme'))
const langSelect = /** @type {HTMLSelectElement} */ (document.getElementById('lang'))
const pickers = [themeSelect, langSelect]
const muteBtn = /** @type {HTMLButtonElement} */ (document.getElementById('mute'))
const musicBtn = /** @type {HTMLButtonElement} */ (document.getElementById('music'))
const fullscreenBtn = /** @type {HTMLButtonElement} */ (document.getElementById('fullscreen'))
const playBtn = /** @type {HTMLButtonElement} */ (document.getElementById('play'))
const themeColorMeta = /** @type {HTMLMetaElement} */ (document.querySelector('meta[name="theme-color"]'))
const descriptionMeta = /** @type {HTMLMetaElement} */ (document.querySelector('meta[name="description"]'))

const audio = createAudio()
const repeatOk = createRepeatLimiter(150)
const screen = { width: 0, height: 0 }

let theme = loadTheme()
let lang = loadLanguage()
let scene = createScene(theme.id, screen)
let sprites = []
/** @type {{ char: string, age: number } | null} */
let bigLetter = null
let typed = ''
// The dropdown that has focus from a click/tap (not from Tab), if any.
/** @type {HTMLSelectElement | null} */
let pointerFocusedPicker = null

// ---------- layout and theme ----------

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  screen.width = window.innerWidth
  screen.height = window.innerHeight
  canvas.width = Math.round(screen.width * dpr)
  canvas.height = Math.round(screen.height * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  scene = createScene(theme.id, screen)
}

function applyTheme(next) {
  // Build the scene first: if that fails, nothing is half-switched.
  scene = createScene(next.id, screen)
  theme = next
  document.documentElement.dataset.theme = theme.id
  themeColorMeta.content = theme.themeColor
  renderTitle()
  themeSelect.value = theme.id
  // Download the animal sounds only once a theme needs them.
  if (theme.creatures.some((c) => c.voice)) audio.preloadVoices(VOICE_URLS)
  preloadArt(theme.creatures.flatMap((c) => (c.art ? [c.art] : [])))
  // Christmas carols in the elf theme; silence elsewhere. Starts with the first key press.
  audio.setMusic((theme.music ?? []).flatMap((name) => MUSIC_URLS[name] ?? []))
  musicBtn.hidden = !theme.music
  // Start the new world clean; the typed line stays.
  sprites = []
  bigLetter = null
}

function renderTitle() {
  const [left, right] = theme.titleEmoji
  titleEl.textContent = `${left} ${t(lang, 'title')} ${right}`
}

/** Puts every text on the page in the current language. */
function applyLanguage() {
  document.documentElement.lang = lang
  document.title = t(lang, 'pageTitle')
  descriptionMeta.content = t(lang, 'pageDescription')
  langSelect.value = lang
  for (const el of document.querySelectorAll('[data-i18n]')) {
    el.textContent = t(lang, el.getAttribute('data-i18n'))
  }
  // Icon-only controls and the pickers: name for screen readers plus a hover tooltip.
  for (const el of document.querySelectorAll('[data-i18n-label]')) {
    const text = t(lang, el.getAttribute('data-i18n-label'))
    el.setAttribute('aria-label', text)
    if (el.hasAttribute('title')) el.setAttribute('title', text)
  }
  for (const el of document.querySelectorAll('[data-i18n-title]')) {
    el.setAttribute('title', t(lang, el.getAttribute('data-i18n-title')))
  }
  for (const option of themeSelect.options) {
    option.text = `${themeById(option.value).emoji} ${t(lang, `theme.${option.value}`)}`
  }
  renderTitle()
  renderMuteButton()
  renderMusicButton()
}

// ---------- spawning ----------

function randomSpot() {
  return {
    x: screen.width * (0.1 + Math.random() * 0.8),
    y: screen.height * (0.15 + Math.random() * 0.6),
  }
}

function spawn(creature, x, y) {
  sprites = addSprite(sprites, createSprite(creature, x, y, screen))
}

/** The creature's own sound (the dog barks), or the theme's bloop for this character. */
function announce(creature, char) {
  if (!audio.playVoice(creature.voice)) audio.playChar(char, theme.sound)
}

/** Bubbles in the ocean, sparkles in space, butterflies on the meadow. */
function burst(x, y, count = 6) {
  for (let i = 0; i < count; i++) {
    spawn(theme.burst, x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 40)
  }
  audio.playBurst(theme.sound)
}

function showTyped() {
  typedEl.replaceChildren()
  if (typed) {
    const span = document.createElement('span')
    span.textContent = typed
    typedEl.append(span)
  }
}

function hideStart() {
  if (!startEl.hidden) startEl.hidden = true
}

// ---------- input ----------

function onKeyDown(e) {
  if (PASSTHROUGH_KEYS.has(e.key)) return
  // The keyboard lock (Chromium) hands Esc to the page instead of exiting full screen,
  // so do it ourselves: one press of Esc always leaves full screen.
  if (e.key === 'Escape' && document.fullscreenElement) {
    e.preventDefault()
    document.exitFullscreen().catch(() => {})
    return
  }
  // Let grown-ups use the controls from the keyboard (Tab to them, then Enter/Space/arrows).
  // Only keyboard focus counts, so a control clicked with the mouse doesn't eat kids' keys.
  const focused = e.target instanceof HTMLElement && e.target.matches(':focus-visible')
  if (e.key === 'Tab') return
  if (focused && e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return
  if (e.target instanceof HTMLSelectElement && pickers.includes(e.target)) {
    // Opened with the mouse and closed without picking: give the keys back to the game,
    // otherwise a kid mashing the arrow keys would keep switching themes or languages.
    if (pointerFocusedPicker === e.target) e.target.blur()
    else if (focused && SELECT_KEYS.has(e.key)) return
  }
  e.preventDefault()
  if (MODIFIER_KEYS.has(e.key)) return
  if (!repeatOk(performance.now(), e.repeat)) return

  hideStart()
  audio.unlock()

  const char = printableChar(e.key)
  if (char) {
    const { x, y } = randomSpot()
    const creature = creatureForChar(char, theme, lang)
    spawn(creature, x, y)
    announce(creature, char)
    bigLetter = { char, age: 0 }
    typed = (typed + char).slice(-MAX_TYPED)
  } else if (e.key === ' ') {
    const { x, y } = randomSpot()
    burst(x, y)
    typed = (typed + ' ').slice(-MAX_TYPED)
  } else if (e.key === 'Backspace') {
    typed = typed.slice(0, -1)
    audio.playBurst(theme.sound)
  } else if (e.key === 'Enter') {
    typed = ''
    burst(screen.width / 2, screen.height * 0.8, 10)
  } else {
    const { x, y } = randomSpot()
    burst(x, y, 2)
  }
  showTyped()
}

function onPointerDown(e) {
  hideStart()
  audio.unlock()
  const pool = creaturesFor(theme, lang)
  const creature = pool[Math.floor(Math.random() * pool.length)]
  spawn(creature, e.clientX, e.clientY)
  announce(creature, creature.emoji)
}

async function enterFullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
    // Chromium only: lets the page catch keys like Esc and Ctrl+W while full screen.
    await navigator.keyboard?.lock?.()
  } catch {
    // Not allowed or not supported: the game still works in a normal window.
  }
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else enterFullscreen()
}

function renderMuteButton() {
  const muted = audio.isMuted()
  muteBtn.textContent = muted ? '🔇' : '🔊'
  muteBtn.setAttribute('aria-label', t(lang, muted ? 'unmuteSound' : 'muteSound'))
}

function renderMusicButton() {
  const on = audio.isMusicOn()
  musicBtn.classList.toggle('off', !on)
  musicBtn.setAttribute('aria-label', t(lang, on ? 'musicOff' : 'musicOn'))
}

// ---------- drawing ----------

function drawSprites() {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const s of sprites) {
    const { scale, alpha } = spriteLook(s)
    if (scale <= 0 || alpha <= 0) continue
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(s.x, s.y)
    ctx.rotate(s.rotation)
    ctx.scale(shouldMirror(s.creature, s.vx) ? -scale : scale, scale)
    const art = s.creature.art ? artImage(s.creature.art) : null
    if (art) {
      // A bit taller than an emoji of the same size: the elves are tall and thin.
      const h = s.size * 1.5
      ctx.drawImage(art.image, (-h * art.aspect) / 2, -h / 2, h * art.aspect, h)
    } else {
      ctx.font = `${s.size}px ${EMOJI_FONT}`
      ctx.fillText(s.emoji, 0, 0)
    }
    ctx.restore()
  }
}

function drawBigLetter() {
  if (!bigLetter) return
  const t = bigLetter.age / LETTER_LIFE
  const scale = t < 0.15 ? 0.6 + (t / 0.15) * 0.4 : 1
  const alpha = t > 0.6 ? Math.max(0, 1 - (t - 0.6) / 0.4) : 1
  const size = Math.min(screen.width, screen.height) * 0.45
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(screen.width / 2, screen.height * 0.45)
  ctx.scale(scale, scale)
  ctx.font = `800 ${size}px ${LETTER_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = size * 0.06
  ctx.strokeStyle = theme.letterStroke
  ctx.strokeText(bigLetter.char, 0, 0)
  ctx.fillStyle = theme.letterFill
  ctx.fillText(bigLetter.char, 0, 0)
  ctx.restore()
}

let last = performance.now()
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05)
  last = now

  scene.update(dt)
  sprites = updateSprites(sprites, dt, screen)
  if (bigLetter) {
    bigLetter.age += dt
    if (bigLetter.age > LETTER_LIFE) bigLetter = null
  }

  scene.draw(ctx, now / 1000)
  drawBigLetter()
  drawSprites()
  requestAnimationFrame(frame)
}

// ---------- start ----------

for (const th of THEMES) themeSelect.add(new Option(th.emoji, th.id)) // texts: applyLanguage()
for (const l of LANGUAGES) {
  const option = new Option(l.short, l.id)
  option.title = l.name
  langSelect.add(option)
}
themeSelect.addEventListener('change', () => {
  const next = themeById(themeSelect.value)
  saveTheme(next)
  applyTheme(next)
  // Give the keys back to the game (otherwise arrow keys would keep switching themes).
  themeSelect.blur()
})
langSelect.addEventListener('change', () => {
  lang = langSelect.value
  saveLanguage(lang)
  applyLanguage()
  langSelect.blur()
})
for (const picker of pickers) {
  picker.addEventListener('pointerdown', () => {
    pointerFocusedPicker = picker
  })
  picker.addEventListener('blur', () => {
    if (pointerFocusedPicker === picker) pointerFocusedPicker = null
  })
}

window.addEventListener('resize', resize)
window.addEventListener('keydown', onKeyDown)
canvas.addEventListener('pointerdown', onPointerDown)
startEl.addEventListener('pointerdown', (e) => {
  if (e.target === startEl) hideStart()
})
// A clicked button keeps focus; drop it so Space/Enter from kids don't press it again.
for (const btn of [playBtn, muteBtn, musicBtn, fullscreenBtn]) {
  btn.addEventListener('click', () => btn.blur())
}
playBtn.addEventListener('click', () => {
  hideStart()
  audio.unlock()
  enterFullscreen()
})
musicBtn.addEventListener('click', () => {
  audio.unlock()
  audio.toggleMusic()
  renderMusicButton()
})
document.addEventListener('visibilitychange', () => audio.setPageHidden(document.hidden))
muteBtn.addEventListener('click', () => {
  audio.toggleMute()
  renderMuteButton()
})
if (document.fullscreenEnabled) {
  fullscreenBtn.addEventListener('click', toggleFullscreen)
} else {
  fullscreenBtn.hidden = true // e.g. iPhone Safari
}
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) navigator.keyboard?.unlock?.()
})

resize()
applyTheme(theme)
applyLanguage()
requestAnimationFrame(frame)
