# Card Table for DeepSeek Harness

Make a small local sound set for a deckbuilder, patience game or digital tabletop. The plugin supplies 16 actions with five takes each. Only the selected cues need to ship. Includes offline WAV files, a timed audio sprite option, attribution text and an optional Phaser adapter.

## Try it

Select **card-table-sounds** from the available skills after enabling the bundle. Try this in an existing local game project.

> Prepare three variations of draw, play and reject for my card game. Use a new hand-audio folder. Give me one WAV sprite, marker times and the credit file. Leave the game source unchanged.

The packaged skill describes an export using Python 3.9 or newer. Its selector checks the hashes of the chosen audio, refuses existing output paths and makes no network requests. The plugin registers a skill. It does not run the selector, start a background process, play sounds, connect a wallet or change game files when it is loaded. A remote agent needs access to the local assets before exporting.

The [browser sampler](https://sabre-coder.github.io/card-table-sounds/) plays the collection. The sound effects are free to use with CC BY 4.0 attribution. Include the credit from the export and note modifications. The optional waiver in the project applies to a game that needs to omit the audio credit. All plugin and player code is MIT licensed.

## Use an audio sprite in Phaser

From a local checkout, run this once in a project with a fresh output path. If the game serves a public directory, put the output inside it.

```sh
python3 -I -B skills/card-table-sounds/scripts/pick.py ./hand-audio draw play reject --takes 3 --sprite
```

Copy [phaser.mjs](phaser.mjs) next to your scene module. Use a unique cache key. Adapt paths to your game’s asset base. The explicit WAV URL avoids ambiguity about where to find the audio when the JSON is in a subdirectory.

```js
import {cardSounds} from './phaser.mjs';

// In the scene's preload method
this.load.audioSprite('hand', 'hand-audio/sounds.json', ['hand-audio/cards.wav']);

// In create, once the assets have loaded
const cards = cardSounds(this, 'hand', {voices:3, volume:0.35});

// After the player unlocks audio and draws a card
cards.play('draw');
```

Call the last line only after the game accepts the move. The helper rotates takes per action. It skips sounds if audio is locked, muted or all voices are busy. It returns the marker that played or false. Use `cards.setMuted(true)` to silence future cues. A scene shutdown disposes of its voices. Call `cards.dispose()` earlier if the sound set is removed.

The adapter targets the [Phaser audio sprite interface](https://www.phaser.io/oss/examples/v4.1.0/loader/audio/view/load-audio-sprite). Local tests cover the real audio files and mock the engine and DSH host. Check playback, target device support and scene restarts in your game before shipping.

## 中文说明

在本地纸牌游戏项目中启用插件，然后选择 **card-table-sounds** 技能。可以这样提出需求。

> 请把抽牌、出牌、无效操作的音效各选三个版本，合成一个 WAV 文件，输出时间标记和署名文件，放进新的 hand-audio 目录。不要修改游戏源码。

插件只注册技能。选择并导出音效时需要 Python 3.9 或更新版本。使用音效时请按 CC BY 4.0 要求展示署名，并注明修改内容。插件不会自动播放声音、联网或发起付款。
