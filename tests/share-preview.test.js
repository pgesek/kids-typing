import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MESSAGES } from '../src/i18n.js'

// Search engines and link-preview crawlers (WhatsApp, Facebook, Slack...) read the static HTML
// and mostly don't run JS, so index.html must carry the English texts itself.
const SITE = 'https://typing.gesek.org/'
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const read = (file) => readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8')

/** @param {string} attr @param {string} name */
function meta(attr, name) {
  const match = html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`))
  return match?.[1]
}

describe('share preview and search metadata', () => {
  it('has the English title and description in the static HTML', () => {
    expect(html).toContain(`<title>${MESSAGES.en.pageTitle}</title>`)
    expect(meta('name', 'description')).toBe(MESSAGES.en.pageDescription)
  })

  it('has Open Graph and Twitter card tags with the same texts', () => {
    for (const [attr, prefix] of [
      ['property', 'og'],
      ['name', 'twitter'],
    ]) {
      expect(meta(attr, `${prefix}:title`)).toBe(MESSAGES.en.pageTitle)
      expect(meta(attr, `${prefix}:description`)).toBe(MESSAGES.en.pageDescription)
      expect(meta(attr, `${prefix}:image`)).toBe(`${SITE}og-image.png`)
    }
    expect(meta('property', 'og:url')).toBe(SITE)
    expect(meta('name', 'twitter:card')).toBe('summary_large_image')
  })

  it('ships the preview image at the size the tags declare', () => {
    const png = readFileSync(new URL('../public/og-image.png', import.meta.url))
    expect(png.subarray(1, 4).toString()).toBe('PNG')
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
      Number(meta('property', 'og:image:width')),
      Number(meta('property', 'og:image:height')),
    ])
    expect(png.length).toBeLessThan(1024 * 1024)
  })

  it('lets crawlers in and points them at the sitemap', () => {
    expect(read('robots.txt')).toMatch(/^User-agent: \*\nAllow: \/$/m)
    expect(read('robots.txt')).toContain(`Sitemap: ${SITE}sitemap.xml`)
    expect(read('sitemap.xml')).toContain(`<loc>${SITE}</loc>`)
  })
})
