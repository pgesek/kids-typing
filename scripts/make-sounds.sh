#!/usr/bin/env bash
# Rebuilds src/sounds/*.mp3 from the original recordings (sources and licences:
# public/sound-credits.txt). Downloads each source, cuts the part listed below, fades
# in/out, matches loudness (-16 LUFS, peaks limited) and encodes a small mono MP3.
# Usage: ./scripts/make-sounds.sh          (needs curl, ffmpeg with libmp3lame, python3)
set -euo pipefail
cd "$(dirname "$0")/.."

out=src/sounds
raw=$(mktemp -d)
trap 'rm -rf "$raw"' EXIT
mkdir -p "$out"
UA='kids-typing-sounds/1.0 (https://typing.gesek.org; personal project)'
BSB=https://bigsoundbank.com/UPLOAD/mp3
WM=https://upload.wikimedia.org/wikipedia/commons

# voice | source URL | start (s) | length (s) | extra ffmpeg filters
while IFS='|' read -r name url start dur extra; do
  [[ -z "$name" || "$name" == \#* ]] && continue
  src="$raw/$(basename "$url")"
  [[ -f "$src" ]] || { curl -fsS -A "$UA" -o "$src" "$url"; sleep 3; }
  fade_out=$(python3 -c "print(max(0, $dur - 0.15))")
  chain="aformat=channel_layouts=mono,${extra:+$extra,}afade=t=in:d=0.01,afade=t=out:st=$fade_out:d=0.15"
  ffmpeg -v error -y -ss "$start" -t "$dur" -i "$src" -af "$chain" -ar 44100 "$raw/cut.wav"
  lufs=$(ffmpeg -nostats -i "$raw/cut.wav" -af ebur128=framelog=quiet -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
  gain=$(python3 -c "print(-16 - ($lufs))")
  ffmpeg -v error -y -i "$raw/cut.wav" -af "volume=${gain}dB,alimiter=limit=0.84:level=false" \
    -c:a libmp3lame -b:a 64k -ac 1 -ar 44100 -map_metadata -1 "$out/$name.mp3"
  printf '%-12s %5.2fs  %+5.1f dB  %6d bytes\n' "$name" "$dur" "$gain" "$(stat -c%s "$out/$name.mp3")"
done <<LIST
alligator|$WM/1/1a/Alligatorbellow1.ogg|1.65|2.3|
bear|$WM/4/4e/Bear_growl.ogg|0.05|2.15|
bee|$BSB/1000.mp3|1.2|1.4|
# cat: replaced by hand with a Pixabay recording (see public/sound-credits.txt)
cow|$BSB/2383.mp3|0.5|2.0|
dog|$BSB/2954.mp3|0.04|0.75|
donkey|$BSB/1550.mp3|1.9|2.3|
duck|$BSB/0276.mp3|0.3|1.0|highpass=f=550
elephant|$WM/4/40/Elephant_voice_-_trumpeting.ogg|0.12|1.3|highpass=f=500
# frog: replaced by hand with a Pixabay recording (see public/sound-credits.txt)
goat|$BSB/0279.mp3|0|1.15|
goose|$WM/a/aa/Geese_Honking_%28loud%29.ogg|0|1.6|
horse|$BSB/0863.mp3|0|1.6|
lion|$WM/7/7d/Lion_raring-sound1TamilNadu178.ogg|0.45|1.85|
monkey|$WM/5/56/Pant-hoot_call_made_by_a_male_chimpanzee.ogg|6.6|2.2|
mouse|$BSB/0459.mp3|10.38|0.4|
nightingale|$BSB/3087.mp3|0.1|2.0|
owl|$BSB/3459.mp3|0|1.37|
pig|$WM/a/ac/Pig_grunt_-_Erdie.ogg|0|0.65|
rooster|$BSB/0283.mp3|0|2.28|
sheep|$BSB/2343.mp3|0|0.92|
snake|$WM/2/22/Rattlesnake.ogg|0.5|1.5|
turkey|$WM/1/11/Gobbler.ogg|0.05|1.05|
unicorn|$BSB/0284.mp3|0|1.6|asetrate=48000*1.3,aresample=48000,aecho=0.8:0.5:60:0.25
wolf|$WM/8/87/Wolf_howls.ogg|3.4|2.3|highpass=f=400
LIST
