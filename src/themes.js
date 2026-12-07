// Theme data: which sprites appear, how they move and how the sound feels.
// Pure data + helpers (no DOM, no canvas), unit-tested. Scenery drawing lives in scenes.js.

/**
 * @typedef {'glide' | 'rise' | 'fall'} Motion
 *   glide: move sideways with a gentle wave; rise: drift up; fall: drift down while spinning
 * @typedef {{ emoji: string, motion: Motion, faces?: 'left' | 'right' }} Creature
 *   faces: which way the emoji looks, so gliders can be mirrored to face where they go.
 *   Leave it out for emoji that look fine either way.
 * @typedef {{
 *   id: string,
 *   label: string,
 *   title: string,
 *   creatures: Creature[],
 *   digit: Creature,
 *   burst: Creature,
 *   letterFill: string,
 *   letterStroke: string,
 *   themeColor: string,
 *   sound: { wave: OscillatorType, bend: number },
 * }} Theme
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

/** Themes in dropdown order; the first one is the default. */
export const THEMES = [OCEAN, SPACE]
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
 * "B is the dolphin". Digits bring the theme's star.
 * @param {string} char an upper-case character from printableChar()
 * @param {Theme} theme
 */
export function creatureForChar(char, theme) {
  if (/^\p{N}$/u.test(char)) return theme.digit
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
