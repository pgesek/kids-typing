// Theme data: which sprites appear, how they move and how the sound feels.
// Pure data + helpers (no DOM, no canvas), unit-tested. Scenery drawing lives in scenes.js.

import { ELVES } from './elves.js'

/**
 * @typedef {'glide' | 'rise' | 'fall'} Motion
 *   glide: move sideways with a gentle wave; rise: drift up; fall: drift down while spinning
 * @typedef {{
 *   emoji: string,
 *   motion: Motion,
 *   faces?: 'left' | 'right',
 *   name?: string,
 *   voice?: string,
 *   art?: string,
 * }} Creature
 *   faces: which way the emoji looks, so gliders can be mirrored to face where they go.
 *   Leave it out for emoji that look fine either way.
 *   name: what the creature is called (the animal theme's letter → animal mapping).
 *   voice: a recorded sound in src/sounds/<voice>.mp3, played when the creature appears.
 *   art: a drawn picture (art.js) shown instead of the emoji; the emoji stands in while it loads.
 * @typedef {{
 *   id: string,
 *   emoji: string,
 *   titleEmoji: [string, string],
 *   creatures: Creature[],
 *   letters?: Record<string, Record<string, Creature | Creature[]>>,
 *   digit: Creature,
 *   burst: Creature,
 *   letterFill: string,
 *   letterStroke: string,
 *   themeColor: string,
 *   sound: { wave: OscillatorType, bend: number },
 *   music?: string[],
 * }} Theme
 *   The theme's name and the start title are translated (i18n.js: 'theme.<id>', 'title');
 *   emoji/titleEmoji decorate them.
 *   letters: per language, each letter brings its own creature (en: A is for alligator...),
 *   or one of several picked at random (pl: K is kot, koń or krowa).
 *   Languages without their own map use the English one.
 *   music: background music, track names in src/music/ (music.js), played in a loop.
 */

