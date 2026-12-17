// The bundle registers one skill. Only its own local Markdown is read on use.
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

export const name = 'sabre-card-table-sounds';
export const inject = ['skills'];

const base = new URL('../skills/card-table-sounds/',import.meta.url);
const source = new URL('SKILL.md',base);
const entry = Object.freeze({
  name: 'card-table-sounds',
  description: 'Select and credit original shuffles, draws, taps and score sounds for a card game. Export local WAVs or an audio sprite with rotating takes and a Phaser example.',
  invocation: Object.freeze({userInvocable:true, modelInvocable:true}),
  source: 'bundled',
  provider: name,
  resourceBase: Object.freeze({kind:'directory', path:fileURLToPath(base)})
});

export function apply(ctx) {
  // The registry owns registration lifetime and removes the provider on unload.
  ctx.skills.registerProvider(() => ({
    name,
    async list({signal} = {}) {
      signal?.throwIfAborted();
      return [{...entry,rank:600,locator:source.href}];
    },
    async get(candidate, options = {}) {
      if (candidate?.name!==entry.name || candidate?.provider!==name ||
          candidate.locator!==source.href) throw Error('Unknown Card Table skill.');
      const markdown=await readFile(source,{encoding:'utf8',signal:options.signal});
      const body=markdown.replace(/^---\r?\n[\s\S]+?\r?\n---\r?\n/,'').trim();
      if(!body.startsWith('# Card Table sounds')) throw Error('Unexpected skill file.');
      const content=body.replace(
        'from this folder with Python 3.9+',
        'by its absolute path in the skill directory, with Python 3.9+'
      ).replace(
        'python3 -I -B scripts/pick.py ./card-audio draw select play score --takes 3',
        'python3 -I -B "<skill-directory>/scripts/pick.py" "./card-audio" draw select play score --takes 3'
      ) + '\n\n## In DeepSeek Harness\n\nRun from the requested game project. Replace <skill-directory> with the resource directory for this skill. Pass paths as separate arguments. Leave the installed bundle untouched. If local files are unavailable from a remote workspace, describe the export instead of guessing a path. Check permissions before writing. No wallet or network access is needed.\n\nFor Phaser, use --sprite and load the resulting sounds.json and cards.wav together. Trigger only existing markers such as draw-01, after input unlocks audio. The optional phaser.mjs helper in the package’s dsh folder rotates the exported takes.\n';
      return {...entry,content};
    }
  }));
}
