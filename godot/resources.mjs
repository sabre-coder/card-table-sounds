// Generate all 16 text resources with the same writer as the browser.
import {readFileSync} from 'node:fs';
import {makeResource} from '../docs/godot/resource.mjs';

const pack=JSON.parse(readFileSync(new URL('../docs/pack.json',import.meta.url),'utf8'));
const out={};
for(const cue of pack.sounds) {
  const files=cue.takes.map(t=>t.file.replace(/^audio\//,''));
  if (!/^[a-z]+$/.test(cue.id) || Object.hasOwn(out,cue.id) || files.length!==5 ||
      files.some((n,i)=>n!==cue.id+'-0'+(i+1)+'.wav')) throw Error('Unexpected action or file names');
  out[cue.id]=makeResource(files);
}
process.stdout.write(JSON.stringify(out));
