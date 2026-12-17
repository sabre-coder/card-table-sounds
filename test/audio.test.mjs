import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import '../docs/card-table.js';

const base = new URL('../docs/',import.meta.url);
const pack = JSON.parse(readFileSync(new URL('pack.json',base),'utf8'));
const names = pack.sounds.flatMap(s=>s.takes.map(t=>t.file));
test('16 distinct actions each have five numbered takes',()=>{
  assert.equal(new Set(pack.sounds.map(s=>s.id)).size,16);
  assert.equal(new Set(names).size,80);
  assert.deepEqual([...names].sort(),readdirSync(new URL('audio/',base)).map(s=>'audio/'+s).sort());
  for(const {id,takes} of pack.sounds){
    assert.equal(takes.length,5);
    takes.forEach((t,i)=>assert.equal(t.file,'audio/'+id+'-0'+(i+1)+'.wav'));
  }
});
test('80 distinct, complete, decodable mono PCM WAVs with matching hashes',()=>{
  const hashes=new Set();
  for(const sound of pack.sounds)for(const t of sound.takes){
    const wav=readFileSync(new URL(t.file,base));
    const digest=createHash('sha256').update(wav).digest('hex');
    assert.equal(digest,t.sha256);
    hashes.add(digest);
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    assert.equal(wav.toString('ascii',8,16),'WAVEfmt ');
    assert.equal(wav.readUInt32LE(4)+8,wav.length);
    assert.equal(wav.readUInt16LE(20),1);
    assert.equal(wav.readUInt16LE(22),1);
    assert.equal(wav.readUInt32LE(24),48000);
    assert.equal(wav.readUInt16LE(34),16);
    assert.equal(wav.toString('ascii',36,40),'data');
    assert.equal(wav.readUInt32LE(40),t.samples*2);
    assert.equal(wav.length,44+t.samples*2);
    assert.equal(t.peaks.length,56);
    assert.ok(t.peaks.every(n=>n>=1&&n<=14));
  }
  assert.equal(hashes.size,80);
});
test('soft edges, stable levels across takes and clipping headroom',()=>{
  let worst=-Infinity;
  for(const {id,takes} of pack.sounds){
    const levels=[];
    for(const t of takes){
      const wav=readFileSync(new URL(t.file,base));
      const samples=Int16Array.from({length:t.samples},(_,i)=>wav.readInt16LE(44+i*2));
      const size=1920;
      let energy=0,best=0,peak=0;
      for(let n=0;n<samples.length;n++){
        const v=samples[n];
        peak=Math.max(peak,Math.abs(v));
        energy+=v*v;
        if(n>=size)energy-=samples[n-size]**2;
        best=Math.max(best,energy);
      }
      assert.ok(peak>900&&peak<22800,id);
      assert.equal(samples[0],0);
      assert.equal(samples.at(-1),0);
      assert.ok(samples.findIndex(v=>Math.abs(v)>100)<480);
      worst=Math.max(worst,20*Math.log10(peak/32768));
      levels.push(20*Math.log10(Math.sqrt(best/size)/32768));
    }
    assert.ok(Math.max(...levels)-Math.min(...levels)<.2,id);
    assert.ok(levels.every(v=>v>=-25.1&&v<=-20.9),id);
  }
  console.log('Highest sample peak',worst.toFixed(2),'dBFS');
});
test('takes rotate per action, with independent counters and sane volume',()=>{
  const p=new CardTable(pack,'');
  assert.equal(p.next('play').index,0);
  assert.deepEqual(Array.from({length:7},()=>p.next('draw').index),[0,1,2,3,4,0,1]);
  assert.equal(p.next('play').index,1);
  assert.throws(()=>p.next('unused'));
  for(const v of [-1,2,NaN,'high'])assert.throws(()=>{p.volume=v});
  p.volume=0;
  assert.equal(p.volume,0);
});
test('delayed buffers do not play after stop, decoded audio stays cached',async()=>{
  let readCount=0,started=0,stopped=0;
  let finish;
  const read=()=>{readCount++;return new Promise(r=>{finish=r})};
  const create=()=>({
    createGain:()=>({connect(){},gain:{}}),
    decodeAudioData:async()=>({duration:1}),
    createBufferSource:()=>({connect(){},start(){started++},stop(){stopped++}})
  });
  const p=new CardTable({sounds:[{id:'deal',takes:[{file:'a.wav'}]}]},'',{read,create});
  const pending=p.play('deal');
  await new Promise(r=>setImmediate(r));
  p.stop();
  finish();
  assert.equal(await pending,null);
  assert.equal(started,0);
  await p.play('deal');
  assert.equal(started,1);
  assert.equal(readCount,1);
  p.stop();
  assert.equal(stopped,1);
});
test('failed decodes can be retried',async()=>{
  let count=0;
  const read=async()=>{if(!count++)throw Error('offline');return 12};
  const p=new CardTable(pack,'',{read});
  p.ctx={decodeAudioData:async v=>v};
  const take=pack.sounds[0].takes[0];
  await assert.rejects(p.buffer(take));
  assert.equal(await p.buffer(take),12);
});
