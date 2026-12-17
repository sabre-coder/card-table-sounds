// MIT code. Audio has its own CC BY 4.0 terms.
(function (root) {
  'use strict';
  class CardTable {
    constructor(pack, base, options={}) {
      this.sounds = new Map(pack.sounds.map(s => [s.id, s]));
      this.cursor = new Map();
      this.base = base;
      this.cache = new Map();
      this.active = new Set();
      this.read = options.read || (async file => {
        const response = await fetch(new URL(file,base));
        if (!response.ok) throw new Error('Cannot load '+file);
        return response.arrayBuffer();
      });
      this.create = options.create || (()=>new AudioContext());
      this.volume = options.volume ?? .65;
      this.epoch = 0;
    }
    static async open(url,options={}) {
      const path = new URL(url,document.baseURI);
      const response = await fetch(path);
      if(!response.ok) throw new Error('Cannot load '+path);
      return new CardTable(await response.json(),path,options);
    }
    get volume() {return this.level;}
    set volume(value) {
      if(!Number.isFinite(value)||value<0||value>1)throw new RangeError('Volume must be 0 to 1.');
      this.level=value;
      if(this.out)this.out.gain.setTargetAtTime(value,this.ctx.currentTime,.009);
    }
    // Call from a click, key or touch handler. No audio until a user gesture.
    async start() {
      if(!this.ctx){
        this.ctx=this.create();
        this.out=this.ctx.createGain();
        this.out.gain.value=this.level;
        this.out.connect(this.ctx.destination);
      }
      if(this.ctx.state==='suspended')await this.ctx.resume();
    }
    next(id) {
      const sound=this.sounds.get(id);
      if(!sound)throw new RangeError('Unknown sound '+id);
      const index=this.cursor.get(id)||0;
      this.cursor.set(id,(index+1)%sound.takes.length);
      return {sound,index,take:sound.takes[index]};
    }
    buffer(take) {
      if(!this.cache.has(take.file)){
        const job=this.read(take.file).then(data=>this.ctx.decodeAudioData(data))
            .catch(err=>{this.cache.delete(take.file);throw err});
        this.cache.set(take.file,job);
      }
      return this.cache.get(take.file);
    }
    async play(id) {
      const epoch=this.epoch;
      const choice=this.next(id);
      await this.start();
      const data=await this.buffer(choice.take);
      if(this.epoch!==epoch)return null;
      const source=this.ctx.createBufferSource();
      source.buffer=data;
      source.connect(this.out);
      this.active.add(source);
      source.onended=()=>{this.active.delete(source);source.disconnect()};
      source.start();
      return choice;
    }
    stop() {
      this.epoch++;
      for(const source of this.active)source.stop();
      this.active.clear();
    }
  }
  root.CardTable=CardTable;
})(globalThis);
