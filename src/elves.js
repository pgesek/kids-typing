// Christmas elves for the elf theme, drawn as small SVG pictures (there is no emoji for an
// elf on the shelf: 🧝 is a fantasy elf). Pure data + string building, unit-tested;
// art.js turns the SVGs into images and main.js draws them like emoji.

/**
 * @typedef {{
 *   id: string,
 *   suit: string,
 *   hat?: string,
 *   skin: string,
 *   hair: string,
 *   braids?: boolean,
 *   stripes?: boolean,
 *   pompom?: boolean,
 *   look: -1 | 1,
 * }} Elf
 *   hat: defaults to the suit colour; braids: pigtails with bows; stripes: striped stockings;
 *   pompom: a white ball on the hat's tip; look: eyes looking left (-1) or right (1).
 */

const RED = '#d62839'
const GREEN = '#1f9d55'
const SKIN = { light: '#f6d3b3', medium: '#d9a066', dark: '#8d5a3b' }
const HAIR = { brown: '#6b3e1e', blonde: '#e8b84a', black: '#2b1d14', ginger: '#c0531f' }

/** @type {Elf[]} */
export const ELVES = [
  { id: 'elf-red', suit: RED, skin: SKIN.light, hair: HAIR.brown, look: 1 },
  { id: 'elf-red-braids', suit: RED, skin: SKIN.light, hair: HAIR.blonde, braids: true, look: -1 },
  { id: 'elf-green', suit: GREEN, hat: RED, skin: SKIN.medium, hair: HAIR.black, pompom: true, look: -1 },
  { id: 'elf-green-braids', suit: GREEN, skin: SKIN.dark, hair: HAIR.black, braids: true, stripes: true, look: 1 },
  { id: 'elf-red-stripes', suit: RED, skin: SKIN.dark, hair: HAIR.black, stripes: true, look: -1 },
  { id: 'elf-red-ginger', suit: RED, hat: GREEN, skin: SKIN.light, hair: HAIR.ginger, braids: true, pompom: true, look: 1 },
  { id: 'elf-green-blonde', suit: GREEN, skin: SKIN.light, hair: HAIR.blonde, pompom: true, look: 1 },
  { id: 'elf-red-medium', suit: RED, skin: SKIN.medium, hair: HAIR.brown, braids: true, stripes: true, look: -1 },
  { id: 'elf-green-ginger', suit: GREEN, hat: RED, skin: SKIN.light, hair: HAIR.ginger, stripes: true, look: -1 },
  { id: 'elf-red-dark', suit: RED, skin: SKIN.dark, hair: HAIR.brown, pompom: true, look: 1 },
]

/** The pictures' width / height (from the SVG viewBox). */
export const ELF_ASPECT = 100 / 130

const INK = '#3b2314'
const TRIM = '#ffffff'

