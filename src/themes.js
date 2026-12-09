// Theme data: which sprites appear, how they move and how the sound feels.
// Pure data + helpers (no DOM, no canvas), unit-tested. Scenery drawing lives in scenes.js.

/**
 * @typedef {'glide' | 'rise' | 'fall'} Motion
 *   glide: move sideways with a gentle wave; rise: drift up; fall: drift down while spinning
 * @typedef {{ emoji: string, motion: Motion, faces?: 'left' | 'right', name?: string, voice?: string }} Creature
 *   faces: which way the emoji looks, so gliders can be mirrored to face where they go.
 *   Leave it out for emoji that look fine either way.
 *   name: what the creature is called (the animal theme's letter → animal mapping).
 *   voice: a recorded sound in src/sounds/<voice>.mp3, played when the creature appears.
 * @typedef {{
 *   id: string,
 *   label: string,
 *   title: string,
 *   creatures: Creature[],
 *   letters?: Record<string, Creature>,
 *   digit: Creature,
 *   burst: Creature,
 *   letterFill: string,
 *   letterStroke: string,
 *   themeColor: string,
 *   sound: { wave: OscillatorType, bend: number },
 * }} Theme
 *   letters: when set, each letter A–Z brings its own creature (A is for alligator...).
 */

/** @type {Theme} */
const OCEAN = {
  id: 'ocean',
  label: '🐠 Ocean',
  title: "🐠 Let's type! 🐟",
  creatures: [
    { emoji: '🐟', motion: 'glide', faces: 'left' },
    { emoji: '🐠', motion: 'glide', faces: 'left' },
    { emoji: '🐡', motion: 'glide', faces: 'left' },
    { emoji: '🐬', motion: 'glide', faces: 'left' },
    { emoji: '🐳', motion: 'glide', faces: 'left' },
    { emoji: '🦈', motion: 'glide', faces: 'left' },
    { emoji: '🐙', motion: 'rise' },
    { emoji: '🪼', motion: 'rise' },
    { emoji: '🦑', motion: 'rise' },
    { emoji: '🦀', motion: 'fall' },
    { emoji: '🐚', motion: 'fall' },
    { emoji: '🐢', motion: 'glide', faces: 'right' },
    { emoji: '🦞', motion: 'fall' },
  ],
  digit: { emoji: '⭐', motion: 'fall' },
  burst: { emoji: '🫧', motion: 'rise' },
  letterFill: '#ffcc33',
  letterStroke: '#0b3d6b',
  themeColor: '#0b3d6b',
  sound: { wave: 'sine', bend: 1.6 }, // bubbly "bloop" going up
}

/** @type {Theme} */
const SPACE = {
  id: 'space',
  label: '🚀 Space',
  title: "🚀 Let's type! 🪐",
  creatures: [
    { emoji: '🚀', motion: 'rise' },
    { emoji: '🛸', motion: 'glide' },
    { emoji: '🛰️', motion: 'glide' },
    { emoji: '👽', motion: 'fall' },
    { emoji: '👾', motion: 'glide' },
    { emoji: '🪐', motion: 'fall' },
    { emoji: '🌍', motion: 'fall' },
    { emoji: '🌙', motion: 'fall' },
    { emoji: '☄️', motion: 'glide', faces: 'left' }, // head at the lower left
    { emoji: '🧑‍🚀', motion: 'rise' },
    { emoji: '🌞', motion: 'fall' },
    { emoji: '🪨', motion: 'fall' }, // asteroid (🌠 is a square tile on Noto, so not used)
    { emoji: '🌝', motion: 'fall' },
  ],
  digit: { emoji: '🌟', motion: 'fall' },
  burst: { emoji: '✨', motion: 'rise' },
  letterFill: '#b8f3ff',
  letterStroke: '#3b1a78',
  themeColor: '#0b0a26',
  sound: { wave: 'triangle', bend: 0.55 }, // laser-ish "peew" going down
}

