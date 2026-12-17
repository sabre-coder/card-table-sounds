import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {makeResource,maxFiles,modes,resourceName,suggestName} from '../docs/godot/resource.mjs';

const names=['Tap 1.WAV', "O'Brien ②.OGG",'音-3.mp3'];
test('portable paths, file types, weights and order',()=>{
  const output=makeResource(names,2);
  assert.equal(output,[
    '[gd_resource type="AudioStreamRandomizer" format=3]','',
    '[ext_resource type="AudioStreamWAV" path="Tap 1.WAV" id="1_clip"]',
    '[ext_resource type="AudioStreamOggVorbis" path="O\'Brien ②.OGG" id="2_clip"]',
    '[ext_resource type="AudioStreamMP3" path="音-3.mp3" id="3_clip"]','',
    '[resource]','playback_mode = 2','streams_count = 3',
    'stream_0/stream = ExtResource("1_clip")','stream_0/weight = 1.0',
    'stream_1/stream = ExtResource("2_clip")','stream_1/weight = 1.0',
    'stream_2/stream = ExtResource("3_clip")','stream_2/weight = 1.0','',
  ].join('\n'));
});
test('default avoids immediate repeats and mode choices match Godot',()=>{
  assert.deepEqual(modes,['Avoid immediate repeats','Random','Play in order']);
  assert.equal(makeResource(names),makeResource(names,0));
  modes.forEach((_,i)=>assert.ok(makeResource(names,i).includes('\nplayback_mode = '+i+'\n')));
  for (const mode of [-1,0.1,3,NaN,null,'1',true]) assert.throws(()=>makeResource(names,mode),/playback/);
});
test('2 to 128 takes',()=>{
  const clips=Array.from({length:maxFiles},(_,i)=>'take-'+i+'.wav');
  assert.equal(maxFiles,128);
  assert.match(makeResource(clips),/stream_127\/stream = ExtResource\("128_clip"\)/);
  assert.match(makeResource(clips.slice(0,2)),/streams_count = 2/);
  for(const invalid of [undefined,null,'aa',[],[names[0]],clips.concat('other.ogg')])
    assert.throws(()=>makeResource(invalid),/2 to 128/);
});
test('duplicate detection preserves the original case and spelling',()=>{
  for(const pair of [['click.wav','click.wav'],['Click.Wav','click.WAV'],['café.wav','cafe\u0301.wav']])
    assert.throws(()=>makeResource(pair),/Line 2.*duplicate/);
  assert.match(makeResource(['cafe\u0301.wav','Café.mp3']),/path="cafe\u0301.wav"/);
});
test('reject unsafe filenames including paths and multiline input',()=>{
  for (const name of ['.secret.wav','/tmp/a.wav','C:\\Music\\a.mp3','./a.wav','a\\b.wav','../a.wav',
    'res://test.wav','user://test.ogg','https://x.wav','\tname.wav','draw.wav ',' lead.mp3',
    'a\nmore.wav','a\rmore.wav','\u0000.wav','a\u2028b.ogg','a\u202eb.mp3','a\ud800.wav',
    'a".wav','x"]\n[resource]\nscript="a.wav','<>.ogg','a|b.wav','?a.wav','a*.ogg',
    '長'.repeat(84)+'.wav',null,0,{},''])
    assert.throws(()=>makeResource(['a.wav',name]),/Line 2/);
  assert.ok(makeResource(['x'.repeat(251)+'.wav','a.wav']));
});
test('require an audio extension',()=>{
  for (const name of ['WAV','mp3','ogg','draw','draw.oga','file.','a.wav.exe','a.flac','a.opus','a.wav.import'])
    assert.throws(()=>makeResource([name,'b.mp3']),/Line 1.*extension/);
});
test('safe resource name and suggestion',()=>{
  assert.equal(resourceName('Shuffle 01.TRES'),'Shuffle 01.tres');
  assert.equal(resourceName('café'),'café.tres');
  for(const s of ['','a.','..','x .tres','.tres','X/Y','NUL','CON.tres','COM1.test','LPT9','音'.repeat(84)])
    assert.throws(()=>resourceName(s));
  assert.equal(suggestName(['draw-02.wav','draw-01.wav']),'draw');
  assert.equal(suggestName(['Card Slide 07.ogg']),'Card Slide');
  assert.equal(suggestName(['fade.mp3']),'fade');
  for(const v of [[],['1.ogg'],['../test.wav']]) assert.equal(suggestName(v),'variations');
});
test('all 16 packaged groups agree with the browser output',()=>{
  const pack=JSON.parse(readFileSync(new URL('../docs/pack.json',import.meta.url),'utf8'));
  const groups=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('../godot/resources.mjs',import.meta.url))]));
  assert.equal(Object.keys(groups).length,16);
  for (const {id,takes} of pack.sounds) {
    const names=takes.map(t=>t.file.slice(6));
    assert.equal(names.length,5);
    assert.equal(suggestName(names),id);
    assert.equal(makeResource(names),groups[id]);
  }
});
