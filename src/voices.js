// Recorded animal sounds: voice name (file name in src/sounds/) -> URL of the built file.
// Vite copies them into dist/assets with a content hash. Sources and licences: public/sound-credits.txt.

const files = import.meta.glob('./sounds/*.mp3', { query: '?url', import: 'default', eager: true })

/** @type {Record<string, string>} */
export const VOICE_URLS = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.slice('./sounds/'.length, -'.mp3'.length), String(url)]),
)