/** @type {Theme} */
const OCEAN = {
  id: 'ocean',
  emoji: '🐠',
  titleEmoji: ['🐠', '🐟'],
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
  emoji: '🚀',
  titleEmoji: ['🚀', '🪐'],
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
const ANIMALS_EN = {
  A: { emoji: '🐊', motion: 'glide', faces: 'left', name: 'alligator', voice: 'alligator' },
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
  Y: { emoji: '🐃', motion: 'glide', faces: 'left', name: 'yak', voice: 'cow' }, // a moo: no free yak recording
  Z: { emoji: '🦓', motion: 'glide', faces: 'left', name: 'zebra', voice: 'donkey' }, // zebras bray like donkeys
}

// Polish animals (list from Paweł). Several per letter: one is picked at random each time.
// Letters without an animal (Ą, Ć, Ę, Ń, Ó, Ś, Ź, Ż) use their base letter (Ż -> zebra);
// Ł, Q, V, X, Y bring a random animal from this list. There is no emu emoji: 🦤 (dodo) stands in.
/** @type {Record<string, Creature | Creature[]>} */
const ANIMALS_PL = {
  A: { emoji: '🐊', motion: 'glide', faces: 'left', name: 'aligator', voice: 'alligator' },
  B: { emoji: '🦫', motion: 'glide', faces: 'left', name: 'bóbr' },
  C: { emoji: '🐹', motion: 'glide', name: 'chomik' },
  D: [
    { emoji: '🐬', motion: 'glide', faces: 'left', name: 'delfin' },
    { emoji: '🐗', motion: 'glide', faces: 'left', name: 'dzik', voice: 'pig' },
  ],
  E: { emoji: '🦤', motion: 'glide', faces: 'left', name: 'emu' },
  F: [
    { emoji: '🦩', motion: 'glide', faces: 'left', name: 'flaming' },
    { emoji: '🦭', motion: 'glide', faces: 'left', name: 'foka' },
  ],
  G: { emoji: '🪿', motion: 'glide', faces: 'left', name: 'gęś', voice: 'goose' },
  H: { emoji: '🦛', motion: 'glide', faces: 'left', name: 'hipopotam' },
  I: { emoji: '🦃', motion: 'glide', faces: 'left', name: 'indyk', voice: 'turkey' },
  J: { emoji: '🦔', motion: 'glide', faces: 'left', name: 'jeż' },
  K: [
    { emoji: '🐱', motion: 'glide', name: 'kot', voice: 'cat' },
    { emoji: '🐴', motion: 'glide', faces: 'left', name: 'koń', voice: 'horse' },
    { emoji: '🐄', motion: 'glide', faces: 'left', name: 'krowa', voice: 'cow' },
  ],
  L: [
    { emoji: '🦊', motion: 'glide', name: 'lis' },
    { emoji: '🦁', motion: 'glide', name: 'lew', voice: 'lion' },
  ],
  M: [
    { emoji: '🐭', motion: 'glide', name: 'mysz', voice: 'mouse' },
    { emoji: '🐵', motion: 'glide', name: 'małpa', voice: 'monkey' },
  ],
  N: { emoji: '🐻', motion: 'glide', name: 'niedźwiedź', voice: 'bear' },
  O: [
    { emoji: '🫏', motion: 'glide', faces: 'left', name: 'osioł', voice: 'donkey' },
    { emoji: '🐑', motion: 'glide', faces: 'left', name: 'owca', voice: 'sheep' },
    { emoji: '🦅', motion: 'rise', name: 'orzeł' },
  ],
  P: { emoji: '🐶', motion: 'glide', name: 'pies', voice: 'dog' },
  R: { emoji: '🦈', motion: 'glide', faces: 'left', name: 'rekin' },
  S: { emoji: '🐘', motion: 'glide', faces: 'left', name: 'słoń', voice: 'elephant' },
  T: { emoji: '🐯', motion: 'glide', name: 'tygrys' },
  U: { emoji: '🦉', motion: 'rise', name: 'uszatka', voice: 'owl' },
  W: [
    { emoji: '🐺', motion: 'glide', name: 'wilk', voice: 'wolf' },
    { emoji: '🐍', motion: 'glide', faces: 'left', name: 'wąż', voice: 'snake' },
  ],
  Z: { emoji: '🦓', motion: 'glide', faces: 'left', name: 'zebra', voice: 'donkey' },
}

/** @type {Theme} */
const ANIMALS = {
  id: 'animals',
  emoji: '🐶',
  titleEmoji: ['🐶', '🐱'],
  creatures: Object.values(ANIMALS_EN),
  letters: { en: ANIMALS_EN, pl: ANIMALS_PL },
  digit: { emoji: '🐾', motion: 'fall' },
  burst: { emoji: '🦋', motion: 'rise' },
  letterFill: '#ff9f43',
  letterStroke: '#5a2d0c',
  themeColor: '#7cc8f0',
  sound: { wave: 'triangle', bend: 1.3 }, // soft "boing" for animals without a recording
}

// Elf on the Shelf: mostly elves (drawn in elves.js, all sitting like on a shelf), plus Santa,
// Mrs Claus and friends. Letters map to creatures by character code (creatureForChar), so with
// the elves first, 19 of the 26 letters A-Z bring an elf.
/** @type {Motion[]} */
const ELF_MOTIONS = ['glide', 'glide', 'rise', 'glide', 'fall', 'glide', 'glide', 'rise', 'glide', 'fall']

/** @type {Theme} */
const CHRISTMAS = {
  id: 'elves',
  emoji: '🧝',
  titleEmoji: ['🎄', '🎅'],
  creatures: [
    ...ELVES.map((elf, i) => ({ emoji: '🧝', art: elf.id, motion: ELF_MOTIONS[i % ELF_MOTIONS.length] })),
    { emoji: '🎅', motion: 'glide' },
    { emoji: '🤶', motion: 'glide' },
    { emoji: '⛄', motion: 'glide' },
    { emoji: '🦌', motion: 'glide', faces: 'left' },
    { emoji: '🎄', motion: 'rise' },
    { emoji: '🛷', motion: 'glide', faces: 'right' }, // 🦌 and 🛷 checked on Noto
  ],
  digit: { emoji: '🎁', motion: 'fall' },
  burst: { emoji: '❄️', motion: 'fall' },
  letterFill: '#e63946',
  letterStroke: '#ffffff',
  themeColor: '#0b1640',
  sound: { wave: 'sine', bend: 1.25 }, // bright little bell
  // Kevin MacLeod's carols (CC BY 4.0, credited in public/sound-credits.txt).
  music: ['jingle-bells', 'we-wish-you', 'oh-christmas-tree', 'up-on-a-housetop'],
}

/** Themes in dropdown order; the first one is the default. */
export const THEMES = [OCEAN, SPACE, ANIMALS, CHRISTMAS]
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

/** The theme's letter map for a language (English when the language has none). */
function lettersFor(theme, lang) {
  return theme.letters?.[lang] ?? theme.letters?.en
}

/**
 * All creatures a theme can show in a language (taps on the screen pick from these).
 * @param {Theme} theme
 * @param {string} [lang]
 */
export function creaturesFor(theme, lang = 'en') {
  const letters = lettersFor(theme, lang)
  return letters ? Object.values(letters).flat() : theme.creatures
}

/**
 * The same letter always brings the same creature within a theme, so kids can learn
 * "B is the dolphin". Digits bring the theme's star. In a theme with `letters`, a letter
 * brings its own creature in the current language (D is the dog), or a random one of its
 * creatures when it has several (K is kot, koń or krowa). A letter missing from the map
 * counts as its base letter (Ż is the zebra), and other letters (Ł in English, Cyrillic...)
 * fall back to a stable pick from the language's creatures.
 * @param {string} char an upper-case character from printableChar()
 * @param {Theme} theme
 * @param {string} [lang]
 * @param {() => number} [random]
 * @returns {Creature}
 */
export function creatureForChar(char, theme, lang = 'en', random = Math.random) {
  if (/^\p{N}$/u.test(char)) return theme.digit
  const letters = lettersFor(theme, lang)
  const own = letters?.[char] ?? letters?.[char.normalize('NFD')[0]]
  if (Array.isArray(own)) return own[Math.floor(random() * own.length)]
  if (own) return own
  const pool = creaturesFor(theme, lang)
  const code = char.codePointAt(0) ?? 0
  return pool[code % pool.length]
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
