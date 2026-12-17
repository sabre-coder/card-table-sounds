// Optional adapter for a scene with a loaded Card Table audio sprite.
// MIT · import this module directly, without the DSH plugin.
export function cardSounds(scene, key, {voices=3, volume=0.35}={}) {
  if (!Number.isInteger(voices) || voices<1 || voices>8) throw RangeError('Use 1–8 voices.');
  if (!Number.isFinite(volume) || volume<0 || volume>1) throw RangeError('Volume must be between 0 and 1.');
  if (!scene?.sound?.addAudioSprite || !key) throw TypeError('A scene and loaded audio sprite key are required.');
  const sounds=[];
  const groups=new Map();
  let disposed=false, muted=false;
  function dispose(){
    if(disposed) return;
    disposed=true;
    scene.events?.off?.('shutdown',dispose);
    for(const sound of sounds) sound.destroy();
    sounds.length=0;
  }
  try {
    const first=scene.sound.addAudioSprite(key);
    sounds.push(first);
    for (const marker of Object.keys(first.spritemap||{}).sort()){
      const match=/^([a-z]+)-0([1-5])$/.exec(marker);
      if (!match) continue;
      const action=match[1];
      if (!groups.has(action)) groups.set(action,{markers:[],index:0});
      groups.get(action).markers.push(marker);
    }
    if (!groups.size) throw Error('Load a Card Table sprite with markers such as draw-01.');
    while (sounds.length<voices) sounds.push(scene.sound.addAudioSprite(key));
    scene.events?.once?.('shutdown',dispose);
  } catch (e) {dispose();throw e;}
  return Object.freeze({
    actions:Object.freeze([...groups.keys()]),
    setMuted(on){muted=Boolean(on);},
    dispose,
    play(action){
      if (disposed || muted || volume===0 || scene.sound.mute || scene.sound.locked) return false;
      const cue=groups.get(action);
      const sound=sounds.find(s=>!s.isPlaying&&!s.isPaused);
      if (!cue || !sound) return false;
      const marker=cue.markers[cue.index];
      if(!sound.play(marker,{volume,loop:false})) return false;
      cue.index=(cue.index+1)%cue.markers.length;
      return marker;
    }
  });
}