/** Darkens a #rrggbb colour by `amount` (0..1), for outlines and shading. */
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16)
  const ch = (shift) => Math.round(((n >> shift) & 255) * (1 - amount))
  return `#${[ch(16), ch(8), ch(0)].map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

/**
 * An elf sitting on a shelf: legs dangling, hands on the knees, big eyes peeking sideways.
 * @param {Elf} elf
 * @param {number} [width] pixel size the browser rasterizes the picture at
 * @returns {string} SVG markup
 */
export function elfSvg(elf, width = 240) {
  const hat = elf.hat ?? elf.suit
  const line = shade(elf.suit, 0.35)
  const skinLine = shade(elf.skin, 0.3)
  const px = elf.look * 1.6 // pupils shift towards where the elf looks
  const legFill = elf.stripes ? 'url(#stripes)' : elf.suit
  const shoe = elf.suit === GREEN ? RED : GREEN

  const braids = elf.braids
    ? `<path d="M35 46 Q19 56 20 76" stroke="${elf.hair}" stroke-width="7" stroke-linecap="round" fill="none"/>
       <path d="M65 46 Q81 56 80 76" stroke="${elf.hair}" stroke-width="7" stroke-linecap="round" fill="none"/>
       <path d="M15 72 L25 78 L25 72 L15 78 Z M75 72 L85 78 L85 72 L75 78 Z" fill="${shoe}" stroke="${shade(shoe, 0.35)}" stroke-width="1"/>`
    : ''
  const pompom = elf.pompom ? `<circle cx="72" cy="13" r="5" fill="${TRIM}" stroke="#d8d8d8" stroke-width="1"/>` : ''
  const collar = [30, 37, 44, 50, 56, 63, 70]
    .map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 62 : 63.5}" r="4.8"/>`)
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 130" width="${width}" height="${Math.round(width / ELF_ASPECT)}">
<defs><pattern id="stripes" width="8" height="8" patternUnits="userSpaceOnUse">
<rect width="8" height="8" fill="${TRIM}"/><rect width="8" height="4" fill="${elf.suit}"/></pattern></defs>
<g stroke-linejoin="round">
${braids}
<rect x="37" y="88" width="9" height="28" rx="3.5" fill="${legFill}" stroke="${line}" stroke-width="1.2"/>
<rect x="54" y="88" width="9" height="28" rx="3.5" fill="${legFill}" stroke="${line}" stroke-width="1.2"/>
<path d="M46.5 112 C47 122 39 124 30 122 C25 121 22 117 24 113 C27 117 32 117 37 113 Z" fill="${shoe}" stroke="${shade(shoe, 0.35)}" stroke-width="1.2"/>
<path d="M53.5 112 C53 122 61 124 70 122 C75 121 78 117 76 113 C73 117 68 117 63 113 Z" fill="${shoe}" stroke="${shade(shoe, 0.35)}" stroke-width="1.2"/>
<rect x="34" y="60" width="32" height="34" rx="11" fill="${elf.suit}" stroke="${line}" stroke-width="1.2"/>
<rect x="34.6" y="81" width="30.8" height="5" fill="${INK}"/>
<rect x="46" y="80" width="8" height="7" rx="1.2" fill="none" stroke="#f4c430" stroke-width="2"/>
<path d="M37 67 Q26 80 37 95" stroke="${elf.suit}" stroke-width="7" stroke-linecap="round" fill="none"/>
<path d="M63 67 Q74 80 63 95" stroke="${elf.suit}" stroke-width="7" stroke-linecap="round" fill="none"/>
<circle cx="38" cy="96" r="4.6" fill="${elf.skin}" stroke="${skinLine}" stroke-width="1"/>
<circle cx="62" cy="96" r="4.6" fill="${elf.skin}" stroke="${skinLine}" stroke-width="1"/>
<g fill="${TRIM}" stroke="#d8d8d8" stroke-width="1">${collar}</g>
<path d="M36 42 L19 31 L37 52 Z" fill="${elf.skin}" stroke="${skinLine}" stroke-width="1.2"/>
<path d="M64 42 L81 31 L63 52 Z" fill="${elf.skin}" stroke="${skinLine}" stroke-width="1.2"/>
<circle cx="50" cy="45" r="16.5" fill="${elf.skin}" stroke="${skinLine}" stroke-width="1.2"/>
<path d="M34 40 Q38 33 43 38 Q47 33 51 38 Q55 33 59 38 Q63 33 66 40 L66 36 L34 36 Z" fill="${elf.hair}"/>
<path d="M32 37 C33 20 46 9 72 13 C62 17 62 26 68 37 Z" fill="${hat}" stroke="${shade(hat, 0.35)}" stroke-width="1.2"/>
<rect x="31" y="33" width="38" height="6.5" rx="3.2" fill="${TRIM}" stroke="#d8d8d8" stroke-width="1"/>
${pompom}
<ellipse cx="43.5" cy="46" rx="4.3" ry="5.2" fill="#fff" stroke="${skinLine}" stroke-width="0.8"/>
<ellipse cx="56.5" cy="46" rx="4.3" ry="5.2" fill="#fff" stroke="${skinLine}" stroke-width="0.8"/>
<circle cx="${43.5 + px}" cy="46.8" r="2.6" fill="${INK}"/>
<circle cx="${56.5 + px}" cy="46.8" r="2.6" fill="${INK}"/>
<circle cx="${44.3 + px}" cy="45.8" r="0.9" fill="#fff"/>
<circle cx="${57.3 + px}" cy="45.8" r="0.9" fill="#fff"/>
<circle cx="38.5" cy="53" r="3" fill="#ff6b81" opacity="0.45"/>
<circle cx="61.5" cy="53" r="3" fill="#ff6b81" opacity="0.45"/>
<circle cx="50" cy="51" r="1.7" fill="${skinLine}"/>
<path d="M45 55 Q50 59.5 55 55" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" fill="none"/>
</g></svg>`
}
