# Kids Typing 🐠🚀🐶🧝

A typing toy for small kids. Every key press makes a creature pop up with a sound,
and the letter shows up big on the screen.

- Four themes, picked from the dropdown at the top left (remembered in the browser):
  - 🐠 **Ocean**: fish, octopus, crabs, sandy floor with seaweed; digits bring ⭐, Space makes bubbles 🫧.
  - 🚀 **Space**: rockets, UFOs, aliens, planets, an astronaut, a moon surface; digits bring 🌟, Space makes sparkles ✨.
  - 🐶 **Animals**: every letter brings an animal whose name starts with it in the chosen language (English:
    A alligator, B bee, C cat, D dog..., Q is the quacking duck; Polish: A aligator, B bóbr, P pies..., where a
    letter has several animals one is picked at random: K is kot, koń or krowa) and most of them make their real
    sound (the dog barks, the cat meows). Sunny meadow; digits bring paw prints 🐾, Space makes butterflies 🦋.
    Accented letters without their own animal count as their base letter (Ż is the zebra).
  - 🧝 **Elf on the Shelf**: mostly Christmas elves (drawn, sitting like on a shelf; 19 of the 26 letters
    bring one of ten elves), plus Santa 🎅, Mrs Claus 🤶, a snowman ⛄, a reindeer 🦌, a tree 🎄 and a sled 🛷.
    Snowy night with twinkling lights and falling snow; digits bring presents 🎁, Space makes snowflakes ❄️.
    Christmas carols play in the background (Kevin MacLeod, CC BY 4.0); ♫ in the top bar turns them
    off (remembered), 🔊 silences everything.
- Letters bring creatures: within a theme the same letter brings the same one (or one of a few, in Polish animals).
- English or Polish: the EN/PL picker next to the theme switches every text on the page (remembered in
  the browser; the first visit follows the browser's language).
- Backspace deletes, Enter clears the line.
- Tapping or clicking the screen also adds creatures (phones/tablets).
- 🔊 mutes the sound (remembered in the browser); ⛶ goes full screen.

Plain JavaScript with [Vite](https://vite.dev/), HTML Canvas 2D and the Web Audio API. No framework,
no backend, no image files (creatures are emoji, except the elves: SVG built in `src/elves.js`). Sounds are generated, except the animal voices: 25 short
MP3s (~500 kB in total, downloaded only when the animal theme is used).

Link previews and search: `index.html` has a static English title, description, Open Graph and Twitter
card tags (crawlers don't run JS; `tests/share-preview.test.js` keeps them in sync with `src/i18n.js`).
The preview image is `public/og-image.png` (1200×630 screenshot). `public/robots.txt` and
`public/sitemap.xml` are for search engines. After deploying, check a preview with
<https://www.opengraph.xyz/url/https%3A%2F%2Ftyping.gesek.org%2F>.

Visitor stats: [GoatCounter](https://www.goatcounter.com) (cookieless, no IPs stored, so no consent
banner), dashboard <https://typing-gesekorg.goatcounter.com>. `vite.config.js` adds the tag to the production
build only; `npm run dev` doesn't count.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run check      # lint + tests + production build
npm run preview    # serve the production build from dist/
```

Scripts: `lint` (ESLint), `test` (Vitest), `build` (Vite, output in `dist/`).

## Code

- `src/themes.js`: theme data (creatures, colours, sound) and letter → creature mapping (unit-tested).
  The animal theme has one letter map per language (`letters.en`, `letters.pl`; a letter can list several animals).
- `src/i18n.js`: UI texts in English and Polish, `t(lang, key)`, language detection and storage
  (unit-tested). Static texts in `index.html` are marked with `data-i18n`, `data-i18n-label` (aria-label +
  title) and `data-i18n-title`; add a language by adding it to `LANGUAGES` and `MESSAGES`.
- `src/elves.js`: the elf pictures (SVG markup from a few colour/hair/stocking options, unit-tested);
  `src/art.js` turns them into images. A creature with `art` is drawn as that picture, its emoji stands in
  while the picture loads.
- `src/scenes.js`: the scenery drawn behind the creatures, one function per theme.
- `src/sprites.js`: movement, lifetime and limits of the creatures (pure logic, unit-tested).
- `src/audio.js`: generated sounds, recorded animal voices (at most 3 at once) and the mute setting.
- `src/voices.js`, `src/sounds/`: the animal recordings. Sources and licences (CC0 / public domain / Pixabay, three
  CC BY that need the attribution) are in `public/sound-credits.txt`, linked from the start screen.
  `scripts/make-sounds.sh` downloads the originals and rebuilds the MP3s (cut, fades, -16 LUFS).
- `src/music.js`, `src/music/`: background music (the elf theme's carols, ~4 MB, streamed one track at a
  time and only in that theme). `scripts/make-music.sh` downloads and rebuilds them; credits in
  `public/sound-credits.txt`.
- `src/main.js`: canvas drawing, keyboard and touch input, theme dropdown, full screen.
- `tests/`: Vitest tests for the pure logic.

To add a theme: add an entry to `THEMES` in `src/themes.js` (and its name as `theme.<id>` in every language
in `src/i18n.js`) and a scene in `src/scenes.js`
(plus CSS colour variables under `[data-theme='<id>']` in `src/style.css`).

## Full screen and keyboard lock

The ▶ Play button switches to full screen and, in Chrome/Edge, calls `navigator.keyboard.lock()`
so keys like Ctrl+W go to the game instead of the browser. Other browsers only get normal
full screen. Esc always leaves full screen with a single press (the game exits it itself while the
keyboard is locked). No web page can block every operating-system shortcut, so keep a grown-up nearby.

## Deploy (S3 + CloudFront at https://typing.gesek.org)

`infra/` is Terraform for the hosting, all in `us-east-1`:

- a private S3 bucket (`gesek-typing-site`): public access blocked, SSE-S3, TLS-only policy;
  only this CloudFront distribution can read it (Origin Access Control)
- an ACM certificate for `typing.gesek.org`, DNS-validated in the existing `gesek.org` Route 53 zone
- a CloudFront distribution: HTTPS redirect, HTTP/2+3, IPv6, compression, managed
  `CachingOptimized` cache policy and `SecurityHeadersPolicy`, `PriceClass_100` (North America + Europe)
- Route 53 `A` + `AAAA` alias records for `typing.gesek.org`

State is remote in the same bucket as `aws-terraform` (`gesek-terraform-state`, key
`kids-typing/terraform.tfstate`, S3-native locking).

One-time setup:

```bash
cd infra
cp terraform.tfvars.example terraform.tfvars   # set aws_profile
AWS_PROFILE=personal terraform init
terraform plan
terraform apply   # the CloudFront distribution takes a few minutes
```

Each release (builds, uploads `dist/`, invalidates CloudFront):

```bash
AWS_PROFILE=personal npm run deploy
```

Hashed files in `assets/` are cached for a year; `index.html` is sent with `no-cache`, so a
new deploy shows up right away. Expected cost for a site this small: a few cents a month
(the Route 53 zone already exists, the certificate is free).
