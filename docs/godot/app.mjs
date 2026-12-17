// MIT · sabre-coder
import {makeResource,modes,maxFiles,resourceName,suggestName} from './resource.mjs';

const byId=id=>document.getElementById(id);
const names=byId('names'), name=byId('name'), mode=byId('mode');
const code=byId('code'), status=byId('status'), save=byId('save');
const picker=byId('picker'), pick=byId('pick'), count=byId('count');
const example=['draw-01.wav','draw-02.wav','draw-03.wav','draw-04.wav','draw-05.wav'];
const label=save.querySelector('span');
for (const [i,text] of modes.entries()) mode.add(new Option(text,i));

let autoName=true;
function say(message,kind='') {
  // Put a correction next to its field even when the preview is below the fold.
  const target=kind==='error'
    ? (name.hasAttribute('aria-invalid') ? name.parentNode : byId('types'))
    : code;
  if (target===name.parentNode) target.append(status);
  else if (target.nextElementSibling!==status) target.after(status);
  status.className=kind;
  status.textContent=message;
}
function clearPreview() {
  code.textContent='';
  count.textContent='';
  label.textContent='Save .tres';
  save.disabled=true;
}
function update() {
  clearPreview();
  name.removeAttribute('aria-invalid');
  names.removeAttribute('aria-invalid');
  // Allow a trailing newline from the clipboard. Interior blank lines need correction.
  const list=names.value.replace(/\n+$/,'').split('\n');
  if (!names.value) {
    say('Choose files or paste their names to begin.');
    return;
  }
  let content, filename;
  try {
    content=makeResource(list,Number(mode.value));
  } catch (e) {
    names.setAttribute('aria-invalid','true');
    say(e.message,'error');
    return;
  }
  if (autoName) name.value=suggestName(list);
  try {
    filename=resourceName(name.value);
  } catch (e) {
    name.setAttribute('aria-invalid','true');
    say('Resource name. '+e.message,'error');
    return;
  }
  code.textContent=content;
  code.scrollTop=code.scrollLeft=0;
  count.textContent=list.length+' clips';
  label.textContent='Save '+filename;
  save.disabled=false;
  say(list.join('\n')===example.join('\n')
    ? 'Example names. The free pack below includes these five clips.'
    : 'Keep the saved file beside the '+list.length+' matching clips.');
  return {filename,content};
}
function setList(list) {
  // Validate before joining so an embedded newline cannot become a second file.
  let error;
  try { makeResource(list); } catch (e) { error=e; }
  if (error && (list.length>maxFiles || list.some(s=>/[\r\n]/.test(s)))) {
    names.value='';
    update();
    names.setAttribute('aria-invalid','true');
    say(error.message,'error');
    return;
  }
  names.value=list.join('\n');
  autoName=true;
  update();
}
function loadExample() {
  mode.value='0';
  setList(example);
}
function useFiles(files) {
  if (!files.length) return;
  setList(Array.from(files,f=>f.name));
}
byId('example').addEventListener('click',loadExample);
byId('clear').addEventListener('click',()=>{
  names.value='';
  autoName=true;
  name.value='variations';
  mode.value='0';
  update();
  names.focus();
});
pick.addEventListener('click',()=>picker.click());
picker.addEventListener('change',()=>{
  useFiles(picker.files);
  picker.value='';
});
for (const event of ['dragover','drop']) {
  document.addEventListener(event,e=>{
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    if (event==='drop') {
      pick.classList.remove('over');
      useFiles(e.dataTransfer.files);
    } else {
      e.dataTransfer.dropEffect='copy';
      if (pick.contains(e.target)) pick.classList.add('over');
    }
  });
}
pick.addEventListener('dragleave',()=>pick.classList.remove('over'));
name.addEventListener('input',()=>{autoName=false;});
for (const input of [names,name,mode]) input.addEventListener('input',update);
save.addEventListener('click',()=>{
  const file=update();
  if (!file) return;
  const href=URL.createObjectURL(new Blob([file.content],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=href;
  a.download=file.filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
  say('Download requested. Put '+file.filename+' in the same folder as the clips.');
});
for (const el of [byId('example'),byId('clear'),pick,names,name,mode]) el.disabled=false;
loadExample();
