// MIT · sabre-coder. This module only works with strings.
const audioTypes = new Map([
  ['wav','AudioStreamWAV'],
  ['ogg','AudioStreamOggVorbis'],
  ['mp3','AudioStreamMP3'],
]);
export const modes = ['Avoid immediate repeats','Random','Play in order'];
export const maxFiles = 128;

// Each reference is one relative filename, never a resource path or a quoted expression.
function checkName(name) {
  if (typeof name !== 'string' || !name || name.trim() !== name || name.startsWith('.'))
    throw new Error('Use a visible filename with no spaces at either end.');
  if (/["<>:/\\|?*\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(name))
    throw new Error('Use a filename only. Omit folders, quotes, control characters and path separators.');
  if (new TextEncoder().encode(name).length>255)
    throw new Error('Shorten this filename to 255 bytes or less.');
}

export function resourceName(value) {
  checkName(value);
  const name=value.replace(/\.tres$/i,'');
  if (!name || /[. ]$/.test(name) || /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)/i.test(name))
    throw new Error('Choose a short name such as draw or footsteps.');
  checkName(name+'.tres');
  return name+'.tres';
}

export function suggestName(files) {
  const first=files[0]||'';
  const stem=first.replace(/\.[^.]+$/,'').replace(/[-_ .]*\d+$/,'');
  try { return resourceName(stem).slice(0,-5); } catch { return 'variations'; }
}

export function makeResource(files,mode=0) {
  if (!Array.isArray(files) || files.length<2 || files.length>maxFiles)
    throw new Error('Choose 2 to '+maxFiles+' files for one action.');
  if (!Number.isInteger(mode) || mode<0 || mode>=modes.length)
    throw new Error('Choose a playback order.');
  const seen=new Set();
  const ext=[], props=[];
  for (let i=0; i<files.length; i++) {
    const name=files[i];
    try { checkName(name); } catch (e) { throw new Error('Line '+(i+1)+'. '+e.message); }
    const type=audioTypes.get(name.split('.').at(-1).toLowerCase());
    if (!type || !name.includes('.'))
      throw new Error('Line '+(i+1)+'. Use a WAV, Ogg Vorbis or MP3 filename with its extension.');
    const key=name.normalize('NFC').toLowerCase();
    if (seen.has(key)) throw new Error('Line '+(i+1)+'. Remove the duplicate filename.');
    seen.add(key);
    const id=(i+1)+'_clip';
    ext.push('[ext_resource type="'+type+'" path="'+name+'" id="'+id+'"]');
    props.push('stream_'+i+'/stream = ExtResource("'+id+'")','stream_'+i+'/weight = 1.0');
  }
  return ['[gd_resource type="AudioStreamRandomizer" format=3]','',...ext,'',
    '[resource]','playback_mode = '+mode,'streams_count = '+files.length,...props,''].join('\n');
}
