# Card Table · 80 card game sound effects

Play a hand, draw from the pile or sound the turn clock. This pack contains
16 actions with five versions each. The volume is matched across takes of
each action, with quieter cues for frequent interactions.

[Play a hand in your browser](https://sabre-coder.github.io/card-table-sounds/)
· [Offline player](https://github.com/sabre-coder/card-table-sounds/releases/download/v1.0.0/Card-Table.html)
· [Download all 80 WAVs](https://github.com/sabre-coder/card-table-sounds/releases/download/v1.0.0/card-table-wav.zip)
· [Checksums](https://github.com/sabre-coder/card-table-sounds/releases/download/v1.0.0/SHA256SUMS)

[Play Dollar Press](https://sabre-coder.github.io/dollar-press/) and turn on sound.
[See which events fire each cue](#sound-in-a-game).

[Get the Godot pack](https://github.com/sabre-coder/card-table-sounds/releases/download/godot-v1.0.0/Card-Table-Godot.zip)
· [Make a Godot AudioStreamRandomizer from your own filenames](https://sabre-coder.github.io/card-table-sounds/godot/)
· [Godot setup](#godot-4)

**Free with credit**, including commercial projects, under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
If your title cannot display an audio credit, a
[one-off no-credit licence](AUDIO-LICENCE.md) for all 80 sounds is
5,200 sats or 0.0017 ETH plus any network fee per title.
[Scan a payment request](#licence-payment-requests).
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

## Sound in a game

[Dollar Press](https://sabre-coder.github.io/dollar-press/) is a free print shop puzzle.
Enable the speaker, select an order, then tap again to remove it. The sounds change
as you repeat each action. The [web audio code](https://github.com/sabre-coder/dollar-press/blob/v1.0.0/src/audio.mjs)
uses the included player, a gain of 0.52 and five variations per cue.
The [game events](https://github.com/sabre-coder/dollar-press/blob/v1.0.0/src/app.mjs) call the player only when sound is enabled.

| Event | Cue |
| --- | --- |
| Enable the speaker or start a round | `shuffle` or `deal` |
| Choose or remove an order | `select` or `pass` |
| Try to exceed the three slots | `nudge` |
| Fall short or meet the round target | `reject` or `win` |
| See all five scores | `score` |

All eight groups together use 40 original WAVs. To hear a shortfall, choose orders
1, 2 and 4 in the opening puzzle. Swap order 2 for order 5 to hear the win.
No sound plays until enabled. The offline puzzle is silent.

## Godot 4

[The separate Godot ZIP](https://github.com/sabre-coder/card-table-sounds/releases/tag/godot-v1.0.0)
has 16 action folders. Each contains a single `AudioStreamRandomizer` and
five WAVs with equal weights. The default avoids immediate repeats. For
example, to add a draw sound to a deckbuilder, copy the `draw` folder into
your project, wait for the WAVs to import and drag `draw.tres` to the
**Stream** field of an `AudioStreamPlayer`. Play the node on each draw.

The [free browser tool](https://sabre-coder.github.io/card-table-sounds/godot/)
also works with your own 2–128 WAV, Ogg Vorbis or MP3 files. It reads the
names only. The text preview and the download are generated locally.
Place the resulting `.tres` beside the audio, keeping the original filenames.
Check the result in your editor. These files were checked against the
Godot 4.8 source and have not been tested inside the engine.

Keep the MIT notice with the packaged resources. Include `CREDIT.txt`
for the sound effects and mention edits, unless you hold the optional
audio licence. Your own audio stays under its own terms.

## Use in your project

Extract the original WAV ZIP. Use files from `audio/` directly in your engine.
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

## DeepSeek Harness and Phaser

The optional DeepSeek Harness (DSH) plugin adds the sound selector to the
skill list. The plugin contains the 80 WAVs. It registers one skill and reads
the local skill guide on use. It has no installation script, dependencies,
background audio, network calls or wallet access.

1. Download the [v1.1.0 source ZIP](https://github.com/sabre-coder/card-table-sounds/archive/refs/tags/v1.1.0.zip) and extract it. Inspect [the manifest](package.json), [the patch](cordis.patch.yml) and [the provider](dsh/index.mjs).
2. In a compatible DSH profile, open **Plugins** → **Add plugin**. Select the local folder containing `package.json`. Enable Card Table if needed.
3. Select **card-table-sounds** in Skills. Ask for three takes each of draw, play and reject, one WAV sprite and credits in a new project folder.

[Usage in English and Chinese](dsh/DETAILS.md) · [Phaser adapter](dsh/phaser.mjs)
· [Upstream skill API](https://github.com/deepseek-ai/deepseek-harness/blob/d87fa15ef2c744cab21b4684eb7bd3d882c36a39/docs/subsystems/skills.md).
The adapter rotates variations per action and handles overlapping cues with
a small pool of voices. It also works separately from DSH. The tests use
the real 80 WAVs and simulated DSH and Phaser APIs. Native installation
and playback inside a Phaser game still need verification.

The plugin is free. Keep the sound credit in the finished game, or see the
[credit waiver](AUDIO-LICENCE.md) if your title cannot display one.

## Licence payment requests

With credit, all 80 sounds are free even in a commercial game. Only pay if one title needs a licence to omit the audio credit. Record the title with the payment.

Choose **one** network. Compare the recipient, network and amount in your
wallet with the [v1 audio terms](https://github.com/sabre-coder/card-table-sounds/blob/v1.0.0/AUDIO-LICENCE.md). Stop if anything differs.
Cover network fees separately. Payments are irreversible. Keep your
confirmed transaction ID private as proof of payment.

<details>
<summary>Bitcoin mainnet · 5,200 sats (0.00005200 BTC)</summary>

![Bitcoin payment for one title without an audio credit](payment/bitcoin.png)

`bc1qgrl4xqvdu03hwacv02jtky4cp6yls0fq05mywx`

[On-chain Bitcoin request](https://bips.dev/321/). No Lightning invoice.

</details>

<details>
<summary>Ethereum mainnet · 0.0017 native ETH</summary>

![Ethereum payment for one title without an audio credit](payment/ethereum.png)

`0xb67072a78A7a59B9cD2d50605595d1Da4332b65F`

[Native transfer request](https://eips.ethereum.org/EIPS/eip-681). Chain 1.
The amount is 1,700,000,000,000,000 wei. No token approval is needed.

</details>

## Source and checks

Open the downloaded `Card-Table.html` directly for offline playback.
From the source repository, serve `docs/` over HTTP for the separate-file
player. Build from the included WAVs using Python 3.9+ and run the tests with
Node 22. These commands need no external packages.

```sh
python3 -I -B build.py
python3 -I -B godot/build.py
python3 -I -B godot/test_pack.py
node --test test/*.test.mjs
```
