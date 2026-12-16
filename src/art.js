// Drawn pictures used instead of an emoji (creature.art), turned into images for the canvas.

import { ELVES, ELF_ASPECT, elfSvg } from './elves.js'

/** @type {Record<string, { svg: string, aspect: number }>} art name -> SVG and width/height */
const ART = Object.fromEntries(ELVES.map((elf) => [elf.id, { svg: elfSvg(elf), aspect: ELF_ASPECT }]))

/** @type {Map<string, HTMLImageElement>} */
const images = new Map()

/** Starts decoding the pictures so they are ready by the first key press. */
export function preloadArt(names) {
  for (const name of names) artImage(name)
}

/**
 * The picture for `name`, or null while it is still loading (or unknown): the caller then
 * draws the creature's emoji instead.
 * @param {string} name
 * @returns {{ image: HTMLImageElement, aspect: number } | null}
 */
export function artImage(name) {
  const art = ART[name]
  if (!art) return null
  let image = images.get(name)
  if (!image) {
    image = new Image()
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art.svg)}`
    images.set(name, image)
  }
  return image.complete && image.naturalWidth > 0 ? { image, aspect: art.aspect } : null
}