// Animals: each letter brings an animal whose (English) name starts with it, and the
// animal makes its sound when it appears. Sounds come from src/sounds/ (see
// public/sound-credits.txt); animals without a recording get the theme's generated sound.
// faces: checked on Noto Color Emoji; animal heads (🐶 🐱 🦁...) look at the viewer.
/** @type {Record<string, Creature>} */
const ANIMAL_LETTERS = {
  A: { emoji: '🐊', motion: 'glide', faces: 'left', name: 'alligator' },
  B: { emoji: '🐝', motion: 'glide', faces: 'left', name: 'bee', voice: 'bee' },
  C: { emoji: '🐱', motion: 'glide', name: 'cat', voice: 'cat' },
  D: { emoji: '🐶', motion: 'glide', name: 'dog', voice: 'dog' },
  E: { emoji: '🐘', motion: 'glide', faces: 'left', name: 'elephant', voice: 'elephant' },
  F: { emoji: '🐸', motion: 'glide', name: 'frog', voice: 'frog' },
  G: { emoji: '🐐', motion: 'glide', faces: 'left', name: 'goat', voice: 'goat' },
  H: { emoji: '🐴', motion: 'glide', faces: 'left', name: 'horse', voice: 'horse' },
  I: { emoji: '🦎', motion: 'rise', name: 'iguana' },
  J: { emoji: '🐆', motion: 'glide', faces: 'left', name: 'jaguar' },
  K: { emoji: '🦘', motion: 'glide', faces: 'left', name: 'kangaroo' },
  L: { emoji: '🦁', motion: 'glide', name: 'lion', voice: 'lion' },
  M: { emoji: '🐵', motion: 'glide', name: 'monkey', voice: 'monkey' },
  N: { emoji: '🐦', motion: 'rise', name: 'nightingale', voice: 'nightingale' },
  O: { emoji: '🦉', motion: 'rise', name: 'owl', voice: 'owl' },
  P: { emoji: '🐷', motion: 'glide', name: 'pig', voice: 'pig' },
  Q: { emoji: '🦆', motion: 'glide', faces: 'left', name: 'quacking duck', voice: 'duck' },
  R: { emoji: '🐓', motion: 'glide', faces: 'left', name: 'rooster', voice: 'rooster' },
  S: { emoji: '🐑', motion: 'glide', faces: 'left', name: 'sheep', voice: 'sheep' },
  T: { emoji: '🐯', motion: 'glide', name: 'tiger' },
  U: { emoji: '🦄', motion: 'glide', faces: 'left', name: 'unicorn', voice: 'unicorn' },
  V: { emoji: '🦅', motion: 'rise', name: 'vulture' },
  W: { emoji: '🐺', motion: 'glide', name: 'wolf', voice: 'wolf' },
  X: { emoji: '🐿️', motion: 'glide', faces: 'left', name: 'xerus' }, // an African ground squirrel
  Y: { emoji: '🐃', motion: 'glide', faces: 'left', name: 'yak', voice: 'yak' },
  Z: { emoji: '🦓', motion: 'glide', faces: 'left', name: 'zebra', voice: 'zebra' },
}

/** @type {Theme} */
const ANIMALS = {
  id: 'animals',
  label: '🐶 Animals',
  title: "🐶 Let's type! 🐱",
  creatures: Object.values(ANIMAL_LETTERS),
  letters: ANIMAL_LETTERS,
  digit: { emoji: '🐾', motion: 'fall' },
  burst: { emoji: '🦋', motion: 'rise' },
  letterFill: '#ff9f43',
  letterStroke: '#5a2d0c',
  themeColor: '#7cc8f0',
  sound: { wave: 'triangle', bend: 1.3 }, // soft "boing" for animals without a recording
}

/** Themes in dropdown order; the first one is the default. */
export const THEMES = [OCEAN, SPACE, ANIMALS]
export const DEFAULT_THEME = OCEAN

const THEME_KEY = 'kids-typing:theme'

/** @param {string | null | undefined} id */
export function themeById(id) {
  return THEMES.find((t) => t.id === id) ?? DEFAULT_THEME
}

/** The saved theme, or the default when nothing (or something unknown) is saved. */
export function loadTheme(storage = globalThis.localStorage) {
  try {
    return themeById(storage?.getItem(THEME_KEY))
  } catch {
    return DEFAULT_THEME // storage blocked (private mode, sandboxed iframe)
  }
}

export function saveTheme(theme, storage = globalThis.localStorage) {
  try {
    storage?.setItem(THEME_KEY, theme.id)
  } catch {
    // Not saved; the theme still applies for this visit.
  }
}

/**
 * The same letter always brings the same creature within a theme, so kids can learn
 * "B is the dolphin". Digits bring the theme's star. In a theme with `letters`, a letter
 * brings its own creature (D is the dog); accented letters count as their base letter
 * (Ż is the zebra) and other letters (Ł, Cyrillic...) fall back to the stable pick.
 * @param {string} char an upper-case character from printableChar()
 * @param {Theme} theme
 */
export function creatureForChar(char, theme) {
  if (/^\p{N}$/u.test(char)) return theme.digit
  const own = theme.letters?.[char.normalize('NFD')[0]]
  if (own) return own
  const code = char.codePointAt(0) ?? 0
  return theme.creatures[code % theme.creatures.length]
}

/**
 * Whether to draw a gliding sprite mirrored so it looks where it's going.
 * @param {Creature} creature
 * @param {number} vx horizontal speed
 */
export function shouldMirror(creature, vx) {
  if (creature.motion !== 'glide' || !creature.faces) return false
  return creature.faces === 'left' ? vx > 0 : vx < 0
}
