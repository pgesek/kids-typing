// Background music: track name (file name in src/music/) -> URL of the built file.
// Vite copies them into dist/assets with a content hash. Sources and licences: public/sound-credits.txt,
// rebuild with scripts/make-music.sh.

const files = import.meta.glob('./music/*.mp3', { query: '?url', import: 'default', eager: true })

/** @type {Record<string, string>} */
export const MUSIC_URLS = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.slice('./music/'.length, -'.mp3'.length), String(url)]),
)
