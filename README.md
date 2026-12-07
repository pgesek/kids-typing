# Kids Typing 🐠🚀

A typing toy for small kids. Every key press makes a creature pop up with a sound,
and the letter shows up big on the screen.

- Two themes, picked from the dropdown at the top left (remembered in the browser):
  - 🐠 **Ocean**: fish, octopus, crabs, sandy floor with seaweed; digits bring ⭐, Space makes bubbles 🫧.
  - 🚀 **Space**: rockets, UFOs, aliens, planets, an astronaut, a moon surface; digits bring 🌟, Space makes sparkles ✨.
- Letters bring creatures: within a theme the same letter always brings the same one.
- Backspace deletes, Enter clears the line.
- Tapping or clicking the screen also adds creatures (phones/tablets).
- 🔊 mutes the sound (remembered in the browser); ⛶ goes full screen.

Plain JavaScript with [Vite](https://vite.dev/), HTML Canvas 2D and the Web Audio API. No framework,
no backend, no image or sound files (creatures are emoji, sounds are generated).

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
- `src/scenes.js`: the scenery drawn behind the creatures, one function per theme.
- `src/sprites.js`: movement, lifetime and limits of the creatures (pure logic, unit-tested).
- `src/audio.js`: generated sounds and the mute setting.
- `src/main.js`: canvas drawing, keyboard and touch input, theme dropdown, full screen.
- `tests/`: Vitest tests for the pure logic.

To add a theme: add an entry to `THEMES` in `src/themes.js` and a scene in `src/scenes.js`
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
