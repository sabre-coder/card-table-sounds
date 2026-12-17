import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {EventEmitter} from 'node:events';
import {inject, apply, name} from '../dsh/index.mjs';
import {cardSounds} from '../dsh/phaser.mjs';

const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
function install(){
  const providers=[];
  const context={skills:{registerProvider:factory=>{providers.push(factory({}));}}};
  apply(context);
  assert.equal(providers.length,1);
  return providers[0];
}
test('a host-only package without install scripts or runtime dependencies',()=>{
  const pkg=JSON.parse(text('package.json'));
  assert.equal(pkg.name,name);
  assert.equal(pkg.version,'1.1.0');
  assert.equal(pkg.exports['.'],'./dsh/index.mjs');
  assert.deepEqual(inject,['skills']);
  assert.equal(pkg.private,undefined);
  for(const field of ['scripts','dependencies','peerDependencies','devDependencies','optionalDependencies'])assert.equal(pkg[field],undefined);
  assert.equal(text(pkg.dsh.bundle.patch),'- insert:\n    - id: '+name+'\n      name: '+name+'\n      config: {}\n');
  for(const lang of ['en','zh']){
    const {meta}=JSON.parse(text(pkg.exports['./locale/*.json'].replace('*',lang)));
    assert.ok(meta.title&&meta.description.includes('card-table-sounds'));
    assert.ok(text(meta.detail).includes('Python 3.9'));
  }
  assert.match(text(pkg.exports['./icon']),/^<svg/);
  assert.doesNotMatch(text(pkg.exports['./icon']),/script|href|foreignObject|onload/);
});
test('skill discovery resolves one local skill and reads its own body on demand',async()=>{
  const provider=install();
  const list=await provider.list({cwd:'/fictional/game'});
  assert.equal(list.length,1);
  const [entry]=list;
  assert.equal(entry.name,'card-table-sounds');
  assert.equal(entry.source,'bundled');
  assert.equal(entry.rank,600);
  const skill=await provider.get(entry,{cwd:'/fictional/game'});
  assert.equal(skill.provider,name);
  assert.deepEqual(skill.invocation,{userInvocable:true,modelInvocable:true});
  assert.equal(skill.resourceBase.path,fileURLToPath(new URL('../skills/card-table-sounds/',import.meta.url)));
  assert.ok(existsSync(join(skill.resourceBase.path,'scripts/pick.py')));
  const pack=JSON.parse(readFileSync(join(skill.resourceBase.path,'assets/pack.json'),'utf8'));
  assert.equal(pack.sounds.length,16);
  for(const action of pack.sounds)for(const take of action.takes)
    assert.equal(statSync(join(skill.resourceBase.path,'assets',take.file)).size,44+2*take.samples);
  assert.match(skill.content,/^# Card Table sounds/);
  assert.match(skill.content,/<skill-directory>\/scripts\/pick\.py/);
  assert.match(skill.content,/CREDITS\.txt/);
  assert.doesNotMatch(skill.content,/^---|bitcoin:|ethereum:|bc1q|0xb67/);
});
test('foreign lookups and cancelled requests cannot select a file to read',async()=>{
  const provider=install();
  const [entry]=await provider.list();
  for(const bad of [{name:'other'},{provider:'other'},{locator:'file:///example/unrelated'}])
    await assert.rejects(provider.get({...entry,...bad}),/Unknown/);
  const controller=new AbortController();
  controller.abort();
  await assert.rejects(provider.list({signal:controller.signal}),{name:'AbortError'});
  await assert.rejects(provider.get(entry,{signal:controller.signal}),{name:'AbortError'});
});
function fixture(markers=['play-01','draw-02','draw-01','play-02']){
  const voices=[];
  const scene={events:new EventEmitter(),sound:{addAudioSprite(key){
    assert.equal(key,'test');
    const voice={
      spritemap:Object.fromEntries(markers.map(n=>[n,{}])),
      played:[],destroyed:0,isPlaying:false,isPaused:false,
      play(marker,opts){this.played.push([marker,opts]);this.isPlaying=true;return true;},
      destroy(){this.destroyed++;}
    };
    voices.push(voice);
    return voice;
  }}};
  const finish=()=>voices.forEach(s=>s.isPlaying=false);
  return {voices,scene,finish};
}
test('independent take rotation, overlapping playback and pool exhaustion',()=>{
  const {scene,voices,finish}=fixture();
  const cues=cardSounds(scene,'test',{voices:2,volume:.2});
  assert.deepEqual(cues.actions,['draw','play']);
  assert.equal(cues.play('draw'),'draw-01');
  assert.equal(cues.play('play'),'play-01');
  assert.equal(cues.play('play'),false);
  assert.deepEqual(voices[1].played,[['play-01',{volume:.2,loop:false}]]);
  finish();
  assert.equal(cues.play('play'),'play-02');
  assert.equal(cues.play('draw'),'draw-02');
  finish();
  assert.equal(cues.play('draw'),'draw-01');
});
test('unknown, muted, locked, paused and rejected cues leave rotation alone',()=>{
  const {scene,voices}=fixture();
  const cues=cardSounds(scene,'test',{voices:1});
  assert.equal(cues.play('unknown'),false);
  for(const flag of ['mute','locked']){
    scene.sound[flag]=true;assert.equal(cues.play('draw'),false);scene.sound[flag]=false;
  }
  cues.setMuted(true);assert.equal(cues.play('draw'),false);cues.setMuted(false);
  voices[0].isPaused=true;assert.equal(cues.play('draw'),false);voices[0].isPaused=false;
  assert.equal(voices[0].played.length,0);
  const real=voices[0].play;voices[0].play=()=>false;
  assert.equal(cues.play('draw'),false);voices[0].play=real;
  assert.equal(cues.play('draw'),'draw-01');
});
test('restarting a scene disposes voices once',()=>{
  const {scene,voices}=fixture();
  const cues=cardSounds(scene,'test');
  scene.events.emit('shutdown');cues.dispose();
  assert.equal(cues.play('play'),false);
  assert.equal(voices.length,3);
  assert.ok(voices.every(v=>v.destroyed===1));
  assert.equal(scene.events.listenerCount('shutdown'),0);
});
test('validation rejects unusable markers and cleans up on a partial load',()=>{
  const {scene,voices}=fixture(['menu','flip-00','flip-06']);
  for(const opts of [{volume:NaN},{volume:1.2},{voices:0},{voices:1.5},{voices:9}])
    assert.throws(()=>cardSounds(scene,'test',opts),RangeError);
  assert.equal(voices.length,0);
  assert.throws(()=>cardSounds(scene,'test'),/Card Table/);
  assert.equal(voices[0].destroyed,1);
  const again=fixture();
  const original=again.scene.sound.addAudioSprite;
  again.scene.sound.addAudioSprite=key=>{
    if(again.voices.length>0) throw Error('Simulated error');
    return original(key);
  };
  assert.throws(()=>cardSounds(again.scene,'test'),/Simulated/);
  assert.equal(again.voices[0].destroyed,1);
});
