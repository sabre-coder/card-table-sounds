---
name: card-table-sounds
description: Add original card game sound effects for shuffles, deals, turns and scoring. Select a small offline WAV set or audio sprite, rotate takes and include the required audio credit. Use for tabletop or deckbuilding game audio.
license: MIT code, CC BY 4.0 sounds
---

# Card Table sounds

Match the requested game events to the available sound IDs. Use `draw` for a single card and `deal` for a four-card burst. Use `play` for a landed card and `select` for a short tap. Avoid playing both when input and landing happen together.

| Events | IDs |
| --- | --- |
| Handling | shuffle, deal, draw, flip, select, play, collect, toss |
| Turn feedback | pass, reject, nudge, timeout |
| Scoring | suit, score, win, lose |

Choose only relevant actions. The full skill folder includes the WAVs. Run the [selector](scripts/pick.py) from this folder with Python 3.9+ and a **new** destination within the target project. Its parent must exist.

```sh
python3 -I -B scripts/pick.py ./card-audio draw select play score --takes 3
```

It verifies the selected files and writes their paths, sample counts, hashes and durations in `sounds.json`, along with `CREDITS.txt`. The default is five variations per cue. For a web audio sprite add `--sprite` to produce one WAV plus a `spritemap` in seconds. Each end time excludes the gap before the next cue.

Trigger the sound after the game accepts the action. Cycle takes independently per action. Respect the game's mute and effects settings. Preload short cues and resume browser audio from a user gesture. Check a repeated draw and one invalid move, and confirm that the results survive export in the target engine.

Use the audio credit in a visible credits or licence screen and mention any edits. For projects that prohibit attribution, explain the [separate licence option](https://github.com/sabre-coder/card-table-sounds/blob/main/AUDIO-LICENCE.md) and leave the choice to the owner. This skill never makes payments.

If only this Markdown file is available, the [free release](https://github.com/sabre-coder/card-table-sounds/releases/tag/v1.0.0) includes all 80 WAVs. Names follow `audio/draw-01.wav` through `audio/draw-05.wav` for each action. The files are mono 48 kHz 16-bit PCM.
