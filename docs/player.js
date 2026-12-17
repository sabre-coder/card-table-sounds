'use strict';
const $=id=>document.getElementById(id);
let player,sequence=0,running=false;
const variants=new Map();
const colors=['#d6ef86','#ffcb96','#cdbcf5','#9cdec9'];
const el=(type,cls,txt)=>{
  const node=document.createElement(type);
  node.className=cls||'';
  if(txt)node.textContent=txt;
  return node;
};
function wave(heights) {
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','wave');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('viewBox','0 0 '+heights.length*4+' 32');
  svg.setAttribute('preserveAspectRatio','none');
  const path=document.createElementNS(ns,'path');
  path.setAttribute('d',heights.map((v,i)=>'M'+(i*4+2)+' '+(16-v)+'v'+(v*2)).join(' '));
  path.setAttribute('stroke','currentColor');
  path.setAttribute('stroke-width','2.25');
  path.setAttribute('stroke-linecap','round');
  svg.append(path);
  return svg;
}
function showTake(button,take,index) {
  const indicator=button.querySelector('.dots');
  for(let i=0;i<indicator.children.length;i++)
    indicator.children[i].className=i===index?'on':'';
  const time=Math.round(take.samples*1000/48000);
  button.querySelector('.time').textContent=time+' ms';
  const drawing=wave(take.peaks);
  button.querySelector('.wave').replaceWith(drawing);
}
function addPad(sound,n) {
  const button=el('button','pad');
  button.type='button';
  button.dataset.sound=sound.id;
  button.style.setProperty('--accent',colors[Math.floor(n/4)]);
  button.setAttribute('aria-label','Play '+sound.name);
  button.title=sound.description;
  const top=el('span','labelLine');
  top.append(el('span','name',sound.name),el('span','idx',String(n+1).padStart(2,'0')));
  const bottom=el('span','takeLine');
  const dots=el('span','dots');
  for(const t of sound.takes)dots.append(el('i'));
  bottom.append(dots,el('span','time'));
  button.append(top,el('span','wave'),bottom);
  showTake(button,sound.takes[0],-1);
  button.onclick=async()=>{
    cancel();
    try{await trigger(sound.id,sequence)}
    catch{problem()}
  };
  variants.set(sound.id,button);
  $('pads').append(button);
}
async function trigger(id,num) {
  const selected=await player.play(id);
  if(!selected || num!==sequence)return;
  document.querySelector('.pad.current')?.classList.remove('current');
  const button=variants.get(id);
  button.classList.add('current');
  showTake(button,selected.take,selected.index);
  $('now').textContent=selected.sound.name+' · Take '+(selected.index+1)+' of 5';
  const file=selected.take.file;
  $('single').href=window.files ? 'data:audio/wav;base64,'+window.files[file] : file;
  $('single').download=file.split('/').at(-1);
  $('single').hidden=false;
}
function cancel() {
  sequence++;
  running=false;
  player?.stop();
  $('round').querySelector('use').setAttribute('href','#play');
  $('round').querySelector('span').textContent='Play a hand';
}
function problem(){
  cancel();
  $('now').textContent='Cannot play audio here. Try the WAV download in a media player.';
  $('single').hidden=true;
}
$('round').onclick=async()=>{
  if(running){cancel();$('now').textContent='Stopped. Choose a sound to play.';$('single').hidden=true;return;}
  cancel();
  const num=sequence;
  running=true;
  $('round').querySelector('use').setAttribute('href','#stop');
  $('round').querySelector('span').textContent='Stop hand';
  try{
    for(const [id,ms] of [['shuffle',710],['deal',740],['suit',610],['draw',330],['select',180],['play',350],['pass',350],['play',340],['collect',490],['score',530],['win',1220]]){
      if(num!==sequence)return;
      await trigger(id,num);
      await new Promise(r=>setTimeout(r,ms));
    }
    if(num===sequence)cancel();
  }catch{if(num===sequence)problem()}
};
$('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('credit').textContent);
    $('copied').textContent='Copied';
  }catch{
    window.getSelection().selectAllChildren($('credit'));
    $('copied').textContent='Selected for copying';
  }
};
$('volume').oninput=()=>{
  if(player)player.volume=+$('volume').value/100;
  $('vol').textContent=$('volume').value+'%';
};
async function init(){
  if(window.files) {
    const read=async f=>Uint8Array.from(atob(window.files[f]),c=>c.charCodeAt(0)).buffer;
    player=new CardTable(window.library,'',{read});
  } else player=await CardTable.open('pack.json');
  player.volume=+$('volume').value/100;
  [...player.sounds.values()].forEach(addPad);
  $('now').textContent='Choose a sound to play the first take.';
  $('round').disabled=false;
}
init().catch(()=>{
  $('now').textContent='Open the offline player from Releases or load this folder over HTTP.';
});
