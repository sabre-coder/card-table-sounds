# Card Table · 80 card game sound effects

Play a hand, draw from the pile or sound the turn clock. This pack contains
16 actions with five versions each. The volume is matched across takes of
each action, with quieter cues for frequent interactions.

[Play a hand in your browser](https://sabre-coder.github.io/card-table-sounds/)
· [Offline player](https://github.com/sabre-coder/card-table-sounds/releases/download/v1.0.0/Card-Table.html)
· [Download all 80 WAVs](https://github.com/sabre-coder/card-table-sounds/releases/download/v1.0.0/card-table-wav.zip)
· [Checksums](https://github.com/sabre-coder/card-table-sounds/releases/download/v1.0.0/SHA256SUMS)

**Free with credit**, including commercial projects, under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
If your title cannot display an audio credit, a
[one-off no-credit licence](AUDIO-LICENCE.md) for all 80 sounds is
5,200 sats or 0.0017 ETH plus any network fee per title.
The optional JavaScript player code is MIT-licensed.

![The Card Table sound board showing the sixteen controls and take waveforms](https://raw.githubusercontent.com/sabre-coder/card-table-sounds/v1.0.0/preview.png)

## Contents

| File prefix | Action |
| --- | --- |
| shuffle, deal, draw, flip | Shuffle two piles, deal four cards, draw one card or turn it over |
| select, play, pass, reject | Select a corner, play to the table, tap to pass or indicate an invalid move |
| collect, toss, suit, score | Sweep up the pile, throw a card, reveal the suit or award points |
| nudge, timeout, win, lose | Cue the current player, end a turn or finish the hand |

All sounds are mono 48 kHz 16-bit PCM WAV. The short pitched cues use a common
tonal centre. The effects use original procedural synthesis with AI assistance.
You hear simulated paper and wood. No voice, music loop or third-party recording
is included.

## Use in your project

Extract the ZIP. Use files from `audio/` directly in your engine.
Rotate through `draw-01.wav` to `draw-05.wav` on repeated draws.
Start with gain below full scale and balance it against your music.

For the included browser example, serve the unpacked folder on your origin.
Load the tiny player, then call it from a button or other user gesture.

```html
<button id="draw" disabled>Draw a card</button>
<script src="./card-table.js"></script>
<script type="module">
  const deck = await CardTable.open('./pack.json');
  const draw = document.querySelector('#draw');
  draw.disabled = false;
  draw.onclick = () => deck.play('draw');
</script>
```

The player cycles through takes, caches decoded audio on demand and exposes
`deck.volume` from 0 to 1 and `deck.stop()`. Each take in `pack.json` lists
its sample count, waveform preview, relative path and SHA-256. Copy the credit
in [AUDIO-LICENCE.md](AUDIO-LICENCE.md) and indicate any changes.

## For game-building agents

The [Card Table Sounds skill](skills/card-table-sounds/SKILL.md) picks just the cues
you need and writes an attribution file. The bundle works offline with Python 3.9+
and no dependencies. Run this example from the repository root with a fresh path.

```sh
python3 -I -B skills/card-table-sounds/scripts/pick.py ./hand-audio draw play reject --takes 3
```

This produces nine WAVs, an index with durations and checksums, and
`CREDITS.txt`. Add `--sprite` to combine them into one WAV with start and end
times in seconds and 100 ms of silence between takes. The helper will not
replace an existing folder. Run `python3 -I -B test/skill.py` for its tests.

## Source and checks

Open the downloaded `Card-Table.html` directly for offline playback.
From the source repository, serve `docs/` over HTTP for the separate-file
player. Build from the included WAVs using Python 3.9+ and run the tests with
Node 22. These commands need no external packages.

```sh
python3 -I -B build.py
node --test test/*.test.mjs
```
