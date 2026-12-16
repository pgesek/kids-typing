#!/usr/bin/env bash
# Rebuilds src/music/*.mp3, the background music of the elf theme, from Kevin MacLeod's
# recordings on incompetech.com (CC BY 4.0, credited in public/sound-credits.txt).
# Downloads each track, matches loudness (-16 LUFS, peaks limited) and encodes a small mono MP3.
# Usage: ./scripts/make-music.sh          (needs curl, ffmpeg with libmp3lame, python3)
set -euo pipefail
cd "$(dirname "$0")/.."

out=src/music
raw=$(mktemp -d)
trap 'rm -rf "$raw"' EXIT
mkdir -p "$out"
SRC=https://incompetech.com/music/royalty-free/mp3-royaltyfree

# file name | source file on incompetech (URL-encoded)
while IFS='|' read -r name file; do
  [[ -z "$name" || "$name" == \#* ]] && continue
  src="$raw/$name.src.mp3"
  curl -fsS -o "$src" "$SRC/$file"
  sleep 1
  lufs=$(ffmpeg -nostdin -nostats -i "$src" -af ebur128=framelog=quiet -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
  gain=$(python3 -c "print(-16 - ($lufs))")
  ffmpeg -nostdin -v error -y -i "$src" -af "volume=${gain}dB,alimiter=limit=0.84:level=false" \
    -c:a libmp3lame -b:a 64k -ac 1 -ar 44100 -map_metadata -1 "$out/$name.mp3"
  printf '%-18s %+5.1f dB  %8d bytes\n' "$name" "$gain" "$(stat -c%s "$out/$name.mp3")"
done <<LIST
jingle-bells|Jingle%20Bells.mp3
we-wish-you|We%20Wish%20You.mp3
oh-christmas-tree|Oh%20Xmas.mp3
up-on-a-housetop|Up%20on%20a%20Housetop.mp3
LIST
