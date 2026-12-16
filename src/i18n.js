// UI translations (English, Polish) and the language setting. Pure data + helpers, unit-tested.

/** @typedef {'en' | 'pl'} Lang */

/** Languages in picker order; the first one is the fallback. `short` is shown in the picker. */
export const LANGUAGES = [
  { id: 'en', short: 'EN', name: 'English' },
  { id: 'pl', short: 'PL', name: 'Polski' },
]
export const DEFAULT_LANG = 'en'

export const MESSAGES = {
  en: {
    pageTitle: 'Kids Typing – free typing toy for toddlers',
    pageDescription:
      'Free typing toy for toddlers and young kids: every key brings a sea creature, rocket, animal or Christmas elf with a sound. No ads, no sign-up.',
    title: "Let's type!",
    play: '▶ Play',
    hint: 'or just press any key',
    soundCredits: 'Sound and music credits',
    theme: 'Theme',
    language: 'Language',
    muteSound: 'Mute sound',
    unmuteSound: 'Turn sound on',
    soundOnOff: 'Sound on/off',
    musicOff: 'Turn music off',
    musicOn: 'Turn music on',
    musicOnOff: 'Music on/off',
    fullScreen: 'Full screen',
    scene: 'Pictures that appear when you type',
    'theme.ocean': 'Ocean',
    'theme.space': 'Space',
    'theme.animals': 'Animals',
    'theme.elves': 'Elf on the Shelf',
  },
  pl: {
    pageTitle: 'Pisanie dla dzieci – darmowa zabawa z klawiaturą dla maluchów',
    pageDescription:
      'Darmowa zabawa z klawiaturą dla maluchów: każdy klawisz przywołuje morskie stworzenie, rakietę, zwierzę albo świątecznego elfa z dźwiękiem. Bez reklam i bez logowania.',
    title: 'Piszemy!',
    play: '▶ Graj',
    hint: 'albo po prostu naciśnij dowolny klawisz',
    soundCredits: 'Autorzy dźwięków i muzyki',
    theme: 'Motyw',
    language: 'Język',
    muteSound: 'Wycisz dźwięk',
    unmuteSound: 'Włącz dźwięk',
    soundOnOff: 'Dźwięk wł./wył.',
    musicOff: 'Wyłącz muzykę',
    musicOn: 'Włącz muzykę',
    musicOnOff: 'Muzyka wł./wył.',
    fullScreen: 'Pełny ekran',
    scene: 'Obrazki, które pojawiają się podczas pisania',
    'theme.ocean': 'Ocean',
    'theme.space': 'Kosmos',
    'theme.animals': 'Zwierzęta',
    'theme.elves': 'Elf na półce',
  },
}

/**
 * The text for `key` in `lang`, falling back to English, then to the key itself.
 * @param {string} lang
 * @param {string} key
 */
export function t(lang, key) {
  return MESSAGES[lang]?.[key] ?? MESSAGES[DEFAULT_LANG][key] ?? key
}

/** @param {string | null | undefined} id */
export function isLanguage(id) {
  return LANGUAGES.some((l) => l.id === id)
}

/**
 * The first supported language in the browser's preferred list ('pl-PL' -> 'pl'), else English.
 * @param {readonly string[] | undefined} preferred e.g. navigator.languages
 */
export function detectLanguage(preferred) {
  for (const tag of preferred ?? []) {
    const base = String(tag).toLowerCase().split('-')[0]
    if (isLanguage(base)) return base
  }
  return DEFAULT_LANG
}

const LANG_KEY = 'kids-typing:lang'

/** The saved language, else the browser's, else English. */
export function loadLanguage(storage = globalThis.localStorage, preferred = globalThis.navigator?.languages) {
  try {
    const saved = storage?.getItem(LANG_KEY)
    if (isLanguage(saved)) return saved
  } catch {
    // storage blocked (private mode, sandboxed iframe)
  }
  return detectLanguage(preferred)
}

export function saveLanguage(lang, storage = globalThis.localStorage) {
  try {
    storage?.setItem(LANG_KEY, lang)
  } catch {
    // Not saved; the language still applies for this visit.
  }
}
